import type { GPUDeviceItem } from '../config/types';

/**
 * Id of a device listed in a worker's status, which carries none itself. The
 * server builds it from the same parts; without a type or an index it falls back
 * to the reported position, which a client should not guess.
 */
export const gpuDeviceId = (
  workerName: string,
  device: Pick<GPUDeviceItem, 'type' | 'index'>
): string | null =>
  workerName && device.type && Number.isInteger(device.index)
    ? `${workerName}:${device.type}:${device.index}`
    : null;
