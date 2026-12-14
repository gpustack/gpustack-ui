import {
  DownOutlined,
  MinusOutlined,
  PlusOutlined,
  QuestionCircleOutlined
} from '@ant-design/icons';
import {
  Input as CoreInput,
  Select as CoreSelect,
  InputNumber
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Dropdown, Flex, Tooltip } from 'antd';
import { createStyles } from 'antd-style';
import {
  LB_GROUP_CONTEXT_OPTIONS,
  LB_HEADER_MATCH_OPTIONS
} from '../../config';
import type {
  LbGroupContextFormItem,
  LbGroupFormItem,
  LbGroupHeaderFormItem
} from '../../config/types';
import { emptyContextCondition, emptyHeaderRow } from '../../utils/lb-groups';

const useStyles = createStyles(({ css }) => ({
  // Same typography as the Route Targets heading (forms/targets.tsx): the
  // row layout is an antd Flex at the usage site.
  sectionTitle: css`
    font-size: 14px;
    font-weight: 500;
  `,
  // The core InputNumber's `style` reaches its inner input, not its bordered
  // wrapper, and that wrapper is content-width by default: the flex share
  // is given by this container, and the wrapper (its first child) is told
  // to fill it.
  // The per-row remove control in place of MetadataList's circle button: a
  // quiet text icon, sized to the input box.
  remove: css`
    flex: none;
    color: var(--ant-color-text-tertiary);

    &:hover {
      color: var(--ant-color-text);
    }
  `,
  bound: css`
    flex: 1 1 0;
    min-width: 0;

    > div {
      width: 100%;
    }
  `,
  // The unit select's container: content-width, not a flex share, so the two
  // bound inputs split the rest equally. Wide enough for the longest option
  // ("Tokens (est.)" and its translations) plus the arrow, without ellipsis.
  unit: css`
    flex: none;
    width: 160px;
  `
}));

interface TargetGroupItemProps {
  item: LbGroupFormItem;
  onChange: (next: LbGroupFormItem) => void;
}

// The "(?)" after a row label: the field's explanation lives on the label,
// not as a hint line, per the plugin cards' compact layout.
const LabelWithHelp = ({
  labelId,
  tipsId
}: {
  labelId: string;
  tipsId: string;
}) => {
  const intl = useIntl();
  return (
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
};

// Whole-number input hygiene for the content-length bounds: ignore keys
// that are not a digit (modifier / navigation / editing keys are multi-char
// key names and pass), and strip anything else from the text before antd
// parses it (covers paste and IME input). A chord with Ctrl / Cmd is left
// alone: Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+Z are one-character keys too, and
// blocking them would make the field uneditable by keyboard.
const blockNonDigit = (e: React.KeyboardEvent<HTMLInputElement>) => {
  if (e.ctrlKey || e.metaKey) {
    return;
  }
  if (e.key.length === 1 && !/\d/.test(e.key)) {
    e.preventDefault();
  }
};
const digitsOnly = (value?: string) => (value || '').replace(/[^\d]/g, '');

// A condition block: its title (with the help icon) under a
// Route-Targets-style heading, the add action on the right of that heading
// when the condition is optional and not yet present, the control(s) below.
const ConditionSection = ({
  labelId,
  tipsId,
  action,
  children
}: {
  labelId: string;
  tipsId: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
}) => {
  const { styles } = useStyles();
  return (
    <Flex vertical>
      <Flex
        justify="space-between"
        align="center"
        style={{ minHeight: 40, marginBottom: 8, paddingInline: 5 }}
      >
        <span className={styles.sectionTitle}>
          <LabelWithHelp labelId={labelId} tipsId={tipsId} />
        </span>
        {action}
      </Flex>
      {children}
    </Flex>
  );
};

// The "＋ Add …" link every optional condition is created with, and the
// matching per-row remove control: the same pair for headers, the context
// bounds and the image flag, so a group grows conditions one way only.
const AddCondition = ({
  labelId,
  onAdd
}: {
  labelId: string;
  onAdd: () => void;
}) => {
  const intl = useIntl();
  return (
    <Button type="link" size="small" onClick={onAdd}>
      <PlusOutlined />
      {intl.formatMessage({ id: labelId })}
    </Button>
  );
};
const RemoveCondition = ({
  labelId,
  onRemove
}: {
  labelId: string;
  onRemove: () => void;
}) => {
  const intl = useIntl();
  const { styles } = useStyles();
  return (
    <Button
      type="text"
      size="small"
      className={styles.remove}
      aria-label={intl.formatMessage({ id: labelId })}
      title={intl.formatMessage({ id: labelId })}
      icon={<MinusOutlined />}
      onClick={onRemove}
    />
  );
};

// Two labelled whole-number inputs in equal halves; either bound may stay
// open. Shared by the conditions the plugin bounds the same way (bytes,
// estimated tokens).
const BoundsPair = ({
  min,
  max,
  onMin,
  onMax
}: {
  min: number | null;
  max: number | null;
  onMin: (value: number | null) => void;
  onMax: (value: number | null) => void;
}) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const bound = (
    labelId: string,
    value: number | null,
    onChange: (value: number | null) => void
  ) => (
    <Flex className={styles.bound}>
      <InputNumber
        min={0}
        precision={0}
        controls={false}
        // Digits only: a typed non-digit is blocked, a pasted one is
        // stripped before parsing.
        parser={digitsOnly}
        onKeyDown={blockNonDigit}
        label={intl.formatMessage({ id: labelId })}
        style={{ width: '100%' }}
        value={value}
        onChange={(next: any) => onChange((next as number) ?? null)}
      />
    </Flex>
  );
  return (
    <>
      {bound('routes.lb.groups.contextMin', min, onMin)}
      {bound('routes.lb.groups.contextMax', max, onMax)}
    </>
  );
};

// One group's editor. Every condition is optional and created the same way:
// a heading with an add link, which reveals the condition's row(s), each
// with its own remove control -- the header conditions (an unboxed list,
// one "name [exact|prefix] | value" row each, many allowed), the context
// bounds (one row: unit | min | max; bytes and estimated tokens are one
// condition with a unit, since the gateway evaluates bytes only when both
// are set), and the image flag (one row: a select whose two values are both
// conditions). The name is edited on the group's tab label
// (the section modal's Name field), so it is not repeated here; `model` has no editor and
// only round-trips a stored definition. Controlled by the parent's row
// state; every edit is reported up as the whole next row.
const TargetGroupItem = ({ item, onChange }: TargetGroupItemProps) => {
  const intl = useIntl();
  const { styles } = useStyles();

  // The match type shown in the name input's unit block. The options carry
  // locale ids, so the labels are resolved here (the core Select does it
  // itself; a plain antd Select would print the ids). A Dropdown over plain
  // text keeps the unit block's own fill visible and the label legible.
  const matchLabel = (type: string) =>
    intl.formatMessage({
      id: LB_HEADER_MATCH_OPTIONS.find((option) => option.value === type)
        ?.label as string
    });
  const matchMenu = (index: number) => ({
    items: LB_HEADER_MATCH_OPTIONS.map((option) => ({
      key: option.value,
      label: intl.formatMessage({ id: option.label as string })
    })),
    onClick: ({ key }: { key: string }) =>
      patchHeader(index, {
        type: key as LbGroupHeaderFormItem['type']
      })
  });
  const unitLabel = (type: string) =>
    intl.formatMessage({
      id: LB_GROUP_CONTEXT_OPTIONS.find((option) => option.value === type)
        ?.label as string
    });

  const patch = (next: Partial<LbGroupFormItem>) =>
    onChange({ ...item, ...next });

  const patchHeader = (index: number, next: Partial<LbGroupHeaderFormItem>) =>
    patch({
      headers: item.headers.map((header, i) =>
        i === index ? { ...header, ...next } : header
      )
    });

  // The context condition's row state: absent until added; the bounds
  // survive a unit change, so switching bytes <-> tokens is an edit of the
  // numbers rather than a re-entry.
  const patchContext = (next: Partial<LbGroupContextFormItem>) =>
    patch({
      context: { ...(item.context ?? emptyContextCondition()), ...next }
    });

  return (
    <Flex vertical gap="var(--ant-margin-xs)" style={{ flex: 1, minWidth: 0 }}>
      <ConditionSection
        labelId="routes.lb.groups.header"
        tipsId="routes.lb.groups.header.tips"
        action={
          <AddCondition
            labelId="routes.lb.groups.header.add"
            onAdd={() =>
              patch({ headers: [...item.headers, emptyHeaderRow()] })
            }
          />
        }
      >
        <Flex vertical gap={8}>
          {item.headers.map((header, index) => (
            // [header name [exact|prefix]] [value] [remove]: the match type
            // is the name input's unit block (addAfter), a dropdown over
            // its label. The name takes twice the value's width: it is the
            // longer text and its unit block eats into it.
            <Flex
              key={index}
              gap={8}
              align="center"
              style={{ flex: 1, minWidth: 0 }}
            >
              <CoreInput.Input
                trim={false}
                value={header.name}
                placeholder={intl.formatMessage({
                  id: 'routes.lb.groups.header.namePlaceholder'
                })}
                style={{ flex: 2, minWidth: 0 }}
                addAfter={
                  <Dropdown trigger={['click']} menu={matchMenu(index)}>
                    <Flex
                      component="span"
                      align="center"
                      gap={4}
                      style={{ cursor: 'pointer', userSelect: 'none' }}
                    >
                      {matchLabel(header.type)}
                      <DownOutlined style={{ fontSize: 10 }} />
                    </Flex>
                  </Dropdown>
                }
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  patchHeader(index, { name: e.target.value })
                }
              />
              <CoreInput.Input
                trim={false}
                value={header.value}
                placeholder={intl.formatMessage({
                  id: 'routes.lb.groups.header.valuePlaceholder'
                })}
                style={{ flex: 1, minWidth: 0 }}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  patchHeader(index, { value: e.target.value })
                }
              />
              <RemoveCondition
                labelId="routes.lb.groups.header.remove"
                onRemove={() =>
                  patch({
                    headers: item.headers.filter((_header, i) => i !== index)
                  })
                }
              />
            </Flex>
          ))}
        </Flex>
      </ConditionSection>
      <ConditionSection
        labelId="routes.lb.groups.context"
        tipsId="routes.lb.groups.context.tips"
        action={
          item.context == null ? (
            <AddCondition
              labelId="routes.lb.groups.context.add"
              onAdd={() => patch({ context: emptyContextCondition() })}
            />
          ) : undefined
        }
      >
        {item.context && (
          // [unit] [min] [max] [remove]: one condition, so one unit select
          // in front of the pair it governs.
          <Flex gap={8} align="center" style={{ flex: 1, minWidth: 0 }}>
            {/* CoreSelect is a `flex: 1` wrapper around the antd Select, and
                `className` / `style` reach only the inner one, so the flex
                share is given by this container -- the same way BoundsPair
                sizes its inputs -- and the wrapper fills it. */}
            <div className={styles.unit}>
              <CoreSelect
                style={{ width: '100%' }}
                value={item.context.type}
                options={LB_GROUP_CONTEXT_OPTIONS.map((option) => ({
                  value: option.value,
                  label: unitLabel(option.value)
                }))}
                onChange={(value: string) => patchContext({ type: value })}
              />
            </div>
            <BoundsPair
              min={item.context.min}
              max={item.context.max}
              onMin={(value) => patchContext({ min: value })}
              onMax={(value) => patchContext({ max: value })}
            />
            <RemoveCondition
              labelId="routes.lb.groups.context.remove"
              onRemove={() => patch({ context: null })}
            />
          </Flex>
        )}
      </ConditionSection>
      <ConditionSection
        labelId="routes.lb.groups.image"
        tipsId="routes.lb.groups.image.tips"
        action={
          item.hasImage == null ? (
            <AddCondition
              labelId="routes.lb.groups.image.add"
              onAdd={() => patch({ hasImage: true })}
            />
          ) : undefined
        }
      >
        {item.hasImage != null && (
          // [contains images | no image] [remove]. Both values are
          // conditions ("no vision" is a pool of its own); unset is the
          // removed row, not a third option. The select's value is a string
          // (core-ui's Select takes no booleans); the row keeps the bool.
          <Flex gap={8} align="center" style={{ flex: 1, minWidth: 0 }}>
            <CoreSelect
              style={{ flex: 1, minWidth: 0 }}
              value={String(item.hasImage)}
              options={[
                {
                  value: 'true',
                  label: intl.formatMessage({
                    id: 'routes.lb.groups.image.yes'
                  })
                },
                {
                  value: 'false',
                  label: intl.formatMessage({
                    id: 'routes.lb.groups.image.no'
                  })
                }
              ]}
              onChange={(value: string) =>
                patch({ hasImage: value === 'true' })
              }
            />
            <RemoveCondition
              labelId="routes.lb.groups.image.remove"
              onRemove={() => patch({ hasImage: null })}
            />
          </Flex>
        )}
      </ConditionSection>
    </Flex>
  );
};

export default TargetGroupItem;
