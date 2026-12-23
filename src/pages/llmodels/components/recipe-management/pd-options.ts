import type { queryPDRecipes } from '../../apis/pd-deployments';
import type { RoleSpec } from '../../config/types';
import type { VariantFormValues } from './custom-recipe';

export type PDCatalog = Awaited<ReturnType<typeof queryPDRecipes>>['items'];

// Use the same combinations as deployment preview. A transport may offer
// different routers and features for each topology.
export const pdChoices = (
  catalog: PDCatalog,
  values: Partial<VariantFormValues>
) => {
  const topology = values.pd_options?.topology || 'pd';
  const vendor =
    values.hardware_mode === 'card' ? values.vendor : values.pd_options?.vendor;
  const available = catalog.filter(
    (item) =>
      item.mode !== 'custom' &&
      (!item.engine.length || item.engine.includes(values.backend || '')) &&
      (!vendor || !item.hardware.length || item.hardware.includes(vendor))
  );
  const entries = available.filter((item) => item.topology === topology);
  const modes = [
    ...new Map(
      entries.map(({ mode, display_name }) => [
        mode,
        { value: mode, label: display_name || mode }
      ])
    ).values()
  ];
  const matches = entries.filter((item) => item.mode === values.pd_mode);
  const router = values.router?.backend;
  const selected = matches.find((item) =>
    router ? item.router === router : item.default
  );
  const features = selected?.revisions?.length
    ? selected.revisions
        .filter((r) => r.status === 'active' && r.auto_select !== false)
        .map((r) => r.features)
    : [selected?.features];
  return {
    modes,
    routers: matches.map(({ router }) => ({ value: router, label: router })),
    defaultRouter: matches.find((r) => r.default)?.router,
    epd: available.some((item) => item.topology === 'epd'),
    features: [...new Set(features.flatMap((f) => Object.keys(f || {})))],
    localCache: available.some(
      (item) =>
        item.mode === values.pd_mode &&
        item.default &&
        item.mode_spec?.in_process_cache_versions
    ),
    recompute: Object.values(selected?.mode_spec?.roles || {}).some(
      (role) => role.connector?.kv_load_failure_policy != null
    )
  };
};

// The recipe can override engine versions, but it has a single engine family.
export const canSaveRecipeRoles = (
  backend: string,
  roles?: Pick<RoleSpec, 'name' | 'backend'>[] | null
) =>
  !roles?.some(
    (role) =>
      role.name !== 'router' &&
      role.name !== 'kv-conductor' &&
      !!role.backend &&
      role.backend !== backend
  );
