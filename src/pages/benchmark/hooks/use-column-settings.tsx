import { tableSorter } from '@/config/settings';
import {
  AutoTooltip,
  ColumnSettings,
  InfoColumn,
  StatusDot
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { ConfigProvider, Typography } from 'antd';
import { createStyles } from 'antd-style';
import dayjs from 'dayjs';
import _, { round } from 'lodash';
import React from 'react';
import BenchmarkStateTag from '../components/benchmark-state-tag';
import {
  LoadTypeValueMap,
  TargetModeValueMap,
  loadTypeOptions,
  targetModeOptions
} from '../config';
import { BenchmarkListItem as ListItem } from '../config/types';
import { getPrimaryResultRate } from '../utils/primary-result';
import { getValidityWarningPresentation } from '../utils/validity-warning';

const useStyles = createStyles(({ css }) => ({
  columnSettingsPopover: css`
    .ant-checkbox-group {
      width: 100%;

      > div {
        width: 100%;
      }
    }
  `
}));

// sort by this order
const allFields = [
  'cluster_id',
  'model_name',
  'target_mode',
  'load_type',
  'profile',
  'dataset_name',
  'gpu_summary',
  'cache_service',
  'state',
  'recommended_rate',
  'validity',
  'request_rate',
  'request_latency_mean',
  'tokens_per_second_mean',
  // Each latency metric keeps its mean and its tails adjacent, so a reader
  // scanning the row reads one metric's distribution before moving to the next.
  'time_to_first_token_mean',
  'time_to_first_token_p95',
  'time_to_first_token_p99',
  'inter_token_latency_mean',
  'inter_token_latency_p95',
  'inter_token_latency_p99',
  'itl_per_chunk_mean',
  'itl_per_chunk_p95',
  'itl_per_chunk_p99',
  'requests_per_second_mean',
  'input_tokens_per_second_mean',
  'output_tokens_per_second_mean',
  'request_total',
  'request_successful',
  'request_errored',
  'request_incomplete',
  'request_concurrency_mean',
  'request_concurrency_max',
  'created_at'
];

const fieldSortPos: Record<string, number> = Object.fromEntries(
  allFields.map((field, index) => [field, index + 1])
);

const defaultColumns: string[] = [
  'model_name',
  'profile',
  'load_type',
  'gpu_summary',
  'state',
  'tokens_per_second_mean',
  'time_to_first_token_mean',
  'inter_token_latency_mean',
  'recommended_rate',
  'validity'
];
const fixedColumns: string[] = [];

const useColumnSettings = (options: {
  contentHeight: number;
  profileOptions: Global.BaseOption<string>[];
  clusterList: Global.BaseOption<number>[];
}) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const { contentHeight, clusterList, profileOptions } = options;

  const [selectedColumns, setSelectedColumns] =
    React.useState<string[]>(defaultColumns);

  const renderTitle = (
    title: React.ReactNode,
    options?: { subTitle?: React.ReactNode }
  ): React.ReactNode => {
    return (
      <span style={{ lineHeight: 1.2 }}>
        <AutoTooltip
          ghost
          minWidth={20}
          title={`${title} ${options?.subTitle || ''}`}
        >
          {title}
        </AutoTooltip>
        {options?.subTitle && (
          <span className="sub-title" style={{ fontWeight: 400 }}>
            <AutoTooltip
              ghost
              minWidth={20}
              title={`${title} ${options?.subTitle || ''}`}
            >
              {options.subTitle}
            </AutoTooltip>
          </span>
        )}
      </span>
    );
  };

  const fieldList = [
    {
      label: 'benchmark.detail.throughput.inputToken',
      key: 'input_tokens_per_second_mean',
      locale: true,
      render: (val: any) => round(val, 2)
    },
    {
      label: 'benchmark.detail.throughput.outputToken',
      key: 'output_tokens_per_second_mean',
      locale: true,
      render: (val: any) => round(val, 2)
    }
  ];

  // One latency reading in ms. The percentile belongs in the MAIN title, not
  // the subtitle: the column-settings panel hides `.sub-title`, so a metric's
  // mean and its two tails would all read as the bare metric name there.
  // A null/0 renders as "-" — for these metrics 0 ms is not a measurement.
  const msLatencyColumn = (
    title: string,
    dataIndex: string,
    subTitle = '(ms)'
  ) => ({
    title: renderTitle(title, { subTitle }),
    sorter: tableSorter(1),
    dataIndex,
    path: dataIndex,
    unit: 'ms',
    render: (value: number) => (
      <AutoTooltip ghost minWidth={20}>
        {round(value, 2) || '-'}
      </AutoTooltip>
    )
  });

  const avgSubTitle = `${intl.formatMessage({ id: 'benchmark.table.avg' })} (ms)`;

  // The four groups below are the panel's layout, not the table's: the panel
  // lays its checkboxes out two per row, so a metric and its two tails in one
  // list would straddle rows and leave every later item off-grid. Splitting the
  // means from the tails makes each row a pair — and each tail row one metric's
  // P95 next to its P99. The table's own column order stays metric-major, via
  // `allFields`.
  const latencyColumns = [
    {
      title: renderTitle(
        `${intl.formatMessage({ id: 'benchmark.detail.summary.latency' })}`,
        {
          subTitle: `${intl.formatMessage({ id: 'benchmark.table.avg' })} (s)`
        }
      ),
      dataIndex: 'request_latency_mean',
      path: 'request_latency_mean',
      unit: 'ms',
      sorter: tableSorter(1),
      render: (value: number) => (
        <AutoTooltip ghost minWidth={20}>
          {round(value, 2)}
        </AutoTooltip>
      )
    },
    msLatencyColumn('TTFT', 'time_to_first_token_mean', avgSubTitle),
    // TPOT reads `inter_token_latency_mean`, which is guidellm's name for the
    // decode-only per-token time that the rest of the field calls TPOT. Its
    // `time_per_output_token_*` pair starts the clock at request_start and so
    // includes TTFT — a different metric, and not one any column here shows.
    msLatencyColumn('TPOT', 'inter_token_latency_mean', avgSubTitle),
    // Measured ITL: the gaps BETWEEN consecutive streamed outputs, one sample
    // per gap pooled across requests. A different metric from TPOT, not a
    // second opinion on it — TPOT averages a request's gaps, so a single decode
    // stall is divided away there and only shows up here.
    msLatencyColumn('ITL', 'itl_per_chunk_mean', avgSubTitle)
  ];

  const tailLatencyColumns = [
    msLatencyColumn('TTFT P95', 'time_to_first_token_p95'),
    msLatencyColumn('TTFT P99', 'time_to_first_token_p99'),
    msLatencyColumn('TPOT P95', 'inter_token_latency_p95'),
    msLatencyColumn('TPOT P99', 'inter_token_latency_p99'),
    msLatencyColumn('ITL P95', 'itl_per_chunk_p95'),
    msLatencyColumn('ITL P99', 'itl_per_chunk_p99')
  ];

  const throughputColumns = [
    {
      title: 'RPS',
      dataIndex: 'requests_per_second_mean',
      sorter: tableSorter(1),
      render: (text: string) => (
        <AutoTooltip ghost minWidth={20}>
          {_.round(text, 2) || '-'}
        </AutoTooltip>
      )
    },
    {
      // Total token throughput. Abbreviated to "TPS" (tokens/s) to match the
      // sibling acronym columns (TTFT / TPOT / ITL / RPS) and fit the header.
      title: renderTitle('TPS', {
        subTitle: '(Tokens/s)'
      }),
      dataIndex: 'tokens_per_second_mean',
      path: 'tokens_per_second_mean',
      unit: 'Tokens/s',
      sorter: tableSorter(1),
      render: (text: number, record: any) => (
        <AutoTooltip
          ghost
          minWidth={20}
          maxWidth={'max-content'}
          showTitle={text > 0}
          title={<InfoColumn fieldList={fieldList} data={record}></InfoColumn>}
        >
          {_.round(text, 2) || '-'}
        </AutoTooltip>
      )
    },
    {
      // Input token throughput, abbreviated to "In TPS" to match TPS / RPS.
      title: renderTitle('In TPS', {
        subTitle: '(Tokens/s)'
      }),
      dataIndex: 'input_tokens_per_second_mean',
      path: 'input_tokens_per_second_mean',
      unit: 'Tokens/s',
      render: (value: number) => (
        <AutoTooltip ghost minWidth={20}>
          {round(value, 2) || 0}
        </AutoTooltip>
      )
    },
    {
      // Output token throughput, abbreviated to "Out TPS" to match TPS / RPS.
      title: renderTitle('Out TPS', {
        subTitle: '(Tokens/s)'
      }),
      dataIndex: 'output_tokens_per_second_mean',
      path: 'output_tokens_per_second_mean',
      unit: 'Tokens/s',
      render: (value: number) => (
        <AutoTooltip ghost minWidth={20}>
          {round(value, 2) || 0}
        </AutoTooltip>
      )
    }
  ];

  const requestColumns = [
    {
      title: renderTitle(
        intl.formatMessage({ id: 'benchmark.detail.requests.total' })
      ),
      // The measured count; total_requests is only the configured request limit.
      dataIndex: 'request_total',
      path: 'request_total',
      precision: 0,
      render: (value: number) => (
        <AutoTooltip ghost minWidth={20}>
          {round(value, 0) || 0}
        </AutoTooltip>
      ),
      unit: ''
    },
    {
      title: renderTitle(
        intl.formatMessage({ id: 'benchmark.detail.requests.success' })
      ),
      dataIndex: 'request_successful',
      render: (value: number) => (
        <AutoTooltip ghost minWidth={20}>
          {round(value, 0) || 0}
        </AutoTooltip>
      ),
      precision: 0,
      color: 'var(--color-status-success-text)',
      unit: ''
    },
    {
      title: renderTitle(
        intl.formatMessage({ id: 'benchmark.detail.requests.failed' })
      ),
      dataIndex: 'request_errored',
      render: (value: number) => (
        <AutoTooltip ghost minWidth={20}>
          {round(value, 0) || 0}
        </AutoTooltip>
      ),
      precision: 0,
      color: 'var(--color-status-error-text)',
      unit: ''
    },
    {
      title: renderTitle(
        intl.formatMessage({ id: 'benchmark.detail.requests.incomplete' })
      ),
      dataIndex: 'request_incomplete',
      render: (value: number) => (
        <AutoTooltip ghost minWidth={20}>
          {round(value, 0) || 0}
        </AutoTooltip>
      ),
      precision: 0,
      color: 'var(--color-status-error-text)',
      unit: ''
    },
    {
      title: renderTitle(
        intl.formatMessage({
          id: 'benchmark.detail.requests.concurrency'
        })
      ),
      dataIndex: 'request_concurrency_mean',
      render: (value: number) => (
        <AutoTooltip ghost minWidth={20}>
          {round(value, 0) || 0}
        </AutoTooltip>
      ),
      precision: 0,
      unit: ''
    },
    {
      title: renderTitle(
        intl.formatMessage({
          id: 'benchmark.detail.requests.concurrency.max'
        })
      ),
      dataIndex: 'request_concurrency_max',
      render: (value: number) => (
        <AutoTooltip ghost minWidth={20}>
          {round(value, 0) || 0}
        </AutoTooltip>
      ),
      precision: 0,
      unit: ''
    }
  ];

  const metadataColumns = [
    {
      title: (
        <Typography.Text
          ellipsis={{ tooltip: true }}
          style={{ color: 'var(--color-text-table-header)' }}
        >
          {intl.formatMessage({ id: 'clusters.title' })}
        </Typography.Text>
      ),
      dataIndex: 'cluster_id',
      render: (text: number) => (
        <AutoTooltip ghost minWidth={20}>
          {clusterList?.find((item) => item.value === text)?.label || text}
        </AutoTooltip>
      )
    },
    {
      title: (
        <Typography.Text
          ellipsis={{ tooltip: true }}
          style={{ color: 'var(--color-text-table-header)' }}
        >
          {intl.formatMessage({ id: 'benchmark.detail.modelName' })}
        </Typography.Text>
      ),
      dataIndex: 'model_name',
      sorter: tableSorter(1),
      render: (text: string) => (
        <AutoTooltip ghost minWidth={20}>
          {text}
        </AutoTooltip>
      )
    },
    {
      title: (
        <Typography.Text
          ellipsis={{ tooltip: true }}
          style={{ color: 'var(--color-text-table-header)' }}
        >
          {intl.formatMessage({ id: 'benchmark.form.targetMode' })}
        </Typography.Text>
      ),
      dataIndex: 'target_mode',
      // What the load was aimed at. A row written before the field existed
      // measured an instance, so an empty value reads as Instance rather than
      // "-" — the two modes are not comparable, and a blank here would look
      // like a third, unknown one.
      render: (_text: string, record: ListItem) => {
        const value = record.target_mode || TargetModeValueMap.Instance;
        const label =
          value === TargetModeValueMap.Route && record.route_name
            ? intl.formatMessage(
                { id: 'benchmark.detail.targetMode.route' },
                { route: record.route_name }
              )
            : intl.formatMessage({
                id:
                  targetModeOptions.find((item) => item.value === value)
                    ?.label || 'benchmark.form.targetMode.instance'
              });
        return (
          <AutoTooltip ghost minWidth={20}>
            {label}
          </AutoTooltip>
        );
      }
    },
    {
      title: (
        <Typography.Text
          ellipsis={{ tooltip: true }}
          style={{ color: 'var(--color-text-table-header)' }}
        >
          {intl.formatMessage({ id: 'benchmark.form.loadType' })}
        </Typography.Text>
      ),
      dataIndex: 'load_type',
      // Load Type (traffic shape) is the single load axis (there is no Mode).
      render: (_text: string, record: ListItem) => {
        const value = record.load_type;
        const option = loadTypeOptions.find((item) => item.value === value);
        return (
          <AutoTooltip ghost minWidth={20}>
            {option ? intl.formatMessage({ id: option.label }) : value || '-'}
          </AutoTooltip>
        );
      }
    },
    {
      title: (
        <Typography.Text
          ellipsis={{ tooltip: true }}
          style={{ color: 'var(--color-text-table-header)' }}
        >
          {intl.formatMessage({ id: 'benchmark.form.profile' })}
        </Typography.Text>
      ),
      dataIndex: 'profile',
      render: (text: string) => (
        <AutoTooltip ghost minWidth={20}>
          {profileOptions.find((option) => option.value === text)?.label ||
            text}
        </AutoTooltip>
      )
    },
    {
      // Best @ is the primary result's configured load, with the load-axis unit.
      title: renderTitle(intl.formatMessage({ id: 'benchmark.table.best' })),
      dataIndex: 'recommended_rate',
      render: (_text: number, record: ListItem) => {
        const rate = getPrimaryResultRate(record);
        if (rate == null) {
          return (
            <AutoTooltip ghost minWidth={20}>
              -
            </AutoTooltip>
          );
        }
        const unit = intl.formatMessage({
          id:
            record.load_type === LoadTypeValueMap.Concurrency
              ? 'benchmark.table.best.unit.concurrency'
              : 'benchmark.table.best.unit.rate'
        });
        return (
          <AutoTooltip ghost minWidth={20}>
            {`${rate} ${unit}`}
          </AutoTooltip>
        );
      }
    },
    {
      // Test coverage: green OK when the sweep explored enough; amber
      // "Insufficient" text with a tooltip listing the specific warnings
      // otherwise; "-" when not yet computed or not applicable.
      title: renderTitle(
        intl.formatMessage({ id: 'benchmark.table.coverage' })
      ),
      dataIndex: 'validity',
      width: 140,
      render: (v: ListItem['validity']) => {
        // "-" both when nothing is computed yet and while the sweep is still
        // running: green "OK" and amber "Insufficient" are both VERDICTS, and
        // mid-climb neither is earned. (The worker also withholds the coverage
        // codes from partial syncs, so an empty list here does not mean clean.)
        if (!v || v.in_progress || v.coverage_applicable === false) {
          return (
            <span style={{ color: 'var(--ant-color-text-tertiary)' }}>-</span>
          );
        }
        const warnings = v.warnings || [];
        if (warnings.length === 0) {
          return (
            <StatusDot
              statusValue={{
                status: 'success',
                text: intl.formatMessage({ id: 'benchmark.detail.validity.ok' })
              }}
            />
          );
        }
        const msgs = warnings.map((warning) => {
          const presentation = getValidityWarningPresentation(
            warning,
            v,
            intl.locale
          );
          return intl.formatMessage(
            { id: presentation.messageId },
            presentation.params as Record<string, string | number>
          );
        });
        return (
          <StatusDot
            statusValue={{
              status: 'warning',
              text: intl.formatMessage({
                id: 'benchmark.table.coverage.insufficient'
              })
            }}
            message={
              <ul style={{ margin: 0, paddingLeft: 16 }}>
                {msgs.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            }
          />
        );
      }
    },
    {
      title: renderTitle(intl.formatMessage({ id: 'benchmark.table.dataset' })),
      dataIndex: 'dataset_name',
      render: (text: string, record: ListItem) => (
        <AutoTooltip ghost minWidth={20}>
          {record.dataset_name}
        </AutoTooltip>
      )
    },
    {
      title: renderTitle(intl.formatMessage({ id: 'benchmark.table.gpu' })),
      dataIndex: 'gpu_summary',
      render: (text: string) => (
        <AutoTooltip ghost minWidth={20}>
          {text}
        </AutoTooltip>
      )
    },
    {
      title: renderTitle(
        intl.formatMessage({ id: 'benchmark.detail.cacheService' })
      ),
      dataIndex: 'cache_service',
      width: 140,
      render: (_text: unknown, record: ListItem) => {
        // the snapshot keeps naming the service after it is deleted;
        // older snapshots without the name fall back to #id
        const instance: any = Object.values(
          (record as any).snapshot?.instances || {}
        )[0];
        const kv = instance?.extended_kv_cache;
        if (!kv?.enabled || kv?.mode !== 'shared') {
          return '-';
        }
        return (
          <AutoTooltip ghost minWidth={20}>
            {instance?.cache_service_name || `#${kv?.cache_service_id}`}
          </AutoTooltip>
        );
      }
    },
    {
      title: renderTitle(intl.formatMessage({ id: 'common.table.status' })),
      width: 120,
      dataIndex: 'state',
      render: (value: number, record: ListItem) => (
        <BenchmarkStateTag data={record} />
      )
    },
    {
      title: renderTitle(
        intl.formatMessage({ id: 'benchmark.table.requestRate' })
      ),
      dataIndex: 'request_rate',
      render: (text: string) => (
        <AutoTooltip ghost minWidth={20}>
          {text}
        </AutoTooltip>
      )
    },
    {
      title: renderTitle(intl.formatMessage({ id: 'common.table.createTime' })),
      dataIndex: 'created_at',
      sorter: tableSorter(6),
      render: (value: string) => (
        <AutoTooltip ghost minWidth={20}>
          {dayjs(value).format('YYYY-MM-DD HH:mm:ss')}
        </AutoTooltip>
      )
    }
  ];

  const handleOnChange = (columns: string[]) => {
    setSelectedColumns(columns);
    console.log('selected columns:', columns);
  };

  const handleOnReset = () => {
    setSelectedColumns(defaultColumns);
  };

  const columns = React.useMemo(() => {
    const allColumns = [
      ...metadataColumns,
      ...latencyColumns,
      ...tailLatencyColumns,
      ...throughputColumns,
      ...requestColumns
    ];
    const selected = allColumns.filter((col) =>
      selectedColumns.includes(col.dataIndex as string)
    );
    // Sort by pos
    selected.sort(
      (a, b) =>
        (fieldSortPos[a.dataIndex] || 0) - (fieldSortPos[b.dataIndex] || 0)
    );
    return selected;
  }, [selectedColumns, clusterList, intl, profileOptions]);

  const SettingsButton = (
    <ConfigProvider
      popover={{ classNames: { root: styles.columnSettingsPopover } }}
    >
      <ColumnSettings
        tableName="benchmark"
        contentHeight={contentHeight}
        defaultSelectedColumns={defaultColumns}
        selectedColumns={selectedColumns}
        onChange={handleOnChange}
        onReset={handleOnReset}
        fixedColumns={fixedColumns}
        grouped={true}
        columns={[
          {
            title: intl.formatMessage({
              id: 'benchmark.detail.summary.latency'
            }),
            children: latencyColumns
          },
          {
            title: intl.formatMessage({ id: 'benchmark.table.tailLatency' }),
            children: tailLatencyColumns
          },
          {
            title: intl.formatMessage({
              id: 'benchmark.detail.summary.throughput'
            }),
            children: throughputColumns
          },
          {
            title: intl.formatMessage({
              id: 'benchmark.detail.summary.request'
            }),
            children: requestColumns
          },
          {
            title: intl.formatMessage({
              id: 'benchmark.detail.summary.metadata'
            }),
            children: metadataColumns
          }
        ]}
      ></ColumnSettings>
    </ConfigProvider>
  );

  return {
    SettingsButton,
    columns
  };
};

export default useColumnSettings;
