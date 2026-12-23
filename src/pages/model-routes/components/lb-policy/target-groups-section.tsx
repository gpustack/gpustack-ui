import {
  DeleteOutlined,
  EditOutlined,
  ExclamationCircleFilled,
  PlusOutlined,
  QuestionCircleOutlined,
  ThunderboltOutlined,
  VerticalAlignBottomOutlined
} from '@ant-design/icons';
import { ScrollerModal } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import {
  Button,
  Flex,
  Form,
  Input,
  Table,
  Tag,
  Tooltip,
  Typography
} from 'antd';
import { createStyles } from 'antd-style';
import type { ColumnsType } from 'antd/es/table';
import _ from 'lodash';
import { useEffect, useState } from 'react';
import {
  LB_DEFAULT_GROUP_NAME,
  LB_GROUP_CONTEXT_TYPE,
  LB_HEADER_MATCH_OPTIONS
} from '../../config';
import type {
  FormData,
  LbGroupFormItem,
  LbGroupHeaderFormItem
} from '../../config/types';
import { findFallbackRow } from '../../utils/fallback-target';
import {
  emptyGroupRow,
  findGroupWithoutMembers,
  groupsByModel,
  isCatchAllGroup,
  nextGroupName,
  validateGroup,
  validateGroups
} from '../../utils/lb-groups';
import TargetGroupItem from './target-group-item';

export const GROUPS_PATH: ['plugins', 'lb', 'groups'] = [
  'plugins',
  'lb',
  'groups'
];

// Register the row list without forwarding it to a DOM input.
const FieldRegistrar = ({ children }: { children?: React.ReactNode }) => (
  <>{children}</>
);

const useStyles = createStyles(({ css }) => ({
  // The entry points sit at the table's top-right, so the eye reads the list
  // first and the ways to grow it second. The row itself is an antd Flex.
  toolbar: css`
    margin-bottom: var(--ant-margin-sm);
  `,
  // Two inline actions would butt against each other with antd's link
  // padding; trim it to the gap.
  link: css`
    padding-inline: 6px;
  `,
  // Typography and clipping for a name cell; the row is an antd Flex.
  name: css`
    max-width: 100%;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  `,
  // Clipping, and the first child's share, for a value cell; the row is an
  // antd Flex.
  cell: css`
    min-width: 0;
    overflow: hidden;

    > *:first-child {
      flex: 1;
      min-width: 0;
    }
  `,
  // A `key: value` label chip, as the worker table's labels read: a quiet
  // bordered chip of plain text, not a colored tag.
  label: css`
    display: inline-block;
    max-width: 100%;
    padding-inline: 6px;
    line-height: 20px;
    font-size: var(--ant-font-size-sm);
    color: var(--ant-color-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    border: 1px solid var(--ant-color-border);
    border-radius: var(--ant-border-radius-sm);
    background-color: var(--ant-color-bg-container);
  `,
  value: css`
    font-family: var(--ant-font-family-code);
    font-size: var(--ant-font-size-sm);
    white-space: nowrap;
  `,
  cellAction: css`
    color: var(--ant-color-text-quaternary);

    &:hover {
      color: var(--ant-color-primary);
    }
  `
}));

const tagStyle = { marginInlineEnd: 0, lineHeight: '20px' } as const;

// Group tags take the list page's rounded tag shape, not antd's square.
const pillTag = { ...tagStyle, borderRadius: 12 } as const;

const mutedStyle = {
  fontSize: 'var(--ant-font-size-sm)',
  color: 'var(--ant-color-text-tertiary)'
} as const;

const valueStyle = {
  fontSize: 'var(--ant-font-size-sm)',
  fontFamily: 'var(--ant-font-family-code)',
  color: 'var(--ant-color-text)'
} as const;

interface GroupRow {
  group: LbGroupFormItem;
  index: number;
  // Display labels of the targets that list this group's name.
  members: string[];
}

// An absent condition is a dash rather than an empty cell, so the rows stay
// comparable at a glance.
const Dash = () => (
  <span style={{ ...valueStyle, color: 'var(--ant-color-text-tertiary)' }}>
    —
  </span>
);

// A resolved model name and the targets (by form index) that serve it.
export interface TargetsByModelEntry {
  model: string;
  indexes: number[];
}

// Exported for the collapse header's summary (forms/index.tsx), which
// lists the groups in order next to the section title.
export const GroupsSummary = () => {
  const intl = useIntl();
  const form = Form.useFormInstance<FormData>();
  const groups: LbGroupFormItem[] = Form.useWatch(GROUPS_PATH, form) || [];
  return (
    <Flex component="span" align="center" gap={6}>
      {groups.length === 0 ? (
        <span style={mutedStyle}>
          {intl.formatMessage({ id: 'routes.lb.groups.none' })}
        </span>
      ) : (
        groups.map((group, index) => (
          <Tag
            key={index}
            bordered={false}
            color="blue"
            style={{ borderRadius: 12, marginInlineEnd: 0, fontWeight: 400 }}
          >
            {group?.name?.trim() ||
              intl.formatMessage({ id: 'routes.lb.groups.unnamed' })}
          </Tag>
        ))
      )}
    </Flex>
  );
};

const TargetGroupsSection = ({
  getTargetsByModel,
  seedDefault = false
}: {
  // A new route starts with the `default` catch-all group, and its first
  // targets joined to it, so the route routes from the first save on.
  seedDefault?: boolean;
  // Targets grouped by their resolved model name (targets.tsx); "By model
  // name" builds one group per entry and joins those targets to it, and
  // the cards name their members by it.
  getTargetsByModel?: () => TargetsByModelEntry[];
}) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const form = Form.useFormInstance<FormData>();
  // Input values must update synchronously; useWatch notifies in a later task.
  const [groups, setGroups] = useState<LbGroupFormItem[]>(
    () => form.getFieldValue(GROUPS_PATH) || []
  );
  // The open editor: the row being edited (null = adding) and its draft.
  // Nothing reaches the store until Save.
  const [editor, setEditor] = useState<{
    index: number | null;
    draft: LbGroupFormItem;
  } | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);
  const targets: FormData['targets'] = Form.useWatch('targets', form) || [];
  // Watched, not read from the store: the targets table sets and unsets the
  // fallback by writing this pointer alone, and the members column and the
  // orphan rule must follow that -- which rows route through groups is what
  // both are about.
  const fallbackTarget = Form.useWatch('fallback_target', form);
  // The store is filled after mount when a route is opened for edit (and
  // by the seeding effect above), so the local copy follows it: an edition
  // would otherwise start with an empty list while the header summary --
  // which watches the store -- already names the groups.
  const storedGroups: LbGroupFormItem[] = Form.useWatch(GROUPS_PATH, form);
  useEffect(() => {
    // `undefined` is what a reset leaves behind: the drawer closed, and the
    // list it showed must not outlive the session as rows the store no
    // longer holds.
    const next = storedGroups ?? [];
    if (!_.isEqual(next, groups)) {
      setGroups(next);
    }
  }, [storedGroups]);
  // The form always owns the group list, so the list must exist in the store
  // even for a route that never had one: otherwise the submit diff has
  // nothing to compare the stored definitions against.
  useEffect(() => {
    if (form.getFieldValue(GROUPS_PATH) != null) {
      return;
    }
    if (!seedDefault) {
      form.setFieldValue(GROUPS_PATH, []);
      return;
    }
    const rows = [{ ...emptyGroupRow(), name: LB_DEFAULT_GROUP_NAME }];
    setGroups(rows);
    form.setFieldValue(GROUPS_PATH, rows);
    // Targets seeded before this effect (the create form opens with one
    // row) join the catch-all, the same as a target added after it. Create
    // only (seedDefault), where no fallback has been set yet; the fallback
    // tier is kept out of groups elsewhere (targets.tsx).
    const current: FormData['targets'] = form.getFieldValue('targets') || [];
    form.setFieldValue(
      'targets',
      current.map((target) =>
        target?.groups?.length
          ? target
          : { ...target, groups: [LB_DEFAULT_GROUP_NAME] }
      )
    );
  }, [form, seedDefault]);

  const updateGroups = (rows: LbGroupFormItem[]) => {
    setGroups(rows);
    form.setFieldValue(GROUPS_PATH, rows);
    // setFieldValue does not trigger validation; re-run it while an error is
    // showing so a fixed row clears its message.
    if (form.getFieldError(GROUPS_PATH).length) {
      form.validateFields([GROUPS_PATH]).catch(() => {});
    }
  };

  // Membership is the other half of the list rule: a change made in the
  // targets table can fix or break it -- a membership picked, or the
  // fallback moved onto or off a row -- so the rule re-runs while its error
  // is showing, as it does on a groups edit (updateGroups).
  useEffect(() => {
    if (form.getFieldError(GROUPS_PATH).length) {
      form.validateFields([GROUPS_PATH]).catch(() => {});
    }
  }, [form, targets, fallbackTarget]);

  // Rewrite target memberships in the form store. Removals send an explicit
  // empty list where the list becomes empty -- an omitted `groups` means
  // "leave untouched" on the server -- and leave unrelated targets alone so
  // their rows register no phantom change.
  const patchMemberships = (rewrite: (names: string[]) => string[]) => {
    // Read the store, not the watched value: a removal and a rename in one
    // tick would otherwise build the second on a list the first has left.
    const currentTargets: FormData['targets'] =
      form.getFieldValue('targets') || [];
    form.setFieldValue(
      'targets',
      currentTargets.map((target) => {
        if (!target?.groups?.length) {
          return target;
        }
        const current = target.groups;
        const next = rewrite(current);
        return next.length === current.length &&
          next.every((name, i) => name === current[i])
          ? target
          : { ...target, groups: next };
      })
    );
  };

  // New groups land first, next to the add entry -- and so ahead of the
  // `default` catch-all, which must stay last under first-match.
  const insertGroups = (rows: LbGroupFormItem[]) =>
    updateGroups([...rows, ...groups]);

  // One group per model the targets resolve to, named after the model, with
  // every target serving it joined -- a shortcut over adding a group and
  // renaming it. No condition is written; the user fills those in, and until
  // they do the rows are catch-alls ahead of `default`: the list marks them
  // and validateGroups holds the save. Targets whose model is not resolved
  // yet (no deployment / provider picked) get no group.
  const addGroupsByModel = () => {
    const entries = getTargetsByModel?.() || [];
    const created = groupsByModel(
      entries.map((entry) => entry.model),
      groups.map((group) => group.name.trim())
    );
    if (!created.length) {
      return;
    }
    // Read the store, not the watched value (see patchMemberships).
    const currentTargets: FormData['targets'] =
      form.getFieldValue('targets') || [];
    const joins: string[][] = currentTargets.map(() => []);
    entries.forEach((entry, i) => {
      entry.indexes.forEach((index) => {
        if (joins[index] && !joins[index].includes(created[i].group.name)) {
          joins[index].push(created[i].group.name);
        }
      });
    });
    form.setFieldValue(
      'targets',
      currentTargets.map((target, index) =>
        joins[index].length
          ? {
              ...target,
              // A row may already list a name the shortcut generated (a
              // dangling one, kept listed so it can be removed): joined
              // once, not twice.
              groups: _.uniq([...(target?.groups || []), ...joins[index]])
            }
          : target
      )
    );
    insertGroups(created.map((entry) => entry.group));
  };

  const removeGroup = (index: number) => {
    const name = groups[index]?.name?.trim();
    updateGroups(groups.filter((_group, i) => i !== index));
    if (name) {
      patchMemberships((names) => names.filter((n) => n !== name));
    }
  };

  // Move a row to last place, where a group without conditions belongs
  // under first-match. Nothing else moves: the order of the others is the
  // user's, and this is the one reorder the list needs.
  const moveToEnd = (index: number) => {
    const row = groups[index];
    if (!row || index === groups.length - 1) {
      return;
    }
    updateGroups([...groups.filter((_group, i) => i !== index), row]);
  };

  const updateGroup = (index: number, next: LbGroupFormItem) =>
    updateGroups(groups.map((group, i) => (i === index ? next : group)));

  // Saving an edit writes the whole row; a changed name follows the targets
  // that list the old one, so the membership survives instead of turning
  // into a dangling reference.
  const saveEdit = (index: number, next: LbGroupFormItem) => {
    const previous = groups[index]?.name?.trim();
    updateGroup(index, next);
    const name = next.name.trim();
    if (previous && previous !== name) {
      // A row that already lists the new name (a dangling one) ends up
      // listing it once, not twice.
      patchMemberships((names) =>
        _.uniq(names.map((n) => (n === previous ? name : n)))
      );
    }
  };

  const openAdd = () => {
    // A new group starts as an empty Custom group named the first free
    // `group-N` until the user renames it in the editor.
    setEditorError(null);
    setEditor({
      index: null,
      draft: { ...emptyGroupRow(), name: nextGroupName(groups) }
    });
  };

  const openEdit = (index: number) => {
    setEditorError(null);
    setEditor({ index, draft: _.cloneDeep(groups[index]) });
  };

  // The modal's Save is the gate for the edited row, checked against the
  // other rows' names; the list rule (validateGroups, registered hidden)
  // stays the drawer's own gate for everything already in the list.
  const saveEditor = () => {
    if (!editor) {
      return;
    }
    // The name is stored trimmed, whatever was typed around it.
    const draft = { ...editor.draft, name: editor.draft.name.trim() };
    const others = new Set(
      groups
        .filter((_group, i) => i !== editor.index)
        .map((group) => group.name.trim())
    );
    const messageId = validateGroup(draft, others);
    if (messageId) {
      setEditorError(intl.formatMessage({ id: messageId }));
      return;
    }
    // `default` is the seeded catch-all's name: the list treats that name
    // as read-only and last, so it is not a name a new or a renamed group
    // may take -- the catch-all cannot be re-created ahead of the others.
    if (draft.name === LB_DEFAULT_GROUP_NAME) {
      setEditorError(
        intl.formatMessage({ id: 'routes.lb.groups.default.reserved' })
      );
      return;
    }
    // A row without conditions is the catch-all and shadows every group
    // after it, so it is only valid in last place. That is the list's rule
    // (validateGroups), not the editor's: the list marks the row, refuses
    // the save with a message, and offers the move to last -- checked here,
    // the editor could only refuse, with a remedy it cannot offer.
    if (editor.index == null) {
      insertGroups([draft]);
    } else {
      saveEdit(editor.index, draft);
    }
    setEditor(null);
  };

  const addLabel = intl.formatMessage({ id: 'routes.lb.groups.add' });
  const editTitle = intl.formatMessage({ id: 'routes.lb.groups.editTitle' });
  const removeTitle = intl.formatMessage({ id: 'routes.lb.groups.remove' });
  const moveToEndTitle = intl.formatMessage({
    id: 'routes.lb.groups.moveToEnd'
  });

  const headerLabel = intl.formatMessage({ id: 'routes.lb.groups.header' });
  const lengthLabel = intl.formatMessage({ id: 'routes.lb.groups.length' });
  const bytesLabel = intl.formatMessage({
    id: 'routes.lb.groups.lengthUnit.bytes'
  });
  const tokensLabel = intl.formatMessage({
    id: 'routes.lb.groups.lengthUnit.tokens'
  });
  const imageLabel = intl.formatMessage({ id: 'routes.lb.groups.imageShort' });
  const membersLabel = intl.formatMessage({ id: 'routes.lb.groups.members' });
  const unnamedLabel = intl.formatMessage({ id: 'routes.lb.groups.unnamed' });
  const matchLabel = (type: string) =>
    intl.formatMessage({
      id: LB_HEADER_MATCH_OPTIONS.find((option) => option.value === type)
        ?.label as string
    });

  // Rows that route through groups: every target but the fallback, whose
  // memberships the gateway ignores. They stay in the store for when the
  // role moves on, so they are filtered out wherever membership counts --
  // the members column here and the list rule's orphan check.
  //
  // The row is found with findFallbackRow, not isFallbackTarget alone: a
  // pointer with neither id nor rowKey (a row registered from the provider
  // page before it got one, a route loaded from older data) is named by its
  // source only, and the identity check would leave it counted as a member
  // -- a group whose one member is the fallback would pass here and be
  // dropped by the gateway.
  const fallbackRow = findFallbackRow(fallbackTarget, targets);
  const isRouted = (target: FormData['targets'][number]) =>
    target !== fallbackRow;
  // The same filter over another copy of the list (the store's), where the
  // watched row's identity does not carry: find the row in that list.
  const routedOf = (list: FormData['targets']) => {
    const row = findFallbackRow(fallbackTarget, list);
    return list.filter((target) => target !== row);
  };

  // Members of each group by target display label: the resolved model name
  // where there is one, the row number otherwise.
  const membersOf = (name: string) => {
    const byIndex = new Map<number, string>();
    (getTargetsByModel?.() || []).forEach((entry) =>
      entry.indexes.forEach((index) => byIndex.set(index, entry.model))
    );
    return targets
      .map((target, index) =>
        target?.groups?.includes(name) && isRouted(target)
          ? (byIndex.get(index) ?? `#${index + 1}`)
          : null
      )
      .filter((label): label is string => label != null);
  };

  // A group's conditions as compact tags: `header=value` (a trailing * for
  // a prefix match), the context bound range, the image flag printed as a
  // boolean, and a stored model condition (no editor).
  // Header conditions as plain `name: value` labels in the worker table's
  // label style (a trailing * for a prefix match; the tooltip names the
  // match type).
  const headerLabels = (group: LbGroupFormItem): React.ReactNode => {
    const labels: React.ReactNode[] = [];
    (group.headers || []).forEach((header: LbGroupHeaderFormItem, i) => {
      if (!header?.name?.trim()) {
        return;
      }
      labels.push(
        <Tooltip
          key={`h${i}`}
          title={`${headerLabel} · ${matchLabel(header.type)}`}
        >
          <span className={styles.label}>
            {header.name}: {header.value || '…'}
            {header.type === 'prefix' ? '*' : ''}
          </span>
        </Tooltip>
      );
    });
    return labels.length ? (
      <Flex align="center" gap={6} wrap>
        {labels}
      </Flex>
    ) : (
      <Dash />
    );
  };

  // The context bound as plain text naming its unit, e.g. `Bytes: >=100`,
  // `Tokens: 100 ~ 1000`, `Tokens <=100`; the column title is unit-agnostic.
  const lengthText = (group: LbGroupFormItem): React.ReactNode => {
    const context = group.context;
    if (!context || (context.min == null && context.max == null)) {
      return <Dash />;
    }
    const unit =
      context.type === LB_GROUP_CONTEXT_TYPE.tokens ? tokensLabel : bytesLabel;
    // Closed bounds: the server's match is min <= size <= max.
    const bound =
      context.min != null && context.max != null
        ? `${context.min} ~ ${context.max}`
        : context.min != null
          ? `>= ${context.min}`
          : `<= ${context.max}`;
    return (
      <span className={styles.value}>
        {unit}: {bound}
      </span>
    );
  };

  const columns: ColumnsType<GroupRow> = [
    {
      title: intl.formatMessage({ id: 'routes.lb.groups.name' }),
      key: 'name',
      width: 160,
      render: (_, row) => {
        const isDefault = row.group.name.trim() === LB_DEFAULT_GROUP_NAME;
        const tipsId = isDefault ? 'routes.lb.groups.default.tips' : undefined;
        // A row without conditions ahead of another shadows it under
        // first-match (the shape "By model name" starts from): marked here,
        // since the list rule's message has no row to sit on.
        const shadowsRest =
          row.index < groups.length - 1 && isCatchAllGroup(row.group);
        return (
          <Flex component="span" align="center" gap={4} className={styles.name}>
            <Tooltip title={row.group.name.trim() || unnamedLabel}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {row.group.name.trim() || unnamedLabel}
              </span>
            </Tooltip>
            {tipsId && (
              <Tooltip title={intl.formatMessage({ id: tipsId })}>
                <QuestionCircleOutlined
                  style={{
                    flex: 'none',
                    fontSize: 12,
                    color: 'var(--ant-color-text-tertiary)',
                    cursor: 'help'
                  }}
                />
              </Tooltip>
            )}
            {shadowsRest && (
              <Tooltip
                title={intl.formatMessage({
                  id: 'routes.lb.groups.catchAllNotLast'
                })}
              >
                <ExclamationCircleFilled
                  style={{
                    flex: 'none',
                    fontSize: 12,
                    color: 'var(--ant-color-warning)',
                    cursor: 'help'
                  }}
                />
              </Tooltip>
            )}
          </Flex>
        );
      }
    },
    {
      title: headerLabel,
      key: 'headers',
      render: (_, row) => (
        <Flex align="center" gap={4} className={styles.cell}>
          {headerLabels(row.group)}
        </Flex>
      )
    },
    {
      title: lengthLabel,
      key: 'context',
      width: 180,
      render: (_, row) => (
        <Flex align="center" gap={4} className={styles.cell}>
          {lengthText(row.group)}
        </Flex>
      )
    },
    {
      title: imageLabel,
      key: 'image',
      width: 100,
      render: (_, row) =>
        row.group.hasImage == null ? (
          <Dash />
        ) : (
          // The image flag is a boolean answer, so it reads as a status
          // pill (green for yes, red for no), not as a stretched block.
          <Tag
            bordered={false}
            color={row.group.hasImage ? 'success' : 'error'}
            style={pillTag}
          >
            {intl.formatMessage({
              id: row.group.hasImage
                ? 'routes.lb.groups.image.statusYes'
                : 'routes.lb.groups.image.statusNo'
            })}
          </Tag>
        )
    },
    {
      title: membersLabel,
      key: 'members',
      width: 300,
      render: (_, row) => (
        <Flex align="center" gap={4} className={styles.cell}>
          {row.members.length === 0 ? (
            // Warning, not muted: a group no target lists is refused on
            // save (the gateway drops unreferenced groups), and this is
            // the row state that says so.
            <span
              style={{
                ...mutedStyle,
                color: 'var(--ant-color-warning)'
              }}
            >
              {intl.formatMessage({ id: 'routes.lb.groups.noMembers' })}
            </span>
          ) : (
            <Flex align="center" gap={4} wrap>
              {row.members.map((member, i) => (
                <Tag key={i} bordered={false} style={pillTag}>
                  {member}
                </Tag>
              ))}
            </Flex>
          )}
        </Flex>
      )
    },
    {
      title: '',
      key: 'actions',
      width: 96,
      render: (_, row) => {
        // The catch-all has no conditions to edit; only its membership
        // is, from the targets.
        const readOnly = row.group.name.trim() === LB_DEFAULT_GROUP_NAME;
        // Right-aligned, so the delete icon sits on one line down the
        // column whether or not the row has an edit icon before it.
        return (
          <Flex align="center" justify="flex-end" gap={4}>
            {!readOnly && (
              <Button
                type="text"
                size="small"
                className={styles.cellAction}
                aria-label={`${editTitle} ${row.group.name}`}
                title={editTitle}
                icon={<EditOutlined />}
                onClick={() => openEdit(row.index)}
              />
            )}
            {/* The way out of the catch-all rule for a row that was stored
                ahead of others (a route configured through the API): move
                it last, where a group without conditions belongs. Available
                on the read-only catch-all too -- its place is not a
                condition. */}
            <Button
              type="text"
              size="small"
              className={styles.cellAction}
              aria-label={`${moveToEndTitle} ${row.group.name}`}
              title={moveToEndTitle}
              icon={<VerticalAlignBottomOutlined />}
              disabled={row.index === groups.length - 1}
              onClick={() => moveToEnd(row.index)}
            />
            <Button
              type="text"
              size="small"
              className={styles.cellAction}
              aria-label={`${removeTitle} ${row.group.name}`}
              title={removeTitle}
              icon={<DeleteOutlined />}
              onClick={() => removeGroup(row.index)}
            />
          </Flex>
        );
      }
    }
  ];

  const rows: GroupRow[] = groups.map((group, index) => ({
    group,
    index,
    members: membersOf(group.name.trim())
  }));

  return (
    <div data-field="lb_groups">
      <Form.Item
        name={GROUPS_PATH}
        hidden
        noStyle
        rules={[
          {
            validator(rule, value) {
              const messageId = validateGroups(value);
              if (messageId) {
                return Promise.reject(intl.formatMessage({ id: messageId }));
              }
              // The gateway only renders groups a target references and
              // drops the rest at reconciliation, so a group saved without
              // a member would be gone on the next edit: refused here,
              // naming the group. Memberships are read from the store, the
              // fallback row's left out (it does not route through groups).
              // Checked against the routed rows even when there are none: a
              // route whose every target is the fallback has nothing to be
              // a member, and its groups -- the seeded default included --
              // would be saved only to be dropped. The message names the
              // remedy (remove the group), so this blocks with a way out
              // rather than silently discarding.
              const routed = routedOf(form.getFieldValue('targets') || []);
              const orphan = findGroupWithoutMembers(value, routed);
              return orphan
                ? Promise.reject(
                    intl.formatMessage(
                      { id: 'routes.lb.groups.noMembersRequired' },
                      { name: orphan.name.trim() }
                    )
                  )
                : Promise.resolve();
            }
          }
        ]}
      >
        <FieldRegistrar />
      </Form.Item>
      {/* The list rule's message (an orphan group, a catch-all ahead of
          another), under the table it is about: the field itself is
          hidden, and a failed submit only scrolls here. Re-rendered on
          every store change so a fixed row clears it (updateGroups and the
          membership effect re-run the rule). */}
      <Form.Item noStyle shouldUpdate={() => true}>
        {() => (
          <Typography.Paragraph type="danger" style={{ marginBottom: 0 }}>
            <Form.ErrorList errors={form.getFieldError(GROUPS_PATH)} />
          </Typography.Paragraph>
        )}
      </Form.Item>
      {/* The entry points, top-right of the list: a blank group, or the
          by-model shortcut (one group per resolved target model, each
          joined by the targets serving it). */}
      <Flex
        justify="flex-end"
        align="center"
        gap="var(--ant-margin-xs)"
        className={styles.toolbar}
      >
        <Button
          type="link"
          size="small"
          className={styles.link}
          onClick={openAdd}
          data-field="lb_groups_add"
        >
          <PlusOutlined />
          {addLabel}
        </Button>
        {/* A real link button: greyed-out text reads as disabled. */}
        <Button
          type="link"
          size="small"
          className={styles.link}
          icon={<ThunderboltOutlined />}
          onClick={addGroupsByModel}
        >
          {intl.formatMessage({ id: 'routes.lb.groups.byModel' })}
        </Button>
      </Flex>
      <Table<GroupRow>
        size="small"
        pagination={false}
        rowKey={(row) => String(row.index)}
        dataSource={rows}
        columns={columns}
        onRow={(row) =>
          ({
            'data-field': `lb_group_${row.index}`
          }) as React.HTMLAttributes<HTMLElement>
        }
      />
      <ScrollerModal
        title={
          editor?.index == null
            ? intl.formatMessage({ id: 'routes.lb.groups.addTitle' })
            : editTitle
        }
        open={editor != null}
        width={640}
        onCancel={() => setEditor(null)}
        footer={
          <Flex justify="end" gap={16}>
            <Button style={{ minWidth: 88 }} onClick={() => setEditor(null)}>
              {intl.formatMessage({ id: 'common.button.cancel' })}
            </Button>
            <Button
              type="primary"
              style={{ minWidth: 88 }}
              onClick={saveEditor}
            >
              {intl.formatMessage({ id: 'common.button.save' })}
            </Button>
          </Flex>
        }
      >
        {editor && (
          <Flex vertical gap={16}>
            <div>
              <Typography.Text>
                {intl.formatMessage({ id: 'routes.lb.groups.name' })}
              </Typography.Text>
              {/* The text above is visual; the input carries the label
                  itself, so it does not depend on a placeholder that
                  disappears while editing. */}
              <Input
                autoFocus
                aria-label={intl.formatMessage({ id: 'routes.lb.groups.name' })}
                value={editor.draft.name}
                placeholder={intl.formatMessage({
                  id: 'routes.lb.groups.namePlaceholder'
                })}
                onChange={(e) =>
                  setEditor({
                    ...editor,
                    draft: { ...editor.draft, name: e.target.value }
                  })
                }
                onPressEnter={saveEditor}
              />
            </div>
            <TargetGroupItem
              item={editor.draft}
              onChange={(next) => setEditor({ ...editor, draft: next })}
            />
            {editorError && (
              <Typography.Paragraph type="danger" style={{ marginBottom: 0 }}>
                {editorError}
              </Typography.Paragraph>
            )}
          </Flex>
        )}
      </ScrollerModal>
    </div>
  );
};

export default TargetGroupsSection;
