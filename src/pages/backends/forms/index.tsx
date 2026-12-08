import { PageActionType } from '@/config/types';
import { Form } from 'antd';
import _ from 'lodash';
import React, { forwardRef, useEffect, useImperativeHandle } from 'react';
import { BackendSourceValueMap } from '../config';
import { FormContext } from '../config/form-context';
import { FormData, ListItem } from '../config/types';
import { normalizeCommonParameters } from '../config/version-fields';
import BasicForm from './basic';
import VersionsForm from './versions-config';

type AddModalProps = {
  action: PageActionType;
  currentData?: ListItem;
  onFinish: (values: FormData) => void;
  onFinishFailed?: (errorInfo: any) => void;
  ref?: any;
};
const BackendForm: React.FC<AddModalProps> = forwardRef(
  ({ action, currentData, onFinish, onFinishFailed }, ref) => {
    const [form] = Form.useForm();
    const [activeKey, setActiveKey] = React.useState<string[]>([]);
    const backendSource = Form.useWatch('backend_source', form);

    const showCustomSuffix =
      currentData?.backend_source === BackendSourceValueMap.BUILTIN ||
      currentData?.backend_source === BackendSourceValueMap.COMMUNITY;

    const handleOnFinishFailed = (errorInfo: any) => {
      const errorFields = errorInfo.errorFields || [];
      if (errorFields.length > 0) {
        const versionError = errorFields.find((field: any) =>
          field.name.includes('version_configs')
        );
        if (versionError && versionError.name[1] != null) {
          setActiveKey([...new Set([versionError.name[1]])]);
        } else {
          setActiveKey([]);
        }
      }
      onFinishFailed?.(errorInfo);
    };

    const toDraft = (values: FormData) => {
      const data = {
        ...values,
        ...(values.common_parameters
          ? {
              common_parameters: normalizeCommonParameters(
                values.common_parameters
              )
            }
          : {}),
        backend_name:
          backendSource === BackendSourceValueMap.CUSTOM
            ? `${values.backend_name || ''}-custom`
            : values.backend_name
      };

      // add '-custom' suffix to version_no in version_configs when backendSource is BUILTIN or COMMUNITY
      data.version_configs = data.version_configs?.map((item) => {
        if (item.version_no) {
          return {
            ...item,
            version_no: [
              BackendSourceValueMap.BUILTIN,
              BackendSourceValueMap.COMMUNITY
            ].includes(backendSource)
              ? `${item.version_no}-custom`
              : item.version_no
          };
        }
        return item;
      });
      return data;
    };

    const applyFormValues = (
      values: any,
      { replaceMissingDefaultEnv = false } = {}
    ) => {
      if (!values) return;
      if ('default_env' in values || replaceMissingDefaultEnv) {
        form.setFieldsValue(_.omit(values, ['default_env']));
        form.setFieldValue('default_env', values.default_env);
        return;
      }
      form.setFieldsValue(values);
    };

    useEffect(() => {
      if (currentData && Object.keys(currentData).length > 0) {
        applyFormValues(currentData, { replaceMissingDefaultEnv: true });
      }
    }, [currentData]);

    useImperativeHandle(ref, () => ({
      resetFields: () => {
        form.resetFields();
      },
      submit: () => {
        form.submit();
      },
      setFieldsValue: (values: any) => {
        applyFormValues(values);
      },
      getFieldsValue: () => {
        return form.getFieldsValue();
      },
      getDraft: () => toDraft(form.getFieldsValue(true)),
      validateFields: async () => {
        return await form.validateFields();
      }
    }));

    return (
      <FormContext.Provider
        value={{
          action: action,
          backendSource: backendSource,
          showCustomSuffix: showCustomSuffix
        }}
      >
        <Form
          name="basicForm"
          form={form}
          onFinish={(values) => onFinish(toDraft(values))}
          preserve={false}
          scrollToFirstError={true}
          initialValues={_.omit(currentData, ['version_configs'])}
          onFinishFailed={handleOnFinishFailed}
        >
          <BasicForm></BasicForm>
          <VersionsForm
            action={action}
            currentData={currentData}
            activeKey={activeKey}
          ></VersionsForm>
        </Form>
      </FormContext.Provider>
    );
  }
);

export default BackendForm;
