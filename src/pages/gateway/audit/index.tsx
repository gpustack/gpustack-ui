/**
 * Gateway Audit page — one row per gateway request.
 *
 * The Usage page's Tokens tab shows ``model_usages``, the daily rollup; this
 * reads ``model_usage_details`` so a metered total can be opened up into the
 * calls behind it, a request can be found by the id the gateway echoed back,
 * and a quota / billing reconciliation has a per-request trail to check
 * against. That tab links here with its date range in the query string (and
 * an entity id for each dimension narrowed to one entry); the query string
 * is read once on mount to seed the filters and is not written back.
 *
 * Every filter change fetches at once and resets to page 1 (the same
 * behaviour as the Usage tabs); the text inputs are the ones that are
 * debounced, since they are matched exactly and a per-keystroke request
 * would only ever return nothing.
 */
import { PaginationKey } from '@/config/settings';
import { usePaginationStatus } from '@/hooks/use-pagination-status';
import {
  USAGE_DETAILS_EXPORT,
  USAGE_DETAILS_EXPORT_ESTIMATE
} from '@/pages/usage/apis/usage-details';
import type {
  UsageDetailsEntity,
  UsageDetailsFilters
} from '@/pages/usage/config/types';
import useExportUsage from '@/pages/usage/services/use-export-usage';
import { getMediaOperationLabel } from '@/pages/usage/utils/media-usage';
import { Table as SealTable, ThemeTag } from '@gpustack/core-ui';
import { useAccess, useIntl, useSearchParams } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Button, Flex } from 'antd';
import dayjs from 'dayjs';
import _ from 'lodash';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import PageBox from '../../_components/page-box';
import FilterBar, {
  DetailsSelectOption,
  FilterPatch
} from './components/filter-bar';
import {
  applyFilterPatch,
  type AuditQueryParams,
  patchTouchesTag
} from './config/audit-query';
import useColumns from './hooks/use-columns';
import useQuery from './services/use-query';
import useQueryMeta from './services/use-query-meta';

const REQUEST_ID_DEBOUNCE_MS = 400;
const DEFAULT_DATE_RANGE_DAYS = 29;
const DEFAULT_PER_PAGE = 20;

// The wire filters shared by the list and the export. ``scope`` is decided
// once from the caller's role and always sent, so the list and the export
// put the same meaning behind it: ``all`` is the current Org's rows, ``self``
// the caller's own.
const toFilters = (
  params: AuditQueryParams,
  scope: string
): UsageDetailsFilters => ({
  start_date: params.dateRange[0].format('YYYY-MM-DD'),
  end_date: params.dateRange[1].format('YYYY-MM-DD'),
  scope,
  route_id: params.routeId,
  model_name: params.modelName,
  provider_id: params.providerId,
  cluster_id: params.clusterId,
  api_key_id: params.apiKeyId,
  // One caller control: a key is picked or its user is, never both. A key
  // is the narrower of the two, so it wins.
  user_id: params.apiKeyId != null ? undefined : params.userId,
  status: params.status,
  status_code: params.statusCode,
  operation: params.operations?.length ? params.operations : undefined,
  // A glob (``*`` / ``?``) or an exact path; a cleared box is no filter.
  request_path: params.requestPath?.trim() || undefined,
  // One method, upper-case as the gateway stores it.
  request_method: params.requestMethod || undefined,
  // A key alone matches every row that carries it; the value input is a
  // glob, and an empty one is ``*``.
  tag_key: params.tagKey,
  tag_value: params.tagKey ? params.tagValue.trim() || '*' : undefined,
  request_id: params.requestId.trim() || undefined
});

const toSelectOptions = (
  entities: UsageDetailsEntity[] | undefined
): DetailsSelectOption[] =>
  (entities || []).map((entity) => ({
    value: entity.id,
    label: entity.name || `#${entity.id}`,
    // API keys carry their owner so two users' keys with the same name stay
    // apart in one flat list (the Tokens tab groups by user instead).
    description: entity.user_name || undefined,
    parentId: entity.user_id ?? null,
    parentLabel: entity.user_name ?? null,
    deleted: entity.deleted
  }));

const defaultDateRange = (): [dayjs.Dayjs, dayjs.Dayjs] => [
  dayjs().subtract(DEFAULT_DATE_RANGE_DAYS, 'day'),
  dayjs()
];

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// The query string the Tokens tab's link writes: a date range, and an entity
// id for each dimension it had narrowed to one entry. A value that is absent
// or malformed leaves that filter at its default rather than failing the
// page, and the date range is only taken when both ends are real dates in
// order. The user id is honoured for managers only — the backend refuses
// another user's id in self scope — and not alongside an API key id: the
// caller control shows one of the two, and a user id kept behind a key would
// be a filter the page displays no trace of (and, for a key that belongs to
// another user, a list that is empty with nothing to say why).
const fromQuery = (
  search: URLSearchParams,
  canManageUsers: boolean
): Pick<
  AuditQueryParams,
  'dateRange' | 'routeId' | 'apiKeyId' | 'userId' | 'operations'
> => {
  const queryDate = (key: string): dayjs.Dayjs | null => {
    const value = search.get(key);
    if (!value || !DATE_PATTERN.test(value)) return null;
    const parsed = dayjs(value);
    return parsed.isValid() && parsed.format('YYYY-MM-DD') === value
      ? parsed
      : null;
  };
  const queryId = (key: string): number | undefined => {
    const value = Number(search.get(key) ?? NaN);
    return Number.isInteger(value) && value > 0 ? value : undefined;
  };
  const start = queryDate('start_date');
  const end = queryDate('end_date');
  const apiKeyId = queryId('api_key_id');
  const operations = search
    .getAll('operation')
    .map((op) => op.trim())
    .filter(Boolean);
  return {
    dateRange:
      start && end && !start.isAfter(end) ? [start, end] : defaultDateRange(),
    routeId: queryId('route_id'),
    apiKeyId,
    userId: canManageUsers && apiKeyId == null ? queryId('user_id') : undefined,
    operations: operations.length > 0 ? operations : undefined
  };
};

const Audit: React.FC = () => {
  const access = useAccess();
  const intl = useIntl();
  const [search] = useSearchParams();
  // Encodes "platform admin OR owner of the selected non-Personal Org" via
  // the access seam, mirroring the backend's ``_can_use_all_scope``.
  const canManageUsers = !!access.canSeeOrgAdmin;
  const scope = canManageUsers ? 'all' : 'self';

  const { pagination, setPagination } = usePaginationStatus(
    PaginationKey.UsageDetails
  );
  const [queryParams, setQueryParams] = useState<AuditQueryParams>({
    ...fromQuery(search, canManageUsers),
    requestId: '',
    tagValue: '',
    page: 1,
    perPage: pagination.perPage || DEFAULT_PER_PAGE
  });
  // Latest params, so the stable debounced handler reads current values.
  const queryRef = useRef(queryParams);
  queryRef.current = queryParams;
  // What the request-id input shows. It leads ``queryParams.requestId``,
  // which only takes the debounced value — otherwise typing would outpace
  // the state the input is bound to and drop characters.
  const [requestIdInput, setRequestIdInput] = useState('');
  const [requestPathInput, setRequestPathInput] = useState('');
  // What the tag value input shows; the applied value lags by the debounce.
  const [tagValueInput, setTagValueInput] = useState('');

  const { detailData: data, loading, fetchData } = useQuery();
  const { detailData: meta, fetchData: fetchMeta } = useQueryMeta();
  const { exporting, estimating, exportWithPreflight } = useExportUsage({
    exportUrl: USAGE_DETAILS_EXPORT,
    estimateUrl: USAGE_DETAILS_EXPORT_ESTIMATE
  });

  // Single fetch entry point: merge the patch into the current params,
  // persist them, then request — triggered from each handler rather than
  // from effect dependencies, so there's exactly one request per user action.
  const fetchDetails = useMemoizedFn((patch: Partial<AuditQueryParams>) => {
    const params = { ...queryRef.current, ...patch };
    // Synced here as well as in the render: a second update in the same
    // tick would otherwise merge into the previous params.
    queryRef.current = params;
    setQueryParams(params);
    return fetchData({
      ...toFilters(params, scope),
      page: params.page,
      perPage: params.perPage
    });
  });

  // The options are derived from the rows visible in the date range, so they
  // follow the range — and nothing else: the entity filters must not narrow
  // their own option lists down to the selected entry.
  const loadMeta = useMemoizedFn((dateRange: [dayjs.Dayjs, dayjs.Dayjs]) =>
    fetchMeta({
      start_date: dateRange[0].format('YYYY-MM-DD'),
      end_date: dateRange[1].format('YYYY-MM-DD'),
      scope
    })
  );

  // First load only — subsequent fetches are driven by the handlers below.
  useEffect(() => {
    fetchDetails({});
    loadMeta(queryRef.current.dateRange);
  }, []);

  const handleFilterChange = (patch: FilterPatch) => {
    if (patch.dateRange) {
      loadMeta(patch.dateRange);
    }
    // The status and the tag filter arrive packed; ``applyFilterPatch`` is
    // what keeps a change to one filter from dropping another.
    const next = applyFilterPatch(queryRef.current, patch);
    if (patchTouchesTag(patch)) {
      // A value typed for the old key may still be inside the debounce
      // window: left pending, it would fire after this and be matched
      // against the new key (or none) while the box shows nothing.
      tagValueSearch.cancel();
      setTagValueInput('');
    }
    fetchDetails({ ...next, page: 1 });
  };

  const requestIdSearch = useMemo(
    () =>
      _.debounce(
        (value: string) => fetchDetails({ requestId: value.trim(), page: 1 }),
        REQUEST_ID_DEBOUNCE_MS
      ),
    [fetchDetails]
  );

  const handleRequestIdChange = (value: string) => {
    setRequestIdInput(value);
    requestIdSearch(value);
  };

  const requestPathSearch = useMemo(
    () =>
      _.debounce(
        (value: string) => fetchDetails({ requestPath: value.trim(), page: 1 }),
        REQUEST_ID_DEBOUNCE_MS
      ),
    [fetchDetails]
  );

  const handleRequestPathChange = (value: string) => {
    setRequestPathInput(value);
    requestPathSearch(value);
  };

  const tagValueSearch = useMemo(
    () =>
      _.debounce(
        (value: string) => fetchDetails({ tagValue: value, page: 1 }),
        REQUEST_ID_DEBOUNCE_MS
      ),
    [fetchDetails]
  );

  const handleTagValueChange = (value: string) => {
    setTagValueInput(value);
    tagValueSearch(value);
  };

  // A keystroke still inside the debounce window must not fire a request
  // for a page that has been left.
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
    setTagValueInput(value);
    fetchDetails({ tagKey: key, tagValue: value, page: 1 });
  });
  const columns = useColumns(handleTagFilter);

  // Same predicate as the list, minus pagination: the server streams the
  // whole filtered set. The pre-flight sizes it first and offers the split
  // remedy when it is over the limit.
  // Guarded on both phases: the button shows a spinner for each, but state
  // lags a click, and a second pre-flight would open a second dialog.
  const handleExport = () => {
    if (estimating || exporting) return;
    exportWithPreflight(toFilters(queryRef.current, scope));
  };

  const handlePageChange = (page: number, pageSize: number) => {
    const resolvedSize = pageSize || DEFAULT_PER_PAGE;
    const resolvedPage = resolvedSize !== queryRef.current.perPage ? 1 : page;
    if (resolvedSize !== queryRef.current.perPage) {
      setPagination({ perPage: resolvedSize });
    }
    fetchDetails({ page: resolvedPage, perPage: resolvedSize });
  };

  return (
    <PageBox>
      <div>
        <FilterBar
          dateRange={queryParams.dateRange}
          routeId={queryParams.routeId}
          modelName={queryParams.modelName}
          providerId={queryParams.providerId}
          clusterId={queryParams.clusterId}
          apiKeyId={queryParams.apiKeyId}
          userId={queryParams.userId}
          status={queryParams.status}
          statusCode={queryParams.statusCode}
          statusCodes={meta?.status_codes ?? []}
          requestPath={requestPathInput}
          requestMethod={queryParams.requestMethod}
          tagKey={queryParams.tagKey}
          tagValue={tagValueInput}
          tagOptions={meta?.tags ?? []}
          tagsTruncated={!!meta?.tags_truncated}
          onTagKeyChange={(key) => handleFilterChange({ tagKey: key ?? null })}
          onTagValueChange={handleTagValueChange}
          requestId={requestIdInput}
          routeOptions={toSelectOptions(meta?.routes)}
          modelOptions={meta?.models ?? []}
          providerOptions={toSelectOptions(meta?.providers)}
          clusterOptions={toSelectOptions(meta?.clusters)}
          apiKeyOptions={toSelectOptions(meta?.api_keys)}
          userOptions={toSelectOptions(meta?.users)}
          canManageUsers={canManageUsers}
          onChange={handleFilterChange}
          onRequestIdChange={handleRequestIdChange}
          onRequestPathChange={handleRequestPathChange}
          onRefresh={() => {
            fetchDetails({});
            loadMeta(queryRef.current.dateRange);
          }}
          onExport={handleExport}
          exporting={estimating || exporting}
        />
        {/* Surface seeded operation filters (e.g. deep-linked from Usage > Media
          View audit) as removable chips so no filter is ever applied invisibly. */}
        {queryParams.operations && queryParams.operations.length > 0 && (
          <Flex
            align="center"
            wrap
            gap={8}
            className="m-t-12"
            aria-label={intl.formatMessage({ id: 'usage.media.col.type' })}
          >
            <span className="text-secondary" style={{ fontSize: 13 }}>
              {intl.formatMessage({ id: 'usage.media.col.type' })}:
            </span>
            {queryParams.operations.map((op) => (
              <ThemeTag
                key={op}
                variant="outlined"
                opacity={1}
                closable
                style={{ margin: 0 }}
                onClose={(e) => {
                  e.preventDefault();
                  const remaining = (queryRef.current.operations || []).filter(
                    (item) => item !== op
                  );
                  fetchDetails({
                    operations: remaining.length > 0 ? remaining : undefined,
                    page: 1
                  });
                }}
              >
                {getMediaOperationLabel(op)}
              </ThemeTag>
            ))}
            {queryParams.operations.length > 1 && (
              <Button
                type="link"
                size="small"
                style={{ paddingInline: 4 }}
                onClick={() => fetchDetails({ operations: undefined, page: 1 })}
              >
                {intl.formatMessage({ id: 'common.button.clear' })}
              </Button>
            )}
          </Flex>
        )}
        {/* Align with the standard 16px FilterBar-to-table gap used across
          other list pages (e.g. Routes and Providers). */}
        <div style={{ marginTop: 16 }}>
          <SealTable
            // Names the table so its column preferences (which columns, how
            // wide) persist like every other list's, and turns on the column
            // settings popover, drag-to-resize and the row-number column
            // that come with a named table.
            tableName={PaginationKey.UsageDetails}
            rowKey="id"
            columns={columns}
            dataSource={data?.items ?? []}
            loading={loading}
            // `true` widens the row to the columns' own floors and scrolls past
            // that.
            scroll={{ x: true }}
            pagination={{
              size: 'middle',
              showSizeChanger: true,
              pageSize: queryParams.perPage,
              current: queryParams.page,
              total: data?.pagination?.total ?? 0,
              hideOnSinglePage: queryParams.perPage === DEFAULT_PER_PAGE,
              onChange: handlePageChange
            }}
          />
        </div>
      </div>
    </PageBox>
  );
};

export default Audit;
