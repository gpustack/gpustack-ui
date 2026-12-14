import _ from 'lodash';
import { SESSION_KEY_SOURCE } from '../config';
import {
  DecisionServicePluginConfig,
  RoutePlugins,
  RoutePluginsPayload,
  SessionAffinityPluginConfig,
  SessionKeyItem
} from '../config/types';
import { buildLbPayload, clearLbGroups, toFormGroups } from './lb-groups';

// sessionKeys form shape: { type: 'header' | 'bodyKey', key: string }.
// Server shape: exactly one of { header } / { bodyKey } per entry.
export interface SessionKeyFormItem {
  type: string;
  key: string;
}

// criteria form shape (rows, like session keys): { name, description }.
// Server shape: a plain map model name -> capability description.
export interface CriteriaFormItem {
  name: string;
  description: string;
}

export const toFormCriteria = (
  criteria?: Record<string, string>
): CriteriaFormItem[] =>
  Object.entries(criteria || {}).map(([name, description]) => ({
    name,
    description: description || ''
  }));

export const toServerCriteria = (
  items?: CriteriaFormItem[]
): Record<string, string> =>
  (items || [])
    .filter((item) => item?.name?.trim())
    .reduce((acc: Record<string, string>, item) => {
      acc[item.name.trim()] = (item.description || '').trim();
      return acc;
    }, {});

export const toFormSessionKeys = (
  keys?: SessionKeyItem[]
): SessionKeyFormItem[] =>
  (keys || []).map((item) =>
    item.header != null
      ? { type: SESSION_KEY_SOURCE.header, key: item.header }
      : { type: SESSION_KEY_SOURCE.bodyKey, key: item.bodyKey || '' }
  );

export const toServerSessionKeys = (
  keys?: SessionKeyFormItem[]
): SessionKeyItem[] =>
  (keys || [])
    .filter((item) => item.key)
    .map((item) =>
      item.type === SESSION_KEY_SOURCE.bodyKey
        ? { bodyKey: item.key }
        : { header: item.key }
    );

// A stored plugin config may omit `enabled` (the API's PUT examples do): it
// is enabled server-side all the same. Written out as an explicit boolean
// when the config enters the form, so the card shows the plugin on and the
// submit diff -- which reads `.enabled` -- does not take its disabled branch
// and delete a plugin the user never touched. Only an explicit false stays
// off. Applied to the stored config on both sides of the submit diff, so an
// untouched route still compares equal and writes nothing.
const present = <T extends { enabled?: boolean }>(config: T): T => ({
  ...config,
  enabled: config?.enabled !== false
});

export const toFormPlugins = (plugins?: RoutePlugins | null) => {
  if (!plugins) {
    return undefined;
  }
  const formPlugins: Record<string, any> = {};
  // The detail section wraps the stored config in { mode, config }; the form
  // edits the flat config shape a PUT sends, with group rows in place of the
  // server's definitions.
  if (plugins.lb) {
    const config = _.cloneDeep(plugins.lb.config || {});
    const groups = toFormGroups(config.groups);
    formPlugins.lb = { ...config, groups };
  }
  // No `weight ?? 1` backfill: an unset weight stays undefined so the
  // Advanced seam's open-seeding (value != null) keeps it collapsed, and
  // "not configured" keeps its meaning. The form seeds 1 explicitly the
  // moment the plugins become configurable (handleModeChange / card enable).
  if (plugins['session-affinity']) {
    formPlugins['session-affinity'] = {
      ...present(plugins['session-affinity']),
      sessionKeys: toFormSessionKeys(plugins['session-affinity']?.sessionKeys)
    };
  }
  if (plugins['least-load']) {
    formPlugins['least-load'] = present(plugins['least-load']);
  }
  if (plugins['decision-service']) {
    // criteria is edited as rows; the server map is converted to row form.
    const systemone = _.cloneDeep(
      plugins['decision-service']
    ) as DecisionServicePluginConfig & {
      modelSelection?: any;
    };
    systemone.modelSelection = {
      ...systemone.modelSelection,
      criteria: toFormCriteria(systemone.modelSelection?.criteria)
    };
    formPlugins['decision-service'] = present(systemone);
  }
  return formPlugins;
};

const omitEmpty = (value: any) =>
  _.omitBy(value, (v: any) => v === undefined || v === null || v === '');

// Clamp a policy influence into (0, 2]. A non-positive/absent value falls
// back to null so `omitEmpty` drops it and the server applies the plugin's
// built-in default — 0 is a transient mid-typing state in the form, never a
// meaningful influence.
const toServerWeight = (weight?: number | null): number | null => {
  if (weight == null || weight <= 0) {
    return null;
  }
  return Math.min(2, weight);
};

const buildSessionAffinity = (
  formConfig: SessionAffinityPluginConfig & {
    sessionKeys?: SessionKeyFormItem[];
  }
) => {
  const sessionKeys = toServerSessionKeys(formConfig?.sessionKeys);
  return omitEmpty({
    enabled: true,
    sessionKeys,
    weight: toServerWeight(formConfig?.weight),
    // Round-trip the stored path gating: an unrelated edit must not strip
    // the restriction from an existing config.
    enableOnPathSuffix: formConfig?.enableOnPathSuffix
  });
};

// Build the PUT `plugins` object following the API's three-state contract:
// absent = leave untouched, object = replace config, null = delete config.
// `lb` is the one section never deleted from here; it is written only to
// carry group definitions or to strip them (see the lb branch below).
export const buildPluginsPayload = (
  formPlugins: Record<string, any> | undefined,
  originalPlugins: RoutePlugins | undefined
): RoutePluginsPayload | undefined => {
  const payload: RoutePluginsPayload = {};

  // lb. The form owns the section in both Route By modes (groups narrow
  // first; Weight or Policy picks among the survivors), so the definitions
  // always ride along. A missing lb section means the store was never
  // initialised; the stored definitions are then cleared so the route serves
  // what the form shows. The section itself is never nulled.
  const lbPayload = formPlugins?.lb
    ? buildLbPayload(formPlugins.lb, originalPlugins?.lb?.config)
    : clearLbGroups(originalPlugins?.lb?.config);
  if (lbPayload) {
    payload.lb = lbPayload;
  }

  // session-affinity. Enabled but with no session keys yet (e.g. the user
  // toggled back to weighted mode mid-edit) is treated as not configured —
  // the server would reject an empty key chain with a 422.
  const saForm = formPlugins?.['session-affinity'];
  const saOriginal = originalPlugins?.['session-affinity'];
  const saConfigured =
    !!saForm?.enabled && toServerSessionKeys(saForm?.sessionKeys).length > 0;
  if (saConfigured) {
    const serverConfig: any = buildSessionAffinity(saForm);
    if (!_.isEqual(serverConfig, saOriginal && present(saOriginal))) {
      payload['session-affinity'] = serverConfig;
    }
  } else if (saOriginal && saOriginal.enabled !== false) {
    // Only an effectively-enabled stored config is worth deleting when the
    // form disables it (a stored config may omit `enabled`, as in the API's
    // PUT examples — that counts as enabled). A config explicitly disabled
    // server-side is left untouched (absent = leave alone), not nulled.
    payload['session-affinity'] = null;
  }

  // least-load
  const llForm = formPlugins?.['least-load'];
  const llOriginal = originalPlugins?.['least-load'];
  if (llForm?.enabled) {
    const serverConfig: any = omitEmpty({
      enabled: true,
      weight: toServerWeight(llForm?.weight)
    });
    if (!_.isEqual(serverConfig, llOriginal && present(llOriginal))) {
      payload['least-load'] = serverConfig;
    }
  } else if (llOriginal && llOriginal.enabled !== false) {
    payload['least-load'] = null;
  }

  // systemone. Mirrors the server's 422 rules: `modelSelection` without a
  // non-empty `criteria` is a config error, so an enabled card with no usable
  // criteria is treated as not configured (and deletes the stored config).
  const soForm = formPlugins?.['decision-service'] as
    | (DecisionServicePluginConfig & { modelSelection?: any })
    | undefined;
  const soOriginal = originalPlugins?.['decision-service'];
  const criteria = _.pickBy(
    toServerCriteria(soForm?.modelSelection?.criteria),
    (v: string) => v !== ''
  );
  if (soForm?.enabled && !_.isEmpty(criteria)) {
    const serverConfig: any = omitEmpty({
      enabled: true,
      providerId: soForm.providerId ?? null,
      // Local decision deployment — mutually exclusive with providerId at
      // the server (a 422 when both are set). `omitEmpty` drops whichever
      // is null, so exactly one of the two is sent.
      modelId: soForm.modelId ?? null,
      // Not the (0, 2] influence clamp: this is the wasm rankWeight, bounded
      // (0, 20] per the current UI contract, the vote's strength in the
      // finisher's weighted sum. Absent = the plugin's built-in default of 10.
      weight:
        soForm.weight != null && soForm.weight > 0
          ? Math.min(20, Math.round(soForm.weight))
          : null,
      decisionModel: soForm.decisionModel?.trim() || null,
      modelSelection: omitEmpty({
        instructions: soForm.modelSelection?.instructions?.trim() || null,
        criteria
      })
    });
    if (!_.isEqual(serverConfig, soOriginal && present(soOriginal))) {
      payload['decision-service'] = serverConfig;
    }
  } else if (soOriginal && soOriginal.enabled !== false) {
    payload['decision-service'] = null;
  }

  return _.isEmpty(payload) ? undefined : payload;
};
