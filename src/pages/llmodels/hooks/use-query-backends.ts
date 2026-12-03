import {
  BackendSourceLabelMap,
  BackendSourceValueMap
} from '@/pages/backends/config';
import { useIntl } from '@umijs/max';
import _ from 'lodash';
import { useMemo, useRef, useState } from 'react';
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
  const [flatBackendOptions, setFlatBackendOptions] = useState<BackendOption[]>(
    []
  );
  const scopeRef = useRef<{
    clusterId?: number;
    pending?: ReturnType<typeof queryBackendList>;
  }>({});
  const intl = useIntl();

  const backendOptions = useMemo((): BackendGroup[] => {
    const map = flatBackendOptions.reduce<Record<string, BackendOption[]>>(
      (acc, item) => {
        const key = item.backend_source;

        if (!acc[key]) {
          acc[key] = [];
        }

        acc[key].push(item);
        return acc;
      },
      {}
    );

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
  }, [flatBackendOptions, intl]);

  const getBackendOptions = async (
    params?: { cluster_id: number },
    isCurrent?: () => boolean
  ) => {
    if (isCurrent && !isCurrent()) return;
    const clusterId = params?.cluster_id;
    if (scopeRef.current.clusterId !== clusterId) {
      scopeRef.current = { clusterId };
      setFlatBackendOptions([]);
    }
    const scope = scopeRef.current;
    // The form's initial cluster seed and the drawer may need the same defaults.
    const request = (scope.pending ??= queryBackendList(params));
    const current = () =>
      scope === scopeRef.current && (!isCurrent || isCurrent());
    try {
      const res = await request;
      if (!current()) return;
      const list: BackendOption[] = res.items.map((item) => {
        return {
          ..._.pick(item, [
            'enabled',
            'default_version',
            'default_command_version',
            'default_run_command',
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
              : item.backend_name,
          title:
            item.backend_name === backendOptionsMap.custom
              ? intl.formatMessage({ id: 'backend.custom' })
              : item.backend_name.replace(/-custom$/, ''),
          isBuiltIn: item.is_built_in,
          isLeaf: true,
          versions: (item.versions || []).map((vItem, index) => ({
            label: vItem.version,
            value: vItem.version,
            is_deprecated: vItem.is_deprecated,
            env: vItem.env || {},
            run_command: vItem.run_command,
            title: vItem.version.replace(/-custom$/, '')
          }))
        };
      });

      setFlatBackendOptions(list);

      return list;
    } catch (error) {
      if (!current()) return;
      setFlatBackendOptions([]);
      // A catalog load needs successful defaults before it can submit.
      return isCurrent ? undefined : [];
    } finally {
      if (scope.pending === request) scope.pending = undefined;
    }
  };

  return {
    backendOptions,
    flatBackendOptions,
    getBackendOptions
  };
}
