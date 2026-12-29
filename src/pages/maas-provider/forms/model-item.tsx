import { PageAction } from '@/config';
import CategorySelect from '@/pages/_components/category-select';
import { modelCategoriesMap } from '@/pages/llmodels/config';
import {
  CheckCircleFilled,
  LoadingOutlined,
  WarningFilled
} from '@ant-design/icons';
import { AutoComplete } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Form, message, Tooltip } from 'antd';
import React, { useMemo } from 'react';
import styled from 'styled-components';
import { useFormContext } from '../config/form-context';
import { isDecisionServiceType } from '../config/providers';
import { FormData, ProviderModel } from '../config/types';
import {
  useTestDecisionModel,
  useTestProviderModel
} from '../hooks/use-query-provider-models';
import { isSavedTokenless, isStoredTokenHash } from './serialize-api-tokens';

const SelectWrapper = styled.div`
  width: 100%;
  display: grid;
  grid-template-columns: 265px 160px max-content;
  align-items: center;
  gap: 8px;
  .icon-wrapper {
    display: flex;
    align-items: center;
    height: 100%;
  }
`;

interface ModelItemProps {
  onOpenChange?: (open: boolean) => void;
  onChange: (data: ProviderModel) => void;
  providerModelList: Global.BaseOption<
    string,
    {
      category: string;
      accessible: boolean;
    }
  >[];
  selectedModelList: ProviderModel[];
  item: ProviderModel;
  loading?: boolean;
}

const ModelItem: React.FC<ModelItemProps> = ({
  onOpenChange,
  onChange,
  loading,
  providerModelList,
  selectedModelList,
  item
}) => {
  const intl = useIntl();
  const form = Form.useFormInstance<FormData>();
  const { runTestModel, loading: testLoading } = useTestProviderModel();
  const { runTestDecisionModel, loading: decisionTestLoading } =
    useTestDecisionModel();
  const { id, action, currentData, destinationChanged, getCustomConfig } =
    useFormContext();
  const [openTip, setOpenTip] = React.useState(false);
  // A decision service's models are decision engines: no category of their
  // own to pick (fixed "decision") and nothing to "test" like an LLM.
  const isSystemone = isDecisionServiceType(
    Form.useWatch(['config', 'type'], form)
  );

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

  const handleTestModel = async () => {
    const currentAPIKey = form.getFieldValue('api_key') || '';
    const customConfig = getCustomConfig?.() || {};
    const hasCustomEndpoint = Object.entries(customConfig).some(
      ([key, value]) => key.endsWith('CustomUrl') && !!value
    );
    // The saved-provider endpoint (/{id}/test-model) rejects a provider whose
    // stored token list is empty — warn instead of firing a doomed request.
    if (isSavedTokenless(action, currentData, currentAPIKey)) {
      message.warning(
        intl.formatMessage({
          id: 'providers.form.tokens.savedTokenlessWarning'
        })
      );
      return;
    }
    if (destinationChanged && isStoredTokenHash(currentAPIKey, currentData)) {
      message.warning(
        intl.formatMessage({
          id: 'providers.form.tokens.reenterToTestOrPull'
        })
      );
      return;
    }
    const useUnscopedEmptyToken =
      destinationChanged && !currentAPIKey && hasCustomEndpoint;
    if (destinationChanged && !currentAPIKey && !useUnscopedEmptyToken) {
      message.warning(
        intl.formatMessage({
          id: 'providers.form.tokens.reenterToTestOrPull'
        })
      );
      return;
    }
    const proxyConfigEnabled = form.getFieldValue('proxy_enabled');
    const res = await runTestModel({
      id: useUnscopedEmptyToken ? 0 : generateID(),
      data: {
        model_name: item.name,
        api_token: useUnscopedEmptyToken
          ? ''
          : (generateCurrentAPIKey(currentAPIKey) as string),
        proxy_url: proxyConfigEnabled
          ? form.getFieldValue('proxy_url') || null
          : null,
        config: {
          type: form.getFieldValue(['config', 'type']) || '',
          ...customConfig
        }
      }
    });
    onChange({
      ...item,
      accessible: res.accessible
    });
  };

  // Decision-service test (§13.2): one call to POST {endpoint}/v1/systemone
  // via /test-decision-model — any 2xx validates endpoint + token + decision
  // path. The saved-provider variant defaults the token to the first stored
  // api_tokens and the config to the stored one, so only model_name rides
  // along here.
  const handleTestDecisionModel = async () => {
    try {
      const currentAPIKey = form.getFieldValue('api_key') || '';
      // Same saved-tokenless limitation as the inference test above.
      if (isSavedTokenless(action, currentData, currentAPIKey)) {
        message.warning(
          intl.formatMessage({
            id: 'providers.form.tokens.savedTokenlessWarning'
          })
        );
        return;
      }
      if (destinationChanged && isStoredTokenHash(currentAPIKey, currentData)) {
        message.warning(
          intl.formatMessage({
            id: 'providers.form.tokens.reenterToTestOrPull'
          })
        );
        return;
      }
      const proxyConfigEnabled = form.getFieldValue('proxy_enabled');
      const apiKey = generateCurrentAPIKey(currentAPIKey);
      const res = await runTestDecisionModel({
        id: generateID(),
        data: {
          model_name: item.name || undefined,
          // Keep `undefined` only when reusing a stored hash; an explicitly
          // cleared field sends `""` so the backend runs an unauthenticated
          // check instead of falling back to stored tokens.
          api_token: apiKey,
          proxy_url: proxyConfigEnabled
            ? form.getFieldValue('proxy_url') || null
            : null,
          config: {
            type: form.getFieldValue(['config', 'type']) || '',
            endpoint: form.getFieldValue(['config', 'endpoint']) || undefined
          }
        }
      });
      onChange({
        ...item,
        accessible: res?.accessible
      });
    } catch {
      // Error is handled by useRequest's onError callback
    }
  };

  const handleOnChange = (value: string, option: any) => {
    onChange({
      ...option,
      name: value,
      // Decision engines always carry the fixed "decision" category.
      category: isSystemone ? 'decision' : option?.category
    });
  };

  const handleOnCategoryChange = (value: string) => {
    onChange({
      ...item,
      category: value
    });
  };

  const handleOnBlur = (e: any) => {
    const value = e.target.value;

    const isDuplicate = selectedModelList.some(
      (model) => model.name === value && model !== item
    );
    setOpenTip(isDuplicate);
    // if duplicate, clear the value, and close the tooltip after 2 seconds
    if (isDuplicate) {
      onChange({
        ...item,
        name: ''
      });
    }
  };

  const renderSuffixIcon = () => {
    if (testLoading) {
      return <LoadingOutlined />;
    }
    if (item.accessible === true) {
      return (
        <CheckCircleFilled
          style={{ color: 'var(--ant-color-success)', fontSize: 14 }}
        />
      );
    }
    if (item.accessible === false) {
      return (
        <WarningFilled
          style={{ color: 'var(--ant-color-warning)', fontSize: 14 }}
        />
      );
    }
    return null;
  };

  // filter out already selected models, but keep the current one
  const selectedModelSet = useMemo(() => {
    return new Set(selectedModelList?.map((model) => model.name));
  }, [selectedModelList]);

  const filteredOptions = useMemo(() => {
    return providerModelList.filter((model) => {
      return model.value === item.name || !selectedModelSet.has(model.value);
    });
  }, [providerModelList, item.name, selectedModelSet]);

  React.useEffect(() => {
    if (openTip) {
      const timerId = setTimeout(() => setOpenTip(false), 2000);
      return () => clearTimeout(timerId);
    }
    return () => {};
  }, [openTip]);

  return (
    <SelectWrapper>
      <Tooltip
        title={intl.formatMessage({ id: 'providers.form.model.duplicate' })}
        open={openTip}
      >
        <span>
          <AutoComplete
            loading={loading}
            allowClear
            showSearch={{
              filterOption: (inputValue, option: any) => {
                return (
                  option!.value
                    .toLowerCase()
                    .includes(inputValue.toLowerCase()) ||
                  option.label
                    ?.toString()
                    .toLowerCase()
                    .includes(inputValue.toLowerCase())
                );
              }
            }}
            onOpenChange={onOpenChange}
            suffixIcon={renderSuffixIcon()}
            value={item.name}
            onChange={handleOnChange}
            onBlur={handleOnBlur}
            options={filteredOptions}
            placeholder={intl.formatMessage({ id: 'providers.table.models' })}
          />
        </span>
      </Tooltip>
      <CategorySelect
        // A decision service's models are all decision engines: the category
        // cell shows a fixed read-only "Decision" value (server contract,
        // never user-chosen) and takes no interaction.
        disabled={isSystemone}
        value={isSystemone ? 'decision' : item.category}
        onChange={isSystemone ? undefined : handleOnCategoryChange}
        emptyOption={isSystemone ? undefined : 'other'}
        categoryValues={isSystemone ? [modelCategoriesMap.decision] : undefined}
        placeholder={intl.formatMessage({
          id: 'models.form.categories'
        })}
      />
      <Tooltip
        title={intl.formatMessage({
          id: isSystemone
            ? 'providers.form.decisionTest.tips'
            : 'providers.form.model.test.tips'
        })}
      >
        <Button
          type="link"
          size="small"
          // Same Test button as inference providers; for a decision service
          // it fires a decision round-trip instead of an inference call.
          onClick={isSystemone ? handleTestDecisionModel : handleTestModel}
          disabled={
            isSystemone
              ? !item.name
              : item.category !== modelCategoriesMap.llm || !item.name
          }
        >
          {(isSystemone ? decisionTestLoading : testLoading) ? (
            <LoadingOutlined />
          ) : (
            intl.formatMessage({ id: 'providers.form.model.test' })
          )}
        </Button>
      </Tooltip>
    </SelectWrapper>
  );
};

export default ModelItem;
