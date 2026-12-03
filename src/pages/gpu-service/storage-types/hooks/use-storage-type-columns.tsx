import useCreatorColumn from '@/pages/gpu-service/hooks/use-creator-column';
import { usePluginListColumns } from '@/plugins/list-extra-columns';
import { FolderOutlined } from '@ant-design/icons';
import {
  AutoTooltip,
  DropdownButtons,
  IconFont,
  StatusTag,
  ThemeTag,
  type TableColumnProps
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import dayjs from 'dayjs';
import { useMemo } from 'react';
import {
  rowActionList,
  status,
  StorageTypeKindLabelMap,
  StorageTypePhaseLabelMap
} from '../config';
import { ListItem } from '../config/types';

interface ColumnsHookProps {
  handleSelect: (val: string, record: ListItem) => void;
  sortOrder: string[];
}

const getKindLabel = (record: ListItem) => {
  if (record.spec?.nfs)
    return (
      <ThemeTag color="cyan" icon={<FolderOutlined />}>
        {StorageTypeKindLabelMap.nfs}
      </ThemeTag>
    );
  if (record.spec?.s3)
    return (
      <ThemeTag color="green" icon={<IconFont type="icon-database" />}>
        {StorageTypeKindLabelMap.s3}
      </ThemeTag>
    );
  return '-';
};

const useStorageTypeColumns = ({
  handleSelect,
  sortOrder
}: ColumnsHookProps): TableColumnProps[] => {
  const intl = useIntl();
  const pluginCols = usePluginListColumns('gpuStorageTypes');
  const creatorCols = useCreatorColumn<ListItem>('gpuStorageTypes');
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
          <AutoTooltip
            ghost
            minWidth={20}
            title={<span>{record.displayName || text}</span>}
          >
            <span className="text-primary">{record.displayName || text}</span>
          </AutoTooltip>
        )
      },
      ...pluginRendered,
      {
        title: intl.formatMessage({ id: 'common.table.type' }),
        dataIndex: 'kind',
        key: 'kind',
        minWidth: 110,
        sorter: false,
        render: (_text, record) => getKindLabel(record)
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
                text: StorageTypePhaseLabelMap[val] || val,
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
  }, [handleSelect, sortOrder, intl, pluginCols, creatorCols]);
};

export default useStorageTypeColumns;
