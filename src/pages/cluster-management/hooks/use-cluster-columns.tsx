import { systemConfigAtom } from '@/atoms/system';
import { tableSorter } from '@/config/settings';
import { formatUtilizationPercent } from '@/pages/resources/utils/utilization';
import { getGPUStackPlugin } from '@/plugins';
import { usePluginListColumns } from '@/plugins/list-extra-columns';
import { convertFileSize } from '@/utils';
import { StarFilled } from '@ant-design/icons';
import {
  AutoTooltip,
  DropdownButtons,
  GrafanaIcon,
  InfoColumn,
  ProgressBar,
  StatusTag,
  icons,
  type TableColumnProps as SealColumnProps
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex, Tooltip } from 'antd';
import dayjs from 'dayjs';
import { useAtomValue } from 'jotai';
import { useMemo } from 'react';
import {
  CloudProviderList,
  ClusterStatus,
  ClusterStatusLabelMap,
  ProviderLabelMap,
  ProviderValueMap
} from '../config';
import { ClusterListItem, ClusterLoadSummary } from '../config/types';

const formatPercent = (val?: number | null) => {
  const num = formatUtilizationPercent(val, 1);
  return num !== null ? `${num}%` : '—';
};

const formatBytes = (val?: number | null): string =>
  typeof val === 'number' && Number.isFinite(val)
    ? String(convertFileSize(val, 1))
    : '—';

interface LoadFieldItem {
  label: string;
  key: string;
  locale: boolean;
  render: (val: any) => string;
}

const gpuLoadFieldList: LoadFieldItem[] = [
  {
    label: 'clusters.load.avg',
    key: 'gpu_utilization',
    locale: true,
    render: (val: any) => formatPercent(val)
  },
  {
    label: 'clusters.load.peak',
    key: 'gpu_utilization_max',
    locale: true,
    render: (val: any) => formatPercent(val)
  },
  {
    label: 'clusters.load.onlineGpus',
    key: 'online_gpus',
    locale: true,
    render: (val: any) => (val != null ? String(val) : '—')
  }
];

const vramLoadFieldList = [
  {
    label: 'resources.table.total',
    key: 'vram_total',
    locale: true,
    render: (val: any) => formatBytes(val)
  },
  {
    label: 'resources.table.used',
    key: 'vram_used',
    locale: true,
    render: (val: any) => formatBytes(val)
  },
  {
    label: 'resources.table.allocated',
    key: 'vram_allocated',
    locale: true,
    render: (val: any) => formatBytes(val)
  },
  {
    label: 'clusters.load.avg',
    key: 'vram_utilization',
    locale: true,
    render: (val: any) => formatPercent(val)
  },
  {
    label: 'clusters.load.peak',
    key: 'vram_utilization_max',
    locale: true,
    render: (val: any) => formatPercent(val)
  }
];

const cpuLoadFieldList = [
  {
    label: 'clusters.load.avg',
    key: 'cpu_utilization',
    locale: true,
    render: (val: any) => formatPercent(val)
  },
  {
    label: 'clusters.load.peak',
    key: 'cpu_utilization_max',
    locale: true,
    render: (val: any) => formatPercent(val)
  }
];

const ramLoadFieldList = [
  {
    label: 'resources.table.total',
    key: 'ram_total',
    locale: true,
    render: (val: any) => formatBytes(val)
  },
  {
    label: 'resources.table.used',
    key: 'ram_used',
    locale: true,
    render: (val: any) => formatBytes(val)
  },
  {
    label: 'clusters.load.avg',
    key: 'ram_utilization',
    locale: true,
    render: (val: any) => formatPercent(val)
  },
  {
    label: 'clusters.load.peak',
    key: 'ram_utilization_max',
    locale: true,
    render: (val: any) => formatPercent(val)
  }
];

const LoadProgressCell = ({
  value,
  load,
  fieldList
}: {
  value?: number | null;
  load?: ClusterLoadSummary | null;
  fieldList: LoadFieldItem[];
}) => {
  const percent = formatUtilizationPercent(value, 0);
  if (!load || percent === null) {
    return <span>—</span>;
  }
  return (
    <Flex align="center" style={{ width: '100%' }}>
      <ProgressBar
        percent={percent}
        label={<InfoColumn fieldList={fieldList} data={load} />}
      />
    </Flex>
  );
};

const clusterActionList = [
  {
    key: 'edit',
    label: 'common.button.edit',
    order: 0,
    icon: icons.EditOutlined
  },
  {
    label: 'resources.metrics.details',
    key: 'metrics',
    order: 10,
    icon: (
      <span className="flex-center">
        <GrafanaIcon style={{ width: 14, height: 14 }}></GrafanaIcon>
      </span>
    )
  },
  {
    key: 'add_worker',
    label: 'resources.button.create',
    provider: ProviderValueMap.Docker,
    locale: true,
    order: 20,
    icon: icons.DockerOutlined
  },
  {
    key: 'register_cluster',
    label: 'clusters.button.register',
    provider: ProviderValueMap.Kubernetes,
    locale: true,
    order: 30,
    icon: icons.KubernetesOutlined
  },
  {
    key: 'addPool',
    label: 'clusters.button.addNodePool',
    // Node pools are the cloud providers' way to add workers, so this action
    // is shared by all of them — `providers` (plural) is the multi-provider
    // form of the single-provider `provider` gate above.
    providers: CloudProviderList,
    locale: true,
    order: 40,
    icon: icons.Catalog1
  },
  {
    key: 'configureTopology',
    label: 'clusters.topology.title',
    locale: true,
    order: 45,
    icon: icons.Catalog1
  },
  {
    key: 'isDefault',
    label: 'clusters.form.setDefault',
    locale: true,
    order: 50,
    icon: icons.StarOutlined
  },
  {
    key: 'delete',
    label: 'common.button.delete',
    order: 999,
    icon: icons.DeleteOutlined,
    props: {
      danger: true
    }
  }
];

const useClusterColumns = (
  handleSelect: (val: string, record: ClusterListItem, item?: any) => void
): SealColumnProps[] => {
  const intl = useIntl();
  const systemConfig = useAtomValue(systemConfigAtom);
  const pluginCols = usePluginListColumns('clusters');
  const { useGenerateActions } = getGPUStackPlugin()?.clusterDetail || {};

  const actionList =
    useGenerateActions?.({ actions: clusterActionList }) || clusterActionList;

  const setActionsItems = (row: ClusterListItem) => {
    return actionList.filter((item: any) => {
      if (typeof item.show === 'function') {
        return item.show(row);
      }
      if (item.providers?.length) {
        return item.providers.includes(row.provider);
      }
      if (item.provider) {
        return item.provider === row.provider;
      }
      if (item.key === 'metrics') {
        return systemConfig?.showMonitoring;
      }
      return true;
    });
  };

  return useMemo<SealColumnProps[]>(() => {
    const pluginRendered: SealColumnProps[] = pluginCols.map((c) => ({
      title: intl.formatMessage({ id: c.titleId }),
      dataIndex: c.key,
      key: c.key,
      minWidth: 120,
      render: (_value: any, record: ClusterListItem) => c.render(record)
    }));
    return [
      {
        title: intl.formatMessage({ id: 'common.table.name' }),
        dataIndex: 'name',
        hideable: false,
        sorter: tableSorter(1),
        minWidth: 160,
        render: (text: string, record: ClusterListItem) => (
          <Flex align="center" gap={4} style={{ minWidth: 0 }}>
            <AutoTooltip ghost title={text} minWidth={20}>
              <a
                href={`#/resources/clusters/detail?id=${record.id}`}
                onClick={(event) => event.stopPropagation()}
                style={{ color: 'var(--ant-color-primary)' }}
              >
                {record.name}
              </a>
            </AutoTooltip>
            {record.is_default && (
              <Tooltip
                title={intl.formatMessage({
                  id: 'clusters.form.setDefault.tips'
                })}
              >
                <StarFilled style={{ color: 'var(--ant-gold-4)' }} />
              </Tooltip>
            )}
          </Flex>
        )
      },
      ...pluginRendered,
      {
        title: intl.formatMessage({ id: 'clusters.table.provider' }),
        dataIndex: 'provider',
        sorter: tableSorter(2),
        minWidth: 110,
        render: (value: string) => (
          <AutoTooltip ghost minWidth={20}>
            {ProviderLabelMap[value]}
          </AutoTooltip>
        )
      },
      {
        title: intl.formatMessage({ id: 'common.table.status' }),
        dataIndex: 'state',
        minWidth: 100,
        align: 'center',
        render: (value: number, record: ClusterListItem) => (
          <StatusTag
            statusValue={{
              status: ClusterStatus[value],
              text: ClusterStatusLabelMap[value],
              message: record.state_message || undefined
            }}
          />
        )
      },
      {
        title: intl.formatMessage({ id: 'resources.nodes' }),
        dataIndex: 'workers',
        minWidth: 96,
        sorter: tableSorter(3),
        render: (_value: number, record: ClusterListItem) => (
          <span>
            {record.ready_workers} / {record.workers}
          </span>
        )
      },
      {
        title: intl.formatMessage({ id: 'dashboard.totalgpus' }),
        dataIndex: 'gpus',
        minWidth: 96,
        sorter: tableSorter(4),
        render: (value: number, record: ClusterListItem) => (
          <span>
            {record.load != null
              ? `${record.load.online_gpus} / ${value}`
              : value}
          </span>
        )
      },
      {
        title: intl.formatMessage({ id: 'clusters.table.deployments' }),
        dataIndex: 'models',
        sorter: tableSorter(5),
        minWidth: 100,
        render: (value: number) => <span>{value}</span>
      },
      {
        title: intl.formatMessage({ id: 'clusters.table.gpuLoad' }),
        dataIndex: 'load.gpu_utilization',
        key: 'load.gpu_utilization',
        minWidth: 130,
        sorter: tableSorter(6),
        render: (_value: any, record: ClusterListItem) => (
          <LoadProgressCell
            value={record.load?.gpu_utilization}
            load={record.load}
            fieldList={gpuLoadFieldList}
          />
        )
      },
      {
        title: intl.formatMessage({ id: 'clusters.table.vramLoad' }),
        dataIndex: 'load.vram_utilization',
        key: 'load.vram_utilization',
        minWidth: 130,
        sorter: tableSorter(7),
        render: (_value: any, record: ClusterListItem) => (
          <LoadProgressCell
            value={record.load?.vram_utilization}
            load={record.load}
            fieldList={vramLoadFieldList}
          />
        )
      },
      {
        title: intl.formatMessage({ id: 'clusters.table.cpuLoad' }),
        dataIndex: 'load.cpu_utilization',
        key: 'load.cpu_utilization',
        defaultHidden: true,
        minWidth: 130,
        sorter: tableSorter(8),
        render: (_value: any, record: ClusterListItem) => (
          <LoadProgressCell
            value={record.load?.cpu_utilization}
            load={record.load}
            fieldList={cpuLoadFieldList}
          />
        )
      },
      {
        title: intl.formatMessage({ id: 'clusters.table.ramLoad' }),
        dataIndex: 'load.ram_utilization',
        key: 'load.ram_utilization',
        defaultHidden: true,
        minWidth: 130,
        sorter: tableSorter(9),
        render: (_value: any, record: ClusterListItem) => (
          <LoadProgressCell
            value={record.load?.ram_utilization}
            load={record.load}
            fieldList={ramLoadFieldList}
          />
        )
      },
      {
        title: intl.formatMessage({ id: 'common.table.createTime' }),
        dataIndex: 'created_at',
        sorter: tableSorter(10),
        minWidth: 170,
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
        render: (_value: string, record: ClusterListItem) => (
          <DropdownButtons
            items={setActionsItems(record)}
            onSelect={(val: string, item: any) =>
              handleSelect(val, record, item)
            }
          ></DropdownButtons>
        )
      }
    ];
  }, [
    handleSelect,
    intl,
    pluginCols,
    actionList,
    systemConfig?.showMonitoring
  ]);
};

export default useClusterColumns;
