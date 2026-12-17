import { formatPriorityClassName } from '@/hooks/use-request-priority-classes';
import {
  AutoTooltip,
  DropdownButtons,
  icons,
  TextAttribute,
  type TableColumnProps
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import dayjs from 'dayjs';
import { useMemo } from 'react';
import { builtinPriorityClassDescriptionId } from '../config/format';
import { getRowActions } from '../config/row-actions';
import { ListItem } from '../config/types';

interface ColumnsHookProps {
  handleSelect: (val: string, record: ListItem) => void;
  sortOrder: string[];
}

const actionItems = {
  edit: {
    label: 'common.button.edit',
    key: 'edit',
    locale: true,
    icon: icons.EditOutlined
  },
  setDefault: {
    label: 'gateway.priorityClasses.setDefault',
    key: 'setDefault',
    locale: true,
    icon: icons.StarOutlined
  },
  delete: {
    label: 'common.button.delete',
    key: 'delete',
    locale: true,
    icon: icons.DeleteOutlined,
    props: { danger: true }
  }
};

const usePriorityClassColumns = ({
  handleSelect,
  sortOrder
}: ColumnsHookProps): TableColumnProps[] => {
  const intl = useIntl();

  return useMemo(
    () => [
      {
        title: intl.formatMessage({ id: 'gateway.priorityClasses.table.name' }),
        dataIndex: 'name',
        key: 'name',
        hideable: false,
        minWidth: 180,
        span: 2,
        sorter: true,
        render: (text: string, record: ListItem) => (
          <AutoTooltip ghost>
            <span className="text-primary">
              {formatPriorityClassName(text)}
            </span>
            {record.is_default && (
              <TextAttribute>
                {intl.formatMessage({ id: 'gateway.priorityClasses.default' })}
              </TextAttribute>
            )}
            {record.builtin && (
              <TextAttribute>
                {intl.formatMessage({ id: 'gateway.priorityClasses.builtin' })}
              </TextAttribute>
            )}
          </AutoTooltip>
        )
      },
      {
        title: intl.formatMessage({
          id: 'gateway.priorityClasses.table.value'
        }),
        dataIndex: 'value',
        key: 'value',
        hideable: false,
        minWidth: 120,
        sorter: true,
        render: (text: number) => <span>{text}</span>
      },
      {
        title: intl.formatMessage({ id: 'common.table.description' }),
        dataIndex: 'description',
        key: 'description',
        minWidth: 240,
        sorter: false,
        render: (text: string, record: ListItem) => {
          // The operator's description first; a built-in class without one
          // reads as what it means in the queue rather than a bare severity.
          const builtinId = record.builtin
            ? builtinPriorityClassDescriptionId(record.name)
            : undefined;
          return (
            <AutoTooltip ghost>
              {text ||
                (builtinId && intl.formatMessage({ id: builtinId })) ||
                '-'}
            </AutoTooltip>
          );
        }
      },
      {
        title: intl.formatMessage({ id: 'common.table.updateTime' }),
        dataIndex: 'updated_at',
        key: 'updated_at',
        minWidth: 160,
        sorter: true,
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
            items={getRowActions(record).map((key) => actionItems[key])}
            onSelect={(val) => handleSelect(val, record)}
          />
        )
      }
    ],
    [handleSelect, sortOrder, intl]
  );
};

export default usePriorityClassColumns;
