import { backendOptionsAtom } from '@/atoms/models';
import {
  BackendSourceLabelMap,
  BackendSourceValueMap
} from '@/pages/backends/config';
import { useIntl } from '@umijs/max';
import { useAtom } from 'jotai';
import _ from 'lodash';
import { useState } from 'react';
import { queryBackendFrameworkCatalog, queryBackendList } from '../apis';
import { BackendOption } from '../config/types';
import { backendOptionsMap } from '../constants/backend-parameters';
import {
  buildVersionFrameworkMap,
  VersionFrameworkMap
} from '../utils/accelerator-frameworks';

interface BackendGroup {
  label: string;
  value: string;
  title?: string;
  isLeaf?: boolean;
  options: BackendOption[];
}

export default function useQueryBackends() {
  const [backendOptions, setBackendOptions] = useAtom(backendOptionsAtom);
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

  const queryVersionFrameworks = async (): Promise<VersionFrameworkMap> => {
    try {
      const res = await queryBackendFrameworkCatalog();
      return buildVersionFrameworkMap(res?.items || []);
    } catch {
      return {};
    }
  };

  const getBackendOptions = async (
    params?: { cluster_id: number },
    isCurrent?: () => boolean
  ) => {
    try {
      // The deploy list does not say which accelerators a version is built
      // for; the backend catalog does. Without it nothing is filtered.
      const [res, frameworkMap] = await Promise.all([
        queryBackendList(params),
        queryVersionFrameworks()
      ]);
      const list: BackendOption[] = res?.items?.map((item) => {
        const name = item.backend_name;
        return {
          ..._.pick(item, [
            'enabled',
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
            title: vItem.version.replace(/-custom$/, ''),
            frameworks: frameworkMap[item.backend_name]?.[vItem.version]
          }))
        };
      });

      if (isCurrent && !isCurrent()) return;
      const groupList = groupByBackendSource(list);
      setFlatBackendOptions(list || []);
      setBackendOptions(groupList);

      return list || [];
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
    flatBackendOptions,
    getBackendOptions
  };
}
