import { CardWrapper, SectionTitle, StatusDot } from '@gpustack/core-ui';
import { Flex, Tooltip } from 'antd';
import classNames from 'classnames';
import { useMemo, useState, type ReactNode } from 'react';
import { useResource } from '../../config/context';
import type {
  RDMAPortStatus,
  ResourceMetrics,
  TopologyDeviceInfo,
  TopologyTier,
  WorkerTopology
} from '../../config/types';
import { useResourceIntl } from '../../hooks/use-resource-intl';
import {
  formatLinkLayer,
  isPortDegraded,
  rdmaPortKey,
  resolvePortState
} from '../../utils/rdma';
import styles from '../topology-tab.module.less';
import {
  buildDegradedPairSet,
  countDegradedPairs,
  formatCellDisplayLabel,
  formatPairLinkSummary,
  isMatrixCellDegraded,
  maxLabelLengthInMatrices,
  maxMatrixTableWidth,
  normalizeTier,
  resolveFastLinkLegendLabel,
  shortDeviceIdentity,
  shouldCompactCellLabels,
  shouldShowGpuMatrix
} from '../utils';

export type MetricMap = ResourceMetrics['metrics'] | undefined;

type MatrixFocus = {
  row: number | null;
  col: string | null;
};

const NUMA_ACCENT_COLORS = [
  'var(--ant-blue-6)',
  'var(--ant-cyan-6)',
  'var(--ant-purple-6)',
  'var(--ant-geekblue-6)',
  'var(--ant-magenta-6)',
  'var(--ant-volcano-6)'
] as const;

const TIER_ORDER: TopologyTier[] = [
  'fast',
  'switch',
  'host',
  'cross_cpu',
  'unknown'
];

const TIER_LABEL_KEYS: Record<TopologyTier, string> = {
  self: 'topologyTierSelf',
  fast: 'topologyTierFast',
  switch: 'topologyTierSwitch',
  host: 'topologyTierHost',
  cross_cpu: 'topologyTierCrossCpu',
  unknown: 'topologyTierUnknown'
};

function numaAccentColor(node: string | null | undefined, numaNodes: string[]) {
  const trimmed = (node || '').trim();
  if (!trimmed) return undefined;
  const index = Math.max(0, numaNodes.indexOf(trimmed));
  return NUMA_ACCENT_COLORS[index % NUMA_ACCENT_COLORS.length];
}

function compactBdf(bdf: string | null | undefined): string {
  if (!bdf) return '';
  return bdf.startsWith('0000:') ? bdf.slice(5) : bdf;
}

function collectVisibleTiers(...matrices: string[][][]): TopologyTier[] {
  const present = new Set<TopologyTier>();
  for (const matrix of matrices) {
    for (const row of matrix) {
      for (const raw of row || []) {
        present.add(normalizeTier(raw));
      }
    }
  }
  return TIER_ORDER.filter((tier) => present.has(tier));
}

function buildShortNicLabeler(rdmaPorts: RDMAPortStatus[]) {
  const adapterPortCounts = new Map<string, number>();
  for (const port of rdmaPorts) {
    adapterPortCounts.set(
      port.adapter,
      (adapterPortCounts.get(port.adapter) || 0) + 1
    );
  }
  return (port: RDMAPortStatus) =>
    (adapterPortCounts.get(port.adapter) || 0) > 1 || port.port !== 1
      ? rdmaPortKey(port.adapter, port.port)
      : port.adapter;
}

function AccessibleTooltipButton({
  tooltip,
  placement = 'top',
  ariaLabel,
  className,
  onClick,
  onHoverChange,
  dataAttrs,
  children
}: {
  tooltip: ReactNode;
  placement?: 'top' | 'bottom';
  ariaLabel: string;
  className?: string;
  onClick?: () => void;
  onHoverChange?: (active: boolean) => void;
  dataAttrs?: Record<string, string | undefined>;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Tooltip
      open={open}
      onOpenChange={setOpen}
      placement={placement}
      mouseEnterDelay={0.12}
      trigger={['hover', 'focus']}
      title={tooltip}
    >
      <button
        type="button"
        className={className}
        aria-label={ariaLabel}
        onMouseEnter={() => onHoverChange?.(true)}
        onMouseLeave={() => onHoverChange?.(false)}
        onFocus={() => {
          setOpen(true);
          onHoverChange?.(true);
        }}
        onBlur={() => {
          setOpen(false);
          onHoverChange?.(false);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false);
        }}
        onClick={onClick}
        {...dataAttrs}
      >
        {children}
      </button>
    </Tooltip>
  );
}

function GpuRowHeader({
  device,
  rowIndex,
  numaNodes,
  degradedLabel,
  focus,
  onHoverRow
}: {
  device: TopologyDeviceInfo;
  rowIndex: number;
  numaNodes: string[];
  degradedLabel: string;
  focus: MatrixFocus | null;
  onHoverRow: (row: number | null) => void;
}) {
  const accent = numaAccentColor(device.numa_affinity, numaNodes);
  const sub = compactBdf(device.bdf) || shortDeviceIdentity(device);
  const isActive = focus?.row === rowIndex;
  const isDimmed = focus != null && focus.row != null && !isActive;
  return (
    <th
      className={classNames(
        styles.rowHeader,
        isActive && styles.rowHeaderActive,
        isDimmed && styles.rowHeaderDimmed
      )}
      scope="row"
      data-row-active={isActive ? 'true' : undefined}
      onMouseEnter={() => onHoverRow(rowIndex)}
      onMouseLeave={() => onHoverRow(null)}
    >
      <div className={styles.rowHeaderInner}>
        {accent && (
          <span
            className={styles.numaDot}
            style={{ background: accent }}
            aria-hidden
          />
        )}
        <span className={styles.gpuLabel}>G{device.index}</span>
        {sub && (
          <span
            className={styles.gpuSub}
            title={device.bdf || device.uuid || undefined}
          >
            {sub}
          </span>
        )}
        {device.degraded && (
          <span
            className={styles.degradedHeaderDot}
            role="img"
            aria-label={degradedLabel}
          />
        )}
      </div>
    </th>
  );
}

function MatrixLegend({
  tiers,
  fastLinkLabel,
  hasDegraded,
  numaNodes
}: {
  tiers: TopologyTier[];
  fastLinkLabel?: string | null;
  hasDegraded: boolean;
  numaNodes: string[];
}) {
  const t = useResourceIntl();
  const tierClass = (tier: TopologyTier) =>
    styles[`tier_${tier}` as keyof typeof styles];

  return (
    <Flex
      className={styles.legend}
      gap={14}
      align="center"
      wrap
      data-topology-legend
    >
      {tiers.map((tier) => (
        <Flex key={tier} align="center" gap={6}>
          <span
            className={classNames(styles.swatch, tierClass(tier))}
            aria-hidden
          />
          <span>
            {tier === 'fast' && fastLinkLabel
              ? fastLinkLabel
              : t(TIER_LABEL_KEYS[tier])}
          </span>
        </Flex>
      ))}
      {hasDegraded && (
        <Flex align="center" gap={6}>
          <span className={styles.degradedLegendDot} aria-hidden />
          <span>{t('topologyDegraded')}</span>
        </Flex>
      )}
      {numaNodes.length > 0 && (
        <>
          <span className={styles.legendDivider} aria-hidden />
          {numaNodes.map((node) => (
            <Flex key={node} align="center" gap={5}>
              <span
                className={styles.numaDot}
                style={{ background: numaAccentColor(node, numaNodes) }}
                aria-hidden
              />
              <span>{t('topologyNuma', { node })}</span>
            </Flex>
          ))}
        </>
      )}
    </Flex>
  );
}

function isCellInCrosshair(
  focus: MatrixFocus | null,
  row: number,
  col: string
) {
  if (!focus) return { focused: false, dimmed: false };
  const rowMatch = focus.row === row;
  const colMatch = focus.col === col;
  const focused =
    focus.row != null && focus.col != null && rowMatch && colMatch;
  const inLine =
    (focus.row != null && rowMatch) || (focus.col != null && colMatch);
  return { focused, dimmed: !inLine };
}

function tooltipPlacementForRow(row: number, rowCount: number) {
  // Open tooltips below upper rows so they never cover the column headers.
  return row < Math.max(2, Math.ceil(rowCount / 2)) ? 'bottom' : 'top';
}

function renderGpuCell({
  i,
  j,
  rowDevice,
  colDevice,
  topology,
  degradedPairs,
  compactLabels,
  focus,
  setFocus,
  t
}: {
  i: number;
  j: number;
  rowDevice: TopologyDeviceInfo;
  colDevice: TopologyDeviceInfo;
  topology: WorkerTopology;
  degradedPairs: Set<string>;
  compactLabels: boolean;
  focus: MatrixFocus | null;
  setFocus: (next: MatrixFocus | null) => void;
  t: ReturnType<typeof useResourceIntl>;
}) {
  const colKey = `gpu-${j}`;
  const tier = normalizeTier(topology.tiers[i]?.[j]);
  const label = topology.labels[i]?.[j] || (i === j ? 'SELF' : 'UNK');
  const displayLabel = formatCellDisplayLabel(label, compactLabels);
  const degraded = isMatrixCellDegraded(i, j, topology, degradedPairs);
  const tierDesc = t(TIER_LABEL_KEYS[tier]);
  const linkSummary = formatPairLinkSummary(
    rowDevice,
    colDevice,
    tier,
    degraded,
    (active, total) => t('topologyActiveLinks', { active, total })
  );
  const rowNuma = (rowDevice.numa_affinity || '').trim();
  const colNuma = (colDevice.numa_affinity || '').trim();
  const tierClass = styles[`tier_${tier}` as keyof typeof styles];
  const { focused, dimmed } = isCellInCrosshair(focus, i, colKey);

  return (
    <td key={`gpu-cell-${i}-${j}`} className={styles.cellTd}>
      <AccessibleTooltipButton
        placement={tooltipPlacementForRow(i, topology.devices.length)}
        ariaLabel={`G${rowDevice.index} ↔ G${colDevice.index}: ${label} (${tierDesc})${degraded ? ` · ${t('topologyDegraded')}` : ''}`}
        className={classNames(
          styles.cellButton,
          tierClass,
          degraded && styles.degradedCell,
          focused && styles.cellFocused,
          dimmed && styles.cellDimmed
        )}
        onHoverChange={(active) =>
          setFocus(active ? { row: i, col: colKey } : null)
        }
        dataAttrs={{
          'data-topology-cell': `${i}-${j}`,
          'data-tier': tier,
          'data-degraded': degraded ? 'true' : undefined
        }}
        tooltip={
          <Flex vertical gap={4} className={styles.tooltipList}>
            <strong>
              G{rowDevice.index} ↔ G{colDevice.index}
            </strong>
            <span>
              {label} · {tierDesc}
            </span>
            {linkSummary && <span>{linkSummary}</span>}
            {rowNuma && (
              <span>
                {t('topologyNuma', { node: rowNuma })}
                {i !== j && colNuma
                  ? ` ↔ ${t('topologyNuma', { node: colNuma })}`
                  : ''}
              </span>
            )}
            {rowDevice.bdf && (
              <span>
                PCI: {rowDevice.bdf}
                {i !== j && colDevice.bdf ? ` ↔ ${colDevice.bdf}` : ''}
              </span>
            )}
            {degraded && <span>{t('topologyDeviceDegraded')}</span>}
          </Flex>
        }
      >
        <span className={styles.cellLabel}>{displayLabel}</span>
        {degraded && <span className={styles.degradedDot} aria-hidden />}
      </AccessibleTooltipButton>
    </td>
  );
}

function renderGpuColHeader({
  device,
  colIdx,
  numaNodes,
  focus,
  setFocus,
  t
}: {
  device: TopologyDeviceInfo;
  colIdx: number;
  numaNodes: string[];
  focus: MatrixFocus | null;
  setFocus: (next: MatrixFocus | null) => void;
  t: ReturnType<typeof useResourceIntl>;
}) {
  const accent = numaAccentColor(device.numa_affinity, numaNodes);
  const colKey = `gpu-${colIdx}`;
  const isActive = focus?.col === colKey;
  const isDimmed = focus != null && focus.col != null && !isActive;

  return (
    <th
      key={`gpu-col-${device.index}-${colIdx}`}
      className={classNames(
        styles.colHeader,
        isActive && styles.colHeaderActive,
        isDimmed && styles.colHeaderDimmed
      )}
      scope="col"
      data-col-active={isActive ? 'true' : undefined}
      onMouseEnter={() => setFocus({ row: null, col: colKey })}
      onMouseLeave={() => setFocus(null)}
    >
      <Flex align="center" justify="center" gap={4}>
        {accent && (
          <span
            className={styles.numaDot}
            style={{ background: accent }}
            aria-hidden
          />
        )}
        <span className={styles.gpuLabel}>G{device.index}</span>
        {device.degraded && (
          <span
            className={styles.degradedHeaderDot}
            role="img"
            aria-label={t('topologyDegraded')}
          />
        )}
      </Flex>
    </th>
  );
}

function renderRdmaColHeader({
  port,
  portIdx,
  shortNicLabel,
  metricMap,
  navigateToMonitoringPort,
  focus,
  setFocus,
  t
}: {
  port: RDMAPortStatus;
  portIdx: number;
  shortNicLabel: (port: RDMAPortStatus) => string;
  metricMap: MetricMap;
  navigateToMonitoringPort: (adapter: string, port: number) => void;
  focus: MatrixFocus | null;
  setFocus: (next: MatrixFocus | null) => void;
  t: ReturnType<typeof useResourceIntl>;
}) {
  const colKey = `rdma-${portIdx}`;
  const portKey = rdmaPortKey(port.adapter, port.port);
  const state = resolvePortState(port, metricMap?.rdma_port_state);
  const health = isPortDegraded(port, metricMap);
  const dotClass =
    styles[`nicStatus_${state.severity}` as keyof typeof styles] ||
    styles.nicStatus_inactive;
  const isActive = focus?.col === colKey;
  const isDimmed = focus != null && focus.col != null && !isActive;

  return (
    <th
      key={`rdma-col-${portKey}`}
      className={classNames(
        styles.colHeader,
        isActive && styles.colHeaderActive,
        isDimmed && styles.colHeaderDimmed
      )}
      scope="col"
      data-col-active={isActive ? 'true' : undefined}
    >
      <AccessibleTooltipButton
        placement="top"
        ariaLabel={t('inspectPortInMonitoring', { port: portKey })}
        className={classNames(
          styles.nicHeaderButton,
          health.degraded && styles.nicHeaderDegraded
        )}
        dataAttrs={{
          'data-topology-rdma-header': portKey,
          'data-degraded': health.degraded ? 'true' : undefined
        }}
        onHoverChange={(active) =>
          setFocus(active ? { row: null, col: colKey } : null)
        }
        onClick={() => navigateToMonitoringPort(port.adapter, port.port)}
        tooltip={
          <Flex vertical gap={4} className={styles.tooltipList}>
            <strong>{portKey}</strong>
            <span>
              {formatLinkLayer(port.link_layer)} · {state.state}
              {port.rate_gbps != null ? ` · ${port.rate_gbps} Gbps` : ''}
            </span>
            {port.pci_bdf && <span>PCI: {port.pci_bdf}</span>}
            {port.netdev && <span>Netdev: {port.netdev}</span>}
            {health.degraded && <span>{t('topologyPortDegraded')}</span>}
            <span>{t('topologyClickToInspectPort')}</span>
          </Flex>
        }
      >
        <span
          className={classNames(styles.nicStatusDot, dotClass)}
          aria-hidden
        />
        <span className={styles.nicName}>{shortNicLabel(port)}</span>
        {health.degraded && (
          <span className={styles.degradedHeaderDot} aria-hidden />
        )}
      </AccessibleTooltipButton>
    </th>
  );
}

function renderRdmaCell({
  i,
  rowDevice,
  port,
  portIdx,
  topology,
  metricMap,
  compactLabels,
  focus,
  setFocus,
  t
}: {
  i: number;
  rowDevice: TopologyDeviceInfo;
  port: RDMAPortStatus;
  portIdx: number;
  topology: WorkerTopology;
  metricMap: MetricMap;
  compactLabels: boolean;
  focus: MatrixFocus | null;
  setFocus: (next: MatrixFocus | null) => void;
  t: ReturnType<typeof useResourceIntl>;
}) {
  const colKey = `rdma-${portIdx}`;
  const portKey = rdmaPortKey(port.adapter, port.port);
  const tier = normalizeTier(topology.gpu_rdma_tiers[i]?.[portIdx]);
  const label = topology.gpu_rdma_labels[i]?.[portIdx] || 'UNK';
  const displayLabel = formatCellDisplayLabel(label, compactLabels);
  const tierDesc = t(TIER_LABEL_KEYS[tier]);
  const state = resolvePortState(port, metricMap?.rdma_port_state);
  const health = isPortDegraded(port, metricMap);
  const tierClass = styles[`tier_${tier}` as keyof typeof styles];
  const { focused, dimmed } = isCellInCrosshair(focus, i, colKey);

  return (
    <td key={`rdma-cell-${i}-${portKey}`} className={styles.cellTd}>
      <AccessibleTooltipButton
        placement={tooltipPlacementForRow(i, topology.devices.length)}
        ariaLabel={`G${rowDevice.index} ↔ ${portKey}: ${label} (${tierDesc})${health.degraded ? ` · ${t('topologyDegraded')}` : ''}`}
        className={classNames(
          styles.cellButton,
          tierClass,
          health.degraded && styles.degradedCell,
          focused && styles.cellFocused,
          dimmed && styles.cellDimmed
        )}
        onHoverChange={(active) =>
          setFocus(active ? { row: i, col: colKey } : null)
        }
        dataAttrs={{
          'data-topology-rdma-cell': `${i}-${portKey}`,
          'data-tier': tier,
          'data-degraded': health.degraded ? 'true' : undefined
        }}
        tooltip={
          <Flex vertical gap={4} className={styles.tooltipList}>
            <strong>
              G{rowDevice.index} ↔ {portKey}
            </strong>
            <span>
              {label} · {tierDesc}
            </span>
            <span>
              {formatLinkLayer(port.link_layer)} · {state.state}
              {port.rate_gbps != null ? ` · ${port.rate_gbps} Gbps` : ''}
            </span>
            {port.pci_bdf && <span>PCI: {port.pci_bdf}</span>}
            {port.netdev && <span>Netdev: {port.netdev}</span>}
            {health.degraded && <span>{t('topologyPortDegraded')}</span>}
          </Flex>
        }
      >
        <span className={styles.cellLabel}>{displayLabel}</span>
        {health.degraded && <span className={styles.degradedDot} aria-hidden />}
      </AccessibleTooltipButton>
    </td>
  );
}

function InterconnectMatrixSection({
  topology,
  rdmaPorts,
  numaNodes,
  showGpuMatrix,
  showRdmaStrip,
  containerWidth,
  title,
  ariaLabel,
  showLegendNuma,
  dataLayout,
  rdmaStripOnWrapper,
  markMatrixTable = true
}: {
  topology: WorkerTopology;
  rdmaPorts: RDMAPortStatus[];
  numaNodes: string[];
  showGpuMatrix: boolean;
  showRdmaStrip: boolean;
  containerWidth: number;
  title?: string;
  ariaLabel: string;
  showLegendNuma: boolean;
  dataLayout?: string;
  rdmaStripOnWrapper?: boolean;
  markMatrixTable?: boolean;
}) {
  const { metrics, navigateToMonitoringPort } = useResource();
  const t = useResourceIntl();
  const [focus, setFocus] = useState<MatrixFocus | null>(null);
  const metricMap = metrics.data?.metrics;
  const devices = topology.devices;
  const degradedPairs = useMemo(
    () => buildDegradedPairSet(topology),
    [topology]
  );
  const shortNicLabel = useMemo(
    () => buildShortNicLabeler(rdmaPorts),
    [rdmaPorts]
  );
  const { legendTiers, maxLabelLen } = useMemo(() => {
    const tierMatrices: string[][][] = [];
    const labelMatrices: string[][][] = [];
    if (showGpuMatrix) {
      tierMatrices.push(topology.tiers);
      labelMatrices.push(topology.labels);
    }
    if (showRdmaStrip) {
      tierMatrices.push(topology.gpu_rdma_tiers);
      labelMatrices.push(topology.gpu_rdma_labels);
    }
    return {
      legendTiers: collectVisibleTiers(...tierMatrices),
      maxLabelLen: maxLabelLengthInMatrices(...labelMatrices)
    };
  }, [showGpuMatrix, showRdmaStrip, topology]);
  const fastLinkLabel = useMemo(
    () => (showGpuMatrix ? resolveFastLinkLegendLabel(topology) : null),
    [showGpuMatrix, topology]
  );
  const degradedPairCount = useMemo(
    () => (showGpuMatrix ? countDegradedPairs(topology, degradedPairs) : 0),
    [showGpuMatrix, topology, degradedPairs]
  );
  const hasDegraded =
    (showGpuMatrix &&
      (degradedPairCount > 0 || devices.some((device) => device.degraded))) ||
    (showRdmaStrip &&
      rdmaPorts.some((port) => isPortDegraded(port, metricMap).degraded));
  const gpuColCount = showGpuMatrix ? devices.length : 0;
  const rdmaColCount = showRdmaStrip ? rdmaPorts.length : 0;
  const tableMaxWidth = maxMatrixTableWidth(gpuColCount, rdmaColCount);
  const compactLabels = shouldCompactCellLabels(
    containerWidth,
    gpuColCount,
    rdmaColCount,
    maxLabelLen
  );

  return (
    <CardWrapper style={{ paddingBlock: 16 }}>
      <Flex
        vertical
        gap={12}
        data-topology-layout={dataLayout}
        data-topology-rdma-strip={rdmaStripOnWrapper ? '' : undefined}
      >
        {title && <SectionTitle>{title}</SectionTitle>}

        <div
          className={styles.matrixScroll}
          onMouseLeave={() => setFocus(null)}
        >
          <table
            className={styles.matrixTable}
            style={tableMaxWidth ? { maxWidth: tableMaxWidth } : undefined}
            data-topology-matrix={markMatrixTable ? '' : undefined}
            aria-label={ariaLabel}
          >
            <colgroup>
              <col className={styles.cornerCol} />
              {showGpuMatrix &&
                devices.map((device, idx) => (
                  <col key={`gcol-${device.index}-${idx}`} />
                ))}
              {showGpuMatrix && showRdmaStrip && (
                <col className={styles.dividerCol} />
              )}
              {showRdmaStrip &&
                rdmaPorts.map((port) => (
                  <col key={`rcol-${rdmaPortKey(port.adapter, port.port)}`} />
                ))}
            </colgroup>
            <thead>
              {showGpuMatrix && showRdmaStrip && (
                <tr>
                  <th className={styles.cornerCell} scope="col" />
                  <th
                    className={styles.groupHeader}
                    colSpan={devices.length}
                    scope="colgroup"
                  >
                    {t('gpuInterconnect')}
                  </th>
                  <th className={styles.dividerCell} aria-hidden />
                  <th
                    className={classNames(
                      styles.groupHeader,
                      styles.groupHeaderRdma
                    )}
                    colSpan={rdmaPorts.length}
                    scope="colgroup"
                    data-topology-rdma-strip
                  >
                    {t('gpuRdmaAffinity')}
                  </th>
                </tr>
              )}
              <tr>
                <th className={styles.cornerCell} scope="col" />
                {showGpuMatrix &&
                  devices.map((device, colIdx) =>
                    renderGpuColHeader({
                      device,
                      colIdx,
                      numaNodes,
                      focus,
                      setFocus,
                      t
                    })
                  )}
                {showGpuMatrix && showRdmaStrip && (
                  <th className={styles.dividerCell} aria-hidden />
                )}
                {showRdmaStrip &&
                  rdmaPorts.map((port, portIdx) =>
                    renderRdmaColHeader({
                      port,
                      portIdx,
                      shortNicLabel,
                      metricMap,
                      navigateToMonitoringPort,
                      focus,
                      setFocus,
                      t
                    })
                  )}
              </tr>
            </thead>
            <tbody>
              {devices.map((rowDevice, i) => (
                <tr key={`row-${rowDevice.index}-${i}`}>
                  <GpuRowHeader
                    device={rowDevice}
                    rowIndex={i}
                    numaNodes={numaNodes}
                    degradedLabel={t('topologyDegraded')}
                    focus={focus}
                    onHoverRow={(row) =>
                      setFocus(row == null ? null : { row, col: null })
                    }
                  />
                  {showGpuMatrix &&
                    devices.map((colDevice, j) =>
                      renderGpuCell({
                        i,
                        j,
                        rowDevice,
                        colDevice,
                        topology,
                        degradedPairs,
                        compactLabels,
                        focus,
                        setFocus,
                        t
                      })
                    )}
                  {showGpuMatrix && showRdmaStrip && (
                    <td className={styles.dividerCell} aria-hidden />
                  )}
                  {showRdmaStrip &&
                    rdmaPorts.map((port, portIdx) =>
                      renderRdmaCell({
                        i,
                        rowDevice,
                        port,
                        portIdx,
                        topology,
                        metricMap,
                        compactLabels,
                        focus,
                        setFocus,
                        t
                      })
                    )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <MatrixLegend
          tiers={legendTiers}
          fastLinkLabel={fastLinkLabel}
          hasDegraded={hasDegraded}
          numaNodes={showLegendNuma ? numaNodes : []}
        />
      </Flex>
    </CardWrapper>
  );
}

export function UnifiedInterconnectCard({
  topology,
  rdmaPorts,
  numaNodes,
  containerWidth
}: {
  topology: WorkerTopology;
  rdmaPorts: RDMAPortStatus[];
  numaNodes: string[];
  containerWidth: number;
}) {
  const t = useResourceIntl();
  const showRdmaStrip = rdmaPorts.length > 0;
  const showGpuMatrix = shouldShowGpuMatrix(
    topology.devices.length,
    rdmaPorts.length
  );
  let title: string | undefined;
  if (!showRdmaStrip) {
    title = t('gpuInterconnect');
  } else if (!showGpuMatrix) {
    title = t('gpuRdmaAffinity');
  }

  return (
    <InterconnectMatrixSection
      topology={topology}
      rdmaPorts={rdmaPorts}
      numaNodes={numaNodes}
      showGpuMatrix={showGpuMatrix}
      showRdmaStrip={showRdmaStrip}
      containerWidth={containerWidth}
      title={title}
      ariaLabel={showGpuMatrix ? t('interconnectMatrix') : t('gpuRdmaAffinity')}
      showLegendNuma
      dataLayout="single-row"
      rdmaStripOnWrapper={!showGpuMatrix && showRdmaStrip}
    />
  );
}

export function FoldedInterconnectCards({
  topology,
  rdmaPorts,
  numaNodes,
  containerWidth
}: {
  topology: WorkerTopology;
  rdmaPorts: RDMAPortStatus[];
  numaNodes: string[];
  containerWidth: number;
}) {
  const t = useResourceIntl();
  return (
    <Flex vertical gap={16} data-topology-layout="folded">
      <InterconnectMatrixSection
        topology={topology}
        rdmaPorts={[]}
        numaNodes={numaNodes}
        showGpuMatrix
        showRdmaStrip={false}
        containerWidth={containerWidth}
        title={t('gpuInterconnect')}
        ariaLabel={t('gpuInterconnect')}
        showLegendNuma
      />
      <InterconnectMatrixSection
        topology={topology}
        rdmaPorts={rdmaPorts}
        numaNodes={numaNodes}
        showGpuMatrix={false}
        showRdmaStrip
        containerWidth={containerWidth}
        title={t('gpuRdmaAffinity')}
        ariaLabel={t('gpuRdmaAffinity')}
        showLegendNuma={false}
        rdmaStripOnWrapper
        markMatrixTable={false}
      />
    </Flex>
  );
}

export function RdmaPortChipsCard({
  rdmaPorts,
  metricMap,
  navigateToMonitoringPort,
  t
}: {
  rdmaPorts: RDMAPortStatus[];
  metricMap: MetricMap;
  navigateToMonitoringPort: (adapter: string, port: number) => void;
  t: ReturnType<typeof useResourceIntl>;
}) {
  return (
    <CardWrapper style={{ paddingBlock: 16 }}>
      <Flex vertical gap={12}>
        <SectionTitle>{t('topologyRdmaPorts')}</SectionTitle>
        <Flex gap={8} wrap>
          {rdmaPorts.map((port) => {
            const key = rdmaPortKey(port.adapter, port.port);
            const state = resolvePortState(port, metricMap?.rdma_port_state);
            const health = isPortDegraded(port, metricMap);
            return (
              <button
                key={key}
                type="button"
                className={classNames(
                  styles.rdmaChipButton,
                  health.degraded && styles.nicHeaderDegraded
                )}
                aria-label={t('inspectPortInMonitoring', { port: key })}
                onClick={() =>
                  navigateToMonitoringPort(port.adapter, port.port)
                }
              >
                <Flex align="center" gap={8}>
                  <span className={styles.nicName}>{key}</span>
                  <StatusDot
                    statusValue={{
                      status: state.severity,
                      text: state.state
                    }}
                  />
                  {health.degraded && (
                    <span className={styles.degradedHeaderDot} aria-hidden />
                  )}
                </Flex>
              </button>
            );
          })}
        </Flex>
      </Flex>
    </CardWrapper>
  );
}
