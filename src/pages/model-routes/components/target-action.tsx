import { useIntl } from '@umijs/max';
import { Alert, Flex, Modal, Typography } from 'antd';
import type { LbGroupFormItem, RouteTargetFormItem } from '../config/types';
import { isCatchAllGroup } from '../utils/lb-groups';
import { conditionText } from '../utils/route-preview';
import { affectedRules } from '../utils/target-roles';

export type TargetAction = { kind: 'remove' | 'switch'; index: number };

interface Props {
  action: TargetAction;
  targets: RouteTargetFormItem[];
  backup?: RouteTargetFormItem;
  labels: string[];
  rules: LbGroupFormItem[];
  weighted: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function TargetActionDialog({
  action,
  targets,
  backup,
  labels,
  rules,
  weighted,
  onCancel,
  onConfirm
}: Props) {
  const intl = useIntl();
  const t = (key: string, values?: Record<string, string>) =>
    intl.formatMessage({ id: 'routes.form.target.' + key }, values);
  const title = {
    switch: 'changeRoles',
    remove: 'removeTitle'
  }[action.kind];
  const current = targets[action.index];
  if (!current) return null;
  const label = (target: RouteTargetFormItem) => {
    const i = targets.indexOf(target);
    return labels[i] || `#${target.id ?? i + 1}`;
  };
  const replace = action.kind === 'switch' && backup;
  const { affected, blocked } = affectedRules(rules, targets, current, backup);
  const ruleLabel = (rule: LbGroupFormItem) =>
    isCatchAllGroup(rule)
      ? t(rules.length === 1 ? 'allRequests' : 'otherRequests')
      : conditionText(rule, intl);
  const disabled = !replace && !!blocked.length;

  function description(target: RouteTargetFormItem) {
    const name = label(target);
    if (replace) {
      return t(weighted ? 'swapWeighted' : 'swapPolicy', {
        name,
        backup: label(replace)
      });
    }
    if (action.kind === 'switch') return t('switchHint', { name });
    return t(target === backup ? 'removeBackup' : 'removePrimary', { name });
  }

  return (
    <Modal
      open
      title={t(title)}
      width={560}
      onCancel={onCancel}
      okText={t(action.kind === 'remove' ? 'remove' : 'confirmSwitch')}
      cancelText={intl.formatMessage({ id: 'common.button.cancel' })}
      okButtonProps={{ danger: action.kind === 'remove', disabled }}
      onOk={() => {
        if (!disabled) onConfirm();
      }}
    >
      <Flex vertical gap="middle" style={{ overflowWrap: 'anywhere' }}>
        <span>{description(current)}</span>
        {!!affected.length && (
          <div>
            <Typography.Text type="secondary">{t('affected')}</Typography.Text>
            {affected.map((rule) => (
              <div key={rule.name}>{ruleLabel(rule)}</div>
            ))}
          </div>
        )}
        {!replace && !!blocked.length && (
          <Alert
            type="warning"
            showIcon
            title={t('needsPrimary')}
            description={blocked.map((rule) => (
              <div key={rule.name}>{ruleLabel(rule)}</div>
            ))}
          />
        )}
      </Flex>
    </Modal>
  );
}
