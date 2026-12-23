import { EditOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import { LabelInfo, ScrollerModal } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import {
  Button,
  Flex,
  Form,
  InputNumber,
  Switch,
  Tooltip,
  Typography
} from 'antd';
import { createStyles } from 'antd-style';
import type { NamePath } from 'antd/es/form/interface';
import _ from 'lodash';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LB_POLICY_SECTION_META, POLICY_WEIGHT_CONFIG } from '../../config';
import type { FormData } from '../../config/types';
import {
  toDecisionServiceWeight,
  toPolicyInfluence
} from '../../utils/lb-policy-weight';

// Register a field without forwarding value/onChange to a DOM node.
const FieldRegistrar = ({ children }: { children?: React.ReactNode }) => (
  <>{children}</>
);

const useStyles = createStyles(({ css }) => ({
  // Framed like a field: a bare row beside the fields it reveals read as a
  // caption rather than as the control it is.
  toggleRow: css`
    border: 1px solid var(--ant-color-border);
    border-radius: var(--ant-border-radius-lg, 8px);
    padding: 12px 16px;
    min-height: 54px;
  `,
  // The card is an antd Flex column; only the chrome lives here.
  card: css`
    height: 100%;
    border: 1px solid var(--ant-color-border);
    border-radius: var(--ant-border-radius-lg, 8px);
    background-color: var(--ant-color-bg-elevated);
  `,
  // The card header is the control row: title, the plugin's influence, and
  // the edit / enable affordances. The body under it only summarises;
  // editing happens in a modal. The row is an antd Flex.
  header: css`
    padding: 12px 16px;
    min-height: 54px;
  `,
  title: css`
    font-size: var(--ant-font-size);
    font-weight: 500;
    color: var(--ant-color-text);
  `,
  weightRow: css`
    min-height: 24px;
  `,
  weightValue: css`
    font-size: var(--ant-font-size-sm);
    font-family: var(--ant-font-family-code);
    color: var(--ant-color-text);
  `,
  body: css`
    padding: var(--ant-padding-sm) 16px var(--ant-padding);
    border-top: 1px solid var(--ant-color-split);
  `
}));

// The framed switch row shared by the "Enable Policy" control (the
// deploy-model form's PD toggle shape): label and description on the left,
// the control on the right.
export const PolicyToggleRow = ({
  label,
  description,
  labelExtra,
  dataField,
  children
}: {
  label: React.ReactNode;
  description?: React.ReactNode;
  labelExtra?: React.ReactNode;
  dataField?: string;
  children: React.ReactNode;
}) => {
  const { styles } = useStyles();
  return (
    <Flex
      className={styles.toggleRow}
      data-field={dataField}
      align="center"
      justify="space-between"
      gap="small"
    >
      <LabelInfo
        label={label}
        description={description}
        labelExtra={labelExtra}
      />
      {children}
    </Flex>
  );
};

// The card's weight row: `Weight: 1.0 ✎` on its own line under the header,
// the pencil swapping in a small input (committed on blur / Enter through the
// plugin's own clamp, so the store never sees an out-of-range value). Shown
// on the user's say-so only ("Show weight"): the value is rarely touched.
const WeightRow = ({
  plugin,
  disabled = false
}: {
  plugin: PolicyPlugin;
  // The row is not editable while the plugin is off -- the same as the
  // card header's edit entry.
  disabled?: boolean;
}) => {
  // The weight path is typed per plugin key; cast once at the boundary.
  const weightPath: NamePath = ['plugins', plugin, 'weight'];
  const intl = useIntl();
  const { styles } = useStyles();
  const form = Form.useFormInstance<FormData>();
  const isDecision = plugin === 'decision-service';
  const { min, max, step, defaultValue } = isDecision
    ? POLICY_WEIGHT_CONFIG.decision
    : POLICY_WEIGHT_CONFIG.influence;
  const clamp = isDecision ? toDecisionServiceWeight : toPolicyInfluence;
  const weight = Form.useWatch(weightPath, form) as number | undefined;
  const value = typeof weight === 'number' ? weight : defaultValue;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<number | null>(value);
  const editLabel = intl.formatMessage({ id: 'common.button.edit' });

  const commit = () => {
    if (draft != null && draft !== value) {
      form.setFieldValue(weightPath, clamp(draft));
    }
    setEditing(false);
  };

  return (
    <Flex align="center" gap={8} className={styles.weightRow}>
      <Typography.Text
        type="secondary"
        style={{ fontSize: 'var(--ant-font-size-sm)' }}
      >
        {intl.formatMessage({ id: 'routes.lb.influence' })}:
      </Typography.Text>
      {editing ? (
        <InputNumber
          size="small"
          autoFocus
          controls={false}
          min={min}
          max={max}
          step={step}
          // The decision service's rank weight is a whole number; the
          // scoring influences are tenths.
          precision={isDecision ? 0 : 1}
          value={draft}
          onChange={(next) => setDraft(next as number | null)}
          onBlur={commit}
          onPressEnter={commit}
        />
      ) : (
        <>
          <span className={styles.weightValue}>
            {isDecision ? String(value) : value.toFixed(1)}
          </span>
          <Button
            type="text"
            size="small"
            aria-label={`${editLabel} ${intl.formatMessage({ id: 'routes.lb.influence' })}`}
            title={editLabel}
            icon={<EditOutlined />}
            disabled={disabled}
            onClick={() => {
              setDraft(value);
              setEditing(true);
            }}
          />
        </>
      )}
    </Flex>
  );
};

// A policy plugin as a card: the header carries the switch and the edit
// entry, the body a read-only summary of the configuration. The editor lives
// in a modal (destroyed on close, so it re-reads the store every time it
// opens). Fields with validation rules must NOT live inside the modal: an
// unmounted Form.Item takes no part in validateFields, so a plugin enabled
// but never opened would submit unvalidated. Each plugin registers its ruled
// fields next to the card and puts only the visual editor in `children`.
//
// Two switch modes:
//   - immediate (default): the switch writes `enabled` at once, the editor's
//     Done just closes it;
//   - confirm (`confirmNames` given): turning the switch on opens the editor
//     instead; the plugin is enabled only when Save passes validation of
//     `confirmNames`, and Cancel restores the plugin's config as it was when
//     the editor opened. For a plugin whose enabled state is meaningless
//     without required fields (the decision service needs a provider).
type PolicyPlugin = Exclude<keyof typeof LB_POLICY_SECTION_META, 'lb-groups'>;

const PolicyPluginSection = ({
  plugin,
  switchName: switchNameOverride,
  onSwitchChange,
  summary,
  confirmNames,
  showWeight = false,
  onOpenChange,
  children
}: {
  plugin: PolicyPlugin;
  // Replaces ['plugins', plugin, 'enabled'] for a section whose switch is
  // not a plugin's `enabled` flag.
  switchName?: NamePath;
  onSwitchChange?: (checked: boolean) => void;
  // Read-only configuration summary for the card body; omitted for a card
  // with nothing to summarise.
  summary?: ReactNode;
  // Fields Save must validate before the plugin counts as enabled.
  confirmNames?: NamePath[];
  // Pure UI: whether the card shows its weight row (the Route By section's
  // "Show weight" checkbox). Never part of the payload.
  showWeight?: boolean;
  // The modal editor's content. Omitted for a card edited entirely in place
  // (no pencil, no modal).
  children?: ReactNode;
  // Reports the modal's open state, so a plugin's field rules can be
  // strict while it is being edited and lenient otherwise (see
  // DecisionServiceRegistrar).
  onOpenChange?: (open: boolean) => void;
}) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const form = Form.useFormInstance<FormData>();
  const [open, setOpen] = useState(false);
  // The editor was opened by the switch, not the edit icon: Save enables.
  const [enabling, setEnabling] = useState(false);
  const snapshotRef = useRef<any>(undefined);
  const switchName = switchNameOverride ?? ['plugins', plugin, 'enabled'];
  const pluginPath: NamePath = ['plugins', plugin];
  const enabled = !!Form.useWatch(switchName, form);
  const isConfirm = confirmNames != null;
  const { titleId, tipsId } = LB_POLICY_SECTION_META[plugin];
  useEffect(() => {
    onOpenChange?.(open);
  }, [open]);
  const title = intl.formatMessage({ id: titleId });
  const editLabel = intl.formatMessage({ id: 'common.button.edit' });

  const openEditor = (forEnable: boolean) => {
    snapshotRef.current = _.cloneDeep(form.getFieldValue(pluginPath));
    setEnabling(forEnable);
    setOpen(true);
  };

  const handleSwitch = (checked: boolean) => {
    if (isConfirm && checked) {
      openEditor(true);
      return;
    }
    form.setFieldValue(switchName, checked);
    onSwitchChange?.(checked);
  };

  const handleCancel = () => {
    if (isConfirm) {
      form.setFieldValue(pluginPath, _.cloneDeep(snapshotRef.current));
      // The values are back to what passed before, so the errors a failed
      // Save left on them are stale: cleared here, or they would greet the
      // next open (the editor is destroyed on close, the field errors are
      // not).
      form.setFields(
        confirmNames.map((name) => ({ name, errors: [] as string[] }))
      );
    }
    setOpen(false);
    setEnabling(false);
  };

  const handleSave = async () => {
    try {
      await form.validateFields(confirmNames);
    } catch {
      // Stay open; the editor renders the field errors.
      return;
    }
    if (enabling) {
      form.setFieldValue(switchName, true);
    }
    setOpen(false);
    setEnabling(false);
  };

  return (
    <Flex vertical className={styles.card}>
      <Flex
        align="center"
        gap="var(--ant-padding-xs)"
        className={styles.header}
      >
        <span className={styles.title}>{title}</span>
        <Tooltip title={intl.formatMessage({ id: tipsId })}>
          <QuestionCircleOutlined
            style={{
              fontSize: 12,
              color: 'var(--ant-color-text-tertiary)',
              cursor: 'help'
            }}
          />
        </Tooltip>
        <Flex
          component="span"
          align="center"
          gap={4}
          style={{ marginInlineStart: 'auto' }}
        >
          {children != null && (
            <Button
              type="text"
              size="small"
              aria-label={`${editLabel} ${title}`}
              title={editLabel}
              icon={<EditOutlined />}
              disabled={!enabled}
              onClick={() => openEditor(false)}
            />
          )}
          {isConfirm ? (
            <>
              {/* Keep `enabled` registered while the switch itself is
                  controlled: the plugin's rules read it through useWatch,
                  which sees registered fields only. */}
              <Form.Item name={switchName} hidden noStyle>
                <FieldRegistrar />
              </Form.Item>
              <Switch size="small" checked={enabled} onChange={handleSwitch} />
            </>
          ) : (
            <Form.Item name={switchName} valuePropName="checked" noStyle>
              <Switch size="small" onChange={handleSwitch} />
            </Form.Item>
          )}
        </Flex>
      </Flex>
      {(showWeight || summary != null) && (
        <Flex vertical gap="var(--ant-padding-xs)" className={styles.body}>
          {showWeight && <WeightRow plugin={plugin} disabled={!enabled} />}
          {summary}
        </Flex>
      )}
      {children != null && (
        <ScrollerModal
          title={title}
          open={open}
          // Destroyed on close, as the editors assume: one that keeps its
          // rows in local state (DecisionServiceEditor's criteria) reads the
          // store when it mounts, so it must mount per open -- after the
          // route's details have populated the store, and fresh after a
          // cancel -- rather than once, from whatever the store held then.
          destroyOnHidden
          width={640}
          onCancel={handleCancel}
          footer={
            <Flex justify="end" gap={16}>
              {isConfirm && (
                <Button style={{ minWidth: 88 }} onClick={handleCancel}>
                  {intl.formatMessage({ id: 'common.button.cancel' })}
                </Button>
              )}
              <Button
                type="primary"
                style={{ minWidth: 88 }}
                onClick={handleSave}
              >
                {intl.formatMessage({
                  id: isConfirm ? 'common.button.save' : 'common.button.done'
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
