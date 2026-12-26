import ToolbarConfigProvider from '@/components/toolbar-config-provider';
import { getDocumentationUrl } from '@/utils/documentation';
import {
  AutoTooltip,
  BaseSelect,
  CopyButton,
  NoResult
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Alert, Button, Empty, Flex, Form, Input, Typography } from 'antd';
import _ from 'lodash';
import { useEffect, useMemo, useRef, useState } from 'react';
import { isPDModel, RoleValueMap } from '../../config';
import { useDetail } from '../config/context';
import {
  formatTraceDate,
  formatTraceId,
  formatTraceTokens,
  traceDurationLabel,
  type TraceMessage
} from './presentation';
import RequestDurationCell from './request-duration-cell';
import RequestHttpStatus from './request-http-status';
import type {
  TraceFilters,
  TraceHttpStatusFilter,
  TraceRecord
} from './requests';
import TraceDetails from './trace-details';
import styles from './trace-filters.module.less';
import TraceTable from './trace-table';
import TraceTimeRangeControl from './trace-time-range';
import { defaultFilters, useTraceData } from './use-trace-data';

type FilterFields = Omit<TraceFilters, 'min_duration_ms'> & {
  min_duration_ms?: string;
};

const validDuration = (value?: string) =>
  !value ||
  (/^\d+$/.test(value) && Number(value) > 0 && Number(value) <= 2_147_483_647);

const httpStatusFilters: TraceHttpStatusFilter[] = [
  '2xx',
  '3xx',
  '4xx',
  '5xx',
  'disconnected'
];
const filterDebounceMs = 350;
const validIdentifier = (value?: string) =>
  !value || Array.from(value).length <= 255;

function normalizeFilters(values: FilterFields): TraceFilters | null {
  if (!validDuration(values.min_duration_ms) || !validIdentifier(values.q))
    return null;
  return {
    ...values,
    q: values.q || undefined,
    min_duration_ms: values.min_duration_ms
      ? Number(values.min_duration_ms)
      : undefined
  };
}

function sameFilters(a: TraceFilters, b: TraceFilters) {
  return (
    a.q === b.q &&
    a.instance_id === b.instance_id &&
    a.min_duration_ms === b.min_duration_ms &&
    a.http_status === b.http_status &&
    _.isEqual(a.range, b.range)
  );
}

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
  const [filtersForm] = Form.useForm<FilterFields>();
  const scopeKey = JSON.stringify([tenant, modelId]);
  const prevScopeKey = useRef(scopeKey);
  const [initialFilters, setInitialFilters] = useState<TraceFilters>(() =>
    initialQuery ? { ...defaultFilters, q: initialQuery } : defaultFilters
  );
  const activeFilters = useRef(initialFilters);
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
  const modelInstances = instances.data;
  const plainDeployment = model.data != null && !isPDModel(model.data);
  const instanceOptions = useMemo(
    () =>
      (modelInstances ?? [])
        .filter(({ role }) =>
          role == null ? plainDeployment : role === RoleValueMap.Router
        )
        .map(({ id, name }) => ({ value: id, label: name })),
    [modelInstances, plainDeployment]
  );
  const instanceNames = useMemo(
    () => new Map(modelInstances?.map(({ id, name }) => [id, name])),
    [modelInstances]
  );
  const instanceName = (id: number | null, recordedName?: string | null) =>
    (id == null ? undefined : instanceNames.get(id)) ||
    recordedName ||
    (id == null ? '—' : `#${id}`);
  const rows = trace.rows.data?.items ?? [];

  // The initial values may hold the query of a link, so a reset of the form
  // would bring it back.
  const clearFilters = () =>
    filtersForm.setFieldsValue({
      q: undefined,
      http_status: undefined,
      instance_id: undefined,
      min_duration_ms: undefined,
      range: defaultFilters.range
    });
  const closeDetails = () => {
    setSelected(null);
    trace.closeDetail();
  };
  const applyRef = useRef<(values: TraceFilters) => void>(() => {});
  const [debouncedApply] = useState(() =>
    _.debounce((values: TraceFilters) => {
      if (sameFilters(values, activeFilters.current)) return;
      applyRef.current(values);
    }, filterDebounceMs)
  );
  useEffect(() => {
    if (prevScopeKey.current !== scopeKey) {
      prevScopeKey.current = scopeKey;
      debouncedApply.cancel();
      setInitialFilters(defaultFilters);
      activeFilters.current = defaultFilters;
      setSelected(null);
      if (showListSurfaceRef.current) clearFilters();
    }
    return () => {
      debouncedApply.cancel();
    };
  }, [debouncedApply, filtersForm, scopeKey]);
  const apply = (values: TraceFilters) => {
    debouncedApply.cancel();
    activeFilters.current = values;
    closeDetails();
    void trace.loadRows(values);
  };
  applyRef.current = apply;
  const handleFiltersChange = (
    changed: Partial<FilterFields>,
    values: FilterFields
  ) => {
    debouncedApply.cancel();
    const next = normalizeFilters(values);
    if ('q' in changed || 'min_duration_ms' in changed) {
      if (next) debouncedApply(next);
      return;
    }
    // Preserve the draft and reveal the blocking field instead of dropping a filter.
    if (!next) return filtersForm.submit();
    apply(next);
  };
  const loadMore = () => {
    // An edit can still be waiting for the debounce when the user clicks.
    const next = normalizeFilters(filtersForm.getFieldsValue());
    if (!next) return filtersForm.submit();
    if (!sameFilters(next, activeFilters.current)) return apply(next);
    debouncedApply.cancel();
    void trace.loadRows(activeFilters.current, true);
  };
  const retry = () => {
    debouncedApply.cancel();
    if (trace.capabilities.error) void trace.refresh(activeFilters.current);
    else filtersForm.submit();
  };
  const openDetails = (row: TraceRecord) => {
    setSelected(row);
    void trace.loadDetail(row);
  };

  const rowsPending =
    listAvailable &&
    !trace.rows.data &&
    !trace.rows.error &&
    trace.capabilities.error == null;

  const columns = [
    {
      dataIndex: 'request_id',
      hideable: false,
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
      minWidth: 176,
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
  const idTooLong =
    rowsErrorResponse?.status === 400 &&
    rowsErrorResponse.data?.details?.code === 'trace_request_id_too_long';
  const appendFailed = trace.appendFailed && !trace.capabilities.error;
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
      {error != null && !appendFailed && (
        <Alert
          type="error"
          showIcon
          title={t('queryFailed')}
          description={idTooLong ? t('identifierTooLong') : undefined}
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
              initialValues={{ range: initialFilters.range, q: initialFilters.q }}
              layout="horizontal"
              className={styles.filterForm}
              onFinish={(values) => handleFiltersChange({}, values)}
              onValuesChange={handleFiltersChange}
              scrollToFirstError={{ focus: true }}
            >
              <Flex gap={8} align="start" wrap="wrap">
                <Form.Item
                  className={styles.identifier}
                  name="q"
                  rules={[
                    {
                      validator: (_, value) =>
                        validIdentifier(value)
                          ? Promise.resolve()
                          : Promise.reject(new Error(t('invalidIdentifier')))
                    }
                  ]}
                >
                  <Input
                    allowClear
                    aria-label={t('identifier')}
                    placeholder={t('identifierPlaceholder')}
                  />
                </Form.Item>
                <Form.Item className={styles.range} name="range">
                  <TraceTimeRangeControl />
                </Form.Item>
                <Form.Item className={styles.instance} name="instance_id">
                  <BaseSelect
                    allowClear
                    showSearch={{ optionFilterProp: 'label' }}
                    aria-label={t('instance')}
                    placeholder={t('allInstances')}
                    options={instanceOptions}
                  />
                </Form.Item>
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
                <Form.Item
                  className={styles.duration}
                  name="min_duration_ms"
                  rules={[
                    {
                      validator: (_, value) =>
                        validDuration(value)
                          ? Promise.resolve()
                          : Promise.reject(new Error(t('invalidDuration')))
                    }
                  ]}
                >
                  <Input
                    allowClear
                    aria-label={t('minDuration')}
                    placeholder={t('minDuration')}
                    inputMode="numeric"
                    suffix="ms"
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
          {(error == null || loading || rows.length > 0 || appendFailed) && (
            <TraceTable
              key={trace.searchVersion}
              columns={columns}
              loading={loading && !trace.appending}
              rows={rows}
              empty={
                error != null || loading ? (
                  <></>
                ) : (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={t(
                      trace.rows.data?.next_query ? 'emptyBatch' : 'noRecords'
                    )}
                  />
                )
              }
            />
          )}
          {trace.rows.data?.truncated && (
            <Typography.Text type="secondary">
              {t('partialResults')}
            </Typography.Text>
          )}
          {(rows.length > 0 || trace.rows.data?.next_query) && (
            <Flex justify="center" align="center" gap={12} wrap="wrap">
              {appendFailed ? (
                <Alert
                  type="error"
                  showIcon
                  title={t('appendFailed')}
                  action={
                    <Button size="small" onClick={loadMore}>
                      {t('retry')}
                    </Button>
                  }
                />
              ) : (
                trace.rows.data?.next_query && (
                  <Button
                    size="middle"
                    loading={loading && trace.appending}
                    disabled={loading}
                    onClick={loadMore}
                  >
                    {t('loadMore')}
                  </Button>
                )
              )}
              <Typography.Text type="secondary" className="tabular-nums">
                {t('loaded', { count: rows.length })}
              </Typography.Text>
            </Flex>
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
