import { createAxiosToken, ErrorMessage } from '@gpustack/core-ui';
import { history, useIntl, useModel } from '@umijs/max';
import { useRequest } from 'ahooks';
import { Button, Flex, message } from 'antd';
import axios, { CancelTokenSource } from 'axios';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  queryProviderModels,
  queryProviderModelsInEditing,
  testDecisionModel,
  testDecisionModelInEditing,
  testProviderModel,
  testProviderModelInEditing
} from '../apis';

function useProviderProbeError() {
  const intl = useIntl();
  const { initialState } = useModel('@@initialState');
  const isAdmin = !!initialState?.currentUser?.is_admin;

  return useCallback(
    (error: any, fallback: string) => {
      if (axios.isCancel(error)) {
        return;
      }
      const responseData = error?.response?.data;
      const errMsg =
        responseData?.message ||
        responseData?.error?.message ||
        error?.message ||
        fallback;
      const isEgressBlocked =
        responseData?.details?.code === 'provider_egress_blocked';

      if (isEgressBlocked && isAdmin) {
        const key = 'provider-egress-blocked';
        message.error({
          key,
          duration: 8,
          content: (
            <Flex align="center" gap="small" wrap>
              <ErrorMessage errMsg={errMsg} />
              <Button
                type="link"
                size="small"
                style={{ paddingInline: 0 }}
                onClick={() => {
                  message.destroy(key);
                  history.push('/settings?active_tab=general#egress');
                }}
              >
                {intl.formatMessage({
                  id: 'providers.form.egress.configureInSettings'
                })}
              </Button>
            </Flex>
          )
        });
        return;
      }

      message.error({
        content: <ErrorMessage errMsg={errMsg} />
      });
    },
    [intl, isAdmin]
  );
}

/**
 *
 * @returns loading, fetch, dataList
 */
export const useQueryProviderModels = () => {
  const axiosTokenRef = useRef<CancelTokenSource | null>(null);
  const [providerModelList, setProviderModelList] = useState<any[]>([]);
  const showProbeError = useProviderProbeError();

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
      onError: (error) => {
        setProviderModelList([]);
        showProbeError(error, 'Failed to fetch models');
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
  const showProbeError = useProviderProbeError();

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
        showProbeError(error, 'Test model failed');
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

// Decision-service connectivity test (design §13.2): unlike the inference
// test there is no proxy_url, the saved-provider variant lets the server
// default the token (first api_tokens entry) and reuse the stored config.
export const useTestDecisionModel = () => {
  const axiosTokenRef = useRef<CancelTokenSource | null>(null);
  const showProbeError = useProviderProbeError();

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
        showProbeError(error, 'Test failed');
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
