import _ from 'lodash';
import {
  LB_DEFAULT_GROUP_NAME,
  LB_GROUP_AUTO_NAME,
  LB_GROUP_CONTEXT_TYPE,
  LB_GROUP_NAME_PATTERN,
  LB_HEADER_MATCH_TYPE
} from '../config';
import type {
  LbGroupConfig,
  LbGroupContextFormItem,
  LbGroupFormItem,
  LbGroupHeaderFormItem,
  LbGroupMatch,
  LbPluginConfig
} from '../config/types';

// Pure transforms between the server's target-group definitions
// (plugins.lb.groups) and the form's editable rows, plus the submit gate for
// the plugins.lb section. No React here: the rules mirror the server's 422s
// and are unit-tested directly.

const emptyConditionFields = (): Pick<
  LbGroupFormItem,
  'headers' | 'context' | 'hasImage'
> => ({
  headers: [],
  context: null,
  hasImage: null
});

// The context condition as the "Add context condition" link creates it:
// bytes, both bounds open.
export const emptyContextCondition = (): LbGroupContextFormItem => ({
  type: LB_GROUP_CONTEXT_TYPE.bytes,
  min: null,
  max: null
});

export const emptyGroupRow = (): LbGroupFormItem => ({
  name: '',
  ...emptyConditionFields()
});

// Seed the create form only. An edit must preserve absent budgets and explicit
// zeroes, even when the user opens Advanced or switches routing modes.
export const newRouteLb = () => ({
  max_reselections: 2,
  fallback_max_reselections: 2,
  groups: [{ ...emptyGroupRow(), name: LB_DEFAULT_GROUP_NAME }]
});

// A DNS-label group name derived from a model name: lowercase, runs of
// other characters folded into hyphens, letter-first (the pattern requires
// it), 63 characters at most.
export const modelNameToGroupName = (model: string): string => {
  const slug = model
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 63)
    .replace(/-+$/g, '');
  if (!slug) {
    return 'model';
  }
  return /^[a-z]/.test(slug) ? slug : `model-${slug}`.slice(0, 63);
};

// Whether a row's conditions amount to nothing -- the catch-all, which under
// first-match makes every group after it unreachable. Mirrors what
// toServerGroups writes: a half-filled header or an open context bound
// checks nothing.
export const isCatchAllGroup = (row: LbGroupFormItem): boolean =>
  !(row.headers || []).some(
    (header) => header?.name?.trim() && header?.value?.trim()
  ) &&
  (row.context == null ||
    (row.context.min == null && row.context.max == null)) &&
  row.hasImage == null;

// One group per distinct model, named after it, for the user to fill in.
// "By model name" is a shortcut over Custom plus a rename: it decides the
// groups and their names from the targets' models and joins those targets
// (the caller does), but writes no condition -- a model name is not what
// a group matches on. Names already taken get a numeric suffix; `default`
// is taken whether or not the seeded group still exists, since the list
// treats that name as its read-only catch-all. The rows land before the
// `default` catch-all, so until conditions are added they are catch-alls
// that shadow what follows: validateGroups gates the save on that, and
// the list marks them.
export const groupsByModel = (
  models: string[],
  used: Iterable<string>
): Array<{ model: string; group: LbGroupFormItem }> => {
  const taken = new Set([LB_DEFAULT_GROUP_NAME, ...used]);
  return models.map((model) => {
    const base = modelNameToGroupName(model);
    let name = base;
    for (let n = 2; taken.has(name); n += 1) {
      const suffix = `-${n}`;
      name = `${base.slice(0, 63 - suffix.length)}${suffix}`;
    }
    taken.add(name);
    return {
      model,
      group: {
        name,
        ...emptyConditionFields()
      }
    };
  });
};

export const emptyHeaderRow = (): LbGroupHeaderFormItem => ({
  type: LB_HEADER_MATCH_TYPE.exact,
  name: '',
  value: ''
});

// Targets can reference names supplied independently by API clients. Reusing
// such a name would make an unselected target a member of the new rule.
export const nextGroupName = (
  rows: LbGroupFormItem[] = [],
  targets: Array<{ groups?: string[] }> = [],
  preferred?: string
): string => {
  const used = new Set(rows.map((row) => row?.name?.trim()));
  for (const target of targets) {
    for (const name of target?.groups ?? []) used.add(name.trim());
  }
  if (preferred && !used.has(preferred)) return preferred;
  let n = 1;
  while (used.has(`${LB_GROUP_AUTO_NAME}${n}`)) {
    n += 1;
  }
  return `${LB_GROUP_AUTO_NAME}${n}`;
};

// Server definitions -> editable rows. The server's exact-XOR-prefix pair
// folds into one value plus the match type that produced it; its
// context_length-XOR-context_tokens pair folds into one bounds pair plus the
// unit that produced it.
export const toFormGroups = (
  groups?: LbGroupConfig[] | null
): LbGroupFormItem[] =>
  (groups || []).map((group) => {
    const match = group?.match;
    // The server refuses both on one group; should a stored definition carry
    // both anyway, the gateway evaluates bytes only, so bytes is what the
    // form shows.
    const bounds = match?.context_length
      ? { type: LB_GROUP_CONTEXT_TYPE.bytes, bounds: match.context_length }
      : match?.context_tokens
        ? { type: LB_GROUP_CONTEXT_TYPE.tokens, bounds: match.context_tokens }
        : null;
    return {
      name: group?.name ?? '',
      headers: (match?.headers || []).map((header) => {
        const isPrefix = header.prefix != null && header.prefix !== '';
        return {
          type: isPrefix
            ? LB_HEADER_MATCH_TYPE.prefix
            : LB_HEADER_MATCH_TYPE.exact,
          name: header.name ?? '',
          value: (isPrefix ? header.prefix : header.exact) ?? ''
        };
      }),
      context: bounds && {
        type: bounds.type,
        min: bounds.bounds.min ?? null,
        max: bounds.bounds.max ?? null
      },
      hasImage: match?.has_image ?? null
    };
  });

// Rows -> server definitions. Unnamed rows and half-filled header rows are
// dropped here as a last gate; validateGroups is what keeps them from
// reaching a submit in the first place.
export const toServerGroups = (
  rows?: LbGroupFormItem[]
): LbGroupConfig[] | undefined => {
  const groups = (rows || [])
    .filter((row) => row?.name?.trim())
    .map((row) => {
      const match: LbGroupMatch = {};
      const headers = (row.headers || [])
        .filter((header) => header?.name?.trim() && header?.value?.trim())
        .map((header) => ({
          name: header.name.trim(),
          ...(header.type === LB_HEADER_MATCH_TYPE.prefix
            ? { prefix: header.value }
            : { exact: header.value })
        }));
      if (headers.length) {
        match.headers = headers;
      }
      const boundsOf = (
        min: number | null,
        max: number | null
      ): LbGroupMatch['context_length'] | undefined =>
        min != null || max != null
          ? {
              ...(min != null && { min }),
              ...(max != null && { max })
            }
          : undefined;
      // An added condition with both bounds open is incomplete; validateGroup
      // flags it, and as a last gate it writes nothing.
      const context = row.context;
      if (context) {
        const bounds = boundsOf(context.min, context.max);
        if (bounds) {
          match[
            context.type === LB_GROUP_CONTEXT_TYPE.tokens
              ? 'context_tokens'
              : 'context_length'
          ] = bounds;
        }
      }
      // Both true and false are conditions; only null means "unset".
      if (row.hasImage != null) {
        match.has_image = row.hasImage;
      }
      return { name: row.name.trim(), match };
    });
  return groups.length ? groups : undefined;
};

// Message id of the first rule one row breaks, or null when it is valid.
// `seen` carries the names of the rows before it so duplicates are caught.
// Mirrors the server's 422 rules so the user sees the problem in the form.
export const validateGroup = (
  row: LbGroupFormItem,
  seen: Set<string> = new Set()
): string | null => {
  const name = row?.name?.trim();
  if (!name) {
    return 'routes.lb.groups.nameRequired';
  }
  if (!LB_GROUP_NAME_PATTERN.test(name)) {
    return 'routes.lb.groups.nameInvalid';
  }
  if (seen.has(name)) {
    return 'routes.lb.groups.duplicate';
  }
  for (const header of row.headers || []) {
    if (!header?.name?.trim()) {
      return 'routes.lb.groups.header.nameRequired';
    }
    if (!header?.value?.trim()) {
      return 'routes.lb.groups.header.valueRequired';
    }
  }
  const outOfRange = (min: number | null, max: number | null) =>
    min != null && max != null && min > max;
  // An added context condition with both bounds open checks nothing, so it
  // is an incomplete condition like a half-filled header row, not a valid
  // one; at least one bound must be set. Then one range to check, its
  // message naming the unit the user chose. Bytes and tokens cannot both be
  // set: they are one condition with a unit, not two.
  if (row.context) {
    if (row.context.min == null && row.context.max == null) {
      return 'routes.lb.groups.context.required';
    }
    if (outOfRange(row.context.min, row.context.max)) {
      return row.context.type === LB_GROUP_CONTEXT_TYPE.tokens
        ? 'routes.lb.groups.tokens.range'
        : 'routes.lb.groups.context.range';
    }
  }
  return null;
};

// Message id of the first rule the rows break, or null when they are valid.
// Besides the server's per-row rules, one rule is the form's own: a group
// without conditions is the catch-all, and under first-match it shadows
// every group after it, so only the last row may go without. (The seeded
// `default` is that last row; "By model name" rows start out empty ahead
// of it and must gain a condition before the route can be saved.) It is a
// rule about the list, so it is checked once every row is sound on its own.
export const validateGroups = (rows?: LbGroupFormItem[]): string | null => {
  const seen = new Set<string>();
  const list = rows || [];
  for (const row of list) {
    const messageId = validateGroup(row, seen);
    if (messageId) {
      return messageId;
    }
    seen.add(row.name.trim());
  }
  if (list.slice(0, -1).some(isCatchAllGroup)) {
    return 'routes.lb.groups.catchAllNotLast';
  }
  return null;
};

// The first group no target lists, or undefined when every group has a
// member. The gateway only renders groups a target references, so a group
// saved without one is dropped at reconciliation and gone on the next
// edit: the form refuses it instead, naming the group. Membership is read
// off the targets' `groups`; the caller passes the rows that route through
// groups (the fallback row's memberships, kept in the store for when the
// role moves on, do not count).
export const findGroupWithoutMembers = (
  rows?: LbGroupFormItem[],
  targets?: Array<{ groups?: string[] }>
): LbGroupFormItem | undefined =>
  (rows || []).find(
    (row) =>
      !targets?.some((target) => target?.groups?.includes(row.name.trim()))
  );

// Drop null / undefined / '' / [] at every depth: the server materializes
// unset knobs as explicit nulls, and an unset header list as an empty one
// (`match.headers: []`), which must compare equal to an absent key -- or an
// untouched route would PUT its lb section on every save.
const stripEmpty = (value: any): any => {
  if (_.isArray(value)) {
    return value.map(stripEmpty);
  }
  if (_.isPlainObject(value)) {
    return _.omitBy(
      _.mapValues(value, stripEmpty),
      (v: any) =>
        v === undefined ||
        v === null ||
        v === '' ||
        (_.isArray(v) && _.isEmpty(v))
    );
  }
  return value;
};

// The `plugins.lb` section to PUT, or undefined when nothing changed. The
// server replaces the section wholesale, so every knob the group editor does
// not touch (enabled, health, reject, max_body_bytes) rides along from the
// stored config instead of being reset to its default. The section is never
// nulled from the form: removing the last group leaves an empty policy, and
// LB itself stays the routing engine.
export const buildLbPayload = (
  formLb:
    | (Partial<LbPluginConfig> & {
        groups?: LbGroupFormItem[];
        // Left over by an older form (the section used to have an on/off
        // switch); never sent.
        groupsEnabled?: boolean;
      })
    | undefined,
  original?: LbPluginConfig
): LbPluginConfig | undefined => {
  // No lb section in the form store (nothing loaded, nothing edited): the
  // section is not the form's to write, however much the server stores.
  if (formLb == null) {
    return undefined;
  }
  const server: LbPluginConfig = _.omitBy(
    {
      ..._.omit(formLb, 'groupsEnabled'),
      max_reselections: formLb.max_reselections ?? undefined,
      fallback_max_reselections: formLb.fallback_max_reselections ?? undefined,
      groups: toServerGroups(formLb.groups)
    },
    _.isUndefined
  );
  const serverClean = stripEmpty(server);
  const originalClean = stripEmpty(original);
  if (_.isEmpty(serverClean) && _.isEmpty(originalClean)) {
    return undefined;
  }
  return _.isEqual(serverClean, originalClean) ? undefined : server;
};

// The section to PUT when the form has no say in groups at all (no lb section
// ever reached the store): the stored config minus its definitions, so the
// server -- which replaces the section wholesale -- drops them and the route
// serves what the form shows. Undefined when nothing stored needs clearing.
// The groups section initialises the list for every route, so this is a
// backstop for a store that was never initialised, not the weighted-mode path.
export const clearLbGroups = (
  original?: LbPluginConfig
): LbPluginConfig | undefined => {
  if (!original?.groups?.length) {
    return undefined;
  }
  const { groups: _groups, ...rest } = original;
  return rest;
};
