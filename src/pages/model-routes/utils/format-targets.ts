import _ from 'lodash';
import type { FormData, RouteTargetFormItem } from '../config/types';
import { findFallbackRow } from './fallback-target';

// The codes a fallback row gets when nothing is stored on it yet. The UI has
// no field for them, so this is only the default for a freshly pointed row.
const DEFAULT_FALLBACK_STATUS_CODES = ['4xx', '5xx'];

const normalizeTarget = (
  target: RouteTargetFormItem | null | undefined
): RouteTargetFormItem => {
  const normalizedTarget = {
    id: target?.id,
    weight: target?.weight ?? 0,
    model_id: target?.model_id,
    provider_id: target?.provider_id,
    overridden_model_name: target?.overridden_model_name,
    // Explicitly null on every row the pointer does not name: the server
    // patches a target by the fields present, so an omitted key would keep
    // the stored codes -- a cancelled fallback would stay one.
    fallback_status_codes: target?.fallback_status_codes ?? null,
    max_running_requests: target?.max_running_requests ?? null,
    groups: target?.groups
  };

  return _.omitBy(normalizedTarget, _.isUndefined) as RouteTargetFormItem;
};

// The targets payload of a route save. The fallback role rides on the row
// `fallback_target` names; every other row submits the codes as an explicit
// null, because the server patches a target by the fields present.
export const formatTargets = (values: FormData): RouteTargetFormItem[] => {
  const fallbackTarget = values.fallback_target;
  const storedTargets = values.targets || [];
  // Every row starts with the codes cleared -- explicitly null, not omitted:
  // a row that carried the codes when the form loaded and has since lost the
  // tag would otherwise keep them, and stay a second fallback next to the
  // new one. normalizeTarget passes the null through.
  let targetList: RouteTargetFormItem[] = storedTargets.map((target) => ({
    ...target,
    fallback_status_codes: null
  }));

  if (fallbackTarget) {
    // The codes the fallback row keeps: the ones stored on the row the
    // pointer names, else the pointer's own (a stored row the pointer keeps
    // alive when its row is gone), else the default pair. The UI has no
    // field for the codes, so a route configured with e.g. ["5xx"] through
    // the API must keep them on an unrelated save.
    const storedCodes =
      findFallbackRow(fallbackTarget, storedTargets)?.fallback_status_codes ??
      fallbackTarget.fallback_status_codes;
    const fallbackCodes = storedCodes?.length
      ? storedCodes
      : DEFAULT_FALLBACK_STATUS_CODES;

    // The row the codes go to, by the pointer's identity: a row added in
    // this form by its rowKey, a stored row by its id (several targets
    // may serve the same model, and the pointer names one of them). A
    // stored identity that matches no row is kept as a target of its own
    // below rather than reassigned to a look-alike row; the matching
    // rules live with the pointer (utils/fallback-target).
    const matchedTarget = findFallbackRow(fallbackTarget, targetList);
    if (matchedTarget) {
      targetList = targetList.map((ep) =>
        ep === matchedTarget
          ? {
              // Memberships ride along as they stand in the form: the
              // gateway ignores them for the fallback tier, and an absent
              // `groups` means "leave untouched" server-side -- so a group
              // renamed or removed while this row held the role would
              // otherwise stay a stale reference on the stored target.
              ...ep,
              fallback_status_codes: fallbackCodes
            }
          : ep
      );
    } else {
      targetList.push({
        ...fallbackTarget,
        weight: 0,
        fallback_status_codes: fallbackCodes
      });
    }
  }

  return targetList.map((target) => normalizeTarget(target));
};
