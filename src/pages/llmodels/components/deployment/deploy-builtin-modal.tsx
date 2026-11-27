import { PageActionType } from '@/config/types';
import { ClusterStatusValueMap } from '@/pages/cluster-management/config';
import { ColumnWrapper, GSDrawer, ModalFooter } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, message } from 'antd';
import _ from 'lodash';
import React, { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { queryRecipe } from '../../apis/recipes';
import {
  DeployFormKeyMap,
  mergeBackendParameters,
  sourceOptions
} from '../../config';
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
  RecipeVariant,
  RecipeVariantFit,
  optionKey,
  renderNotices
} from '../../config/recipes';
import {
  CatalogItem,
  FormData,
  ListItem,
  SourceType
} from '../../config/types';
import { backendOptionsMap } from '../../constants/backend-parameters';
import DataForm from '../../forms';
import { useCheckCompatibility } from '../../hooks';
import useFormInitialValues from '../../hooks/use-form-initial-values';
import { generateGPUIds } from '../../utils';
import CompatibilityAlert from '../compatible-alert';
import { enterRecipeGroup, leaveRecipeGroup } from '../recipe/apply-roles';
import {
  loadGenericOptions,
  pickDefault as pickRecipeDefault,
  renderOption
} from '../recipe/pick-default';
import RecipePicker, {
  RecipeApplied,
  RecipeSelection
} from '../recipe/recipe-picker';
import { getCatalogFormValues } from './catalog-form-values';
import DeploymentEvaluationPanel, {
  type PDEvaluationState
} from './evaluation-panel';
import { resolveRuntimeChoice } from './runtime-choice';

// Stable empty defaults: inline `[]` literals would be a new reference on every
// render, invalidating the context value and the form's `fields` prop.
const EMPTY_SIZE_OPTIONS: Global.BaseOption<number>[] = [];
const EMPTY_QUANTIZATION_OPTIONS: Global.BaseOption<string>[] = [];
const EMPTY_FIELDS: string[] = [];

type AddModalProps = {
  title: string;
  action: PageActionType;
  open: boolean;
  data?: ListItem;
  source: SourceType;
  width?: string | number;
  current?: CatalogItem;
  // A configuration of its recipe to start from instead of the best one.
  preferredVariant?: string;
  onOk: (values: FormData) => void | Promise<void>;
  onCancel: () => void;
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
    handleDoEvalute,
    cancelEvaluate,
    clearCacheFormValues,
    submitAnyway,
    handleOnValuesChange,
    warningStatus
  } = useCheckCompatibility();
  const { getClusterList, getWorkerList, clusterList } = useFormInitialValues();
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
  const recipeRef = useRef<RecipeDetail>();
  const genericRef = useRef<RecipeDetail>();
  const selectionRef = useRef<RecipeSelection>();
  // The configurations the field offers on the cluster.
  const optionsRef = useRef<RecipeOptionItem[]>([]);
  // The configuration the drawer was opened with, until another is picked.
  const preferredRef = useRef<string>();
  // Only the newest pick may land: a slower one would configure a cluster the
  // user has already left.
  const pickRef = useRef(0);
  // Opening the drawer sets the cluster twice (here and in the form); one
  // pick per cluster is enough.
  const pickingClusterRef = useRef<number>();
  const noCompatibleGPUsRef = useRef<boolean>(false);
  const backendOptionsCache = useRef<any>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [pdEvaluation, setPDEvaluation] = useState<PDEvaluationState | null>(
    null
  );
  const submitloadingRef = useRef<boolean>(false);
  const recipeId = current?.recipe_id || undefined;

  const handleSumit = () => {
    if (submitloadingRef.current) {
      return;
    }
    submitloadingRef.current = true;
    form.current?.submit?.();
  };

  const handleSubmitAnyway = async () => {
    if (noCompatibleGPUsRef.current) {
      message.error(intl.formatMessage({ id: 'models.catalog.nogpus.tips' }));
      return;
    }
    submitAnyway.current = true;
    handleSumit();
  };

  const onFinishFailed = () => {
    submitloadingRef.current = false;
  };

  const generateSubmitData = (formData: FormData) => {
    const gpuSelector = generateGPUIds(formData);
    return getCatalogFormValues(form.current, {
      ..._.omit(formData, ['scheduleType', 'manualGpuMode', 'pdMode']),
      ...gpuSelector
    });
  };

  const handleCheckCompatibility = async (formData: FormData) => {
    // no compatible gpus, do nothing
    if (noCompatibleGPUsRef.current) {
      return;
    }
    handleDoEvalute(formData);
  };

  const handleCheckFormData = () => {
    const values = form.current?.getFieldsValue();
    const allValues = generateSubmitData(values);
    handleCheckCompatibility(allValues);
  };

  const onValuesChange = async (changedValues: any, allValues: any) => {
    const data = getCatalogFormValues(form.current, allValues);

    // no compatible gpus, do nothing
    if (noCompatibleGPUsRef.current) {
      return;
    }
    handleOnValuesChange?.({
      changedValues,
      allValues: data,
      source: props.source
    });
  };

  const handleBackendChange = (backend: string) => {
    const defaultBackendParameters =
      backendOptionsCache.current?.find((item: any) => item.value === backend)
        ?.default_backend_param || [];

    form.current?.setFieldsValue({
      backend_parameters: mergeBackendParameters(
        defaultBackendParameters,
        form.current?.getFieldValue('backend_parameters') || []
      )
    });

    handleCheckFormData();
  };

  const initClusterId = (): number | undefined => {
    // When a platform admin has targeted an org via the create-scope picker,
    // seed the cluster from that org's own clusters so the initial selection
    // matches the (org-filtered) dropdown the form renders.
    const scopeOrgId = form.current?.getFieldValue?.('organization_id');
    const scopedList =
      scopeOrgId == null
        ? clusterList
        : clusterList?.filter((item) => item.owner_principal_id === scopeOrgId);

    const defaultCluster = scopedList?.find((item) => item.is_default);
    if (defaultCluster) {
      return defaultCluster.value;
    }
    return (
      scopedList?.find((item) => item.state === ClusterStatusValueMap.Ready)
        ?.value || scopedList?.[0]?.value
    );
  };

  /** Fill the form from a rendered configuration, its checkpoint included. */
  const applyRendered = async (
    rendered: RecipeRenderResult,
    clusterId: number,
    variant: RecipeVariant,
    fit?: RecipeFit,
    adjusted = false
  ) => {
    if (form.current) {
      await leaveRecipeGroup(form.current, rendered.fields || {});
    }
    // The roles are the group's, set up apart from the model-level fields.
    const { image_name, run_command, ...fields } = _.omit(
      rendered.fields || {},
      ['roles', 'disaggregation']
    );
    const defaultBackendParams =
      backendOptionsCache.current?.find(
        (item: any) => item.value === rendered.backend
      )?.default_backend_param || [];

    form.current?.applyCatalogSpec({
      ...rendered.model_source,
      ...fields,
      backend: rendered.backend,
      backend_parameters: mergeBackendParameters(
        defaultBackendParams,
        rendered.backend_parameters
      ),
      env: rendered.env,
      ...(rendered.distributed_inference_across_workers != null
        ? {
            distributed_inference_across_workers:
              rendered.distributed_inference_across_workers
          }
        : {}),
      categories:
        rendered.categories?.[0] || _.get(current, 'categories.0', null),
      cluster_id: clusterId,
      meta: { recipe: rendered.recipe }
    });
    form.current?.applyRuntimeChoice(
      resolveRuntimeChoice({
        image_name,
        run_command,
        backend_version: rendered.backend_version
      })
    );
    if (form.current) {
      await enterRecipeGroup(form.current, rendered.fields || {});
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

  /**
   * Evaluate the recipe on the cluster and apply its first configuration that
   * deploys, on the best-ranked backend. With none deployable nothing is
   * applied: the field says so, and the picker still shows why each does not.
   */
  const pickDefault = async (clusterId: number) => {
    if (pickingClusterRef.current === clusterId) {
      return;
    }
    pickingClusterRef.current = clusterId;
    const pickId = ++pickRef.current;
    if (!recipeId) {
      noCompatibleGPUsRef.current = true;
      setRecipeConfig({ loading: false });
      return;
    }
    setRecipeConfig((state) => ({ ...state, loading: true }));
    try {
      const detail = recipeRef.current || (await queryRecipe(recipeId));
      recipeRef.current = detail;
      const { picked, unfit, options } = await pickRecipeDefault(
        recipeId,
        detail,
        { clusterId, preferred: preferredRef.current }
      );
      if (pickId !== pickRef.current) {
        return;
      }
      optionsRef.current = options;
      if (!picked) {
        noCompatibleGPUsRef.current = true;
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
      noCompatibleGPUsRef.current = false;
      selectionRef.current = picked.selection;
      await applyRendered(
        picked.rendered,
        clusterId,
        picked.variant,
        picked.fit
      );
      // The configurations for any model deploy the checkpoint applied.
      const generic = await loadGenericOptions(
        clusterId,
        picked.rendered.model_source as RecipeModelSource
      );
      if (pickId !== pickRef.current || !generic.options.length) {
        return;
      }
      genericRef.current = generic.detail;
      optionsRef.current = [...options, ...generic.options];
      setRecipeConfig((state) => ({ ...state, options: optionsRef.current }));
    } catch {
      if (pickId === pickRef.current) {
        setRecipeConfig({ loading: false });
      }
    } finally {
      if (pickId === pickRef.current) {
        pickingClusterRef.current = undefined;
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
    const detail = item.generic ? genericRef.current : recipeRef.current;
    const clusterId = form.current?.getFieldValue?.('cluster_id');
    if (!detail || !clusterId) {
      return;
    }
    const pickId = ++pickRef.current;
    preferredRef.current = undefined;
    setRecipeConfig((state) => ({ ...state, loading: true }));
    try {
      const picked = await renderOption(item, detail, {
        clusterId,
        source: item.generic ? formModelSource() : undefined
      });
      if (pickId !== pickRef.current) {
        return;
      }
      selectionRef.current = picked.selection;
      noCompatibleGPUsRef.current = false;
      await applyRendered(picked.rendered, clusterId, item.variant, picked.fit);
    } catch {
      if (pickId === pickRef.current) {
        setRecipeConfig((state) => ({ ...state, loading: false }));
      }
    }
  };

  const handleRecipeApply = ({
    recipeId: appliedRecipeId,
    rendered,
    clusterId,
    fit,
    selection,
    variant,
    adjusted
  }: RecipeApplied) => {
    setPicker({ open: false });
    if (!variant || !clusterId) {
      return;
    }
    // A configuration picked by hand outranks a pick still on its way; the
    // one the drawer was opened with no longer holds on a cluster change.
    pickRef.current += 1;
    preferredRef.current = undefined;
    pickingClusterRef.current = undefined;
    selectionRef.current = selection;
    noCompatibleGPUsRef.current = false;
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
    applyRendered(rendered, clusterId, variant, fit, adjusted);
  };

  const handleOnClusterChange = async (clusterId: number) => {
    await pickDefault(clusterId);
  };

  const handleOk = async (values: FormData) => {
    const data = getCatalogFormValues(form.current, values);
    setLoading(true);
    try {
      await onOk(data);
    } finally {
      setLoading(false);
      submitloadingRef.current = false;
    }
  };

  const handleCancel = () => {
    onCancel?.();
    pickRef.current += 1;
  };

  const init = async () => {
    const clusterId = initClusterId();
    // No cluster available for the current scope (zero clusters, or none
    // owned by the picked org). Leave the form's cluster field empty and
    // skip downstream fetches — the user resolves it by picking an org
    // that owns clusters, which triggers the scope-change re-pick in the
    // basic form.
    if (!clusterId) return;

    form.current?.setFieldValue(
      'name',
      _.toLower(current?.name).replace(/\s/g, '-') || ''
    );
    // The GPU options don't depend on the backend options, so start that
    // request before awaiting instead of queueing it behind two round trips.
    form.current?.getGPUOptionList?.({
      clusterId: clusterId
    });
    backendOptionsCache.current = await form.current?.getBackendOptions?.({
      cluster_id: clusterId
    });
    pickDefault(clusterId);
  };

  const showExtraButton =
    (warningStatus.show &&
      warningStatus.type !== 'success' &&
      warningStatus.type !== 'transition') ||
    (Boolean(pdEvaluation?.visible) &&
      (pdEvaluation?.severity === 'warning' ||
        pdEvaluation?.severity === 'error'));

  useEffect(() => {
    getClusterList();
    getWorkerList();
  }, []);

  useEffect(() => {
    if (open) {
      recipeRef.current = undefined;
      genericRef.current = undefined;
      selectionRef.current = undefined;
      optionsRef.current = [];
      preferredRef.current = props.preferredVariant;
      setTimeout(() => {
        init();
      }, 100);
    }
    return () => {
      pickRef.current += 1;
      pickingClusterRef.current = undefined;
      cancelEvaluate();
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
          onRecipeConfigChange: () => {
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
                  onCloseWarning={() => {
                    setWarningStatus({
                      show: false,
                      message: ''
                    });
                  }}
                />
                <ModalFooter
                  onCancel={handleCancel}
                  onOk={handleSumit}
                  loading={loading}
                  showOkBtn={!showExtraButton}
                  extra={
                    showExtraButton && (
                      <Button type="primary" onClick={handleSubmitAnyway}>
                        {intl.formatMessage({
                          id: 'models.form.submit.anyway'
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
                fields={EMPTY_FIELDS}
                source={source}
                action={action}
                onPDEvaluationChange={setPDEvaluation}
                onOk={handleOk}
                onFinishFailed={onFinishFailed}
                ref={form}
                isGGUF={isGGUF}
                formKey={DeployFormKeyMap.CATALOG}
                sourceDisable={true}
                sourceList={sourceList}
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
