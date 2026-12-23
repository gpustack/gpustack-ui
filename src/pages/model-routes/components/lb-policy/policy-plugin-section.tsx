import { EditOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import { AutoTooltip, ScrollerModal } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Flex, Form, InputNumber, Switch, Tooltip } from 'antd';
import { createStyles } from 'antd-style';
import type { NamePath } from 'antd/es/form/interface';
import _ from 'lodash';
import { useRef, useState, type ReactNode } from 'react';
import { LB_POLICY_PLUGINS, POLICY_WEIGHT_CONFIG } from '../../config';
import type { FormData } from '../../config/types';
import {
  toDecisionServiceWeight,
  toPolicyInfluence
} from '../../utils/lb-policy-weight';

type PolicyPlugin = keyof typeof LB_POLICY_PLUGINS;
const FieldRegistrar = () => null;
const summaries: Record<PolicyPlugin, string> = {
  'session-affinity': 'routes.lb.sessionAffinity.summary',
  'least-load': 'routes.lb.leastLoad.summary',
  'decision-service': 'routes.lb.systemone.summary'
};

const useStyles = createStyles(({ css }) => ({
  card: css`
    height: 100%;
    min-width: 0;
    padding: var(--ant-padding-xs) var(--ant-padding-sm);
    border: 1px solid var(--ant-color-border-secondary);
    border-radius: var(--ant-border-radius-lg);
    background-color: var(--ant-color-bg-container);
  `,
  header: css`
    min-height: var(--ant-control-height-sm);
    font-weight: 500;
    color: var(--ant-color-text);
  `,
  body: css`
    flex: 1;
    min-width: 0;
    min-height: 3.2em;
    overflow-wrap: anywhere;
    color: var(--ant-color-text-secondary);
    font-size: var(--ant-font-size-sm);
  `,
  weightRow: css`
    padding-block-start: var(--ant-padding-xs);
    border-top: 1px solid var(--ant-color-split);
    color: var(--ant-color-text-secondary);
    font-size: var(--ant-font-size-sm);
  `
}));

function WeightRow({
  plugin,
  disabled
}: {
  plugin: PolicyPlugin;
  disabled: boolean;
}) {
  const intl = useIntl();
  const { styles } = useStyles();
  const form = Form.useFormInstance<FormData>();
  const weightPath: NamePath = ['plugins', plugin, 'weight'];
  // These optional values can be present before "show influence" mounts.
  // Reading the store preserves unset defaults on an unrelated route edit.
  const weight = Form.useWatch(weightPath, { form, preserve: true }) as
    | number
    | undefined;
  const decision = plugin === 'decision-service';
  const { min, max, step, defaultValue } = decision
    ? POLICY_WEIGHT_CONFIG.decision
    : POLICY_WEIGHT_CONFIG.influence;
  const clamp = decision ? toDecisionServiceWeight : toPolicyInfluence;
  const label = intl.formatMessage({ id: 'routes.lb.influence' });
  const name = intl.formatMessage({ id: LB_POLICY_PLUGINS[plugin].titleId });
  return (
    <Flex
      align="center"
      justify="space-between"
      gap="var(--ant-margin-xs)"
      className={styles.weightRow}
    >
      <span>
        {label} ({min}–{max})
      </span>
      <InputNumber
        size="small"
        aria-label={name + ' ' + label}
        disabled={disabled}
        style={{ width: '6em' }}
        min={min}
        max={max}
        step={step}
        precision={decision ? 0 : 1}
        value={weight ?? defaultValue}
        onChange={(next) => {
          if (next == null) {
            form.setFieldValue(weightPath, undefined);
          } else if (next > 0) {
            form.setFieldValue(weightPath, clamp(next));
          }
        }}
      />
    </Flex>
  );
}

// The editor mounts only while open. Each plugin registers its rules beside
// the card so saving the route still validates a closed editor.
const PolicyPluginSection = ({
  plugin,
  onSwitchChange,
  summary,
  confirmNames,
  showWeight = false,
  onOpenChange,
  children
}: {
  plugin: PolicyPlugin;
  onSwitchChange?: (checked: boolean) => void;
  summary?: ReactNode;
  confirmNames?: NamePath[];
  showWeight?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
}) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const form = Form.useFormInstance<FormData>();
  const [open, setOpen] = useState(false);
  const snapshotRef = useRef<unknown>(undefined);
  const switchName: NamePath = ['plugins', plugin, 'enabled'];
  const pluginPath: NamePath = ['plugins', plugin];
  const enabled = !!Form.useWatch(switchName, form);
  const { titleId, tipsId } = LB_POLICY_PLUGINS[plugin];
  const title = intl.formatMessage({ id: titleId });
  const editLabel =
    intl.formatMessage({ id: 'common.button.edit' }) + ' ' + title;

  const toggleEditor = (next: boolean) => {
    if (next) snapshotRef.current = _.cloneDeep(form.getFieldValue(pluginPath));
    onOpenChange?.(next);
    setOpen(next);
  };

  const handleSwitch = (checked: boolean) => {
    // Decision routing always needs a valid provider and criteria. Other
    // policies are usable immediately, including the default session keys.
    if (plugin === 'decision-service' && checked) {
      toggleEditor(true);
      return;
    }
    form.setFieldValue(switchName, checked);
    onSwitchChange?.(checked);
  };

  const handleCancel = () => {
    form.setFieldValue(pluginPath, snapshotRef.current);
    form.setFields((confirmNames || []).map((name) => ({ name, errors: [] })));
    toggleEditor(false);
  };

  const handleSave = async () => {
    try {
      await form.validateFields(confirmNames);
    } catch {
      return;
    }
    if (!enabled) form.setFieldValue(switchName, true);
    toggleEditor(false);
  };

  return (
    <Flex vertical gap="var(--ant-padding-xxs)" className={styles.card}>
      <Flex
        align="center"
        gap="var(--ant-padding-xs)"
        className={styles.header}
      >
        <AutoTooltip ghost minWidth={0}>
          {title}
        </AutoTooltip>
        <Tooltip title={intl.formatMessage({ id: tipsId })}>
          <QuestionCircleOutlined
            style={{
              fontSize: 'var(--ant-font-size-sm)',
              color: 'var(--ant-color-text-tertiary)',
              cursor: 'help'
            }}
          />
        </Tooltip>
        <Flex
          align="center"
          gap="var(--ant-padding-xs)"
          style={{ marginInlineStart: 'auto', flexShrink: 0 }}
        >
          {children != null && (
            <Button
              type="text"
              size="small"
              aria-label={editLabel}
              title={editLabel}
              icon={<EditOutlined />}
              disabled={!enabled}
              onClick={() => toggleEditor(true)}
            />
          )}
          <Form.Item name={switchName} hidden noStyle>
            <FieldRegistrar />
          </Form.Item>
          <Switch
            size="small"
            aria-label={title}
            checked={enabled}
            onChange={handleSwitch}
          />
        </Flex>
      </Flex>
      <div className={styles.body}>
        {summary ?? intl.formatMessage({ id: summaries[plugin] })}
      </div>
      {showWeight && <WeightRow plugin={plugin} disabled={!enabled} />}
      {children != null && (
        <ScrollerModal
          title={title}
          open={open}
          destroyOnHidden
          width={640}
          onCancel={handleCancel}
          footer={
            <Flex justify="end" gap="var(--ant-margin-xs)">
              <Button onClick={handleCancel}>
                {intl.formatMessage({ id: 'common.button.cancel' })}
              </Button>
              <Button type="primary" onClick={handleSave}>
                {intl.formatMessage({
                  id: enabled ? 'common.button.done' : 'common.button.save'
                })}
              </Button>
            </Flex>
          }
        >
          {children}
        </ScrollerModal>
      )}
    </Flex>
  );
};

export default PolicyPluginSection;
