// columns.ts
import { tableSorter } from '@/config/settings';
import type { RequestPriorityClassItem } from '@/hooks/use-request-priority-classes';
import ColumnTitleWithTip from '@/pages/_components/column-title-with-tip';
import { usePluginListColumns } from '@/plugins/list-extra-columns';
import { DashboardOutlined } from '@ant-design/icons';
import {
  AutoTooltip,
  DropdownButtons,
  IconFont,
  icons,
  TextAttribute,
  ThemeTag,
  type TableColumnProps
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { MenuProps, Tooltip } from 'antd';
import dayjs from 'dayjs';
import { useMemo } from 'react';
import RequestPriorityCell from '../components/request-priority-cell';
import { ListItem } from '../config/types';
import type { APIKeyConfigAction } from '../plugin';

type APIKeyAction = Omit<Global.ActionItem<ListItem>, 'disabled' | 'label'> & {
  // Per-row callback (function) is the host's default; placeholders use a
  // plain boolean to render the menu item grayed out unconditionally.
  disabled?: boolean | ((record: ListItem) => boolean);
  // ReactNode allowed so disabled placeholders can render a Tooltip-
  // wrapped label (paired with `locale: false`).
  label: string | React.ReactNode;
  onClick?: (record: ListItem) => void;
};

type RankedAction = APIKeyAction & { priority: number };

interface ColumnsHookProps {
  handleSelect: (val: string, record: ListItem, item?: APIKeyAction) => void;
  sortOrder: string[];
  // Reveal the Creator column to callers who can see other users' keys
  // (platform admin or current-Org owner). Members only see their own
  // keys, so the column would be redundant for them.
  showCreator?: boolean;
  // The request priority classes by id, to name the one a key carries.
  priorityClasses?: Map<number, RequestPriorityClassItem>;
  // Where a fixed policy makes the class the key carries not what runs:
  // the owner whose policy is fixed, and the class their keys run as.
  // Applied only to that owner's rows.
  fixedPolicyOwner?: { userName: string; classId: number | null };
  configActions?: APIKeyConfigAction[];
  // Dispatches the click for a plugin-contributed dropdown entry to the
  // controller `useCreate()` returned for that entry.
  onConfigAction?: (actionKey: string, record: ListItem) => void;
}

const useModelsColumns = ({
  handleSelect,
  sortOrder,
  showCreator,
  priorityClasses,
  fixedPolicyOwner,
  configActions = [],
  onConfigAction
}: ColumnsHookProps): TableColumnProps[] => {
  const intl = useIntl();
  const pluginCols = usePluginListColumns('apiKeys');

  const actionList = useMemo<APIKeyAction[]>(() => {
    // Built-ins use a step-of-10 priority scale so plugins have room
    // to insert at any position (e.g. 5 before Edit, 15 between Edit
    // and Delete, 25 after Delete). The final list is sorted purely
    // by priority — Delete sits last by virtue of its higher number,
    // not by a special-case for `danger`.
    const builtIns: RankedAction[] = [
      {
        label: 'common.button.edit',
        key: 'edit',
        icon: icons.EditOutlined,
        priority: 10
      },
      {
        label: 'common.button.delete',
        key: 'delete',
        icon: icons.DeleteOutlined,
        props: { danger: true },
        priority: 20
      }
    ];

    const fromPlugins: RankedAction[] = configActions.map((a) => ({
      label: a.labelId,
      key: a.key,
      icon: a.icon,
      priority: a.priority ?? 100,
      props: a.danger ? { danger: true } : undefined,
      onClick: (record: ListItem) => onConfigAction?.(a.key, record)
    }));

    // Show disabled placeholders for IP Access Control / Quota Limit in
    // the OSS build only — when the enterprise plugin contributes the
    // real entry under the same key, skip the placeholder so the live
    // action takes over. Keeps the dropdown's surface area consistent
    // between editions while making the upgrade path discoverable.
    const pluginKeys = new Set(configActions.map((a) => a.key));
    const enterpriseTooltip = intl.formatMessage({
      id: 'common.enterprise.feature'
    });
    const enterprisePlaceholder = (labelId: string): React.ReactNode => (
      <Tooltip title={enterpriseTooltip} placement="left">
        <span style={{ display: 'inline-block' }}>
          {intl.formatMessage({ id: labelId })}
        </span>
      </Tooltip>
    );
    const placeholders: RankedAction[] = [];
    if (!pluginKeys.has('ipConfig')) {
      placeholders.push({
        key: 'ipConfig',
        label: enterprisePlaceholder('apikeys.button.ipConfig'),
        locale: false,
        icon: <IconFont type="icon-safe-ip" />,
        disabled: true,
        priority: 12
      });
    }
    if (!pluginKeys.has('quotaLimit')) {
      placeholders.push({
        key: 'quotaLimit',
        label: enterprisePlaceholder('quotaLimits.button.title'),
        locale: false,
        icon: <DashboardOutlined />,
        disabled: true,
        priority: 14
      });
    }

    return [...builtIns, ...fromPlugins, ...placeholders].sort(
      (a, b) => a.priority - b.priority
    );
  }, [intl, configActions, onConfigAction]);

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
        sorter: tableSorter(1),
        render: (text: string, record: ListItem) => (
          <span
            className="flex items-center gap-8"
            style={{ maxWidth: '100%' }}
          >
            <AutoTooltip ghost title={text}>
              <span className="text-primary">{text}</span>
            </AutoTooltip>
            {record.is_custom && (
              <TextAttribute>
                {intl.formatMessage({ id: 'playground.params.custom' })}
              </TextAttribute>
            )}
          </span>
        )
      },
      ...pluginRendered,
      {
        title: intl.formatMessage({ id: 'apikeys.table.key' }),
        dataIndex: 'masked_value',
        key: 'masked_value',
        minWidth: 140,
        render: (text: string) => <AutoTooltip ghost>{text || '-'}</AutoTooltip>
      },
      {
        title: intl.formatMessage({ id: 'apikeys.form.expiretime' }),
        dataIndex: 'expires_at',
        key: 'expires_at',
        minWidth: 150,
        sorter: tableSorter(2),
        render: (text: string) => (
          <AutoTooltip ghost>
            {text
              ? dayjs(text).format('YYYY-MM-DD HH:mm:ss')
              : intl.formatMessage({
                  id: 'apikeys.form.expiration.never'
                })}
          </AutoTooltip>
        )
      },
      {
        title: intl.formatMessage({ id: 'apikeys.access.permissions' }),
        dataIndex: 'allowed_model_names',
        key: 'allowed_model_names',
        minWidth: 160,
        render: (text: string[], record: ListItem) => (
          // Every granted scope reads as one compact tag on a wrapping row;
          // the abbreviations carry their full name in a tooltip.
          <div
            className="flex-center gap-4"
            style={{ maxWidth: '100%', flexWrap: 'wrap' }}
          >
            {(record.scope?.includes('management') ||
              record.scope?.includes('*')) && (
              <Tooltip
                title={intl.formatMessage({
                  id: 'apikeys.accessScope.management'
                })}
              >
                {/* A short localized label: the tooltip carries the full
                    name, so the tag itself stays a compact word. */}
                <ThemeTag>
                  {intl.formatMessage({
                    id: 'apikeys.accessScope.management.short'
                  })}
                </ThemeTag>
              </Tooltip>
            )}
            {(record.scope?.includes('inference') ||
              record.scope?.includes('*')) && (
              <ThemeTag>
                <AutoTooltip ghost>
                  {record.allowed_model_names?.length
                    ? record.allowed_model_names.join(', ')
                    : intl.formatMessage({ id: 'apikeys.models.all' })}
                </AutoTooltip>
              </ThemeTag>
            )}
            {(record.scope?.includes('mcp') || record.scope?.includes('*')) && (
              <Tooltip
                title={intl.formatMessage({ id: 'apikeys.accessScope.mcp' })}
              >
                <ThemeTag>MCP</ThemeTag>
              </Tooltip>
            )}
          </div>
        )
      },
      {
        title: (
          <ColumnTitleWithTip
            title={intl.formatMessage({ id: 'apikeys.table.requestPriority' })}
            tip={intl.formatMessage({
              id: 'apikeys.table.requestPriority.tips'
            })}
          />
        ),
        dataIndex: 'request_priority_class_id',
        key: 'request_priority_class_id',
        minWidth: 170,
        render: (classId: number | null, record: ListItem) => (
          <RequestPriorityCell
            classId={classId}
            // The caller's list is their own keys, so every row is theirs;
            // an administrator's list names the creator on each row.
            effectiveClassId={
              fixedPolicyOwner &&
              (!showCreator || record.user_name === fixedPolicyOwner.userName)
                ? fixedPolicyOwner.classId
                : undefined
            }
            classes={priorityClasses}
          />
        )
      },
      {
        title: intl.formatMessage({ id: 'common.table.description' }),
        dataIndex: 'description',
        key: 'description',
        minWidth: 140,
        render: (text: string) => <AutoTooltip ghost>{text}</AutoTooltip>
      },
      {
        title: intl.formatMessage({ id: 'common.table.creator' }),
        dataIndex: 'user_name',
        key: 'user_name',
        minWidth: 120,
        hidden: !showCreator,
        render: (text: string) => <AutoTooltip ghost>{text || '-'}</AutoTooltip>
      },
      {
        title: intl.formatMessage({ id: 'common.table.createTime' }),
        dataIndex: 'created_at',
        key: 'created_at',
        minWidth: 160,
        sorter: tableSorter(3),
        render: (text: number) => (
          <AutoTooltip ghost>
            {dayjs(text).format('YYYY-MM-DD HH:mm:ss')}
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
        render: (text, record) => (
          <DropdownButtons
            items={actionList as MenuProps['items']}
            onSelect={(val, item) =>
              handleSelect(val, record, item as APIKeyAction)
            }
          />
        )
      }
    ];
  }, [
    intl,
    showCreator,
    priorityClasses,
    fixedPolicyOwner,
    handleSelect,
    actionList,
    pluginCols
  ]);
};

export default useModelsColumns;
