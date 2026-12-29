import { PageAction } from '@/config';
import { PageActionType } from '@/config/types';
import { json2Yaml, yaml2Json } from '@/pages/backends/config';
import {
  AlertBlockInfo,
  CollapsePanel,
  IconFont,
  ScrollSpyTabs,
  useFinishFailed,
  useScrollActiveChange,
  useWrapperContext
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Form } from 'antd';
import _ from 'lodash';
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState
} from 'react';
import FormContext from '../config/form-context';
import { ProviderEnum } from '../config/providers';
import {
  FormData,
  MaasProviderItem as ListItem,
  ProviderModel
} from '../config/types';
import useProviderRequiredFields from '../hooks/use-provider-required-fields';
import AdvanceConfig from './advance-config';
import Basic from './basic';
import {
  buildProviderSubmitPayload,
  hasProviderDestinationChanged,
  hasRetainedStoredTokens,
  isStoredTokenHash,
  normalizeConfig,
  ProviderSubmitPayload
} from './serialize-api-tokens';
import SupportedModels from './supported-models';

export interface CredentialsClearedNotice {
  primary: boolean;
  fallback: boolean;
  fallbackCount: number;
}

interface ProviderFormProps {
  ref?: any;
  action: PageActionType;
  currentData?: ListItem; // Used when action is EDIT
  onFinish: (values: ProviderSubmitPayload) => Promise<void>;
  onFinishFailed?: (errorInfo: any) => void;
  onCredentialsClearedNoticeChange?: (notice: CredentialsClearedNotice) => void;
}

const TABKeysMap = {
  BASIC: 'basic',
  SUPPORTEDMODELS: 'supportedModels',
  ADVANCED: 'advanced'
};

const requiredFields = {
  [TABKeysMap.BASIC]: {
    sort: 1,
    fields: ['name', 'config', 'api_key']
  },
  [TABKeysMap.SUPPORTEDMODELS]: {
    sort: 2,
    fields: ['models']
  },
  [TABKeysMap.ADVANCED]: {
    sort: 3,
    fields: ['api_tokens', 'proxy_url']
  }
};

const ProviderForm: React.FC<ProviderFormProps> = forwardRef((props, ref) => {
  const {
    action,
    currentData,
    onFinish,
    onFinishFailed,
    onCredentialsClearedNoticeChange
  } = props;
  const intl = useIntl();
  const providerRequiredFieldsMap = useProviderRequiredFields();
  const [form] = Form.useForm();
  const { getScrollElementScrollableHeight } = useWrapperContext();
  const configType = Form.useWatch(['config', 'type'], form);
  const scrollTabsRef = useRef<any>(null);
  const advanceRef = useRef<any>(null);
  const {
    activeKey,
    collapseKeys,
    handleActiveChange,
    handleOnCollapseChange,
    updateActiveKey
  } = useScrollActiveChange({
    initalActiveKeys: [TABKeysMap.BASIC],
    initialCollapseKeys: [TABKeysMap.SUPPORTEDMODELS]
  });

  const segmentOptions = [
    {
      value: TABKeysMap.BASIC,
      label: intl.formatMessage({ id: 'common.title.basicInfo' }),
      icon: <IconFont type="icon-basic" />,
      field: 'name'
    },
    {
      value: TABKeysMap.SUPPORTEDMODELS,
      label: intl.formatMessage({ id: 'providers.table.models' }),
      icon: <IconFont type="icon-models" />,
      field: 'supportedModels'
    },
    {
      value: TABKeysMap.ADVANCED,
      label: intl.formatMessage({ id: 'resources.form.advanced' }),
      icon: <IconFont type="icon-settings" />,
      field: 'advanceConfig'
    }
  ];

  const providerFields = useMemo(() => {
    const currentProviderFields = providerRequiredFieldsMap[configType] || [];
    return currentProviderFields;
  }, [providerRequiredFieldsMap, configType]);

  const qwenDomain = Form.useWatch(['config', 'qwenDomain'], form);
  const modelList = Form.useWatch('models', form);
  // preserve: true reads seeded values even while the Advanced collapse panel
  // is closed (so proxy_enabled, proxy_url, api_tokens, and custom_config are
  // not misread as unset before the user expands Advanced).
  const watchedConfig = Form.useWatch('config', { form, preserve: true });
  const watchedProxyEnabled = Form.useWatch('proxy_enabled', {
    form,
    preserve: true
  });
  const watchedProxyUrl = Form.useWatch('proxy_url', { form, preserve: true });
  const watchedCustomConfig = Form.useWatch('custom_config', {
    form,
    preserve: true
  });
  const watchedApiKey = Form.useWatch('api_key', { form, preserve: true });
  const watchedApiTokens = Form.useWatch('api_tokens', {
    form,
    preserve: true
  });

  const [seededRecord, setSeededRecord] = useState<ListItem | undefined>(
    undefined
  );

  const destinationChanged = useMemo(() => {
    if (
      (action !== PageAction.EDIT && action !== PageAction.COPY) ||
      !(currentData?.api_tokens || []).length ||
      seededRecord !== currentData ||
      !watchedConfig?.type
    ) {
      return false;
    }
    let parsedCustomConfig: Record<string, any> = {};
    if (watchedCustomConfig) {
      try {
        parsedCustomConfig = yaml2Json(watchedCustomConfig) || {};
      } catch {
        parsedCustomConfig = {};
      }
    }
    const formConfigKeys = [
      'type',
      ...providerFields.map((item: { name: string }) => item.name)
    ];
    const mergedConfig = {
      ...normalizeConfig(_.pick(watchedConfig || {}, formConfigKeys)),
      ...parsedCustomConfig
    };
    const effectiveProxyUrl = watchedProxyEnabled
      ? watchedProxyUrl || null
      : null;
    return hasProviderDestinationChanged(
      currentData,
      mergedConfig,
      effectiveProxyUrl
    );
  }, [
    action,
    currentData,
    providerFields,
    seededRecord,
    watchedConfig,
    watchedCustomConfig,
    watchedProxyEnabled,
    watchedProxyUrl
  ]);

  const reenterApiKeysRequired = useMemo(
    () =>
      destinationChanged &&
      hasRetainedStoredTokens(
        { api_key: watchedApiKey, api_tokens: watchedApiTokens },
        currentData,
        action
      ),
    [destinationChanged, watchedApiKey, watchedApiTokens, currentData, action]
  );

  // Track stored hashes that were auto-cleared when the destination changed so
  // reverting the URL/proxy restores them merged with any newly typed keys.
  const autoClearedRef = useRef<{
    primary?: string;
    fallbacks: string[];
    typedFallbackBaseline: number;
  }>({ fallbacks: [], typedFallbackBaseline: 0 });
  const [primaryKeyAutoCleared, setPrimaryKeyAutoCleared] = useState(false);
  const [fallbackKeysAutoCleared, setFallbackKeysAutoCleared] = useState(false);
  const [clearedFallbackCount, setClearedFallbackCount] = useState(0);

  const clearAutoClearedKeys = useCallback(() => {
    autoClearedRef.current = { fallbacks: [], typedFallbackBaseline: 0 };
    setPrimaryKeyAutoCleared(false);
    setFallbackKeysAutoCleared(false);
    setClearedFallbackCount(0);
  }, []);

  useEffect(() => {
    if (
      (action !== PageAction.EDIT && action !== PageAction.COPY) ||
      !(currentData?.api_tokens || []).length ||
      seededRecord !== currentData
    ) {
      return;
    }

    if (destinationChanged) {
      const currentKey: string = form.getFieldValue('api_key') || '';
      const currentFallbacks: string[] = form.getFieldValue('api_tokens') || [];

      if (isStoredTokenHash(currentKey, currentData)) {
        autoClearedRef.current.primary = currentKey;
        form.setFieldValue('api_key', '');
        setPrimaryKeyAutoCleared(true);
      }

      const storedFallbacks = currentFallbacks.filter((token) =>
        isStoredTokenHash(token, currentData)
      );
      if (storedFallbacks.length > 0) {
        const mergedCleared = [
          ...autoClearedRef.current.fallbacks,
          ...storedFallbacks.filter(
            (hash) => !autoClearedRef.current.fallbacks.includes(hash)
          )
        ];
        const remaining = currentFallbacks.filter(
          (token) => !isStoredTokenHash(token, currentData)
        );
        const nonEmptyRemainingCount = remaining.filter((token) =>
          Boolean(token?.trim())
        ).length;
        autoClearedRef.current.fallbacks = mergedCleared;
        autoClearedRef.current.typedFallbackBaseline = nonEmptyRemainingCount;
        form.setFieldValue('api_tokens', remaining);
        setFallbackKeysAutoCleared(true);
        setClearedFallbackCount(mergedCleared.length);
      }
      return;
    }

    // Destination matches the saved provider again: restore auto-cleared
    // masked hashes, merging fallback hashes with any non-empty typed values.
    const currentKey: string = form.getFieldValue('api_key') || '';
    if (autoClearedRef.current.primary && !currentKey) {
      form.setFieldValue('api_key', autoClearedRef.current.primary);
    }
    if (autoClearedRef.current.fallbacks.length > 0) {
      const currentFallbacks: string[] = form.getFieldValue('api_tokens') || [];
      const typedFallbacks = currentFallbacks.filter(
        (token) =>
          Boolean(token?.trim()) && !isStoredTokenHash(token, currentData)
      );
      form.setFieldValue('api_tokens', [
        ...autoClearedRef.current.fallbacks,
        ...typedFallbacks
      ]);
    }
    clearAutoClearedKeys();

    const apiKeyErrors = form.getFieldError('api_key');
    const apiTokensErrors = form.getFieldError('api_tokens');
    if (apiKeyErrors.length > 0 || apiTokensErrors.length > 0) {
      form.validateFields(['api_key', 'api_tokens']).catch(() => {});
    }
  }, [
    action,
    clearAutoClearedKeys,
    currentData,
    destinationChanged,
    form,
    seededRecord
  ]);

  // Dismiss only the primary-key notice once the user enters a replacement
  // primary key — fallback keys under Advanced stay tracked independently so
  // saved fallback keys are never silently dropped on save.
  useEffect(() => {
    if (
      primaryKeyAutoCleared &&
      watchedApiKey &&
      !isStoredTokenHash(watchedApiKey, currentData)
    ) {
      setPrimaryKeyAutoCleared(false);
    }
  }, [primaryKeyAutoCleared, watchedApiKey, currentData]);

  // Dismiss the fallback notice once the user enters enough replacement
  // fallback keys to cover the cleared count beyond any pre-existing typed
  // entries.
  useEffect(() => {
    if (!fallbackKeysAutoCleared) {
      return;
    }
    const typedCount = (watchedApiTokens || []).filter(
      (token: string) =>
        Boolean(token?.trim()) && !isStoredTokenHash(token, currentData)
    ).length;
    if (
      typedCount >=
      autoClearedRef.current.typedFallbackBaseline + clearedFallbackCount
    ) {
      setFallbackKeysAutoCleared(false);
    }
  }, [
    fallbackKeysAutoCleared,
    watchedApiTokens,
    currentData,
    clearedFallbackCount
  ]);

  const primaryRetained = Boolean(
    destinationChanged && isStoredTokenHash(watchedApiKey, currentData)
  );
  const fallbackRetainedCount = destinationChanged
    ? (watchedApiTokens || []).filter((token: string) =>
        isStoredTokenHash(token, currentData)
      ).length
    : 0;

  useEffect(() => {
    const showPrimary = Boolean(
      destinationChanged && (primaryKeyAutoCleared || primaryRetained)
    );
    const fallbackCount = Math.max(
      fallbackKeysAutoCleared ? clearedFallbackCount : 0,
      fallbackRetainedCount
    );
    const showFallback = Boolean(destinationChanged && fallbackCount > 0);
    onCredentialsClearedNoticeChange?.({
      primary: showPrimary,
      fallback: showFallback,
      fallbackCount
    });
  }, [
    destinationChanged,
    primaryKeyAutoCleared,
    primaryRetained,
    fallbackKeysAutoCleared,
    clearedFallbackCount,
    fallbackRetainedCount,
    onCredentialsClearedNoticeChange
  ]);

  // The compatible-mode image API exists only on DashScope workspace domains —
  // the legacy dashscope.aliyuncs.com answers 404 — so an image model on a
  // qwen provider without a custom domain cannot serve. The notice sits right
  // above the drawer's Save button so it is seen at submit time.
  const showQwenImageNotice =
    configType === ProviderEnum.QWEN &&
    !qwenDomain &&
    (modelList || []).some((item: ProviderModel) => item?.category === 'image');

  // the whole config, provider-specific fields included, so that get-models /
  // test-model hit the upstream the user actually typed in the form
  const getCustomConfig = () => {
    const customConfig = yaml2Json(advanceRef.current?.getYamlValue() || '');
    const config = form.getFieldValue('config') || {};
    return {
      ...normalizeConfig(config),
      ...customConfig
    };
  };

  // in edit mode this YAML is generated, not hand-written: it holds whatever
  // config keys the previous provider had beyond its own form fields. Those get
  // spread back into config on submit, so switching provider type has to drop
  // them along with the fields themselves.
  const resetCustomConfig = () => {
    form.setFieldValue('custom_config', '');
    advanceRef.current?.setYamlValue?.('');
  };

  const handleOnFinish = (values: FormData) => {
    // Note: no config.model fallback here — custom_config YAML already
    // round-trips it, and resurrecting the stored value would override an
    // explicit YAML removal.
    const data = buildProviderSubmitPayload(
      values,
      currentData,
      action,
      yaml2Json(advanceRef.current?.getYamlValue() || '')
    );
    onFinish(data);
  };

  const onTargetChange = (key: string) => {
    scrollTabsRef.current?.handleTargetChange(key);
  };

  const { handleOnFinishFailed } = useFinishFailed({
    requiredFields,
    onTargetChange,
    updateActiveKey
  });

  const handleFinishFailed = (errorInfo: any) => {
    handleOnFinishFailed(errorInfo);
    onFinishFailed?.(errorInfo);
  };

  useImperativeHandle(ref, () => ({
    submit: () => {
      form.submit();
    },
    resetFields: () => {
      form.resetFields();
    }
  }));

  useEffect(() => {
    if (
      (action === PageAction.EDIT || action === PageAction.COPY) &&
      currentData
    ) {
      // Tokenless providers (api_tokens: [] or null) are legitimate — map to
      // empty strings so the form renders instead of crashing.
      const apiTokensList = (currentData?.api_tokens || []).map(
        (item: { hash?: string } | null) => item?.hash || ''
      );
      const currentProvider = _.get(
        providerRequiredFieldsMap,
        [currentData.config?.type],
        []
      );

      const currentRequiredFields = currentProvider.map(
        (item: { name: string }) => item.name
      );

      const customConfigYaml = json2Yaml(
        _.omit(currentData.config || {}, ['type', ...currentRequiredFields]) ||
          {}
      );

      form.setFieldsValue({
        ...currentData,
        // antd nested form fields (config.type, ...) expect an object in the
        // form state — a null config from a malformed record must not leak in.
        config: currentData.config || {},
        name: currentData.name || '',
        description: currentData.description || '',
        models: (currentData.models || []).map((item) => ({
          ...item,
          category: item.category || null
        })),
        api_key: apiTokensList?.[0] || '',
        api_tokens: apiTokensList?.slice(1) || [],
        proxy_enabled: !!currentData.proxy_url,
        custom_config: customConfigYaml
      });
      advanceRef.current?.setYamlValue?.(customConfigYaml);
      clearAutoClearedKeys();
      setSeededRecord(currentData);
    } else {
      setSeededRecord(undefined);
    }
  }, [form, currentData, action, clearAutoClearedKeys]);

  return (
    <ScrollSpyTabs
      ref={scrollTabsRef}
      defaultTarget="basic"
      segmentOptions={segmentOptions}
      activeKey={activeKey}
      setActiveKey={handleActiveChange}
      segmentedTop={{
        top: 0,
        offsetTop: 96
      }}
      getScrollElementScrollableHeight={getScrollElementScrollableHeight}
    >
      <FormContext.Provider
        value={{
          action,
          id: currentData?.id,
          currentData,
          providerFields,
          destinationChanged,
          reenterApiKeysRequired,
          clearAutoClearedKeys,
          getCustomConfig: getCustomConfig,
          resetCustomConfig: resetCustomConfig
        }}
      >
        <Form
          form={form}
          onFinish={handleOnFinish}
          onFinishFailed={handleFinishFailed}
          initialValues={{
            proxy_enabled: false,
            proxy_url: '',
            proxy_timeout: 30
          }}
        >
          <Basic />
          <CollapsePanel
            activeKey={collapseKeys}
            accordion={false}
            onChange={handleOnCollapseChange}
            items={[
              // For a decision-service provider this list is the cache of the
              // decision engine models fetched via the usual「拉取模型」
              // interaction; every entry carries category "decision".
              {
                key: TABKeysMap.SUPPORTEDMODELS,
                label: intl.formatMessage({ id: 'providers.table.models' }),
                forceRender: true,
                children: <SupportedModels></SupportedModels>
              },
              {
                key: TABKeysMap.ADVANCED,
                label: intl.formatMessage({ id: 'resources.form.advanced' }),
                forceRender: true,
                children: (
                  <AdvanceConfig
                    action={action}
                    ref={advanceRef}
                  ></AdvanceConfig>
                )
              }
            ]}
          ></CollapsePanel>
          {showQwenImageNotice && (
            <AlertBlockInfo
              type="warning"
              ellipsis={false}
              style={{ marginTop: 16 }}
              message={intl.formatMessage({
                id: 'providers.form.qwenDomain.imageNotice'
              })}
            />
          )}
        </Form>
      </FormContext.Provider>
    </ScrollSpyTabs>
  );
});

export default ProviderForm;
