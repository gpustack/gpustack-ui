import ToolbarConfigProvider from '@/components/toolbar-config-provider';
import { getDocumentationUrl } from '@/utils/documentation';
import {
  AutoTooltip,
  BaseSelect,
  CopyButton,
  NoResult,
  Table as SealTable
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Alert, Button, Empty, Flex, Form, Input, Typography } from 'antd';
import _ from 'lodash';
import { useEffect, useRef, useState } from 'react';
import { isPDModel, RoleValueMap } from '../../config';
import { isGPUDeploymentRole } from '../../utils/pd-role-backends';
import { useDetail } from '../config/context';
import {
  formatTraceDate,
  formatTraceId,
  formatTraceTokens,
  traceDurationLabel,
  traceRecordKey,
  type TraceMessage
} from './presentation';
import RequestDurationCell from './request-duration-cell';
import RequestHttpStatus from './request-http-status';
import {
  tracePageSize,
  tracePageSizeOptions,
  type TraceFilters,
  type TraceHttpStatusFilter,
  type TraceRecord,
  type TraceScope
} from './requests';
import TraceDetails from './trace-details';
import styles from './trace-filters.module.less';
import TraceTimeRangeControl from './trace-time-range';
import { defaultFilters, useTraceData } from './use-trace-data';

const scopes: { value: TraceScope; label: string }[] = [
  { value: 'platform', label: 'platformScope' },
  { value: 'router', label: 'routerScope' },
  { value: 'engine', label: 'engineScope' }
];
const httpStatusFilters: TraceHttpStatusFilter[] = [
  '2xx',
  '3xx',
  '4xx',
  '5xx',
  'disconnected'
];
const identifierDebounceMs = 350;

export default function RequestTracesTab({
  modelId,
  tenant,
  initialQuery
}: {
  modelId: number;
  tenant: string;
  /** The request or trace to look for first. */
  initialQuery?: string;
}) {
  const intl = useIntl();
  const { model, instances } = useDetail();
  const t: TraceMessage = (key, values) =>
    intl.formatMessage({ id: `requestTracing.${key}` }, values);
  const [filtersForm] = Form.useForm<TraceFilters>();
  const scope = Form.useWatch('scope', filtersForm) ?? defaultFilters.scope;
  const scopeKey = JSON.stringify([tenant, modelId]);
  const prevScopeKey = useRef(scopeKey);
  const [initialFilters] = useState<TraceFilters>(() =>
    initialQuery ? { ...defaultFilters, q: initialQuery } : defaultFilters
  );
  const activeFilters = useRef(initialFilters);
  const pageCursors = useRef<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(tracePageSize);
  const pageSizeRef = useRef(tracePageSize);
  const [selected, setSelected] = useState<TraceRecord | null>(null);
  const trace = useTraceData(modelId, tenant, initialFilters);
  const capabilities = trace.capabilities.data;
  const tracingEnabled = !!capabilities?.tracing_enabled;
  const listAvailable =
    tracingEnabled && !!capabilities?.trace_query_configured;
  const capabilitiesPending = !capabilities && !trace.capabilities.error;
  const showListSurface = listAvailable || capabilitiesPending;
  const showListSurfaceRef = useRef(showListSurface);
  showListSurfaceRef.current = showListSurface;
  const modelInstances = instances.data ?? [];
  const plainDeployment = model.data != null && !isPDModel(model.data);
  const instancesForScope = (scope: TraceScope) =>
    modelInstances.filter(({ role }) => {
      if (role == null) return plainDeployment && scope !== 'router';
      if (scope === 'engine') return isGPUDeploymentRole(role);
      return role === RoleValueMap.Router;
    });
  const instanceOptions = instancesForScope(scope).map((instance) => ({
    label: instance.name,
    value: instance.id
  }));
  const instanceName = (id: number | null, recordedName?: string | null) =>
    modelInstances.find((instance) => instance.id === id)?.name ||
    recordedName ||
    (id == null ? '—' : `#${id}`);
  const rows = trace.rows.data?.items ?? [];
  const nextCursor = trace.rows.data?.next_cursor;

  // The initial values may hold the query of a link, so a reset of the form
  // would bring it back.
  const clearFilters = () =>
    filtersForm.setFieldsValue({
      q: undefined,
      http_status: undefined,
      instance_id: undefined,
      ...defaultFilters
    });
  const closeDetails = () => {
    setSelected(null);
    trace.closeDetail();
  };
  const applyRef = useRef<(values: TraceFilters) => void>(() => {});
  const [debouncedIdentifierApply] = useState(() =>
    _.debounce((values: TraceFilters) => {
      if ((values.q || undefined) === activeFilters.current.q) return;
      applyRef.current(values);
    }, identifierDebounceMs)
  );
  useEffect(() => {
    if (prevScopeKey.current !== scopeKey) {
      prevScopeKey.current = scopeKey;
      debouncedIdentifierApply.cancel();
      activeFilters.current = defaultFilters;
      pageCursors.current = [];
      pageSizeRef.current = tracePageSize;
      setPage(1);
      setPageSize(tracePageSize);
      setSelected(null);
      if (showListSurfaceRef.current) clearFilters();
    }
    return () => {
      debouncedIdentifierApply.cancel();
    };
  }, [debouncedIdentifierApply, filtersForm, scopeKey]);
  const apply = (values: TraceFilters) => {
    debouncedIdentifierApply.cancel();
    const next = { ...values, q: values.q || undefined };
    if (next.scope === 'engine' && next.http_status !== undefined) {
      filtersForm.setFieldValue('http_status', undefined);
      next.http_status = undefined;
    }
    if (
      next.instance_id != null &&
      !instancesForScope(next.scope).some(({ id }) => id === next.instance_id)
    ) {
      filtersForm.setFieldValue('instance_id', undefined);
      next.instance_id = undefined;
    }
    activeFilters.current = next;
    pageCursors.current = [];
    setPage(1);
    closeDetails();
    void trace.loadRows(activeFilters.current, pageSizeRef.current);
  };
  applyRef.current = apply;
  const handleFiltersChange = (
    changed: Partial<TraceFilters>,
    values: TraceFilters
  ) => {
    if ('q' in changed && Object.keys(changed).length === 1) {
      debouncedIdentifierApply(values);
      return;
    }
    apply(values);
  };
  const refresh = () => {
    debouncedIdentifierApply.cancel();
    closeDetails();
    pageCursors.current = [];
    setPage(1);
    void trace.refresh(activeFilters.current, pageSizeRef.current);
  };
  const retry = () => {
    if (trace.capabilities.error) refresh();
    else
      void trace.loadRows(
        activeFilters.current,
        pageSizeRef.current,
        pageCursors.current[page - 1]
      );
  };
  const changePage = (nextPage: number, nextPageSize?: number) => {
    if (trace.rows.loading) return;
    const resolvedPageSize = nextPageSize ?? pageSizeRef.current;
    if (resolvedPageSize !== pageSizeRef.current) {
      pageSizeRef.current = resolvedPageSize;
      setPageSize(resolvedPageSize);
      apply({ ...defaultFilters, ...filtersForm.getFieldsValue() });
      return;
    }
    if (nextPage === page) return;
    const cursor =
      nextPage === page + 1 ? nextCursor : pageCursors.current[nextPage - 1];
    if (!cursor) return;
    if (trace.rows.data) pageCursors.current[page - 1] = trace.rows.data.cursor;
    pageCursors.current[nextPage - 1] = cursor;
    closeDetails();
    setPage(nextPage);
    void trace.loadRows(activeFilters.current, pageSizeRef.current, cursor);
  };
  const openDetails = (row: TraceRecord) => {
    setSelected(row);
    void trace.loadDetail(row, activeFilters.current.scope);
  };

  const rowsPending =
    listAvailable &&
    !trace.rows.data &&
    !trace.rows.error &&
    trace.capabilities.error == null;

  const columns = [
    {
      dataIndex: 'request_id',
      title: t('request'),
      minWidth: 342,
      maxWidth: 420,
      render: (_: unknown, row: TraceRecord) => {
        const identifier = row.request_id || formatTraceId(row.trace_id);
        const instance = instanceName(row.instance_id, row.instance_name);
        return (
          <Flex vertical gap={2} style={{ minWidth: 0 }}>
            <Flex align="center" gap={4}>
              <Button
                type="link"
                size="small"
                onClick={() => openDetails(row)}
                style={{ paddingInline: 0, minWidth: 0 }}
              >
                <AutoTooltip ghost>{identifier}</AutoTooltip>
              </Button>
              <CopyButton
                text={identifier}
                type="link"
                btnStyle={{ flexShrink: 0 }}
              />
            </Flex>
            {instance && instance !== '—' && (
              <AutoTooltip
                ghost
                style={{ color: 'var(--ant-color-text-description)' }}
              >
                {t('instanceName', { name: instance })}
              </AutoTooltip>
            )}
          </Flex>
        );
      }
    },
    {
      dataIndex: 'path',
      title: t('endpoint'),
      minWidth: 204,
      span: 1.2,
      render: (_: unknown, row: TraceRecord) => (
        <AutoTooltip ghost>{row.path ?? '—'}</AutoTooltip>
      )
    },
    {
      dataIndex: 'status_code',
      title: t('httpStatus'),
      minWidth: 132,
      span: 0.8,
      render: (_: unknown, row: TraceRecord) => (
        <RequestHttpStatus observation={row} t={t} />
      )
    },
    {
      dataIndex: 'duration_ms',
      title: t('elapsed'),
      minWidth: 174,
      render: (_: unknown, row: TraceRecord) => (
        <RequestDurationCell
          label={traceDurationLabel(row, t)}
          durationMs={row.duration_ms}
          firstResponseMs={row.request_metrics?.ttft_ms}
          t={t}
        />
      )
    },
    {
      dataIndex: 'tokens',
      title: t('tokens'),
      minWidth: 113,
      maxWidth: 166,
      render: (_: unknown, row: TraceRecord) =>
        formatTraceTokens(row.request_metrics)
    },
    {
      dataIndex: 'started_at_ms',
      title: t('startedAt'),
      minWidth: 166,
      maxWidth: 184,
      render: (_: unknown, row: TraceRecord) => (
        <AutoTooltip ghost>{formatTraceDate(row.started_at_ms)}</AutoTooltip>
      )
    }
  ];

  const error = trace.capabilities.error ?? trace.rows.error;
  const rowsErrorResponse = (
    trace.rows.error as {
      response?: { status?: number; data?: { details?: { code?: string } } };
    } | null
  )?.response;
  const searchLimitReached =
    rowsErrorResponse?.status === 503 &&
    rowsErrorResponse.data?.details?.code === 'trace_search_limit';
  const loading =
    capabilitiesPending ||
    trace.capabilities.loading ||
    trace.rows.loading ||
    rowsPending;
  const documentationLink = (
    <Button
      type="link"
      href={getDocumentationUrl(
        'user-guide/observability/#inference-logs-and-traces',
        intl.locale
      )}
      target="_blank"
      rel="noopener noreferrer"
    >
      {t('configuration')}
    </Button>
  );
  return (
    <Flex vertical gap={16}>
      {error != null && (
        <Alert
          type="error"
          showIcon
          title={t('queryFailed')}
          description={searchLimitReached ? t('narrowSearch') : undefined}
          action={
            <Button size="small" onClick={retry}>
              {t('retry')}
            </Button>
          }
        />
      )}
      {capabilities && !tracingEnabled && (
        <NoResult
          minHeight="calc(100vh - 300px)"
          loadend
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          title={t('tracingDisabled')}
          subTitle={
            <>
              {t('tracingDisabledDetail')}
              <br />
              {documentationLink}
            </>
          }
        />
      )}
      {tracingEnabled && !listAvailable && (
        <Alert
          showIcon
          type="warning"
          title={t('traceQueryMissing')}
          action={documentationLink}
        />
      )}

      {showListSurface && (
        <>
          <ToolbarConfigProvider>
            <Form
              form={filtersForm}
              initialValues={initialFilters}
              layout="horizontal"
              className={styles.filterForm}
              onFinish={apply}
              onValuesChange={handleFiltersChange}
            >
              <Flex gap={8} align="start" wrap="wrap">
                <Form.Item className={styles.scope} name="scope">
                  <BaseSelect
                    aria-label={t('scope')}
                    options={scopes.map(({ value, label }) => ({
                      value,
                      label: t(label)
                    }))}
                  />
                </Form.Item>
                <Form.Item className={styles.identifier} name="q">
                  <Input
                    allowClear
                    aria-label={t('identifier')}
                    placeholder={t('identifierPlaceholder')}
                  />
                </Form.Item>
                <Form.Item className={styles.range} name="range">
                  <TraceTimeRangeControl />
                </Form.Item>
                {scope !== 'engine' && (
                  <Form.Item className={styles.httpStatus} name="http_status">
                    <BaseSelect
                      allowClear
                      aria-label={t('httpStatus')}
                      placeholder={t('allHttpStatuses')}
                      options={httpStatusFilters.map((value) => ({
                        value,
                        label: value === 'disconnected' ? t(value) : value
                      }))}
                    />
                  </Form.Item>
                )}
                <Form.Item className={styles.instance} name="instance_id">
                  <BaseSelect
                    allowClear
                    aria-label={t('instance')}
                    placeholder={t('allInstances')}
                    options={instanceOptions}
                  />
                </Form.Item>
                <Flex gap={8} align="center">
                  <Button type="primary" htmlType="submit">
                    {t('search')}
                  </Button>
                  <Button
                    type="default"
                    onClick={() => {
                      clearFilters();
                      apply(defaultFilters);
                    }}
                  >
                    {t('reset')}
                  </Button>
                </Flex>
              </Flex>
            </Form>
          </ToolbarConfigProvider>
          <Typography.Text strong>{t('recentRecords')}</Typography.Text>
          {(error == null ||
            loading ||
            rows.length > 0 ||
            page > 1 ||
            nextCursor) && (
            <SealTable
              rowKey="key"
              columns={columns}
              loading={loading}
              dataSource={rows.map((row) => ({
                ...row,
                key: traceRecordKey(row)
              }))}
              emptyMinHeight="max(240px, calc(100vh - 520px))"
              empty={
                error != null || loading ? (
                  <></>
                ) : (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={t(nextCursor ? 'emptyPage' : 'noRecords')}
                  />
                )
              }
              pagination={{
                size: 'middle',
                current: page,
                pageSize,
                pageSizeOptions: tracePageSizeOptions,
                // The next cursor makes one additional page reachable.
                total: page * pageSize + (nextCursor ? 1 : 0),
                disabled: loading,
                showLessItems: true,
                showSizeChanger: true,
                hideOnSinglePage: pageSize === tracePageSize,
                onChange: changePage
              }}
              scroll={{ x: true }}
            />
          )}
          <TraceDetails
            row={selected}
            state={trace.detail}
            instanceName={instanceName}
            t={t}
            onClose={closeDetails}
            onRetry={() => {
              if (selected) openDetails(selected);
            }}
          />
        </>
      )}
    </Flex>
  );
}
