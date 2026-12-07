import type { ListItem, ModelInstanceListItem } from '../../config/types';

type InstanceBackendSource = Pick<
  ModelInstanceListItem,
  'role' | 'backend' | 'backend_version'
>;

type ModelBackendSource = Pick<
  ListItem,
  'backend' | 'backend_version' | 'image_name' | 'roles'
>;

const nonEmpty = (value?: string | null): string | null => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

/**
 * Format the Inference Backend cell for an instance row on the model detail
 * page, reflecting custom images and inherited router runtimes.
 */
export const instanceBackendLabel = (
  instance: Partial<InstanceBackendSource>,
  model?: Partial<ModelBackendSource> | null
): string => {
  const role = instance.role
    ? model?.roles?.find((item) => item.name === instance.role)
    : undefined;
  const roleBackend = nonEmpty(role?.backend);
  const independentRole = roleBackend !== null;

  // Match the server's role_backend_field rule: a role that sets its own
  // backend owns version and image independently instead of inheriting from
  // the parent deployment.
  const declaredBackend = roleBackend ?? nonEmpty(model?.backend);
  const declaredVersion = independentRole
    ? nonEmpty(role?.backend_version)
    : (nonEmpty(role?.backend_version) ?? nonEmpty(model?.backend_version));
  const declaredImage = independentRole
    ? nonEmpty(role?.image_name)
    : (nonEmpty(role?.image_name) ?? nonEmpty(model?.image_name));

  const instanceBackend = nonEmpty(instance.backend);
  const instanceVersion = nonEmpty(instance.backend_version);
  const backendMatchesDeclaration =
    !instanceBackend ||
    !declaredBackend ||
    instanceBackend.toLowerCase() === declaredBackend.toLowerCase();

  const effectiveBackend = instanceBackend ?? declaredBackend;
  const effectiveVersion =
    instanceVersion ?? (backendMatchesDeclaration ? declaredVersion : null);
  const effectiveImage = backendMatchesDeclaration ? declaredImage : null;

  // A Router inheriting the upper-level image runs a router executable inside
  // that image rather than acting as a standalone engine, so label it as
  // Router (<effective image or backend/version>).
  if (instance.role === 'router' && !independentRole) {
    const inherited =
      effectiveImage ??
      [effectiveBackend, effectiveVersion].filter(Boolean).join(' ');
    return inherited ? `Router (${inherited})` : 'Router';
  }

  if (effectiveImage) {
    return effectiveBackend
      ? `${effectiveBackend} (${effectiveImage})`
      : effectiveImage;
  }

  return [effectiveBackend, effectiveVersion].filter(Boolean).join(' ') || '—';
};
