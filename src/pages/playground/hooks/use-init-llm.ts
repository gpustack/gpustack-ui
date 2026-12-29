import { useSearchParams } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import _ from 'lodash';
import { useEffect, useRef, useState } from 'react';
import { ParamsSchema } from '../config/types';
import { precisionTwoKeys } from './config';

interface MessageProps {
  modelList: Global.BaseOption<string>[];
  model?: string;
  loaded?: boolean;
  isChat?: boolean;
  ref?: any;
}

interface InitMetaOptions {
  metaKeys?: Record<string, any> | string[];
  defaultValues?: Record<string, any>;
  defaultParamsConfig?: ParamsSchema[];
}

// init not image meta, for params form
export const useInitLLmMeta = (
  props: MessageProps,
  options: InitMetaOptions
) => {
  const { modelList, model, isChat } = props;
  const {
    metaKeys = {},
    defaultValues = {},
    defaultParamsConfig = []
  } = options;
  const formRef = useRef<any>(null);
  const [searchParams] = useSearchParams();
  const [modelMeta, setModelMeta] = useState<any>({});
  const [parameters, setParamsState] = useState<any>({
    model: ''
  });
  const [paramsConfig, setParamsConfig] =
    useState<ParamsSchema[]>(defaultParamsConfig);
  const initializedRef = useRef(false);
  const hasMaxTokensField = defaultParamsConfig.some(
    (item) => item.name === 'max_tokens'
  );
  const parametersRef = useRef<any>({
    model: ''
  });
  const modelMetaRef = useRef<any>({});
  const lastDefaultMaxTokensRef = useRef<number | undefined>(undefined);
  const maxTokensCustomizedRef = useRef(false);

  const setParams = useMemoizedFn((next: any) => {
    if (typeof next === 'function') {
      const resolved = next(parametersRef.current);
      parametersRef.current = resolved;
      setParamsState(resolved);
      return;
    }
    parametersRef.current = next;
    setParamsState(next);
  });

  const updateMaxTokensConfig = (maxTokens: number) => {
    if (hasMaxTokensField) {
      const config = defaultParamsConfig.map((item) => {
        return {
          ...item,
          attrs:
            item.name === 'max_tokens'
              ? { ...item.attrs, max: maxTokens }
              : {
                  ...item.attrs
                }
        };
      });
      setParamsConfig(config);
    }
  };

  const getMaxTokens = (meta: any) => {
    const { max_model_len, n_ctx, n_slot, max_total_tokens } = meta || {};

    let max_tokens: number = 0;

    if (n_ctx && n_slot) {
      max_tokens = _.floor(_.divide(n_ctx, n_slot));
    } else if (max_model_len) {
      max_tokens = max_model_len;
    } else if (max_total_tokens) {
      max_tokens = max_total_tokens;
    }

    return {
      max_tokens: max_tokens || 16 * 1024,
      // Chat and Compare use the context window only as a slider bound.
      defaultFormValue: hasMaxTokensField
        ? undefined
        : max_tokens
          ? _.floor(_.divide(max_tokens, 2))
          : 1024
    };
  };

  const extractLLMMeta = (meta: any) => {
    const towKeys = new Set(precisionTwoKeys);
    const modelMeta = meta || {};
    const modelMetaValue = _.pick(modelMeta, _.keys(metaKeys));
    const obj = Object.entries(metaKeys).reduce((acc: any, [key, value]) => {
      const val = modelMetaValue[key];
      if (_.hasIn(modelMetaValue, key)) {
        acc[value] = towKeys.has(key) ? _.round(val, 2) : val;
      }
      return acc;
    }, {});

    const tokensRes = getMaxTokens(obj);

    return {
      form: _.merge({}, defaultValues, {
        ..._.omit(obj, [
          'n_ctx',
          'n_slot',
          'max_model_len',
          'max_total_tokens'
        ]),
        seed: obj.seed === -1 ? null : obj.seed,
        max_tokens: tokensRes.defaultFormValue
      }),
      meta: {
        ...obj,
        max_tokens: tokensRes.max_tokens
      }
    };
  };

  const setFormValues = (values: Record<string, any>) => {
    formRef.current?.setFieldsValue(values);
  };

  const handleOnModelChange = useMemoizedFn((val: string) => {
    if (!val) return;
    const selectedModel = modelList.find((item) => item.value === val);
    const { form: initialData, meta } = extractLLMMeta(selectedModel?.meta);
    const nextParams = {
      ...initialData,
      model: val
    };
    modelMetaRef.current = meta;
    lastDefaultMaxTokensRef.current = initialData.max_tokens;
    maxTokensCustomizedRef.current = false;
    setModelMeta(meta);
    setFormValues(nextParams);
    setParams(nextParams);
    updateMaxTokensConfig(meta.max_tokens);
  });

  const syncModelMeta = useMemoizedFn(
    (sourceList: Global.BaseOption<string>[] = modelList) => {
      const currentParams = parametersRef.current;
      const currentModel = currentParams?.model;
      if (!currentModel || !sourceList.length) {
        return currentParams;
      }

      const matched = sourceList.find((item) => item.value === currentModel);
      if (!matched) {
        return currentParams;
      }

      const { form: initialData, meta } = extractLLMMeta(matched.meta);
      const prevMaxTokens = modelMetaRef.current?.max_tokens;
      const prevDefaultMaxTokens = lastDefaultMaxTokensRef.current;
      const nextMaxTokens = meta.max_tokens;
      const nextDefaultMaxTokens = initialData.max_tokens;

      const metaChanged =
        nextMaxTokens !== prevMaxTokens ||
        nextDefaultMaxTokens !== prevDefaultMaxTokens;
      const currentMaxTokens = currentParams.max_tokens;
      const exceedsContextWindow =
        typeof currentMaxTokens === 'number' &&
        currentMaxTokens >= nextMaxTokens;

      if (!metaChanged && !exceedsContextWindow) {
        return currentParams;
      }

      if (metaChanged) {
        modelMetaRef.current = meta;
        setModelMeta(meta);
        updateMaxTokensConfig(nextMaxTokens);
        lastDefaultMaxTokensRef.current = nextDefaultMaxTokens;
      }

      const isUntouchedDefault =
        metaChanged &&
        !maxTokensCustomizedRef.current &&
        currentMaxTokens === prevDefaultMaxTokens;

      if (
        typeof currentMaxTokens === 'number' &&
        (isUntouchedDefault || exceedsContextWindow)
      ) {
        maxTokensCustomizedRef.current = false;
        const nextParams = {
          ...currentParams,
          max_tokens: nextDefaultMaxTokens
        };
        setParams(nextParams);
        setFormValues({ max_tokens: nextDefaultMaxTokens });
        return nextParams;
      }

      return currentParams;
    }
  );

  const handleOnValuesChange = useMemoizedFn(
    (changeValues: Record<string, any>, allValues: Record<string, any>) => {
      if (changeValues.model) {
        return;
      }

      if (_.has(changeValues, 'max_tokens')) {
        maxTokensCustomizedRef.current = true;
      }

      // Keep cleared chat fields for Compare. JSON omits their undefined values.
      const nextParams = _.omitBy(
        allValues,
        (value: unknown, key: string) =>
          _.isUndefined(value) &&
          !(hasMaxTokensField && _.has(defaultValues, key))
      );
      setParams(nextParams);
      setFormValues(allValues);
      return nextParams;
    }
  );

  useEffect(() => {
    if (!modelList.length) {
      return;
    }
    if (!initializedRef.current) {
      let defaultModel = model;
      if (isChat) {
        defaultModel =
          searchParams.get('model') || model || modelList?.[0]?.value;
      }

      if (defaultModel) {
        handleOnModelChange(defaultModel);
        initializedRef.current = true;
      }
      return;
    }

    syncModelMeta(modelList);
  }, [modelList, isChat, model]);

  return {
    extractLLMMeta,
    handleOnModelChange,
    handleOnValuesChange,
    syncModelMeta,
    setModelMeta,
    setParams,
    setParamsConfig,
    paramsConfig,
    formRef,
    parameters,
    modelMeta
  };
};
