import NumberSelection from '@/pages/_components/number-selection';
import { ProviderValueMap } from '@/pages/cluster-management/config';
import { convertFileSize } from '@/utils';
import {
  LabelInfo,
  LabelSelector,
  LabelSelectorProvider,
  Cascader as SealCascader,
  Select as SealSelect,
  TooltipList,
  useAppUtils
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex, Form, InputNumber, Segmented } from 'antd';
import { createStyles } from 'antd-style';
import _ from 'lodash';
import React from 'react';
import styled from 'styled-components';
import GPUCard from '../components/gpu-card';
import {
  ManualGPUModeMap,
  placementStrategyOptions,
  scheduleList,
  ScheduleValueMap
} from '../config';
import { useFormContext } from '../config/form-context';
import { FormData } from '../config/types';
import { backendOptionsMap } from '../constants/backend-parameters';
import '../style/gpu-selector.less';
import { findDockerSliceGpu, isDockerSlicePercent } from '../utils';
import VGPUTypeForm from './vgpu-type';

const InputWrapper = styled.div`
  padding: 8px 4px;
`;

// The manual mode's GPU source lives in a bordered section whose switch sits in
// the title row, mirroring the Scheduled Scaling section of the same form.
const useStyles = createStyles(({ css }) => ({
  sectionCard: css`
    border: 1px solid var(--ant-color-border);
    border-radius: 6px;
    padding: 12px 12px 0px;
    margin-bottom: 12px;
    .section-title {
      margin-bottom: 12px;
      font-size: 14px;
      color: var(--ant-color-text);
    }
  `
}));

const placementStrategyTips = [
  {
    title: 'Spread',
    tips: 'resources.form.spread.tips'
  },
  {
    title: 'Binpack',
    tips: 'resources.form.binpack.tips'
  }
];

const scheduleTypeTips = [
  {
    title: {
      text: 'models.form.scheduletype.auto',
      locale: true
    },
    tips: 'models.form.scheduletype.auto.tips'
  },
  {
    title: {
      text: 'models.form.scheduletype.manual',
      locale: true
    },
    tips: 'models.form.scheduletype.manual.tips'
  }
];

const GPUsPerReplicaTips = [
  {
    title: {
      text: 'common.options.auto',
      locale: true
    },
    tips: 'models.form.gpusAllocationType.auto.tips'
  }
];

interface ScheduleTypeFormProps {
  /**
   * Renders the same fields at a nested Form path (e.g. `['roles', 0]`), for a
   * role's "Resources and scheduling" override group. Absent means the
   * model-level path, byte-for-byte what it was.
   */
  namePrefix?: (string | number)[];
}

const ScheduleTypeForm: React.FC<ScheduleTypeFormProps> = ({ namePrefix }) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const {
    onValuesChange,
    action,
    gpuOptions,
    workerLabelOptions,
    clearCacheFormValues,
    initialValues,
    clusterList,
    flatBackendOptions,
    imageModePicked
  } = useFormContext();
  const { getRuleMessage } = useAppUtils();
  const form = Form.useFormInstance();
  const path = (...field: (string | number)[]) =>
    namePrefix ? [...namePrefix, ...field] : field;
  // `scheduleType` and `manualGpuMode` are UI-only either way — they say which
  // GPU source the section is editing. Under a prefix they belong to the role
  // that owns the selectors, and the roles transform strips them before submit
  // just as handleOk strips the model-level pair.
  const scheduleType = Form.useWatch(path('scheduleType'), form);
  const manualGpuMode = Form.useWatch(path('manualGpuMode'), form);
  const selectedGpu = Form.useWatch(path('gpu_selector', 'gpu_ids'), form);
  const sliceUuidPath = path('gpu_selector', 'docker_slice', 'gpu_uuid');
  const sliceUuid = Form.useWatch(sliceUuidPath, { form, preserve: true });
  // Deliberately NOT prefixed: one group deploys into one cluster, so the
  // cluster (and the GPU inventory it scopes) is model-level by construction.
  const clusterId = Form.useWatch('cluster_id', form);
  const backend = Form.useWatch('backend', form);
  const imageName = Form.useWatch('image_name', form);
  const runCommand = Form.useWatch('run_command', form);
  const GPUsPerReplicas = Form.useWatch(
    path('gpu_selector', 'gpus_per_replica'),
    form
  );

  const isDockerCluster =
    clusterList?.find((item) => item.value === clusterId)?.provider ===
    ProviderValueMap.Docker;
  const isDockerSlice =
    isDockerCluster &&
    !namePrefix &&
    manualGpuMode === ManualGPUModeMap.DockerSlice;
  const builtInVllm =
    backend === backendOptionsMap.vllm &&
    !!flatBackendOptions?.some(
      (option) => option.value === backend && option.isBuiltIn
    );
  const showDockerAllocation =
    isDockerCluster && !namePrefix && (builtInVllm || isDockerSlice);
  const dockerSliceOptions = showDockerAllocation
    ? (gpuOptions || [])
        .filter((worker) => !worker.disabled)
        .map((worker) => ({
          ...worker,
          children: (worker.children || []).filter(
            (gpu) => gpu.docker_slice_supported === true
          )
        }))
        .filter((worker) => worker.children.length > 0)
    : [];
  const sliceBinding =
    isDockerSlice && sliceUuid
      ? findDockerSliceGpu(selectedGpu, dockerSliceOptions, sliceUuid)
      : undefined;
  const sliceCapacity = sliceBinding?.gpu.docker_slice_capacity;
  const standardVllm =
    builtInVllm && !imageModePicked && !imageName && !runCommand;
  const canSelectDockerSlice = standardVllm && dockerSliceOptions.length > 0;
  const gpuMode = isDockerSlice
    ? ManualGPUModeMap.DockerSlice
    : isDockerCluster || manualGpuMode === ManualGPUModeMap.DockerSlice
      ? ManualGPUModeMap.FullGPU
      : manualGpuMode;

  // Single commit path for the Full GPU / vGPU tab: the two GPU sources are
  // mutually exclusive, so seed the one the tab owns and null the other —
  // otherwise the abandoned tab's selector rides the submit.
  const commitManualGpuMode = (mode: string) => {
    form.setFieldValue(path('manualGpuMode'), mode);
    if (mode === ManualGPUModeMap.VGPU) {
      form.setFieldValue(path('gpu_selector'), null);
      form.setFieldValue(path('gpu_type_selector'), {
        type: null,
        accelerator_sliced_memory_percentage: 0,
        accelerator_sliced_cores_percentage: 0,
        accelerator_partitioned_profile: null
      });
    } else if (mode === ManualGPUModeMap.DockerSlice) {
      form.setFieldValue(path('gpu_selector'), {
        gpu_ids: [],
        gpus_per_replica: 1,
        docker_slice: {}
      });
      form.setFieldValue(path('gpu_type_selector'), null);
    } else {
      const previous = form.getFieldValue(path('gpu_selector'));
      form.setFieldValue(path('gpu_selector'), {
        gpu_ids: [],
        gpus_per_replica: null,
        ...(previous?.docker_slice !== undefined ? { docker_slice: null } : {})
      });
      form.setFieldValue(path('gpu_type_selector'), null);
    }
    // The tab flip's natural onValuesChange is filtered out (manualGpuMode is
    // in DO_NOT_TRIGGER_CHECK_COMPATIBILITY) and these setFieldValue writes
    // never fire it anyway — notify evaluation with the committed values,
    // matching the Auto branch in handleScheduleTypeChange. `getFieldsValue()`
    // collects REGISTERED paths only and the tab being entered mounts its
    // fields with the re-render this commit has only just scheduled, so the
    // just-committed selector would be absent from the result; overlay both
    // selectors straight from the store.
    const values = form.getFieldsValue();
    _.set(
      values,
      path('gpu_selector'),
      form.getFieldValue(path('gpu_selector'))
    );
    _.set(
      values,
      path('gpu_type_selector'),
      form.getFieldValue(path('gpu_type_selector'))
    );
    onValuesChange?.({}, values);
  };

  const handleScheduleTypeChange = async (value: string) => {
    await new Promise((resolve) => {
      setTimeout(resolve, 100);
    });

    if (value === ScheduleValueMap.Auto) {
      form.setFieldValue(path('gpu_selector'), null);
      form.setFieldValue(path('gpu_type_selector'), null);
      if (isDockerCluster) {
        form.setFieldValue(path('manualGpuMode'), ManualGPUModeMap.FullGPU);
      }
      onValuesChange?.({}, form.getFieldsValue());
    } else if (value === ScheduleValueMap.Manual) {
      // Entering manual seeds whichever source its tab currently points at —
      // on Docker there is no tab, so it is always whole cards.
      commitManualGpuMode(
        isDockerCluster
          ? ManualGPUModeMap.FullGPU
          : form.getFieldValue(path('manualGpuMode')) ||
              ManualGPUModeMap.FullGPU
      );
    }
  };

  const handleGpusPerReplicasChange = (val: string | number | null) => {
    if (val === null) {
      form.setFieldValue(path('gpu_selector', 'gpus_per_replica'), null);
    } else {
      form.setFieldValue(path('gpu_selector', 'gpus_per_replica'), val);
    }

    onValuesChange?.({}, form.getFieldsValue());
  };

  const handleGpuSelectorChange = (value?: unknown[]) => {
    if (isDockerSlice) {
      form.setFieldValue(
        sliceUuidPath,
        findDockerSliceGpu(value, dockerSliceOptions)?.uuid
      );
    }
    if (isDockerSlice || value?.length) {
      onValuesChange?.({}, form.getFieldsValue());
    } else {
      clearCacheFormValues?.();
    }
  };

  const onSelectorChange = (field: string, allowEmpty?: boolean) => {
    const workerSelector = form.getFieldValue(path(field));
    // check if all keys have values
    const hasEmptyValue = _.some(_.keys(workerSelector), (k: string) => {
      return !workerSelector[k];
    });
    if (!hasEmptyValue || allowEmpty) {
      onValuesChange?.({}, form.getFieldsValue());
    }
  };

  const handleSelectorOnBlur = () => {
    onSelectorChange('worker_selector');
  };

  const handleDeleteWorkerSelector = (index: number) => {
    onValuesChange?.({}, form.getFieldsValue());
  };

  return (
    <>
      {/* The scroll-to-segment anchor is a document-wide `[data-field]`
        query, so a copy of this section under a role must not answer to the
        model-level Scheduling tab's anchor. */}
      <Form.Item
        name={path('scheduleType')}
        data-field={path('scheduleType').join('.')}
      >
        <SealSelect
          onChange={handleScheduleTypeChange}
          label={intl.formatMessage({ id: 'models.form.scheduletype' })}
          description={<TooltipList list={scheduleTypeTips}></TooltipList>}
          options={scheduleList}
        ></SealSelect>
      </Form.Item>
      {scheduleType === ScheduleValueMap.SpecificGPUType && (
        <>
          <Form.Item name={path('gpu_selector', 'gpu_type')}>
            <SealSelect
              label={intl.formatMessage({ id: 'models.form.gpuType' })}
              options={[]}
            ></SealSelect>
          </Form.Item>
          <Form.Item name={path('gpu_selector', 'gpu_count')}>
            <SealSelect
              label={intl.formatMessage({ id: 'models.form.gpuCount' })}
              options={[]}
            ></SealSelect>
          </Form.Item>
        </>
      )}
      {/* `fix_gpu_type` stays model-level: nothing in this repo writes it, and
        it gates the section for the whole deployment rather than per role. */}
      {scheduleType === ScheduleValueMap.Manual &&
        !form.getFieldValue('fix_gpu_type') && (
          <div className={styles.sectionCard}>
            {/* Which GPU source manual scheduling picks from: whole cards out
              of the cluster's inventory, or a slice of a GPU out of an
              InstanceType pool (vGPU), where the slice request lives. */}
            <Flex
              className="section-title"
              align="center"
              justify="space-between"
            >
              <LabelInfo
                label={intl.formatMessage({ id: 'models.form.gpuallocation' })}
              ></LabelInfo>
              {/* Keep the mode registered when a cluster cannot offer a switch. */}
              <Form.Item
                name={path('manualGpuMode')}
                noStyle
                hidden={isDockerCluster && !showDockerAllocation}
              >
                <Segmented
                  size="middle"
                  type="rounded"
                  style={{ fontSize: 12 }}
                  onChange={commitManualGpuMode}
                  options={[
                    {
                      label: intl.formatMessage({
                        id: 'models.form.gpumode.full'
                      }),
                      value: ManualGPUModeMap.FullGPU
                    },
                    {
                      label: intl.formatMessage({
                        id: isDockerCluster
                          ? 'models.form.dockerSlice.mode'
                          : 'models.form.gpumode.slicing'
                      }),
                      value: isDockerCluster
                        ? ManualGPUModeMap.DockerSlice
                        : ManualGPUModeMap.VGPU,
                      disabled: isDockerCluster && !canSelectDockerSlice
                    }
                  ]}
                />
              </Form.Item>
            </Flex>
            {showDockerAllocation && !canSelectDockerSlice && (
              <div className="text-tertiary" style={{ marginBottom: 12 }}>
                {intl.formatMessage({
                  id: standardVllm
                    ? 'models.form.dockerSlice.noGpu'
                    : 'models.form.dockerSlice.runtime'
                })}
              </div>
            )}
            {gpuMode === ManualGPUModeMap.VGPU ? (
              <VGPUTypeForm namePrefix={namePrefix} />
            ) : (
              <>
                <Form.Item
                  data-field={path('gpu_selector', 'gpu_ids').join('.')}
                  name={path('gpu_selector', 'gpu_ids')}
                  getValueProps={
                    isDockerSlice
                      ? () => ({
                          value: sliceBinding
                            ? [sliceBinding.workerName, sliceBinding.gpuId]
                            : []
                        })
                      : undefined
                  }
                  extra={
                    sliceCapacity ? (
                      <div role="status">
                        {intl.formatMessage(
                          { id: 'models.form.dockerSlice.capacity' },
                          {
                            memory:
                              convertFileSize(sliceCapacity.memory_bytes) ||
                              '0 MiB',
                            compute: intl.formatNumber(
                              sliceCapacity.compute_percent / 100,
                              { style: 'percent' }
                            )
                          }
                        )}
                        {(sliceCapacity.whole_card_busy ||
                          sliceCapacity.duplicate_registration) && (
                          <div>
                            {intl.formatMessage({
                              id: sliceCapacity.duplicate_registration
                                ? 'models.form.dockerSlice.duplicateRegistration'
                                : 'models.form.dockerSlice.wholeCardBusy'
                            })}
                          </div>
                        )}
                      </div>
                    ) : isDockerSlice && sliceUuid && !sliceBinding ? (
                      <div role="status">
                        {intl.formatMessage({
                          id: 'models.form.dockerSlice.selectGpu'
                        })}
                      </div>
                    ) : undefined
                  }
                  style={{
                    marginBottom: 16
                  }}
                  rules={[
                    {
                      required: true,
                      message: getRuleMessage(
                        'select',
                        'models.form.gpuselector'
                      )
                    },
                    ...(isDockerSlice
                      ? [
                          {
                            validator: async (_: unknown, value: unknown) => {
                              if (!standardVllm) {
                                throw new Error(
                                  intl.formatMessage({
                                    id: 'models.form.dockerSlice.runtime'
                                  })
                                );
                              }
                              const uuid = form.getFieldValue(sliceUuidPath);
                              if (
                                !uuid ||
                                !findDockerSliceGpu(
                                  value,
                                  dockerSliceOptions,
                                  uuid
                                )
                              ) {
                                throw new Error(
                                  intl.formatMessage({
                                    id: 'models.form.dockerSlice.selectGpu'
                                  })
                                );
                              }
                            }
                          }
                        ]
                      : [])
                  ]}
                >
                  <SealCascader
                    required
                    showSearch
                    expandTrigger="click"
                    multiple={
                      // Engine as context, not this section's field: a role
                      // that overrides only its GPUs has no `backend` of its
                      // own and runs the model's. Without a prefix both reads
                      // hit the same field.
                      !isDockerSlice &&
                      (form.getFieldValue(path('backend')) ??
                        form.getFieldValue('backend')) !==
                        backendOptionsMap.voxBox
                    }
                    classNames={{
                      popup: {
                        root: 'cascader-popup-wrapper gpu-selector'
                      }
                    }}
                    styles={{
                      popup: {
                        listItem: {
                          maxWidth: 'unset'
                        }
                      }
                    }}
                    maxTagCount={1}
                    label={intl.formatMessage({
                      id: 'models.form.gpuselector'
                    })}
                    options={isDockerSlice ? dockerSliceOptions : gpuOptions}
                    showCheckedStrategy="SHOW_CHILD"
                    optionNode={GPUCard}
                    getPopupContainer={(triggerNode) => triggerNode.parentNode}
                    notFoundContent={intl.formatMessage({
                      id: 'models.form.gpus.notfound'
                    })}
                    onChange={handleGpuSelectorChange}
                  ></SealCascader>
                </Form.Item>
                {isDockerSlice &&
                  (['memory_percent', 'compute_percent'] as const).map(
                    (field) => (
                      <Form.Item
                        key={field}
                        name={path('gpu_selector', 'docker_slice', field)}
                        rules={[
                          {
                            required: true,
                            validator: async (_, value) => {
                              if (!isDockerSlicePercent(value)) {
                                throw new Error(
                                  intl.formatMessage({
                                    id: 'models.form.dockerSlice.percent'
                                  })
                                );
                              }
                            }
                          }
                        ]}
                      >
                        <NumberSelection
                          min={1}
                          max={100}
                          step={1}
                          maxCount={4}
                          presetValues={[10, 20, 30, 50]}
                          alwaysShowInput
                          required
                          label={intl.formatMessage({
                            id:
                              field === 'memory_percent'
                                ? 'models.form.dockerSlice.memory'
                                : 'models.form.dockerSlice.compute'
                          })}
                        />
                      </Form.Item>
                    )
                  )}
                <Form.Item
                  name={path('gpu_selector', 'gpus_per_replica')}
                  hidden={isDockerSlice}
                  style={{ marginBottom: 12 }}
                >
                  <SealSelect
                    label={intl.formatMessage({
                      id: 'models.form.gpusperreplica'
                    })}
                    allowNull
                    options={[
                      {
                        label: intl.formatMessage({
                          id: 'common.options.auto'
                        }),
                        value: null
                      },
                      { label: '1', value: 1 },
                      { label: '2', value: 2 },
                      { label: '4', value: 4 },
                      { label: '8', value: 8 },
                      { label: '16', value: 16 }
                    ]}
                    description={
                      <TooltipList list={GPUsPerReplicaTips}></TooltipList>
                    }
                    popupRender={(originNode) => (
                      <div>
                        {originNode}
                        <InputWrapper>
                          <InputNumber
                            min={1}
                            max={64}
                            step={1}
                            style={{ width: '100%' }}
                            defaultValue={
                              GPUsPerReplicas === -1 ? null : GPUsPerReplicas
                            }
                            placeholder={intl.formatMessage({
                              id: 'models.form.gpuPerReplica.tips'
                            })}
                            value={
                              GPUsPerReplicas === -1 ? null : GPUsPerReplicas
                            }
                            onChange={handleGpusPerReplicasChange}
                          />
                        </InputWrapper>
                      </div>
                    )}
                  />
                </Form.Item>
              </>
            )}
          </div>
        )}
      {scheduleType === ScheduleValueMap.Auto && (
        <>
          {/* `RoleSpec` has no `placement_strategy`, so a role always runs the
            model's. Rendering the field per role would be a control that
            silently does nothing — the one failure mode this feature exists to
            avoid — so the prefix is what takes it out of the section.

            The prefix is the whole of the test: a PD group never reaches the
            model-level branch either, because the mount site drops the entire
            scheduling card under PD (`forms/index.tsx`). Which is the right
            answer for a group too — `placement_strategy` spreads or bin-packs
            a model's REPLICAS, and a group has none; where its members may sit
            is «KV transfer locality» instead, and rendering both would be two
            placement policies that can contradict each other. */}
          {!namePrefix && (
            <Form.Item<FormData> name="placement_strategy">
              <SealSelect
                label={intl.formatMessage({
                  id: 'resources.form.placementStrategy'
                })}
                options={placementStrategyOptions}
                description={
                  <TooltipList list={placementStrategyTips}></TooltipList>
                }
              ></SealSelect>
            </Form.Item>
          )}
          <LabelSelectorProvider value={{ options: workerLabelOptions }}>
            <Form.Item<FormData>
              name={path('worker_selector')}
              rules={[
                ({ getFieldValue }) => ({
                  validator(rule, value) {
                    if (
                      scheduleType === ScheduleValueMap.Auto &&
                      _.keys(value).length > 0
                    ) {
                      if (_.some(_.keys(value), (k: string) => !value[k])) {
                        return Promise.reject(
                          intl.formatMessage(
                            {
                              id: 'common.validate.value'
                            },
                            {
                              name: intl.formatMessage({
                                id: 'models.form.selector'
                              })
                            }
                          )
                        );
                      }
                    }
                    return Promise.resolve();
                  }
                })
              ]}
            >
              <LabelSelector
                isAutoComplete
                label={intl.formatMessage({
                  id: 'resources.form.workerSelector'
                })}
                onBlur={handleSelectorOnBlur}
                onDelete={handleDeleteWorkerSelector}
                description={
                  <span>
                    {intl.formatMessage({
                      id: 'resources.form.workerSelector.description'
                    })}
                  </span>
                }
              ></LabelSelector>
            </Form.Item>
          </LabelSelectorProvider>
        </>
      )}
    </>
  );
};

export default ScheduleTypeForm;
