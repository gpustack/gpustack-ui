import { PageAction } from '@/config';
import { categoryOptions, modelCategoriesMap } from '@/pages/llmodels/config';
import {
  CheckCircleFilled,
  LoadingOutlined,
  WarningFilled
} from '@ant-design/icons';
import { Select as SealSelect } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { AutoComplete, Button, Checkbox, Form, Tooltip } from 'antd';
import React, { useMemo } from 'react';
import styled from 'styled-components';
import { useFormContext } from '../config/form-context';
import { isDecisionServiceType } from '../config/providers';
import { FormData, ProviderModel } from '../config/types';
import {
  useTestDecisionModel,
  useTestProviderModel
} from '../hooks/use-query-provider-models';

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
  showAddAllModels?: boolean;
  addAllModelsChecked?: boolean;
  addAllModelsDisabled?: boolean;
  onAddAllModels?: (checked: boolean) => void;
}

const ModelItem: React.FC<ModelItemProps> = ({
  onOpenChange,
  onChange,
  loading,
  providerModelList,
  selectedModelList,
  item,
  showAddAllModels = false,
  addAllModelsChecked = false,
  addAllModelsDisabled = false,
  onAddAllModels
}) => {
  const intl = useIntl();
  const form = Form.useFormInstance<FormData>();
  const { runTestModel, loading: testLoading } = useTestProviderModel();
  const { runTestDecisionModel, loading: decisionTestLoading } =
    useTestDecisionModel();
  const { id, action, currentData, getCustomConfig } = useFormContext();
  const [openTip, setOpenTip] = React.useState(false);
  // A decision service's models are decision engines: no category of their
  // own to pick (fixed "decision") and nothing to "test" like an LLM.
  const isSystemone = isDecisionServiceType(
    Form.useWatch(['config', 'type'], form)
  );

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

  const handleTestModel = async () => {
    const proxyConfigEnabled = form.getFieldValue('proxy_enabled');
    const customConfig = getCustomConfig?.();
    const res = await runTestModel({
      id: generateID(),
      data: {
        model_name: item.name,
        api_token: generateCurrentAPIKey(
          form.getFieldValue('api_key')
        ) as string,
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
      const apiKey = generateCurrentAPIKey(
        form.getFieldValue('api_key')
      ) as string;
      const res = await runTestDecisionModel({
        id: generateID(),
        data: {
          model_name: item.name || undefined,
          // The create-time test endpoint requires api_token to be present —
          // send an explicit empty string for a tokenless service. On edit it
          // is omitted so the backend falls back to the stored token.
          api_token: apiKey || (action === PageAction.CREATE ? '' : undefined),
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
    const normalizedValue = value?.trim?.() || '';
    onChange({
      ...option,
      name: normalizedValue,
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
    const value = e.target.value?.trim?.() || '';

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

  const renderPopup = (originNode: React.ReactElement): React.ReactElement => {
    if (!showAddAllModels) {
      return originNode;
    }

    return (
      <>
        {originNode}
        <div
          style={{
            borderTop: '1px solid var(--ant-color-border-secondary)',
            padding: '8px 12px'
          }}
          onMouseDown={(event) => event.preventDefault()}
        >
          <Checkbox
            checked={addAllModelsChecked}
            disabled={addAllModelsDisabled}
            onChange={(event) => onAddAllModels?.(event.target.checked)}
          >
            {intl.formatMessage({ id: 'providers.form.addAll' })}
          </Checkbox>
        </div>
      </>
    );
  };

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
            style={{ width: '100%' }}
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
            suffixIcon={loading ? <LoadingOutlined /> : renderSuffixIcon()}
            value={item.name}
            onChange={handleOnChange}
            onBlur={handleOnBlur}
            options={filteredOptions}
            popupRender={renderPopup}
            placeholder={intl.formatMessage({ id: 'providers.table.models' })}
          />
        </span>
      </Tooltip>
      <SealSelect
        // A decision service's models are all decision engines: the category
        // cell shows a fixed read-only "Decision" value (server contract,
        // never user-chosen) and takes no interaction.
        disabled={isSystemone}
        value={isSystemone ? 'decision' : item.category}
        onChange={isSystemone ? undefined : handleOnCategoryChange}
        options={
          isSystemone
            ? [
                {
                  label: intl.formatMessage({ id: 'providers.form.decision' }),
                  value: 'decision'
                }
              ]
            : [
                ...categoryOptions,
                {
                  label: intl.formatMessage({ id: 'common.option.other' }),
                  value: null
                }
              ]
        }
        placeholder={intl.formatMessage({
          id: 'models.form.categories'
        })}
      ></SealSelect>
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
