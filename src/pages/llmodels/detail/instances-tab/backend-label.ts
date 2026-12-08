import type { ListItem, ModelInstanceListItem } from '../../config/types';

type InstanceBackendSource = Pick<
  ModelInstanceListItem,
  'role' | 'backend' | 'backend_version' | 'image_name' | 'pd_revision_id'
>;

type ModelBackendSource = Pick<
  ListItem,
  'backend' | 'backend_version' | 'image_name' | 'roles'
>;

export interface InstanceBackendDisplay {
  label: string;
  launchImage: string | null;
}

const nonEmpty = (value?: string | null): string | null => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

/**
 * Resolve the primary backend label and optional worker-reported launch image
 * for an instance row on the model detail page.
 */
export const instanceBackendDisplay = (
  instance: Partial<InstanceBackendSource>,
  model?: Partial<ModelBackendSource> | null
): InstanceBackendDisplay => {
  const role = instance.role
    ? model?.roles?.find((item) => item.name === instance.role)
    : undefined;
  const roleBackend = nonEmpty(role?.backend);
  const isKVConductor = instance.role === 'kv-conductor';
  const independentRole = isKVConductor || roleBackend !== null;

  // Match the server's role_backend_field rule: a role that sets its own
  // backend (or kv-conductor, which never runs the parent LLM engine) owns
  // version and image independently instead of inheriting from the parent
  // deployment.
  const declaredBackend = isKVConductor
    ? roleBackend
    : (roleBackend ?? nonEmpty(model?.backend));
  const declaredVersion = independentRole
    ? nonEmpty(role?.backend_version)
    : (nonEmpty(role?.backend_version) ?? nonEmpty(model?.backend_version));
  const declaredImage = independentRole
    ? nonEmpty(role?.image_name)
    : (nonEmpty(role?.image_name) ?? nonEmpty(model?.image_name));

  const instanceBackend = nonEmpty(instance.backend);
  const instanceVersion = nonEmpty(instance.backend_version);
  const launchImage = nonEmpty(instance.image_name);
  const boundRevisionRouter =
    instance.role === 'router' &&
    instance.pd_revision_id != null &&
    Boolean(instanceBackend || instanceVersion);
  const backendMatchesDeclaration =
    !instanceBackend ||
    !declaredBackend ||
    instanceBackend.toLowerCase() === declaredBackend.toLowerCase();

  const effectiveBackend = instanceBackend ?? declaredBackend;
  const effectiveVersion =
    instanceVersion ?? (backendMatchesDeclaration ? declaredVersion : null);
  const effectiveImage = backendMatchesDeclaration ? declaredImage : null;
  const backendAndVersion = [effectiveBackend, effectiveVersion]
    .filter(Boolean)
    .join(' ');

  // A running Router bound to a PD revision reports its own backend/version
  // regardless of subsequent edits to the model's router role declaration.
  if (boundRevisionRouter) {
    return {
      label: backendAndVersion ? `Router (${backendAndVersion})` : 'Router',
      launchImage
    };
  }

  // A Router inheriting the upper-level image runs a router executable inside
  // that image rather than acting as a standalone engine, so label it as
  // Router (<effective image or backend/version>).
  if (instance.role === 'router' && !independentRole) {
    const inherited = launchImage
      ? backendAndVersion
      : (effectiveImage ?? backendAndVersion);
    return {
      label: inherited ? `Router (${inherited})` : 'Router',
      launchImage
    };
  }

  if (launchImage) {
    return {
      label: backendAndVersion || '—',
      launchImage
    };
  }

  if (effectiveImage) {
    return {
      label: effectiveBackend
        ? `${effectiveBackend} (${effectiveImage})`
        : effectiveImage,
      launchImage: null
    };
  }

  return {
    label: backendAndVersion || '—',
    launchImage: null
  };
};

/**
 * Format the Inference Backend cell for an instance row on the model detail
 * page, reflecting custom images and inherited router runtimes.
 */
export const instanceBackendLabel = (
  instance: Partial<InstanceBackendSource>,
  model?: Partial<ModelBackendSource> | null
): string => {
  const { label, launchImage } = instanceBackendDisplay(instance, model);
  if (!launchImage) {
    return label;
  }
  const role = instance.role
    ? model?.roles?.find((item) => item.name === instance.role)
    : undefined;
  const independentRole = nonEmpty(role?.backend) !== null;
  if (
    instance.role === 'router' &&
    !independentRole &&
    instance.pd_revision_id == null
  ) {
    return `Router (${launchImage})`;
  }
  if (label === '—') {
    return launchImage;
  }
  if (label === 'Router') {
    return `Router (${launchImage})`;
  }
  return `${label} (${launchImage})`;
};
