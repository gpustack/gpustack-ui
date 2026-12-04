// columns.ts
import { tableSorter } from '@/config/settings';
import { usePluginListColumns } from '@/plugins/list-extra-columns';
import { AutoTooltip, type TableColumnProps } from '@gpustack/core-ui';
import { Link, useIntl } from '@umijs/max';
import { Typography } from 'antd';
import { useMemo } from 'react';
import RowActions from '../components/row-actions';
import { BenchmarkListItem as ListItem } from '../config/types';
const useBenchmarkColumns = (params: {
  sortOrder: string[];
  columns: TableColumnProps[];
  handleSelect: (val: string, record: ListItem) => void;
}): TableColumnProps[] => {
  const intl = useIntl();
  const { handleSelect, columns } = params;
  const pluginCols = usePluginListColumns('benchmarks');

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
        title: (
          <AutoTooltip ghost minWidth={20}>
            {intl.formatMessage({ id: 'common.table.name' })}
          </AutoTooltip>
        ),
        settingTitle: intl.formatMessage({ id: 'common.table.name' }),
        dataIndex: 'name',
        hideable: false,
        minWidth: 160,
        sorter: tableSorter(1),
        render: (text: string, record) => (
          <AutoTooltip ghost minWidth={20} title={text}>
            <Link
              to={`/models/benchmark/detail?${new URLSearchParams({
                id: String(record.id),
                name: record.name
              })}`}
              state="benchmark-details"
            >
              {text}
            </Link>
          </AutoTooltip>
        )
      },
      ...pluginRendered,
      ...columns,
      {
        title: (
          <Typography.Text
            ellipsis={{ tooltip: true }}
            style={{ color: 'var(--color-text-table-header)' }}
          >
            {intl.formatMessage({ id: 'common.table.operation' })}
          </Typography.Text>
        ),
        settingTitle: intl.formatMessage({ id: 'common.table.operation' }),
        dataIndex: 'operations',
        hideable: false,
        resizable: false,
        width: 150,
        render: (value: string, record: ListItem) => (
          <RowActions record={record} handleSelect={handleSelect}></RowActions>
        )
      }
    ];
  }, [intl, handleSelect, columns, pluginCols]);
};

export default useBenchmarkColumns;
