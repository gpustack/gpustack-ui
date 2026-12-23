import { AutoTooltip, ScrollerModal } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Checkbox, Col, Flex, Row, Typography } from 'antd';
import { createStyles } from 'antd-style';
import { useState } from 'react';
import type { LbGroupFormItem } from '../../config/types';
import { targetShare } from '../../utils/route-preview';
import {
  buildRule,
  conditionsFromGroup,
  newCondition,
  ruleMembership,
  type RuleTarget
} from '../../utils/rule-draft';
import RuleConditions from './rule-conditions';

interface RuleEditorProps {
  group: LbGroupFormItem;
  isNew: boolean;
  targets: RuleTarget[];
  selected: number[];
  others: number[];
  isDefault: boolean;
  weighted: boolean;
  policyLabel: string;
  onDone: (
    group: LbGroupFormItem,
    selected: number[],
    others: number[]
  ) => void;
  onCancel: () => void;
  onDelete?: () => void;
}

const useStyles = createStyles(({ css }) => ({
  small: css`
    font-size: var(--ant-font-size-sm);
    color: var(--ant-color-text-secondary);
    overflow-wrap: anywhere;
  `,
  option: css`
    width: 100%;
    height: 100%;
    align-items: center;
    padding: var(--ant-padding-xs) var(--ant-padding-sm);
    border: 1px solid var(--ant-color-border);
    border-radius: var(--ant-border-radius);
    overflow-wrap: anywhere;
    &:hover {
      border-color: var(--ant-color-primary-hover);
    }
    &:has(input:checked) {
      background: var(--ant-color-primary-bg);
      border-color: var(--ant-color-primary-border);
    }
  `,
  preview: css`
    padding: var(--ant-padding-xs) var(--ant-padding-sm);
    margin-top: var(--ant-margin-xxs);
    background: var(--ant-color-fill-alter);
    border-radius: var(--ant-border-radius);
    overflow-wrap: anywhere;
    b {
      font-weight: 500;
      color: var(--ant-color-primary);
    }
  `,
  sharing: css`
    overflow-wrap: anywhere;
    min-width: 0;
  `,
  footer: css`
    border-top: 1px solid var(--ant-color-border-secondary);
    padding-top: var(--ant-padding-sm);
  `
}));

const toggle = (ids: number[], index: number) =>
  ids.includes(index) ? ids.filter((i) => i !== index) : [...ids, index];

export default function RuleEditor({
  group,
  isNew,
  targets,
  selected,
  others,
  isDefault,
  weighted,
  policyLabel,
  onDone,
  onCancel,
  onDelete
}: RuleEditorProps) {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });
  const { styles } = useStyles();
  const [conditions, setConditions] = useState(() => {
    const initial = conditionsFromGroup(group);
    return isNew && !isDefault && !initial.length
      ? [newCondition('image')]
      : initial;
  });
  const [ids, setIds] = useState(selected);
  const [shared, setShared] = useState(others);
  const [submitted, setSubmitted] = useState(false);

  const draft = buildRule(group.name, conditions, isDefault);
  const { chosen, remaining, error } = ruleMembership(
    targets,
    ids,
    shared,
    others,
    isDefault
  );
  const showMembershipError =
    error && (submitted || chosen.length > 0 || !targets.length);

  function save() {
    setSubmitted(true);
    if (draft.error || error) return;
    onDone(
      draft.group,
      chosen.map((t) => t.index),
      remaining.map((t) => t.index)
    );
  }

  const title = isDefault
    ? 'routes.lb.ruleEditor.otherTitle'
    : isNew
      ? 'routes.lb.ruleEditor.addTitle'
      : 'routes.lb.ruleEditor.editTitle';
  const footer = (
    <Flex gap="small" align="center" wrap className={styles.footer}>
      {!isDefault && !isNew && onDelete && (
        <Button
          type="link"
          danger
          style={{ paddingInline: 0 }}
          onClick={onDelete}
        >
          {t('routes.lb.ruleEditor.delete')}
        </Button>
      )}
      <Flex gap="small" style={{ marginInlineStart: 'auto' }}>
        <Button onClick={onCancel}>{t('common.button.cancel')}</Button>
        <Button type="primary" onClick={save}>
          {t('common.button.confirm')}
        </Button>
      </Flex>
    </Flex>
  );

  return (
    <ScrollerModal
      open
      centered
      width={840}
      title={t(title)}
      onCancel={onCancel}
      maxContentHeight="min(65vh, 600px)"
      footer={footer}
    >
      <Flex vertical gap="var(--ant-margin-sm)">
        {isDefault ? (
          <Typography.Text type="secondary">
            {t('routes.lb.ruleEditor.otherHint')}
          </Typography.Text>
        ) : (
          <div>
            <RuleConditions rows={conditions} onChange={setConditions} />
            {submitted && draft.error && (
              <Typography.Text role="alert" type="danger">
                {t(draft.error)}
              </Typography.Text>
            )}
          </div>
        )}
        <Flex vertical gap="var(--ant-margin-xs)">
          <Flex wrap gap="small" align="baseline">
            <Typography.Text strong>
              {t('routes.lb.ruleEditor.targets')}
            </Typography.Text>
            <span className={styles.small}>
              {t('routes.lb.ruleEditor.multi')}
            </span>
          </Flex>
          <Row gutter={[8, 8]}>
            {targets.map((target) => (
              <Col key={target.index} xs={24} sm={12} md={8}>
                <Checkbox
                  checked={ids.includes(target.index)}
                  className={styles.option}
                  styles={{
                    label: { minWidth: 0, flex: 1, paddingInlineEnd: 0 }
                  }}
                  onChange={() => setIds(toggle(ids, target.index))}
                >
                  <AutoTooltip ghost>{target.label}</AutoTooltip>
                  {target.ready === false && (
                    <Typography.Text type="warning">
                      {t('routes.observe.unready')}
                    </Typography.Text>
                  )}
                </Checkbox>
              </Col>
            ))}
          </Row>
          {!!chosen.length && (
            <Flex
              gap="small"
              className={styles.preview}
              align="center"
              wrap
              aria-live="polite"
            >
              <Typography.Text type="secondary">
                {t(
                  weighted
                    ? 'routes.lb.ruleEditor.split'
                    : 'routes.lb.ruleEditor.policy'
                )}
              </Typography.Text>
              {weighted ? (
                chosen.map((target) => (
                  <span key={target.index}>
                    {target.label} <b>{targetShare(target, chosen)}</b>
                  </span>
                ))
              ) : (
                <span>{policyLabel}</span>
              )}
            </Flex>
          )}
        </Flex>
        {!isDefault && !!chosen.length && (
          <Flex vertical gap="var(--ant-margin-xxs)">
            <Flex gap="small" wrap align="center">
              {chosen.map((target) => (
                <Checkbox
                  key={target.index}
                  className={styles.sharing}
                  checked={shared.includes(target.index)}
                  onChange={() => setShared(toggle(shared, target.index))}
                >
                  {intl.formatMessage(
                    { id: 'routes.lb.ruleEditor.share' },
                    { target: target.label }
                  )}
                </Checkbox>
              ))}
            </Flex>
            {!!remaining.length && (
              <span className={styles.small} aria-live="polite">
                {intl.formatMessage(
                  { id: 'routes.lb.ruleEditor.remaining' },
                  {
                    targets: new Intl.ListFormat(intl.locale, {
                      style: 'short',
                      type: 'disjunction'
                    }).format(remaining.map((t) => t.label))
                  }
                )}
              </span>
            )}
          </Flex>
        )}
        {showMembershipError && (
          <Typography.Text role="alert" type="danger">
            {t(targets.length ? error : 'routes.lb.ruleEditor.noTargets')}
          </Typography.Text>
        )}
      </Flex>
    </ScrollerModal>
  );
}
