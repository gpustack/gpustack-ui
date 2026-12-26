import { getDeploymentsPlugin } from '@/plugins/deployments';
import _ from 'lodash';
import {
  DO_NOT_NOTIFY_RECREATE,
  DO_NOT_NOTIFY_RECREATE_ROLE_FIELDS,
  ScheduleValueMap
} from '../../config';
import { LoraListItem, RoleFormItem } from '../../config/types';
import { normalizeLoraAdapterForCompare } from '../../forms/lora-form-values';
import { rolesFormToPayload } from '../../forms/roles/transform';
import { normalizeVolumeMountsForPayload } from '../../forms/volume-mounts-utils';

const DISAGGREGATION_EDITABLE_FIELDS = ['mode', 'vendor'];

const ROLE_STRUCTURED_OBJECT_FIELDS = [
  'extended_kv_cache',
  'speculative_config',
  'gpu_selector',
  'gpu_type_selector',
  'resources'
] as const;

const MONOLITHIC_TOGGLE_STRUCT_FIELDS = [
  'extended_kv_cache',
  'speculative_config'
] as const;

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

/**
 * Whether a Form `onValuesChange` patch modifies only per-role fields listed
 * in `DO_NOT_NOTIFY_RECREATE_ROLE_FIELDS` (e.g. `{ roles: [{ replicas: 2 }] }`).
 * Mirrors the top-level `DO_NOT_NOTIFY_RECREATE` early return in `DataForm`.
 */
export const isRoleNonRecreateOnlyChange = (
  changedValues?: Record<string, any> | null
): boolean => {
  if (!_.isPlainObject(changedValues)) {
    return false;
  }
  const topKeys = Object.keys(changedValues!);
  if (topKeys.length !== 1 || topKeys[0] !== 'roles') {
    return false;
  }
  const roles = changedValues!.roles;
  if (!Array.isArray(roles)) {
    return false;
  }
  const entries = roles.filter((entry) => entry !== undefined);
  if (!entries.length) {
    return false;
  }
  return entries.every((entry) => {
    if (!_.isPlainObject(entry)) {
      return false;
    }
    const keys = Object.keys(entry);
    return (
      keys.length > 0 &&
      keys.every((key) => DO_NOT_NOTIFY_RECREATE_ROLE_FIELDS.includes(key))
    );
  });
};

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

// Role-level volume_mounts uses null to mean "inherit deployment mounts" and []
// to mean "explicitly clear inherited mounts", so those two values are distinct.
const roleRecreateCompareCustomizer = (
  val1: any,
  val2: any,
  key?: string | number | symbol
) => {
  if (key === 'volume_mounts' && Array.isArray(val1) !== Array.isArray(val2)) {
    return false;
  }
  return recreateCompareCustomizer(val1, val2);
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

// Recursively drops null/undefined/empty-string/empty-object entries from
// fixed-schema config structs (disaggregation, gather, role selectors/cache)
// so `{ vendor: null }` from the API and `{ vendor: undefined }` from antd
// normalize to the same key set before lodash's key-count check runs.
const pruneNilEmptyFields = (value: any): any => {
  if (Array.isArray(value)) {
    return value.map(pruneNilEmptyFields);
  }
  if (_.isPlainObject(value)) {
    return Object.entries(value).reduce<Record<string, any>>(
      (acc, [key, entry]) => {
        if (entry === undefined || entry === null || entry === '') {
          return acc;
        }
        const cleaned = pruneNilEmptyFields(entry);
        if (!isNilOrEmpty(cleaned)) {
          acc[key] = cleaned;
        }
        return acc;
      },
      {}
    );
  }
  return value;
};

const normalizeStructuredObject = (
  value: Record<string, any> | null | undefined,
  allowedKeys?: string[]
): Record<string, any> | null => {
  if (!_.isPlainObject(value)) {
    return null;
  }
  const source = allowedKeys ? _.pick(value, allowedKeys) : value;
  const cleaned = pruneNilEmptyFields(source);
  return _.isEmpty(cleaned) ? null : cleaned;
};

const normalizeMonolithicToggleObject = (
  value: Record<string, any> | null | undefined
): Record<string, any> | null =>
  value?.enabled ? normalizeStructuredObject(value) : null;

const normalizeModelLevelForPDCompare = (
  values: Record<string, any>,
  disaggregationKeys: string[]
): Record<string, any> =>
  Object.entries(values).reduce<Record<string, any>>((acc, [key, value]) => {
    const cleaned =
      key === 'disaggregation'
        ? normalizeStructuredObject(value, disaggregationKeys)
        : key === 'gather'
          ? normalizeStructuredObject(value)
          : key === 'volume_mounts'
            ? normalizeVolumeMountsForPayload(value)
            : stripUndefined(value);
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
  const runtimeRoles = roles?.map((role) =>
    _.omit(role, 'scheduler_validation')
  );
  const payload = rolesFormToPayload(liftFlatRoleGpuIds(runtimeRoles), { env });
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
    ROLE_STRUCTURED_OBJECT_FIELDS.forEach((field) => {
      normalized[field] = normalizeStructuredObject(normalized[field]);
    });
    normalized.volume_mounts = normalized.volume_mounts ?? null;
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
  const current = _.omit(
    currentValues || {},
    getDeploymentsPlugin().form?.fields ?? []
  );
  const store = allStoreValues || current;
  const original = originalValues || {};

  const currentHasPD = hasPDDeployment(store) || hasPDDeployment(current);
  const originalHasPD = hasPDDeployment(original);

  if (currentHasPD !== originalHasPD) {
    return true;
  }

  if (currentHasPD && originalHasPD) {
    const currentEnv = resolveFieldValue(current, original, 'env');
    const hasVolumeMounts =
      'volume_mounts' in store ||
      'volume_mounts' in current ||
      'volume_mounts' in original;
    const currentVolumeMounts =
      'volume_mounts' in store
        ? store.volume_mounts
        : 'volume_mounts' in current
          ? current.volume_mounts
          : original.volume_mounts;
    const currentModelFields = _.omit(
      {
        ...current,
        env: currentEnv,
        ...(hasVolumeMounts ? { volume_mounts: currentVolumeMounts } : {})
      },
      PD_MODEL_LEVEL_OMIT_FIELDS
    );
    const originalModelFields = _.omit(
      _.pick(original, Object.keys(currentModelFields)),
      PD_MODEL_LEVEL_OMIT_FIELDS
    );
    // `original.disaggregation` carries server-defaulted keys (`readiness`,
    // `kv_load_failure_policy`) that have no Form.Item under PDDisaggregation,
    // so compare only the registered/editable keys.
    const disaggregationKeys = Array.from(
      new Set([
        ...DISAGGREGATION_EDITABLE_FIELDS,
        ...Object.keys(
          _.isPlainObject(currentModelFields.disaggregation)
            ? currentModelFields.disaggregation
            : {}
        )
      ])
    );

    const modelEqual = _.isEqualWith(
      normalizeModelLevelForPDCompare(currentModelFields, disaggregationKeys),
      normalizeModelLevelForPDCompare(originalModelFields, disaggregationKeys),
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
      roleRecreateCompareCustomizer
    );
  }

  const normalizeAutoGpuSelector = (value: any) => {
    const cleaned = pruneNilEmptyFields(value);
    return isNilOrEmpty(cleaned) ? null : cleaned;
  };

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
      worker_selector: resolveFieldValue(current, original, 'worker_selector'),
      gpu_selector: normalizeAutoGpuSelector(
        resolveFieldValue(current, original, 'gpu_selector')
      )
    };
  }

  const originalData = _.pick(original, Object.keys(alldata));
  if ('lora_list' in alldata || 'lora_list' in store) {
    // Save reads LoRA entries from the store even when Advanced is unmounted.
    const adapters: LoraListItem[] | null | undefined =
      'lora_list' in store ? store.lora_list : alldata.lora_list;
    const originalAdapters: LoraListItem[] | null | undefined =
      original.lora_list;
    const basePath = store.local_path ?? current.local_path;
    alldata.lora_list = (adapters || []).map((entry) =>
      normalizeLoraAdapterForCompare(entry, basePath)
    );
    originalData.lora_list = (originalAdapters || []).map((entry) =>
      normalizeLoraAdapterForCompare(entry)
    );
  }
  if ('volume_mounts' in alldata || 'volume_mounts' in store) {
    const rawMounts =
      'volume_mounts' in store ? store.volume_mounts : alldata.volume_mounts;
    alldata.volume_mounts = normalizeVolumeMountsForPayload(rawMounts);
    originalData.volume_mounts = normalizeVolumeMountsForPayload(
      original.volume_mounts
    );
  }
  MONOLITHIC_TOGGLE_STRUCT_FIELDS.forEach((field) => {
    if (field in alldata) {
      alldata[field] = normalizeMonolithicToggleObject(alldata[field]);
      originalData[field] = normalizeMonolithicToggleObject(original[field]);
    }
  });
  if (current.scheduleType !== ScheduleValueMap.Manual) {
    originalData.gpu_selector = normalizeAutoGpuSelector(
      originalData.gpu_selector
    );
  }

  return !_.isEqualWith(
    _.omit(alldata, DO_NOT_NOTIFY_RECREATE),
    _.omit(originalData, DO_NOT_NOTIFY_RECREATE),
    recreateCompareCustomizer
  );
};
