import { PageAction } from '@/config';
import { PageActionType } from '@/config/types';
import { ColumnWrapper, GSDrawer, ModalFooter } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { message } from 'antd';
import { isAxiosError } from 'axios';
import _ from 'lodash';
import React, { useEffect, useRef, useState } from 'react';
import {
  DeployFormKeyMap,
  DO_NOT_NOTIFY_RECREATE,
  ScheduleValueMap
} from '../../config';
import { ClusterOption, FormData, ListItem } from '../../config/types';
import { backendOptionsMap } from '../../constants/backend-parameters';
import DataForm from '../../forms';
import { rehydrateRoleGpuIds } from '../../forms/roles/transform';
import { getScalingSchedulePayload } from '../../forms/scaling-schedule';
import { useCheckCompatibility } from '../../hooks';
import { generateGPUSelector } from '../../utils';
import CompatibilityAlert from '../compatible-alert';

type AddModalProps = {
  title: string;
  action: PageActionType;
  open: boolean;
  currentData: {
    data: FormData;
    row?: Partial<
      Pick<
        ListItem,
        'id' | 'pd_revision_status' | 'pd_legacy_status' | 'replicas'
      >
    >;
    isGGUF: boolean;
    realAction?: PageActionType;
    startAfterPreview?: boolean;
  };
  clusterList: ClusterOption[];
  onOk: (values: FormData) => void | Promise<void>;
  onCancel: () => void;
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
    clusterList,
    currentData: { isGGUF, data: formData, realAction, row, startAfterPreview }
  } = props || {};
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
  const submitAnyway = useRef<boolean>(false);
  const originFormData = useRef<any>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const submitloadingRef = useRef<boolean>(false);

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

  const customizer = (val1: any, val2: any) => {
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

  // this function is used compare form data changes in updating model, and show warning if needed
  const handleOnValuesChange = _.debounce((data: any) => {
    const formdata = formRef.current?.getFieldsValue?.();
    console.log('handleOnValuesChange:', formdata);

    let alldata = {};
    if (formdata.scheduleType === ScheduleValueMap.Manual) {
      alldata = {
        ..._.omit(formdata, ['worker_selector']),
        env: formdata.env || originFormData.current?.env || null,
        gpu_selector: formdata.gpu_selector
      };
    } else {
      alldata = {
        ..._.omit(formdata, ['gpu_selector']),
        env: formdata.env || originFormData.current?.env || null,
        worker_selector:
          formdata.worker_selector ||
          originFormData.current?.worker_selector ||
          null
      };
    }

    const originalData = _.pick(originFormData.current, Object.keys(alldata));

    const isEqual = _.isEqualWith(
      _.omit(alldata, DO_NOT_NOTIFY_RECREATE),
      _.omit(originalData, DO_NOT_NOTIFY_RECREATE),
      customizer
    );

    if (isEqual) {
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
  }, 100);

  const handleBackendChange = (backend: string) => {
    const data = formRef.current?.getFieldsValue?.();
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
    setTimeout(() => {
      handleBackendChange(backend);
    }, 100);
  };

  const handleSumit = () => {
    if (submitloadingRef.current) {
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

  const handleSubmitAnyway = async () => {
    submitAnyway.current = true;
    handleSumit();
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
      await onOk(submitData);
    } finally {
      setLoading(false);
      submitloadingRef.current = false;
    }
  };

  const handleManulOnValuesChange = (changedValues: any, allValues: any) => {
    handleOnValuesChange({
      changedValues,
      allValues,
      source: formData?.source as string
    });
  };

  const handleOnClose = () => {
    onCancel?.();
  };

  useEffect(() => {
    if (!open) {
      checkTokenRef.current?.cancel?.();
      originFormData.current = null;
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

  console.log('realAction===', realAction, action);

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
            {realAction === PageAction.EDIT && (
              <CompatibilityAlert
                showClose={false}
                onClose={() => {
                  setWarningStatus({
                    show: false,
                    message: ''
                  });
                }}
                warningStatus={warningStatus}
                contentStyle={{ paddingInline: 0 }}
              ></CompatibilityAlert>
            )}
            <ModalFooter
              style={ModalFooterStyle}
              onCancel={onCancel}
              onOk={handleSumit}
              loading={loading}
              okText={
                startAfterPreview
                  ? intl.formatMessage({
                      id: 'models.revisions.legacy.saveAndStart'
                    })
                  : undefined
              }
            ></ModalFooter>
          </>
        }
      >
        <DataForm
          expectedSavedRevision={expectedSavedRevision}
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
            (startAfterPreview ||
              props.currentData.row?.pd_revision_status?.saved_revision != null)
          }
          legacyPDRecipe={
            realAction === PageAction.EDIT &&
            !startAfterPreview &&
            Boolean(row?.replicas && row.pd_legacy_status) &&
            expectedSavedRevision === undefined
          }
          startAfterPreview={startAfterPreview}
          formKey={DeployFormKeyMap.DEPLOYMENT}
          initialValues={formData}
          source={formData.source || ''}
          action={action}
          realAction={realAction}
          clusterList={clusterList}
          onOk={handleOk}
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
