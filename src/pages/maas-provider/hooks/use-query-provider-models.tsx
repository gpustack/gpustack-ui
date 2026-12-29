import { createAxiosToken, ErrorMessage } from '@gpustack/core-ui';
import { useRequest } from 'ahooks';
import { message } from 'antd';
import { CancelTokenSource } from 'axios';
import { useEffect, useRef, useState } from 'react';
import {
  queryProviderModels,
  queryProviderModelsInEditing,
  testDecisionModel,
  testDecisionModelInEditing,
  testProviderModel,
  testProviderModelInEditing
} from '../apis';

/**
 *
 * @returns loading, fetch, dataList
 */
export const useQueryProviderModels = () => {
  const axiosTokenRef = useRef<CancelTokenSource | null>(null);
  const [providerModelList, setProviderModelList] = useState<any[]>([]);

  const {
    run: fetchProviderModels,
    loading,
    cancel
  } = useRequest(
    async (params: {
      id: number;
      data: {
        api_token: string;
        config: { type: string; [key: string]: any };
        proxy_url: string;
      };
    }) => {
      axiosTokenRef.current?.cancel();
      axiosTokenRef.current = createAxiosToken();
      if (params.id) {
        return await queryProviderModelsInEditing(params, {
          token: axiosTokenRef.current.token
        });
      }
      return await queryProviderModels(params, {
        token: axiosTokenRef.current.token
      });
    },
    {
      manual: true,
      onSuccess: (response) => {
        setProviderModelList(
          response.data?.map((item: any) => ({
            label: item.id,
            value: item.id,
            accessible: item.accessible,
            category: item.categories?.[0] || ''
          })) || []
        );
      },
      onError: () => {
        setProviderModelList([]);
      }
    }
  );

  // the list belongs to the provider it was fetched for — drop it, and any
  // in-flight request that would repopulate it, once that provider is gone
  const resetProviderModels = () => {
    cancel();
    axiosTokenRef.current?.cancel();
    setProviderModelList([]);
  };

  useEffect(() => {
    return () => {
      cancel();
      axiosTokenRef.current?.cancel();
    };
  }, []);

  return {
    loading,
    providerModelList,
    fetchProviderModels,
    resetProviderModels
  };
};

export const useTestProviderModel = () => {
  const axiosTokenRef = useRef<CancelTokenSource | null>(null);

  const {
    runAsync: runTestModel,
    loading,
    cancel
  } = useRequest(
    async (params: {
      id: number;
      data: {
        api_token: string;
        config: { type: string; [key: string]: any };
        model_name: string;
        proxy_url: string;
      };
    }) => {
      axiosTokenRef.current?.cancel();
      axiosTokenRef.current = createAxiosToken();

      // for edit page
      if (params.id) {
        return await testProviderModelInEditing(params, {
          token: axiosTokenRef.current.token
        });
      }
      // for create page
      return await testProviderModel(params, {
        token: axiosTokenRef.current.token
      });
    },
    {
      manual: true,
      onSuccess: (response) => {
        if (!response?.accessible) {
          message.error({
            content: (
              <ErrorMessage
                errMsg={response?.error_message || 'Test model failed'}
              ></ErrorMessage>
            )
          });
        }
      },
      onError: (error) => {
        message.error({
          content: (
            <ErrorMessage
              errMsg={error?.message || 'Test model failed'}
            ></ErrorMessage>
          )
        });
      }
    }
  );

  useEffect(() => {
    return () => {
      cancel();
      axiosTokenRef.current?.cancel();
    };
  }, []);

  return {
    loading,
    runTestModel
  };
};

// Decision-service connectivity test (design §13.2): the saved-provider
// variant lets the server default the token (first api_tokens entry) and reuse
// the stored config and proxy when unchanged.
export const useTestDecisionModel = () => {
  const axiosTokenRef = useRef<CancelTokenSource | null>(null);

  const {
    runAsync: runTestDecisionModel,
    loading,
    cancel
  } = useRequest(
    async (params: {
      id: number;
      data: {
        model_name?: string;
        api_token?: string;
        proxy_url?: string | null;
        config: {
          type: string;
          [key: string]: any;
        };
      };
    }) => {
      axiosTokenRef.current?.cancel();
      axiosTokenRef.current = createAxiosToken();

      // for edit page
      if (params.id) {
        return await testDecisionModelInEditing(params, {
          token: axiosTokenRef.current.token
        });
      }
      // for create page
      return await testDecisionModel(params, {
        token: axiosTokenRef.current.token
      });
    },
    {
      manual: true,
      onSuccess: (response) => {
        if (!response?.accessible) {
          message.error({
            content: (
              <ErrorMessage
                errMsg={response?.error_message || 'Test failed'}
              ></ErrorMessage>
            )
          });
        }
      },
      onError: (error) => {
        message.error({
          content: (
            <ErrorMessage
              errMsg={error?.message || 'Test failed'}
            ></ErrorMessage>
          )
        });
      }
    }
  );

  useEffect(() => {
    return () => {
      cancel();
      axiosTokenRef.current?.cancel();
    };
  }, []);

  return {
    loading,
    runTestDecisionModel
  };
};
