import type { useIntl } from '@umijs/max';
import { LB_DEFAULT_GROUP_NAME } from '../config';
import type { LbGroupFormItem, RouteTargetFormItem } from '../config/types';
import { fallbackStatusCodes, findFallbackRow } from './fallback-target';
import { emptyGroupRow, isCatchAllGroup, nextGroupName } from './lb-groups';
import type { RuleTarget } from './rule-draft';

export interface RequestSample {
  hasImage?: boolean;
  bytes?: number;
  tokens?: number;
  headers: Array<{ name: string; value: string }>;
}

export const targetShare = (
  target: Pick<RuleTarget, 'weight' | 'ready'>,
  members: Pick<RuleTarget, 'weight' | 'ready'>[]
) => {
  const total = members.reduce(
    (sum, m) => sum + (m.ready === false ? 0 : m.weight),
    0
  );
  if (target.ready === false || total <= 0) return '—';
  const percent = (100 * target.weight) / total;
  if (percent > 99.9 && percent < 100) return '>99.9%';
  return percent > 0 && percent < 0.1
    ? '<0.1%'
    : `${Number(percent.toFixed(1))}%`;
};

export function conditionText(
  group: LbGroupFormItem,
  intl: ReturnType<typeof useIntl>
): string {
  const parts: string[] = [];
  if (group.hasImage != null)
    parts.push(
      intl.formatMessage({
        id: group.hasImage
          ? 'routes.lb.groups.image.yes'
          : 'routes.lb.groups.image.no'
      })
    );
  if (group.context) {
    const { type, min, max } = group.context;
    const unit = intl.formatMessage({
      id:
        type === 'tokens'
          ? 'routes.lb.groups.lengthUnit.tokens'
          : 'routes.lb.groups.lengthUnit.bytes'
    });
    const format = (value: number) => intl.formatNumber(value);
    const range =
      min != null && max != null
        ? `${format(min)}–${format(max)}`
        : min != null
          ? `≥ ${format(min)}`
          : max != null
            ? `≤ ${format(max)}`
            : '—';
    parts.push(range + ' ' + unit);
  }
  for (const h of group.headers) {
    parts.push(`${h.name} ${h.type === 'prefix' ? '^=' : '='} ${h.value}`);
  }
  return parts.join(
    ' ' + intl.formatMessage({ id: 'routes.lb.preview.and' }) + ' '
  );
}

export function matchesRequest(group: LbGroupFormItem, sample: RequestSample) {
  if (group.hasImage != null && sample.hasImage !== group.hasImage)
    return false;
  if (group.context) {
    const { type, min, max } = group.context;
    const n = type === 'tokens' ? sample.tokens : sample.bytes;
    if (n == null || (min != null && n < min) || (max != null && n > max))
      return false;
  }
  return group.headers.every(({ name, value, type }) => {
    const actual = sample.headers.find(
      (h) => h.name.trim().toLowerCase() === name.trim().toLowerCase()
    )?.value;
    return type === 'prefix' ? !!actual?.startsWith(value) : actual === value;
  });
}

export type TargetLabels = {
  labels: string[];
  ready?: (boolean | undefined)[];
};
export type PreviewRule = {
  group: LbGroupFormItem;
  members: RuleTarget[];
  implicit: boolean;
};

export function routeRules(
  groups: LbGroupFormItem[],
  targets: RouteTargetFormItem[],
  pointer: RouteTargetFormItem | null,
  info: TargetLabels
) {
  const standby = findFallbackRow(pointer, targets);
  const row = (t: RouteTargetFormItem, index: number): RuleTarget => ({
    index,
    label:
      info.labels[index] ||
      t.overridden_model_name ||
      (t.model_id ? '#' + t.model_id : ''),
    weight: t.weight ?? 0,
    ready: info.ready?.[index]
  });
  const primary = targets.flatMap((t, i) =>
    t && t !== standby && (t.model_id || t.provider_id) ? [row(t, i)] : []
  );
  const backup =
    standby && (standby.model_id || standby.provider_id)
      ? {
          ...row(standby, targets.indexOf(standby)),
          codes: fallbackStatusCodes(standby, pointer)
        }
      : undefined;
  const rules: PreviewRule[] = groups.map((group) => ({
    group,
    implicit: false,
    members: primary.filter((t) =>
      targets[t.index].groups?.includes(group.name)
    )
  }));
  // With no final catch-all the gateway leaves unmatched requests unrestricted.
  // Represent this as a virtual row until the user changes its membership.
  const explicit =
    rules.length > 0 && isCatchAllGroup(rules[rules.length - 1].group);
  if (!explicit)
    rules.push({
      group: {
        ...emptyGroupRow(),
        name: nextGroupName(groups, targets, LB_DEFAULT_GROUP_NAME)
      },
      members: primary,
      implicit: true
    });
  return { rules, primary, backup, other: rules[rules.length - 1] };
}

export const memberIds = (rule: PreviewRule) =>
  rule.members.map((m) => m.index);

// Index -1 inserts a condition just above the final row. Target indices are
// always form indices, independent of the table's primary/standby sort.
export function writeRule(
  rules: PreviewRule[],
  targets: RouteTargetFormItem[],
  index: number,
  group: LbGroupFormItem | null,
  selected: number[] = [],
  others: number[] = []
) {
  const other = rules[rules.length - 1];
  const original = rules[index];
  const editOther = original === other;
  const writeOther =
    group &&
    (editOther ||
      !other.implicit ||
      other.members.some((m) => !others.includes(m.index)));
  const groups = rules
    .slice(0, -1)
    .flatMap((r, i) => (index === i ? (group ? [group] : []) : [r.group]));
  if (index === -1 && group) groups.push(group);
  if (writeOther || !other.implicit) groups.push(other.group);
  const rows = targets.map((t, i) => {
    const names = [...(t.groups || [])];
    const setMember = (
      oldName: string | undefined,
      newName: string | undefined,
      include: boolean
    ) => {
      const pos = oldName ? names.indexOf(oldName) : -1;
      if (pos < 0) {
        if (include && newName && !names.includes(newName)) names.push(newName);
      } else if (include && newName) names[pos] = newName;
      else names.splice(pos, 1);
    };
    if (!editOther)
      setMember(original?.group.name, group?.name, selected.includes(i));
    if (writeOther)
      setMember(other.group.name, other.group.name, others.includes(i));
    return { ...t, groups: names };
  });
  return { groups, targets: rows };
}

export function tryRequest(
  rules: PreviewRule[],
  sample: RequestSample,
  unavailable: boolean
) {
  const index = rules.findIndex((r) => matchesRequest(r.group, sample));
  const matched = rules[index];
  const ready = unavailable
    ? []
    : matched?.members.filter((t) => t.ready !== false) || [];
  return { index, matched, ready };
}
