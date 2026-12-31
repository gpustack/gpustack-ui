import { PageActionType } from '@/config/types';
import { ColumnWrapper, GSDrawer, ModalFooter } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, message } from 'antd';
import _ from 'lodash';
import React, { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { queryCatalogItemSpec } from '../../apis';
import { queryRecipe } from '../../apis/recipes';
import {
  DeployFormKeyMap,
  mergeBackendParameters,
  sourceOptions
} from '../../config';
import { normalizeModelCategories } from '../../config/categories';
import {
  CatalogFormContext,
  CatalogRecipeConfig
} from '../../config/form-context';
import {
  GENERIC_RECIPE_ID,
  RecipeDetail,
  RecipeFit,
  RecipeModelSource,
  RecipeOptionItem,
  RecipeRenderResult,
  RecipeSelection,
  RecipeVariant,
  RecipeVariantFit,
  optionKey,
  renderNotices
} from '../../config/recipes';
import {
  BackendOption,
  CatalogItem,
  FormData,
  ListItem,
  SourceType
} from '../../config/types';
import { backendOptionsMap } from '../../constants/backend-parameters';
import DataForm from '../../forms';
import { useCheckCompatibility } from '../../hooks';
import useFormInitialValues from '../../hooks/use-form-initial-values';
import {
  deploymentSubmitState,
  type EvaluationChangeOptions
} from '../../utils/model-evaluation';
import { enterRecipeGroup, leaveRecipeGroup } from '../recipe/apply-roles';
import {
  loadGenericOptions,
  pickDefault as pickRecipeDefault,
  renderOption
} from '../recipe/pick-default';
import RecipePicker, { RecipeApplied } from '../recipe/recipe-picker';
import { getCatalogFormValues } from './catalog-form-values';
import { catalogSpecOptions } from './catalog-spec-options';
import DeploymentEvaluationPanel, {
  type PDEvaluationState
} from './evaluation-panel';
import { resolveRuntimeChoice } from './runtime-choice';

// Stable empty defaults: inline `[]` literals would be a new reference on every
// render, invalidating the context value and the form's `fields` prop.
const EMPTY_SIZE_OPTIONS: Global.BaseOption<number>[] = [];
const EMPTY_QUANTIZATION_OPTIONS: Global.BaseOption<string>[] = [];
const EMPTY_FIELDS: string[] = [];
const EMPTY_CHECKPOINT = {
  huggingface_repo_id: undefined,
  huggingface_filename: undefined,
  model_scope_model_id: undefined,
  model_scope_file_path: undefined,
  ollama_library_model_name: undefined,
  local_path: undefined
};

type AddModalProps = {
  title: string;
  action: PageActionType;
  open: boolean;
  data?: ListItem;
  source: SourceType;
  width?: string | number;
  current?: CatalogItem;
  // A configuration of its recipe to start from instead of the best one.
  preferredVariant?: string | RecipeSelection;
  onOk: (values: FormData) => void | Promise<void>;
  onCancel: () => void;
};

// One cluster's preparation: its GPUs and backend options, then the
// configuration picked for it. Only the newest lands, and the form submits
// only once it is ready.
type ClusterRequest = {
  clusterId: number;
  gpuOptionsController: AbortController;
  ready: boolean;
  noCompatibleGPUs: boolean;
  backendOptions: BackendOption[];
};

const FormWrapper = styled.div`
  display: flex;
  flex: 1;
  height: 100%;
  max-width: 100%;
`;

/**
 * Deploys a catalog card through its recipe. The drawer preselects the first
 * configuration that deploys on the cluster (catalog specs ahead of upstream
 * ones at the same fit) and fills the form from it, model source included;
 * the user can pick another configuration in the recipe picker.
 */
const AddModal: React.FC<AddModalProps> = (props) => {
  const {
    title,
    open,
    onOk,
    onCancel,
    source,
    action,
    current,
    width = 600
  } = props || {};
  const {
    setWarningStatus,
    cancelEvaluate,
    invalidateEvaluation,
    clearCacheFormValues,
    beginSubmission,
    isSubmissionCurrent,
    handleOnValuesChange,
    warningStatus
  } = useCheckCompatibility();
  const { getClusterList, clusterList } = useFormInitialValues();
  const intl = useIntl();
  const form = useRef<any>({});
  const [isGGUF, setIsGGUF] = useState<boolean>(false);
  const [sourceList, setSourceList] = useState<Global.BaseOption<string>[]>([]);
  const [recipeConfig, setRecipeConfig] = useState<CatalogRecipeConfig>({
    loading: false
  });
  const [picker, setPicker] = useState<{
    open: boolean;
    clusterId?: number;
    // The checkpoint the form deploys now, for a configuration for any model.
    modelSource?: RecipeModelSource;
  }>({ open: false });
  const appliedFields = useRef<string[]>([]);
  const recipeRef = useRef<RecipeDetail>();
  const legacy = useRef<ReturnType<typeof catalogSpecOptions>>([]);
  const genericRef = useRef<RecipeDetail>();
  const selectionRef = useRef<RecipeSelection>();
  // The configurations the field offers on the cluster.
  const optionsRef = useRef<RecipeOptionItem[]>([]);
  // The configuration the drawer was opened with, until another is picked.
  const preferredRef = useRef(props.preferredVariant);
  // Only the newest pick may land: a slower one would configure a cluster the
  // user has already left, or a configuration since picked by hand.
  const pickRef = useRef(0);
  const clusterRequestRef = useRef<ClusterRequest | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [clusterLoading, setClusterLoading] = useState(false);
  const [pdEvaluation, setPDEvaluation] = useState<PDEvaluationState | null>(
    null
  );
  const submitloadingRef = useRef<boolean>(false);
  const recipeId = current?.recipe_id || undefined;

  // The cluster the form names is prepared: a configuration is applied or
  // there is none to apply.
  const isClusterReady = () => {
    const request = clusterRequestRef.current;
    return (
      !recipeConfig.loading &&
      !!request?.ready &&
      request.clusterId === form.current?.getFieldValue?.('cluster_id')
    );
  };

  const noCompatibleGPUs = () => !!clusterRequestRef.current?.noCompatibleGPUs;

  const backendDefaults = (backend?: string) =>
    clusterRequestRef.current?.backendOptions.find(
      (item) => item.value === backend
    )?.default_backend_param || [];

  const handleSumit = () => {
    if (blocked || submitloadingRef.current || !isClusterReady()) {
      return;
    }
    beginSubmission();
    submitloadingRef.current = true;
    setLoading(true);
    form.current?.submit?.();
  };

  const handleSubmitAnyway = async () => {
    if (!isClusterReady()) {
      return;
    }
    if (noCompatibleGPUs()) {
      message.error(intl.formatMessage({ id: 'models.catalog.nogpus.tips' }));
      return;
    }
    handleSumit();
  };

  const onFinishFailed = () => {
    submitloadingRef.current = false;
    setLoading(false);
  };

  const evaluateValues = (
    changedValues: any,
    allValues: any,
    options?: EvaluationChangeOptions
  ) =>
    handleOnValuesChange({
      changedValues,
      allValues: getCatalogFormValues(form.current, allValues),
      source: props.source,
      options
    });

  const handleCheckFormData = () => {
    const values =
      form.current?.getEvaluationValues?.() ?? form.current?.getFieldsValue();
    evaluateValues({}, values);
  };

  const onValuesChange = (
    changedValues: any,
    allValues: any,
    options?: EvaluationChangeOptions
  ) => {
    if (isClusterReady() && !noCompatibleGPUs()) {
      evaluateValues(changedValues, allValues, options);
    }
  };

  const handleBackendChange = (backend: string) => {
    if (!isClusterReady() || noCompatibleGPUs()) return;
    const defaultBackendParameters = backendDefaults(backend);

    form.current?.setFieldsValue({
      backend_parameters: mergeBackendParameters(
        defaultBackendParameters,
        form.current?.getFieldValue('backend_parameters') || []
      )
    });

    handleCheckFormData();
  };

  const clearSelection = () => {
    // A selection from another cluster can leave unregistered fields in the form.
    for (const key of appliedFields.current)
      form.current?.setFieldValue(key, undefined);
    appliedFields.current = [];
    form.current?.applyCatalogSpec({
      ...EMPTY_CHECKPOINT,
      source: source || undefined,
      backend: undefined,
      backend_parameters: [],
      env: {},
      categories: normalizeModelCategories(current?.categories),
      distributed_inference_across_workers: true
    });
    form.current?.applyRuntimeChoice(resolveRuntimeChoice());
    setIsGGUF(false);
    setSourceList([]);
    setPDEvaluation(null);
  };

  /** Fill the form from a rendered configuration, its checkpoint included. */
  const applyRendered = async (
    rendered: RecipeRenderResult,
    clusterId: number,
    variant: RecipeVariant,
    fit?: RecipeFit,
    adjusted = false
  ) => {
    const pickId = pickRef.current;
    const isCurrent = () =>
      pickId === pickRef.current &&
      form.current?.getFieldValue('cluster_id') === clusterId;
    if (!isCurrent()) return;
    await leaveRecipeGroup(form.current, isCurrent);
    if (!isCurrent()) return;
    // The roles are the group's, set up apart from the model-level fields.
    const { image_name, run_command, ...fields } = _.omit(
      rendered.fields || {},
      ['roles', 'disaggregation']
    );
    const defaultBackendParams = backendDefaults(rendered.backend);

    // Hidden source fields remain in the form store and join the payload.
    // Clear the previous checkpoint and any omitted recipe-specific fields.
    for (const key of appliedFields.current) {
      if (!(key in fields)) form.current?.setFieldValue(key, undefined);
    }
    appliedFields.current = Object.keys(fields);
    form.current?.applyCatalogSpec({
      ...EMPTY_CHECKPOINT,
      ...rendered.model_source,
      ...fields,
      backend: rendered.backend,
      backend_parameters: mergeBackendParameters(
        defaultBackendParams,
        rendered.backend_parameters
      ),
      env: rendered.env,
      distributed_inference_across_workers:
        rendered.distributed_inference_across_workers ?? true,
      categories: normalizeModelCategories(
        rendered.categories?.length ? rendered.categories : current?.categories
      ),
      cluster_id: clusterId
    });
    form.current?.applyRuntimeChoice(
      resolveRuntimeChoice({
        image_name,
        run_command,
        backend_version: rendered.backend_version
      })
    );
    await enterRecipeGroup(form.current, rendered.fields || {}, isCurrent);
    if (!isCurrent()) return;
    if (clusterRequestRef.current) {
      clusterRequestRef.current.ready = true;
      clusterRequestRef.current.noCompatibleGPUs = false;
    }
    setSourceList(
      sourceOptions.filter(
        (item: any) => item.value === rendered.model_source.source
      )
    );
    setIsGGUF(rendered.backend === backendOptionsMap.llamaBox);
    setRecipeConfig({
      options: optionsRef.current,
      value: optionKey(
        selectionRef.current?.generic ? GENERIC_RECIPE_ID : recipeId || '',
        variant.name
      ),
      adjusted,
      fit,
      notices: renderNotices(rendered).map(({ id, values }) =>
        intl.formatMessage({ id }, values)
      ),
      loading: false
    });
    handleCheckFormData();
  };

  const loadSpecs = async (request: ClusterRequest, landing: () => boolean) => {
    if (current?.id == null) {
      setRecipeConfig({ loading: false });
      return;
    }
    const result = await queryCatalogItemSpec({
      id: current.id,
      cluster_id: request.clusterId
    });
    if (!landing()) return;
    const items = catalogSpecOptions(result.items || [], recipeId || '');
    legacy.current = items;
    optionsRef.current = items.map((i) => i.option);
    const selected =
      items.find((i) => i.option.variant.mode === 'standard') || items[0];
    if (!selected) {
      await leaveRecipeGroup(form.current, landing);
      if (!landing()) return;
      request.noCompatibleGPUs = true;
      request.ready = true;
      setRecipeConfig({ loading: false, unfit: true });
      return;
    }
    await applyRendered(
      selected.rendered,
      request.clusterId,
      selected.option.variant,
      'matched'
    );
  };

  /**
   * Evaluate the recipe on the cluster and apply its first configuration that
   * deploys, on the best-ranked backend. With none deployable nothing is
   * applied: the field says so, and the picker still shows why each does not.
   */
  const pickDefault = async (
    request: ClusterRequest,
    isCurrent: () => boolean
  ) => {
    const { clusterId } = request;
    const pickId = ++pickRef.current;
    const landing = () => isCurrent() && pickId === pickRef.current;
    legacy.current = [];
    recipeRef.current = undefined;
    genericRef.current = undefined;
    selectionRef.current = undefined;
    optionsRef.current = [];
    setRecipeConfig({ loading: true });
    const fallback = async () => {
      try {
        await loadSpecs(request, landing);
      } catch {
        if (landing()) setRecipeConfig({ loading: false });
      }
    };
    if (!recipeId) return fallback();
    const fromBuilder = typeof preferredRef.current === 'object';
    try {
      const detail = await queryRecipe(recipeId, {
        clusterId,
        skipErrorHandler: !fromBuilder && current?.id != null
      });
      if (!landing()) return;
      if (!fromBuilder && detail.variants?.length === 0 && current?.id != null)
        return fallback();
      recipeRef.current = detail;
      const { picked, unfit, options, missingSelection } =
        await pickRecipeDefault(recipeId, detail, {
          clusterId,
          preferred: preferredRef.current
        });
      if (!landing()) {
        return;
      }
      optionsRef.current = options;
      if (!picked) {
        await leaveRecipeGroup(form.current, landing);
        if (!landing()) return;
        if (missingSelection) {
          clearSelection();
          // Wait for an explicit replacement, or let the user configure the
          // checkpoint and runtime manually if the cluster offers none.
          const manual = options.length === 0;
          request.ready = manual;
          setRecipeConfig({
            loading: false,
            options,
            manual,
            notices: [
              intl.formatMessage({ id: 'models.recipe.manage.changed' })
            ]
          });
          return;
        }
        request.noCompatibleGPUs = true;
        request.ready = true;
        setRecipeConfig({ loading: false, unfit, options });
        if (!unfit) {
          setWarningStatus({
            show: true,
            type: 'warning',
            message: intl.formatMessage({ id: 'models.catalog.nogpus.tips' })
          });
        }
        return;
      }
      selectionRef.current = picked.selection;
      await applyRendered(
        picked.rendered,
        clusterId,
        picked.variant,
        picked.fit,
        picked.adjusted
      );
      if (!landing()) return;
      // The configurations for any model deploy the checkpoint applied.
      const generic = await loadGenericOptions(
        clusterId,
        picked.rendered.model_source as RecipeModelSource
      );
      if (!landing() || !generic.options.length) {
        return;
      }
      genericRef.current = generic.detail;
      optionsRef.current = [...options, ...generic.options];
      setRecipeConfig((state) => ({ ...state, options: optionsRef.current }));
    } catch (error) {
      if (
        landing() &&
        !request.ready &&
        !fromBuilder &&
        current?.id != null &&
        _.get(error, 'response.status') !== 409
      )
        return fallback();
      if (landing()) {
        if (fromBuilder && !_.get(error, 'response.status')) {
          message.error(
            intl.formatMessage({ id: 'models.recipe.manage.loadFailed' })
          );
        }
        setRecipeConfig({ loading: false });
      }
    }
  };

  // The checkpoint the form deploys now, for a configuration for any model.
  const formModelSource = () =>
    _.pick(form.current?.getFieldsValue?.(true) || {}, [
      'source',
      'huggingface_repo_id',
      'huggingface_filename',
      'model_scope_model_id',
      'model_scope_file_path',
      'local_path'
    ]) as RecipeModelSource;

  const handleRecipeSelect = async (item: RecipeOptionItem) => {
    let detail = item.generic ? genericRef.current : recipeRef.current;
    const clusterId = form.current?.getFieldValue?.('cluster_id');
    const spec = legacy.current.find(
      (i) => i.option.variant.name === item.variant.name
    );
    if (spec && clusterId) {
      pickRef.current += 1;
      return applyRendered(
        spec.rendered,
        clusterId,
        spec.option.variant,
        'matched'
      );
    }
    if (!clusterId) {
      return;
    }
    const pickId = ++pickRef.current;
    preferredRef.current = undefined;
    setRecipeConfig((state) => ({ ...state, loading: true }));
    try {
      if (!detail) {
        detail = await queryRecipe(item.recipeId, {
          clusterId,
          skipErrorHandler: item.generic
        });
        if (pickId !== pickRef.current) return;
        if (item.generic) genericRef.current = detail;
        else recipeRef.current = detail;
      }
      const picked = await renderOption(item, detail, {
        clusterId,
        source: item.generic ? formModelSource() : undefined
      });
      if (pickId !== pickRef.current) {
        return;
      }
      selectionRef.current = picked.selection;
      await applyRendered(picked.rendered, clusterId, item.variant, picked.fit);
    } catch {
      if (pickId === pickRef.current) {
        setRecipeConfig((state) => ({ ...state, loading: false }));
      }
    }
  };

  const handleRecipeApply = async ({
    recipeId: appliedRecipeId,
    rendered,
    clusterId,
    fit,
    selection,
    variant,
    adjusted
  }: RecipeApplied) => {
    if (
      !variant ||
      !clusterId ||
      clusterId !== form.current?.getFieldValue('cluster_id')
    ) {
      return;
    }
    // A configuration picked by hand outranks a pick still on its way; the
    // one the drawer was opened with no longer holds on a cluster change.
    const pickId = ++pickRef.current;
    preferredRef.current = undefined;
    selectionRef.current = selection;
    const value = optionKey(appliedRecipeId, variant.name);
    if (
      !optionsRef.current.some(
        (o) => optionKey(o.recipeId, o.variant.name) === value
      )
    ) {
      optionsRef.current = [
        ...optionsRef.current,
        {
          recipeId: appliedRecipeId,
          variant,
          fit: {
            name: variant.name,
            fit: fit || 'incompatible'
          } as RecipeVariantFit,
          generic: selection.generic
        }
      ];
    }
    await applyRendered(rendered, clusterId, variant, fit, adjusted);
    if (pickId === pickRef.current) setPicker({ open: false });
  };

  const warnIfNoCompatibleGPUs = () => {
    if (!noCompatibleGPUs()) {
      return false;
    }
    cancelEvaluate();
    clearCacheFormValues();
    setWarningStatus({
      show: true,
      type: 'warning',
      message: intl.formatMessage({ id: 'models.catalog.nogpus.tips' })
    });
    return true;
  };

  const cancelClusterRequest = () => {
    const request = clusterRequestRef.current;
    clusterRequestRef.current = null;
    request?.gpuOptionsController.abort();
    // A pick on its way lands nowhere.
    pickRef.current += 1;
    setClusterLoading(false);
  };

  /**
   * Prepare a cluster: its GPUs, its backend options, whose default
   * parameters what is applied merges, then the recipe's configuration for
   * it. Changing the cluster again, or closing, discards what is on its way.
   */
  const handleOnClusterChange = async (clusterId: number) => {
    if (!open || !current) return;

    cancelClusterRequest();
    cancelEvaluate();
    clearCacheFormValues();
    setWarningStatus({ show: false, title: '', message: [] });
    const request: ClusterRequest = {
      clusterId,
      gpuOptionsController: new AbortController(),
      ready: false,
      noCompatibleGPUs: false,
      backendOptions: []
    };
    const isCurrent = () =>
      clusterRequestRef.current === request &&
      form.current?.getFieldValue?.('cluster_id') === clusterId;
    clusterRequestRef.current = request;
    setClusterLoading(true);
    setPicker({ open: false });
    setRecipeConfig({ loading: false });
    form.current
      ?.getGPUOptionList?.({
        clusterId,
        signal: request.gpuOptionsController.signal
      })
      ?.catch(() => {});
    try {
      const backendOptions = await form.current?.getBackendOptions?.(
        { cluster_id: clusterId },
        isCurrent
      );
      if (!isCurrent() || backendOptions == null) return;
      request.backendOptions = backendOptions;
      form.current?.setFieldValue(
        'name',
        _.toLower(current.name).replace(/\s/g, '-') || ''
      );
      await pickDefault(request, isCurrent);
    } catch {
      // The cluster stays unready if either lookup fails.
    } finally {
      if (clusterRequestRef.current === request) {
        setClusterLoading(false);
      }
    }
  };

  const handleOk = async (values: FormData) => {
    const data = getCatalogFormValues(form.current, values);
    if (
      blocked ||
      !isSubmissionCurrent() ||
      !isClusterReady() ||
      data.cluster_id !== clusterRequestRef.current?.clusterId ||
      warnIfNoCompatibleGPUs()
    ) {
      onFinishFailed();
      return;
    }
    setLoading(true);
    try {
      await onOk(data);
    } finally {
      setLoading(false);
      submitloadingRef.current = false;
    }
  };

  const handleCancel = () => {
    cancelEvaluate();
    cancelClusterRequest();
    onCancel?.();
  };

  const { blocked, showExtraButton, engineWarning } = deploymentSubmitState(
    warningStatus,
    pdEvaluation
  );

  useEffect(() => {
    getClusterList();
  }, []);

  useEffect(() => {
    if (open) {
      recipeRef.current = undefined;
      genericRef.current = undefined;
      selectionRef.current = undefined;
      optionsRef.current = [];
      preferredRef.current = props.preferredVariant;
      // The form seeds the cluster as it mounts; one it kept from before the
      // drawer last closed is prepared here.
      const clusterId = form.current?.getFieldValue?.('cluster_id');
      if (clusterId != null && !clusterRequestRef.current) {
        handleOnClusterChange(clusterId);
      }
    }
    return () => {
      cancelClusterRequest();
      cancelEvaluate();
      clearCacheFormValues();
      onFinishFailed();
      legacy.current = [];
      appliedFields.current = [];
      setIsGGUF(false);
      setSourceList([]);
      setPicker({ open: false });
      setRecipeConfig({ loading: false });
      setPDEvaluation(null);
      setWarningStatus({
        show: false,
        title: '',
        message: []
      });
    };
  }, [open, current]);

  return (
    <GSDrawer
      title={title}
      open={open}
      onClose={handleCancel}
      destroyOnHidden={true}
      closeIcon={false}
      mask={{
        closable: false
      }}
      keyboard={false}
      styles={{
        wrapper: { width: width }
      }}
      footer={false}
    >
      <CatalogFormContext.Provider
        value={{
          sizeOptions: EMPTY_SIZE_OPTIONS,
          quantizationOptions: EMPTY_QUANTIZATION_OPTIONS,
          recipeConfig: recipeConfig,
          onRecipeSelect: handleRecipeSelect,
          onRecipeConfigChange: legacy.current.length
            ? undefined
            : () => {
                setPicker({
                  open: true,
                  clusterId: form.current?.getFieldValue?.('cluster_id'),
                  modelSource: formModelSource()
                });
              }
        }}
      >
        <FormWrapper>
          <ColumnWrapper
            styles={{
              container: {
                paddingBlock: 0
              }
            }}
            footer={
              <>
                <DeploymentEvaluationPanel
                  pdEvaluation={pdEvaluation}
                  warningStatus={warningStatus}
                  onCloseWarning={
                    blocked || engineWarning
                      ? undefined
                      : () => {
                          setWarningStatus({
                            show: false,
                            message: ''
                          });
                        }
                  }
                />
                <ModalFooter
                  onCancel={handleCancel}
                  onOk={handleSumit}
                  loading={loading || clusterLoading}
                  okBtnProps={{ disabled: blocked || !isClusterReady() }}
                  showOkBtn={!showExtraButton}
                  extra={
                    showExtraButton && (
                      <Button
                        type="primary"
                        loading={loading || clusterLoading}
                        disabled={!isClusterReady()}
                        onClick={handleSubmitAnyway}
                      >
                        {intl.formatMessage({
                          id: engineWarning
                            ? 'models.form.deployAnyway'
                            : 'models.form.submit.anyway'
                        })}
                      </Button>
                    )
                  }
                  style={{
                    padding: '16px 24px 8px',
                    display: 'flex',
                    justifyContent: 'flex-end'
                  }}
                ></ModalFooter>
              </>
            }
          >
            <>
              <DataForm
                open={open}
                fields={EMPTY_FIELDS}
                source={source}
                action={action}
                onEvaluationDirty={() => {
                  if (isClusterReady() && !noCompatibleGPUs()) {
                    invalidateEvaluation();
                  }
                }}
                onPDEvaluationChange={setPDEvaluation}
                onOk={handleOk}
                onFinishFailed={onFinishFailed}
                ref={form}
                isGGUF={isGGUF}
                formKey={DeployFormKeyMap.CATALOG}
                sourceDisable={!recipeConfig.manual}
                sourceList={recipeConfig.manual ? sourceOptions : sourceList}
                onSourceChange={() =>
                  form.current?.setFieldsValue(EMPTY_CHECKPOINT)
                }
                clusterList={clusterList}
                onClusterChange={handleOnClusterChange}
                onBackendChange={handleBackendChange}
                onValuesChange={onValuesChange}
                clearCacheFormValues={clearCacheFormValues}
              ></DataForm>
            </>
          </ColumnWrapper>
        </FormWrapper>
      </CatalogFormContext.Provider>
      {picker.open && recipeId && (
        <RecipePicker
          open={picker.open}
          recipeId={recipeId}
          clusterId={picker.clusterId}
          modelSource={picker.modelSource}
          current={selectionRef.current}
          onCancel={() => setPicker({ open: false })}
          onApply={handleRecipeApply}
        />
      )}
    </GSDrawer>
  );
};

export default AddModal;
