import { PageAction } from '@/config';
import { modelCategoriesMap } from '@/pages/llmodels/config';
import { MetadataList } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Form } from 'antd';
import _ from 'lodash';
import { useRef, useState } from 'react';
import { useFormContext } from '../config/form-context';
import { isDecisionServiceType, ProviderEnum } from '../config/providers';
import { FormData, ProviderModel } from '../config/types';
import { useQueryProviderModels } from '../hooks/use-query-provider-models';
import ModelItem from './model-item';

const SupportedModels = () => {
  const intl = useIntl();
  const {
    providerModelList,
    loading,
    fetchProviderModels,
    resetProviderModels
  } = useQueryProviderModels();
  const form = Form.useFormInstance<FormData>();
  const modelList = Form.useWatch('models', form) || [];
  const configType = Form.useWatch(['config', 'type'], form);
  const openaiCustomUrl = Form.useWatch(['config', 'openaiCustomUrl'], form);
  const apiKey = Form.useWatch('api_key', form);
  const isSystemone = isDecisionServiceType(configType);
  const [addAllModelsChecked, setAddAllModelsChecked] = useState(false);
  const prevConfigRef = useRef<{
    type: string;
    api_key: string;
    [key: string]: any;
  }>({ type: '', api_key: '' });
  const { id, action, currentData, getCustomConfig } = useFormContext();

  const generateCurrentAPIKey = (currentAPIKey: string) => {
    if (
      [PageAction.EDIT, PageAction.COPY].includes(action) &&
      currentAPIKey === currentData?.api_tokens?.[0]?.hash
    ) {
      return undefined;
    }
    return currentAPIKey;
  };

  const generateID = () => {
    if (action === PageAction.EDIT || action === PageAction.COPY) {
      return id!;
    }
    return 0;
  };

  const checkConfigChange = (current: {
    type: string;
    api_key: string;
    [key: string]: any;
  }) => {
    // A decision service may legitimately run tokenless (self-hosted
    // endpoints without auth), so only require a truthy key otherwise.
    return (
      !_.isEqual(current, prevConfigRef.current) &&
      (current.api_key || isSystemone) &&
      current.type
    );
  };

  const handleOpenChange = async (open: boolean) => {
    try {
      await form.validateFields([
        'api_key',
        ['config', 'type'],
        ['config', 'openaiCustomUrl']
      ]);

      const proxyConfigEnabled = form.getFieldValue('proxy_enabled');
      const currentAPIKey = form.getFieldValue('api_key') || '';
      const configType = form.getFieldValue(['config', 'type']);
      const customConfig = getCustomConfig?.();

      const currentConfig = {
        type: configType,
        api_key: currentAPIKey,
        ...customConfig
      };

      // Avoid repeated requests with the same API key
      if (open && checkConfigChange(currentConfig)) {
        prevConfigRef.current = {
          ...currentConfig
        };

        // the options on screen still belong to the previous config
        setAddAllModelsChecked(false);
        resetProviderModels();
        fetchProviderModels({
          id: generateID(),
          data: {
            api_token: generateCurrentAPIKey(currentAPIKey) as string,
            proxy_url: proxyConfigEnabled
              ? form.getFieldValue('proxy_url') || null
              : null,
            config: {
              type: form.getFieldValue(['config', 'type']) || '',
              ...customConfig
            }
          }
        });
      }
    } catch (error) {
      prevConfigRef.current = {
        type: '',
        api_key: ''
      };
      // If validation fails, reset the provider model list to avoid confusion
      resetProviderModels();
    }
  };

  const updateModelList = (models: ProviderModel[]) => {
    form.setFieldsValue({
      models: models
    });
  };

  const onAdd = () => {
    const newList = [...modelList];
    // A decision service's models are all decision engines — the category is
    // fixed "decision" (server contract), never user-chosen.
    newList.push({
      name: '',
      category: isSystemone ? 'decision' : undefined,
      accessible: null
    });
    updateModelList(newList);
  };

  const onDelete = (index: number) => {
    const newList = [...modelList];
    newList.splice(index, 1);
    updateModelList(newList);
  };

  const onChange = (data: ProviderModel, index: number) => {
    const dataList = form.getFieldValue('models') || [];
    const newList = [...dataList];
    newList[index] = { ...data };
    updateModelList(newList);
  };

  const handleAddAllModels = (checked: boolean) => {
    setAddAllModelsChecked(checked);
    if (!checked) {
      return;
    }

    const allModels = _.uniqBy(
      providerModelList
        .filter((model) => model.value)
        .map((model) => ({
          name: model.value,
          category: modelCategoriesMap.llm,
          accessible: model.accessible ?? null
        })),
      'name'
    );
    updateModelList(allModels);
  };

  const canAddAllModels =
    configType === ProviderEnum.OPENAI && Boolean(openaiCustomUrl?.trim());
  const addAllModelsDisabled =
    loading || !apiKey?.trim() || providerModelList.length === 0;

  return (
    <>
      <Form.Item
        name="models"
        data-field="supportedModels"
        rules={[
          {
            required: true,
            validator: async (_, value) => {
              // For a decision-service provider the list is a cache — it is
              // legitimately empty until the first「拉取模型」.
              if (isSystemone) {
                return Promise.resolve();
              }
              if (!value || value.length === 0) {
                return Promise.reject(
                  new Error(
                    intl.formatMessage({ id: 'providers.form.rules.models' })
                  )
                );
              }

              if (value.some((item: ProviderModel) => !item.name)) {
                return Promise.reject(
                  new Error(
                    intl.formatMessage({ id: 'providers.form.rules.model' })
                  )
                );
              }
              return Promise.resolve();
            }
          }
        ]}
      >
        <MetadataList
          styles={{
            wrapper: {
              paddingTop: 14
            }
          }}
          dataList={modelList}
          label=""
          btnText={intl.formatMessage({ id: 'providers.form.models.add' })}
          onAdd={onAdd}
          onDelete={onDelete}
        >
          {(item, index) => (
            <ModelItem
              key={index}
              selectedModelList={modelList}
              onOpenChange={handleOpenChange}
              onChange={(data) => onChange(data, index)}
              loading={loading}
              providerModelList={providerModelList}
              item={item}
              showAddAllModels={canAddAllModels}
              addAllModelsChecked={addAllModelsChecked}
              addAllModelsDisabled={addAllModelsDisabled}
              onAddAllModels={handleAddAllModels}
            ></ModelItem>
          )}
        </MetadataList>
      </Form.Item>
    </>
  );
};

export default SupportedModels;
