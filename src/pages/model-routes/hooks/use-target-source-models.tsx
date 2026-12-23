import { queryModelsList } from '@/pages/llmodels/apis';
import { ListItem as ModelListItem } from '@/pages/llmodels/config/types';
import { queryMaasProviders } from '@/pages/maas-provider/apis';
import { MaasProviderItem } from '@/pages/maas-provider/config/types';
import { useIntl } from '@umijs/max';
import _ from 'lodash';
import React, { useState } from 'react';
import styled from 'styled-components';

import { deploymentReplicas, type ReplicaCounts } from '../services/replicas';

const OptionWrapper = styled.span`
  display: flex;
  align-items: center;
  gap: 8px;
`;

type EmptyObject = Record<never, never>;
type CascaderOption<T extends object = EmptyObject> = {
  label: React.ReactNode;
  value: string | number;
  parent?: boolean;
  replicaCounts?: ReplicaCounts | null;
  isPD?: boolean;
  isLora?: boolean;
  providerType?: string;
  disabled?: boolean;
  index?: number;
  data?: {
    [key: string]: any;
    parentId?: string | number;
  };
  children?: CascaderOption<T>[];
} & Partial<T>;

// Mirror backend `lora_route_name_for`: `GET /v2/models` strips the `<base>:`
// prefix from `lora_list[].lora_name`, while `ModelRouteTarget.overridden_model_name`
// requires `<base_model_name>:<lora_name>` (both for validation and edit
// re-hydration). Idempotent when `loraName` already carries the prefix.
export const formatLoraRouteName = (
  baseModelName: string,
  loraName: string
): string => {
  const trimmedName = loraName.trim();
  if (!trimmedName || !baseModelName) {
    return trimmedName;
  }
  const prefix = `${baseModelName}:`;
  return trimmedName.startsWith(prefix)
    ? trimmedName
    : `${prefix}${trimmedName}`;
};

const useTargetSourceModels = () => {
  const intl = useIntl();
  const [sourceModels, setSourceModels] = useState<CascaderOption[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchSourceModels = async (params?: any) => {
    setLoading(true);
    try {
      const [models, providers] = await Promise.all([
        queryModelsList({ page: -1, ...params }),
        queryMaasProviders({ page: -1, ...params })
      ]);

      const modelsList = [
        {
          label: intl.formatMessage({ id: 'menu.models.deployment' }),
          value: 'deployments',
          providerType: 'deployments',
          parent: false,
          isParent: true,
          children: _.uniqBy(
            models.items?.flatMap?.((model: ModelListItem) => {
              const replicaCounts = deploymentReplicas(model);
              const isPD = !!model.roles?.length;
              const items: any[] = [
                {
                  label: model.name,
                  replicaCounts,
                  isPD,
                  value: model.id,
                  data: {
                    model_id: model.id,
                    parentId: 'deployments'
                  },
                  source: 'deployment'
                }
              ];
              model.lora_list?.forEach?.((lora) => {
                const rawLoraName =
                  lora.lora_name?.trim() || lora.lora_repo_name?.trim() || '';
                if (!rawLoraName) {
                  return;
                }
                const loraRouteName = formatLoraRouteName(
                  model.name,
                  rawLoraName
                );
                items.push({
                  label: loraRouteName,
                  replicaCounts,
                  isPD,
                  value: `${model.id}_lora_${loraRouteName}`,
                  data: {
                    model_id: model.id,
                    parentId: 'deployments',
                    overridden_model_name: loraRouteName
                  },
                  source: 'deployment',
                  isLora: true
                });
              });
              return items;
            }) || [],
            'value'
          )
        }
      ].filter((group) => group.children && group.children.length > 0);

      const providerOptions: CascaderOption[] = (providers?.items || [])
        .map((provider: MaasProviderItem) => {
          const children = provider.models?.map?.((model) => ({
            label: model.name,
            value: model.name,
            data: {
              overridden_model_name: model.name,
              provider_id: provider.id,
              parentId: provider.id
            },
            source: 'providerModel'
          }));

          return {
            label: provider.name,
            value: provider.id,
            parent: false,
            isParent: true,
            providerType:
              typeof provider.config?.type === 'string'
                ? provider.config.type
                : undefined,
            children: _.uniqBy(children, 'value')
          };
        })
        .filter((group) => group.children && group.children.length > 0);

      setSourceModels([...modelsList, ...providerOptions]);
    } catch (error) {
      setSourceModels([]);
    } finally {
      setLoading(false);
    }
  };

  return {
    sourceModels,
    loading,
    fetchSourceModels
  };
};

export default useTargetSourceModels;
