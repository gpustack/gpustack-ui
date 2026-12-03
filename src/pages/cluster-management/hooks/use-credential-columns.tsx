// columns.ts
import { tableSorter } from '@/config/settings';
import { usePluginListColumns } from '@/plugins/list-extra-columns';
import {
  AutoTooltip,
  DropdownButtons,
  type TableColumnProps
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import dayjs from 'dayjs';
import { useMemo } from 'react';
import { ProviderLabelMap, credentialActionList } from '../config';
import { CredentialListItem as ListItem } from '../config/types';
const useCredentialColumns = (
  sortOrder: string[],
  handleSelect: (val: string, record: ListItem) => void
): TableColumnProps[] => {
  const intl = useIntl();
  const pluginCols = usePluginListColumns('cloudCredentials');

  return useMemo(() => {
    const pluginRendered: TableColumnProps[] = pluginCols.map((c) => ({
      title: intl.formatMessage({ id: c.titleId }),
      dataIndex: c.key,
      key: c.key,
      minWidth: 120,
      render: (_text: any, record: ListItem) => c.render(record)
    }));
    return [
      {
        title: intl.formatMessage({ id: 'common.table.name' }),
        dataIndex: 'name',
        hideable: false,
        minWidth: 160,
        span: 2,
        sorter: tableSorter(1),
        render: (text: string) => (
          <AutoTooltip ghost minWidth={20} title={text}>
            <span className="text-primary">{text}</span>
          </AutoTooltip>
        )
      },
      ...pluginRendered,
      {
        title: intl.formatMessage({ id: 'clusters.table.provider' }),
        dataIndex: 'provider',
        minWidth: 120,
        sorter: false,
        render: (value: string) => <span>{ProviderLabelMap[value]}</span>
      },
      {
        title: intl.formatMessage({ id: 'common.table.createTime' }),
        dataIndex: 'created_at',
        minWidth: 160,
        sorter: tableSorter(3),
        render: (value: string) => (
          <AutoTooltip ghost minWidth={20}>
            {dayjs(value).format('YYYY-MM-DD HH:mm:ss')}
          </AutoTooltip>
        )
      },
      {
        title: intl.formatMessage({ id: 'common.table.description' }),
        dataIndex: 'description',
        minWidth: 140,
        render: (value: string) => (
          <AutoTooltip ghost minWidth={20}>
            {value}
          </AutoTooltip>
        )
      },
      {
        title: intl.formatMessage({ id: 'common.table.operation' }),
        dataIndex: 'operations',
        hideable: false,
        resizable: false,
        width: 150,
        render: (value: string, record: ListItem) => (
          <DropdownButtons
            items={credentialActionList}
            onSelect={(val) => handleSelect(val, record)}
          ></DropdownButtons>
        )
      }
    ];
  }, [intl, handleSelect, pluginCols]);
};

export default useCredentialColumns;
