import { tableSorter } from '@/config/settings';
import { usePluginListColumns } from '@/plugins/list-extra-columns';
import { convertFileSize } from '@/utils';
import {
  AutoTooltip,
  InfoColumn,
  ProgressBar,
  type TableColumnProps
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import _ from 'lodash';
import { useMemo } from 'react';
import { GPUDeviceItem } from '../config/types';
import {
  calcMemoryUtilization,
  formatUtilizationPercent
} from '../utils/utilization';
const fieldList = [
  {
    label: 'resources.table.total',
    key: 'total',
    locale: true,
    render: (val: any) => {
      return convertFileSize(val, 0);
    }
  },
  {
    label: 'resources.table.used',
    key: 'used',
    locale: true,
    render: (val: any) => {
      return convertFileSize(val, 0);
    }
  },
  {
    label: 'resources.table.allocated',
    key: 'allocated',
    locale: true,
    render: (val: any) => {
      return convertFileSize(val, 0);
    }
  }
];

const useGPUColumns = (props: {
  loadend: boolean;
  firstLoad: boolean;
  clusterList: Global.BaseOption<number>[];
  sortOrder: string[];
}): TableColumnProps[] => {
  const { clusterList, loadend, firstLoad } = props;
  const intl = useIntl();
  const pluginCols = usePluginListColumns('gpus');

  return useMemo(() => {
    const pluginRendered: TableColumnProps[] = pluginCols.map((c) => ({
      title: intl.formatMessage({ id: c.titleId }),
      dataIndex: c.key,
      key: c.key,
      minWidth: 120,
      render: (_text: any, record: GPUDeviceItem) => c.render(record)
    }));
    return [
      {
        title: intl.formatMessage({ id: 'common.table.name' }),
        dataIndex: 'name',
        hideable: false,
        minWidth: 180,
        span: 2,
        sorter: tableSorter(1),
        render: (text: string, record: GPUDeviceItem) => (
          <AutoTooltip ghost title={text}>
            <a
              href={`#/resources/gpus/detail?id=${encodeURIComponent(record.id)}`}
              onClick={(event) => event.stopPropagation()}
              style={{ color: 'var(--ant-color-primary)' }}
            >
              {text}
            </a>
          </AutoTooltip>
        )
      },
      {
        title: intl.formatMessage({ id: 'resources.table.gpuIndex' }),
        dataIndex: 'index',
        minWidth: 80,
        sorter: tableSorter(2),
        render: (text: string) => <span>{text}</span>
      },
      ...pluginRendered,
      {
        title: intl.formatMessage({ id: 'clusters.title' }),
        dataIndex: 'cluster_id',
        minWidth: 120,
        sorter: tableSorter(3),
        render: (text: number) => (
          <AutoTooltip ghost>
            {clusterList.find((item) => item.value === text)?.label}
          </AutoTooltip>
        )
      },
      {
        title: intl.formatMessage({ id: 'resources.worker' }),
        dataIndex: 'worker_name',
        minWidth: 130,
        sorter: tableSorter(4),
        render: (text: string) => <AutoTooltip ghost>{text}</AutoTooltip>
      },
      {
        title: intl.formatMessage({ id: 'resources.table.vendor' }),
        dataIndex: 'vendor',
        minWidth: 100,
        sorter: tableSorter(5)
      },
      {
        title: `${intl.formatMessage({ id: 'resources.table.temperature' })} (°C)`,
        dataIndex: 'temperature',
        minWidth: 130,
        render: (text: number) => <span>{text ? _.round(text, 1) : '-'}</span>
      },
      {
        title: `${intl.formatMessage({ id: 'resources.table.utilization' })}`,
        dataIndex: 'core.utilization_rate',
        key: 'core.utilization_rate',
        minWidth: 140,
        sorter: tableSorter(6),
        render: (text: number, record: GPUDeviceItem) => {
          const percent = formatUtilizationPercent(
            record.core?.utilization_rate,
            2
          );
          return (
            <span className="flex-center flex-full">
              {record.core && percent !== null ? (
                <ProgressBar percent={percent}></ProgressBar>
              ) : (
                '-'
              )}
            </span>
          );
        }
      },
      {
        title: intl.formatMessage({ id: 'resources.table.vramutilization' }),
        dataIndex: 'memory.utilization_rate',
        key: 'memory.utilization_rate',
        minWidth: 140,
        sorter: tableSorter(7),
        render: (
          text: number,
          record: GPUDeviceItem & { rowIndex?: number }
        ) => {
          const percent = calcMemoryUtilization(record.memory);
          return (
            <span className="flex-center flex-full">
              {record.memory && percent !== null ? (
                <ProgressBar
                  defaultOpen={record.rowIndex === 0 && loadend && firstLoad}
                  percent={percent}
                  label={
                    <InfoColumn
                      fieldList={fieldList}
                      data={record.memory}
                    ></InfoColumn>
                  }
                ></ProgressBar>
              ) : (
                '-'
              )}
            </span>
          );
        }
      }
    ];
  }, [intl, clusterList, loadend, firstLoad, pluginCols]);
};

export default useGPUColumns;
