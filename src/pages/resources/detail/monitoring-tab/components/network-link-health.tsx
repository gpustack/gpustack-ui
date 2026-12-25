import { MetricChart } from '@/pages/_components/monitoring';
import { compactMetricEmpty } from '@/pages/llmodels/detail/utils/metric-state';
import { RightOutlined } from '@ant-design/icons';
import { StatusDot, ThemeTag } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Col, Empty, Flex, Row, Spin, Table, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import classNames from 'classnames';
import { useEffect, useRef, useState } from 'react';
import { useResource } from '../../config/context';
import type { RDMAPortStatus } from '../../config/types';
import { useResourceIntl } from '../../hooks/use-resource-intl';
import { samplingIsStale } from '../../utils/metrics';
import {
  buildPortGroupMetric,
  effectiveRdmaPorts,
  formatCounterCount,
  formatLinkLayer,
  isCounterSupported,
  rdmaPortKey,
  rdmaPortRowId,
  resolveCounterCell,
  resolvePortState,
  type CounterCell,
  type PortSeverity
} from '../../utils/rdma';
import styles from './network-link-health.module.less';

type HighlightTone = 'none' | 'warning' | 'error';

const resolveCounterClass = (
  value: number,
  highlightTone: HighlightTone
): string => {
  if (value <= 0) return styles.numeric;
  if (highlightTone === 'error') return styles.counterError;
  if (highlightTone === 'warning') return styles.counterWarning;
  return styles.numeric;
};

function CounterValueCell({
  cell,
  highlightTone,
  unavailableLabel,
  locale
}: {
  cell: CounterCell;
  highlightTone: HighlightTone;
  unavailableLabel: string;
  locale: string;
}) {
  if (cell.status === 'unsupported') {
    return (
      <span data-counter-state="unsupported">
        <ThemeTag style={{ marginInlineEnd: 0 }}>{unavailableLabel}</ThemeTag>
      </span>
    );
  }
  if (cell.status === 'no_data') {
    return (
      <span className={styles.noData} data-counter-state="no_data">
        —
      </span>
    );
  }
  const className = resolveCounterClass(cell.value, highlightTone);
  return (
    <span className={className} data-counter-state="available">
      {formatCounterCount(cell.value, locale)}
    </span>
  );
}

function PortStateCell({
  state,
  severity,
  physStateTitle
}: {
  state: string;
  severity: PortSeverity;
  physStateTitle?: string;
}) {
  const [open, setOpen] = useState(false);
  const dot = (
    <StatusDot
      statusValue={{
        status: severity,
        text: state
      }}
    />
  );
  if (!physStateTitle) return dot;
  return (
    <Tooltip
      open={open}
      onOpenChange={setOpen}
      title={physStateTitle}
      trigger={['hover', 'focus']}
    >
      <span
        tabIndex={0}
        className={styles.stateTrigger}
        aria-label={`${state} · ${physStateTitle}`}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false);
        }}
      >
        {dot}
      </span>
    </Tooltip>
  );
}

function PortTrendCharts({ port }: { port: RDMAPortStatus }) {
  const { metrics, scope } = useResource();
  const t = useResourceIntl();
  const metricMap = metrics.data?.metrics;
  const suppressStaleNotice = samplingIsStale(metricMap);
  const timeRange =
    scope.start != null && metrics.data
      ? { start: metrics.data.start, end: metrics.data.end }
      : undefined;

  const groups = [
    {
      key: 'rdma_pcs_fec',
      title: t('rdmaChartPcsFec'),
      unit: '1/s',
      items: [
        { key: 'rdma_link_down', label: t('rdmaLinkDown') },
        { key: 'rdma_pcs_symbol_errors', label: t('rdmaPcsSymbolErrors') },
        { key: 'rdma_fec_corrected_bits', label: t('rdmaFecCorrectedBits') },
        {
          key: 'rdma_fec_corrected_blocks',
          label: t('rdmaFecCorrectedBlocks')
        },
        {
          key: 'rdma_fec_uncorrectable_blocks',
          label: t('rdmaFecUncorrectableBlocks')
        }
      ]
    },
    {
      key: 'rdma_port_errors',
      title: t('rdmaChartPortErrors'),
      unit: '1/s',
      items: [
        { key: 'rdma_port_rcv_errors', label: t('rdmaPortRcvErrors') },
        { key: 'rdma_port_xmit_discards', label: t('rdmaPortXmitDiscards') },
        {
          key: 'rdma_excessive_buffer_overrun_errors',
          label: t('rdmaExcessiveBufferOverrun')
        }
      ]
    },
    {
      key: 'rdma_roce_congestion',
      title: t('rdmaChartRoceCongestion'),
      unit: 'packets/s',
      items: [
        { key: 'rdma_np_cnp_sent', label: t('rdmaNpCnpSent') },
        { key: 'rdma_rp_cnp_handled', label: t('rdmaRpCnpHandled') },
        { key: 'rdma_out_of_buffer', label: t('rdmaOutOfBuffer') }
      ]
    },
    {
      key: 'rdma_throughput',
      title: t('rdmaChartThroughput'),
      unit: 'bytes_per_second',
      items: [
        { key: 'rdma_rx_bytes', label: t('rdmaRxThroughput') },
        { key: 'rdma_tx_bytes', label: t('rdmaTxThroughput') }
      ]
    }
  ];

  const visibleGroups = groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        isCounterSupported(port, item.key, metricMap?.[item.key])
      )
    }))
    .filter((group) => group.items.length > 0);

  return (
    <div
      className={styles.expandedPanel}
      data-rdma-port-trends={rdmaPortKey(port.adapter, port.port)}
    >
      {visibleGroups.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={t('counterUnavailable')}
          data-rdma-trends-empty
        />
      ) : (
        <Row gutter={[16, 16]}>
          {visibleGroups.map((group) => {
            const metric = buildPortGroupMetric(
              port,
              metricMap,
              group.items,
              group.unit
            );
            return (
              <Col xs={24} lg={12} key={group.key} className={styles.chartCol}>
                <MetricChart
                  metricKey={`${group.key}:${rdmaPortKey(port.adapter, port.port)}`}
                  title={group.title}
                  metric={metric}
                  measures={group.items.map((item) => item.label)}
                  suppressStaleNotice={suppressStaleNotice}
                  compactEmpty={compactMetricEmpty(metric)}
                  timeRange={timeRange}
                />
              </Col>
            );
          })}
        </Row>
      )}
    </div>
  );
}

function PortExpandIcon({
  expanded,
  onExpand,
  record
}: {
  expanded: boolean;
  onExpand: (
    record: RDMAPortStatus,
    event: React.MouseEvent<HTMLElement>
  ) => void;
  record: RDMAPortStatus;
}) {
  const t = useResourceIntl();
  const key = rdmaPortKey(record.adapter, record.port);
  return (
    <Button
      type="text"
      size="small"
      data-rdma-port-expand={key}
      icon={<RightOutlined rotate={expanded ? 90 : 0} />}
      aria-label={t(expanded ? 'collapsePortTrends' : 'expandPortTrends', {
        port: key
      })}
      aria-expanded={expanded}
      onClick={(event) => {
        event.stopPropagation();
        onExpand(record, event);
      }}
    />
  );
}

const renderPortExpandIcon = (props: {
  expanded: boolean;
  onExpand: (
    record: RDMAPortStatus,
    event: React.MouseEvent<HTMLElement>
  ) => void;
  record: RDMAPortStatus;
}) => <PortExpandIcon {...props} />;

const renderExpandedPortRow = (port: RDMAPortStatus) => (
  <PortTrendCharts port={port} />
);

const FOCUS_SETTLE_TIMEOUT_MS = 1000;
const ALIGN_TIMEOUT_MS = 1500;
const HIGHLIGHT_DURATION_MS = 4000;

const isSectionExpandedAndVisible = (row: HTMLElement) => {
  if (row.closest('[inert]')) return false;
  const section = row.closest<HTMLElement>('[data-monitoring-section]');
  if (!section) return true;
  const toggle = section.querySelector<HTMLButtonElement>(
    '[data-monitoring-section-toggle]'
  );
  if (!toggle) return true;
  if (toggle.getAttribute('aria-expanded') !== 'true') return false;
  const contentId = toggle.getAttribute('aria-controls');
  const content = contentId ? document.getElementById(contentId) : null;
  if (!content || content.hasAttribute('inert')) return false;
  return content.getBoundingClientRect().height > 0;
};

const scrollAndFocusPortRow = (rowId: string) => {
  let frame = 0;
  let previousHeight = -1;
  let previousTop = -1;
  let stableFrames = 0;
  const started = performance.now();

  const alignViewport = (row: HTMLElement, viewport: HTMLElement) => {
    let alignedFrames = 0;
    const alignStarted = performance.now();
    const align = () => {
      if (!row.isConnected || !viewport.isConnected) return;
      const margin =
        parseFloat(
          row.ownerDocument.defaultView?.getComputedStyle(row)
            .scrollMarginTop || ''
        ) || 0;
      const desired = Math.max(
        0,
        viewport.scrollTop +
          row.getBoundingClientRect().top -
          viewport.getBoundingClientRect().top -
          margin
      );
      const aligned = Math.abs(viewport.scrollTop - desired) < 1;
      alignedFrames = aligned ? alignedFrames + 1 : 0;
      if (!aligned) viewport.scrollTop = desired;
      if (
        alignedFrames < 4 &&
        performance.now() - alignStarted < ALIGN_TIMEOUT_MS
      ) {
        frame = requestAnimationFrame(align);
      }
    };
    frame = requestAnimationFrame(align);
  };

  const focusWhenSettled = () => {
    const row = document.getElementById(rowId);
    const elapsed = performance.now() - started;
    if (!row?.isConnected) {
      if (elapsed < FOCUS_SETTLE_TIMEOUT_MS) {
        frame = requestAnimationFrame(focusWhenSettled);
      }
      return;
    }

    const sectionReady = isSectionExpandedAndVisible(row);
    const section = row.closest<HTMLElement>('[data-monitoring-section]');
    const height = (section || row).getBoundingClientRect().height;
    const top = row.getBoundingClientRect().top;

    stableFrames =
      sectionReady &&
      Math.abs(height - previousHeight) < 0.5 &&
      Math.abs(top - previousTop) < 0.5
        ? stableFrames + 1
        : 0;
    previousHeight = height;
    previousTop = top;

    if (stableFrames >= 4 || elapsed > FOCUS_SETTLE_TIMEOUT_MS) {
      if (!isSectionExpandedAndVisible(row)) return;
      row.scrollIntoView({ block: 'start', behavior: 'auto' });
      row
        .querySelector<HTMLButtonElement>('[data-rdma-port-expand]')
        ?.focus({ preventScroll: true });
      const viewport = row.closest<HTMLElement>(
        '[data-overlayscrollbars-viewport]'
      );
      if (viewport) alignViewport(row, viewport);
      return;
    }
    frame = requestAnimationFrame(focusWhenSettled);
  };
  frame = requestAnimationFrame(focusWhenSettled);
  return () => cancelAnimationFrame(frame);
};

export default function NetworkLinkHealth({
  focusedPortKey,
  onFocusHandled
}: {
  focusedPortKey?: string;
  onFocusHandled?: () => void;
}) {
  const { detail, metrics, metricsTransitioning } = useResource();
  const intl = useIntl();
  const t = useResourceIntl();
  const ports = effectiveRdmaPorts(detail.data, metrics.data);
  const portsSettled = !detail.loading && !metrics.loading;
  const metricMap = metrics.data?.metrics;

  const [expandedPortKeys, setExpandedPortKeys] = useState<string[]>([]);
  const [highlightedPortKey, setHighlightedPortKey] = useState<string | null>(
    null
  );
  const cancelScroll = useRef<(() => void) | null>(null);
  const highlightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      cancelScroll.current?.();
      if (highlightTimer.current) clearTimeout(highlightTimer.current);
    },
    []
  );

  useEffect(() => {
    if (!focusedPortKey) return;
    const targetPort = ports.find(
      (port) => rdmaPortKey(port.adapter, port.port) === focusedPortKey
    );
    if (targetPort) {
      setExpandedPortKeys((keys) =>
        keys.includes(focusedPortKey) ? keys : [...keys, focusedPortKey]
      );
      setHighlightedPortKey(focusedPortKey);
      if (highlightTimer.current) clearTimeout(highlightTimer.current);
      highlightTimer.current = setTimeout(() => {
        setHighlightedPortKey((current) =>
          current === focusedPortKey ? null : current
        );
        highlightTimer.current = null;
      }, HIGHLIGHT_DURATION_MS);
      cancelScroll.current?.();
      cancelScroll.current = scrollAndFocusPortRow(
        rdmaPortRowId(targetPort.adapter, targetPort.port)
      );
      onFocusHandled?.();
    } else if (portsSettled) {
      onFocusHandled?.();
    }
  }, [focusedPortKey, ports, portsSettled, onFocusHandled]);

  if (!ports.length) {
    if (!portsSettled) {
      return (
        <Flex
          justify="center"
          align="center"
          className={styles.emptyContainer}
          data-rdma-loading
        >
          <Spin size="middle" />
        </Flex>
      );
    }
    return (
      <div className={styles.emptyContainer} data-rdma-empty>
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={t('noRdmaPorts')}
        />
      </div>
    );
  }

  const counterColumn = (
    metricKey: string,
    title: string,
    highlightTone: HighlightTone
  ): ColumnsType<RDMAPortStatus>[number] => ({
    key: metricKey,
    title,
    align: 'right',
    render: (_: unknown, port: RDMAPortStatus) => (
      <CounterValueCell
        cell={resolveCounterCell(port, metricKey, metricMap)}
        highlightTone={highlightTone}
        unavailableLabel={t('counterUnavailable')}
        locale={intl.locale || 'en-US'}
      />
    )
  });

  const counterSpecs: {
    metricKey: string;
    title: string;
    highlightTone: HighlightTone;
  }[] = [
    {
      metricKey: 'rdma_link_down',
      title: t('rdmaLinkDown'),
      highlightTone: 'warning'
    },
    {
      metricKey: 'rdma_pcs_symbol_errors',
      title: t('rdmaPcsSymbolErrors'),
      highlightTone: 'warning'
    },
    {
      metricKey: 'rdma_fec_corrected_bits',
      title: t('rdmaFecCorrectedBits'),
      highlightTone: 'none'
    },
    {
      metricKey: 'rdma_fec_corrected_blocks',
      title: t('rdmaFecCorrectedBlocks'),
      highlightTone: 'none'
    },
    {
      metricKey: 'rdma_fec_uncorrectable_blocks',
      title: t('rdmaFecUncorrectableBlocks'),
      highlightTone: 'error'
    }
  ];

  // Omit counter columns that are unsupported on every port of this worker so
  // InfiniBand-only or RoCE-only nodes do not display rows of Unavailable tags.
  const visibleCounterColumns = counterSpecs
    .filter(({ metricKey }) =>
      ports.some(
        (port) =>
          resolveCounterCell(port, metricKey, metricMap).status !==
          'unsupported'
      )
    )
    .map(({ metricKey, title, highlightTone }) =>
      counterColumn(metricKey, title, highlightTone)
    );

  const columns: ColumnsType<RDMAPortStatus> = [
    {
      key: 'adapter',
      title: t('rdmaAdapter'),
      fixed: 'left',
      width: 220,
      render: (_: unknown, port: RDMAPortStatus) => {
        const meta = [port.netdev, port.pci_bdf].filter(Boolean).join(' · ');
        return (
          <Flex vertical gap={2}>
            <span className={styles.adapterName}>{port.adapter}</span>
            {meta && <span className={styles.adapterMeta}>{meta}</span>}
          </Flex>
        );
      }
    },
    {
      key: 'port',
      title: t('rdmaPort'),
      render: (_: unknown, port: RDMAPortStatus) => (
        <span className={styles.numeric}>{port.port}</span>
      )
    },
    {
      key: 'link_layer',
      title: t('rdmaLinkLayer'),
      render: (_: unknown, port: RDMAPortStatus) => (
        <ThemeTag style={{ marginInlineEnd: 0 }}>
          {formatLinkLayer(port.link_layer)}
        </ThemeTag>
      )
    },
    {
      key: 'state',
      title: t('rdmaState'),
      render: (_: unknown, port: RDMAPortStatus) => {
        const resolved = resolvePortState(port, metricMap?.rdma_port_state);
        return (
          <PortStateCell
            state={resolved.state}
            severity={resolved.severity}
            physStateTitle={
              port.phys_state
                ? t('rdmaPhysicalState', { state: port.phys_state })
                : undefined
            }
          />
        );
      }
    },
    {
      key: 'rate',
      title: t('rdmaRate'),
      align: 'right',
      render: (_: unknown, port: RDMAPortStatus) => (
        <span className={styles.numeric}>
          {port.rate_gbps != null ? `${port.rate_gbps} Gbps` : '—'}
        </span>
      )
    },
    ...visibleCounterColumns
  ];

  return (
    <div className={styles.wrapper} data-rdma-link-health>
      <Spin spinning={Boolean(metricsTransitioning)} size="middle">
        <Table<RDMAPortStatus>
          className="scroll-table"
          size="small"
          pagination={false}
          scroll={{ x: 'max-content' }}
          rowKey={(port) => rdmaPortKey(port.adapter, port.port)}
          dataSource={ports}
          columns={columns}
          onRow={(port) => {
            const key = rdmaPortKey(port.adapter, port.port);
            return {
              id: rdmaPortRowId(port.adapter, port.port),
              'data-rdma-port': key,
              className: classNames(
                styles.portRow,
                highlightedPortKey === key && styles.highlightedRow
              )
            } as React.HTMLAttributes<HTMLTableRowElement> & {
              'data-rdma-port': string;
            };
          }}
          expandable={{
            expandedRowKeys: expandedPortKeys,
            onExpand: (expanded, port) => {
              const key = rdmaPortKey(port.adapter, port.port);
              setExpandedPortKeys((keys) =>
                expanded
                  ? keys.includes(key)
                    ? keys
                    : [...keys, key]
                  : keys.filter((item) => item !== key)
              );
            },
            expandIcon: renderPortExpandIcon,
            expandedRowRender: renderExpandedPortRow
          }}
        />
      </Spin>
    </div>
  );
}
