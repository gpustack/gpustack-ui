/**
 * Filter bar for the Usage page's "My requests" tab.
 *
 * The same date range, presets and wrapper as the Usage page's other bars.
 * The filters are the request's own attributes only — the server refuses
 * anything that describes another user or the serving side — so there is no
 * caller, route, provider or cluster to pick from, and the key, the model
 * name, the method and the tag are single-valued.
 *
 * Every change reports only the fields the user touched, each with an
 * explicit ``undefined`` for a cleared filter; the tab merges that into its
 * query, so a change to one filter never drops another.
 */
import ToolbarConfigProvider from '@/components/toolbar-config-provider';
import useRangePickerPreset from '@/pages/dashboard/hooks/use-rangepicker-preset';
import DeletedMark from '@/pages/gateway/audit/components/deleted-mark';
import type { UsageDetailsStatus } from '@/pages/usage/config/types';
import FilterBarCss from '@/pages/usage/styles/filter-bar.less';
import { DownloadOutlined, SyncOutlined } from '@ant-design/icons';
import { AutoTooltip, SimpleSelect } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { AutoComplete, Button, DatePicker, Flex, Input } from 'antd';
import dayjs from 'dayjs';
import React from 'react';
import Css from './styles/requests.module.less';

const DefaultDateConfig = {
  maxRange: 90,
  defaultRange: 29
};

// A fixed list rather than the ones seen in the range: there are a handful,
// and a list that changed with the range would move the options under the
// pointer between refreshes.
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

const tint = (active: boolean) => ({
  wrapper: { ...(active ? activeFilterStyle : {}) }
});

// One tag (a configured attribution header's value) as the filter offers it.
export interface RequestTagOption {
  key: string;
  value: string;
}

export interface RequestKeyOption {
  value: number;
  label: string;
  deleted?: boolean;
}

// One change from the bar. Only the fields the user touched are present; a
// cleared filter arrives as an explicit ``undefined`` (``null`` for the tag
// key), so the tab sets exactly what was touched and nothing else.
export interface RequestsPatch {
  dateRange?: [dayjs.Dayjs, dayjs.Dayjs];
  status?: UsageDetailsStatus;
  apiKeyId?: number;
  model?: string;
  requestMethod?: string;
  // Picking a key applies at once; clearing it drops the whole tag filter.
  tagKey?: string | null;
}

interface FilterBarProps {
  dateRange: [dayjs.Dayjs, dayjs.Dayjs];
  status?: UsageDetailsStatus;
  apiKeyId?: number;
  model?: string;
  requestMethod?: string;
  // What the text inputs show; the applied values lag by the debounce.
  requestPath: string;
  tagKey?: string;
  tagValue: string;
  requestId: string;
  apiKeyOptions: RequestKeyOption[];
  modelOptions: string[];
  tagOptions: RequestTagOption[];
  // ``tagOptions`` is a subset of the pairs in range (the server bounds what
  // it reads); the key dropdown then says so in a row that cannot be picked.
  tagsTruncated: boolean;
  onChange: (patch: RequestsPatch) => void;
  onRequestIdChange: (value: string) => void;
  onRequestPathChange: (value: string) => void;
  onTagValueChange: (value: string) => void;
  onRefresh: () => void;
  onExport: () => void;
  // An export is two server round trips with no dialog in between, so the
  // trigger is the only place feedback can go.
  exporting: boolean;
}

const FilterBar: React.FC<FilterBarProps> = (props) => {
  const {
    dateRange,
    status,
    apiKeyId,
    model,
    requestMethod,
    requestPath,
    tagKey,
    tagValue,
    requestId,
    apiKeyOptions,
    modelOptions,
    tagOptions,
    tagsTruncated,
    onChange,
    onRequestIdChange,
    onRequestPathChange,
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

  const statusOptions = (['success', 'failure'] as const).map((value) => ({
    value,
    label: intl.formatMessage({
      id:
        value === 'success'
          ? 'gateway.audit.status.ok'
          : 'gateway.audit.status.failed'
    })
  }));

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

  // Used in the dropdown rows: a deleted key is dimmed and led by the
  // delete icon, the same mark the table puts before a deleted name.
  const keyOptionRender = (option: any) =>
    option.data && (
      <span className="flex-center gap-4">
        {option.data.deleted && <DeletedMark style={{ marginRight: 4 }} />}
        <AutoTooltip
          ghost
          style={{
            color: option.data.deleted
              ? 'var(--ant-color-text-tertiary)'
              : undefined
          }}
        >
          {option.data.label}
        </AutoTooltip>
      </span>
    );

  return (
    <ToolbarConfigProvider>
      <div className={FilterBarCss.wrapper}>
        <div className={Css.filters}>
          <DatePicker.RangePicker
            maxDate={dayjs()}
            value={normalizeRangeValue(
              dateRange[0].format('YYYY-MM-DD'),
              dateRange[1].format('YYYY-MM-DD'),
              picker
            )}
            format={'YYYY-MM-DD'}
            picker={picker}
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
            styles={tint(status != null)}
            value={status}
            onChange={(value) =>
              onChange({ status: single<UsageDetailsStatus>(value) })
            }
          />
          <SimpleSelect
            allowClear
            showSearch
            optionFilterProp="label"
            options={apiKeyOptions}
            placeholder={intl.formatMessage({ id: 'usage.filter.apikey' })}
            styles={tint(apiKeyId != null)}
            value={apiKeyId}
            optionLabelRender={keyOptionRender}
            onChange={(value) => onChange({ apiKeyId: single<number>(value) })}
          />
          <SimpleSelect
            allowClear
            showSearch
            optionFilterProp="label"
            options={modelOptions.map((name) => ({ value: name, label: name }))}
            placeholder={intl.formatMessage({
              id: 'gateway.audit.filter.model'
            })}
            styles={tint(model != null)}
            value={model}
            onChange={(value) => onChange({ model: single<string>(value) })}
          />
          <SimpleSelect
            allowClear
            options={HTTP_METHODS.map((method) => ({
              value: method,
              label: method
            }))}
            placeholder={intl.formatMessage({
              id: 'gateway.audit.filter.method'
            })}
            styles={tint(requestMethod != null)}
            value={requestMethod}
            onChange={(value) =>
              onChange({ requestMethod: single<string>(value) })
            }
          />
          <Flex
            align="center"
            gap={4}
            style={{ gridRow: '1', gridColumn: '6', justifySelf: 'end' }}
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
          {/* The second row, on the first row's columns: the request id under
            the date range, the URI under the status and the key, the tag key
            under the model, the tag value under the method. The actions'
            auto-width column is left empty: it is sized by two icon buttons,
            which is no width for a text input. */}
          <Input
            allowClear
            size="large"
            placeholder={intl.formatMessage({ id: 'gateway.audit.requestId' })}
            value={requestId}
            onChange={(e) => onRequestIdChange(e.target.value)}
          />
          <Input
            allowClear
            size="large"
            className={Css.span2}
            placeholder={intl.formatMessage({ id: 'gateway.audit.filter.uri' })}
            value={requestPath}
            onChange={(e) => onRequestPathChange(e.target.value)}
          />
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
            styles={tint(tagKey != null)}
            value={tagKey}
            onChange={(value) =>
              onChange({ tagKey: single<string>(value) ?? null })
            }
          />
          <AutoComplete
            allowClear
            size="large"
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
