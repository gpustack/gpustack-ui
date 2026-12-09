import {
  Input as CInput,
  LabelSelector,
  ModalFooter,
  ScrollerModal,
  useSubmitLock
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Form } from 'antd';
import _ from 'lodash';
import React from 'react';
import 'simplebar-react/dist/simplebar.min.css';

interface GPULabelsFormData {
  name: string;
  labels: Record<string, string>;
}

type UpdateGPULabelsProps = {
  open: boolean;
  onCancel: () => void;
  onOk: (labels: Record<string, string>) => Promise<void>;
  data: GPULabelsFormData;
  batch?: boolean;
  count?: number;
};

const UpdateGPULabels: React.FC<UpdateGPULabelsProps> = (props) => {
  const { open, onCancel, data, onOk, batch, count } = props || {};
  const intl = useIntl();
  const [form] = Form.useForm<GPULabelsFormData>();
  const labels = Form.useWatch('labels', form);
  const { loading, guard, run, release } = useSubmitLock();
  const emptyBatch = !!batch && !Object.keys(labels || {}).length;

  const handleSubmit = () => {
    if (!emptyBatch) {
      guard(() => form.submit());
    }
  };

  const handleFinish = async (values: GPULabelsFormData) => {
    await run(() => onOk(values.labels || {}));
  };

  return (
    <ScrollerModal
      title={intl.formatMessage({
        id: batch ? 'resources.gpu.setLabels' : 'resources.gpu.edit'
      })}
      open={open}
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
          okText={
            batch
              ? intl.formatMessage({ id: 'resources.gpu.setLabels' })
              : undefined
          }
          okBtnProps={{
            disabled: emptyBatch,
            style: { width: 'auto', minWidth: 88 }
          }}
        />
      }
    >
      <Form
        name="updateGPULabels"
        form={form}
        onFinish={handleFinish}
        onFinishFailed={release}
        preserve={false}
        clearOnDestroy={true}
        initialValues={{
          name: batch
            ? intl.formatMessage(
                { id: 'resources.gpu.setLabels.count' },
                { count }
              )
            : data.name,
          labels: batch ? {} : data.labels
        }}
      >
        <Form.Item<GPULabelsFormData> name="name">
          <CInput.Input
            label={intl.formatMessage({
              id: 'common.table.name'
            })}
            disabled
          />
        </Form.Item>
        <Form.Item<GPULabelsFormData>
          name="labels"
          extra={
            batch
              ? intl.formatMessage({ id: 'resources.gpu.setLabels.hint' })
              : undefined
          }
          rules={[
            () => ({
              validator(_rule, value) {
                if (_.keys(value).length > 0) {
                  if (
                    _.some(
                      _.keys(value),
                      (k: string) => !k || k.includes('=') || !value[k]
                    )
                  ) {
                    return Promise.reject(
                      intl.formatMessage(
                        {
                          id: 'common.validate.value'
                        },
                        {
                          name: intl.formatMessage({
                            id: 'resources.form.label'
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
            label={intl.formatMessage({
              id: 'resources.table.labels'
            })}
            btnText={intl.formatMessage({ id: 'common.button.addLabel' })}
          />
        </Form.Item>
      </Form>
    </ScrollerModal>
  );
};

export default UpdateGPULabels;
