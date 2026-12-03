// columns.ts
import { tableSorter } from '@/config/settings';
import { usePluginListColumns } from '@/plugins/list-extra-columns';
import {
  AutoTooltip,
  DropdownButtons,
  type TableColumnProps
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Tag } from 'antd';
import dayjs from 'dayjs';
import { useMemo } from 'react';
import ProviderLogo from '../components/provider-logo';
import ProviderModels from '../components/provider-models';
import { rowActionList } from '../config';
import { maasProviderLabelMap } from '../config/providers';
import { MaasProviderItem, ProviderModel } from '../config/types';
const useProviderColumns = (
  handleSelect: (val: string, record: MaasProviderItem) => void,
  onCellClick?: (record: MaasProviderItem, dataIndex: string) => void
): TableColumnProps[] => {
  const intl = useIntl();
  const pluginCols = usePluginListColumns('maasProviders');

  return useMemo(() => {
    const setActionList = (record: MaasProviderItem) => {
      return rowActionList.filter((action) => {
        if (action.key === 'registerRoute') {
          // A decision service (TypeSafe / Jev) is routable too: its engines
          // become the targets of a "decision" category route (the category
          // is pinned by useRegisterRoute), so only the empty-models case
          // hides the action.
          return !!record.models && record.models.length > 0;
        }
        return true;
      });
    };
    const pluginRendered = pluginCols.map((c) => ({
      title: intl.formatMessage({ id: c.titleId }),
      dataIndex: c.key,
      span: c.span ?? 4,
      render: (_value: any, record: MaasProviderItem) => c.render(record)
    }));
    return [
      {
        title: intl.formatMessage({ id: 'common.table.name' }),
        dataIndex: 'name',
        hideable: false,
        sorter: tableSorter(1),
        minWidth: 160,
        span: 5,
        render: (text: string, record: MaasProviderItem) => (
          <>
            <AutoTooltip ghost title={text}>
              <span className="text-primary">{text}</span>
            </AutoTooltip>
            {record.builtin && (
              <Tag color="blue" style={{ marginLeft: 8, flexShrink: 0 }}>
                BuiltIn
              </Tag>
            )}
          </>
        )
      },
      ...pluginRendered,
      {
        title: intl.formatMessage({ id: 'providers.table.providerName' }),
        dataIndex: 'config.type',
        sorter: false,
        span: 4,
        minWidth: 160,
        render: (_value: string, record: MaasProviderItem) => {
          const providerType = record.config?.type || '';
          return (
            <div className="flex-center gap-8" style={{ maxWidth: '100%' }}>
              <ProviderLogo provider={providerType} />
              <AutoTooltip ghost minWidth={20}>
                {maasProviderLabelMap[providerType]
                  ? intl.formatMessage({
                      id: maasProviderLabelMap[providerType]
                    })
                  : providerType}
              </AutoTooltip>
            </div>
          );
        }
      },
      {
        title: intl.formatMessage({ id: 'providers.table.models' }),
        dataIndex: 'models',
        span: 3,
        minWidth: 200,
        render: (value: ProviderModel[]) => (
          <ProviderModels dataList={value || []}></ProviderModels>
        )
      },
      {
        title: intl.formatMessage({ id: 'common.table.createTime' }),
        dataIndex: 'created_at',
        sorter: tableSorter(6),
        span: 3,
        minWidth: 160,
        render: (value: string) => (
          <AutoTooltip ghost minWidth={20}>
            {dayjs(value).format('YYYY-MM-DD HH:mm:ss')}
          </AutoTooltip>
        )
      },
      {
        title: intl.formatMessage({ id: 'common.table.operation' }),
        dataIndex: 'operations',
        hideable: false,
        resizable: false,
        width: 150,
        render: (value: string, record: MaasProviderItem) => (
          <DropdownButtons
            items={setActionList(record)}
            onSelect={(val) => handleSelect(val, record)}
          ></DropdownButtons>
        )
      }
    ];
  }, [handleSelect, onCellClick, intl, pluginCols]);
};

export default useProviderColumns;
