import type { ModelMetric } from '@/pages/llmodels/detail/config/types';
import type {
  RDMAPortStatus,
  ResourceDetail,
  TopologyDeviceInfo,
  TopologyTier,
  WorkerTopology
} from '../config/types';
import { isPortDegraded } from '../utils/rdma';

const KNOWN_TIERS = new Set<TopologyTier>([
  'self',
  'fast',
  'switch',
  'host',
  'cross_cpu',
  'unknown'
]);

export const normalizeTier = (tier: string | undefined): TopologyTier =>
  tier && KNOWN_TIERS.has(tier as TopologyTier)
    ? (tier as TopologyTier)
    : 'unknown';

export const normalizePairKey = (a: number, b: number) =>
  `${Math.min(a, b)}:${Math.max(a, b)}`;

export const buildDegradedPairSet = (topology: WorkerTopology): Set<string> =>
  new Set(
    (topology.degraded_pairs || []).map(([a, b]) => normalizePairKey(a, b))
  );

export const isMatrixCellDegraded = (
  i: number,
  j: number,
  topology: WorkerTopology,
  degradedPairs: Set<string>
): boolean => {
  if (i === j) return false;
  if (degradedPairs.has(normalizePairKey(i, j))) return true;
  if (
    degradedPairs.size === 0 &&
    normalizeTier(topology.tiers[i]?.[j]) === 'fast'
  ) {
    return (
      Boolean(topology.devices[i]?.degraded) ||
      Boolean(topology.devices[j]?.degraded)
    );
  }
  return false;
};

export const formatPairLinkSummary = (
  rowDevice: TopologyDeviceInfo,
  colDevice: TopologyDeviceInfo,
  tier: TopologyTier,
  degraded: boolean,
  formatSymmetricLinks: (active: number, total: number) => string
): string | null => {
  if (rowDevice.index === colDevice.index) return null;
  if (tier !== 'fast' && !degraded) return null;
  const [first, second] =
    rowDevice.index <= colDevice.index
      ? [rowDevice, colDevice]
      : [colDevice, rowDevice];
  const firstHas =
    first.links_count != null && first.links_active_count != null;
  const secondHas =
    second.links_count != null && second.links_active_count != null;
  if (firstHas && secondHas) {
    if (
      first.links_active_count === second.links_active_count &&
      first.links_count === second.links_count
    ) {
      return formatSymmetricLinks(
        first.links_active_count!,
        first.links_count!
      );
    }
    return `G${first.index}: ${first.links_active_count}/${first.links_count} · G${second.index}: ${second.links_active_count}/${second.links_count}`;
  }
  if (firstHas) {
    return `G${first.index}: ${first.links_active_count}/${first.links_count}`;
  }
  if (secondHas) {
    return `G${second.index}: ${second.links_active_count}/${second.links_count}`;
  }
  return null;
};

export const countFastLinkPairs = (topology: WorkerTopology): number => {
  const n = topology.devices.length;
  const degradedPairs = buildDegradedPairSet(topology);
  let count = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (
        normalizeTier(topology.tiers[i]?.[j]) === 'fast' ||
        degradedPairs.has(normalizePairKey(i, j))
      ) {
        count++;
      }
    }
  }
  return count;
};

export const countDegradedPairs = (
  topology: WorkerTopology,
  degradedPairs: Set<string> = buildDegradedPairSet(topology)
): number => {
  const n = topology.devices.length;
  let count = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (isMatrixCellDegraded(i, j, topology, degradedPairs)) {
        count++;
      }
    }
  }
  return count;
};

export const extractNumaNodes = (
  devices: TopologyDeviceInfo[],
  rdmaPorts: RDMAPortStatus[]
): string[] => {
  const nodes = new Set<string>();
  for (const device of devices) {
    const trimmed = (device.numa_affinity || '').trim();
    if (trimmed) nodes.add(trimmed);
  }
  for (const port of rdmaPorts) {
    if (port.numa_node != null && Number.isFinite(port.numa_node)) {
      nodes.add(String(port.numa_node));
    }
  }
  return [...nodes].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true })
  );
};

export const hasGpuRdmaAffinity = (
  topology: WorkerTopology | null | undefined,
  rdmaPorts: RDMAPortStatus[]
): boolean => {
  const n = topology?.devices?.length ?? 0;
  const m = rdmaPorts.length;
  if (!topology || n === 0 || m === 0) return false;
  const hasExactShape = (matrix: unknown[] | undefined) =>
    Array.isArray(matrix) &&
    matrix.length === n &&
    matrix.every((row) => Array.isArray(row) && row.length === m);
  return (
    hasExactShape(topology.gpu_rdma_distances) &&
    hasExactShape(topology.gpu_rdma_tiers) &&
    hasExactShape(topology.gpu_rdma_labels)
  );
};

export const shortDeviceIdentity = (
  device: Pick<TopologyDeviceInfo, 'bdf' | 'uuid'>
): string => {
  if (device.bdf) return device.bdf;
  if (device.uuid) {
    return device.uuid.length > 8 ? `${device.uuid.slice(0, 8)}…` : device.uuid;
  }
  return '';
};

export interface TopologyHardwareSummary {
  gpuCount: number;
  gpuModel: string;
  manufacturer: string;
  fastLinkPairs: number;
  degradedPairs: number;
  rdmaPortCount: number;
  rdmaAdapterCount: number;
  degradedRdmaPorts: number;
  cpuCores: number | null;
  memoryBytes: number | null;
  kernelRelease: string | null;
}

export const TOPOLOGY_ROW_HEADER_WIDTH = 108;
export const TOPOLOGY_MIN_CELL_WIDTH = 62;
export const TOPOLOGY_MAX_CELL_WIDTH = 104;
export const TOPOLOGY_CELL_GAP = 6;
export const TOPOLOGY_SECTION_DIVIDER_WIDTH = 16;
const TOPOLOGY_CARD_HORIZONTAL_PADDING = 32;

export const shouldShowGpuMatrix = (
  gpuCount: number,
  rdmaCount: number
): boolean => gpuCount >= 2 || rdmaCount <= 0;

export const minSingleRowMatrixWidth = (
  gpuCount: number,
  rdmaCount: number
): number => {
  const gpuCols = shouldShowGpuMatrix(gpuCount, rdmaCount) ? gpuCount : 0;
  const totalCols = gpuCols + rdmaCount;
  if (totalCols <= 0) return 0;
  return (
    TOPOLOGY_CARD_HORIZONTAL_PADDING +
    TOPOLOGY_ROW_HEADER_WIDTH +
    totalCols * TOPOLOGY_MIN_CELL_WIDTH +
    (totalCols + 1) * TOPOLOGY_CELL_GAP +
    (gpuCols > 0 && rdmaCount > 0 ? TOPOLOGY_SECTION_DIVIDER_WIDTH : 0)
  );
};

export const maxMatrixTableWidth = (
  gpuColCount: number,
  rdmaColCount: number
): number | undefined => {
  const totalCols = gpuColCount + rdmaColCount;
  if (totalCols <= 0) return undefined;
  return (
    TOPOLOGY_ROW_HEADER_WIDTH +
    totalCols * TOPOLOGY_MAX_CELL_WIDTH +
    (totalCols + 1) * TOPOLOGY_CELL_GAP +
    (gpuColCount > 0 && rdmaColCount > 0 ? TOPOLOGY_SECTION_DIVIDER_WIDTH : 0)
  );
};

export const estimatedCellWidth = (
  containerWidth: number,
  gpuColCount: number,
  rdmaColCount: number
): number => {
  const totalCols = gpuColCount + rdmaColCount;
  if (containerWidth <= 0 || totalCols <= 0) return TOPOLOGY_MAX_CELL_WIDTH;
  const divider =
    gpuColCount > 0 && rdmaColCount > 0 ? TOPOLOGY_SECTION_DIVIDER_WIDTH : 0;
  const available =
    containerWidth -
    TOPOLOGY_CARD_HORIZONTAL_PADDING -
    TOPOLOGY_ROW_HEADER_WIDTH -
    (totalCols + 1) * TOPOLOGY_CELL_GAP -
    divider;
  return Math.min(TOPOLOGY_MAX_CELL_WIDTH, Math.floor(available / totalCols));
};

export const shouldCompactCellLabels = (
  containerWidth: number,
  gpuColCount: number,
  rdmaColCount: number,
  maxLabelLength: number
): boolean => {
  if (containerWidth <= 0 || maxLabelLength <= 1) return false;
  const cellWidth = estimatedCellWidth(
    containerWidth,
    gpuColCount,
    rdmaColCount
  );
  // 11px monospace glyphs are ~6.8px wide; allow horizontal padding + optional corner dot.
  const requiredWidth = Math.ceil(maxLabelLength * 7.2) + 12;
  return cellWidth < requiredWidth;
};

export const formatCellDisplayLabel = (
  label: string,
  compact: boolean
): string => {
  if (!compact || label.length <= 1) return label;
  return label.charAt(0).toUpperCase();
};

export const maxLabelLengthInMatrices = (...matrices: string[][][]): number => {
  let maxLen = 0;
  for (const matrix of matrices) {
    for (const row of matrix) {
      for (const cell of row || []) {
        if (cell && cell.length > maxLen) maxLen = cell.length;
      }
    }
  }
  return maxLen;
};

const MANUFACTURER_FAST_LINK_NAMES: Record<string, string> = {
  nvidia: 'NVLink',
  amd: 'XGMI',
  ascend: 'HCCS',
  metax: 'MetaXLink',
  thead: 'ICNLink',
  cambricon: 'CNLink',
  mthreads: 'MTLink',
  intel: 'XeLink'
};

export const resolveFastLinkLegendLabel = (
  topology: WorkerTopology
): string | null => {
  const names = new Set<string>();
  const rows = topology.tiers || [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i] || [];
    for (let j = 0; j < row.length; j++) {
      if (i === j || normalizeTier(row[j]) !== 'fast') continue;
      const raw = (topology.labels[i]?.[j] || '').trim();
      if (!raw || /^(link|fast|unk|self)$/i.test(raw)) continue;
      names.add(/^nv\d+$/i.test(raw) || /^nvlink$/i.test(raw) ? 'NVLink' : raw);
    }
  }
  if (names.size === 1) return [...names][0];
  const vendor = (topology.manufacturer || '').trim().toLowerCase();
  return MANUFACTURER_FAST_LINK_NAMES[vendor] || null;
};

export const shouldUseSingleRowLayout = (
  containerWidth: number,
  gpuCount: number,
  rdmaCount: number
): boolean => {
  if (rdmaCount <= 0 || !shouldShowGpuMatrix(gpuCount, rdmaCount)) return true;
  if (containerWidth <= 0) return true;
  return containerWidth >= minSingleRowMatrixWidth(gpuCount, rdmaCount);
};

export const summarizeTopologyHardware = (
  detail: ResourceDetail,
  rdmaPorts: RDMAPortStatus[],
  metrics?: Record<string, ModelMetric>
): TopologyHardwareSummary => {
  const topology = detail.topology;
  const devices = topology?.devices || [];
  const gpuCount = devices.length || detail.devices.length;
  const modelCounts = new Map<string, number>();
  for (const device of devices) {
    if (device.name)
      modelCounts.set(device.name, (modelCounts.get(device.name) || 0) + 1);
  }
  if (!modelCounts.size) {
    for (const device of detail.devices) {
      if (device.name)
        modelCounts.set(device.name, (modelCounts.get(device.name) || 0) + 1);
    }
  }
  let gpuModel = '';
  let maxCount = 0;
  for (const [name, count] of modelCounts.entries()) {
    if (count > maxCount) {
      maxCount = count;
      gpuModel = name;
    }
  }

  const adapters = new Set(rdmaPorts.map((port) => port.adapter));
  const degradedRdmaPorts = rdmaPorts.filter(
    (port) => isPortDegraded(port, metrics).degraded
  ).length;

  return {
    gpuCount,
    gpuModel,
    manufacturer: topology?.manufacturer || '',
    fastLinkPairs: topology ? countFastLinkPairs(topology) : 0,
    degradedPairs: topology ? countDegradedPairs(topology) : 0,
    rdmaPortCount: rdmaPorts.length,
    rdmaAdapterCount: adapters.size,
    degradedRdmaPorts,
    cpuCores: detail.worker.status?.cpu?.total ?? null,
    memoryBytes: detail.worker.status?.memory?.total ?? null,
    kernelRelease: detail.worker.status?.kernel?.release || null
  };
};
