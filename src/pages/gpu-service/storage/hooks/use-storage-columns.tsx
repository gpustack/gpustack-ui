import useCreatorColumn from '@/pages/gpu-service/hooks/use-creator-column';
import { usePluginListColumns } from '@/plugins/list-extra-columns';
import {
  AutoTooltip,
  DropdownButtons,
  StatusTag,
  type TableColumnProps
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import dayjs from 'dayjs';
import { useMemo } from 'react';
import { rowActionList, status, StoragePhaseLabelMap } from '../config';
import { ListItem } from '../config/types';

interface ColumnsHookProps {
  handleSelect: (val: string, record: ListItem) => void;
  storageClassList: Global.BaseOption<string>[];
  sortOrder: string[];
}

const useStorageColumns = ({
  handleSelect,
  storageClassList,
  sortOrder
}: ColumnsHookProps): TableColumnProps[] => {
  const intl = useIntl();
  const pluginCols = usePluginListColumns('gpuStorage');
  const creatorCols = useCreatorColumn<ListItem>('gpuStorage');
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
        key: 'name',
        hideable: false,
        minWidth: 160,
        span: 2,
        sorter: true,
        render: (text: string, record: ListItem) => (
          <AutoTooltip ghost title={<span>{record.displayName || text}</span>}>
            <span className="text-primary">{record.displayName || text}</span>
          </AutoTooltip>
        )
      },
      ...pluginRendered,
      {
        title: intl.formatMessage({ id: 'common.table.type' }),
        dataIndex: 'spec.type',
        key: 'type',
        minWidth: 120,
        sorter: false,
        render: (_value: string, record: ListItem) => {
          const val = record.spec?.type;
          return (
            <AutoTooltip ghost>
              {storageClassList.find((item) => item.value === val)?.label ||
                '-'}
            </AutoTooltip>
          );
        }
      },
      {
        title: intl.formatMessage({ id: 'gpuservice.storage.capacity' }),
        dataIndex: 'spec.capacity',
        key: 'capacity',
        minWidth: 110,
        sorter: false,
        render: (_value: string, record: ListItem) => {
          const val = record.spec?.capacity;
          return val ? val.replace(/Gi$/, 'GB') : '-';
        }
      },
      {
        title: intl.formatMessage({
          id: 'gpuservice.storage.attachedInstances'
        }),
        dataIndex: 'attachedInstances',
        key: 'attachedInstances',
        minWidth: 160,
        sorter: false,
        render: (_value: unknown, record: ListItem) => {
          const attached = record.attachedInstances;
          if (!attached?.length) return <span>-</span>;
          const names = attached.map((item) => item.name).filter(Boolean);
          if (!names.length) return <span>-</span>;
          const label = names.join(', ');
          return (
            <AutoTooltip ghost title={label}>
              {label}
            </AutoTooltip>
          );
        }
      },
      {
        title: intl.formatMessage({ id: 'common.table.status' }),
        dataIndex: 'status.phase',
        key: 'status',
        minWidth: 120,
        sorter: false,
        render: (_value: string, record: ListItem) => {
          const val = record.status?.phase;
          return val ? (
            <StatusTag
              statusValue={{
                status: status[val],
                text: StoragePhaseLabelMap[val] || val,
                message: record?.status?.phaseMessage || ''
              }}
            ></StatusTag>
          ) : (
            '-'
          );
        }
      },
      ...creatorCols,
      {
        title: intl.formatMessage({ id: 'common.table.createTime' }),
        dataIndex: 'created_at',
        key: 'created_at',
        minWidth: 160,
        sorter: false,
        render: (text: string) => (
          <AutoTooltip ghost>
            {text ? dayjs(text).format('YYYY-MM-DD HH:mm:ss') : '-'}
          </AutoTooltip>
        )
      },
      {
        title: intl.formatMessage({ id: 'common.table.operation' }),
        key: 'operation',
        dataIndex: 'operation',
        hideable: false,
        resizable: false,
        width: 150,
        render: (_text, record) => (
          <DropdownButtons
            items={rowActionList}
            onSelect={(val) => handleSelect(val, record)}
          />
        )
      }
    ];
  }, [
    handleSelect,
    sortOrder,
    storageClassList,
    intl,
    pluginCols,
    creatorCols
  ]);
};

export default useStorageColumns;
