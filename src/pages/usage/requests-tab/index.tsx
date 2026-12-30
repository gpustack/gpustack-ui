/**
 * The Usage page's "My requests" tab: the requests the caller sent.
 *
 * The Tokens tab shows the daily rollup of a user's own consumption; this is
 * the list behind it, read from the own-requests endpoints. It is offered to
 * those who cannot see an Org's usage — whoever can, has Gateway > Audit,
 * which shows every request with the serving side beside it.
 *
 * Every filter change fetches at once and resets to page 1. The three text
 * inputs are debounced, and what they show leads what is applied: a box
 * bound to the debounced value would drop the characters typed inside the
 * debounce window.
 */
import { PaginationKey } from '@/config/settings';
import { usePaginationStatus } from '@/hooks/use-pagination-status';
import {
  Cell,
  EntityText,
  formatMs,
  InfoTitle,
  isMcpToolRow,
  SECONDARY_COLOR,
  splitMcpToolName,
  Text,
  TokenCell
} from '@/pages/gateway/audit/hooks/use-columns';
import {
  USAGE_REQUESTS_EXPORT,
  USAGE_REQUESTS_EXPORT_ESTIMATE
} from '@/pages/usage/apis/usage-requests';
import { USAGE_DETAILS_STATUS_OK } from '@/pages/usage/config';
import type {
  UsageDetailsStatus,
  UsageRequestItem,
  UsageRequestsFilters
} from '@/pages/usage/config/types';
import useExportUsage from '@/pages/usage/services/use-export-usage';
import {
  AutoTooltip,
  CopyButton,
  Table as SealTable,
  type TableColumnProps
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Flex, Tag, Tooltip } from 'antd';
import dayjs from 'dayjs';
import _ from 'lodash';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import FilterBar, { type RequestsPatch } from './filter-bar';
import useQuery from './services/use-query';
import useQueryMeta from './services/use-query-meta';
import Css from './styles/requests.module.less';

const TEXT_FILTER_DEBOUNCE_MS = 400;
const DEFAULT_DATE_RANGE_DAYS = 29;
const DEFAULT_PER_PAGE = 20;

const TAG_STYLE: React.CSSProperties = {
  margin: 0,
  fontSize: 12,
  lineHeight: '18px'
};

// The query state: the filters, plus the page being shown. The text filters
// hold what is applied; what the inputs show is kept apart (see the tab).
type RequestsParams = {
  dateRange: [dayjs.Dayjs, dayjs.Dayjs];
  apiKeyId?: number;
  model?: string;
  status?: UsageDetailsStatus;
  requestMethod?: string;
  requestPath?: string;
  tagKey?: string;
  tagValue: string;
  requestId?: string;
  page: number;
  perPage: number;
};

// The wire filters shared by the list and the export. ``scope`` is never
// sent and nothing describes another user or the serving side: the rows are
// the caller's own, and the server refuses any other parameter.
const toFilters = (params: RequestsParams): UsageRequestsFilters => ({
  start_date: params.dateRange[0].format('YYYY-MM-DD'),
  end_date: params.dateRange[1].format('YYYY-MM-DD'),
  api_key_id: params.apiKeyId,
  model_name: params.model,
  status: params.status,
  request_method: params.requestMethod || undefined,
  // A glob (``*`` / ``?``) or an exact path; a cleared box is no filter.
  request_path: params.requestPath?.trim() || undefined,
  // A key alone matches every request that carries it; the value input is a
  // glob, and an empty one is ``*``.
  tag_key: params.tagKey,
  tag_value: params.tagKey ? params.tagValue.trim() || '*' : undefined,
  request_id: params.requestId?.trim() || undefined
});

const defaultDateRange = (): [dayjs.Dayjs, dayjs.Dayjs] => [
  dayjs().subtract(DEFAULT_DATE_RANGE_DAYS, 'day'),
  dayjs()
];

// The key the table rows are known by. A request has no id of its own on
// the wire, and its request id may repeat (a gateway fallback reports twice
// under one), so the row's position is the key — with the page in front, so
// the first row of one page is not the "same" row as the first of the next
// and a row's transient state (a copy button's tick) stays with its page.
const ROW_KEY = '_rowKey';
type Row = UsageRequestItem & { _rowKey: string };

const toRows = (items: UsageRequestItem[] | undefined, page: number): Row[] =>
  (items ?? []).map((item, index) => ({
    ...item,
    [ROW_KEY]: `${page}-${index}`
  }));

const RequestsTab: React.FC = () => {
  const intl = useIntl();
  const { pagination, setPagination } = usePaginationStatus(
    PaginationKey.MyRequests
  );
  const [params, setParams] = useState<RequestsParams>(() => ({
    dateRange: defaultDateRange(),
    tagValue: '',
    page: 1,
    perPage: pagination.perPage || DEFAULT_PER_PAGE
  }));
  // Latest params, so the stable debounced handlers read current values.
  const paramsRef = useRef(params);
  paramsRef.current = params;
  // What the three text inputs show; the applied values lag by the debounce.
  const [inputs, setInputs] = useState({
    requestId: '',
    requestPath: '',
    tagValue: ''
  });

  const { detailData: data, loading, fetchData } = useQuery();
  const { detailData: meta, fetchData: fetchMeta } = useQueryMeta();
  const { exporting, estimating, exportWithPreflight } = useExportUsage({
    exportUrl: USAGE_REQUESTS_EXPORT,
    estimateUrl: USAGE_REQUESTS_EXPORT_ESTIMATE
  });

  // Single fetch entry point: merge the patch into the current params,
  // persist them, then request — one request per user action.
  const fetchRequests = useMemoizedFn((patch: Partial<RequestsParams>) => {
    const next = { ...paramsRef.current, ...patch };
    // Synced here as well as in the render: a second update in the same
    // tick would otherwise merge into the previous params.
    paramsRef.current = next;
    setParams(next);
    return fetchData({
      ...toFilters(next),
      page: next.page,
      perPage: next.perPage
    });
  });

  // The options follow the date range and nothing else: the filters must not
  // narrow their own option lists down to the selected entry.
  const loadMeta = useMemoizedFn((dateRange: [dayjs.Dayjs, dayjs.Dayjs]) =>
    fetchMeta({
      start_date: dateRange[0].format('YYYY-MM-DD'),
      end_date: dateRange[1].format('YYYY-MM-DD')
    })
  );

  // First load only — subsequent fetches are driven by the handlers below.
  useEffect(() => {
    fetchRequests({});
    loadMeta(paramsRef.current.dateRange);
  }, []);

  const handleFilterChange = (patch: RequestsPatch) => {
    const { tagKey, ...rest } = patch;
    if (patch.dateRange) {
      loadMeta(patch.dateRange);
    }
    if ('tagKey' in patch) {
      // Picking a key keeps it and clears the value typed for the old one;
      // clearing the key drops the pair. Everything else is untouched. A
      // typed value still inside the debounce window is cancelled too, or
      // it would arrive after this and be matched against the new key.
      tagValueSearch.cancel();
      setInputs((prev) => ({ ...prev, tagValue: '' }));
      fetchRequests({
        ...rest,
        tagKey: tagKey ?? undefined,
        tagValue: '',
        page: 1
      });
      return;
    }
    fetchRequests({ ...rest, page: 1 });
  };

  // The text inputs are debounced, since they are matched exactly and a
  // per-keystroke request would only ever return nothing. Each reports only
  // its own field, so typing in one cannot reset another filter.
  const requestIdSearch = useMemo(
    () =>
      _.debounce(
        (value: string) => fetchRequests({ requestId: value, page: 1 }),
        TEXT_FILTER_DEBOUNCE_MS
      ),
    [fetchRequests]
  );
  const requestPathSearch = useMemo(
    () =>
      _.debounce(
        (value: string) => fetchRequests({ requestPath: value, page: 1 }),
        TEXT_FILTER_DEBOUNCE_MS
      ),
    [fetchRequests]
  );
  const tagValueSearch = useMemo(
    () =>
      _.debounce(
        (value: string) => fetchRequests({ tagValue: value, page: 1 }),
        TEXT_FILTER_DEBOUNCE_MS
      ),
    [fetchRequests]
  );

  // A keystroke still inside the debounce window must not fire a request
  // for a tab that has been left.
  useEffect(
    () => () => {
      requestIdSearch.cancel();
      requestPathSearch.cancel();
      tagValueSearch.cancel();
    },
    [requestIdSearch, requestPathSearch, tagValueSearch]
  );

  // A tag clicked in the table applies the tag filter at once: the value is
  // a known exact one, so there is nothing to debounce.
  const handleTagFilter = useMemoizedFn((key: string, value: string) => {
    // The clicked value replaces whatever was typed; a typed one still
    // pending would otherwise arrive after it.
    tagValueSearch.cancel();
    setInputs((prev) => ({ ...prev, tagValue: value }));
    fetchRequests({ tagKey: key, tagValue: value, page: 1 });
  });

  const columns: TableColumnProps[] = useMemo(() => {
    // Decode speed: the tokens after the first, over the time after the
    // first token. Streaming rows only, and null when there is nothing to
    // divide.
    const tokensPerSecond = (record: UsageRequestItem): number | null => {
      if (record.ttft_ms == null || record.duration_ms == null) return null;
      const decodeMs = record.duration_ms - record.ttft_ms;
      const decoded = record.output_tokens - 1;
      if (decodeMs <= 0 || decoded <= 0) return null;
      return decoded / (decodeMs / 1000);
    };
    const ttftLabel = intl.formatMessage({ id: 'gateway.audit.col.ttft' });
    const tpsLabel = intl.formatMessage({ id: 'gateway.audit.col.tps' });
    const ttftTip = intl.formatMessage(
      { id: 'gateway.audit.col.ttft.tip' },
      { ttft: ttftLabel }
    );

    return [
      {
        title: intl.formatMessage({ id: 'gateway.audit.col.request' }),
        dataIndex: 'request_id',
        key: 'request_id',
        // The row's identity: the one column the settings cannot hide, or
        // every column could be switched off and the table left empty.
        hideable: false,
        // The id is what gets quoted; the copy button copies the whole of
        // it and the tooltip shows it, so the column need not hold all of
        // its characters at once.
        minWidth: 320,
        maxWidth: 360,
        render: (_: unknown, record: UsageRequestItem) => (
          <Cell
            primary={
              record.request_id ? (
                <Flex align="center" gap={4}>
                  <Text value={record.request_id} maxWidth={310} />
                  <CopyButton
                    text={record.request_id}
                    type="link"
                    btnStyle={{ flexShrink: 0 }}
                  />
                </Flex>
              ) : (
                <span>-</span>
              )
            }
            // The time, then the outcome as a badge: how the request ended
            // without a column of its own.
            secondary={
              <Flex align="center" gap={8} style={{ minWidth: 0 }}>
                {/* Absent on a row recorded without a stamp: an unchecked
                    ``dayjs`` would render it as ``Invalid Date``. */}
                {record.time && (
                  <Text
                    value={dayjs(record.time).format('YYYY-MM-DD HH:mm:ss')}
                    maxWidth={180}
                    secondary
                  />
                )}
                <Tag
                  color={
                    record.status_code === USAGE_DETAILS_STATUS_OK
                      ? 'success'
                      : 'error'
                  }
                  style={TAG_STYLE}
                >
                  {record.status_code}
                </Tag>
              </Flex>
            }
          />
        )
      },
      {
        title: intl.formatMessage({ id: 'usage.requests.col.apiKey' }),
        dataIndex: 'api_key',
        key: 'api_key',
        minWidth: 140,
        render: (_: unknown, record: UsageRequestItem) =>
          // The key's own name, dimmed and marked once the key is gone. Not
          // the access key: it is a credential fragment.
          record.api_key ? (
            <EntityText entity={record.api_key} maxWidth={160} />
          ) : (
            <span>-</span>
          )
      },
      {
        title: intl.formatMessage({ id: 'usage.requests.col.model' }),
        dataIndex: 'model',
        key: 'model',
        minWidth: 140,
        render: (_: unknown, record: UsageRequestItem) => {
          // An MCP row names the tool function, with the server it belongs to
          // beneath — the model name alone would only say which server
          // answered. A row recorded before the tool name was captured has
          // no function to name: show the server once, not twice stacked.
          if (isMcpToolRow(record)) {
            const { server, tool } = splitMcpToolName(
              record.tool_name,
              record.model
            );
            if (!tool) {
              return <Text value={record.model} maxWidth={220} />;
            }
            return (
              <Cell
                primary={<Text value={tool} maxWidth={220} />}
                secondary={
                  server ? (
                    <Text value={server} maxWidth={220} secondary />
                  ) : undefined
                }
              />
            );
          }
          return <Text value={record.model} maxWidth={220} />;
        }
      },
      {
        title: intl.formatMessage({ id: 'gateway.audit.col.uri' }),
        dataIndex: 'request_path',
        key: 'request_path',
        minWidth: 250,
        maxWidth: 340,
        // The method sits beneath the path; absent on rows recorded before
        // it was captured.
        render: (_: unknown, record: UsageRequestItem) => (
          <Cell
            primary={<Text value={record.request_path} maxWidth={320} />}
            secondary={
              record.request_method ? (
                <Tag style={{ ...TAG_STYLE, alignSelf: 'flex-start' }}>
                  {record.request_method}
                </Tag>
              ) : undefined
            }
          />
        )
      },
      {
        title: (
          <InfoTitle
            label={intl.formatMessage({ id: 'gateway.audit.col.tokens' })}
            tip={intl.formatMessage({ id: 'gateway.audit.col.tokens.tip' })}
          />
        ),
        dataIndex: 'input_tokens',
        key: 'input_tokens',
        minWidth: 140,
        maxWidth: 240,
        align: 'center',
        render: (_: unknown, record: UsageRequestItem) => (
          <TokenCell record={record} />
        )
      },
      {
        title: (
          <InfoTitle
            label={intl.formatMessage({ id: 'gateway.audit.col.duration' })}
            tip={intl.formatMessage(
              { id: 'gateway.audit.col.duration.tip' },
              { ttft: ttftLabel, tps: tpsLabel }
            )}
          />
        ),
        dataIndex: 'duration_ms',
        key: 'duration_ms',
        minWidth: 130,
        maxWidth: 150,
        render: (_: unknown, record: UsageRequestItem) => {
          const tps = tokensPerSecond(record);
          return (
            <Cell
              primary={
                <Flex align="center" gap={4} style={{ minWidth: 0 }}>
                  <span>{formatMs(record.duration_ms)}</span>
                  {record.ttft_ms != null && (
                    <>
                      <span style={{ color: SECONDARY_COLOR }}>/</span>
                      <Tooltip
                        trigger={['hover', 'focus']}
                        title={ttftTip}
                        styles={{ root: { maxWidth: 'none' } }}
                      >
                        <span
                          tabIndex={0}
                          className="text-tertiary"
                          style={{
                            cursor: 'help',
                            textDecoration: 'underline dotted',
                            textUnderlineOffset: 3
                          }}
                        >
                          {formatMs(record.ttft_ms)}
                        </span>
                      </Tooltip>
                    </>
                  )}
                </Flex>
              }
              secondary={
                tps != null && (
                  <Text
                    value={`${tps.toFixed(1)} ${tpsLabel}`}
                    maxWidth={120}
                    secondary
                  />
                )
              }
            />
          );
        }
      },
      {
        title: intl.formatMessage({ id: 'gateway.audit.col.tags' }),
        dataIndex: 'tags',
        key: 'tags',
        minWidth: 260,
        render: (_: unknown, record: UsageRequestItem) => {
          const entries = Object.keys(record.tags || {}).sort();
          if (!entries.length) return <span>-</span>;
          // Plain ``key: value`` text; clicking one applies the tag filter.
          return (
            <Flex wrap gap={6} style={{ minWidth: 0 }}>
              {entries.map((key) => {
                const value = record.tags[key] ?? '';
                const text = `${key}: ${value}`;
                return (
                  <AutoTooltip
                    key={key}
                    maxWidth={240}
                    title={text}
                    className={Css.tagLabel}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleTagFilter(key, value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        handleTagFilter(key, value);
                      }
                    }}
                  >
                    {text}
                  </AutoTooltip>
                );
              })}
            </Flex>
          );
        }
      }
    ];
  }, [intl, handleTagFilter]);

  // Same predicate as the list, minus pagination: the server streams the
  // whole filtered set, after a pre-flight sizes it.
  // Guarded on both phases: the button shows a spinner for each, but state
  // lags a click, and a second pre-flight would open a second dialog.
  const handleExport = () => {
    if (estimating || exporting) return;
    exportWithPreflight(toFilters(paramsRef.current));
  };

  const handlePageChange = (page: number, pageSize: number) => {
    const resolvedSize = pageSize || DEFAULT_PER_PAGE;
    const resolvedPage = resolvedSize !== paramsRef.current.perPage ? 1 : page;
    if (resolvedSize !== paramsRef.current.perPage) {
      setPagination({ perPage: resolvedSize });
    }
    fetchRequests({ page: resolvedPage, perPage: resolvedSize });
  };

  const rows = useMemo(
    () => toRows(data?.items, params.page),
    [data?.items, params.page]
  );

  return (
    <div>
      <FilterBar
        dateRange={params.dateRange}
        status={params.status}
        apiKeyId={params.apiKeyId}
        model={params.model}
        requestMethod={params.requestMethod}
        requestPath={inputs.requestPath}
        tagKey={params.tagKey}
        tagValue={inputs.tagValue}
        requestId={inputs.requestId}
        apiKeyOptions={(meta?.api_keys ?? []).map((key) => ({
          value: key.id,
          label: key.name || `#${key.id}`,
          deleted: key.deleted
        }))}
        modelOptions={meta?.models ?? []}
        tagOptions={meta?.tags ?? []}
        tagsTruncated={!!meta?.tags_truncated}
        onChange={handleFilterChange}
        onRequestIdChange={(value) => {
          setInputs((prev) => ({ ...prev, requestId: value }));
          requestIdSearch(value);
        }}
        onRequestPathChange={(value) => {
          setInputs((prev) => ({ ...prev, requestPath: value }));
          requestPathSearch(value);
        }}
        onTagValueChange={(value) => {
          setInputs((prev) => ({ ...prev, tagValue: value }));
          tagValueSearch(value);
        }}
        onRefresh={() => {
          fetchRequests({});
          loadMeta(paramsRef.current.dateRange);
        }}
        onExport={handleExport}
        exporting={estimating || exporting}
      />
      {/* The gap the other Usage tabs leave between their filter bar and
          their content. */}
      <div style={{ marginTop: 24 }}>
        <SealTable
          tableName={PaginationKey.MyRequests}
          rowKey={ROW_KEY}
          columns={columns}
          dataSource={rows}
          loading={loading}
          scroll={{ x: true }}
          pagination={{
            size: 'middle',
            showSizeChanger: true,
            pageSize: params.perPage,
            current: params.page,
            total: data?.pagination?.total ?? 0,
            hideOnSinglePage: params.perPage === DEFAULT_PER_PAGE,
            onChange: handlePageChange
          }}
        />
      </div>
    </div>
  );
};

export default RequestsTab;
