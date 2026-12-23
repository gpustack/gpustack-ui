import type { LbGroupFormItem, LbGroupHeaderFormItem } from '../config/types';
import { emptyGroupRow, emptyHeaderRow, validateGroup } from './lb-groups';

export type RuleCondition =
  | { kind: 'image'; hasImage: boolean }
  | ({ kind: 'header' } & LbGroupHeaderFormItem)
  | {
      kind: 'tokens' | 'bytes';
      operator: 'min' | 'max' | 'range';
      min: string;
      max: string;
    };

export type RuleKind = RuleCondition['kind'];
export interface RuleTarget {
  index: number;
  label: string;
  weight: number;
  ready?: boolean;
}

export function newCondition(kind: RuleKind): RuleCondition {
  if (kind === 'image') return { kind, hasImage: true };
  if (kind === 'header') return { kind, ...emptyHeaderRow() };
  return { kind, operator: 'min', min: '', max: '' };
}

// A rule has one image flag, one size measurement and any number of headers.
export function availableKinds(rows: RuleCondition[], index = -1): RuleKind[] {
  const peers = rows.filter((_, i) => i !== index);
  const kinds: RuleKind[] = [];
  if (!peers.some((r) => r.kind === 'image')) kinds.push('image');
  if (!peers.some((r) => r.kind === 'tokens' || r.kind === 'bytes')) {
    kinds.push('tokens', 'bytes');
  }
  kinds.push('header');
  return kinds;
}

export function conditionsFromGroup(group: LbGroupFormItem): RuleCondition[] {
  const rows: RuleCondition[] = [];
  if (group.hasImage != null) {
    rows.push({ kind: 'image', hasImage: group.hasImage });
  }
  if (group.context) {
    const { type, min, max } = group.context;
    rows.push({
      kind: type === 'tokens' ? 'tokens' : 'bytes',
      operator: min == null ? 'max' : max == null ? 'min' : 'range',
      min: String(min ?? ''),
      max: String(max ?? '')
    });
  }
  for (const h of group.headers) rows.push({ kind: 'header', ...h });
  return rows;
}

// Keep bounds as text while typing. Never round a decimal, strip a minus
// sign, or treat an empty field as zero when constructing a routing rule.
function readBound(value: string) {
  return /^\d+$/.test(value) && Number.isSafeInteger(Number(value))
    ? Number(value)
    : null;
}

export function buildRule(
  name: string,
  rows: RuleCondition[],
  isDefault: boolean
) {
  const group = { ...emptyGroupRow(), name: name.trim() };
  if (isDefault) return { group, error: null };
  if (!rows.length)
    return { group, error: 'routes.lb.ruleEditor.needCondition' };
  for (const row of rows) {
    if (row.kind === 'image') {
      group.hasImage = row.hasImage;
    } else if (row.kind === 'header') {
      group.headers.push({
        type: row.type,
        name: row.name.trim(),
        value: row.value
      });
    } else {
      const min = row.operator === 'max' ? null : readBound(row.min);
      const max = row.operator === 'min' ? null : readBound(row.max);
      if (
        (row.operator !== 'max' && min == null) ||
        (row.operator !== 'min' && max == null)
      ) {
        return { group, error: 'routes.lb.ruleEditor.invalidBound' };
      }
      group.context = { type: row.kind, min, max };
    }
  }
  return { group, error: validateGroup(group) };
}

// Use row indices: two targets can be backed by different providers serving
// the same model. Sharing changes apply only to targets in the final selection.
export function ruleMembership(
  targets: RuleTarget[],
  selected: number[],
  shared: number[],
  others: number[],
  isDefault: boolean
) {
  const chosen = targets.filter((t) => selected.includes(t.index));
  const remaining = isDefault
    ? chosen
    : targets.filter((t) =>
        (selected.includes(t.index) ? shared : others).includes(t.index)
      );
  const error = !chosen.length
    ? 'routes.lb.ruleEditor.needTarget'
    : !remaining.length
      ? 'routes.lb.ruleEditor.emptyDefault'
      : null;
  return { chosen, remaining, error };
}
