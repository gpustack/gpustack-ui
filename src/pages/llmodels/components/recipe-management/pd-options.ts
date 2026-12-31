import type { FormInstance } from 'antd';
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
    // The optional in-process version range is advisory for managed modes.
    localCache: Boolean(selected),
    recompute: Object.values(selected?.mode_spec?.roles || {}).some(
      (role) => role.connector?.kv_load_failure_policy != null
    )
  };
};

// A programmatic field reset does not fire onValuesChange. Recompute choices
// after each fallback before reconciling the fields that depend on it.
export const syncPDFields = (
  form: FormInstance<VariantFormValues>,
  catalog: PDCatalog,
  changed: Partial<VariantFormValues>
) => {
  const backendChanged = 'backend' in changed;
  const modeChanged = 'pd_mode' in changed;
  const routerChanged = changed.router && 'backend' in changed.router;
  const hardwareChanged = 'vendor' in changed || 'hardware_mode' in changed;
  const topologyChanged = !!changed.pd_options?.topology;
  const routingChanged =
    backendChanged || modeChanged || routerChanged || topologyChanged;
  if (!routingChanged && !hardwareChanged) return;
  if (backendChanged || hardwareChanged) {
    form.setFieldValue(['pd_options', 'vendor'], undefined);
  }
  if (backendChanged) {
    for (const name of ['encoder', 'prefill', 'decode'] as const) {
      for (const field of [
        'backend',
        'backend_version',
        'image_name',
        'run_command',
        'default_suppressions'
      ] as const) {
        form.setFieldValue([name, field], undefined);
      }
    }
  }
  const options = () => pdChoices(catalog, form.getFieldsValue(true));
  let choices = options();
  const fallbackToPD =
    catalog.length > 0 &&
    !choices.epd &&
    form.getFieldValue(['pd_options', 'topology']) === 'epd';
  if (routingChanged || fallbackToPD) {
    form.setFieldValue(['router', 'backend_version'], undefined);
    form.setFieldValue(['router', 'image_name'], undefined);
    form.setFieldValue(['router', 'run_command'], undefined);
    form.setFieldValue(['router', 'default_suppressions'], undefined);
    form.setFieldValue('kv-conductor', undefined);
  }
  if (!catalog.length) return;
  if (fallbackToPD) {
    form.setFieldValue(['pd_options', 'topology'], 'pd');
    form.setFieldValue('encoder', undefined);
    choices = options();
  }
  if (!choices.modes.some((m) => m.value === form.getFieldValue('pd_mode'))) {
    form.setFieldValue('pd_mode', undefined);
    choices = options();
  }
  const router = form.getFieldValue(['router', 'backend']);
  if (
    !choices.routers.length ||
    (router && !choices.routers.some((r) => r.value === router))
  ) {
    form.setFieldValue('router', { backend_parameters: [], env: {} });
    form.setFieldValue('kv-conductor', undefined);
    choices = options();
  }
  const features = form.getFieldValue(['pd_options', 'features']) || [];
  form.setFieldValue(
    ['pd_options', 'features'],
    features.filter((f: string) => choices.features.includes(f))
  );
  if (!choices.localCache) {
    form.setFieldValue(['prefill', 'extended_kv_cache'], undefined);
    form.setFieldValue(['decode', 'extended_kv_cache'], undefined);
  }
  if (!choices.recompute)
    form.setFieldValue(['pd_options', 'kv_load_failure_policy'], undefined);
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
