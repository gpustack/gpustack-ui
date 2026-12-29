import { convertFileSize } from '@/utils';
import type { MemoryMetrics } from '../utils/utilization';

const renderSize = (value: any) => convertFileSize(value, 0);

export const capacityFields = [
  {
    label: 'resources.table.total',
    key: 'total',
    locale: true,
    render: renderSize
  },
  {
    label: 'resources.table.used',
    key: 'used',
    locale: true,
    render: renderSize
  }
];

const allocatedField = {
  label: 'resources.table.allocated',
  key: 'allocated',
  locale: true,
  render: renderSize
};

const allocatableField = {
  label: 'resources.table.allocatable',
  key: 'allocatable',
  locale: true,
  render: renderSize
};

/**
 * InfoColumn fields for a RAM or VRAM summary. An unknown allocatable amount is
 * left out, because InfoColumn would show it as 0, i.e. as a full device.
 */
export const memoryFields = (memory?: MemoryMetrics | null) => [
  ...capacityFields,
  allocatedField,
  ...(memory?.allocatable == null ? [] : [allocatableField])
];
