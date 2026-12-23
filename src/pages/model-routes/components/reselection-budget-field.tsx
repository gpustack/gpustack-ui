import { QuestionCircleOutlined, RightOutlined } from '@ant-design/icons';
import { InputNumber } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Flex, Form, Tooltip, Typography } from 'antd';
import { createStyles } from 'antd-style';
import { useState } from 'react';
import { LB_RESELECTIONS } from '../config';
import type { FormData } from '../config/types';

type BudgetKey = 'max_reselections' | 'fallback_max_reselections';

// The two per-tier budgets. Order is render order.
const BUDGETS: {
  key: BudgetKey;
  labelId: string;
  tipsId: string;
  defaultValue: number;
}[] = [
  {
    key: 'max_reselections',
    labelId: 'routes.lb.failoverRetries',
    tipsId: 'routes.lb.failoverRetries.tips',
    defaultValue: LB_RESELECTIONS.defaultValue
  },
  {
    key: 'fallback_max_reselections',
    labelId: 'routes.lb.fallbackFailoverRetries',
    tipsId: 'routes.lb.fallbackFailoverRetries.tips',
    defaultValue: LB_RESELECTIONS.fallbackDefaultValue
  }
];

const budgetPath = (key: BudgetKey): ['plugins', 'lb', BudgetKey] => [
  'plugins',
  'lb',
  key
];

const useStyles = createStyles(({ css }) => ({
  advancedToggle: css`
    height: var(--ant-control-height-sm);
    margin-inline-start: calc(0px - var(--ant-padding-xs));
    padding-inline: var(--ant-padding-xs);
    font-size: var(--ant-font-size-sm);
    color: var(--ant-color-text-secondary);

    &&:focus-visible {
      outline: 2px solid var(--ant-color-primary);
      outline-offset: 2px;
    }
  `,
  // One row, two equal columns: the two limits are peers (main / fallback)
  // and each is a single number, so stacking them wastes a row.
  fields: css`
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--ant-margin-sm);
  `
}));

interface Props {
  backupCodes?: string;
  external?: boolean;
}

const ReselectionBudgetField = ({ backupCodes, external }: Props) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const form = Form.useFormInstance<FormData>();
  const primary = Form.useWatch(budgetPath('max_reselections'), form);
  const backup = Form.useWatch(budgetPath('fallback_max_reselections'), form);
  // Keep watching late-arriving settings even while collapsed. Looking at
  // advanced settings should never write a per-route override.
  const [expanded, setExpanded] = useState<boolean>();
  const open = expanded ?? ((primary ?? 0) > 0 || (backup ?? 0) > 0);
  const status = !backupCodes
    ? 'noBackup'
    : (primary ?? 0) > 0
      ? 'backupRetry'
      : 'backupHint';
  const t = (id: string) => intl.formatMessage({ id });
  const label = (labelId: string, tipsId: string) => (
    <span>
      {intl.formatMessage({ id: labelId })}
      <Tooltip title={intl.formatMessage({ id: tipsId })}>
        <QuestionCircleOutlined
          style={{
            marginLeft: 4,
            fontSize: 12,
            color: 'var(--ant-color-text-tertiary)',
            cursor: 'help'
          }}
        />
      </Tooltip>
    </span>
  );

  return (
    <div style={{ marginTop: 'var(--ant-margin-xs)' }}>
      <Flex align="center" justify="space-between" wrap gap="small">
        <Typography.Text
          type="secondary"
          style={{ fontSize: 'var(--ant-font-size-sm)' }}
        >
          {intl.formatMessage(
            { id: 'routes.form.target.' + status },
            { codes: backupCodes }
          )}
          {external && (
            <Typography.Text type="warning" style={{ fontSize: 'inherit' }}>
              {' '}
              {t('routes.observe.externalWarning')}
            </Typography.Text>
          )}
        </Typography.Text>
        <Button
          type="text"
          size="small"
          aria-expanded={open}
          className={styles.advancedToggle}
          onClick={() => setExpanded(!open)}
        >
          {t('routes.form.target.advanced')}
          <RightOutlined rotate={open ? 90 : 0} style={{ fontSize: 12 }} />
        </Button>
      </Flex>
      <div
        className={styles.fields}
        style={
          open ? { marginTop: 'var(--ant-margin-xs)' } : { display: 'none' }
        }
      >
        {BUDGETS.map(({ key, labelId, tipsId, defaultValue }) => (
          <Form.Item key={key} name={budgetPath(key)} noStyle>
            <InputNumber
              label={label(labelId, tipsId)}
              min={LB_RESELECTIONS.min}
              max={LB_RESELECTIONS.max}
              disabled={key === 'fallback_max_reselections' && !backupCodes}
              placeholder={String(defaultValue)}
              precision={0}
              controls={false}
              style={{ width: '100%' }}
            />
          </Form.Item>
        ))}
        <Typography.Text
          type="secondary"
          style={{ gridColumn: '1 / -1', fontSize: 'var(--ant-font-size-sm)' }}
        >
          {t('routes.form.target.reselectionHint')}
        </Typography.Text>
      </div>
    </div>
  );
};

export default ReselectionBudgetField;
