import { systemConfigAtom } from '@/atoms/system';
import { PageAction } from '@/config';
import { PageActionType } from '@/config/types';
import { refreshGpuServiceClusterAccess } from '@/utils/access-probes';
import { ColumnWrapper } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { useAtom } from 'jotai';
import _ from 'lodash';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import styled from 'styled-components';
import {
  createCluster,
  queryClusterList,
  queryClusterToken,
  queryCredentialList,
  setDefaultCluster
} from './apis';
import {
  DockerStepsFromCluster,
  K8sStepsFromCluter
} from './components/add-worker/config';
import ClusterSteps from './components/cluster-steps';
import FooterButtons from './components/footer-buttons';
import ProviderCatalog from './components/provider-catalog';
import { isCloudProvider, ProviderType, ProviderValueMap } from './config';
import providerList from './config/providers';
import { StepsContext } from './config/steps-context';
import {
  ClusterFormData,
  CredentialListItem,
  CredentialOption
} from './config/types';
import { moduleMap, moduleRegistry } from './step-forms/module-registry';
import useStepList from './step-forms/use-step-list';
import {
  filterCredentialsByScope,
  toCredentialOption
} from './utils/credentials';
import { extractHelmValuesError, isHelmValuesError } from './utils/helm-values';

const Container = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
`;

const Content = styled.div`
  width: 100%;
`;

const StepWrapper = styled.div`
  position: sticky;
  top: 0;
  background: var(--ant-color-bg-elevated);
  z-index: 10;
  padding: 16px 24px;
`;

const MainWrapper = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
`;

const ClusterCreate: React.FC<{
  action: PageActionType;
  // Preselect a provider and skip the provider-catalog step. Set by
  // empty-state CTAs that already know which kind of cluster the user
  // is heading for (e.g. GPU Service's "Add a Kubernetes Cluster").
  providerHint?: string;
  presetClusterType?: 'model' | 'gpu';
  setCurrentTitle?: (title: string) => void;
  onClose?: () => void;
}> = ({
  onClose,
  action,
  providerHint,
  presetClusterType,
  setCurrentTitle
}) => {
  const stepList = useStepList();
  const [systemConfigState] = useAtom(systemConfigAtom);
  const intl = useIntl();
  const [credentialList, setCredentialList] = useState<CredentialOption[]>([]);
  const [credentialsLoaded, setCredentialsLoaded] = useState<boolean>(false);
  // When the caller already picked a provider for us, start one step
  // in — provider catalog is step 0; configure is step 1.
  const [currentStep, setCurrentStep] = useState<number>(providerHint ? 1 : 0);
  const [registrationInfo, setRegistrationInfo] = useState<{
    token: string;
    image: string;
    server_url: string;
    cluster_id: number;
    [key: string]: any;
  }>({
    token: '',
    image: '',
    server_url: '',
    cluster_id: 0
  });
  const [extraData, setExtraData] = useState<ClusterFormData>({
    provider: (providerHint as ProviderType) ?? ProviderValueMap.Docker
  } as ClusterFormData);
  const [formValues, setFormValues] = useState<Record<string, any>>({});
  const [submitLoading, setSubmitLoading] = useState<boolean>(false);
  const [isAddWorkerStep, setIsAddWorkerStep] = useState<boolean>(false);

  // Survives BasicForm unmounting between steps; see StepsContext.
  const chartValuesDraft = useRef<string | null>(null);

  const formRefs: Record<string, any> = {
    [moduleMap.BasicForm]: useRef<any>(null),
    [moduleMap.WorkerPoolForm]: useRef<any>(null)
  };

  const availableCredentials = useMemo(
    () =>
      filterCredentialsByScope(credentialList, {
        provider: extraData.provider
      }),
    [credentialList, extraData.provider]
  );

  const handleCredentialCreated = (created: CredentialListItem) => {
    const option = toCredentialOption(created);
    setCredentialsLoaded(true);
    setCredentialList((prev) => [
      option,
      ...prev.filter((item) => item.value !== option.value)
    ]);
  };

  const steps = useMemo(() => {
    if (!extraData.provider) {
      return stepList.filter((step) => step.defaultShow);
    }

    return stepList
      .filter((step) =>
        step.providers?.length
          ? step.providers.includes(extraData.provider as never)
          : true
      )
      .map((step, index) => ({
        ...step,
        disabled: action === PageAction.CREATE
      }));
  }, [action, extraData.provider, stepList]);

  // before moving to the next step, get all form values
  const getFormFieldsValue = () => {
    setFormValues((prev) => {
      const newFormValues = _.cloneDeep(prev);
      for (const [formKey, formRef] of Object.entries(formRefs)) {
        const formValues = formRef?.current?.getFieldsValue?.();
        if (formValues) {
          newFormValues[formKey] = formValues;
        }
      }
      return newFormValues;
    });
  };

  const onPrevious = () => {
    getFormFieldsValue();
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const validateForms = async () => {
    const step = steps[currentStep];
    const formKeys = step?.showForms || [];
    if (formKeys?.length > 0) {
      const results = await Promise.allSettled(
        formKeys.map((key) => formRefs[key].current?.validateFields())
      );

      const resultsMap = new Map<string, any>();
      results.forEach((result, index) => {
        if (result.status === 'rejected') {
          const values = result.reason?.values || {};
          resultsMap.set(formKeys[index], values);
        } else if (result.status === 'fulfilled') {
          resultsMap.set(formKeys[index], result.value);
        }
      });
      const newValues = { ...formValues };

      // update form values by the key from resultsMap
      for (const [key, value] of resultsMap.entries()) {
        newValues[key] = value;
      }

      setFormValues(newValues);

      const isValid = results.every((result) => result.status === 'fulfilled');
      if (!isValid) {
        return false;
      }
      return Object.assign({}, ...Object.values(newValues));
    }
    return true;
  };

  const onNext = async (callback?: (values: ClusterFormData) => void) => {
    try {
      const result = await validateForms();
      if (result) {
        await callback?.(result as ClusterFormData);
        const step = steps[currentStep];
        setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
      }
    } catch (error) {
      setSubmitLoading(false);
      console.log('next error:', error);
    }
  };

  const resetForm = () => {
    setFormValues({});
    chartValuesDraft.current = null;
    for (const [formKey, formRef] of Object.entries(formRefs)) {
      formRefs[formKey] = React.createRef();
    }
  };

  const handleSelectProvider = (value: string) => {
    if (value === extraData.provider) {
      onNext();
      return;
    }
    setExtraData({
      provider: value
    } as ClusterFormData);
    resetForm();
    onNext();
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await queryCredentialList({ page: -1 });
        const list = (res.items || []).map(toCredentialOption);
        setCredentialList(list);
      } finally {
        setCredentialsLoaded(true);
      }
    };
    fetchData();
  }, []);

  const renderForms = () => {
    const step = steps[currentStep];
    const formKeys = step?.showForms || [];
    if (formKeys.length === 0) {
      return null;
    }

    return formKeys.map((key) => {
      const FormComponent = moduleRegistry[key];
      return FormComponent ? (
        <FormComponent
          key={key}
          ref={formRefs[key]}
          action={action}
          provider={extraData.provider}
          credentialList={availableCredentials}
          credentialsLoaded={credentialsLoaded}
          onCredentialCreated={handleCredentialCreated}
          currentData={formValues[key]}
        />
      ) : null;
    });
  };

  // add worker or cluster registration step
  const handleAddWorker = () => {
    const currentTitle =
      extraData.provider === ProviderValueMap.Docker
        ? 'resources.button.create'
        : 'clusters.button.register';
    setIsAddWorkerStep(true);
    setCurrentTitle?.(intl.formatMessage({ id: currentTitle }));
    onNext();
  };

  /**
   * this function is used to render the modules in the current step, they are not forms
   * @returns
   */
  const renderModules = () => {
    const step = steps[currentStep];
    const moduleKeys = step?.showModules || [];
    if (moduleKeys.length === 0) {
      return null;
    }
    return moduleKeys.map((key) => {
      const ModuleComponent = moduleRegistry[key];
      return ModuleComponent ? (
        <ModuleComponent
          key={key}
          actionSource={'page'}
          stepList={
            extraData.provider === ProviderValueMap.Docker
              ? DockerStepsFromCluster
              : K8sStepsFromCluter
          }
          registrationInfo={registrationInfo}
          provider={extraData.provider}
          onSkip={onClose}
          onAddWorker={handleAddWorker}
        />
      ) : null;
    });
  };

  const showButtons = useMemo(() => {
    const step = steps[currentStep];
    return step?.showButtons ? step?.showButtons(extraData.provider) : {};
  }, [currentStep, steps, extraData.provider]);

  const checkDefaultCluster = async () => {
    try {
      const res = await queryClusterList({ page: 1, perPage: 10 });
      if (res.items.length === 1) {
        const cluster = res.items[0];
        if (!cluster.is_default) {
          await setDefaultCluster({
            id: cluster.id
          });
        }
      }
    } catch (error) {}
  };

  const submit = async (values: ClusterFormData) => {
    const data = {
      ...extraData,
      ...(typeof values === 'object' ? values : {})
    };
    setSubmitLoading(true);
    let res;
    try {
      res = await createCluster({ data });
    } catch (error) {
      // The global handler toasts the message; also park it under the Chart
      // Values editor when that is the field the server blamed, since the form
      // is still mounted (onNext only advances once this resolves).
      if (isHelmValuesError(error)) {
        formRefs[moduleMap.BasicForm].current?.setChartValuesError(
          extractHelmValuesError(error)
        );
      }
      throw error;
    }
    refreshGpuServiceClusterAccess();
    const info = await queryClusterToken({ id: res.id });
    setSubmitLoading(false);
    setRegistrationInfo({
      ...info,
      cluster_id: res.id
    });
    checkDefaultCluster();
    // Cloud providers provision their own workers, so there is no
    // registration step left to show — close the wizard.
    if (isCloudProvider(extraData.provider)) {
      onClose?.();
    }
    return true;
  };

  const handleSubmit = async () => {
    onNext(submit);
  };

  const handleCancel = () => {
    onClose?.();
  };

  return (
    <MainWrapper>
      {!isAddWorkerStep && (
        <StepWrapper>
          <ClusterSteps
            steps={steps}
            currentStep={currentStep}
            selectedProvider={extraData.provider}
          ></ClusterSteps>
        </StepWrapper>
      )}
      <ColumnWrapper
        maxHeight={
          isAddWorkerStep
            ? 'calc(100vh - var(--app-banner-height, 0px) - 200px)'
            : 'calc(100vh - var(--app-banner-height, 0px) - 150px)'
        }
        styles={{
          container: { paddingTop: 16, paddingBottom: 16 }
        }}
        footer={
          <FooterButtons
            key="buttons"
            onPrevious={onPrevious}
            onNext={onNext}
            handleCancel={handleCancel}
            handleSubmit={handleSubmit}
            showButtons={showButtons}
            loading={submitLoading}
          />
        }
      >
        <div style={{ flex: 1 }}>
          {currentStep === 0 && (
            // Catalog belongs to step 0 only. The previous gate used
            // ``startStep`` which is 1 when ``providerHint`` skips the
            // catalog — that wrongly re-rendered it on top of the
            // configure form for entry points like "Add a Kubernetes
            // Cluster".
            <ProviderCatalog
              cols={2}
              dataList={providerList}
              height={70}
              onSelect={handleSelectProvider}
              clickable={true}
              current={extraData.provider}
            />
          )}
          <StepsContext.Provider
            value={{
              presetClusterType: presetClusterType,
              formValues: formValues,
              systemConfig: systemConfigState,
              chartValuesDraft: chartValuesDraft
            }}
          >
            {renderModules()}
            <Container>
              <Content>{renderForms()}</Content>
            </Container>
          </StepsContext.Provider>
        </div>
      </ColumnWrapper>
    </MainWrapper>
  );
};

export default ClusterCreate;
