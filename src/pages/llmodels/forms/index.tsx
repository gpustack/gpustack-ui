import {
  effectiveSchedulerValidation,
  schedulerValidationAtom
} from '@/atoms/system';
import PluginExtraFields from '@/components/plugin-extra-fields';
import { PageAction } from '@/config';
import { PageActionType } from '@/config/types';
import { ProviderValueMap } from '@/pages/cluster-management/config';
import {
  getDeploymentsPlugin,
  hasPluginComponent,
  isPluginFormField,
  isPluginSchedulingField
} from '@/plugins/deployments';
import {
  CollapsePanel,
  IconFont,
  ScrollSpyTabs,
  useWrapperContext
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Form, message } from 'antd';
import { useAtomValue, useStore } from 'jotai';
import _ from 'lodash';
import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo
} from 'react';
import type {
  PDDeploymentDraft,
  PDResolvedPlan,
  queryPDRecipes
} from '../apis/pd-deployments';
import { getCatalogFormValues } from '../components/deployment/catalog-form-values';
import type { PDEvaluationState } from '../components/deployment/evaluation-panel';
import { isRoleNonRecreateOnlyChange } from '../components/deployment/recreate-check';
import {
  DeployFormKeyMap,
  DO_NOT_NOTIFY_RECREATE,
  DO_NOT_TRIGGER_CHECK_COMPATIBILITY,
  ManualGPUModeMap,
  modelSourceMap,
  PD_ELIGIBLE_BACKENDS,
  PD_MODE_CUSTOM,
  RequestPriorityModeValueMap,
  RoleValueMap,
  ScheduleValueMap
} from '../config';
import { normalizeModelCategories } from '../config/categories';
import { FormContext } from '../config/form-context';
import {
  BackendOption,
  ClusterOption,
  DeployFormKey,
  FormData,
  PDMode,
  RoleFormItem,
  RuntimeChoice,
  SourceType
} from '../config/types';
import { backendOptionsMap } from '../constants/backend-parameters';
import { useGenerateGPUOptions } from '../hooks/use-form-initial-values';
import useQueryBackends from '../hooks/use-query-backends';
import { knownCacheService } from '../services/use-query-cache-services';
import { useQueryContextLength } from '../services/use-query-context-length';
import { derivesNativeAnthropicApi, generateGPUIds } from '../utils';
import {
  isBackendDefinitionMissing,
  resolveBackendEngine,
  supportsEnginePerformance
} from '../utils/backend-engine';
import { getDeploymentFormReplicas } from '../utils/deployment-lifecycle';
import type { EvaluationChangeOptions } from '../utils/model-evaluation';
import { SKIP_MODEL_EVALUATION_ENV } from '../utils/model-evaluation';
import { clearUnsupportedPDCacheServices } from '../utils/pd-cache-services';
import {
  pdEngineConfigs,
  resetInheritingRolesOnBackendChange
} from '../utils/pd-role-backends';
import {
  pdDraftFingerprint,
  requiresPDBinding,
  writesNothingNew
} from '../utils/pd-write-intent';
import {
  defaultRequestPriorityMode,
  requestPriorityFamily,
  requestPriorityModeForFamily
} from '../utils/request-priority';
import AdvanceConfig from './advance-config';
import type { BackendSwitchBaseline } from './backend-switch-confirm';
import BasicForm from './basic';
import { findBackendOption } from './find-backend-option';
import { normalizeLoraAdapter } from './lora-form-values';
import PDDeploymentPreview, {
  type PDPlanReview
} from './pd-deployment-preview';
import PDDisaggregation, {
  PDEffects,
  type PDToggle
} from './pd-disaggregation';
import Performance from './performance';
import Roles, { type RolesHandle } from './roles';
import { RoleSection } from './roles/override-section';
import {
  deploymentEngineBackends,
  rolesFormToPayload,
  syncConductorRole
} from './roles/transform';
import { getScalingSchedulePayload } from './scaling-schedule';
import ScheduleTypeForm from './schedule-type';
import ScheduledScalingForm, {
  type ScheduledScalingHandle
} from './scheduled-scaling';
import { useRuntimeChoiceMode } from './use-runtime-choice-mode';
import { normalizeVolumeMountsForPayload } from './volume-mounts-utils';

const baseRequiredFields = ['name', 'source'];

// How long a panel takes to open.
const PANEL_OPEN_MS = 400;

const pdRequiredFields = ['disaggregation', 'roles'];

// Where the navigation scrolls to when PD has no panel.
const PD_SECTION_FIELD = 'pdSection';
// One and the same, so that what is computed from it is not computed again.
const NO_PARAMETERS: string[] = [];

const advancedRequiredFields = [
  'backend',
  'image_name',
  'run_command',
  'volume_mounts'
];

const scheduleRequiredFields = [
  'gpu_selector',
  'gpu_type_selector',
  'scaling_schedule'
];

const performanceRequiredFields = ['speculative_config'];

const getCatalogModelFields = (values: Partial<FormData>) => ({
  gpu_selector: values.gpu_selector ?? null,
  gpu_type_selector: values.gpu_type_selector ?? null,
  worker_selector: values.worker_selector ?? {},
  placement_strategy: values.placement_strategy ?? 'spread',
  extended_kv_cache: values.extended_kv_cache ?? { enabled: false },
  speculative_config: values.speculative_config ?? { enabled: false },
  backend_parameters: values.backend_parameters ?? [],
  env: values.env ?? {},
  lora_list: values.lora_list ?? [],
  replicas: getDeploymentFormReplicas(values)
});

interface DataFormProps {
  open?: boolean;
  modelId?: number;
  deploymentReplicas?: number;
  expectedSavedRevision?: number;
  onEvaluationDirty?: () => void;
  onPDEvaluationChange?: (state: PDEvaluationState | null) => void;
  pdPlanRequired?: boolean;
  initialValues?: FormData;
  ref?: any;
  source: SourceType;
  action: PageActionType;
  realAction?: PageActionType;
  isGGUF: boolean;
  formKey: DeployFormKey;
  sourceDisable?: boolean;
  sourceList?: Global.BaseOption<string>[];
  clusterList: ClusterOption[];
  fields?: string[]; // control some fields to show in the form
  clearCacheFormValues?: () => void;
  onValuesChange?: (
    changedValues: any,
    allValues: any,
    options?: EvaluationChangeOptions
  ) => void;
  onSourceChange?: (value: string) => void;
  onOk: (values: FormData) => void;
  /** The stored deployment an edit was opened on, in its wire shape. */
  savedDeployment?: Record<string, any>;
  /** Save was pressed on a PD edit that changes nothing stored. */
  onUnchanged?: () => void;
  onBackendChange?: (value: string) => void;
  onRecipeApply?: () => void;
  getBackendSwitchBaseline?: () => BackendSwitchBaseline;
  onClusterChange?: (value: number) => void;
  onFinishFailed?: (errorInfo: any) => void;
}

const TABKeysMap = {
  BASIC: 'basic',
  // Covers the switch and the roles both. `ROLES` was a second key for the
  // second half of one topic; it went when the two sections merged.
  PD: 'pd',
  SCHEDULING: 'scheduling',
  PERFORMANCE: 'performance',
  // PD only: the fields a role cannot override, gathered where the fact is
  // stated rather than scattered through sections that imply per-deployment
  // scope. See ui-design.md §2.0b.
  ADVANCED: 'advanced'
};

const DataForm: React.FC<DataFormProps> = forwardRef((props, ref) => {
  const {
    open = true,
    action,
    isGGUF,
    formKey,
    source,
    realAction,
    initialValues: savedValues,
    sourceDisable = true,
    sourceList,
    clusterList = [],
    clearCacheFormValues,
    onBackendChange,
    getBackendSwitchBaseline,
    onSourceChange,
    onValuesChange,
    onClusterChange,
    onFinishFailed,
    onOk
  } = props;
  const { getScrollElementScrollableHeight } = useWrapperContext();
  const pluginForm = getDeploymentsPlugin().form;
  const initialValues = useMemo(
    () =>
      pluginForm?.toFormValues
        ? (pluginForm.toFormValues(savedValues ?? {}) as FormData)
        : savedValues,
    [pluginForm, savedValues]
  );
  const { backendOptions, flatBackendOptions, getBackendOptions } =
    useQueryBackends();
  const {
    getGPUOptionList,
    gpuOptions,
    vendorsByCluster,
    workerLabelOptions,
    gpuLabelOptions
  } = useGenerateGPUOptions();
  const [form] = Form.useForm();
  const policy = useAtomValue(schedulerValidationAtom);
  const policyStore = useStore();
  const canUseLocalValidation = () =>
    policyStore.get(schedulerValidationAtom) === null;
  const effectivePolicy = effectiveSchedulerValidation(policy);
  const readPolicy = () =>
    effectiveSchedulerValidation(policyStore.get(schedulerValidationAtom));
  const previousPolicy = React.useRef(effectivePolicy);
  const deploymentRoles = (roles: RoleFormItem[] | null | undefined) => {
    return canUseLocalValidation() || !roles
      ? roles
      : roles.map((role) => _.omit(role, 'scheduler_validation'));
  };
  const { imageModePicked, setImageModePicked, applyRuntimeChoice } =
    useRuntimeChoiceMode(form, initialValues);
  const intl = useIntl();
  const [activeKey, setActiveKey] = React.useState<string[]>([]);
  const [submitAttempted, setSubmitAttempted] = React.useState(false);
  const { modelContextData, fetchContextLength } = useQueryContextLength();
  const localPath = Form.useWatch('local_path', form);
  const modelScopeModelId = Form.useWatch('model_scope_model_id', form);
  const huggingfaceRepoId = Form.useWatch('huggingface_repo_id', form);
  const scrollTabsRef = React.useRef<any>(null);
  const rolesRef = React.useRef<RolesHandle>(null);
  const scheduleRef = React.useRef<ScheduledScalingHandle>(null);
  // A plugin's replica section also shows the schedule and the choice of PD.
  // The schedule then leaves the scheduling panel, and what PD turns on follows
  // the section directly instead of sitting in a panel of its own.
  const hasReplicaSection = hasPluginComponent('DeploymentReplicaSection');
  // Reported by the PD block, applied here: the effects land on sections the
  // block does not own (`replicas`, `scaling_schedule`, `extended_kv_cache`),
  // so it names them and this owner writes them.
  //
  // 🔴 Seeded from `initialValues`, not hardcoded to off. `enabled` is what
  // decides the SHAPE of this form — which tabs exist, whether the replica
  // field renders — and starting it at `false` meant an edit drawer on an
  // existing group painted the whole non-PD layout first, then repainted as
  // PD the moment `PDDisaggregation`'s mount effect reported back. One
  // visible flash on every edit.
  //
  // `PDDisaggregation` already derives this correctly on its own first render
  // (it reads the store synchronously, because `useWatch` answers `undefined`
  // there); the gap was that the parent had no way to know until the child
  // told it. This reads the same two facts from the same place.
  //
  // ⚠️ Initializer only — `useState` runs it once. Deriving `enabled` from
  // `initialValues` on every render is a documented trap: `initialValues`
  // never changes, so it would answer "still on" however thoroughly the user
  // turned PD off, and the switch would snap back. See the note above
  // `active` in `pd-disaggregation.tsx`.
  const [pdEffects, setPDEffects] = React.useState<PDEffects>(() => {
    const mode = initialValues?.disaggregation?.mode ?? null;
    return {
      enabled: !!initialValues?.roles?.length || !!mode,
      mode,
      isCustomMode: mode === PD_MODE_CUSTOM,
      replicasLocked: false,
      scalingDisabled: false,
      clearModelKVCache: false
    };
  });
  const [previewPlan, setPreviewPlan] = React.useState<PDResolvedPlan>();
  const [previewMembershipUpdate, setPreviewMembershipUpdate] = React.useState<
    'dynamic' | 'restart' | 'manual' | null | undefined
  >();
  const [pdRecipes, setPDRecipes] =
    React.useState<Awaited<ReturnType<typeof queryPDRecipes>>['items']>();
  const pdPlanReviewRef = React.useRef<PDPlanReview>(null);
  const openedSavedRevision = React.useRef(props.expectedSavedRevision);
  const pdSaveInFlight = React.useRef(false);
  const backendChangeSessionRef = React.useRef(0);
  const clusterSeedSessionRef = React.useRef(0);
  // Whether the user has set the request priority mode in this form. Kept
  // here rather than read off antd's touched state: the field is unmounted
  // while its engine is not one the gateway translates for, and an
  // unmounted field loses that state.
  const requestPriorityModeChosenRef = React.useRef(false);
  useEffect(() => {
    return () => {
      backendChangeSessionRef.current += 1;
      clusterSeedSessionRef.current += 1;
    };
  }, []);
  const [routerFamilies, setRouterFamilies] = React.useState<string[]>();

  /**
   * Whether this engine can be disaggregated at all — the whole PD section
   * hangs off it, nav entry included.
   *
   * ⚠️ Falls back to `initialValues`, never to "not eligible". `useWatch`
   * answers `undefined` on its first render, and one frame of "ineligible"
   * unmounts `PDDisaggregation` — whose mount effect then publishes
   * `enabled: false` when it comes back, turning PD off on an edit drawer
   * that had it on. That is the trap the note above `pdEffects` describes,
   * reached from the other side: there the parent painted the wrong shape,
   * here it removes the child that owns the state.
   *
   * Unmounting on a real backend change is fine, and is the point:
   * `handleBackendChange` has already put `pdEffects` back to off by then, so
   * there is no PD state left for the remount to contradict.
   *
   * 🔴 An already-enabled group keeps its section whatever its engine, the
   * same way `blocked` stopped un-setting the displayed state in
   * `pd-disaggregation.tsx`: «你不能打开它» and «它没有打开» are different
   * things, and only the second one may hide PD config. A deployment created
   * before this gate existed would otherwise open with its roles invisible
   * and unreachable — and still be submitted, since `handleOk` reads
   * `pdEffects.enabled` rather than what is on screen. Shown, so the user can
   * see what they have and turn it off themselves.
   */
  const backend = Form.useWatch('backend', form) ?? initialValues?.backend;
  const engine = resolveBackendEngine(
    backend,
    findBackendOption(flatBackendOptions, backend)
  );
  const pdEligible =
    PD_ELIGIBLE_BACKENDS.includes(engine ?? '') || pdEffects.enabled;

  /**
   * What the model-level fields held before PD cleared them.
   *
   * 🔴 Turning PD on is destructive by design — the clears below are what make
   * «this no longer applies» visible rather than hiding a value that still
   * projects onto every role. Turning it back OFF was not the mirror of that:
   * `clearModelScheduling` is only ever published on the way in, so switching
   * off left the fields empty and the cards that reappeared blank. A user who
   * opened the switch on an existing deployment to look at it, then closed it
   * again, silently lost its parameters, env, LoRA list and selectors — with
   * nothing on screen saying anything had gone.
   *
   * So the clear stashes, and switching off puts it back. Captured on the
   * FIRST enable only: a later notification while PD is still on must not
   * overwrite the stash with the emptiness it just created.
   *
   * A ref, not state — nothing renders from it, and re-rendering on capture
   * would be a render triggered by a field write.
   */
  const preservedModelFields = React.useRef<Record<string, any> | null>(null);
  // Undefined follows the catalog. Null records an explicit deletion.
  const catalogEvaluationOptOut = React.useRef<string | null | undefined>(
    undefined
  );

  const recordCatalogEnvEdit = (env: FormData['env']) => {
    const previousEnv = form.getFieldValue('env');
    const value = env?.[SKIP_MODEL_EVALUATION_ENV];
    if (value !== previousEnv?.[SKIP_MODEL_EVALUATION_ENV]) {
      catalogEvaluationOptOut.current = value ?? null;
    }
    return env;
  };

  // The PD switch's action, registered by the switch while it is mounted.
  const pdToggleRef = React.useRef<PDToggle | null>(null);
  // Whether the switch was there to act; it is not before it first renders.
  const recipeEdited = React.useRef(false);
  const setPDEnabled = async (
    next: boolean,
    isCurrent?: () => boolean,
    install?: () => void
  ) => {
    if (!pdToggleRef.current) {
      return false;
    }
    await pdToggleRef.current(next, isCurrent, install);
    return true;
  };

  const clearIncompatibleRoleCaches = (mode?: PDMode) => {
    const clusterId = form.getFieldValue('cluster_id');
    const roles = form.getFieldValue('roles') || [];
    const next = clearUnsupportedPDCacheServices(
      roles,
      (id) => knownCacheService(clusterId, id),
      mode
    );
    if (next.some((role, index) => role !== roles[index])) {
      form.setFieldValue('roles', next);
    }
  };

  // `clearModelKVCache` is a one-shot instruction, so consume it where it
  // arrives rather than letting it sit true and re-clear on every render.
  const handlePDEffectsChange = (next: PDEffects) => {
    clearIncompatibleRoleCaches(next.modeData);
    const env = form.getFieldValue('env');
    const loraCleared =
      next.clearModelLora && !!form.getFieldValue('lora_list')?.length;
    const gpuSelection = form.getFieldValue('gpu_selector');
    const schedulingCleared =
      !!next.clearModelScheduling &&
      (!!gpuSelection?.gpu_ids?.length ||
        !_.isEmpty(gpuSelection?.label_selector) ||
        !!form.getFieldValue('gpu_type_selector')?.type ||
        !_.isEmpty(form.getFieldValue('worker_selector')));
    setPDEffects((previous) => ({
      ...next,
      loraCleared: next.enabled && (loraCleared || previous.loraCleared),
      schedulingCleared:
        next.enabled && (schedulingCleared || previous.schedulingCleared),
      modelSchedulingCleared:
        next.enabled &&
        (!!next.clearModelScheduling || previous.modelSchedulingCleared)
    }));
    if (next.enabled && !preservedModelFields.current) {
      // Every field any branch below clears, read before any of them run.
      preservedModelFields.current = _.cloneDeep({
        scheduleType: form.getFieldValue('scheduleType'),
        manualGpuMode: form.getFieldValue('manualGpuMode'),
        gpu_selector: form.getFieldValue('gpu_selector'),
        gpu_type_selector: form.getFieldValue('gpu_type_selector'),
        worker_selector: form.getFieldValue('worker_selector'),
        placement_strategy: form.getFieldValue('placement_strategy'),
        extended_kv_cache: form.getFieldValue('extended_kv_cache'),
        speculative_config: form.getFieldValue('speculative_config'),
        backend_parameters: form.getFieldValue('backend_parameters'),
        envBeforePD: next.clearModelScheduling
          ? _.omit(env, [SKIP_MODEL_EVALUATION_ENV])
          : undefined,
        lora_list: form.getFieldValue('lora_list'),
        replicas: form.getFieldValue('replicas') ?? 1
      });
    }
    if (next.clearModelScheduling) {
      // Clear the ordinary-model setting when converting to PD. A saved PD
      // deployment may already rely on it for roles without an override.
      form.setFieldValue('speculative_config', { enabled: false });
      // Cleared, not just hidden. `role_effective_model` projects the model's
      // value onto any role that has none, so a leftover selector would keep
      // constraining every member with nothing on screen saying so.
      form.setFieldsValue({
        scheduleType: ScheduleValueMap.Auto,
        manualGpuMode: ManualGPUModeMap.FullGPU,
        gpu_selector: null,
        gpu_type_selector: null,
        placement_strategy: undefined
      } as any);
      form.setFieldValue('worker_selector', {});
    }
    if (next.clearModelKVCache) {
      form.setFieldValue('extended_kv_cache', { enabled: false });
    }
    if (next.clearModelParams) {
      // Same reason as `clearModelScheduling`: hidden-but-set would keep
      // projecting onto every role through `role_effective_model`.
      form.setFieldsValue({ backend_parameters: [] });
    }
    if (next.clearModelLora) {
      // PD and LoRA cannot be submitted together. Clear the hidden field and
      // retain its snapshot so turning PD back off restores the user's adapters.
      form.setFieldValue('lora_list', []);
    }
    // PD off again: give the model-level fields back. Guarded on the stash
    // rather than on a transition flag, which is what keeps it to the one
    // notification that matters — the ref is non-null only after an enable.
    if (!next.enabled && preservedModelFields.current) {
      const ordinaryEnv = preservedModelFields.current.env;
      const ordinaryFields = _.omit(preservedModelFields.current, [
        'env',
        'envBeforePD'
      ]);
      Object.entries(ordinaryFields).forEach(([field, value]) => {
        form.setFieldValue(field, value);
      });
      if (ordinaryEnv) {
        form.setFieldValue('env', { ...ordinaryEnv, ...env });
      }
      preservedModelFields.current = null;
    }
    // Only when it actually differs. An unconditional write fires the form's
    // onValuesChange on every notification, and that is what drives the
    // compatibility check — so writing the value it already holds turns each
    // mode change into a round trip.
    if (next.replicasLocked && form.getFieldValue('replicas') !== 1) {
      form.setFieldValue('replicas', 1);
    }
  };

  const segmentOptions = [
    {
      value: TABKeysMap.BASIC,
      label: intl.formatMessage({ id: 'models.form.tabs.basic' }),
      icon: <IconFont type="icon-basic" />,
      field: 'name'
    },
    // One entry, because there is one section now. A separate Roles tab that
    // appeared only once PD was on advertised a second destination for what
    // has always been one topic — and the switch it depended on lived under
    // the *other* tab.
    //
    // Gone entirely on an engine PD does not apply to, rather than left
    // pointing at a disabled switch: the section would be one control whose
    // only state is off, and a nav entry leading to it reads as a feature the
    // user failed to find rather than one their engine does not have.
    //
    // Next to a plugin's choice of PD the entry leads to the group settings, so
    // it exists only while they do.
    ...((hasReplicaSection ? pdEffects.enabled : pdEligible)
      ? [
          {
            value: TABKeysMap.PD,
            label: intl.formatMessage({ id: 'models.form.tabs.pd' }),
            icon: <IconFont type="icon-alt-route" />,
            field: hasReplicaSection ? PD_SECTION_FIELD : 'pdMode'
          }
        ]
      : []),
    // Performance is model-level, and under PD both of its fields have moved
    // down to the roles: the KV cache because prefill and decode want
    // different answers, speculative decoding because the NIXL handshake
    // hashes the model and a draft head is part of it (F17). An empty section
    // with a familiar name is worse than no section -- it reads as "nothing
    // to tune here".
    ...(pdEffects.enabled
      ? []
      : [
          {
            value: TABKeysMap.PERFORMANCE,
            label: intl.formatMessage({ id: 'models.form.tabs.performance' }),
            icon: <IconFont type="icon-speed" />,
            field: 'extended_kv_cache.enabled'
          }
        ]),
    // Same reason Performance is excluded: the section itself is gone under PD
    // (every GPU-bearing role carries its own "Resources and scheduling"), so
    // a nav entry that survives it scrolls to nothing — the tab looks dead
    // rather than absent.
    ...(pdEffects.enabled
      ? []
      : [
          {
            value: TABKeysMap.SCHEDULING,
            label: intl.formatMessage({ id: 'models.form.tabs.scheduling' }),
            icon: <IconFont type="icon-rule_settings" />,
            field: 'scheduleType'
          }
        ]),
    {
      value: TABKeysMap.ADVANCED,
      label: intl.formatMessage({ id: 'models.form.tabs.advanced' }),
      icon: <IconFont type="icon-advance" />,
      field: 'categories'
    }
  ];

  const segmentedTop = useMemo(() => {
    if (
      modelSourceMap.local_path_value === source ||
      action === PageAction.EDIT ||
      formKey === DeployFormKeyMap.CATALOG
    ) {
      return {
        top: 0,
        offsetTop: 96
      };
    }

    return {
      top: 50,
      offsetTop: 146
    };
  }, [source, formKey, action]);

  const handleSumit = () => {
    form.submit();
  };

  // voxbox is not support multi gpu
  const updateGPUSelector = (backend: string) => {
    const currentSelector = form.getFieldValue('gpu_selector');
    const gpuids = currentSelector?.gpu_ids || [];

    if (backend === backendOptionsMap.voxBox && gpuids.length > 0) {
      return {
        gpu_selector: {
          gpu_ids: [gpuids[0]],
          gpus_per_replica: null
        }
      };
    }
    if (gpuids.length > 0) {
      return {
        gpu_selector: {
          gpu_ids: gpuids,
          gpus_per_replica: currentSelector?.gpus_per_replica ?? null
        }
      };
    }
    return {
      gpu_selector: currentSelector ?? null
    };
  };

  const updateFieldsOnGGUF = () => {
    // when isGGUF is true, set distributed_inference_across_workers and cpu_offloading to true
    return {
      distributed_inference_across_workers: true,
      cpu_offloading: true
    };
  };

  const handleBackendChange = async (
    val: string,
    option?: BackendOption,
    isCurrent?: () => boolean
  ) => {
    if (!isCurrent) props.onEvaluationDirty?.();
    const session = ++backendChangeSessionRef.current;
    setImageModePicked(false);
    // A new engine replaces engine-specific settings, including the deferred
    // snapshot, so disabling PD must not resurrect the old engine's defaults.
    // The ordinary replica count is independent of the engine and survives.
    preservedModelFields.current = preservedModelFields.current
      ? { replicas: preservedModelFields.current.replicas }
      : null;
    const nextDefaults = { ...form.getFieldsValue(true), backend: val };
    const engineBackends = pdEngineConfigs(
      rolesFormToPayload(nextDefaults.roles, nextDefaults),
      nextDefaults
    ).map((engine) => engine.backend);
    const clearPD = !(engineBackends.length ? engineBackends : [val]).every(
      (name) =>
        PD_ELIGIBLE_BACKENDS.includes(
          resolveBackendEngine(
            name,
            name === val ? option : findBackendOption(flatBackendOptions, name)
          ) ?? ''
        )
    );
    const keepPD =
      !clearPD &&
      (pdEffects.enabled ||
        Boolean(nextDefaults.roles?.length) ||
        Boolean(nextDefaults.disaggregation?.mode));
    if (clearPD) {
      if (preservedModelFields.current) {
        form.setFieldValue('replicas', preservedModelFields.current.replicas);
        preservedModelFields.current = null;
      }
      setPDEffects({
        enabled: false,
        mode: null,
        isCustomMode: false,
        replicasLocked: false,
        scalingDisabled: false,
        clearModelKVCache: false
      });
    } else if (nextDefaults.roles?.length) {
      const nextRoles = resetInheritingRolesOnBackendChange(
        nextDefaults.roles,
        {
          nextBackend: val,
          backendOption: option,
          useVersionedDefaults:
            routerFamilies !== undefined || Boolean(previewPlan)
        }
      );
      if (nextRoles && nextRoles !== nextDefaults.roles) {
        form.setFieldValue('roles', nextRoles);
      }
    }
    // Unmount backend-specific fields before writing the new defaults. With
    // preserve={false}, role fields can restore initialValues during cleanup
    // on edit, so clear the entire PD value after that cleanup has finished.
    await new Promise((resolve) => {
      setTimeout(resolve, 100);
    });
    if (
      backendChangeSessionRef.current !== session ||
      (isCurrent && !isCurrent())
    ) {
      return;
    }
    if (clearPD && nextDefaults.roles?.length) {
      form.setFieldValue('env', {
        ...option?.default_env,
        ...form.getFieldValue('env')
      });
    }
    // A mode follows the default of the new engines until one is chosen --
    // the user's, or the one the stored deployment was saved with. A chosen
    // one is kept where the new engines can be saved with it, and falls back
    // to OFF where they cannot: vLLM and SGLang read a priority in opposite
    // directions, so a named direction does not survive the switch between
    // them.
    const priorityFamily = requestPriorityFamily(
      // The same engines the field is shown for and the payload is settled
      // on: an ordinary deployment's own backend, or the engine roles under
      // PD, the router left out.
      deploymentEngineBackends(nextDefaults, keepPD),
      flatBackendOptions
    );
    const requestPriorityModeChosen =
      requestPriorityModeChosenRef.current ||
      initialValues?.request_priority_mode != null;
    form.setFieldsValue({
      ...(clearPD ? { roles: null, disaggregation: null } : {}),
      backend_version: null, // don't set default version here, let the user select it
      backend_parameters: keepPD ? [] : option?.default_backend_param || [],
      // An image and its command belong to the backend they were entered for,
      // and vLLM and SGLang both offer the field, so without this the image
      // would follow along when switching between the two.
      image_name: null,
      run_command: null,
      // Switching away from vLLM clears it: carrying the declaration to, say,
      // SGLang would have the gateway forward a request the new image cannot
      // answer, where translating it would have worked.
      native_anthropic_api: derivesNativeAnthropicApi(val, option),
      request_priority_mode: requestPriorityModeChosen
        ? requestPriorityModeForFamily(
            form.getFieldValue('request_priority_mode'),
            priorityFamily
          )
        : defaultRequestPriorityMode(priorityFamily),
      ...updateGPUSelector(val)
    });
    if (!supportsEnginePerformance(val, option)) {
      form.setFieldValue('extended_kv_cache', { enabled: false });
      form.setFieldValue('speculative_config', { enabled: false });
    }
    // A recipe applies its complete configuration after switching engines.
    // Only an independent backend selection should request new defaults.
    if (!isCurrent) onBackendChange?.(val);
  };

  const initialPDEnabled = Boolean(
    initialValues?.roles?.length || initialValues?.disaggregation?.mode
  );
  const editingPD =
    action === PageAction.EDIT &&
    (!realAction || realAction === PageAction.EDIT) &&
    initialPDEnabled;
  const savedRoles = editingPD ? initialValues?.roles : undefined;
  // A PD deployment written through the API may keep its engine parameters at
  // the deployment level, where every role without its own inherits them. An
  // edit keeps them there: an untouched role, seeded with a copy of them, goes
  // back inheriting rather than holding the copy.
  const inheritedParameters: string[] =
    (editingPD && initialValues?.backend_parameters) || NO_PARAMETERS;

  // PD hides the model controls. Recover inherited defaults without sending
  // the unmounted algorithm selector's empty string to the API.
  const pdModelSpeculation = () => {
    const config = form.getFieldValue('speculative_config');
    return config?.enabled === false && config.algorithm === ''
      ? { enabled: false }
      : config;
  };

  const withPluginFields = <T extends object>(
    payload: T,
    values: Record<string, any>
  ): T =>
    pluginForm?.toPayload
      ? (pluginForm.toPayload(payload, values, {
          isEdit: (realAction ?? action) === PageAction.EDIT,
          initialValues
        }) as T)
      : payload;

  // generate the data is available for the backend including the gpu_ids
  const buildPayload = (formdata: FormData) => {
    const data = _.cloneDeep(formdata);
    // A role edit can change the engines without using the backend dropdown.
    // Derive the mode from the live engines even when the switch is unmounted.
    const storedMode =
      action === PageAction.EDIT
        ? initialValues?.request_priority_mode
        : undefined;
    const priorityMode = data.request_priority_mode ?? storedMode;
    if (priorityMode) {
      const backends = deploymentEngineBackends(
        { ...data, roles: form.getFieldValue('roles') },
        pdEffects.enabled
      );
      const known = backends.filter(
        (name) => !isBackendDefinitionMissing(name, flatBackendOptions)
      );
      const family = requestPriorityFamily(known, flatBackendOptions);
      const missing = known.length !== backends.length;
      // A missing row hides the switch too. Preserve an untouched edit unless
      // the known engines already rule out priority (unsupported or mixed).
      const keepStoredMode =
        missing &&
        storedMode &&
        realAction !== PageAction.COPY &&
        !requestPriorityModeChosenRef.current &&
        (!known.length || family) &&
        _.isEqual(
          backends,
          deploymentEngineBackends(initialValues, initialPDEnabled)
        );
      data.request_priority_mode = keepStoredMode
        ? storedMode
        : requestPriorityModeForFamily(priorityMode, missing ? null : family);
    }
    if (canUseLocalValidation()) {
      data.scheduler_validation = form.getFieldValue('scheduler_validation');
    } else {
      delete data.scheduler_validation;
    }
    // Catalog metadata is stored without a visible Form.Item.
    data.meta = form.getFieldValue('meta');
    data.categories = normalizeModelCategories(data.categories);
    const gpuSelector = generateGPUIds(data);
    const allValues = {
      // `pdMode` joins the UI-only pair: it says which Segmented state is
      // selected, while `disaggregation` is what carries the intent.
      ..._.omit(data, [
        'scheduleType',
        'manualGpuMode',
        'pdMode',
        'pd_plan_commit'
      ]),
      ...gpuSelector
    };
    // A group left on "same as model" submits its fields as null, which is the
    // wire's word for inherit — so the transform is what makes the form's shape
    // and the payload's shape the same. `null` rather than `[]` for no roles:
    // an empty array is a group with no members, while null is the plain
    // single-role deployment every model is today.
    if (pdEffects.enabled) {
      allValues.disaggregation = form.getFieldValue('disaggregation');
      // PD hides the deployment replica field. Keep stopped deployments
      // stopped on Save, including a conversion from an ordinary deployment.
      if (props.deploymentReplicas === 0) {
        allValues.replicas = 0;
      }
      // 🔴 `form.getFieldValue`, not `data.roles`. `data` is what `onFinish`
      // hands over, and antd builds that from REGISTERED fields only — a value
      // written with `setFieldValue` under a path that has no `Form.Item` is
      // simply absent from it. `roles[i].__injected` is exactly that: the
      // snapshot of what the PD recipe seeded into the role's parameter list,
      // written by `role-form` / `router-form` and read by
      // `stripUntouchedInjection` to take those rows back off.
      //
      // Reading it off `data` therefore made the strip a no-op, and every new
      // PD deployment submitted the recipe's own rows as if the user had typed
      // them — including the `{{...}}` placeholders, which only the worker can
      // resolve. Observed as a launch failure: «A configuration value reached
      // the engine unrendered ... Unrendered: {{kv_lease_duration}}», with the
      // JSON further mangled by `flatten_to_argv` re-tokenizing it.
      //
      // The role transform also needs the full PD intent. Only the transport
      // is registered, so using `data.disaggregation` drops KV Events and
      // makes the transform discard the Conductor as if the switch were off.
      allValues.speculative_config = pdModelSpeculation();
      const roles = rolesFormToPayload(
        deploymentRoles(form.getFieldValue('roles')),
        {
          ...data,
          speculative_config: allValues.speculative_config,
          backend_parameters: inheritedParameters,
          worker_selector: {},
          disaggregation: allValues.disaggregation
        },
        savedRoles
      );
      // Model-level performance fields are unmounted under PD. Read them
      // from the store so pre-existing defaults and explicit clears survive.
      allValues.extended_kv_cache = form.getFieldValue('extended_kv_cache');
      const encoder = roles?.find((role) => role.name === RoleValueMap.Encoder);
      if (encoder && allValues.extended_kv_cache?.enabled) {
        encoder.extended_kv_cache = { enabled: false };
      }
      allValues.roles = roles;
      // Unmounted fields are absent from onFinish. Explicit empty values
      // clear stored top-level settings; omitting them preserves them on PUT.
      allValues.lora_list = [];
      allValues.backend_parameters = inheritedParameters;
      allValues.worker_selector = {};
    } else {
      allValues.roles = null;
      allValues.disaggregation = null;
      // Saved adapters can be in the store before their Form.Item registers.
      const adapters: FormData['lora_list'] | undefined =
        form.getFieldValue('lora_list');
      if (adapters) {
        const basePath = form.getFieldValue('local_path');
        allValues.lora_list = adapters.map((entry) =>
          normalizeLoraAdapter(entry, basePath)
        );
      }
    }
    const storedVolumeMounts = form.getFieldValue('volume_mounts');
    if ('volume_mounts' in allValues || storedVolumeMounts !== undefined) {
      allValues.volume_mounts = normalizeVolumeMountsForPayload(
        'volume_mounts' in allValues
          ? allValues.volume_mounts
          : storedVolumeMounts
      );
    }
    allValues.scaling_schedule = getScalingSchedulePayload(
      allValues.scaling_schedule,
      allValues.replicas
    );
    return withPluginFields(
      formKey === DeployFormKeyMap.CATALOG && allValues.roles?.length
        ? getCatalogFormValues(form, allValues)
        : allValues,
      form.getFieldsValue(true)
    );
  };

  const asPDDraft = (deployment: FormData): PDDeploymentDraft => ({
    deployment,
    ...(props.modelId === undefined ? {} : { model_id: props.modelId })
  });
  const initialPDDraft = useMemo<PDDeploymentDraft | undefined>(() => {
    if (!initialValues || !initialPDEnabled) return undefined;
    const merged = {
      ...initialValues,
      scheduler_validation:
        policy === null ? initialValues.scheduler_validation : undefined,
      source: initialValues.source ?? props.source,
      backend_version: initialValues.backend_version || null
    };
    const roles = rolesFormToPayload(
      initialValues.roles
        ? deploymentRoles(
            syncConductorRole(initialValues.roles, initialValues.disaggregation)
          )
        : initialValues.roles,
      {
        ...merged,
        backend_parameters: inheritedParameters,
        worker_selector: {},
        disaggregation: initialValues.disaggregation
      },
      savedRoles
    );
    return asPDDraft(
      withPluginFields(
        {
          ...merged,
          backend_parameters: inheritedParameters,
          worker_selector: {},
          roles
        } as FormData,
        initialValues
      )
    );
  }, [
    policy,
    initialValues,
    initialPDEnabled,
    props.source,
    props.modelId,
    savedRoles,
    inheritedParameters
  ]);
  const buildPDDraft = () => asPDDraft(buildPayload(form.getFieldsValue()));
  const handleOk = async (formdata: FormData) => {
    if (pdSaveInFlight.current) return;
    const savePolicy = readPolicy();
    const payload = pdEffects.enabled
      ? buildPDDraft().deployment
      : buildPayload(formdata);
    // Saving what was opened would still write a revision, and the plan the
    // save attaches makes a deployment that ran without one stale.
    if (
      props.onUnchanged &&
      editingPD &&
      props.savedDeployment &&
      writesNothingNew(payload, props.savedDeployment)
    ) {
      props.onUnchanged();
      return;
    }
    const fingerprint = pdDraftFingerprint(asPDDraft(payload));
    const review = payload.disaggregation ? pdPlanReviewRef.current : null;
    const bindingRequired =
      Boolean(payload.disaggregation) &&
      (requiresPDBinding(payload) ||
        props.pdPlanRequired ||
        (props.modelId != null && requiresPDBinding(initialValues)));
    if (bindingRequired || review?.attempted) {
      pdSaveInFlight.current = true;
      try {
        const result = await review?.reviewForSave();
        if (
          readPolicy() === savePolicy &&
          pdDraftFingerprint(buildPDDraft()) === fingerprint
        ) {
          if (result?.commit) {
            if (result.warning) message.warning(result.warning);
            onOk({ ...payload, pd_plan_commit: result.commit });
            return;
          }
          // A background check does not opt an ordinary P/D draft into a
          // signed plan when the resolver cannot produce a committable plan.
          if (!bindingRequired && (result?.legacyAllowed || !result?.handled)) {
            onOk(payload);
            return;
          }
        }
        if (!result?.handled) {
          message.warning(
            intl.formatMessage({ id: 'models.form.pd.bindingRequired' })
          );
        }
        onFinishFailed?.({ errorFields: [] });
      } finally {
        pdSaveInFlight.current = false;
      }
      return;
    }
    onOk(payload);
  };

  const catalogLoadsScopedOptions =
    formKey === DeployFormKeyMap.CATALOG && !!onClusterChange;

  // Reset per-cluster GPU selections before loading options for the new scope.
  // The schedule mode itself is kept: switching cluster must not kick a
  // vGPU-mode form back to Auto (the auto-seed fires exactly on that path).
  // The manual mode's GPU source is the exception — a Docker cluster publishes
  // no InstanceTypes, so vGPU slicing has nothing to select there and the
  // source falls back to whole cards (schedule-type hides the switch to match).
  const applyClusterScopedOptions = (value: number) => {
    if (!catalogLoadsScopedOptions) {
      getGPUOptionList({ clusterId: value });
      getBackendOptions({ cluster_id: value });
    }
    const isDocker =
      clusterList.find((item) => item.value === value)?.provider ===
      ProviderValueMap.Docker;
    const disaggregation = form.getFieldValue('disaggregation');
    if (disaggregation) {
      form.setFieldValue('disaggregation', {
        ...disaggregation,
        vendor: undefined
      });
    }
    const roles: RoleFormItem[] | null | undefined =
      form.getFieldValue('roles');
    if (roles?.length) {
      form.setFieldValue(
        'roles',
        roles.map((role) => {
          const cache = role.extended_kv_cache;
          const cacheStale =
            cache?.mode === 'shared' &&
            cache.cache_service_id != null &&
            !knownCacheService(value, cache.cache_service_id);
          return {
            ...role,
            gpu_selector: null,
            gpu_type_selector: null,
            worker_selector: null,
            ...(role.name === RoleValueMap.Router ||
            role.name === RoleValueMap.KVConductor
              ? { scheduleType: ScheduleValueMap.Auto }
              : isDocker
                ? { manualGpuMode: ManualGPUModeMap.FullGPU }
                : {}),
            ...(cacheStale
              ? {
                  extended_kv_cache: {
                    ...cache,
                    enabled: false,
                    mode: 'local',
                    cache_service_id: null
                  }
                }
              : {})
          };
        })
      );
    }
    form.setFieldsValue({
      gpu_selector: null,
      gpu_type_selector: null,
      ...(isDocker ? { manualGpuMode: ManualGPUModeMap.FullGPU } : {})
    });
  };

  // User explicitly picked a cluster: refresh scoped options and re-evaluate.
  const handleClusterChange = async (value: number) => {
    applyClusterScopedOptions(value);
    await onClusterChange?.(value);
    // The catalog drawer evaluates its complete spec after both lookups.
    if (catalogLoadsScopedOptions) return;
    await new Promise((resolve) => {
      setTimeout(resolve, 150);
    });
    onValuesChange?.({}, withRoles(form.getFieldsValue()));
  };

  const hasSelectedModel = (values: Partial<FormData>) => {
    switch (values.source) {
      case modelSourceMap.huggingface_value:
        return Boolean(values.huggingface_repo_id?.trim());
      case modelSourceMap.modelscope_value:
        return Boolean(values.model_scope_model_id?.trim());
      case modelSourceMap.ollama_library_value:
        return Boolean(values.ollama_library_model_name?.trim());
      case modelSourceMap.local_path_value:
        return Boolean(values.local_path?.trim());
      default:
        return false;
    }
  };

  // The basic form seeds a default cluster on open or when the active org
  // scope changes. Refresh scoped options, and re-evaluate when a model is
  // already set so stale warnings (e.g. from an empty cluster) are cleared
  // and evaluated against the seeded cluster.
  const handleClusterSeed = async (value: number) => {
    const session = ++clusterSeedSessionRef.current;
    applyClusterScopedOptions(value);
    if (onClusterChange) {
      try {
        await onClusterChange(value);
      } catch (error) {
        console.error('Cluster seed onClusterChange failed:', error);
        return;
      }
      if (clusterSeedSessionRef.current !== session) return;
    }
    if (!open || catalogLoadsScopedOptions || action === PageAction.EDIT) {
      return;
    }
    // `OnlineSource` / `LocalPathSource` gate on `Form.useWatch('source')`,
    // which is `undefined` on first render, so their Form.Items may not be
    // registered yet when `BasicForm`'s mount effect seeds the cluster.
    // Overlay model-identifying fields from the live store so `hasSelectedModel`
    // and evaluation still see them while registered fields keep precedence.
    const storeValues = form.getFieldsValue(true);
    const modelSourceFields = _.pick(storeValues, [
      'huggingface_repo_id',
      'huggingface_filename',
      'model_scope_model_id',
      'model_scope_file_path',
      'ollama_library_model_name',
      'local_path',
      'worker_selector',
      'backend',
      'backend_parameters',
      'env'
    ]);
    const values = withRoles({
      ...modelSourceFields,
      ...form.getFieldsValue(),
      source: storeValues.source ?? props.source,
      cluster_id: value
    });
    if (!hasSelectedModel(values)) {
      return;
    }
    onValuesChange?.({}, values);
  };

  // Track role settings that require a fresh evaluation as soon as they
  // change. Switching algorithms can change P/D compatibility even when
  // the draft depth and role placement stay the same.
  const rolesEvaluationSignature = (roles?: any[] | null) =>
    JSON.stringify(
      (roles || []).map((role: any) => [
        role?.name,
        role?.replicas,
        role?.scheduler_validation,
        role?.gpu_selector,
        role?.gpu_type_selector,
        role?.resources,
        role?.env_mode,
        role?.speculative_config?.enabled
          ? (role.speculative_config.algorithm ?? null)
          : null
      ])
    );

  const rolesSignatureRef = React.useRef<string>(
    rolesEvaluationSignature(initialValues?.roles)
  );

  /**
   * The form's values with the roles read off the store rather than off what
   * antd handed over.
   *
   * 🔴 The same trap `handleOk` documents: antd builds `allValues` from
   * REGISTERED fields only, and `roles[i].__injected` — the snapshot of what
   * the PD recipe seeded into a role's parameter list — is written with
   * `setFieldValue` under a path that has no `Form.Item`. Evaluating the
   * version without it means `stripUntouchedInjection` has nothing to strip,
   * so the recipe's own rows (including `{{...}}` placeholders only the worker
   * can resolve) are sent as if the user had typed them.
   */
  const withRoles = (values: Record<string, any>) => {
    const model = canUseLocalValidation()
      ? {
          ...values,
          scheduler_validation: form.getFieldValue('scheduler_validation')
        }
      : _.omit(values, 'scheduler_validation');
    const roles = deploymentRoles(form.getFieldValue('roles'));
    return roles?.length
      ? {
          ...model,
          replicas: form.getFieldValue('replicas'),
          roles,
          speculative_config: pdModelSpeculation(),
          disaggregation: form.getFieldValue('disaggregation')
        }
      : model;
  };

  useLayoutEffect(() => {
    if (previousPolicy.current === effectivePolicy) return;
    previousPolicy.current = effectivePolicy;
    if (open && props.onEvaluationDirty) {
      onValuesChange?.({}, withRoles(form.getFieldsValue()), {
        policyChanged: true
      });
    }
  }, [effectivePolicy]);

  const getFieldPaths = (obj: Record<string, any>, prefix = ''): string => {
    const result = Object.entries(obj).flatMap(([key, value]) => {
      const path = prefix ? `${prefix}.${key}` : key;
      return typeof value === 'object' &&
        value !== null &&
        !Array.isArray(value)
        ? getFieldPaths(value, path)
        : [path];
    });

    return result[0] || '';
  };

  const isGPULabelSelectorField = (field: string) =>
    field === 'gpu_selector.label_selector' ||
    field.startsWith('gpu_selector.label_selector.');

  /**
   * auto check compatibility or notify recreate when certain fields change
   * @param changedValues
   * @param allValues
   * @returns
   */
  const handleOnValuesChange = async (changedValues: any, allValues: any) => {
    if (!open) return;
    if ('request_priority_mode' in changedValues) {
      requestPriorityModeChosenRef.current = true;
    }
    if (pdEffects.enabled) {
      clearIncompatibleRoleCaches(pdEffects.modeData);
    }
    const fieldName = getFieldPaths(changedValues);
    const patch = Array.isArray(changedValues.roles)
      ? changedValues.roles.find(Boolean)
      : changedValues;
    if (
      props.onEvaluationDirty &&
      patch &&
      Object.keys(patch).some((field) =>
        [
          'local_path',
          'huggingface_repo_id',
          'model_scope_model_id',
          'backend_parameters',
          'env',
          'image_name',
          'run_command'
        ].includes(field)
      )
    ) {
      onValuesChange?.(changedValues, withRoles(allValues), { debounce: true });
      return;
    }

    // Compatibility needs no check in any mode: the worker reads the mode
    // only to add a scheduling flag. On edit, though, the change has to
    // reach the recreate check -- with the mode on, the worker starts the
    // engine on priority scheduling itself, so a running instance has to
    // be restarted to take one.
    if (
      (DO_NOT_TRIGGER_CHECK_COMPATIBILITY.includes(fieldName) &&
        !(
          action === PageAction.EDIT && fieldName === 'request_priority_mode'
        )) ||
      isGPULabelSelectorField(fieldName) ||
      isPluginFormField(fieldName) ||
      (action === PageAction.EDIT &&
        (DO_NOT_NOTIFY_RECREATE.includes(fieldName) ||
          isRoleNonRecreateOnlyChange(changedValues)))
    ) {
      return;
    }
    // Role inputs such as engine parameters can change on every keystroke.
    // Use the evaluation signature to avoid a full group solve while typing
    // on create; edit mode only runs local recreate-warning checks.
    if (fieldName === 'roles' && action !== PageAction.EDIT) {
      const roleChange = Array.isArray(changedValues.roles)
        ? changedValues.roles.find(Boolean)
        : undefined;
      // Cache and speculative inputs that report completed writes separately
      // must not fire while typing or while the signature lags a prior write.
      if (roleChange && Object.keys(roleChange).length === 1) {
        const roleField = getFieldPaths(roleChange);
        if (
          isGPULabelSelectorField(roleField) ||
          ((roleField.startsWith('extended_kv_cache.') ||
            roleField.startsWith('speculative_config.')) &&
            DO_NOT_TRIGGER_CHECK_COMPATIBILITY.includes(roleField))
        ) {
          return;
        }
      }
      const signature = rolesEvaluationSignature(form.getFieldValue('roles'));
      if (signature === rolesSignatureRef.current) {
        return;
      }
      rolesSignatureRef.current = signature;
    } else if (action !== PageAction.EDIT) {
      rolesSignatureRef.current = rolesEvaluationSignature(
        form.getFieldValue('roles')
      );
    }
    onValuesChange?.(changedValues, withRoles(allValues));
  };

  const handleOnCollapseChange = (keys: string | string[]) => {
    setActiveKey(Array.isArray(keys) ? keys : [keys]);
  };

  const handleOnFinishFailed = (errorInfo: any) => {
    setSubmitAttempted(true);
    onFinishFailed?.(errorInfo);
    const { errorFields } = errorInfo;
    if (errorFields && errorFields.length > 0) {
      const collapseKeys: string[] = [];
      const names = errorFields.map((item: any) => {
        const name = item.name[0];
        const inReplicaSection =
          isPluginFormField(name) ||
          (hasReplicaSection && name === 'scaling_schedule');
        if (!inReplicaSection) return name;
        // The sections of a plugin sit next to the replica counts: with the
        // roles under PD, in Basic otherwise.
        return pdEffects.enabled ? 'roles' : 'name';
      });
      const isAdvancedRequired = names.some((name: string) =>
        advancedRequiredFields.includes(name)
      );

      const isPerformanceRequired = names.some((name: string) =>
        performanceRequiredFields.includes(name)
      );

      const isScheduleRequired = names.some((name: string) =>
        scheduleRequiredFields.includes(name)
      );

      const isBaseRequired = names.some((name: string) =>
        baseRequiredFields.includes(name)
      );

      const isPDRequired = names.some((name: string) =>
        pdRequiredFields.includes(name)
      );

      if (isPDRequired) {
        collapseKeys.push(TABKeysMap.PD);
      }

      // A plugin may put fields of its own in the panel, which has none
      // under PD.
      const values = form.getFieldsValue(true);
      const isPluginScheduling =
        !pdEffects.enabled &&
        errorFields.some((item: any) =>
          isPluginSchedulingField(item.name, values)
        );

      if (isScheduleRequired || isPluginScheduling) {
        collapseKeys.push(TABKeysMap.SCHEDULING);
      }

      if (isPerformanceRequired) {
        collapseKeys.push(TABKeysMap.PERFORMANCE);
      }

      if (isAdvancedRequired) {
        collapseKeys.push(TABKeysMap.ADVANCED);
      }

      const firstError = errorFields[0].name;
      // A section of a plugin can be longer than the screen, so going to the
      // top of its panel is not enough: the form goes to the field instead.
      // The same goes for the roles, which have no panel then. The switch of PD
      // is hidden there, so its error leads to the section it belongs to.
      const goToField =
        isPluginFormField(firstError[0]) ||
        (hasReplicaSection && firstError[0] === 'roles');

      if (goToField) {
        setTimeout(
          () =>
            form.scrollToField(firstError, {
              behavior: 'smooth',
              block: 'center'
            }),
          PANEL_OPEN_MS
        );
      } else if (isBaseRequired) {
        scrollTabsRef.current?.handleTargetChange(TABKeysMap.BASIC);
      } else if (isPDRequired) {
        scrollTabsRef.current?.handleTargetChange(TABKeysMap.PD);
      } else if (isScheduleRequired) {
        scrollTabsRef.current?.handleTargetChange(TABKeysMap.SCHEDULING);
      } else if (isPerformanceRequired) {
        scrollTabsRef.current?.handleTargetChange(TABKeysMap.PERFORMANCE);
      } else if (isAdvancedRequired && formKey === DeployFormKeyMap.CATALOG) {
        scrollTabsRef.current?.handleTargetChange(TABKeysMap.ADVANCED);
      } else if (
        isAdvancedRequired &&
        formKey === DeployFormKeyMap.DEPLOYMENT
      ) {
        scrollTabsRef.current?.handleTargetChange(TABKeysMap.BASIC);
      }

      setActiveKey((prev: string[]) => [
        ...new Set([...prev, ...collapseKeys])
      ]);
      if (
        hasPluginComponent('PDRoleReplicaField') ||
        isPluginFormField(firstError[0])
      ) {
        rolesRef.current?.revealError(errorFields);
      }
    }
  };

  useImperativeHandle(ref, () => {
    return {
      form: form,
      submit: handleSumit,
      resetFields: (fields: any[]) => {
        form.resetFields(fields);
      },
      setFieldsValue: (values: FormData) => {
        form.setFieldsValue(values);
      },
      applyCatalogSpec: (values: Partial<FormData>) => {
        const pdActive =
          !!form.getFieldValue('roles')?.length ||
          !!form.getFieldValue(['disaggregation', 'mode']);
        const modelFields = _.cloneDeep(getCatalogModelFields(values));
        const env = form.getFieldValue('env');
        const envBeforePD = preservedModelFields.current?.envBeforePD;
        const editedOptOut = catalogEvaluationOptOut.current;
        const skipEvaluationValue =
          editedOptOut === undefined
            ? modelFields.env[SKIP_MODEL_EVALUATION_ENV]
            : editedOptOut;
        // A new spec replaces the configuration to restore when PD turns off.
        // Missing model fields use defaults instead of inheriting the old spec.
        preservedModelFields.current = pdActive
          ? {
              ...modelFields,
              env: _.omit(modelFields.env, [SKIP_MODEL_EVALUATION_ENV])
            }
          : null;
        // A spec holds nothing for the sections of a plugin, e.g. a null
        // policy, which must not wipe what the plugin set up or the user chose.
        form.setFieldsValue(
          _.omit(values, [
            ...Object.keys(modelFields),
            ...(pluginForm?.fields ?? [])
          ])
        );
        const activeFields = pdActive
          ? {
              ...getCatalogModelFields({}),
              env: _.omitBy(
                env,
                (value: any, key: string) => envBeforePD?.[key] === value
              ),
              placement_strategy: undefined
            }
          : modelFields;
        activeFields.env = _.omit(activeFields.env, [
          SKIP_MODEL_EVALUATION_ENV
        ]);
        if (skipEvaluationValue != null) {
          activeFields.env[SKIP_MODEL_EVALUATION_ENV] = skipEvaluationValue;
        }
        // Replace nested maps and cache objects; setFieldsValue deep-merges
        // them and would retain keys from the previous catalog spec.
        Object.entries(activeFields).forEach(([field, value]) => {
          form.setFieldValue(field, value);
        });
      },
      applyRuntimeChoice: (runtime: RuntimeChoice) => {
        applyRuntimeChoice(runtime);
      },
      setPDEnabled,
      setFieldValue: (name: string | (string | number)[], value: any) => {
        form.setFieldValue(name, value);
      },
      getFieldValue: (name: string) => {
        return form.getFieldValue(name);
      },
      getFieldsValue: (all = false) => {
        return all ? form.getFieldsValue(true) : form.getFieldsValue();
      },
      getEvaluationValues: () => withRoles(form.getFieldsValue()),
      getGPUOptionList,
      getBackendOptions
    };
  });

  useEffect(() => {
    if (isGGUF || (!localPath && !modelScopeModelId && !huggingfaceRepoId)) {
      return;
    }
    let params = {};
    if (source === modelSourceMap.local_path_value) {
      params = { local_path: localPath };
    } else if (source === modelSourceMap.modelscope_value) {
      params = { model_scope_model_id: modelScopeModelId };
    } else if (source === modelSourceMap.huggingface_value) {
      params = { huggingface_repo_id: huggingfaceRepoId };
    }

    // TODO
    // fetchContextLength({ ...params, source });
  }, [isGGUF, source, localPath, modelScopeModelId, huggingfaceRepoId]);

  const handleActiveChange = (key: string[]) => {
    setActiveKey(key);
  };

  // Keep this mounted whether PD is on or off: see the note at its place below.
  const pdSettings = (
    <>
      {/* Hidden, not left out, next to a plugin's choice of PD: that choice
          flips this switch through the ref. */}
      <PDDisaggregation
        variant="toggle"
        hidden={hasReplicaSection}
        toggleRef={pdToggleRef}
        onEffectsChange={handlePDEffectsChange}
      ></PDDisaggregation>
      {pdEffects.enabled && (
        <Roles
          ref={rolesRef}
          enabled={pdEffects.enabled}
          mode={pdEffects.modeData}
          modeName={pdEffects.mode}
          seedSchedulingFromModel={!pdEffects.modelSchedulingCleared}
          previewPlan={previewPlan}
          routerFamilies={routerFamilies}
          // The PD block's body, mounted inside the
          // group-settings card so «哪条通道 / 最紧到哪一档»
          // read as one group-wide topic instead of two
          // sections a scroll apart.
          pdBody={
            <>
              <PDDisaggregation
                variant="body"
                // What the switch discarded on the way in.
                // Produced by the other instance's handler
                // and rendered by this one, so it travels
                // through here rather than through state
                // neither of them shares.
                cacheCleared={pdEffects.cacheCleared}
                modeCleared={pdEffects.modeCleared}
                loraCleared={pdEffects.loraCleared}
                schedulingCleared={pdEffects.schedulingCleared}
                recipes={pdRecipes}
                previewPlan={previewPlan}
                previewMembershipUpdate={previewMembershipUpdate}
                // The transport picker is in here, so the
                // choice is made here — but the switch above
                // owns `enabled`. Only the choice comes back,
                // patched onto what the switch published.
                onModeChange={(mode, data) => {
                  clearIncompatibleRoleCaches(data);
                  setPDEffects((prev) => ({
                    ...prev,
                    mode,
                    modeData: data,
                    isCustomMode: mode === PD_MODE_CUSTOM,
                    // Picking one answers the notice.
                    modeCleared: false
                  }));
                }}
              />
              <PDDeploymentPreview
                open={open}
                buildDraft={buildPDDraft}
                initialDraft={initialPDDraft}
                deferInitialPreview={editingPD}
                onEvaluationChange={props.onPDEvaluationChange}
                expectedSavedRevision={openedSavedRevision.current}
                saveReviewRef={pdPlanReviewRef}
                onPlanChange={setPreviewPlan}
                onMembershipUpdateChange={setPreviewMembershipUpdate}
                onRecipesChange={setPDRecipes}
                onRouterFamiliesChange={setRouterFamilies}
                onTopologyChange={(topology) =>
                  handleOnValuesChange(
                    { disaggregation: { topology } },
                    form.getFieldsValue()
                  )
                }
              />
            </>
          }
        ></Roles>
      )}
    </>
  );

  return (
    <FormContext.Provider
      value={{
        isGGUF: isGGUF,
        formKey: formKey,
        source: props.source,
        action: action,
        realAction: realAction,
        gpuOptions: gpuOptions,
        vendorsByCluster,
        clusterList: clusterList,
        backendOptions: backendOptions,
        flatBackendOptions: flatBackendOptions,
        workerLabelOptions: workerLabelOptions,
        gpuLabelOptions: gpuLabelOptions,
        initialValues: initialValues,
        modelContextData: modelContextData,
        submitAttempted: submitAttempted,
        clearCacheFormValues: clearCacheFormValues,
        imageModePicked: imageModePicked,
        setImageModePicked: setImageModePicked,
        setPDEnabled,
        recipeEdited,
        onRecipeApply: props.onRecipeApply,
        /**
         * The WRAPPED handler, not the raw prop.
         *
         * 🔴 Sections that re-evaluate after writing the store by hand call
         * this as `onValuesChange?.({}, form.getFieldsValue())`, and antd
         * builds that object from REGISTERED paths only. `roles[i].__injected`
         * — the snapshot of what the PD recipe seeded into a role's parameter
         * list — is written with `setFieldValue` under a path that has no
         * `Form.Item`, so it is always missing from it. Handed the raw prop,
         * every one of those calls evaluated a group whose recipe rows still
         * carried `{{ports.kv_port}}`: `stripUntouchedInjection` had no
         * snapshot to strip against, so the compatibility answer described a
         * deployment nobody would ever get.
         *
         * `handleOnValuesChange` is where `withRoles` puts the store's own
         * `roles` back — the same fix `handleOk` documents on the submit path —
         * and it carries the DO_NOT_TRIGGER filters with it, so every consumer
         * gets both by doing nothing.
         */
        onValuesChange: handleOnValuesChange,
        onBackendChange: handleBackendChange,
        getBackendSwitchBaseline
      }}
    >
      <ScrollSpyTabs
        ref={scrollTabsRef}
        defaultTarget="basic"
        segmentOptions={segmentOptions}
        activeKey={activeKey}
        setActiveKey={handleActiveChange}
        segmentedTop={segmentedTop}
        getScrollElementScrollableHeight={getScrollElementScrollableHeight}
      >
        <Form
          name="deployModel"
          form={form}
          onFinish={handleOk}
          preserve={false}
          clearOnDestroy={true}
          onValuesChange={(changed, all) => {
            if (
              Object.keys(changed).some(
                (field) =>
                  ![
                    'name',
                    'description',
                    'enable_model_route',
                    'source',
                    'huggingface_repo_id',
                    'model_scope_model_id',
                    'local_path',
                    'organization_id',
                    'cluster_id'
                  ].includes(field)
              )
            )
              recipeEdited.current = true;
            handleOnValuesChange(changed, all);
          }}
          onFinishFailed={handleOnFinishFailed}
          scrollToFirstError={true}
          initialValues={{
            // `replicas` is set below (baseline-aware) after ...initialValues so
            // it wins; no plain default here or it'd be a duplicate key.
            scaling_schedule: { enabled: false, rules: [] },
            source: props.source,
            placement_strategy: 'spread',
            scheduleType: ScheduleValueMap.Auto,
            manualGpuMode: ManualGPUModeMap.FullGPU,
            categories: [],
            native_anthropic_api: false,
            restart_on_error: true,
            distributed_inference_across_workers: true,
            mode: 'throughput',
            enable_model_route: true,
            generic_proxy: false,
            extended_kv_cache: {
              enabled: false,
              mode: 'local',
              cache_service_id: null,
              chunk_size: null,
              ram_ratio: 1.2,
              ram_size: null
            },
            speculative_config: {
              enabled: false,
              algorithm: '',
              draft_model: null,
              num_draft_tokens:
                initialValues?.speculative_config?.num_draft_tokens || 4,
              ngram_min_match_length:
                initialValues?.speculative_config?.ngram_min_match_length || 1,
              ngram_max_match_length:
                initialValues?.speculative_config?.ngram_max_match_length || 10
            },
            ...initialValues,
            // On by default where a deployment is created, the engines it
            // ends up with deciding on the way out whether it can be saved
            // so; a deployment saved before the mode existed carries none,
            // which reads as off.
            request_priority_mode:
              initialValues?.request_priority_mode ??
              (action === PageAction.EDIT
                ? RequestPriorityModeValueMap.OFF
                : RequestPriorityModeValueMap.AUTO),
            // When editing a model that already has scheduled scaling on, the
            // stored `replicas` is the scheduler-driven live value. Seed the
            // Replicas field with the baseline instead, so it stays the single
            // source of truth for the idle count (it's copied back to
            // baseline_replicas on submit).
            replicas: getDeploymentFormReplicas(initialValues),
            backend_version: initialValues?.backend_version || null,
            max_context_len: initialValues?.max_context_len || 2048
          }}
        >
          <BasicForm
            pdActive={pdEffects.enabled}
            deploymentReplicas={props.deploymentReplicas}
            sourceList={sourceList}
            clusterList={clusterList}
            sourceDisable={sourceDisable}
            handleClusterChange={handleClusterChange}
            onClusterSeed={handleClusterSeed}
            onSourceChange={onSourceChange}
            replicaSectionContext={{
              modelId: props.modelId,
              getPayload: () => buildPayload(form.getFieldsValue()),
              evaluate: () => handleOnValuesChange({}, form.getFieldsValue()),
              schedule: {
                render: (props) => (
                  <ScheduledScalingForm ref={scheduleRef} embedded {...props} />
                ),
                setEnabled: (enabled) =>
                  scheduleRef.current?.setEnabled(enabled) ??
                  !!form.getFieldValue(['scaling_schedule', 'enabled'])
              },
              pd: {
                enabled: pdEffects.enabled,
                available: pdEligible && !isGGUF,
                setEnabled: (enabled) => {
                  if (enabled === pdEffects.enabled) return;
                  if (enabled && (!pdEligible || isGGUF)) return;
                  void setPDEnabled(enabled);
                }
              },
              Section: RoleSection
            }}
          ></BasicForm>
          {hasReplicaSection && pdEligible && (
            <div data-field={PD_SECTION_FIELD}>{pdSettings}</div>
          )}
          <CollapsePanel
            activeKey={activeKey}
            accordion={false}
            onChange={handleOnCollapseChange}
            items={[
              // One section for the whole topic: the switch that turns PD on
              // and everything that only exists once it is on. It used to be
              // two places a scroll apart — the switch on a row in Basic Info,
              // the roles in a «角色配置» panel that appeared out of nowhere
              // when you flipped it.
              //
              // ⚠️ The item does NOT react to anything PD itself publishes,
              // and that is load-bearing rather than tidy. `PDDisaggregation
              // variant="toggle"` must never unmount while the section is on
              // screen: its mount effect publishes `enabled` from a first
              // render whose `roles` watch has not resolved — i.e. `false` —
              // so a switch that remounts on every flip turns PD back off the
              // moment you turn it on. Paired with `forceRender`, which keeps
              // the children mounted while the panel is collapsed, that makes
              // this the one place the toggle can live. `forceRender` is
              // separately necessary for the roles: without it their fields
              // register only once the panel is opened, and a group submitted
              // without opening it would carry no roles at all.
              //
              // The engine is the ONE thing it may disappear for, and that
              // remount is harmless in the same way the flip's was not:
              // `handleBackendChange` turns PD off before the engine changes,
              // so `enabled: false` is what the section is coming back to
              // anyway. See `pdEligible`.
              //
              // A plugin that offers the choice of PD itself gets the same
              // content outside the panels, mounted under the same condition.
              ...(pdEligible && !hasReplicaSection
                ? [
                    {
                      key: TABKeysMap.PD,
                      label: intl.formatMessage({
                        id: 'models.form.tabs.pd'
                      }),
                      forceRender: true,
                      children: pdSettings
                    }
                  ]
                : []),
              ...(pdEffects.enabled
                ? []
                : [
                    {
                      key: TABKeysMap.PERFORMANCE,
                      label: intl.formatMessage({
                        id: 'models.form.tabs.performance'
                      }),
                      forceRender: true,
                      children: <Performance></Performance>
                    }
                  ]),
              // Gone entirely under PD: every GPU-bearing role carries its own
              // "Resources and scheduling" override, so this card showed the
              // same two fields again and the role card's "Same as model"
              // pointed back at it. The fields are cleared on enable (see
              // `clearModelScheduling`), so "Same as model" now means the
              // defaults — Auto, no selector.
              ...(pdEffects.enabled
                ? []
                : [
                    {
                      key: TABKeysMap.SCHEDULING,
                      label: intl.formatMessage({
                        id: 'models.form.tabs.scheduling'
                      }),
                      // What a plugin has set here, readable while the panel
                      // is closed.
                      ...(hasPluginComponent('DeploymentSchedulingSummary')
                        ? {
                            extra: (
                              <PluginExtraFields name="DeploymentSchedulingSummary" />
                            )
                          }
                        : {}),
                      forceRender: true,
                      children: (
                        <>
                          <PluginExtraFields
                            name="DeploymentSchedulingSection"
                            context={{ action, realAction }}
                          />
                          <PluginExtraFields
                            name="DeploymentScheduleType"
                            fallback={<ScheduleTypeForm></ScheduleTypeForm>}
                          />
                          {!hasReplicaSection && (
                            <ScheduledScalingForm></ScheduledScalingForm>
                          )}
                        </>
                      )
                    }
                  ]),
              {
                key: TABKeysMap.ADVANCED,
                label: intl.formatMessage({
                  id: 'models.form.tabs.advanced'
                }),
                forceRender: true,
                children: (
                  <AdvanceConfig
                    pdActive={pdEffects.enabled}
                    getEnvValueFromEvent={
                      formKey === DeployFormKeyMap.CATALOG
                        ? recordCatalogEnvEdit
                        : undefined
                    }
                  />
                )
              }
            ]}
          ></CollapsePanel>
        </Form>
      </ScrollSpyTabs>
    </FormContext.Provider>
  );
});

export default DataForm;
