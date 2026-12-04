import _ from 'lodash';
import {
  DO_NOT_NOTIFY_RECREATE,
  DO_NOT_NOTIFY_RECREATE_ROLE_FIELDS,
  ScheduleValueMap
} from '../../config';
import { RoleFormItem } from '../../config/types';
import { rolesFormToPayload } from '../../forms/roles/transform';

const PD_MODEL_LEVEL_OMIT_FIELDS = [
  ...DO_NOT_NOTIFY_RECREATE,
  'roles',
  'pdMode',
  'scheduleType',
  'manualGpuMode',
  'gpu_selector',
  'gpu_type_selector',
  'worker_selector',
  'placement_strategy'
];

const recreateCompareCustomizer = (val1: any, val2: any) => {
  if (
    (val1 === null && val2 === '') ||
    (val1 === '' && val2 === null) ||
    (_.isEmpty(val1) && val2 === null) ||
    (_.isEmpty(val2) && val1 === null)
  ) {
    return true;
  }
  return undefined;
};

const isNilOrEmpty = (value: any): boolean =>
  value === null ||
  value === undefined ||
  value === '' ||
  (_.isObject(value) && _.isEmpty(value));

const stripUndefined = (value: any): any => {
  if (Array.isArray(value)) {
    return value.map(stripUndefined);
  }
  if (_.isPlainObject(value)) {
    return Object.entries(value).reduce<Record<string, any>>(
      (acc, [key, entry]) => {
        if (entry !== undefined) {
          acc[key] = stripUndefined(entry);
        }
        return acc;
      },
      {}
    );
  }
  return value;
};

const normalizeModelLevelForPDCompare = (
  values: Record<string, any>
): Record<string, any> =>
  Object.entries(values).reduce<Record<string, any>>((acc, [key, value]) => {
    const cleaned = stripUndefined(value);
    if (!isNilOrEmpty(cleaned)) {
      acc[key] = cleaned;
    }
    return acc;
  }, {});

// `originFormData` holds flat GPU ids (`['gpu-1']`) captured before
// `initGPUSelector` lifts them into `[worker, gpuId]` pairs. Lift flat ids
// before passing through `rolesFormToPayload` -> `generateGPUIds` so both
// hydrated and unhydrated roles normalize to the same wire shape.
const liftFlatRoleGpuIds = (
  roles?: RoleFormItem[] | null
): RoleFormItem[] | null | undefined => {
  if (!roles?.length) {
    return roles;
  }
  return roles.map((role) => {
    const gpuIds = role?.gpu_selector?.gpu_ids;
    if (
      !Array.isArray(gpuIds) ||
      !gpuIds.length ||
      gpuIds.every((id) => Array.isArray(id))
    ) {
      return role;
    }
    return {
      ...role,
      gpu_selector: {
        ...role.gpu_selector,
        gpu_ids: gpuIds.map((id) => (Array.isArray(id) ? id : ['', id]))
      }
    } as RoleFormItem;
  });
};

const normalizeRolesForRecreateCheck = (
  roles: RoleFormItem[] | null | undefined,
  env: Record<string, any> | null | undefined
) => {
  const payload = rolesFormToPayload(liftFlatRoleGpuIds(roles), { env });
  if (!payload?.length) {
    return null;
  }
  return payload.map((role) => {
    const normalized: Record<string, any> = _.omit(
      role,
      DO_NOT_NOTIFY_RECREATE_ROLE_FIELDS
    );
    if (normalized.extended_kv_cache && !normalized.extended_kv_cache.enabled) {
      normalized.extended_kv_cache = null;
    }
    return stripUndefined(normalized);
  });
};

const hasPDDeployment = (values?: Record<string, any> | null): boolean =>
  !!values?.roles?.length || !!values?.disaggregation?.mode;

const resolveFieldValue = (
  current: Record<string, any>,
  original: Record<string, any>,
  key: string
) => (key in current ? (current[key] ?? null) : (original[key] ?? null));

/**
 * Determine whether edits in `UpdateModal` require deleting and recreating
 * existing instances.
 *
 * For PD deployments, scaling per-role `replicas` converges live without
 * recreating running members, so roles are normalized to wire shape (stripping
 * untouched recipe injections, UI-only keys, and flat vs cascader GPU id
 * differences) and compared without `DO_NOT_NOTIFY_RECREATE_ROLE_FIELDS`.
 */
export const hasRecreateRelevantChanges = ({
  currentValues,
  allStoreValues,
  originalValues
}: {
  currentValues?: Record<string, any> | null;
  allStoreValues?: Record<string, any> | null;
  originalValues?: Record<string, any> | null;
}): boolean => {
  const current = currentValues || {};
  const store = allStoreValues || current;
  const original = originalValues || {};

  const currentHasPD = hasPDDeployment(store) || hasPDDeployment(current);
  const originalHasPD = hasPDDeployment(original);

  if (currentHasPD !== originalHasPD) {
    return true;
  }

  if (currentHasPD && originalHasPD) {
    const currentEnv = resolveFieldValue(current, original, 'env');
    const currentModelFields = _.omit(
      {
        ...current,
        env: currentEnv
      },
      PD_MODEL_LEVEL_OMIT_FIELDS
    );
    const originalModelFields = _.omit(
      _.pick(original, Object.keys(currentModelFields)),
      PD_MODEL_LEVEL_OMIT_FIELDS
    );

    const modelEqual = _.isEqualWith(
      normalizeModelLevelForPDCompare(currentModelFields),
      normalizeModelLevelForPDCompare(originalModelFields),
      recreateCompareCustomizer
    );
    if (!modelEqual) {
      return true;
    }

    const currentRoles = normalizeRolesForRecreateCheck(
      store.roles ?? current.roles,
      currentEnv
    );
    const originalRoles = normalizeRolesForRecreateCheck(
      original.roles,
      original.env || null
    );

    return !_.isEqualWith(
      currentRoles,
      originalRoles,
      recreateCompareCustomizer
    );
  }

  let alldata: Record<string, any> = {};
  if (current.scheduleType === ScheduleValueMap.Manual) {
    alldata = {
      ..._.omit(current, ['worker_selector']),
      env: resolveFieldValue(current, original, 'env'),
      gpu_selector: current.gpu_selector
    };
  } else {
    alldata = {
      ..._.omit(current, ['gpu_selector']),
      env: resolveFieldValue(current, original, 'env'),
      worker_selector: resolveFieldValue(current, original, 'worker_selector')
    };
  }

  const originalData = _.pick(original, Object.keys(alldata));

  return !_.isEqualWith(
    _.omit(alldata, DO_NOT_NOTIFY_RECREATE),
    _.omit(originalData, DO_NOT_NOTIFY_RECREATE),
    recreateCompareCustomizer
  );
};
