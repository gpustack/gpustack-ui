import assert from 'node:assert/strict';
import test from 'node:test';
import { canSaveRecipeRoles, pdChoices, type PDCatalog } from '../pd-options';

const base = {
  mode: 'vllm-ascend-mooncake',
  engine: ['vLLM'],
  hardware: ['ascend'],
  router: 'vLLM Router',
  default: true,
  features: { kv_event_routing: {} }
};
const catalog: PDCatalog = [
  { ...base, topology: 'pd' },
  { ...base, topology: 'pd', router: 'MindIE-Motor', default: false },
  { ...base, topology: 'epd', features: {} },
  { ...base, mode: 'custom', topology: 'pd', hardware: [], engine: [] }
];

test('the editor obtains mode, router and feature combinations from the deployment catalog', () => {
  const values = {
    backend: 'vLLM',
    pd_mode: base.mode,
    hardware_mode: 'card',
    vendor: 'ascend'
  } as const;
  const pd = pdChoices(catalog, values);
  assert.deepEqual(
    pd.modes.map((m) => m.value),
    [base.mode]
  );
  assert.deepEqual(
    pd.routers.map((r) => r.value),
    ['vLLM Router', 'MindIE-Motor']
  );
  assert.deepEqual(pd.features, ['kv_event_routing']);
  const epd = pdChoices(catalog, {
    ...values,
    pd_options: { topology: 'epd' }
  });
  assert.deepEqual(
    epd.routers.map((r) => r.value),
    ['vLLM Router']
  );
  assert.deepEqual(epd.features, []);
  assert.deepEqual(
    pdChoices(catalog, { ...values, vendor: 'nvidia' }).modes,
    []
  );
  assert.deepEqual(
    pdChoices(catalog, { ...values, backend: 'SGLang' }).modes,
    []
  );
});

test('Save as Recipe supports E/P/D and managed services without mixing engine families', () => {
  const roles = ['encoder', 'prefill', 'decode'].map((name) => ({
    name,
    backend: 'vLLM'
  }));
  assert.equal(canSaveRecipeRoles('vLLM', roles), true);
  assert.equal(canSaveRecipeRoles('SGLang', roles), false);
  assert.equal(
    canSaveRecipeRoles('vLLM', [
      { name: 'prefill' },
      { name: 'decode' },
      { name: 'router', backend: 'MindIE-Motor' },
      { name: 'kv-conductor' }
    ]),
    true
  );
});

test('managed SGLang transports support local cache with no version hint', () => {
  for (const mode of ['sglang-mooncake', 'sglang-nixl']) {
    for (const topology of ['pd', 'epd'] as const) {
      const item = {
        ...base,
        mode,
        topology,
        engine: ['SGLang'],
        router: 'SGLang Model Gateway',
        hardware: ['nvidia']
      };
      const values = {
        backend: 'SGLang',
        pd_mode: mode,
        pd_options: { topology }
      };
      assert.equal(pdChoices([item], values).localCache, true);
      assert.equal(
        pdChoices([item], { ...values, pd_mode: 'custom' }).localCache,
        false
      );
    }
  }
});
