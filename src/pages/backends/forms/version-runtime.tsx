import { Select as SealSelect, useAppUtils } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Form, Input } from 'antd';
import type { ReactNode } from 'react';
import { frameworks } from '../config';
import type { BackendVersionDefinition } from '../config/types';

const platforms = ['linux/arm64', 'linux/amd64'];

const VersionRuntime = ({
  index,
  builtInConductor,
  builtInRouter,
  optionRender
}: {
  index: number;
  builtInConductor?: boolean;
  builtInRouter?: boolean;
  optionRender: (option: any) => ReactNode;
}) => {
  const intl = useIntl();
  const form = Form.useFormInstance();
  const { getRuleMessage } = useAppUtils();
  const path = ['version_configs', index];
  const declaration: BackendVersionDefinition['kv_conductor'] =
    Form.useWatch([...path, 'kv_conductor'], { form, preserve: true }) ??
    form.getFieldValue([...path, 'kv_conductor']);
  const roleLabel = 'backend.kvConductor.platform';
  const frameworkName = [index, 'custom_framework'];
  return (
    <>
      {declaration?.platform ? (
        <Form.Item name={frameworkName} hidden>
          <Input />
        </Form.Item>
      ) : (
        <Form.Item
          name={frameworkName}
          rules={[
            {
              required: true,
              message: getRuleMessage('select', 'backend.framework')
            }
          ]}
        >
          <SealSelect
            listHeight={288}
            label={intl.formatMessage({ id: 'backend.framework' })}
            options={frameworks}
            optionRender={optionRender}
            required
          />
        </Form.Item>
      )}
      {!builtInRouter && (
        <Form.Item
          name={[index, 'kv_conductor']}
          getValueProps={(value) => ({ value: value?.platform })}
          getValueFromEvent={(platform) =>
            platform ? { platform } : undefined
          }
          rules={
            builtInConductor
              ? [
                  {
                    required: true,
                    message: getRuleMessage('select', roleLabel)
                  }
                ]
              : undefined
          }
        >
          <SealSelect
            label={intl.formatMessage({ id: roleLabel })}
            description={intl.formatMessage({
              id: 'backend.kvConductor.platform.tips'
            })}
            options={platforms.map((value) => ({ value, label: value }))}
            required={builtInConductor}
            allowClear={!builtInConductor}
            onChange={(platform) => {
              if (!platform) return;
              form.setFieldValue([...path, 'custom_framework'], 'cpu');
              form.setFieldValue([...path, 'pd_router'], undefined);
            }}
          />
        </Form.Item>
      )}
    </>
  );
};

export default VersionRuntime;
