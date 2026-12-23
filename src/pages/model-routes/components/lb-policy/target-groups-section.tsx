import {
  ArrowDownOutlined,
  ArrowRightOutlined,
  ArrowUpOutlined,
  EditOutlined,
  HolderOutlined,
  PlusOutlined
} from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Button, Flex, Form, Tooltip, Typography } from 'antd';
import { createStyles } from 'antd-style';
import { useRef, useState } from 'react';
import { LB_FORM_MODE, LB_POLICY_PLUGINS } from '../../config';
import type {
  LbGroupFormItem,
  RoutePlugins,
  RouteTargetFormItem
} from '../../config/types';
import { findFallbackRow } from '../../utils/fallback-target';
import {
  emptyGroupRow,
  findGroupWithoutMembers,
  isCatchAllGroup,
  nextGroupName,
  validateGroups
} from '../../utils/lb-groups';
import {
  conditionText,
  memberIds,
  routeRules,
  targetShare,
  writeRule,
  type TargetLabels
} from '../../utils/route-preview';
import type { RuleTarget } from '../../utils/rule-draft';
import RoutePreview from './route-preview';
import RuleEditor from './rule-editor';

const GROUPS_PATH = ['plugins', 'lb', 'groups'];
const FieldRegistrar = () => null;
const useStyles = createStyles(({ css }) => ({
  box: css`
    border: 1px solid var(--ant-color-border-secondary);
    border-radius: var(--ant-border-radius);
    table {
      font-size: var(--ant-font-size);
      color: var(--ant-color-text);
      table-layout: fixed;
      width: 100%;
      border-collapse: collapse;
    }
    tr + tr {
      border-top: 1px solid var(--ant-color-border-secondary);
    }
    tr:hover {
      background: var(--ant-color-fill-quaternary);
    }
    tr[data-over='true'] {
      background: var(--ant-color-primary-bg);
    }
    td {
      padding: var(--ant-padding-xs);
      overflow-wrap: anywhere;
    }
  `,
  muted: css`
    color: var(--ant-color-text-secondary);
    font-size: var(--ant-font-size-sm);
  `,
  chip: css`
    background: var(--ant-color-fill-tertiary);
    border-radius: var(--ant-border-radius-sm);
    padding: 2px var(--ant-padding-xs);
    min-width: 0;
    max-width: 100%;
    span:first-child {
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    b {
      color: var(--ant-color-primary);
      font-weight: 500;
      white-space: nowrap;
    }
  `
}));

function useRules() {
  const form = Form.useFormInstance();
  const groups: LbGroupFormItem[] =
    Form.useWatch(GROUPS_PATH, { form, preserve: true }) || [];
  const targets: RouteTargetFormItem[] =
    Form.useWatch('targets', { form, preserve: true }) || [];
  const pointer = Form.useWatch('fallback_target', { form, preserve: true });
  return { form, groups, targets, pointer };
}

export function GroupsSummary() {
  const intl = useIntl();
  const { groups, targets, pointer } = useRules();
  const { rules, primary, other } = routeRules(groups, targets, pointer, {
    labels: []
  });
  const active = rules.length > 1;
  return (
    <Typography.Text type="secondary" style={{ fontWeight: 400 }}>
      ·{' '}
      {active
        ? intl.formatMessage(
            { id: 'routes.lb.preview.count' },
            { count: rules.length - 1 }
          )
        : other.members.length === primary.length
          ? intl.formatMessage({ id: 'routes.lb.preview.allTargets' })
          : intl.formatMessage(
              { id: 'routes.lb.preview.subset' },
              { count: other.members.length }
            )}
    </Typography.Text>
  );
}

type UndoState = {
  groups: LbGroupFormItem[];
  memberships: (string[] | undefined)[];
  signature: string;
};
const signature = (
  rows: RouteTargetFormItem[],
  pointer: RouteTargetFormItem | null
) =>
  JSON.stringify([
    pointer?.id,
    pointer?.rowKey,
    rows.map((t) => [
      t?.id,
      t?.rowKey,
      t?.model_id,
      t?.provider_id,
      t?.overridden_model_name,
      t?.groups
    ])
  ]);

function MemberChips({
  members,
  weighted,
  policy
}: {
  members: RuleTarget[];
  weighted: boolean;
  policy: string;
}) {
  const { styles } = useStyles();
  const intl = useIntl();
  if (!members.length)
    return (
      <Typography.Text type="warning">
        {intl.formatMessage({ id: 'routes.lb.ruleEditor.needTarget' })}
      </Typography.Text>
    );
  return (
    <Flex gap={6} wrap>
      {members.map((m) => (
        <Tooltip
          key={m.index}
          title={
            m.label +
            ' · ' +
            (weighted
              ? intl.formatMessage({ id: 'routes.lb.routeBy.weight' }) +
                ' ' +
                m.weight
              : policy)
          }
        >
          <Flex className={styles.chip} align="center" gap={6}>
            <span>{m.label}</span>
            {m.ready === false ? (
              <Typography.Text type="warning">
                {intl.formatMessage({ id: 'routes.observe.unready' })}
              </Typography.Text>
            ) : weighted ? (
              <b>{targetShare(m, members)}</b>
            ) : null}
          </Flex>
        </Tooltip>
      ))}
    </Flex>
  );
}

interface Props {
  info: TargetLabels;
  preview: boolean;
  closePreview: () => void;
}
export default function TargetGroupsSection({
  info,
  preview,
  closePreview
}: Props) {
  const { form, groups, targets, pointer } = useRules();
  const intl = useIntl();
  const { styles } = useStyles();
  const t = (key: string, values?: Record<string, string | number>) =>
    intl.formatMessage({ id: 'routes.lb.preview.' + key }, values);
  const mode = Form.useWatch('lb_policy_mode', form);
  const plugins: RoutePlugins =
    Form.useWatch('plugins', { form, preserve: true }) || {};
  const weighted = mode !== LB_FORM_MODE.policy;
  const policyLabel =
    (Object.keys(LB_POLICY_PLUGINS) as (keyof typeof LB_POLICY_PLUGINS)[])
      .filter((name) => plugins[name]?.enabled)
      .map((name) =>
        intl.formatMessage({ id: LB_POLICY_PLUGINS[name].titleId })
      )
      .join(' + ') || intl.formatMessage({ id: 'routes.lb.routeBy.rr' });
  const [editing, setEditing] = useState<number | null>(null);
  const [undo, setUndo] = useState<UndoState>();
  const dragging = useRef(-1);
  const [over, setOver] = useState(-1);
  const { rules, other, primary, backup } = routeRules(
    groups,
    targets,
    pointer,
    info
  );
  const last = rules.length - 1;
  const unused = primary.filter(
    (m) => !rules.some((r) => r.members.includes(m))
  );
  const setRules = (next: LbGroupFormItem[], rows: RouteTargetFormItem[]) => {
    form.setFieldsValue({ targets: rows, plugins: { lb: { groups: next } } });
    form.setFields([{ name: GROUPS_PATH, errors: [] }]);
  };
  const apply = (next: LbGroupFormItem[], rows: RouteTargetFormItem[]) => {
    setUndo({
      groups,
      memberships: targets.map((t) => t.groups),
      signature: signature(rows, pointer)
    });
    setRules(next, rows);
    setEditing(null);
  };
  const save = (
    group: LbGroupFormItem | null,
    selected?: number[],
    others?: number[]
  ) => {
    if (editing == null) return;
    const next = writeRule(rules, targets, editing, group, selected, others);
    apply(next.groups, next.targets);
  };
  const move = (from: number, to: number) => {
    if (from === to || Math.min(from, to) < 0 || Math.max(from, to) >= last)
      return;
    const next = [...groups];
    next.splice(to, 0, next.splice(from, 1)[0]);
    apply(next, targets);
  };
  const condition = (index: number) =>
    index === last
      ? t(last ? 'others' : 'all')
      : conditionText(rules[index].group, intl);
  const validate = async (_rule: unknown, value: LbGroupFormItem[]) => {
    const error = validateGroups(value);
    if (error) throw new Error(intl.formatMessage({ id: error }));
    const rows: RouteTargetFormItem[] = form.getFieldValue('targets') || [];
    const standby = findFallbackRow(
      form.getFieldValue('fallback_target'),
      rows
    );
    const orphan = findGroupWithoutMembers(
      value,
      rows.filter(
        (row) => row !== standby && (row?.model_id || row?.provider_id)
      )
    );
    if (orphan)
      throw new Error(
        intl.formatMessage(
          { id: 'routes.lb.groups.noMembersRequired' },
          {
            name: isCatchAllGroup(orphan)
              ? t('others')
              : conditionText(orphan, intl)
          }
        )
      );
  };

  return (
    <Flex vertical gap={8} data-field="lb_groups">
      <Form.Item
        name={GROUPS_PATH}
        noStyle
        hidden
        rules={[{ validator: validate }]}
      >
        <FieldRegistrar />
      </Form.Item>
      <Flex justify="space-between" align="center" wrap gap={8}>
        <span className={styles.muted}>
          {last === 0
            ? t('intro')
            : weighted
              ? t('weightHint')
              : t('policyHint', { policy: policyLabel })}
        </span>
        <Flex gap={8}>
          {undo && undo.signature === signature(targets, pointer) && (
            <Button
              type="link"
              size="small"
              onClick={() => {
                setRules(
                  undo.groups,
                  targets.map((row, i) => ({
                    ...row,
                    groups: undo.memberships[i]
                  }))
                );
                setUndo(undefined);
              }}
            >
              {t('undo')}
            </Button>
          )}
          <Tooltip
            title={
              !primary.length
                ? intl.formatMessage({ id: 'routes.lb.ruleEditor.noTargets' })
                : undefined
            }
          >
            <Button
              type="link"
              size="small"
              disabled={!primary.length}
              icon={<PlusOutlined />}
              onClick={() => setEditing(-1)}
            >
              {t('add')}
            </Button>
          </Tooltip>
        </Flex>
      </Flex>
      <div className={styles.box}>
        <table>
          <colgroup>
            <col style={{ width: '32%' }} />
            <col style={{ width: 32 }} />
            <col />
            <col style={{ width: last > 1 ? 100 : 46 }} />
          </colgroup>
          <tbody>
            {rules.map((r, i) => {
              const sortable = i < last && last > 1;
              return (
                <tr
                  key={r.group.name}
                  draggable={sortable}
                  data-over={over === i}
                  onDragStart={(e) => {
                    dragging.current = i;
                    e.dataTransfer.setData('text/plain', String(i));
                  }}
                  onDragOver={(e) => {
                    if (sortable && dragging.current >= 0) {
                      e.preventDefault();
                      setOver(i);
                    }
                  }}
                  onDragLeave={() => setOver(-1)}
                  onDragEnd={() => {
                    dragging.current = -1;
                    setOver(-1);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    move(dragging.current, i);
                    dragging.current = -1;
                    setOver(-1);
                  }}
                >
                  <td>
                    <Flex align="center" gap={8}>
                      {sortable && (
                        <HolderOutlined
                          className={styles.muted}
                          style={{ cursor: 'grab' }}
                        />
                      )}
                      {i < last && (
                        <span className={styles.muted}>{i + 1}</span>
                      )}
                      <span>{condition(i)}</span>
                    </Flex>
                  </td>
                  <td>
                    <ArrowRightOutlined className={styles.muted} />
                  </td>
                  <td>
                    <MemberChips
                      members={r.members}
                      weighted={weighted}
                      policy={policyLabel}
                    />
                  </td>
                  <td>
                    <Flex justify="end" gap={2}>
                      {sortable &&
                        [-1, 1].map((n) => (
                          <Tooltip key={n} title={t(n === 1 ? 'down' : 'up')}>
                            <Button
                              type="text"
                              size="small"
                              disabled={i + n < 0 || i + n >= last}
                              icon={
                                n === 1 ? (
                                  <ArrowDownOutlined />
                                ) : (
                                  <ArrowUpOutlined />
                                )
                              }
                              aria-label={
                                t(n === 1 ? 'down' : 'up') + ' ' + (i + 1)
                              }
                              onClick={() => move(i, i + n)}
                            />
                          </Tooltip>
                        ))}
                      <Tooltip
                        title={intl.formatMessage({ id: 'common.button.edit' })}
                      >
                        <Button
                          size="small"
                          type="text"
                          icon={<EditOutlined />}
                          onClick={() => setEditing(i)}
                          aria-label={
                            intl.formatMessage({ id: 'common.button.edit' }) +
                            ' ' +
                            condition(i)
                          }
                        />
                      </Tooltip>
                    </Flex>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Form.Item shouldUpdate noStyle>
        {() => <Form.ErrorList errors={form.getFieldError(GROUPS_PATH)} />}
      </Form.Item>
      {unused.length > 0 && (
        <Typography.Text type="warning">
          {t('unused', { names: unused.map((m) => m.label).join(', ') })}
        </Typography.Text>
      )}
      {rules.slice(0, last).map((r, i) =>
        rules.slice(0, i).some((_, j) => condition(j) === condition(i)) ? (
          <Typography.Text key={r.group.name} type="warning">
            {t('duplicate', { n: i + 1 })}
          </Typography.Text>
        ) : null
      )}
      {editing !== null && (
        <RuleEditor
          group={
            rules[editing]?.group ?? {
              ...emptyGroupRow(),
              name: nextGroupName(
                rules.map((r) => r.group),
                targets
              )
            }
          }
          isNew={editing === -1}
          targets={primary}
          selected={editing === -1 ? [] : memberIds(rules[editing])}
          others={memberIds(other)}
          isDefault={editing === last}
          weighted={weighted}
          policyLabel={policyLabel}
          onDone={save}
          onCancel={() => setEditing(null)}
          onDelete={
            editing >= 0 && editing < last ? () => save(null) : undefined
          }
        />
      )}
      {preview && (
        <RoutePreview
          rules={rules}
          backup={backup}
          weighted={weighted}
          policyLabel={policyLabel}
          close={closePreview}
        />
      )}
    </Flex>
  );
}
