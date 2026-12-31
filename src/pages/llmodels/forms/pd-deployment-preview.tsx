import {
  effectiveSchedulerValidation,
  schedulerValidationAtom
} from '@/atoms/system';
import {
  backendDisplayName,
  mindieMotorBackend
} from '@/pages/backends/config/backend-kind';
import { LabelInfo, Select as SealSelect } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex, Form, Modal, Switch, Typography } from 'antd';
import { createStyles } from 'antd-style';
import { useAtomValue, useStore } from 'jotai';
import {
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type Ref
} from 'react';
import {
  queryPDRecipes,
  resolvePDDeployment,
  type PDDeploymentDraft,
  type PDDeploymentResolution,
  type PDResolvedPlan
} from '../apis/pd-deployments';
import type {
  EvaluationSeverity,
  PDEvaluationState
} from '../components/deployment/evaluation-panel';
import { RoleLabelMap, RoleOrder, RoleValueMap } from '../config';
import type {
  DisaggregationSpec,
  PDPlanCommit,
  PDTopology,
  RoleFormItem
} from '../config/types';
import { hasIncompleteCustomRuntime } from '../utils/model-evaluation';
import { routerMatchesRecipe } from '../utils/pd-membership';
import {
  formatPDFeatureLabel,
  getPDFeatureMessageKey,
  getPDResolutionReasons
} from '../utils/pd-resolution-reason';
import {
  commitFromPDPreview,
  pdDraftFingerprint,
  pdPreviewTokenExpired,
  requiresPDBinding
} from '../utils/pd-write-intent';
import PDPreviewResult, {
  formatPDReasonSetting,
  formatPDResolutionReason,
  getPDPreviewSeverity,
  groupReasons,
  isInlinePDAdvisory,
  isLowNoisePDMetadata
} from './pd-preview-result';
import { rolesForTopology, syncConductorRole } from './roles/transform';
import { normalizeVolumeMountsForPayload } from './volume-mounts-utils';

interface PreviewOutcome {
  resolution?: PDDeploymentResolution;
  unavailable?: boolean;
  openedProposal?: boolean;
}

const kvEvents = 'kv_event_routing';
const hybridFallback = 'hybrid_fallback';
const previewDelay = 250;

export const hasHybridFallbackReadinessConflict = (
  intent?: DisaggregationSpec | null
) => intent?.readiness === 'all' && !!intent.features?.includes(hybridFallback);

const useStyles = createStyles(({ css }) => ({
  choices: css`
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
    gap: var(--ant-margin-sm);
    > * {
      min-width: 0;
    }
    .ant-select {
      width: 100%;
    }
  `,
  feature: css`
    border: 1px solid var(--ant-color-border);
    border-radius: var(--ant-border-radius-lg, 8px);
    padding: 12px 16px;
    min-height: 54px;
    > .label-text {
      min-width: 0;
      white-space: normal;
      overflow-wrap: anywhere;
    }
  `,
  hint: css`
    font-size: var(--ant-font-size-sm);
  `
}));

function hasPreviewInputs({ deployment }: PDDeploymentDraft) {
  const source = {
    huggingface: deployment.huggingface_repo_id,
    model_scope: deployment.model_scope_model_id,
    local_path: deployment.local_path
  };
  return !!(
    deployment.name?.trim() &&
    deployment.disaggregation?.mode &&
    deployment.cluster_id &&
    deployment.source &&
    source[deployment.source as keyof typeof source]?.trim() &&
    !hasIncompleteCustomRuntime(deployment)
  );
}

const normalizeText = (value: unknown) =>
  typeof value === 'string' ? value.trim() || null : null;

const normalizeStringList = (value: unknown): string[] =>
  Array.isArray(value)
    ? value
        .map((item) => (item == null ? '' : String(item).trim()))
        .filter(Boolean)
    : [];

const normalizeRecord = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).filter(
      ([key, entry]) =>
        key.trim() !== '' &&
        entry !== undefined &&
        entry !== null &&
        entry !== ''
    )
  );
};

const normalizeKVCache = (value: unknown) => {
  if (!value || typeof value !== 'object') return null;
  const cache = value as Record<string, any>;
  if (!cache.enabled) return null;
  return {
    enabled: true,
    mode: cache.mode || 'local',
    cache_service_id: cache.cache_service_id ?? null,
    chunk_size: cache.chunk_size ?? null,
    ram_ratio: cache.ram_ratio ?? null,
    ram_size: cache.ram_size ?? null
  };
};

const normalizeGPUSelector = (value: unknown) => {
  if (!value || typeof value !== 'object') return null;
  const selector = value as Record<string, any>;
  const gpuIds = Array.isArray(selector.gpu_ids)
    ? selector.gpu_ids
        .map((item: unknown) =>
          Array.isArray(item) ? item[1] : typeof item === 'string' ? item : null
        )
        .filter((id: unknown): id is string => Boolean(id))
    : [];
  const gpusPerReplica = selector.gpus_per_replica ?? null;
  const labelSelector = normalizeRecord(selector.label_selector);
  const hasLabels = Object.keys(labelSelector).length > 0;
  if (!gpuIds.length && !hasLabels) return null;
  return {
    gpu_ids: gpuIds,
    gpus_per_replica: gpusPerReplica,
    ...(hasLabels ? { label_selector: labelSelector } : {})
  };
};

const normalizeGPUTypeSelector = (value: unknown) => {
  if (!value || typeof value !== 'object') return null;
  const selector = value as Record<string, any>;
  if (!selector.type) return null;
  return {
    type: selector.type,
    accelerator_sliced_memory_percentage:
      Number(selector.accelerator_sliced_memory_percentage) || 0,
    accelerator_sliced_cores_percentage:
      Number(selector.accelerator_sliced_cores_percentage) || 0,
    accelerator_partitioned_profile:
      selector.accelerator_partitioned_profile || null
  };
};

const normalizeSuppressions = (value: unknown) => {
  if (!value || typeof value !== 'object') return null;
  const suppressions = value as Record<string, any>;
  const backendParameters = [
    ...new Set(normalizeStringList(suppressions.backend_parameters))
  ].sort();
  const env = [...new Set(normalizeStringList(suppressions.env))].sort();
  if (!backendParameters.length && !env.length) return null;
  return {
    backend_parameters: backendParameters,
    env
  };
};

const normalizeDisaggregation = (value: unknown) => {
  if (!value || typeof value !== 'object') return null;
  const disaggregation = value as Record<string, any>;
  return {
    mode: normalizeText(disaggregation.mode),
    topology: disaggregation.topology || 'pd',
    vendor: normalizeText(disaggregation.vendor),
    readiness: disaggregation.readiness || 'any_per_role',
    features: [...new Set(normalizeStringList(disaggregation.features))].sort()
  };
};

const recipeFeatureSets = (
  recipe: Awaited<ReturnType<typeof queryPDRecipes>>['items'][number]
): (Record<string, unknown> | undefined)[] =>
  recipe.revisions?.length
    ? recipe.revisions
        .filter(
          ({ status, auto_select }) =>
            status === 'active' && auto_select !== false
        )
        .map(({ features }) => features)
    : recipe.features !== undefined
      ? [recipe.features]
      : [];

function pdRecipeEvaluationKey({ deployment, model_id }: PDDeploymentDraft) {
  const {
    cluster_id,
    scheduler_validation,
    source,
    huggingface_repo_id,
    model_scope_model_id,
    local_path,
    disaggregation,
    backend,
    backend_version,
    image_name,
    run_command,
    backend_parameters,
    env,
    volume_mounts,
    extended_kv_cache,
    speculative_config,
    roles
  } = deployment as Record<string, any>;
  const normalizedRoles = Array.isArray(roles)
    ? [...roles]
        .sort((left: Record<string, any>, right: Record<string, any>) => {
          const leftOrder = RoleOrder.indexOf(
            left?.name === 'kv_conductor' ? 'kv-conductor' : left?.name
          );
          const rightOrder = RoleOrder.indexOf(
            right?.name === 'kv_conductor' ? 'kv-conductor' : right?.name
          );
          return (
            (leftOrder < 0 ? RoleOrder.length : leftOrder) -
            (rightOrder < 0 ? RoleOrder.length : rightOrder)
          );
        })
        .map((role: Record<string, any>) => ({
          name: role.name === 'kv_conductor' ? 'kv-conductor' : role.name,
          scheduler_validation: role.scheduler_validation ?? null,
          backend: normalizeText(role.backend),
          backend_version: normalizeText(role.backend_version),
          image_name: normalizeText(role.image_name),
          run_command: normalizeText(role.run_command),
          backend_parameters: normalizeStringList(role.backend_parameters),
          env: normalizeRecord(role.env),
          volume_mounts: role.volume_mounts ?? null,
          env_mode: role.env_mode || (role.env == null ? 'merge' : 'replace'),
          extended_kv_cache: normalizeKVCache(role.extended_kv_cache),
          speculative_config:
            role.name === RoleValueMap.Prefill ||
            role.name === RoleValueMap.Decode
              ? normalizeRecord(role.speculative_config)
              : undefined,
          default_suppressions: normalizeSuppressions(
            role.default_suppressions
          ),
          worker_selector: normalizeRecord(role.worker_selector),
          gpu_selector: normalizeGPUSelector(role.gpu_selector),
          gpu_type_selector: normalizeGPUTypeSelector(role.gpu_type_selector)
        }))
    : [];
  return pdDraftFingerprint({
    model_id,
    deployment: {
      cluster_id: cluster_id ?? null,
      scheduler_validation: scheduler_validation ?? null,
      source: normalizeText(source),
      huggingface_repo_id: normalizeText(huggingface_repo_id),
      model_scope_model_id: normalizeText(model_scope_model_id),
      local_path: normalizeText(local_path),
      disaggregation: normalizeDisaggregation(disaggregation),
      backend: normalizeText(backend),
      backend_version: normalizeText(backend_version),
      image_name: normalizeText(image_name),
      run_command: normalizeText(run_command),
      backend_parameters: normalizeStringList(backend_parameters),
      env: normalizeRecord(env),
      volume_mounts: normalizeVolumeMountsForPayload(volume_mounts),
      extended_kv_cache: normalizeKVCache(extended_kv_cache),
      speculative_config: speculative_config?.enabled
        ? normalizeRecord(speculative_config)
        : null,
      roles: normalizedRoles
    } as PDDeploymentDraft['deployment']
  });
}

function roleSelection({ deployment, model_id }: PDDeploymentDraft) {
  const {
    roles,
    backend,
    backend_version,
    image_name,
    run_command,
    cluster_id,
    disaggregation
  } = deployment;
  return JSON.stringify({
    model_id,
    cluster_id,
    disaggregation,
    backend,
    backend_version,
    image_name,
    run_command,
    roles: roles
      ?.filter(
        (role) =>
          (role.name !== 'kv-conductor' && role.name !== 'kv_conductor') ||
          Boolean(role.image_name?.trim() || role.run_command?.trim())
      )
      .map((role) => [
        role.name,
        role.backend,
        role.backend_version,
        role.image_name,
        role.run_command
      ])
  });
}

function routerVersion(
  plan: PDResolvedPlan | null | undefined,
  bundledLabel: string,
  standaloneLabel: string
) {
  const router = plan?.roles?.router;
  const backend = router?.backend
    ? backendDisplayName(router.backend, 'router')
    : undefined;
  const source =
    router?.image_source === 'engine' || router?.image_source === 'runner'
      ? bundledLabel
      : router?.image_name
        ? standaloneLabel
        : undefined;
  return (
    [backend, router?.backend_version, source].filter(Boolean).join(' · ') ||
    '—'
  );
}

export interface PDPlanReview {
  attempted: boolean;
  reviewForSave: () => Promise<{
    handled: boolean;
    commit?: PDPlanCommit;
    legacyAllowed?: boolean;
    warning?: string;
  }>;
}

interface Props {
  open?: boolean;
  buildDraft: () => PDDeploymentDraft;
  initialDraft?: PDDeploymentDraft;
  deferInitialPreview?: boolean;
  onEvaluationChange?: (state: PDEvaluationState | null) => void;
  expectedSavedRevision?: number;
  onPlanChange: (plan?: PDResolvedPlan) => void;
  onMembershipUpdateChange?: (
    policy?: 'dynamic' | 'restart' | 'manual' | null
  ) => void;
  onRecipesChange?: (
    recipes?: Awaited<ReturnType<typeof queryPDRecipes>>['items']
  ) => void;
  onRouterFamiliesChange: (families?: string[]) => void;
  onTopologyChange?: (topology: PDTopology) => void;
  saveReviewRef?: Ref<PDPlanReview>;
}

export default function PDDeploymentPreview({
  open = true,
  buildDraft,
  initialDraft,
  deferInitialPreview = false,
  onEvaluationChange,
  expectedSavedRevision,
  onPlanChange,
  onMembershipUpdateChange,
  onRecipesChange,
  onRouterFamiliesChange,
  onTopologyChange,
  saveReviewRef
}: Props) {
  const intl = useIntl();
  const { styles } = useStyles();
  const label = (key: string) =>
    intl.formatMessage({ id: `models.form.pd.preview.${key}` });
  const form = Form.useFormInstance();
  Form.useWatch([], { form, preserve: true });
  const reviewAnchor = useRef<HTMLDivElement>(null);
  const topologyHintId = useId();
  const readinessHintId = useId();
  const policy = useAtomValue(schedulerValidationAtom);
  const policyStore = useStore();
  const effectivePolicy = effectiveSchedulerValidation(policy);
  const initialPolicy = useRef(effectivePolicy);
  const getRecipeKey = (draft: PDDeploymentDraft, mode = effectivePolicy) =>
    JSON.stringify([mode, pdRecipeEvaluationKey(draft)]);
  const draft = buildDraft();
  const intent = draft.deployment.disaggregation;
  const canPreview =
    open &&
    hasPreviewInputs(draft) &&
    !hasHybridFallbackReadinessConflict(intent);
  const recipeKey = getRecipeKey(draft);
  const selection = roleSelection(draft);
  const unavailableRef = useRef(false);
  const requestRef = useRef<{
    fingerprint: string;
    recipeKey: string;
    controller: AbortController;
    pending?: Promise<PreviewOutcome>;
    proposalPending?: Promise<PreviewOutcome>;
  }>();
  const [available, setAvailable] = useState<boolean>();
  const [recipes, setRecipes] =
    useState<Awaited<ReturnType<typeof queryPDRecipes>>>();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{
    fingerprint: string;
    recipeKey: string;
    selection: string;
    resolution: PDDeploymentResolution;
  }>();
  const [failure, setFailure] = useState<string>();
  const [detailsPreview, setDetailsPreview] =
    useState<PDDeploymentResolution>();
  const [dismissedPreview, setDismissedPreview] =
    useState<PDDeploymentResolution>();
  const [dismissedRecipeKey, setDismissedRecipeKey] = useState<string>();
  const onEvaluationChangeRef = useRef(onEvaluationChange);
  useEffect(() => {
    onEvaluationChangeRef.current = onEvaluationChange;
  }, [onEvaluationChange]);
  const [proposal, setProposal] = useState<{
    fingerprint: string;
    recipeKey: string;
    feature: string;
    intent: DisaggregationSpec;
    before?: PDResolvedPlan | null;
    resolution: PDDeploymentResolution;
  }>();
  const [policyChangedSinceOpen, setPolicyChangedSinceOpen] = useState(false);

  useLayoutEffect(() => {
    if (!open) return;
    if (effectivePolicy !== initialPolicy.current)
      setPolicyChangedSinceOpen(true);
    setResult(undefined);
    setFailure(undefined);
    setProposal(undefined);
    setDetailsPreview(undefined);
    setDismissedPreview(undefined);
    setDismissedRecipeKey(undefined);
  }, [effectivePolicy, open]);

  useEffect(() => {
    if (!open) {
      setBusy(false);
      return;
    }
    const controller = new AbortController();
    const loadCatalog = async () => {
      try {
        const catalog = await queryPDRecipes(undefined, controller.signal);
        if (!controller.signal.aborted) {
          if (Array.isArray(catalog?.items)) {
            setRecipes(catalog);
            onRecipesChange?.(catalog.items);
            unavailableRef.current = false;
            setAvailable(true);
          } else {
            unavailableRef.current = true;
            setAvailable(false);
          }
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          const isUnavailable = endpointUnavailable(error);
          unavailableRef.current = isUnavailable;
          setAvailable(!isUnavailable);
        }
      }
    };
    void loadCatalog();
    return () => {
      controller.abort();
      requestRef.current?.controller.abort();
      requestRef.current = undefined;
    };
  }, [open, onRecipesChange]);

  useEffect(() => {
    return () => {
      onEvaluationChangeRef.current?.(null);
      onPlanChange(undefined);
      onMembershipUpdateChange?.(undefined);
      onRecipesChange?.(undefined);
      onRouterFamiliesChange(undefined);
    };
  }, [
    onPlanChange,
    onMembershipUpdateChange,
    onRecipesChange,
    onRouterFamiliesChange
  ]);

  useEffect(() => {
    onRouterFamiliesChange(
      recipes && [
        ...new Set(
          recipes.items
            .filter(
              (recipe) =>
                recipe.mode === intent?.mode &&
                recipe.topology === (intent?.topology ?? 'pd')
            )
            .map((recipe) => recipe.router)
        )
      ]
    );
  }, [intent?.mode, intent?.topology, onRouterFamiliesChange, recipes]);

  const currentPreview =
    canPreview && result?.recipeKey === recipeKey
      ? result.resolution
      : undefined;
  const conflictsWithOpenedRevision = (resolution?: PDDeploymentResolution) =>
    expectedSavedRevision !== undefined &&
    !!resolution?.commit_context &&
    resolution.commit_context.expected_saved_revision !== expectedSavedRevision;
  const savedRevisionConflict = conflictsWithOpenedRevision(currentPreview);
  const currentProposal =
    proposal?.recipeKey === recipeKey ? proposal : undefined;
  const rolePlan =
    result?.selection === selection ? result.resolution.plan : undefined;
  const roleMembershipUpdate =
    result?.selection === selection
      ? result?.resolution?.membership_update
      : undefined;
  useEffect(
    () => onPlanChange(rolePlan ?? undefined),
    [rolePlan, onPlanChange]
  );
  useEffect(
    () => onMembershipUpdateChange?.(roleMembershipUpdate ?? undefined),
    [roleMembershipUpdate, onMembershipUpdateChange]
  );

  const preview = (
    next?: { feature: string; intent: DisaggregationSpec },
    fresh = false
  ): Promise<PreviewOutcome> => {
    const selected = buildDraft();
    const requested = pdDraftFingerprint(selected);
    if (
      !open ||
      !hasPreviewInputs(selected) ||
      hasHybridFallbackReadinessConflict(selected.deployment.disaggregation)
    ) {
      return Promise.resolve({});
    }
    const requestedRecipeKey = getRecipeKey(selected);
    const active = requestRef.current;
    if (
      !next &&
      !fresh &&
      active?.fingerprint === requested &&
      active.recipeKey === requestedRecipeKey &&
      active.pending
    ) {
      return active.pending;
    }
    active?.controller.abort();
    const request = new AbortController();
    setBusy(!!next);
    setFailure(undefined);
    setProposal(undefined);

    const run = async (): Promise<PreviewOutcome> => {
      try {
        if (request.signal.aborted) return {};
        const nextDraft = next
          ? {
              ...selected,
              deployment: {
                ...selected.deployment,
                disaggregation: next.intent
              }
            }
          : undefined;
        const [before, after] = await Promise.all([
          next && result?.recipeKey === requestedRecipeKey
            ? result.resolution
            : resolvePDDeployment(selected, request.signal),
          nextDraft ? resolvePDDeployment(nextDraft, request.signal) : undefined
        ]);
        if (
          request.signal.aborted ||
          effectiveSchedulerValidation(
            policyStore.get(schedulerValidationAtom)
          ) !== effectivePolicy ||
          getRecipeKey(buildDraft()) !== requestedRecipeKey
        )
          return {};
        unavailableRef.current = false;
        setAvailable(true);
        if (next && nextDraft && after) {
          const beforePlan = before.plan;
          const afterPlan = after.plan;
          const afterCommittable = Boolean(
            afterPlan &&
            (after.can_commit === true ||
              (after.status === 'satisfied' && after.can_commit !== false) ||
              commitFromPDPreview(after))
          );
          const beforeConductor = Boolean(
            beforePlan?.roles['kv-conductor'] || beforePlan?.roles.kv_conductor
          );
          const afterConductor = Boolean(
            afterPlan?.roles['kv-conductor'] || afterPlan?.roles.kv_conductor
          );
          const hasComponentChange = Boolean(
            afterPlan &&
            (beforePlan?.router !== afterPlan.router ||
              describeRouter(beforePlan) !== describeRouter(afterPlan) ||
              beforeConductor !== afterConductor)
          );
          const nextFingerprint = pdDraftFingerprint(nextDraft);
          if (afterCommittable && !hasComponentChange) {
            setIntent(next.intent);
            setResult({
              fingerprint: nextFingerprint,
              recipeKey: getRecipeKey(nextDraft),
              selection: roleSelection(nextDraft),
              resolution: after
            });
            return { resolution: after };
          }
          setResult({
            fingerprint: requested,
            recipeKey: requestedRecipeKey,
            selection: roleSelection(selected),
            resolution: before
          });
          setProposal({
            ...next,
            fingerprint: nextFingerprint,
            recipeKey: requestedRecipeKey,
            before: beforePlan,
            resolution: after
          });
          return { resolution: before, openedProposal: true };
        }
        setResult({
          fingerprint: requested,
          recipeKey: requestedRecipeKey,
          selection: roleSelection(selected),
          resolution: before
        });
        return { resolution: before };
      } catch (error) {
        if (request.signal.aborted) return {};
        if (endpointUnavailable(error)) {
          unavailableRef.current = true;
          setAvailable(false);
          return { unavailable: true };
        }
        setFailure(requestedRecipeKey);
        return {};
      } finally {
        if (requestRef.current?.controller === request) {
          requestRef.current = undefined;
          setBusy(false);
        }
      }
    };
    const pending = Promise.resolve().then(run);
    requestRef.current = {
      fingerprint: requested,
      recipeKey: requestedRecipeKey,
      controller: request,
      pending: next ? undefined : pending,
      proposalPending: next ? pending : undefined
    };
    return pending;
  };
  const previewRef = useRef(preview);
  useEffect(() => {
    previewRef.current = preview;
  });

  const [capturedInitialRecipeKey, setCapturedInitialRecipeKey] = useState<
    string | undefined
  >(() =>
    !initialDraft && deferInitialPreview && canPreview ? recipeKey : undefined
  );
  useEffect(() => {
    if (
      !initialDraft &&
      deferInitialPreview &&
      effectivePolicy === initialPolicy.current &&
      canPreview &&
      capturedInitialRecipeKey === undefined
    ) {
      setCapturedInitialRecipeKey(recipeKey);
    }
  }, [
    initialDraft,
    deferInitialPreview,
    effectivePolicy,
    canPreview,
    capturedInitialRecipeKey,
    recipeKey
  ]);
  const baselineRecipeKey = initialDraft
    ? JSON.stringify([
        initialPolicy.current,
        pdRecipeEvaluationKey(initialDraft)
      ])
    : capturedInitialRecipeKey;
  const deferredUntilRecipeChange =
    deferInitialPreview &&
    !policyChangedSinceOpen &&
    effectivePolicy === initialPolicy.current &&
    result === undefined &&
    (baselineRecipeKey === undefined || recipeKey === baselineRecipeKey);
  const currentFailure = failure === recipeKey;
  const resolvedRecipeKey = result?.recipeKey;
  useEffect(() => {
    const active = requestRef.current;
    if (active && (!canPreview || active.recipeKey !== recipeKey)) {
      active.controller.abort();
      requestRef.current = undefined;
      setBusy(false);
    }
    if (
      !canPreview ||
      available !== true ||
      deferredUntilRecipeChange ||
      resolvedRecipeKey === recipeKey
    ) {
      return;
    }
    // The normalized draft changes for both typed inputs and programmatic
    // updates such as switching cluster, transport or role definitions.
    const timer = setTimeout(() => {
      if (!requestRef.current) void previewRef.current();
    }, previewDelay);
    return () => clearTimeout(timer);
  }, [
    available,
    canPreview,
    deferredUntilRecipeChange,
    recipeKey,
    resolvedRecipeKey
  ]);

  useImperativeHandle(saveReviewRef, () => ({
    attempted: available === true && canPreview,
    reviewForSave: async () => {
      if (!open) return { handled: true };
      const focusReview = () => {
        setDismissedPreview(undefined);
        setDismissedRecipeKey(undefined);
        reviewAnchor.current?.scrollIntoView?.({ block: 'start' });
        reviewAnchor.current?.focus({ preventScroll: true });
      };
      if (
        hasHybridFallbackReadinessConflict(
          buildDraft().deployment.disaggregation
        )
      ) {
        focusReview();
        return { handled: true };
      }
      if (
        !reviewAnchor.current ||
        available === false ||
        unavailableRef.current
      )
        return { handled: false };
      if (currentProposal) {
        focusReview();
        return { handled: true };
      }

      const requested = pdDraftFingerprint(buildDraft());
      const active = requestRef.current;
      if (active?.proposalPending) {
        const proposalOutcome = await active.proposalPending;
        if (active.controller.signal.aborted) return { handled: true };
        if (proposalOutcome.unavailable || unavailableRef.current) {
          return { handled: false };
        }
        if (
          proposalOutcome.openedProposal ||
          pdDraftFingerprint(buildDraft()) !== requested
        ) {
          focusReview();
          return { handled: true };
        }
      } else if (busy) {
        focusReview();
        return { handled: true };
      }

      const cached =
        result?.fingerprint === requested && result.recipeKey === recipeKey
          ? result.resolution
          : undefined;
      const cachedCommit = commitFromPDPreview(cached);
      const canReuse =
        expectedSavedRevision === undefined &&
        Boolean(cachedCommit) &&
        !pdPreviewTokenExpired(cachedCommit);
      const outcome: PreviewOutcome = canReuse
        ? { resolution: cached }
        : await preview(
            undefined,
            expectedSavedRevision !== undefined || Boolean(cached)
          );
      if (outcome.unavailable || unavailableRef.current) {
        return { handled: false };
      }
      const resolution = outcome.resolution;
      if (pdDraftFingerprint(buildDraft()) !== requested) {
        return { handled: true };
      }
      const commit = commitFromPDPreview(resolution);
      if (conflictsWithOpenedRevision(resolution)) {
        focusReview();
        return { handled: true };
      }
      if (commit) {
        const newAdvisory = getPDResolutionReasons(resolution).find(
          (reason) =>
            ((resolution?.status === 'mismatch' &&
              !isLowNoisePDMetadata(reason)) ||
              isInlinePDAdvisory(reason)) &&
            !getPDResolutionReasons(cached).some(
              ({ code, message, role }) =>
                code === reason.code &&
                message === reason.message &&
                role === reason.role
            )
        );
        const warning = newAdvisory
          ? formatPDResolutionReason(newAdvisory, intl.formatMessage).message
          : undefined;
        return { handled: true, commit, ...(warning ? { warning } : {}) };
      }
      focusReview();
      if (resolution?.status === 'needs_confirmation') {
        setDetailsPreview(resolution);
      }
      return {
        handled: true,
        legacyAllowed: !!resolution && resolution.can_commit !== false
      };
    }
  }));

  const setIntent = (next: DisaggregationSpec) =>
    form.setFieldValue('disaggregation', next);
  const setTopology = (topology: PDTopology) => {
    if (!intent || topology === (intent.topology ?? 'pd')) return;
    const roles: RoleFormItem[] = form.getFieldValue('roles') || [];
    const nextRoles = rolesForTopology(roles, topology);
    const targetFeatures =
      recipes?.items
        .filter(
          (recipe) =>
            recipe.mode === intent.mode && recipe.topology === topology
        )
        .flatMap(recipeFeatureSets) ?? [];
    const nextFeatures = (intent.features || []).filter((feature) => {
      if (
        topology === 'epd' &&
        (feature === kvEvents || feature === hybridFallback)
      ) {
        return targetFeatures.some(
          (supported) => supported != null && feature in supported
        );
      }
      if (!targetFeatures.length) return true;
      return targetFeatures.some(
        (supported) => supported == null || feature in supported
      );
    });
    const nextIntent: DisaggregationSpec = {
      ...intent,
      topology,
      ...(intent.features?.length ? { features: nextFeatures } : {})
    };
    form.setFieldValue('roles', nextRoles);
    setIntent(nextIntent);
    onTopologyChange?.(topology);
  };
  const features = intent?.features || [];
  const toggleFeature = (feature: string, enabled: boolean) => {
    if (!intent) return;
    const next: DisaggregationSpec = {
      ...intent,
      features: enabled
        ? [...new Set([...features, feature])]
        : features.filter((selected) => selected !== feature)
    };
    if (!enabled) setIntent(next);
    else if (!hasHybridFallbackReadinessConflict(next)) {
      void preview({ feature, intent: next });
    }
  };

  const normalizedRole = (name: string) =>
    name === 'kv_conductor' ? 'kv-conductor' : name;
  const roleOrder = (name: string) => {
    const index = RoleOrder.indexOf(normalizedRole(name));
    return index < 0 ? RoleOrder.length : index;
  };
  const roleLabel = (name: string) => {
    const id = RoleLabelMap[normalizedRole(name) as keyof typeof RoleLabelMap];
    return id ? intl.formatMessage({ id }) : name;
  };
  const describeRouter = (plan?: PDResolvedPlan | null) =>
    routerVersion(
      plan,
      intl.formatMessage({ id: 'models.form.pd.runnerImage' }),
      label('standaloneImage')
    );
  const describeConductor = (plan?: PDResolvedPlan | null) =>
    plan
      ? label(
          plan.roles['kv-conductor'] || plan.roles.kv_conductor
            ? 'conductorIncluded'
            : 'conductorAbsent'
        )
      : intl.formatMessage({ id: 'common.action.none' });
  const proposalResolution = currentProposal?.resolution;
  const proposalPlan =
    proposalResolution?.can_commit === true ||
    (proposalResolution?.status === 'satisfied' &&
      proposalResolution.can_commit !== false) ||
    commitFromPDPreview(proposalResolution)
      ? proposalResolution?.plan
      : undefined;
  const proposalChanges = proposalResolution?.plan
    ? [
        {
          role: 'router',
          before: describeRouter(currentProposal?.before),
          after: describeRouter(proposalResolution.plan)
        },
        {
          role: 'kv-conductor',
          before: describeConductor(currentProposal?.before),
          after: describeConductor(proposalResolution.plan)
        }
      ].filter(({ before, after }) => before !== after)
    : [];
  const proposalExplanation = (() => {
    const targetPlan = currentProposal?.resolution.plan;
    if (!targetPlan || !proposalPlan) return undefined;
    const beforePlan = currentProposal.before;
    const feature = getPDFeatureMessageKey(currentProposal.feature);
    if (!feature) return undefined;
    const beforeRouterName =
      beforePlan?.router || beforePlan?.roles?.router?.backend;
    const afterRouterName =
      targetPlan.router || targetPlan.roles?.router?.backend;
    const routerChanged = Boolean(
      beforeRouterName &&
      afterRouterName &&
      beforeRouterName !== afterRouterName
    );
    const routerVersionChanged =
      !routerChanged &&
      describeRouter(beforePlan) !== describeRouter(targetPlan);
    const conductorAdded =
      !(
        beforePlan?.roles?.['kv-conductor'] || beforePlan?.roles?.kv_conductor
      ) &&
      Boolean(
        targetPlan.roles?.['kv-conductor'] || targetPlan.roles?.kv_conductor
      );
    if (routerChanged && beforeRouterName && afterRouterName) {
      return intl.formatMessage(
        {
          id: conductorAdded
            ? `models.form.pd.preview.${feature}ProposalRouterAndConductor`
            : `models.form.pd.preview.${feature}ProposalRouterSwitch`
        },
        {
          fromRouter: backendDisplayName(beforeRouterName, 'router'),
          toRouter: backendDisplayName(afterRouterName, 'router')
        }
      );
    }
    if (conductorAdded && feature === 'kvEvents') {
      return label('kvEventsProposalConductorOnly');
    }
    if (routerVersionChanged) {
      return label(`${feature}ProposalRouterVersion`);
    }
    return undefined;
  })();
  const rawProposalReasons =
    proposalResolution?.status === 'satisfied'
      ? (proposalResolution.reasons ?? [])
      : getPDResolutionReasons(proposalResolution);
  const proposalChecks = groupReasons(
    rawProposalReasons
      .filter(
        (reason) => !isLowNoisePDMetadata(reason) && Boolean(reason.message)
      )
      .map((reason) => {
        const formatted = formatPDResolutionReason(reason, intl.formatMessage);
        if (
          reason.code === 'feature_capability_unavailable' &&
          reason.role === 'prefill' &&
          reason.setting === kvEvents
        ) {
          return {
            ...formatted,
            role: null,
            setting: ''
          };
        }
        return formatted;
      })
  );

  const noEPDRecipe =
    recipes &&
    !recipes.items.some(
      (recipe) => recipe.mode === intent?.mode && recipe.topology === 'epd'
    );
  const modeTopologyRecipes =
    recipes?.items.filter(
      (recipe) =>
        recipe.mode === intent?.mode &&
        recipe.topology === (intent?.topology ?? 'pd')
    ) ?? [];
  const routerBackend = draft.deployment.roles?.find(
    (role) => role.name === 'router'
  )?.backend;
  const routerMatchedRecipes =
    routerBackend && routerBackend !== 'Custom'
      ? modeTopologyRecipes.filter((recipe) =>
          routerMatchesRecipe(routerBackend, recipe.router)
        )
      : [];
  const scopedRecipes =
    routerMatchedRecipes.length > 0
      ? routerMatchedRecipes
      : modeTopologyRecipes;
  const eligibleFeatures = scopedRecipes.flatMap(recipeFeatureSets);
  const kvEventsUnavailable =
    intent?.mode === 'custom' ||
    (eligibleFeatures.length > 0 &&
      eligibleFeatures.every(
        (supported) => supported != null && !(kvEvents in supported)
      ));
  const hybridFallbackUnavailable =
    eligibleFeatures.length > 0 &&
    eligibleFeatures.every(
      (supported) => supported != null && !(hybridFallback in supported)
    );
  const hybridFallbackDeclared = eligibleFeatures.some(
    (supported) => supported != null && hybridFallback in supported
  );
  const featureSource =
    currentPreview ??
    (result?.selection === selection ? result.resolution : undefined);

  const advancedIntent = requiresPDBinding(draft.deployment);
  const hiddenByIntent =
    !intent?.mode || (available === false && !advancedIntent);
  const topologyHint =
    intent?.topology === 'epd'
      ? 'epdRequirements'
      : noEPDRecipe
        ? 'epdUnavailable'
        : undefined;
  const dismissedForCurrent = dismissedRecipeKey === recipeKey;
  const showChecking =
    !hiddenByIntent &&
    !dismissedForCurrent &&
    available === true &&
    canPreview &&
    !deferredUntilRecipeChange &&
    !currentPreview &&
    !currentFailure;
  const showLegacy =
    !hiddenByIntent && !dismissedForCurrent && available === false;
  const showFailure = !hiddenByIntent && !dismissedForCurrent && currentFailure;
  const showConflict =
    !hiddenByIntent && !dismissedForCurrent && savedRevisionConflict;
  const showPreviewCard =
    !hiddenByIntent &&
    Boolean(currentPreview) &&
    dismissedPreview !== currentPreview;
  const hasEvaluation = Boolean(
    showConflict || showChecking || showLegacy || showFailure || showPreviewCard
  );
  const pdSeverity: EvaluationSeverity =
    showPreviewCard && currentPreview
      ? getPDPreviewSeverity(currentPreview)
      : showConflict || showFailure
        ? 'warning'
        : showChecking
          ? 'loading'
          : 'info';

  useEffect(() => {
    if (!onEvaluationChangeRef.current) return;
    if (!open || !hasEvaluation) {
      onEvaluationChangeRef.current(null);
      return;
    }
    onEvaluationChangeRef.current({
      visible: true,
      severity: pdSeverity,
      savedRevisionConflict: showConflict,
      checking: showChecking,
      legacy: showLegacy,
      failed: showFailure,
      resolution: showPreviewCard ? currentPreview : undefined,
      fingerprint: recipeKey,
      onRetry: () => {
        setDismissedRecipeKey(undefined);
        void previewRef.current();
      },
      onDismiss: () => {
        setDetailsPreview(undefined);
        if (currentPreview) setDismissedPreview(currentPreview);
        setDismissedRecipeKey(recipeKey);
      },
      onOpenDetails: () => {
        if (currentPreview) setDetailsPreview(currentPreview);
      }
    });
  }, [
    open,
    hasEvaluation,
    pdSeverity,
    showConflict,
    showChecking,
    showLegacy,
    showFailure,
    showPreviewCard,
    currentPreview,
    recipeKey
  ]);

  if (!intent?.mode || (available === false && !advancedIntent)) return null;

  const detailsModalOnly = currentPreview ? (
    <PDPreviewResult
      key={recipeKey}
      resolution={currentPreview}
      modalOnly
      detailsOpen={detailsPreview === currentPreview}
      onDetailsOpenChange={(open) =>
        setDetailsPreview(open ? currentPreview : undefined)
      }
    />
  ) : null;

  const showKvEvents =
    features.includes(kvEvents) ||
    (intent?.mode !== 'custom' &&
      (featureSource?.available_features != null
        ? featureSource.available_features.includes(kvEvents)
        : !kvEventsUnavailable));
  const hybridFallbackEnabled = features.includes(hybridFallback);
  const requiresAllReady = intent.readiness === 'all';
  // The resolver omits options blocked by readiness. A catalog match keeps
  // the disabled switch and its explanation visible.
  const showHybridFallback =
    hybridFallbackEnabled ||
    (intent.mode === 'vllm-ascend-mooncake' &&
      intent.topology !== 'epd' &&
      ((requiresAllReady && hybridFallbackDeclared) ||
        (featureSource?.available_features != null
          ? featureSource.available_features.includes(hybridFallback)
          : !hybridFallbackUnavailable)));
  const featureControls = [
    {
      feature: kvEvents,
      show: showKvEvents,
      help: label('kvEventsHelp'),
      disabled: busy || !canPreview
    },
    {
      feature: hybridFallback,
      show: showHybridFallback,
      help: label('hybridFallbackHelp'),
      disabled:
        busy ||
        !open ||
        (!hybridFallbackEnabled && (!canPreview || requiresAllReady)),
      describedBy: requiresAllReady ? readinessHintId : undefined
    }
  ];

  return (
    <Flex
      ref={reviewAnchor}
      tabIndex={-1}
      vertical
      gap="small"
      style={{ marginBlockEnd: 'var(--ant-margin-sm)', scrollMarginTop: 100 }}
    >
      {(available || advancedIntent) && (
        <>
          <div className={styles.choices}>
            <SealSelect
              label={label('topology')}
              aria-label={label('topology')}
              aria-describedby={topologyHint ? topologyHintId : undefined}
              options={[
                { value: 'pd', label: 'P/D' },
                {
                  value: 'epd',
                  label: 'E/P/D',
                  disabled: !!noEPDRecipe && intent.topology !== 'epd'
                }
              ]}
              value={intent.topology ?? 'pd'}
              disabled={busy || !open}
              onChange={setTopology}
            />
            {featureControls
              .filter(({ show }) => show)
              .map(({ feature, help, disabled, describedBy }) => {
                const featureLabel = formatPDFeatureLabel(
                  feature,
                  intl.formatMessage
                );
                return (
                  <Flex
                    key={feature}
                    gap="small"
                    align="center"
                    justify="space-between"
                    className={styles.feature}
                  >
                    <LabelInfo label={featureLabel} description={help} />
                    <Switch
                      size="small"
                      style={{ flexShrink: 0 }}
                      checked={features.includes(feature)}
                      onChange={(enabled) => toggleFeature(feature, enabled)}
                      disabled={disabled}
                      aria-label={featureLabel}
                      aria-describedby={describedBy}
                    />
                  </Flex>
                );
              })}
          </div>
          {showHybridFallback && requiresAllReady && (
            <Typography.Text
              id={readinessHintId}
              type={hybridFallbackEnabled ? 'danger' : 'secondary'}
              className={styles.hint}
            >
              {label('hybridFallbackRequiresAnyReady')}
            </Typography.Text>
          )}
          {topologyHint && (
            <Typography.Text
              id={topologyHintId}
              type="secondary"
              className={styles.hint}
            >
              {label(topologyHint)}
            </Typography.Text>
          )}
        </>
      )}
      {detailsModalOnly}
      <Modal
        title={
          currentProposal &&
          formatPDFeatureLabel(currentProposal.feature, intl.formatMessage)
        }
        open={open && !!currentProposal}
        onCancel={() => setProposal(undefined)}
        onOk={() => {
          if (!currentProposal || !proposalPlan) return;
          if (getRecipeKey(buildDraft()) !== currentProposal.recipeKey) {
            setProposal(undefined);
            return;
          }
          setIntent(currentProposal.intent);
          const currentRoles: RoleFormItem[] | undefined =
            form.getFieldValue('roles');
          const nextRouter =
            proposalPlan.roles['kv-conductor'] ||
            proposalPlan.roles.kv_conductor
              ? mindieMotorBackend
              : proposalPlan.router;
          if (currentRoles?.length) {
            const syncedRoles = syncConductorRole(
              currentRoles,
              currentProposal.intent,
              nextRouter
            );
            if (syncedRoles !== currentRoles) {
              form.setFieldValue('roles', syncedRoles);
            }
          }
          const confirmedDraft = buildDraft();
          const confirmed: PDDeploymentDraft = {
            ...confirmedDraft,
            deployment: {
              ...confirmedDraft.deployment,
              disaggregation: currentProposal.intent
            }
          };
          setResult({
            fingerprint: currentProposal.fingerprint,
            recipeKey: getRecipeKey(confirmed),
            selection: roleSelection(confirmed),
            resolution: currentProposal.resolution
          });
          setProposal(undefined);
        }}
        okButtonProps={{ disabled: !proposalPlan }}
      >
        {currentProposal && (
          <Flex vertical gap="small">
            {!proposalPlan && (
              <Typography.Text strong>
                {label(currentProposal.resolution.status)}
              </Typography.Text>
            )}
            {proposalExplanation && (
              <Typography.Text>{proposalExplanation}</Typography.Text>
            )}
            {proposalChanges.length > 0 && (
              <Flex
                vertical
                gap={4}
                style={{
                  padding: '8px 12px',
                  borderRadius: 'var(--ant-border-radius)',
                  border: '1px solid var(--ant-color-border-secondary)',
                  background: 'var(--ant-color-fill-quaternary)'
                }}
              >
                {proposalChanges.map(({ role, before, after }) => (
                  <Typography.Text key={role}>
                    {roleLabel(role)} · {before} → {after}
                  </Typography.Text>
                ))}
              </Flex>
            )}
            {Array.from(
              proposalChecks,
              ([key, { message, setting, roles }]) => {
                const formattedSetting = setting
                  ? formatPDReasonSetting(setting, intl.formatMessage)
                  : '';
                const scope = [
                  !roles.has(null) &&
                    Array.from(roles)
                      .sort((a, b) => roleOrder(a!) - roleOrder(b!))
                      .map((name) => roleLabel(name!))
                      .join(', '),
                  formattedSetting &&
                    !message.includes(formattedSetting) &&
                    formattedSetting
                ].filter(Boolean);
                return (
                  <Typography.Text key={key} type="warning">
                    {scope.length > 0
                      ? `${scope.join(' · ')} · ${message}`
                      : message}
                  </Typography.Text>
                );
              }
            )}
          </Flex>
        )}
      </Modal>
    </Flex>
  );
}

function endpointUnavailable(error: unknown) {
  const status = (error as { response?: { status?: number } } | null)?.response
    ?.status;
  return status === 404 || status === 405;
}
