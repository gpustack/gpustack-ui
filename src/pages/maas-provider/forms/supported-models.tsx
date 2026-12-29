import { PageAction } from '@/config';
import { MetadataList } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Form, message } from 'antd';
import _ from 'lodash';
import { useRef } from 'react';
import { useFormContext } from '../config/form-context';
import { isDecisionServiceType } from '../config/providers';
import { FormData, ProviderModel } from '../config/types';
import { useQueryProviderModels } from '../hooks/use-query-provider-models';
import ModelItem from './model-item';
import { isSavedTokenless, isStoredTokenHash } from './serialize-api-tokens';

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
  const isSystemone = isDecisionServiceType(configType);
  const prevConfigRef = useRef<{
    type: string;
    api_key: string;
    [key: string]: any;
  }>({ type: '', api_key: '' });
  const { id, action, currentData, destinationChanged, getCustomConfig } =
    useFormContext();

  const generateCurrentAPIKey = (currentAPIKey: string) => {
    if (
      [PageAction.EDIT, PageAction.COPY].includes(action) &&
      isStoredTokenHash(currentAPIKey, currentData)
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
    // Tokenless is legitimate for decision services and for custom-endpoint
    // (self-hosted, no-auth) providers — the backend omits the Authorization
    // header when api_tokens is empty — so only require a truthy key otherwise.
    const hasCustomEndpoint = Object.entries(current).some(
      ([key, value]) => key.endsWith('CustomUrl') && !!value
    );
    return (
      !_.isEqual(current, prevConfigRef.current) &&
      (current.api_key || isSystemone || hasCustomEndpoint) &&
      current.type
    );
  };

  const handleOpenChange = async (open: boolean) => {
    try {
      await form.validateFields(['api_key', ['config', 'type']]);

      const proxyConfigEnabled = form.getFieldValue('proxy_enabled');
      const proxyUrl = proxyConfigEnabled
        ? form.getFieldValue('proxy_url') || null
        : null;
      const currentAPIKey = form.getFieldValue('api_key') || '';
      const configType = form.getFieldValue(['config', 'type']);
      const customConfig = getCustomConfig?.();

      const currentConfig = {
        type: configType,
        api_key: currentAPIKey,
        proxy_url: proxyUrl,
        ...customConfig
      };

      // The saved-provider endpoint (/{id}/get-models) rejects a provider
      // whose stored token list is empty — warn instead of firing a request
      // that is guaranteed to fail. Manual model entry still works.
      if (isSavedTokenless(action, currentData, currentAPIKey)) {
        message.warning(
          intl.formatMessage({
            id: 'providers.form.tokens.savedTokenlessWarning'
          })
        );
        resetProviderModels();
        return;
      }

      // Stored tokens are bound to the saved destination — refuse to pull
      // models against a modified endpoint/proxy until the user enters a
      // plaintext API key.
      if (
        destinationChanged &&
        (!currentAPIKey || isStoredTokenHash(currentAPIKey, currentData))
      ) {
        message.warning(
          intl.formatMessage({
            id: 'providers.form.tokens.reenterToTestOrPull'
          })
        );
        resetProviderModels();
        return;
      }

      // Avoid repeated requests with the same API key
      if (open && checkConfigChange(currentConfig)) {
        prevConfigRef.current = {
          ...currentConfig
        };

        // the options on screen still belong to the previous config
        resetProviderModels();
        fetchProviderModels({
          id: generateID(),
          data: {
            api_token: generateCurrentAPIKey(currentAPIKey) as string,
            proxy_url: proxyUrl,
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
            ></ModelItem>
          )}
        </MetadataList>
      </Form.Item>
    </>
  );
};

export default SupportedModels;
