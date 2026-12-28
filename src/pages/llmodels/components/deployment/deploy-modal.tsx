import { getRequestId } from '@/atoms/models';
import { PageActionType } from '@/config/types';
import { ClusterStatusValueMap } from '@/pages/cluster-management/config';
import {
  ColumnWrapper,
  GSDrawer,
  ModalFooter,
  useDeferredRequest
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Button } from 'antd';
import _ from 'lodash';
import { FC, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import {
  defaultFormValues,
  DeployFormKeyMap,
  mergeBackendParameters,
  modelSourceMap
} from '../../config';
import { ClusterOption, FormData, SourceType } from '../../config/types';
import { backendOptionsMap } from '../../constants/backend-parameters';
import DataForm from '../../forms';
import { useCheckCompatibility, useSelectModel } from '../../hooks';
import useCheckBackend from '../../hooks/use-check-backend';
import {
  deploymentSubmitState,
  type EvaluationChangeOptions
} from '../../utils/model-evaluation';
import HFModelFile from '../model-source/hf-model-file';
import ModelCard from '../model-source/model-card';
import SearchModel from '../model-source/search-model';
import Separator from '../separator';
import TitleWrapper from '../title-wrapper';
import {
  hasUserEditedBackendParams,
  isPDEnabled,
  prepareEvaluationValuesForDefaultParams,
  resolveAutoSeededBackendParams,
  shouldRequestServerDefaultBackendParams
} from './default-backend-parameters';
import DeploymentEvaluationPanel, {
  type PDEvaluationState
} from './evaluation-panel';
import { resolveRuntimeChoice } from './runtime-choice';

const pickFieldsFromSpec = [
  'meta',
  'backend',
  'backend_version',
  'image_name',
  'run_command',
  'backend_parameters',
  'env'
];
const dropFieldsFromForm = [
  'name',
  'huggingface_filename',
  'model_scope_file_path',
  'model_scope_model_id',
  'huggingface_repo_id',
  'backend'
];
const resetFields = ['worker_selector', 'gpu_selector', 'env'];

const ModalFooterStyle = {
  padding: '16px 24px 8px',
  display: 'flex',
  justifyContent: 'flex-end'
};

const Container = styled.div`
  display: flex;
  height: 100%;
`;

const ColWrapper = styled.div`
  display: flex;
  flex: 1;
  max-width: 33.33%;
`;

const FormWrapper = styled.div`
  display: flex;
  flex: 1;
  maxwidth: 100%;
`;

type AddModalProps = {
  title: string;
  action: PageActionType;
  open: boolean;
  source: SourceType;
  isGGUF?: boolean;
  width?: string | number;
  initialValues?: any;
  deploymentType?: 'modelList' | 'modelFiles';
  clusterList: ClusterOption[];
  onOk: (values: FormData) => void;
  onCancel: () => void;
};

type EvaluateProccessType = 'model' | 'file' | 'form';

const EvaluateProccess: Record<string, EvaluateProccessType> = {
  model: 'model',
  file: 'file',
  form: 'form'
};

const AddModal: FC<AddModalProps> = (props) => {
  const {
    title,
    open,
    onOk,
    onCancel,
    source,
    action,
    width = 600,
    deploymentType = 'modelList',
    initialValues,
    isGGUF: isGGUFProp,
    clusterList
  } = props || {};
  const SEARCH_SOURCE = [
    modelSourceMap.huggingface_value,
    modelSourceMap.modelscope_value
  ];

  const { checkOnlyAscendNPU } = useCheckBackend();
  const {
    setWarningStatus,
    handleBackendChangeBefore,
    cancelEvaluate,
    invalidateEvaluation,
    unlockWarningStatus,
    handleOnValuesChange: handleOnValuesChangeBefore,
    clearCacheFormValues,
    warningStatus,
    beginSubmission,
    isSubmissionCurrent
  } = useCheckCompatibility();
  const { onSelectModel } = useSelectModel({ gpuOptions: [] });
  const form = useRef<any>({});
  const intl = useIntl();
  const [selectedModel, setSelectedModel] = useState<any>({});
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [isGGUF, setIsGGUF] = useState<boolean>(false);
  const modelFileRef = useRef<any>(null);
  const evaluateStateRef = useRef<{
    state: EvaluateProccessType;
    requestModelId: number;
  }>({
    state: 'form',
    requestModelId: 0
  });
  const requestModelIdRef = useRef<number>(0);
  const openSessionIdRef = useRef<number>(0);
  const currentSelectedModel = useRef<any>({});
  const flatBackendOptionsRef = useRef<any[]>([]);
  const userEditedBackendParamsRef = useRef<boolean>(false);
  const seededBackendParamsRef = useRef<string[]>([]);
  const baseBackendParamsRef = useRef<string[]>([]);
  const seededEnvRef = useRef<Record<string, any>>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [pdEvaluation, setPDEvaluation] = useState<PDEvaluationState | null>(
    null
  );
  const submitloadingRef = useRef<boolean>(false);

  const { run: fetchModelFiles } = useDeferredRequest(
    () => modelFileRef.current?.fetchModelFiles?.(),
    100
  );

  const updateSelectedModel = (model: any) => {
    currentSelectedModel.current = model;
    setSelectedModel(model);
  };

  /**
   * Update the request model id to distinguish
   * the evaluate request.
   */
  const updateRequestModelId = () => {
    requestModelIdRef.current += 1;
    return requestModelIdRef.current;
  };

  /**
   *
   * @param state target to distinguish the evaluate state, current evaluate state
   *              can be 'model', 'file' or 'form'.
   */
  const setEvaluteState = (state: {
    state: EvaluateProccessType;
    requestModelId: number;
  }) => {
    evaluateStateRef.current = state;
  };

  const handleOnValuesChange = async (data: {
    changedValues: any;
    allValues: any;
    source: SourceType;
    forceRefreshDefaults?: boolean;
    options?: EvaluationChangeOptions;
  }) => {
    if (
      data.options?.policyChanged &&
      evaluateStateRef.current.state === EvaluateProccess.model
    ) {
      // The selected model will be evaluated with the current policy once
      // search supplies its defaults. Only user edits supersede those defaults.
      invalidateEvaluation();
      return;
    }
    const requestModelId = updateRequestModelId();
    setEvaluteState({
      state: EvaluateProccess.form,
      requestModelId
    });

    const { changedValues = {}, allValues = {}, forceRefreshDefaults } = data;
    if (
      hasUserEditedBackendParams({
        changedValues,
        allValues,
        seededBackendParams: seededBackendParamsRef.current,
        forceRefresh: forceRefreshDefaults
      })
    ) {
      userEditedBackendParamsRef.current = true;
      seededBackendParamsRef.current = [];
    }

    const requestDefaults = shouldRequestServerDefaultBackendParams({
      changedValues,
      allValues,
      userEditedBackendParams: userEditedBackendParamsRef.current,
      seededBackendParams: seededBackendParamsRef.current,
      forceRefresh: forceRefreshDefaults
    });

    const evaluateRes = await handleOnValuesChangeBefore({
      changedValues,
      allValues: prepareEvaluationValuesForDefaultParams(
        allValues,
        requestDefaults
      ),
      source: data.source,
      options: data.options,
      // Reapply server defaults only if the current form still accepts them.
      onRetry: () =>
        handleOnValuesChange({
          ...data,
          allValues: getEvaluationValues(),
          options: undefined
        })
    });

    if (
      requestDefaults &&
      evaluateRes &&
      !evaluateRes.error &&
      !userEditedBackendParamsRef.current &&
      requestModelId === requestModelIdRef.current
    ) {
      const latestAllValues = form.current?.form?.getFieldsValue?.() || {};
      if (isPDEnabled(latestAllValues)) {
        return;
      }
      const currentParams =
        form.current?.getFieldValue?.('backend_parameters') || [];
      if (!_.isEqual(currentParams, seededBackendParamsRef.current)) {
        userEditedBackendParamsRef.current = true;
        seededBackendParamsRef.current = [];
        return;
      }
      const nextParams = resolveAutoSeededBackendParams({
        evaluateResult: evaluateRes,
        fallbackParams: baseBackendParamsRef.current
      });
      if (!_.isEqual(currentParams, nextParams)) {
        form.current?.setFieldValue?.('backend_parameters', nextParams);
      }
      seededBackendParamsRef.current = [...nextParams];
    }
  };

  const getDefaultSpec = (item: any) => {
    const defaultSpec = _.pick(
      item.evaluateResult?.default_spec,
      pickFieldsFromSpec
    );

    return defaultSpec;
  };

  const getCategory = (item: any) => {
    const categories = item.evaluateResult?.default_spec?.categories || [];
    if (Array.isArray(categories)) {
      return categories?.[0] || null;
    }
    return categories || null;
  };

  const getEvaluationValues = () =>
    form.current?.getEvaluationValues?.() ??
    form.current?.form?.getFieldsValue?.();

  const { run: onClickModel } = useDeferredRequest(
    async (requestId: number) => {
      if (requestId !== requestModelIdRef.current) return;
      const allValues = getEvaluationValues();

      await handleOnValuesChange({
        changedValues: {},
        allValues: allValues,
        source: props.source
      });
    },
    100
  );

  const { run: onSelectFile } = useDeferredRequest(
    async (item: any, modelInfo: any, requestId: number) => {
      if (requestId !== requestModelIdRef.current) return;
      unlockWarningStatus();

      const requestModelId = updateRequestModelId();
      setEvaluteState({
        state: EvaluateProccess.file,
        requestModelId
      });

      const allValues = getEvaluationValues() || {};
      const requestDefaults = shouldRequestServerDefaultBackendParams({
        changedValues: {},
        allValues,
        userEditedBackendParams: userEditedBackendParamsRef.current,
        seededBackendParams: seededBackendParamsRef.current,
        forceRefresh: true
      });

      const evaluateRes = await handleOnValuesChangeBefore?.({
        changedValues: {},
        allValues: prepareEvaluationValuesForDefaultParams(
          allValues,
          requestDefaults
        ),
        source: props.source,
        onRetry: () => onSelectFile(item, modelInfo, requestModelId)
      });

      // for cancel evaluate request case or stale session
      if (!evaluateRes || requestModelId !== requestModelIdRef.current) {
        return;
      }

      const defaultSpec = getDefaultSpec({
        evaluateResult: evaluateRes
      });

      /**
       * do not reset backend_parameters when select a model file
       */
      const latestAllValues = form.current?.form?.getFieldsValue?.() || {};
      const formValues =
        form.current?.getFieldsValue?.(pickFieldsFromSpec) || {};
      const defaultRuntime =
        !defaultSpec.backend || defaultSpec.backend === modelInfo.backend
          ? defaultSpec
          : {};
      const selectedRuntime =
        formValues.backend === modelInfo.backend ? formValues : {};
      const runtimeChoice = resolveRuntimeChoice(
        selectedRuntime,
        defaultRuntime
      );

      const currentParams = formValues.backend_parameters || [];
      const userModifiedInFlight =
        !isPDEnabled(latestAllValues) &&
        !_.isEqual(currentParams, seededBackendParamsRef.current);
      if (userModifiedInFlight) {
        userEditedBackendParamsRef.current = true;
        seededBackendParamsRef.current = [];
      }

      const canApplyAutoParams =
        requestDefaults &&
        !evaluateRes.error &&
        !isPDEnabled(latestAllValues) &&
        !userEditedBackendParamsRef.current &&
        currentParams.length === 0;
      const nextBackendParams = canApplyAutoParams
        ? resolveAutoSeededBackendParams({
            evaluateResult: evaluateRes,
            fallbackParams: baseBackendParamsRef.current
          })
        : currentParams;

      form.current?.setFieldsValue?.({
        ..._.omit(modelInfo, ['name']),
        huggingface_filename: item.fakeName,
        model_scope_file_path: item.fakeName,
        backend_parameters: nextBackendParams,
        env: formValues.env || defaultSpec.env,
        categories: getCategory(item)
      });
      if (canApplyAutoParams) {
        seededBackendParamsRef.current = [...nextBackendParams];
      }
      if (!formValues.env && defaultSpec.env) {
        seededEnvRef.current = { ...defaultSpec.env };
      }
      form.current?.applyRuntimeChoice?.(runtimeChoice);
      form.current?.setFieldValue?.('meta', defaultSpec.meta);
    },
    100
  );

  const handleSelectModelFile = async (
    item: any,
    options: { requestModelId: number; manual?: boolean }
  ) => {
    const { requestModelId } = options || {};
    if (requestModelId !== getRequestId()) {
      return;
    }

    const modelInfo = onSelectModel(selectedModel, {
      source: props.source,
      defaultBackend: form.current?.getFieldValue?.('backend'),
      flatBackendOptions: flatBackendOptionsRef.current
    });

    const currentAllValues = form.current?.form?.getFieldsValue?.() || {};
    if (!isPDEnabled(currentAllValues)) {
      userEditedBackendParamsRef.current = false;
      baseBackendParamsRef.current = [];
      seededBackendParamsRef.current = [];
      seededEnvRef.current = { ...(modelInfo.env || {}) };
    }

    form.current?.setFieldsValue?.({
      ..._.omit(modelInfo, ['name']),
      huggingface_filename: item.fakeName,
      model_scope_file_path: item.fakeName,
      backend_parameters: [],
      backend: modelInfo.backend,
      env: {
        ...modelInfo.env
      },
      categories: getCategory(item)
    });
    form.current?.applyRuntimeChoice?.({
      backend_version: null,
      image_name: null,
      run_command: null
    });

    // evaluate the form data when select a model file
    // TODO: reset backend related fields when select a GGUF file
    if (item.fakeName) {
      invalidateEvaluation();
      onSelectFile(item, modelInfo, updateRequestModelId());
    }
  };

  const beginModelSelection = () => {
    modelFileRef.current?.cancelRequest();
    unlockWarningStatus();
    // Revoke the previous result before the deferred placement check starts.
    invalidateEvaluation();
  };

  const generateNameValue = (
    item: any,
    modelName: string,
    manual?: boolean
  ) => {
    if (item.name === currentSelectedModel.current.name) {
      return manual
        ? modelName
        : form.current?.getFieldValue?.('name') || modelName;
    }
    return modelName;
  };

  const currentModelDuringEvaluate = (item: any) => {
    return (
      evaluateStateRef.current.state === EvaluateProccess.form &&
      item.name === currentSelectedModel.current.name
    );
  };

  const handleOnSelectModel = async (item: any, manual?: boolean) => {
    if (
      _.isEmpty(item) ||
      (item.isGGUF === selectedModel.isGGUF && item.name === selectedModel.name) // --- because sometimes has the same model name with different isGGUF value
    ) {
      return;
    }
    beginModelSelection();
    setIsGGUF(item.isGGUF);
    setEvaluteState({
      state: EvaluateProccess.model,
      requestModelId: updateRequestModelId()
    });

    // TODO
    form.current?.resetFields(resetFields);
    const modelInfo = onSelectModel(item, {
      source: props.source,
      flatBackendOptions: flatBackendOptionsRef.current
    });
    userEditedBackendParamsRef.current = false;
    baseBackendParamsRef.current = [...(modelInfo.backend_parameters || [])];
    seededBackendParamsRef.current = [...(modelInfo.backend_parameters || [])];
    seededEnvRef.current = { ...(modelInfo.env || {}) };
    form.current?.setFieldsValue?.({
      ...defaultFormValues,
      ...modelInfo,
      env: {
        ...modelInfo.env
      },
      backend_parameters: [...modelInfo.backend_parameters],
      name: generateNameValue(item, modelInfo.name, manual),
      categories: getCategory(item)
    });
    form.current?.applyRuntimeChoice?.({
      backend_version: null,
      image_name: null,
      run_command: null
    });

    updateSelectedModel(item);

    if (item.isGGUF) {
      fetchModelFiles();
    }
  };

  const handleOnSelectModelAfterEvaluate = (item: any, manual?: boolean) => {
    if (currentModelDuringEvaluate(item)) {
      return;
    }

    if (manual) {
      form.current?.resetFields(resetFields);
    }
    // If the item is empty
    setIsGGUF(item.isGGUF);
    updateSelectedModel(item);
    setEvaluteState({
      state: EvaluateProccess.model,
      requestModelId: updateRequestModelId()
    });
    beginModelSelection();
    const modelInfo = onSelectModel(item, {
      source: props.source,
      flatBackendOptions: flatBackendOptionsRef.current
    });

    if (
      evaluateStateRef.current.state === EvaluateProccess.model &&
      item.evaluated
    ) {
      const defaultSpec = getDefaultSpec(item);
      const currentValues = form.current?.form?.getFieldsValue?.() || {};
      const previousValues = manual
        ? { ...defaultFormValues }
        : _.omit(currentValues, [...dropFieldsFromForm]);
      const selectedRuntime =
        !manual && currentValues.backend === modelInfo.backend
          ? currentValues
          : {};
      const defaultRuntime =
        !defaultSpec.backend || defaultSpec.backend === modelInfo.backend
          ? defaultSpec
          : {};
      const runtimeChoice = resolveRuntimeChoice(
        selectedRuntime,
        defaultRuntime
      );
      const newFormValues = {
        ...previousValues,
        ...defaultSpec,
        ...modelInfo,
        env: {
          ...modelInfo.env,
          ...defaultSpec.env
        },
        backend_parameters: mergeBackendParameters(
          modelInfo.backend_parameters,
          defaultSpec.backend_parameters
        ),
        name: generateNameValue(item, modelInfo.name, manual),
        categories: getCategory(item)
      };

      form.current?.setFieldsValue?.(
        _.omit(newFormValues, Object.keys(runtimeChoice))
      );
      form.current?.applyRuntimeChoice?.(runtimeChoice);
      form.current?.setFieldValue?.('meta', defaultSpec.meta);
      userEditedBackendParamsRef.current = false;
      baseBackendParamsRef.current = [...(modelInfo.backend_parameters || [])];
      seededBackendParamsRef.current = [
        ...(newFormValues.backend_parameters || [])
      ];
      seededEnvRef.current = { ...newFormValues.env };

      onClickModel(requestModelIdRef.current);
    }
  };

  const handleOnOk = async (allValues: FormData) => {
    if (blocked || !isSubmissionCurrent()) {
      onFinishFailed();
      return;
    }
    setLoading(true);
    try {
      await onOk(allValues);
    } finally {
      setLoading(false);
      submitloadingRef.current = false;
    }
  };

  const handleSumit = () => {
    if (blocked || submitloadingRef.current) {
      return;
    }
    beginSubmission();
    submitloadingRef.current = true;
    // Visible from the click, not from the request: `submit()` validates first,
    // and on a PD form that is a large tree of conditional fields. Leaving the
    // button idle until the request starts reads as the click not having
    // registered — the reason to press Save again.
    setLoading(true);
    form.current?.submit?.();
  };

  const handleSetIsGGUF = async (flag: boolean) => {
    setIsGGUF(flag);
  };

  const onFinishFailed = () => {
    // Validation rejected, so no request will run to clear the spinner.
    submitloadingRef.current = false;
    setLoading(false);
  };

  const handleBackendChange = async (backend: string) => {
    const data = getEvaluationValues();
    if (!isPDEnabled(data)) {
      const selectedBackend = flatBackendOptionsRef.current?.find(
        (item: {
          value: string;
          default_backend_param?: string[];
          default_env?: Record<string, string>;
        }) => item.value === backend
      );
      const baseParams = [...(selectedBackend?.default_backend_param || [])];
      userEditedBackendParamsRef.current = false;
      baseBackendParamsRef.current = baseParams;
      seededBackendParamsRef.current = [...baseParams];
      seededEnvRef.current = { ...(selectedBackend?.default_env || {}) };
    }

    const res = handleBackendChangeBefore(data);
    if (res.show) {
      return;
    }

    // TODO: confirm gguf change backend behavior
    handleOnValuesChange?.({
      changedValues: { backend },
      allValues: data,
      source: props.source,
      forceRefreshDefaults: !isPDEnabled(data)
    });
  };

  const onValuesChange = (
    changedValues: any,
    allValues: any,
    options?: EvaluationChangeOptions
  ) => {
    handleOnValuesChange?.({
      changedValues,
      allValues,
      source: props.source,
      options
    });
  };

  const handleCancel = useMemoizedFn(() => {
    updateRequestModelId();
    cancelEvaluate();
    onCancel?.();
  });

  const initClusterId = () => {
    if (initialValues?.cluster_id) {
      return initialValues.cluster_id;
    }
    // When a platform admin has targeted an org via the create-scope picker,
    // seed the cluster from that org's own clusters so the initial selection
    // matches the (org-filtered) dropdown the form renders.
    const scopeOrgId = form.current?.getFieldValue?.('organization_id');
    const scopedList =
      scopeOrgId == null
        ? clusterList
        : clusterList?.filter((item) => item.owner_principal_id === scopeOrgId);

    // Find default cluster
    const defaultCluster = scopedList?.find((item) => item.is_default);
    if (defaultCluster) {
      return defaultCluster.value;
    }

    const cluster_id =
      scopedList?.find((item) => item.state === ClusterStatusValueMap.Ready)
        ?.value || scopedList?.[0]?.value;

    return cluster_id;
  };

  const handleOnOpen = async (sessionId: number) => {
    await new Promise((resolve) => {
      setTimeout(resolve, 100);
    });
    if (sessionId !== openSessionIdRef.current) {
      return;
    }
    const clusterId = initClusterId();
    const [backendOptions, gpuOptions] = await Promise.all([
      form.current?.getBackendOptions?.({
        cluster_id: clusterId
      }),
      form.current?.getGPUOptionList?.({
        clusterId: clusterId
      })
    ]);
    if (sessionId !== openSessionIdRef.current) {
      return;
    }

    flatBackendOptionsRef.current = backendOptions;

    if (props.deploymentType === 'modelFiles') {
      const initialParams = props.initialValues?.backend_parameters || [];
      userEditedBackendParamsRef.current = initialParams.length > 0;
      baseBackendParamsRef.current = [];
      seededBackendParamsRef.current = [];
      seededEnvRef.current = {};
      // Do not overwrite an already-seeded cluster_id with undefined/null.
      const nextInitialValues =
        props.initialValues?.cluster_id == null
          ? _.omit(props.initialValues, ['cluster_id'])
          : props.initialValues;
      form.current?.form?.setFieldsValue({
        ...nextInitialValues
      });
      form.current?.applyRuntimeChoice?.(
        resolveRuntimeChoice(props.initialValues)
      );
      handleOnValuesChange?.({
        changedValues: {},
        allValues: getEvaluationValues(),
        source: source,
        forceRefreshDefaults: initialParams.length === 0
      });
    } else {
      // Search and editing can finish while the drawer loads its options.
      // Keep the parameters that the selected model was evaluated with.
      if (
        userEditedBackendParamsRef.current ||
        currentSelectedModel.current.evaluated
      ) {
        return;
      }
      const backend = checkOnlyAscendNPU(gpuOptions)
        ? backendOptionsMap.ascendMindie
        : backendOptionsMap.vllm;

      const currentDefaultBackend = backendOptions?.find(
        (item: {
          value: string;
          label: string;
          default_backend_param: string[];
          default_version: string;
          versions: { label: string; value: string }[];
        }) => item.value === backend
      );
      const baseParams = [
        ...(currentDefaultBackend?.default_backend_param || [])
      ];
      userEditedBackendParamsRef.current = false;
      baseBackendParamsRef.current = baseParams;
      seededBackendParamsRef.current = [...baseParams];
      seededEnvRef.current = { ...(currentDefaultBackend?.default_env || {}) };

      form.current?.setFieldsValue?.({
        backend,
        env: {
          ...currentDefaultBackend?.default_env
        },
        default_version: currentDefaultBackend?.default_version,
        backend_parameters: baseParams,
        cluster_id: initClusterId()
      });
    }
  };

  const { blocked, showExtraButton, engineWarning } = deploymentSubmitState(
    warningStatus,
    pdEvaluation
  );

  useEffect(() => {
    if (open) {
      setIsGGUF(isGGUFProp || false);
      openSessionIdRef.current += 1;
      handleOnOpen(openSessionIdRef.current);
    } else {
      openSessionIdRef.current += 1;
      setEvaluteState({
        state: EvaluateProccess.form,
        requestModelId: updateRequestModelId()
      });
      cancelEvaluate();
      clearCacheFormValues();
      submitloadingRef.current = false;
      setLoading(false);
      userEditedBackendParamsRef.current = false;
      seededBackendParamsRef.current = [];
      baseBackendParamsRef.current = [];
      seededEnvRef.current = {};
    }
    return () => {
      openSessionIdRef.current += 1;
      updateRequestModelId();
      cancelEvaluate();
      updateSelectedModel({});
      setPDEvaluation(null);
      setWarningStatus({
        show: false,
        title: '',
        message: []
      });
    };
  }, [open, clusterList, initialValues?.cluster_id, isGGUFProp]);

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
      <Container>
        {SEARCH_SOURCE.includes(props.source) &&
          deploymentType === 'modelList' && (
            <>
              <ColWrapper>
                <SearchModel
                  modelSource={props.source}
                  onSelectModel={handleOnSelectModel}
                  onSelectModelAfterEvaluate={handleOnSelectModelAfterEvaluate}
                  clusterId={
                    form.current?.getFieldValue?.('cluster_id') ||
                    initClusterId()
                  }
                  gpuOptions={[]}
                ></SearchModel>
                <Separator></Separator>
              </ColWrapper>
              <ColWrapper>
                <ColumnWrapper styles={{ container: { padding: 0 } }}>
                  <ModelCard
                    selectedModel={selectedModel}
                    onCollapse={setCollapsed}
                    collapsed={collapsed}
                    modelSource={props.source}
                    isGGUF={isGGUF}
                    setIsGGUF={handleSetIsGGUF}
                  ></ModelCard>
                  {isGGUF && (
                    <HFModelFile
                      ref={modelFileRef}
                      selectedModel={selectedModel}
                      modelSource={props.source}
                      onSelectFile={handleSelectModelFile}
                      collapsed={collapsed}
                    ></HFModelFile>
                  )}
                </ColumnWrapper>
                <Separator></Separator>
              </ColWrapper>
            </>
          )}
        <FormWrapper>
          <ColumnWrapper
            styles={{
              container: { paddingBlock: 0 }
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
                  loading={loading}
                  okBtnProps={{ disabled: blocked }}
                  showOkBtn={!showExtraButton}
                  extra={
                    showExtraButton && (
                      <Button
                        type="primary"
                        loading={loading}
                        onClick={handleSumit}
                      >
                        {intl.formatMessage({
                          id: engineWarning
                            ? 'models.form.deployAnyway'
                            : 'models.form.submit.anyway'
                        })}
                      </Button>
                    )
                  }
                  style={ModalFooterStyle}
                ></ModalFooter>
              </>
            }
          >
            <>
              {SEARCH_SOURCE.includes(source) &&
                deploymentType === 'modelList' && (
                  <TitleWrapper>
                    {intl.formatMessage({ id: 'models.form.configurations' })}
                  </TitleWrapper>
                )}
              <DataForm
                open={open}
                formKey={DeployFormKeyMap.DEPLOYMENT}
                initialValues={initialValues}
                source={source}
                action={action}
                clusterList={clusterList}
                onEvaluationDirty={() => {
                  updateRequestModelId();
                  invalidateEvaluation();
                }}
                onPDEvaluationChange={setPDEvaluation}
                onOk={handleOnOk}
                ref={form}
                isGGUF={isGGUF}
                onFinishFailed={onFinishFailed}
                onRecipeApply={() => {
                  // The selected configuration supersedes pending backend
                  // defaults, even when it intentionally supplies no flags.
                  userEditedBackendParamsRef.current = true;
                  setEvaluteState({
                    state: EvaluateProccess.form,
                    requestModelId: updateRequestModelId()
                  });
                }}
                onBackendChange={handleBackendChange}
                getBackendSwitchBaseline={() => ({
                  backend_parameters: seededBackendParamsRef.current,
                  env: seededEnvRef.current
                })}
                onValuesChange={onValuesChange}
                clearCacheFormValues={clearCacheFormValues}
              ></DataForm>
            </>
          </ColumnWrapper>
        </FormWrapper>
      </Container>
    </GSDrawer>
  );
};

export default AddModal;
