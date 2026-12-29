/**
 * Filter bar for the gateway Audit page.
 *
 * Visually and behaviourally mirrors the Usage page's filter bars (same date
 * range with the same presets, same wrapper class), but the entity filters
 * are single-valued: an audit row IS the entity, so the backend filters by
 * one ``route_id`` / ``api_key_id`` / ``user_id`` rather than the Tokens
 * tab's multi-select identity snapshots. The page-specific filters — status,
 * request path and the exact-match request id — ride in the same row.
 *
 * There is no All/My scope dropdown; the page decides the scope from the
 * caller's role and the user filter is offered to managers only, matching the
 * resource tabs.
 */
import ToolbarConfigProvider from '@/components/toolbar-config-provider';
import useRangePickerPreset from '@/pages/dashboard/hooks/use-rangepicker-preset';
import type { UsageDetailsStatus } from '@/pages/usage/config/types';
import FilterBarCss from '@/pages/usage/styles/filter-bar.less';
import { DownloadOutlined, SyncOutlined } from '@ant-design/icons';
import { AutoTooltip, Cascader, SimpleSelect } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { AutoComplete, Button, DatePicker, Flex, Input } from 'antd';
import dayjs from 'dayjs';
import React from 'react';
import AuditCss from '../styles/filter-bar.module.less';
import DeletedMark from './deleted-mark';

const DefaultDateConfig = {
  maxRange: 90,
  defaultRange: 29
};

// An option the entity selects are built from. ``value`` is the entity id,
// so a deleted entry stays distinguishable via the "Deleted·#id" tag.
export interface DetailsSelectOption {
  value: number;
  label: string;
  // Secondary text after the label (an API key's owner).
  description?: string;
  deleted?: boolean;
  // API keys only: the user the key belongs to, for the caller tree.
  parentId?: number | null;
  parentLabel?: string | null;
}

// One tag (a configured attribution header's value) as the filter offers it.
export interface DetailsTagOption {
  key: string;
  value: string;
}

// core-ui's SimpleSelect reports every change as an array, whatever the mode
// (its "select all" checkbox needs one). These filters are single-valued, so
// the first element is the value; an empty array is a cleared filter.
const single = <T,>(value: unknown): T | undefined =>
  Array.isArray(value) ? (value[0] as T) : (value as T | undefined);

// A filter that is in effect wears the brand colour's lightest tint, so the
// active filters separate from the untouched ones without a label.
const activeFilterStyle: React.CSSProperties = {
  background: 'var(--ant-color-primary-bg)'
};

// The methods the filter offers. A fixed list rather than the ones seen in
// the range: there are a handful, and a list that changed with the range
// would move the options under the pointer between refreshes.
const HTTP_METHODS = [
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'HEAD',
  'OPTIONS'
];

// The option value of the "only some tags are listed" note. Not a header
// name: a header name has no whitespace in it.
const TRUNCATED_NOTE = 'not a tag key: truncated';

// One change from the bar. Every field is optional: the bar reports what the
// user touched and the tab merges it into its query.
export interface FilterPatch {
  dateRange?: [dayjs.Dayjs, dayjs.Dayjs];
  routeId?: number;
  modelName?: string;
  providerId?: number;
  clusterId?: number;
  apiKeyId?: number;
  userId?: number;
  status?: UsageDetailsStatus;
  // One exact code instead of a class.
  statusCode?: number | null;
  requestPath?: string;
  requestMethod?: string;
  tagKey?: string | null;
  tagValue?: string;
  requestId?: string;
}

interface FilterBarProps {
  dateRange: [dayjs.Dayjs, dayjs.Dayjs];
  routeId?: number;
  // The deployment by name; a plain list of strings.
  modelName?: string;
  providerId?: number;
  clusterId?: number;
  apiKeyId?: number;
  userId?: number;
  status?: UsageDetailsStatus;
  statusCode?: number;
  // The codes that actually appear in the range; the status dropdown lists
  // them under their class so one of them can be picked exactly.
  statusCodes: number[];
  // What the URI input shows; the applied value lags by the debounce.
  requestPath: string;
  // One of the methods the dropdown offers, upper-case as the gateway
  // stores it.
  requestMethod?: string;
  // The tag filter: a key chosen from the configured tags, then a value
  // typed by the user — ``*`` and ``?`` are wildcards — with the distinct
  // values seen so far offered as completions.
  tagKey?: string;
  // What the value input shows; the applied value lags by the debounce.
  tagValue: string;
  tagOptions: DetailsTagOption[];
  // ``tagOptions`` is a subset of the pairs in range (the server bounds what
  // it reads); the key dropdown then says so in a row that cannot be picked.
  tagsTruncated: boolean;
  requestId: string;
  routeOptions: DetailsSelectOption[];
  modelOptions: string[];
  providerOptions: DetailsSelectOption[];
  clusterOptions: DetailsSelectOption[];
  apiKeyOptions: DetailsSelectOption[];
  // Ignored unless ``canManageUsers``; the backend refuses another user's id
  // in self scope.
  userOptions: DetailsSelectOption[];
  canManageUsers: boolean;
  onChange: (patch: FilterPatch) => void;
  // The text filters are debounced by the caller and report through their
  // own callbacks.
  onRequestIdChange: (value: string) => void;
  onRequestPathChange: (value: string) => void;
  // Picking a key (or clearing it) applies at once; clearing also clears the
  // value.
  onTagKeyChange: (key: string | undefined) => void;
  onTagValueChange: (value: string) => void;
  onRefresh: () => void;
  onExport: () => void;
  // An export is two server round trips (size, then stream) with no dialog
  // in between, so the trigger is the only place feedback can go.
  exporting: boolean;
}

const FilterBar: React.FC<FilterBarProps> = (props) => {
  const {
    dateRange,
    routeId,
    modelName,
    providerId,
    clusterId,
    userId,
    apiKeyId,
    status,
    statusCode,
    statusCodes,
    routeOptions,
    modelOptions,
    providerOptions,
    clusterOptions,
    requestPath,
    requestMethod,
    tagKey,
    tagValue,
    tagOptions,
    tagsTruncated,
    requestId,
    apiKeyOptions,
    userOptions,
    canManageUsers,
    onChange,
    onRequestIdChange,
    onRequestPathChange,
    onTagKeyChange,
    onTagValueChange,
    onRefresh,
    onExport,
    exporting
  } = props;
  const intl = useIntl();

  const { rangePresets, picker, normalizeRangeValue } = useRangePickerPreset({
    range: DefaultDateConfig.maxRange,
    disabledDate: true,
    presetRanges: [
      {
        label: intl.formatMessage({
          id: 'dashboard.usage.datePicker.last7days'
        }),
        value: [dayjs().add(-6, 'd'), dayjs()]
      },
      {
        label: intl.formatMessage({
          id: 'dashboard.usage.datePicker.last30days'
        }),
        value: [dayjs().add(-29, 'd'), dayjs()]
      },
      {
        label: intl.formatMessage({
          id: 'dashboard.usage.datePicker.last60days'
        }),
        value: [dayjs().add(-59, 'd'), dayjs()]
      },
      {
        label: intl.formatMessage({
          id: 'dashboard.usage.datePicker.last90days'
        }),
        value: [dayjs().add(-89, 'd'), dayjs()]
      }
    ]
  });

  const rangePickerValue: [dayjs.Dayjs, dayjs.Dayjs] =
    dateRange?.[0] && dateRange?.[1]
      ? normalizeRangeValue(
          dateRange[0].format('YYYY-MM-DD'),
          dateRange[1].format('YYYY-MM-DD'),
          picker
        )
      : [dayjs().add(-DefaultDateConfig.defaultRange, 'd'), dayjs()];

  // only dates after today should be disabled.
  const disabledDate = (current: dayjs.Dayjs) =>
    current && current > dayjs().endOf('day');

  // A deleted entry is dimmed and led by the delete icon, the same mark the
  // table puts before a deleted name.
  const deletedLabelStyle = (deleted?: boolean) =>
    deleted ? { color: 'var(--ant-color-text-tertiary)' } : undefined;

  // A dropdown row. core-ui's SimpleSelect draws its rows from
  // ``optionLabelRender`` and overrides ``optionRender`` with its own, so a
  // render passed as ``optionRender`` never runs. The selected value is not
  // drawn from it (it shows the option's plain label), so a picked entry
  // stays short while the row beneath carries the description.
  const entityOptionRender = (option: any) => {
    const { data } = option;
    if (!data) return null;
    return (
      <span className="flex-center gap-4">
        {data.deleted && <DeletedMark style={{ marginRight: 4 }} />}
        <AutoTooltip ghost style={deletedLabelStyle(data.deleted)}>
          {data.label}
        </AutoTooltip>
        {data.description && (
          <span
            className="text-tertiary"
            style={{ fontSize: 12, maxWidth: 160 }}
          >
            {data.description}
          </span>
        )}
      </span>
    );
  };

  // The keys on offer are whatever the configured attribution headers have
  // produced; the values are typed, with the ones seen so far as completions.
  const tagKeys = [...new Set(tagOptions.map((option) => option.key))];
  const tagValueOptions = tagOptions
    .filter((option) => option.key === tagKey)
    .map((option) => option.value);
  // The note closes the list when the server left pairs out. A key is a tag
  // key, so a value no header can carry cannot be picked by mistake even if
  // the row were enabled; a value may still be typed.
  const tagKeyOptions = [
    ...tagKeys.map((key) => ({ value: key, label: key })),
    ...(tagsTruncated
      ? [
          {
            value: TRUNCATED_NOTE,
            label: intl.formatMessage({
              id: 'gateway.audit.filter.tagTruncated'
            }),
            disabled: true
          }
        ]
      : [])
  ];

  // The three entity selects differ only in option source, value and
  // placeholder; one builder keeps their widths and renderers in step.
  const entitySelect = (
    key: 'routeId' | 'providerId' | 'clusterId' | 'apiKeyId' | 'userId',
    options: DetailsSelectOption[],
    placeholderId: string
  ) => (
    <SimpleSelect
      allowClear
      showSearch
      optionFilterProp="label"
      options={options}
      placeholder={intl.formatMessage({ id: placeholderId })}
      styles={{
        wrapper: {
          ...(props[key] != null ? activeFilterStyle : {})
        }
      }}
      value={props[key]}
      optionLabelRender={entityOptionRender}
      onChange={(value) => onChange({ [key]: single<number>(value) })}
    />
  );

  // Deployments are offered by name: the row's id is optional, the name is
  // not, so a name is the one key that can always be filtered on.
  const modelSelect = (
    <SimpleSelect
      allowClear
      showSearch
      optionFilterProp="label"
      options={modelOptions.map((name) => ({ value: name, label: name }))}
      placeholder={intl.formatMessage({ id: 'gateway.audit.filter.model' })}
      styles={{
        wrapper: {
          ...(modelName != null ? activeFilterStyle : {})
        }
      }}
      value={modelName}
      onChange={(value) => onChange({ modelName: single<string>(value) })}
    />
  );

  // The status filter offers the two outcome classes and, under each, the
  // codes that actually appear in the range. A class is the thing an admin
  // scans for ("did anything fail"); a code is the thing to dig into once
  // something has ("which 4xx"). Only codes with rows are listed, so the
  // list never promises a code the table would then show nothing for.
  type StatusValue = UsageDetailsStatus | `code:${number}`;
  const statusGroups: {
    value: UsageDetailsStatus;
    label: string;
    codes: number[];
  }[] = (['success', 'failure'] as const).map((value) => ({
    value,
    label: intl.formatMessage({
      id:
        value === 'success'
          ? 'gateway.audit.status.ok'
          : 'gateway.audit.status.failed'
    }),
    codes: statusCodes.filter((code) =>
      value === 'success' ? code < 400 : code >= 400
    )
  }));
  const statusOptions = statusGroups.map((group) => ({
    label: group.label,
    options: [
      {
        value: group.value,
        label: intl.formatMessage(
          { id: 'gateway.audit.status.allOf' },
          { status: group.label }
        )
      },
      ...group.codes.map((code) => ({
        value: `code:${code}` as StatusValue,
        label: String(code)
      }))
    ]
  }));
  // The dropdown is single-valued; a class and a code are the same filter
  // in two granularities, so one value carries whichever is in effect.
  const statusValue: StatusValue | undefined =
    statusCode != null
      ? `code:${statusCode}`
      : status != null
        ? status
        : undefined;
  const onStatusChange = (value: StatusValue | undefined) => {
    const code = value?.startsWith('code:')
      ? Number(value.slice('code:'.length))
      : null;
    onChange({
      statusCode: code,
      status: code == null ? (value as UsageDetailsStatus) : undefined
    });
  };

  // "Who called" as one tree: a user, with their API keys beneath it. Picking
  // a user filters by user, picking a key by key — the two query params the
  // backend already takes, in one control instead of two selects whose
  // combinations were mostly invalid (a key never sits under another user).
  const callerGroups = new Map<
    string,
    {
      value: string;
      label: string;
      // A user who no longer exists: marked like a deleted key.
      deleted?: boolean;
      children: DetailsSelectOption[];
    }
  >();
  const callerGroup = (
    parentId?: number | null,
    parentLabel?: string | null,
    deleted?: boolean
  ) => {
    const id =
      parentId != null ? `user:${parentId}` : `owner:${parentLabel ?? ''}`;
    if (!callerGroups.has(id)) {
      // A key whose owner did not resolve gets a heading that cannot itself
      // be picked: the user filter is by id, and there is none to send. It
      // is left enabled — a disabled option would disable its children too,
      // and the keys under the heading are exactly what can be picked — and
      // ``onChange`` below is where the pick is ignored instead.
      callerGroups.set(id, {
        value: id,
        label: parentLabel || '#',
        deleted,
        children: []
      });
    }
    return callerGroups.get(id)!;
  };
  userOptions.forEach((user) =>
    callerGroup(user.value, user.label, user.deleted)
  );
  apiKeyOptions.forEach((key) =>
    callerGroup(key.parentId, key.parentLabel).children.push(key)
  );
  const callerTree = [...callerGroups.values()].map((group) => ({
    value: group.value,
    label: group.label,
    deleted: group.deleted,
    children: group.children.map((key) => ({
      value: `key:${key.value}`,
      label: key.label,
      deleted: key.deleted
    }))
  }));
  // The controlled value is the full path down to the leaf; a key alone is
  // not enough for the Cascader to know which branch to show open.
  const callerPath = (() => {
    if (apiKeyId != null) {
      const key = apiKeyOptions.find((option) => option.value === apiKeyId);
      const owner = key
        ? key.parentId != null
          ? `user:${key.parentId}`
          : `owner:${key.parentLabel ?? ''}`
        : null;
      return owner ? [owner, `key:${apiKeyId}`] : [`key:${apiKeyId}`];
    }
    return userId != null ? [`user:${userId}`] : undefined;
  })();
  const callerOptionNode = ({ data }: { data: any }) => (
    <span className="flex-center gap-4">
      {data.deleted && <DeletedMark style={{ marginRight: 4 }} />}
      <AutoTooltip ghost style={deletedLabelStyle(data.deleted)}>
        {data.label}
      </AutoTooltip>
      {data.description && (
        <span className="text-tertiary" style={{ fontSize: 12, maxWidth: 160 }}>
          {data.description}
        </span>
      )}
    </span>
  );

  return (
    <ToolbarConfigProvider>
      <div className={FilterBarCss.wrapper}>
        <div className={AuditCss.filters}>
          <DatePicker.RangePicker
            maxDate={dayjs()}
            value={rangePickerValue}
            format={'YYYY-MM-DD'}
            picker={picker}
            disabledDate={disabledDate}
            presets={rangePresets}
            allowClear={false}
            style={{ width: '100%' }}
            onChange={(dates) => {
              if (dates?.[0] && dates?.[1]) {
                onChange({ dateRange: [dates[0], dates[1]] });
              }
            }}
          />
          <SimpleSelect
            allowClear
            options={statusOptions}
            placeholder={intl.formatMessage({ id: 'gateway.audit.col.status' })}
            styles={{
              wrapper: {
                ...(statusValue != null ? activeFilterStyle : {})
              }
            }}
            value={statusValue}
            onChange={(value) => onStatusChange(single<StatusValue>(value))}
          />
          {canManageUsers ? (
            <div
              className={AuditCss.callerField}
              style={{
                ...(userId != null || apiKeyId != null ? activeFilterStyle : {})
              }}
            >
              <Cascader
                allowClear
                showSearch
                changeOnSelect
                // antd 6 sizes its Cascader one step taller than a Select at
                // every size name (lg: 54 vs 40), so the height is pinned to
                // the toolbar's 36px instead of trusted to a size name.
                style={{
                  height: 'var(--ant-control-height-lg, 36px)',
                  width: '100%'
                }}
                isInFormItems={false}
                placeholder={intl.formatMessage({
                  id: 'gateway.audit.filter.caller'
                })}
                options={callerTree}
                value={callerPath}
                expandTrigger="hover"
                // Not the global ``cascader-popup-wrapper``: that one pins the
                // popup into a field-anchored container, and this popup is
                // rendered to the body. The class is this bar's own (hashed by
                // the CSS Module), set beside antd's on the popup's root.
                classNames={{
                  popup: { root: AuditCss.callerCascader }
                }}
                optionNode={callerOptionNode}
                onChange={(value: (string | number | null)[] | undefined) => {
                  const leaf = String(value?.[value.length - 1] ?? '');
                  // An unresolved owner's heading is no filter: it stands for
                  // keys whose user is unknown, not for a user id to send.
                  // Ignored here, since a cascader option cannot be made
                  // unselectable without disabling the keys beneath it —
                  // reporting it would clear the caller filter in effect.
                  if (leaf.startsWith('owner:')) return;
                  onChange({
                    userId: leaf.startsWith('user:')
                      ? Number(leaf.slice(5))
                      : undefined,
                    apiKeyId: leaf.startsWith('key:')
                      ? Number(leaf.slice(4))
                      : undefined
                  });
                }}
              />
            </div>
          ) : (
            entitySelect('apiKeyId', apiKeyOptions, 'usage.filter.apikey')
          )}
          {entitySelect('routeId', routeOptions, 'gateway.audit.filter.route')}
          {entitySelect(
            'clusterId',
            clusterOptions,
            'gateway.audit.filter.cluster'
          )}
          {modelSelect}
          {entitySelect(
            'providerId',
            providerOptions,
            'gateway.audit.filter.provider'
          )}
          {/* The two actions take the grid's trailing auto-width column, at
              the end of the first row. */}
          <Flex
            align="center"
            gap={4}
            style={{ gridRow: '1', gridColumn: '8', justifySelf: 'end' }}
          >
            <Button
              type="text"
              style={{ color: 'var(--ant-color-text-tertiary)' }}
              onClick={onRefresh}
              icon={<SyncOutlined />}
              // An icon-only button: the name is what a screen reader announces
              // and what a keyboard user sees on focus.
              title={intl.formatMessage({ id: 'common.button.refresh' })}
              aria-label={intl.formatMessage({ id: 'common.button.refresh' })}
            />
            <Button
              icon={<DownloadOutlined />}
              loading={exporting}
              onClick={onExport}
              title={intl.formatMessage({ id: 'usage.export.table' })}
              aria-label={intl.formatMessage({ id: 'usage.export.table' })}
            />
          </Flex>
          {/* The text filters take the second row on the first row's grid:
            Request ID under date + status, method + URI under caller + route,
            the tag key under cluster, the tag value under model + provider. */}
          <Input
            allowClear
            size="large"
            className={AuditCss.span2}
            placeholder={intl.formatMessage({ id: 'gateway.audit.requestId' })}
            value={requestId}
            onChange={(e) => onRequestIdChange(e.target.value)}
          />
          {/* The method and the URI share the two columns the URI had: the
            method takes a fixed share and the URI keeps the rest, so only
            the URI gets narrower and the row's edges stay where they were. */}
          <div className={AuditCss.methodAndUri}>
            <SimpleSelect
              allowClear
              options={HTTP_METHODS.map((method) => ({
                value: method,
                label: method
              }))}
              placeholder={intl.formatMessage({
                id: 'gateway.audit.filter.method'
              })}
              styles={{
                wrapper: {
                  ...(requestMethod != null ? activeFilterStyle : {})
                }
              }}
              value={requestMethod}
              onChange={(value) =>
                onChange({ requestMethod: single<string>(value) })
              }
            />
            <Input
              allowClear
              size="large"
              placeholder={intl.formatMessage({
                id: 'gateway.audit.filter.uri'
              })}
              value={requestPath}
              onChange={(e) => onRequestPathChange(e.target.value)}
            />
          </div>
          <SimpleSelect
            allowClear
            showSearch
            optionFilterProp="label"
            options={tagKeyOptions}
            placeholder={intl.formatMessage({ id: 'gateway.audit.filter.tag' })}
            // The note that only some tags are listed is a sentence, not a
            // key: at the select's own width it would be cut to its first
            // words. The popup is let grow to fit it instead.
            popupMatchSelectWidth={false}
            styles={{
              wrapper: {
                flex: 'unset',
                ...(tagKey != null ? activeFilterStyle : {})
              }
            }}
            value={tagKey}
            onChange={(value) => onTagKeyChange(single<string>(value))}
          />
          <AutoComplete
            allowClear
            size="large"
            className={AuditCss.span2}
            disabled={!tagKey}
            options={tagValueOptions.map((value) => ({ value }))}
            placeholder={intl.formatMessage({
              id: 'gateway.audit.filter.tagValue'
            })}
            value={tagValue}
            onChange={(value) => onTagValueChange(String(value ?? ''))}
          />
        </div>
      </div>
    </ToolbarConfigProvider>
  );
};

export default FilterBar;
