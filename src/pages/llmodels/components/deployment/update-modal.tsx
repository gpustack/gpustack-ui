import { usePublishAssistantContext } from '@/components/assistant/page-context';
import PluginExtraFields from '@/components/plugin-extra-fields';
import { PageAction } from '@/config';
import { PageActionType } from '@/config/types';
import { ColumnWrapper, GSDrawer, ModalFooter } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { message } from 'antd';
import { isAxiosError } from 'axios';
import _ from 'lodash';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DeployFormKeyMap, ScheduleValueMap } from '../../config';
import { ClusterOption, FormData, ListItem } from '../../config/types';
import { backendOptionsMap } from '../../constants/backend-parameters';
import DataForm from '../../forms';
import { rehydrateRoleGpuIds } from '../../forms/roles/transform';
import { getScalingSchedulePayload } from '../../forms/scaling-schedule';
import { useCheckCompatibility } from '../../hooks';
import { generateGPUSelector } from '../../utils';
import { deploymentSubmitState } from '../../utils/model-evaluation';
import EditConflictNotice from './edit-conflict-notice';
import DeploymentEvaluationPanel, {
  type PDEvaluationState
} from './evaluation-panel';
import PlanRestartNote, { runsWithoutPlan } from './plan-restart-note';
import { hasRecreateRelevantChanges } from './recreate-check';

type AddModalProps = {
  title: string;
  action: PageActionType;
  open: boolean;
  currentData: {
    data: FormData;
    row?: Partial<ListItem>;
    isGGUF: boolean;
    realAction?: PageActionType;
  };
  clusterList: ClusterOption[];
  onOk: (
    values: FormData,
    options?: { restart?: boolean }
  ) => void | Promise<void>;
  onCancel: () => void;
  /** Replaces the form's values by the deployment as it is now. */
  onReload?: () => Promise<void>;
  /** Whether saving hit a concurrent edit conflict for this deployment. */
  editConflict?: boolean;
};

const ModalFooterStyle = {
  padding: '16px 24px 8px',
  display: 'flex',
  justifyContent: 'flex-end'
};

const UpdateModal: React.FC<AddModalProps> = (props) => {
  const {
    title,
    action,
    open,
    onOk,
    onCancel,
    onReload,
    editConflict,
    clusterList,
    currentData: { isGGUF, data: formData, realAction, row }
  } = props || {};
  usePublishAssistantContext(
    open && realAction === PageAction.EDIT && row?.id
      ? {
          resource: 'model',
          resource_id: row.id,
          model_id: row.id,
          name: row.name?.slice(0, 160)
        }
      : undefined
  );
  const intl = useIntl();
  const expectedSavedRevision =
    realAction === PageAction.EDIT
      ? (row?.pd_revision_status?.saved_revision ?? undefined)
      : undefined;
  const {
    setWarningStatus,
    handleBackendChangeBefore,
    checkTokenRef,
    warningStatus
  } = useCheckCompatibility();

  const formRef = useRef<any>(null);
  const originFormData = useRef<any>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [pdEvaluation, setPDEvaluation] = useState<PDEvaluationState | null>(
    null
  );
  const withoutPlan = realAction === PageAction.EDIT && runsWithoutPlan(row);
  const [restartAfterSave, setRestartAfterSave] = useState(true);
  const submitloadingRef = useRef<boolean>(false);
  // Remounts the form, which reads its initial values only once.
  const [formVersion, setFormVersion] = useState(0);
  const backendChangeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const setOriginalFormData = () => {
    if (!originFormData.current) {
      originFormData.current = _.cloneDeep(formData);
      if (!originFormData.current.extended_kv_cache?.enabled) {
        originFormData.current.extended_kv_cache = {
          enabled: false
        };
      }

      if (!originFormData.current.speculative_config?.enabled) {
        originFormData.current.speculative_config = {
          enabled: false
        };
      }
    }
  };

  // this function is used compare form data changes in updating model, and show warning if needed
  const checkRecreateWarningRef = useRef<() => void>(() => {});
  checkRecreateWarningRef.current = () => {
    setOriginalFormData();
    const formdata = formRef.current?.getFieldsValue?.();
    const allStoreData = formRef.current?.getFieldsValue?.(true);

    const needsRecreate = hasRecreateRelevantChanges({
      currentValues: formdata,
      allStoreValues: allStoreData,
      originalValues: originFormData.current
    });

    if (!needsRecreate) {
      setWarningStatus({
        show: false,
        message: ''
      });
    } else {
      setWarningStatus({
        show: true,
        isDefault: true,
        message: intl.formatMessage({
          id:
            expectedSavedRevision === undefined
              ? 'models.form.update.tips'
              : 'models.pd.stale'
        })
      });
    }
  };

  const handleOnValuesChange = useMemo(
    () =>
      _.debounce((_data: any) => {
        checkRecreateWarningRef.current();
      }, 100),
    []
  );

  useEffect(() => {
    return () => {
      if (backendChangeTimerRef.current !== null) {
        clearTimeout(backendChangeTimerRef.current);
        backendChangeTimerRef.current = null;
      }
      handleOnValuesChange.cancel();
    };
  }, [handleOnValuesChange]);

  const handleBackendChange = (backend: string) => {
    const data = formRef.current?.getFieldsValue?.();
    if (!data) {
      return;
    }
    const res = handleBackendChangeBefore(data);
    if (res.show) {
      return;
    }
    handleOnValuesChange?.({
      changedValues: {},
      allValues: data,
      source: data.source
    });
  };

  const handleAsyncBackendChange = (backend: string) => {
    if (backendChangeTimerRef.current !== null) {
      clearTimeout(backendChangeTimerRef.current);
    }
    backendChangeTimerRef.current = setTimeout(() => {
      backendChangeTimerRef.current = null;
      handleBackendChange(backend);
    }, 100);
  };

  const { blocked, engineWarning } = deploymentSubmitState(
    warningStatus,
    pdEvaluation
  );
  const handleSumit = () => {
    if (blocked || submitloadingRef.current) {
      return;
    }
    submitloadingRef.current = true;
    // Visible from the click, not from the request: `submit()` validates first,
    // and on a PD form that is a large tree of conditional fields. Leaving the
    // button idle until the request starts reads as the click not having
    // registered — the reason to press Save again.
    setLoading(true);
    formRef.current?.submit();
  };

  const onFinishFailed = () => {
    // Validation rejected, so no request will run to clear the spinner.
    submitloadingRef.current = false;
    setLoading(false);
  };

  const handleOk = async (formdata: FormData) => {
    let submitData = {} as FormData;
    const isVoxBox = [backendOptionsMap.voxBox].includes(formdata.backend);

    submitData = {
      ..._.omit(formdata, ['scheduleType', 'manualGpuMode']),
      worker_selector:
        // Manual picks the GPUs itself — whole cards via gpu_selector or an
        // InstanceType pool via gpu_type_selector — so neither carries a
        // stale worker_selector.
        formdata.scheduleType === ScheduleValueMap.Manual
          ? null
          : formdata.worker_selector,
      ...(isVoxBox
        ? {
            distributed_inference_across_workers: false,
            cpu_offloading: false
          }
        : {})
    };
    submitData.scaling_schedule = getScalingSchedulePayload(
      submitData.scaling_schedule,
      submitData.replicas
    );
    setLoading(true);
    try {
      await onOk(submitData, {
        // Only a save that attached a plan leaves the members behind it.
        restart: withoutPlan && restartAfterSave && !!submitData.pd_plan_commit
      });
    } finally {
      setLoading(false);
      submitloadingRef.current = false;
    }
  };

  const handleUnchanged = () => {
    submitloadingRef.current = false;
    setLoading(false);
    message.info(intl.formatMessage({ id: 'models.form.update.unchanged' }));
    onCancel();
  };

  const handleManulOnValuesChange = (changedValues: any, allValues: any) => {
    handleOnValuesChange({
      changedValues,
      allValues,
      source: formData?.source as string
    });
  };

  const handleReload = async () => {
    if (!onReload) return;
    try {
      await onReload();
    } catch (error) {
      // The request handler reports HTTP errors. Keep the draft and rethrow so
      // callers such as EditConflictNotice keep the conflict notice for retry.
      if (!isAxiosError(error) || !error.response?.status) {
        message.error(intl.formatMessage({ id: 'models.table.loadFailed' }));
      }
      throw error;
    } finally {
      if (backendChangeTimerRef.current !== null) {
        clearTimeout(backendChangeTimerRef.current);
        backendChangeTimerRef.current = null;
      }
      handleOnValuesChange.cancel();
      checkTokenRef.current?.cancel?.();
    }
    setPDEvaluation(null);
    originFormData.current = null;
    setWarningStatus({
      show: false,
      message: ''
    });
    setFormVersion((version) => version + 1);
  };

  const handleOnClose = () => {
    onCancel?.();
  };

  useEffect(() => {
    if (!open) {
      if (backendChangeTimerRef.current !== null) {
        clearTimeout(backendChangeTimerRef.current);
        backendChangeTimerRef.current = null;
      }
      handleOnValuesChange.cancel();
      checkTokenRef.current?.cancel?.();
      originFormData.current = null;
      submitloadingRef.current = false;
      setLoading(false);
      setPDEvaluation(null);
      setRestartAfterSave(true);
      setWarningStatus({
        show: false,
        message: ''
      });
      return;
    }
    if (!formData) {
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    const initGPUSelector = async () => {
      const form = formRef.current;
      if (!form) {
        return;
      }
      const gpuOptions = await form
        .getGPUOptionList({ clusterId: formData.cluster_id, signal })
        .catch((error: unknown) => {
          // The global request handler already reports HTTP errors.
          if (
            signal.aborted ||
            (isAxiosError(error) && error.response?.status)
          ) {
            return;
          }
          message.error(
            intl.formatMessage({ id: 'models.form.gpus.loadFailed' })
          );
        });
      if (!gpuOptions || signal.aborted) {
        return;
      }
      const live = form.getFieldsValue(true);
      const selectedIds = live?.gpu_selector?.gpu_ids;
      if (selectedIds?.some((id: unknown) => typeof id === 'string')) {
        form.setFieldsValue(generateGPUSelector(live, gpuOptions));
      }
      // The roles need the same lift, and for the same reason: the drawer
      // opens before this fetch returns, so their ids are still flat and the
      // cascader has nothing to match them against. Only the model level was
      // re-hydrated here, which is why a role's GPU selector opened blank over
      // a selection that was really stored.
      //
      // Read the roles from the LIVE form, not from `formData`: the PD recipe
      // seeds the role parameter and env lists while this request is in
      // flight, and `formData` is the snapshot taken when the drawer opened.
      // Writing that snapshot back drops the seeded rows (and the `__injected`
      // record they are compared against), which is what made the defaults
      // flash and then disappear once the inventory settled.
      const currentRoles = live?.roles;
      const roles = rehydrateRoleGpuIds(currentRoles, gpuOptions);
      roles?.forEach((role, index) => {
        if (role !== currentRoles[index]) {
          form.setFieldValue(
            ['roles', index, 'gpu_selector'],
            role.gpu_selector
          );
        }
      });
    };

    const timer = setTimeout(() => {
      setOriginalFormData();
      initGPUSelector();
      formRef.current?.getBackendOptions?.({
        cluster_id: formData.cluster_id
      });
    }, 100);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, formData]);

  return (
    <GSDrawer
      title={title}
      open={open}
      onClose={handleOnClose}
      destroyOnHidden={true}
      closeIcon={true}
      mask={{
        closable: false
      }}
      keyboard={false}
      styles={{
        wrapper: { width: 600 }
      }}
      footer={false}
    >
      <ColumnWrapper
        styles={{
          container: {
            paddingBlock: 0
          }
        }}
        footer={
          <>
            <PluginExtraFields
              name="DeploymentEditNotice"
              context={{
                record: row,
                realAction,
                editConflict,
                onReload: handleReload
              }}
              fallback={
                editConflict ? (
                  <EditConflictNotice onReload={handleReload} />
                ) : null
              }
            />
            {withoutPlan && (
              <PlanRestartNote
                restart={restartAfterSave}
                onChange={setRestartAfterSave}
              />
            )}
            <DeploymentEvaluationPanel
              pdEvaluation={pdEvaluation}
              warningStatus={
                realAction === PageAction.EDIT ? warningStatus : undefined
              }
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
              style={ModalFooterStyle}
              onCancel={onCancel}
              onOk={handleSumit}
              loading={loading}
              okBtnProps={{ disabled: blocked }}
              okText={
                engineWarning && realAction === PageAction.COPY
                  ? intl.formatMessage({ id: 'models.form.deployAnyway' })
                  : undefined
              }
            ></ModalFooter>
          </>
        }
      >
        <DataForm
          key={formVersion}
          open={open}
          expectedSavedRevision={expectedSavedRevision}
          onPDEvaluationChange={setPDEvaluation}
          modelId={
            realAction === PageAction.COPY
              ? undefined
              : props.currentData.row?.id
          }
          deploymentReplicas={
            realAction === PageAction.EDIT
              ? props.currentData.row?.replicas
              : undefined
          }
          pdPlanRequired={
            realAction !== PageAction.COPY &&
            props.currentData.row?.pd_revision_status?.saved_revision != null
          }
          formKey={DeployFormKeyMap.DEPLOYMENT}
          initialValues={formData}
          source={formData.source || ''}
          action={action}
          realAction={realAction}
          clusterList={clusterList}
          onOk={handleOk}
          savedDeployment={realAction === PageAction.EDIT ? row : undefined}
          onUnchanged={handleUnchanged}
          onFinishFailed={onFinishFailed}
          ref={formRef}
          isGGUF={isGGUF}
          sourceDisable={realAction !== PageAction.COPY}
          onBackendChange={handleAsyncBackendChange}
          onValuesChange={handleManulOnValuesChange}
        ></DataForm>
      </ColumnWrapper>
    </GSDrawer>
  );
};

export default UpdateModal;
