import {
  sglangModelGatewayBackend,
  sglRouterBackend
} from '@/pages/backends/config/backend-kind';
import type {
  DeploymentVolumeMount,
  DeploymentVolumeMountType
} from '../config/types';

const DNS1123_LABEL_RE = /^[a-z0-9]([-a-z0-9]*[a-z0-9])?$/;

export const FORBIDDEN_CONTAINER_MOUNT_PATHS = [
  '/proc',
  '/sys',
  '/dev',
  '/gpustack',
  '/var/lib/gpustack'
] as const;

const ISOLATED_CATALOG_ROUTER_BACKENDS = new Set([
  sglRouterBackend,
  'vLLM Router',
  sglangModelGatewayBackend,
  'SGLang Router'
]);

export const hasPathTraversal = (path?: string | null): boolean => {
  const trimmed = (path || '').trim();
  if (!trimmed) return false;
  return trimmed.includes('\0') || trimmed.split('/').includes('..');
};

export const normalizePosixPathForCheck = (path?: string | null): string => {
  const trimmed = (path || '').trim();
  if (!trimmed) return '';
  const isAbsolute = trimmed.startsWith('/');
  const parts: string[] = [];
  for (const segment of trimmed.split('/')) {
    if (!segment || segment === '.') continue;
    if (segment === '..') {
      if (parts.length > 0 && parts[parts.length - 1] !== '..') {
        parts.pop();
      } else if (!isAbsolute) {
        parts.push('..');
      }
      continue;
    }
    parts.push(segment);
  }
  if (isAbsolute) {
    return parts.length ? `/${parts.join('/')}` : '/';
  }
  return parts.length ? parts.join('/') : '.';
};

export const isForbiddenContainerMountPath = (
  path?: string | null
): boolean => {
  const norm = normalizePosixPathForCheck(path);
  if (!norm) return false;
  if (norm === '/') return true;
  return FORBIDDEN_CONTAINER_MOUNT_PATHS.some(
    (forbidden) =>
      norm === forbidden ||
      norm.startsWith(`${forbidden}/`) ||
      forbidden.startsWith(`${norm}/`)
  );
};

export const isInvalidSubPath = (subPath?: string | null): boolean => {
  const trimmed = (subPath || '').trim();
  if (!trimmed) return false;
  if (
    trimmed.startsWith('/') ||
    trimmed.includes('\0') ||
    trimmed.split('/').includes('..')
  ) {
    return true;
  }
  const normalized = normalizePosixPathForCheck(trimmed);
  return !normalized || normalized === '.' || normalized === '..';
};

export const isRouterIsolatedForVolumeMounts = ({
  isCustomTransport,
  isCustomImage,
  effectiveRouter,
  imageSource,
  adapter
}: {
  isCustomTransport?: boolean;
  isCustomImage?: boolean;
  effectiveRouter?: string | null;
  imageSource?: string | null;
  adapter?: string | null;
}): boolean => {
  if (effectiveRouter === 'MindIE-Motor' || adapter === 'motor_v1') {
    return true;
  }
  if (isCustomTransport || isCustomImage) {
    return false;
  }
  if (imageSource === 'role_catalog') {
    return Boolean(
      effectiveRouter && ISOLATED_CATALOG_ROUTER_BACKENDS.has(effectiveRouter)
    );
  }
  return false;
};

export const isValidDns1123Subdomain = (name?: string | null): boolean => {
  const trimmed = (name || '').trim();
  if (!trimmed || trimmed.length > 253) {
    return false;
  }
  return trimmed.split('.').every((label) => DNS1123_LABEL_RE.test(label));
};

export const normalizeVolumeMountItem = (
  entry: Partial<DeploymentVolumeMount>
): DeploymentVolumeMount => {
  const type: DeploymentVolumeMountType =
    entry.type === 'pvc' ? 'pvc' : 'host_path';
  const mountPath = (entry.mount_path || '').trim();
  const readOnly = Boolean(entry.read_only);

  if (type === 'pvc') {
    const claimName = (entry.claim_name || '').trim();
    const subPath = (entry.sub_path || '').trim();
    return {
      type: 'pvc',
      claim_name: claimName,
      ...(subPath ? { sub_path: subPath } : {}),
      mount_path: mountPath,
      read_only: readOnly
    };
  }

  return {
    type: 'host_path',
    host_path: (entry.host_path || '').trim(),
    mount_path: mountPath,
    read_only: readOnly
  };
};

export const normalizeVolumeMountsForPayload = (
  mounts?: Partial<DeploymentVolumeMount>[] | null
): DeploymentVolumeMount[] | null => {
  if (!Array.isArray(mounts)) {
    return null;
  }
  const normalized = mounts
    .filter((entry) => entry && typeof entry === 'object')
    .map(normalizeVolumeMountItem)
    .filter((entry) => entry.mount_path || entry.host_path || entry.claim_name);
  return normalized.length > 0 ? normalized : null;
};

export const formatVolumeMountSummary = (
  mount: DeploymentVolumeMount
): string => {
  const source =
    mount.type === 'pvc'
      ? `pvc:${mount.claim_name || ''}${mount.sub_path ? `/${mount.sub_path}` : ''}`
      : mount.host_path || '';
  const access = mount.read_only ? 'RO' : 'RW';
  return `${source} → ${mount.mount_path} (${access})`;
};
