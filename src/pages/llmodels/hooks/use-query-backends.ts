import { backendOptionsAtom } from '@/atoms/models';
import {
  BackendSourceLabelMap,
  BackendSourceValueMap
} from '@/pages/backends/config';
import {
  backendDisplayName,
  engineBackendGroups,
  isEngineBackend
} from '@/pages/backends/config/backend-kind';
import { useIntl } from '@umijs/max';
import { useAtom } from 'jotai';
import _ from 'lodash';
import { useMemo, useState } from 'react';
import { queryBackendList } from '../apis';
import { BackendOption } from '../config/types';
import { backendOptionsMap } from '../constants/backend-parameters';

interface BackendGroup {
  label: string;
  value: string;
  title?: string;
  isLeaf?: boolean;
  options: BackendOption[];
}

export default function useQueryBackends() {
  const [routerBackendOptions, setBackendOptions] = useAtom(backendOptionsAtom);
  const backendOptions = useMemo(
    () => engineBackendGroups(routerBackendOptions),
    [routerBackendOptions]
  );
  const [flatBackendOptions, setFlatBackendOptions] = useState<BackendOption[]>(
    []
  );
  const intl = useIntl();

  const groupByBackendSource = (list: BackendOption[]): BackendGroup[] => {
    const map = list.reduce<Record<string, BackendOption[]>>((acc, item) => {
      const key = item.backend_source;

      if (!acc[key]) {
        acc[key] = [];
      }

      acc[key].push(item);
      return acc;
    }, {});

    return Object.entries(map).map(([backend_source, backends]) => {
      const title =
        backend_source === BackendSourceValueMap.CUSTOM
          ? BackendSourceLabelMap[BackendSourceValueMap.USER_DEFINED]
          : BackendSourceLabelMap[backend_source];
      return {
        value: backend_source,
        label: title ? intl.formatMessage({ id: title }) : backend_source,
        isLeaf: false,
        options: backends
      };
    });
  };

  const getBackendOptions = async (
    params?: { cluster_id: number },
    isCurrent?: () => boolean
  ) => {
    try {
      const res = await queryBackendList({
        ...params,
        group_router_families: true
      });
      const list: BackendOption[] = res?.items?.map((item) => {
        const name = backendDisplayName(item.backend_name, item.backend_kind);
        return {
          ..._.pick(item, [
            'enabled',
            'backend_kind',
            'router_programs',
            'default_version',
            'default_command_version',
            'default_run_command',
            'default_entrypoint',
            'health_check_path',
            'backend_source',
            'is_built_in',
            'default_backend_param',
            'default_env',
            'common_parameters',
            'parameter_format',
            'source_name',
            'source_type'
          ]),
          backend_source: item.backend_source || BackendSourceValueMap.CUSTOM,
          value: item.backend_name,
          label:
            item.backend_name === backendOptionsMap.custom
              ? intl.formatMessage({ id: 'backend.custom' })
              : name,
          title:
            item.backend_name === backendOptionsMap.custom
              ? intl.formatMessage({ id: 'backend.custom' })
              : name.replace(/-custom$/, ''),
          isBuiltIn: item.is_built_in,
          isLeaf: true,
          versions: (item.versions || []).map((vItem) => ({
            ...vItem,
            label: vItem.version,
            value: vItem.version,
            is_deprecated: vItem.is_deprecated,
            env: vItem.env || {},
            run_command: vItem.run_command,
            title: vItem.version.replace(/-custom$/, '')
          }))
        };
      });

      if (isCurrent && !isCurrent()) return;
      const groupList = groupByBackendSource(list);
      setFlatBackendOptions(list);
      setBackendOptions(groupList);

      console.log('Fetched backend options:', list, groupList);

      return (
        list?.filter(({ backend_kind }) => isEngineBackend(backend_kind)) || []
      );
    } catch (error) {
      if (isCurrent && !isCurrent()) return;
      setBackendOptions([]);
      setFlatBackendOptions([]);
      // A catalog load needs successful defaults before it can submit.
      return isCurrent ? undefined : [];
    }
  };

  return {
    backendOptions,
    routerBackendOptions,
    flatBackendOptions,
    getBackendOptions
  };
}
