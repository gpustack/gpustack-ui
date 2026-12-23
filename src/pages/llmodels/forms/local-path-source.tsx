import { Input as CInput, TooltipList, useAppUtils } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Form } from 'antd';
import _ from 'lodash';
import React, { useEffect, useRef } from 'react';
import { DeployFormKeyMap, localPathTipsList, modelSourceMap } from '../config';
import { useFormContext } from '../config/form-context';
import { FormData } from '../config/types';
import { backendOptionsMap } from '../constants/backend-parameters';
import useCheckBackend from '../hooks/use-check-backend';

const LOCAL_PATH_CHANGE_DEBOUNCE_MS = 300;

const LocalPathForm: React.FC = () => {
  const { checkOnlyAscendNPU } = useCheckBackend();
  const form = Form.useFormInstance();
  const source = Form.useWatch('source', form);
  const {
    formKey,
    gpuOptions,
    flatBackendOptions,
    onValuesChange,
    onBackendChange
  } = useFormContext();
  const { getRuleMessage } = useAppUtils();
  const intl = useIntl();
  const localPathCache = useRef<string>(form.getFieldValue('local_path') || '');
  const onValuesChangeRef = useRef(onValuesChange);
  onValuesChangeRef.current = onValuesChange;
  const localPathTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    return () => {
      clearTimeout(localPathTimer.current);
    };
  }, []);

  if (
    ![modelSourceMap.local_path_value].includes(source) ||
    formKey === DeployFormKeyMap.CATALOG
  ) {
    return null;
  }

  const notifyLocalPathChange = () => {
    clearTimeout(localPathTimer.current);
    localPathTimer.current = undefined;
    if (form.getFieldValue('source') !== modelSourceMap.local_path_value) {
      return;
    }
    // Pass an empty patch so DataForm's handleOnValuesChange does not filter
    // this committed local_path update through DO_NOT_TRIGGER_CHECK_COMPATIBILITY.
    onValuesChangeRef.current?.({}, form.getFieldsValue());
  };

  const handleOnChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    clearTimeout(localPathTimer.current);
    if (!e?.target?.value?.trim()) {
      notifyLocalPathChange();
      return;
    }
    localPathTimer.current = setTimeout(
      notifyLocalPathChange,
      LOCAL_PATH_CHANGE_DEBOUNCE_MS
    );
  };

  const handleOnBlur = () => {
    notifyLocalPathChange();
  };

  const handleLocalPathBlur = async (e: any) => {
    const value = e.target.value;
    if (value === localPathCache.current || !value) {
      return;
    }
    const isEndwithGGUF = _.endsWith(value, '.gguf');
    const isBlobFile = value.split('/').pop().includes('sha256');
    let backend = form.getFieldValue('backend');
    const oldBackend = backend;

    if (isEndwithGGUF || isBlobFile) {
      backend = backendOptionsMap.llamaBox;
    } else if (
      !isEndwithGGUF &&
      !isBlobFile &&
      backend === backendOptionsMap.llamaBox
    ) {
      backend = checkOnlyAscendNPU(gpuOptions || [])
        ? backendOptionsMap.ascendMindie
        : backendOptionsMap.vllm;
    }
    form.setFieldValue('backend', backend);

    await new Promise((resolve) => {
      setTimeout(() => {
        resolve(true);
      }, 0);
    });

    if (oldBackend !== backend) {
      const option = flatBackendOptions.find((item) => item.value === backend);
      onBackendChange?.(backend, option);
    } else {
      notifyLocalPathChange();
    }
  };

  const handleOnFocus = () => {
    localPathCache.current = form.getFieldValue('local_path');
  };

  return (
    <>
      <Form.Item<FormData>
        name="local_path"
        key="local_path"
        rules={[
          {
            required: true,
            message: getRuleMessage('input', 'models.form.filePath')
          }
        ]}
      >
        <CInput.Input
          allowClear
          required
          onFocus={handleOnFocus}
          onChange={handleOnChange}
          onBlur={handleOnBlur}
          label={intl.formatMessage({ id: 'models.form.filePath' })}
          description={<TooltipList list={localPathTipsList}></TooltipList>}
        ></CInput.Input>
      </Form.Item>
    </>
  );
};

export default LocalPathForm;
