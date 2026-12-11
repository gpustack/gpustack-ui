import { QuestionCircleOutlined } from '@ant-design/icons';
import {
  Input as CInput,
  ModalFooter,
  ScrollerModal,
  Textarea as SealTextArea,
  useSubmitLock
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex, Form, Tooltip, message } from 'antd';
import React from 'react';
import { updateGPUDevice } from '../apis';
import { GPUDeviceItem } from '../config/types';

const useGPUMaintenance = ({ fetchData }: { fetchData: () => void }) => {
  const intl = useIntl();
  const [form] = Form.useForm();
  const { loading, guard, run, release } = useSubmitLock();
  const [openStatus, setOpenStatus] = React.useState<{
    open: boolean;
    currentData: GPUDeviceItem;
  }>({
    open: false,
    currentData: {} as GPUDeviceItem
  });

  const handleSubmit = () => {
    guard(() => form.submit());
  };

  const onCancel = () => {
    setOpenStatus({
      open: false,
      currentData: {} as GPUDeviceItem
    });
  };

  const onOk = async (values: { remark?: string }) => {
    if (!openStatus.currentData?.id) {
      return;
    }
    await run(async () => {
      try {
        await updateGPUDevice(openStatus.currentData.id, {
          maintenance: {
            enabled: true,
            message: values.remark || null
          }
        });
        message.success(intl.formatMessage({ id: 'common.message.success' }));
        fetchData();
        onCancel();
      } catch (error: any) {
        if (!error?.response?.status) {
          message.error(
            error?.message || intl.formatMessage({ id: 'common.message.fail' })
          );
        }
      }
    });
  };

  const handleStopMaintenance = async (row: GPUDeviceItem) => {
    try {
      await updateGPUDevice(row.id, {
        maintenance: {
          enabled: false,
          message: null
        }
      });
      message.success(intl.formatMessage({ id: 'common.message.success' }));
      fetchData();
      onCancel();
    } catch (error: any) {
      if (!error?.response?.status) {
        message.error(
          error?.message || intl.formatMessage({ id: 'common.message.fail' })
        );
      }
    }
  };

  const gpuDisplayName = openStatus.currentData.id
    ? `${openStatus.currentData.name} (${openStatus.currentData.worker_name}:${openStatus.currentData.index})`
    : '';

  const MaintenanceModal = (
    <ScrollerModal
      title={
        <Flex align="center" gap={6}>
          <span>
            {intl.formatMessage({ id: 'resources.gpu.maintenance.title' })}
          </span>
          <Tooltip
            title={intl.formatMessage({
              id: 'resources.gpu.maintenance.tips'
            })}
          >
            <QuestionCircleOutlined
              style={{
                color: 'var(--ant-color-text-tertiary)',
                fontSize: 14,
                cursor: 'pointer'
              }}
            />
          </Tooltip>
        </Flex>
      }
      open={openStatus.open}
      centered={true}
      onCancel={onCancel}
      destroyOnHidden={true}
      closeIcon={true}
      mask={{
        closable: false
      }}
      keyboard={false}
      width={600}
      maxContentHeight={'max(calc(100vh - 300px), 500px)'}
      footer={
        <ModalFooter
          onOk={handleSubmit}
          onCancel={onCancel}
          loading={loading}
        />
      }
    >
      <Form
        form={form}
        onFinish={onOk}
        onFinishFailed={release}
        preserve={false}
        clearOnDestroy={true}
        initialValues={{
          name: gpuDisplayName
        }}
      >
        <Form.Item name="name">
          <CInput.Input
            label={intl.formatMessage({ id: 'common.table.name' })}
            disabled
          />
        </Form.Item>
        <Form.Item name="remark">
          <SealTextArea
            label={intl.formatMessage({
              id: 'resources.worker.maintenance.remark'
            })}
            autoSize={{ minRows: 4, maxRows: 6 }}
          />
        </Form.Item>
      </Form>
    </ScrollerModal>
  );

  return {
    MaintenanceModal,
    handleStopMaintenance,
    setOpenStatus
  };
};

export default useGPUMaintenance;
