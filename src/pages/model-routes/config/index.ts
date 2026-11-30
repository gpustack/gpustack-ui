import { StatusMaps } from '@/config';
import { StatusType } from '@/config/types';
import { icons } from '@gpustack/core-ui';

export const TargetStatusValueMap: Record<string, string> = {
  Active: 'active',
  Unavailable: 'unavailable'
};

export const TargetStatusLabelMap = {
  [TargetStatusValueMap.Active]: 'Active',
  [TargetStatusValueMap.Unavailable]: 'Unavailable'
};

export const TargetStatus: Record<string, StatusType> = {
  [TargetStatusValueMap.Active]: StatusMaps.success,
  [TargetStatusValueMap.Unavailable]: StatusMaps.warning
};

// actions for each row
export const rowActionList = [
  {
    key: 'edit',
    label: 'common.button.edit',
    icon: icons.EditOutlined
  },
  {
    label: 'models.openinplayground',
    key: 'chat',
    icon: icons.ExperimentOutlined
  },
  {
    label: 'models.table.button.apiAccessInfo',
    key: 'api',
    icon: icons.ApiOutlined
  },
  {
    label: 'models.button.accessSettings',
    key: 'accessControl',
    icon: icons.Permission
  },
  {
    key: 'delete',
    label: 'common.button.delete',
    icon: icons.DeleteOutlined,
    props: {
      danger: true
    }
  }
];

export const genericReferLink = `user-guide/model-deployment-management/#enable-generic-proxy`;

// Form-level LB mode: "weighted" = every target carries weight>0 (traffic
// splitting); "policy" = all weights 0, targets picked by the capability
// plugins — or round-robin, the gateway's own default, when none is enabled.
export const LB_FORM_MODE = {
  weighted: 'weighted',
  policy: 'policy'
} as const;

// sessionKey source types; each chain entry has exactly one of them.
export const SESSION_KEY_SOURCE = {
  header: 'header',
  bodyKey: 'bodyKey'
} as const;

// Ordered defaults, seeded only when an empty Session Affinity is enabled.
export const DEFAULT_SESSION_KEYS = [
  { type: SESSION_KEY_SOURCE.header, key: 'session-id' },
  { type: SESSION_KEY_SOURCE.header, key: 'x-client-request-id' },
  { type: SESSION_KEY_SOURCE.bodyKey, key: 'prompt_cache_key' }
];

export const LB_POLICY_PLUGINS = {
  'session-affinity': {
    titleId: 'routes.lb.sessionAffinity',
    tipsId: 'routes.lb.sessionAffinity.tips'
  },
  'least-load': {
    titleId: 'routes.lb.leastLoad',
    tipsId: 'routes.lb.leastLoad.tips'
  },
  'decision-service': {
    titleId: 'routes.lb.systemone',
    tipsId: 'routes.lb.systemone.tips'
  }
} as const;

// Every section rendered with the policy-card chrome (title, help, switch):
// the plugins above plus sections that are not a plugin of their own. The
// lb-groups switch is a form-only flag (TargetGroupsSection), so no
// ['plugins', key, 'enabled'] is ever written for it.
export const LB_POLICY_SECTION_META = {
  ...LB_POLICY_PLUGINS,
  'lb-groups': {
    titleId: 'routes.lb.groups.title',
    tipsId: 'routes.lb.groups.tips'
  }
} as const;

export const POLICY_WEIGHT_CONFIG = {
  influence: { min: 0.1, max: 2, step: 0.1, defaultValue: 1 },
  decision: { min: 1, max: 20, step: 1, defaultValue: 10 }
} as const;

// Target groups (plugins.lb.groups): a lowercase DNS label, as the server's
// lb_group_name_pattern requires. The name is the selector a target lists.
export const LB_GROUP_NAME_PATTERN = /^[a-z][a-z0-9-]{0,62}$/;

// A header condition matches by exactly one of exact / prefix.
export const LB_HEADER_MATCH_TYPE = {
  exact: 'exact',
  prefix: 'prefix'
} as const;

export const LB_HEADER_MATCH_OPTIONS = [
  {
    value: LB_HEADER_MATCH_TYPE.exact,
    label: 'routes.lb.groups.match.exact',
    locale: true
  },
  {
    value: LB_HEADER_MATCH_TYPE.prefix,
    label: 'routes.lb.groups.match.prefix',
    locale: true
  }
];

// A group's context condition measures the request in one of two units:
// body length in bytes (context_length) or the estimated prompt token count
// (context_tokens). The server refuses both on one group, so the unit is a
// property of the single condition rather than a second condition.
export const LB_GROUP_CONTEXT_TYPE = {
  bytes: 'bytes',
  tokens: 'tokens'
} as const;

export const LB_GROUP_CONTEXT_OPTIONS = [
  {
    value: LB_GROUP_CONTEXT_TYPE.bytes,
    label: 'routes.lb.groups.context.type.bytes',
    locale: true
  },
  {
    value: LB_GROUP_CONTEXT_TYPE.tokens,
    label: 'routes.lb.groups.context.type.tokens',
    locale: true
  }
];

// plugins.lb.max_reselections / fallback_max_reselections bounds, shared by
// both tiers. 0 is the server default and means "no re-selection", so the
// form seeds it explicitly rather than leaving the field unset.
export const LB_RESELECTIONS = {
  min: 0,
  max: 100,
  // In-group re-selections move a failed request to a sibling target,
  // which is cheap; the fallback target is a different deployment, so it
  // is tried once unless asked otherwise.
  defaultValue: 2,
  fallbackDefaultValue: 0
} as const;

// Target-group seeding. Enabling the section creates a `default` group: an
// empty-condition catch-all that takes whatever no other group matched --
// the implicit "full pool" behaviour, made explicit. Under first-match it
// would shadow every group after it, so it is kept as the last tab. Groups
// added afterwards take the first free `group-N` name.
export const LB_DEFAULT_GROUP_NAME = 'default';
export const LB_GROUP_AUTO_NAME = 'group-';

// List rendering for the server-derived `lb_mode` (plain text — the column
// shows no status color).
export const LbModeStatusMap: Record<string, { textId: string }> = {
  weighted: { textId: 'routes.lb.mode.weighted' },
  // The list badge says "Policy" to mirror the form's "Policy Routing"
  // choice — scoring is what that intent lands on when plugins are enabled.
  scoring: { textId: 'routes.lb.mode.policy' },
  invalid: { textId: 'routes.lb.mode.invalid' }
};
