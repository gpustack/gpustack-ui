import { LabelInfo, Select as SealSelect } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Alert, Button, Flex, Form, Modal, Switch, Typography } from 'antd';
import { createStyles } from 'antd-style';
import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type Ref
} from 'react';
import {
  queryPDRecipes,
  resolvePDDeployment,
  type PDDeploymentDraft,
  type PDDeploymentResolution,
  type PDResolutionReason,
  type PDResolvedPlan
} from '../apis/pd-deployments';
import { RoleLabelMap } from '../config';
import type {
  DisaggregationSpec,
  PDPlanCommit,
  PDTopology,
  RoleFormItem
} from '../config/types';
import {
  commitFromPDPreview,
  pdDraftFingerprint,
  pdPreviewTokenExpired,
  requiresPDBinding
} from '../utils/pd-write-intent';
import PDPreviewResult, { isInlinePDAdvisory } from './pd-preview-result';
import { rolesForTopology } from './roles/transform';

const kvEvents = 'kv_event_routing';
const autoRevision = 'auto';
const previewDelay = 250;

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
    deployment.disaggregation?.mode &&
    deployment.cluster_id &&
    deployment.source &&
    source[deployment.source as keyof typeof source]?.trim()
  );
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
    roles: roles?.map((role) => [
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
  const source =
    router?.image_source === 'engine' || router?.image_source === 'runner'
      ? bundledLabel
      : router?.image_name
        ? standaloneLabel
        : undefined;
  return (
    [router?.backend, router?.backend_version, source]
      .filter(Boolean)
      .join(' · ') || '—'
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
  buildDraft: () => PDDeploymentDraft;
  expectedSavedRevision?: number;
  onPlanChange: (plan?: PDResolvedPlan) => void;
  onRouterFamiliesChange: (families?: string[]) => void;
  onTopologyChange?: (topology: PDTopology) => void;
  saveReviewRef?: Ref<PDPlanReview>;
}

export default function PDDeploymentPreview({
  buildDraft,
  expectedSavedRevision,
  onPlanChange,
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
  const kvEventsHintId = useId();
  const draft = buildDraft();
  const intent = draft.deployment.disaggregation;
  const fingerprint = pdDraftFingerprint(draft);
  const selection = roleSelection(draft);
  const requestRef = useRef<{
    fingerprint: string;
    controller: AbortController;
    pending?: Promise<PDDeploymentResolution | undefined>;
  }>();
  const [available, setAvailable] = useState<boolean>();
  const [recipes, setRecipes] =
    useState<Awaited<ReturnType<typeof queryPDRecipes>>>();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{
    fingerprint: string;
    selection: string;
    resolution: PDDeploymentResolution;
  }>();
  const [failure, setFailure] = useState<string>();
  const [detailsPreview, setDetailsPreview] =
    useState<PDDeploymentResolution>();
  const [proposal, setProposal] = useState<{
    fingerprint: string;
    intent: DisaggregationSpec;
    before?: PDResolvedPlan | null;
    resolution: PDDeploymentResolution;
  }>();

  useEffect(() => {
    const controller = new AbortController();
    const loadCatalog = async () => {
      try {
        const catalog = await queryPDRecipes(undefined, controller.signal);
        if (!controller.signal.aborted && Array.isArray(catalog?.items)) {
          setRecipes(catalog);
          setAvailable(true);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setAvailable(!endpointUnavailable(error));
        }
      }
    };
    void loadCatalog();
    return () => {
      controller.abort();
      requestRef.current?.controller.abort();
      onPlanChange(undefined);
      onRouterFamiliesChange(undefined);
    };
  }, [onPlanChange, onRouterFamiliesChange]);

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
    result?.fingerprint === fingerprint ? result.resolution : undefined;
  const conflictsWithOpenedRevision = (resolution?: PDDeploymentResolution) =>
    expectedSavedRevision !== undefined &&
    !!resolution?.commit_context &&
    resolution.commit_context.expected_saved_revision !== expectedSavedRevision;
  const savedRevisionConflict = conflictsWithOpenedRevision(currentPreview);
  const currentProposal =
    proposal?.fingerprint === fingerprint ? proposal : undefined;
  const rolePlan =
    result?.selection === selection ? result.resolution.plan : undefined;
  useEffect(
    () => onPlanChange(rolePlan ?? undefined),
    [rolePlan, onPlanChange]
  );

  const preview = (next?: DisaggregationSpec, fresh = false) => {
    const selected = buildDraft();
    const requested = pdDraftFingerprint(selected);
    const active = requestRef.current;
    if (
      !next &&
      !fresh &&
      active?.fingerprint === requested &&
      active.pending
    ) {
      return active.pending;
    }
    active?.controller.abort();
    const request = new AbortController();
    setBusy(!!next);
    setFailure(undefined);
    setProposal(undefined);

    const run = async () => {
      try {
        const [before, after] = await Promise.all([
          next && result?.fingerprint === requested
            ? result.resolution
            : resolvePDDeployment(selected, request.signal),
          next
            ? resolvePDDeployment(
                {
                  ...selected,
                  deployment: { ...selected.deployment, disaggregation: next }
                },
                request.signal
              )
            : undefined
        ]);
        if (
          request.signal.aborted ||
          pdDraftFingerprint(buildDraft()) !== requested
        )
          return;
        setAvailable(true);
        setResult({
          fingerprint: requested,
          selection: roleSelection(selected),
          resolution: before
        });
        if (next && after) {
          setProposal({
            fingerprint: requested,
            intent: next,
            before: before.plan,
            resolution: after
          });
        }
        return before;
      } catch (error) {
        if (request.signal.aborted) return;
        if (endpointUnavailable(error)) setAvailable(false);
        else setFailure(requested);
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
      controller: request,
      pending: next ? undefined : pending
    };
    return pending;
  };
  const previewRef = useRef(preview);
  useEffect(() => {
    previewRef.current = preview;
  });

  const canPreview = hasPreviewInputs(draft);
  const currentFailure = failure === fingerprint;
  const resolvedFingerprint = result?.fingerprint;
  useEffect(() => {
    const active = requestRef.current;
    if (active && active.fingerprint !== fingerprint) {
      active.controller.abort();
      requestRef.current = undefined;
      setBusy(false);
    }
    if (
      !canPreview ||
      available !== true ||
      resolvedFingerprint === fingerprint
    ) {
      return;
    }
    // The normalized draft changes for both typed inputs and programmatic
    // updates such as switching cluster, transport or role definitions.
    const timer = setTimeout(() => {
      if (!requestRef.current) void previewRef.current();
    }, previewDelay);
    return () => clearTimeout(timer);
  }, [available, canPreview, fingerprint, resolvedFingerprint]);

  useImperativeHandle(saveReviewRef, () => ({
    attempted: available === true && canPreview,
    reviewForSave: async () => {
      if (!reviewAnchor.current || available === false)
        return { handled: false };
      if (busy || currentProposal) return { handled: true };

      const requested = pdDraftFingerprint(buildDraft());
      const cached =
        result?.fingerprint === requested ? result.resolution : undefined;
      const resolution =
        expectedSavedRevision === undefined &&
        cached &&
        !pdPreviewTokenExpired(commitFromPDPreview(cached))
          ? cached
          : await preview(undefined, expectedSavedRevision !== undefined);
      if (pdDraftFingerprint(buildDraft()) !== requested) {
        return { handled: true };
      }
      const commit = commitFromPDPreview(resolution);
      if (conflictsWithOpenedRevision(resolution)) {
        reviewAnchor.current?.scrollIntoView?.({ block: 'start' });
        reviewAnchor.current?.focus({ preventScroll: true });
        return { handled: true };
      }
      if (commit) {
        const newAdvisory = resolution?.reasons.find(
          (reason) =>
            isInlinePDAdvisory(reason) &&
            !cached?.reasons.some(
              ({ code, message, role }) =>
                code === reason.code &&
                message === reason.message &&
                role === reason.role
            )
        );
        const warning =
          newAdvisory?.code === 'image_input_unsupported'
            ? label('epdImageUnsupported')
            : newAdvisory?.message;
        return { handled: true, commit, ...(warning ? { warning } : {}) };
      }
      reviewAnchor.current?.scrollIntoView?.({ block: 'start' });
      reviewAnchor.current?.focus({ preventScroll: true });
      if (resolution?.status === 'needs_confirmation') {
        setDetailsPreview(resolution);
      }
      return {
        handled: true,
        legacyAllowed: !!resolution
      };
    }
  }));

  const setIntent = (next: DisaggregationSpec) =>
    form.setFieldValue('disaggregation', next);
  const setTopology = (topology: PDTopology) => {
    if (!intent || topology === (intent.topology ?? 'pd')) return;
    const roles: RoleFormItem[] = form.getFieldValue('roles') || [];
    const nextRoles = rolesForTopology(roles, topology);
    const nextIntent = { ...intent, topology, recipe_revision: null };
    form.setFieldValue('roles', nextRoles);
    setIntent(nextIntent);
    onTopologyChange?.(topology);
  };
  const features = intent?.features || [];
  const toggleFeature = (enabled: boolean) => {
    if (!intent) return;
    if (!enabled)
      setIntent({
        ...intent,
        features: features.filter((feature) => feature !== kvEvents)
      });
    else void preview({ ...intent, features: [...features, kvEvents] });
  };

  const reasonMessages = (reasons: PDResolutionReason[] = []) => [
    ...new Set(
      reasons
        .map(({ code, role, setting, message }) => {
          if (
            code === 'feature_unavailable' &&
            setting === 'features' &&
            message.includes(kvEvents)
          ) {
            return label('kvEventsRecipeUnavailable');
          }
          if (
            code === 'feature_capability_unavailable' &&
            role === 'prefill' &&
            setting === kvEvents
          ) {
            return label('kvEventsPrefillRequired');
          }
          return [role, setting, message].filter(Boolean).join(' · ');
        })
        .filter(Boolean)
    )
  ];
  const describeRouter = (plan?: PDResolvedPlan | null) =>
    routerVersion(
      plan,
      intl.formatMessage({ id: 'models.form.pd.runnerImage' }),
      label('standaloneImage')
    );
  const revisionLabel = (revision?: number) =>
    revision == null
      ? intl.formatMessage({ id: 'common.action.none' })
      : intl.formatMessage(
          { id: 'models.revisions.pd.recipeRevision' },
          { revision }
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
    proposalResolution?.status === 'satisfied' ||
    commitFromPDPreview(proposalResolution)
      ? proposalResolution?.plan
      : undefined;
  const proposalMessages = reasonMessages(
    proposalResolution &&
      (proposalResolution.status === 'satisfied' ||
        proposalResolution.reasons.length)
      ? proposalResolution.reasons
      : proposalResolution?.candidates[0]?.reasons
  );

  const noEPDRecipe =
    recipes &&
    !recipes.items.some(
      (recipe) => recipe.mode === intent?.mode && recipe.topology === 'epd'
    );
  const recipeRevisions =
    recipes?.items
      .filter(
        (recipe) =>
          recipe.mode === intent?.mode &&
          recipe.topology === (intent?.topology ?? 'pd')
      )
      .flatMap((recipe) =>
        (recipe.revisions ?? [])
          .filter(({ status }) => status !== 'archived')
          .map((revision) => ({ ...revision, router: recipe.router }))
      ) ?? [];
  const eligibleRevisions = recipeRevisions.filter((revision) =>
    intent?.recipe_revision == null
      ? revision.status === 'active' && revision.auto_select !== false
      : revision.revision === intent.recipe_revision
  );
  const kvEventsUnavailable =
    eligibleRevisions.length > 0 &&
    eligibleRevisions.every(
      ({ features }) => features != null && !(kvEvents in features)
    );
  const revisions = [
    ...new Set(recipeRevisions.map(({ revision }) => revision))
  ].sort((a, b) => b - a);
  if (
    intent?.recipe_revision != null &&
    !revisions.includes(intent.recipe_revision)
  ) {
    revisions.push(intent.recipe_revision);
  }
  const revisionOptions = revisions.map((revision) => {
    const entries = recipeRevisions.filter(
      (entry) => entry.revision === revision
    );
    const ranges = entries.flatMap((entry) => {
      const requirements = { ...entry.requires };
      const engineRange = entry.mode_spec?.backend_versions;
      if (engineRange) {
        const roles =
          intent?.topology === 'epd'
            ? ['encoder', 'prefill', 'decode']
            : ['prefill', 'decode'];
        roles.forEach((name) => {
          requirements[name] ??= engineRange;
        });
      }
      const summary = Object.entries(requirements)
        .map(([role, range]) => {
          const id = RoleLabelMap[role as keyof typeof RoleLabelMap];
          return `${id ? intl.formatMessage({ id }) : role} ${range}`;
        })
        .join(', ');
      return summary
        ? [entries.length > 1 ? `${entry.router} (${summary})` : summary]
        : [];
    });
    // A preview may not cover every Router or revision. Only disable a
    // revision when each catalog choice has a confirmed server mismatch.
    const candidates = entries.map(({ router }) =>
      currentPreview?.candidates.find(
        (item) => item.router === router && item.recipe_revision === revision
      )
    );
    const disabled =
      candidates.length > 0 &&
      candidates.every((candidate) => candidate?.status === 'mismatch');
    const reasons = disabled
      ? reasonMessages(
          candidates.flatMap((candidate) => candidate?.reasons ?? [])
        )
      : [];
    return {
      value: revision,
      label: [revisionLabel(revision), ...ranges, ...reasons].join(' · '),
      disabled
    };
  });

  if (!intent?.mode) return null;
  const advancedIntent = requiresPDBinding(draft.deployment);
  if (available === false && !advancedIntent) return null;
  const topologyHint =
    intent.topology === 'epd'
      ? 'epdRequirements'
      : noEPDRecipe
        ? 'epdUnavailable'
        : undefined;
  return (
    <Flex
      ref={reviewAnchor}
      tabIndex={-1}
      vertical
      gap="small"
      style={{ marginBlockEnd: 'var(--ant-margin-sm)', scrollMarginTop: 100 }}
    >
      {savedRevisionConflict && (
        <Alert
          type="warning"
          showIcon
          message={label('savedRevisionChanged')}
        />
      )}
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
              disabled={busy}
              onChange={setTopology}
            />
            <Flex
              gap="small"
              align="center"
              justify="space-between"
              className={styles.feature}
            >
              <LabelInfo
                label={label('kvEvents')}
                description={label('kvEventsHelp')}
              />
              <Switch
                size="small"
                style={{ flexShrink: 0 }}
                checked={features.includes(kvEvents)}
                onChange={toggleFeature}
                disabled={
                  busy ||
                  !canPreview ||
                  (kvEventsUnavailable && !features.includes(kvEvents))
                }
                aria-label={label('kvEvents')}
                aria-describedby={
                  kvEventsUnavailable ? kvEventsHintId : undefined
                }
              />
            </Flex>
          </div>
          {topologyHint && (
            <Typography.Text
              id={topologyHintId}
              type="secondary"
              className={styles.hint}
            >
              {label(topologyHint)}
            </Typography.Text>
          )}
          {kvEventsUnavailable && (
            <Typography.Text
              id={kvEventsHintId}
              type="secondary"
              className={styles.hint}
            >
              {label(
                intent.recipe_revision == null
                  ? 'kvEventsTopologyUnavailable'
                  : 'kvEventsRecipeUnavailable'
              )}
            </Typography.Text>
          )}
          <SealSelect
            label={label('revision')}
            aria-label={label('revision')}
            style={{ width: '100%' }}
            value={intent.recipe_revision ?? autoRevision}
            disabled={busy}
            options={[
              {
                value: autoRevision,
                label: intl.formatMessage({ id: 'common.options.auto' })
              },
              ...revisionOptions
            ]}
            onChange={(value: number | typeof autoRevision) =>
              setIntent({
                ...intent,
                recipe_revision: value === autoRevision ? null : value
              })
            }
          />
        </>
      )}
      {available === true &&
        canPreview &&
        !currentPreview &&
        !currentFailure && (
          <Typography.Text type="secondary" role="status">
            {label('checking')}
          </Typography.Text>
        )}
      {available === false && (
        <Typography.Text type="secondary">{label('legacy')}</Typography.Text>
      )}
      {currentFailure && (
        <Alert
          type="warning"
          title={label('failed')}
          action={
            <Button size="small" onClick={() => void preview()}>
              {intl.formatMessage({ id: 'common.button.retry' })}
            </Button>
          }
        />
      )}
      {currentPreview && (
        <PDPreviewResult
          key={fingerprint}
          resolution={currentPreview}
          detailsOpen={detailsPreview === currentPreview}
          onDetailsOpenChange={(open) =>
            setDetailsPreview(open ? currentPreview : undefined)
          }
        />
      )}
      <Modal
        title={label('kvEvents')}
        open={!!currentProposal}
        onCancel={() => setProposal(undefined)}
        onOk={() => {
          if (!currentProposal || !proposalPlan) return;
          setIntent(currentProposal.intent);
          const confirmed = buildDraft();
          setResult({
            fingerprint: pdDraftFingerprint(confirmed),
            selection: roleSelection(confirmed),
            resolution: currentProposal.resolution
          });
          setProposal(undefined);
        }}
        okButtonProps={{ disabled: !proposalPlan }}
      >
        {currentProposal && (
          <Flex vertical gap="small">
            <Typography.Text>
              {currentProposal.resolution.plan
                ? `${describeRouter(currentProposal.before)} → ${describeRouter(currentProposal.resolution.plan)}`
                : label(currentProposal.resolution.status)}
            </Typography.Text>
            {currentProposal.resolution.plan && (
              <>
                <Typography.Text>
                  {label('revision')} ·{' '}
                  {revisionLabel(currentProposal.before?.recipe_revision)} →{' '}
                  {revisionLabel(
                    currentProposal.resolution.plan.recipe_revision
                  )}
                </Typography.Text>
                <Typography.Text>
                  KV Conductor · {describeConductor(currentProposal.before)} →{' '}
                  {describeConductor(currentProposal.resolution.plan)}
                </Typography.Text>
              </>
            )}
            {proposalMessages.map((reason) => (
              <Typography.Text key={reason} type="warning">
                {reason}
              </Typography.Text>
            ))}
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
