import assert from 'node:assert/strict';
import test from 'node:test';
import { generateGPUIds, generateGPUSelector } from '../../../utils';
import {
  isGPUDeploymentRole,
  pdEngineConfigs
} from '../../../utils/pd-role-backends';
import { parameterRows, updateDefaultSuppressions } from '../reseed-injection';
import {
  createDefaultRoles,
  isConductorCustomized,
  rolesFormToPayload,
  rolesForTopology,
  rolesSpecToForm,
  syncConductorRole
} from '../transform';

test('role validation round-trips independently from backend and model defaults', () => {
  const roles = rolesSpecToForm([
    { name: 'prefill', replicas: 1, scheduler_validation: 'strict' },
    { name: 'decode', replicas: 1, scheduler_validation: 'warn' },
    { name: 'router', replicas: 1 }
  ])!;
  for (const scheduler_validation of ['strict', 'warn']) {
    const payload = rolesFormToPayload(roles, { scheduler_validation })!;
    assert.equal(payload[0].scheduler_validation, 'strict');
    assert.equal(payload[1].scheduler_validation, 'warn');
    assert.ok(!Object.hasOwn(payload[2], 'scheduler_validation'));
  }
  roles[0].scheduler_validation = null;
  assert.equal(
    rolesFormToPayload(roles, { scheduler_validation: 'warn' })![0]
      .scheduler_validation,
    null
  );
});

test('editing a prefilled parameter keeps its original position', () => {
  const defaults = ['--kv-transfer-config {"x":1}', '--policy cache_aware'];
  const edited = '--kv-transfer-config {"x":2}';
  assert.deepEqual(parameterRows(defaults, [edited, '--custom 1'], []), [
    edited,
    '--policy cache_aware',
    '--custom 1'
  ]);
  assert.deepEqual(parameterRows(defaults, [], ['--policy']), [defaults[0]]);
});

test('a saved connector opens as one editable row and keeps its wire argv', () => {
  const json = '{"kv_connector":"NixlConnector","kv_role":"kv_producer"}';
  const parameters = ['--kv-transfer-config', json, '--log-level info'];
  const [role] = rolesSpecToForm([
    { name: 'prefill', replicas: 1, backend_parameters: parameters }
  ]);
  assert.deepEqual(role.backend_parameters, [
    `--kv-transfer-config ${json}`,
    '--log-level info'
  ]);
  assert.deepEqual(
    rolesFormToPayload([role])?.[0].backend_parameters,
    parameters
  );
});

test('PD stays the default and changing topology keeps all other role drafts', () => {
  const pd = createDefaultRoles();
  assert.deepEqual(
    pd.map(({ name }) => name),
    ['prefill', 'decode', 'router']
  );
  pd[0].env = { USER: 'saved' };
  const epd = rolesForTopology(pd, 'epd');
  assert.deepEqual(
    epd.map(({ name }) => name),
    ['prefill', 'decode', 'router', 'encoder']
  );
  assert.equal(epd[0], pd[0]);
  assert.deepEqual(rolesForTopology(epd, 'pd'), pd);
  assert.deepEqual(
    pdEngineConfigs(epd, { backend: 'vLLM' }).map(({ name }) => name),
    ['prefill', 'decode', 'encoder']
  );
  assert.equal(isGPUDeploymentRole('kv-conductor'), false);
});

test('Motor KV Events seed one editable CPU role and remove it when disabled', () => {
  const roles = createDefaultRoles();
  roles[2].backend = 'MindIE-Motor';
  const intent = {
    mode: 'vllm-ascend-mooncake',
    features: ['kv_event_routing']
  };
  const withConductor = syncConductorRole(roles, intent);
  assert.deepEqual(
    withConductor.map((role) => role.name),
    ['prefill', 'decode', 'router', 'kv-conductor']
  );
  const conductor = withConductor.at(-1)!;
  assert.deepEqual(conductor.resources, { cpu: 1, memory: 512 * 1024 ** 2 });
  assert.equal(syncConductorRole(withConductor, intent), withConductor);
  assert.deepEqual(
    syncConductorRole(withConductor, { ...intent, features: [] }),
    roles
  );
  assert.deepEqual(
    syncConductorRole(roles, { ...intent, mode: 'vllm-nixl' }),
    roles
  );
});

test('Auto Router ignores a KV Conductor policy even when hidden or reset', () => {
  const disaggregation = {
    mode: 'vllm-ascend-mooncake',
    features: ['kv_event_routing']
  };
  const roles = syncConductorRole(
    createDefaultRoles(),
    disaggregation,
    'MindIE-Motor'
  );
  const conductor = roles.at(-1)!;
  const saved = [{ ...conductor, scheduler_validation: 'warn' as const }];
  const expected = rolesFormToPayload(createDefaultRoles(), { disaggregation });
  assert.deepEqual(
    rolesFormToPayload(roles, { disaggregation }, saved),
    expected
  );
  for (const mode of ['strict', 'warn', null] as const) {
    conductor.scheduler_validation = mode;
    assert.deepEqual(rolesFormToPayload(roles, { disaggregation }), expected);
    assert.ok(
      !Object.hasOwn(rolesSpecToForm(roles).at(-1)!, 'scheduler_validation')
    );
  }
});

test('Auto Router only pins Motor for actual Conductor overrides', () => {
  const disaggregation = {
    mode: 'vllm-ascend-mooncake',
    features: ['kv_event_routing']
  };
  const roles = syncConductorRole(
    createDefaultRoles(),
    disaggregation,
    'MindIE-Motor'
  );
  const conductor = roles.at(-1)!;
  Object.assign(conductor, {
    image_name: '  ',
    run_command: '  ',
    backend_parameters: ['--default', ' '],
    env: { AUTO: '1' },
    __injected: { params: ['--default'], env: { AUTO: '1' } }
  });
  assert.deepEqual(
    rolesFormToPayload(roles, { disaggregation }),
    rolesFormToPayload(createDefaultRoles(), { disaggregation })
  );
  conductor.scheduler_validation = 'warn';
  conductor.env = { AUTO: '2' };
  const draft = rolesFormToPayload(roles, { disaggregation })!;
  assert.equal(
    draft.find(({ name }) => name === 'router')?.backend,
    'MindIE-Motor'
  );
  assert.deepEqual(
    draft.find(({ name }) => name === 'kv-conductor'),
    {
      name: 'kv-conductor',
      replicas: 1,
      env: { AUTO: '2' }
    }
  );
});

test('managed Motor synthesizes default Conductor unless explicitly saved', () => {
  const disaggregation = {
    mode: 'vllm-ascend-mooncake',
    features: ['kv_event_routing']
  };
  const saved = rolesSpecToForm([
    { name: 'prefill', replicas: 1 },
    { name: 'decode', replicas: 1 },
    { name: 'router', backend: 'MindIE-Motor', replicas: 1 }
  ]);
  const roles = syncConductorRole(saved, disaggregation);
  const expected = rolesFormToPayload(saved, { disaggregation });
  assert.deepEqual(rolesFormToPayload(roles, { disaggregation }), expected);
  assert.deepEqual(
    rolesFormToPayload(roles, { disaggregation }, saved),
    expected
  );
  roles.at(-1)!.scheduler_validation = 'strict';
  assert.deepEqual(
    rolesFormToPayload(roles, { disaggregation }, roles)?.at(-1),
    {
      name: 'kv-conductor',
      replicas: 1
    }
  );
  assert.deepEqual(
    rolesFormToPayload(roles, { disaggregation: { mode: 'custom' } })?.at(-1),
    {
      name: 'kv-conductor',
      replicas: 1
    }
  );
});

test('Conductor round-trips isolated parameters, CPU memory, host selection, and omits backend/backend_version', () => {
  const [role] = rolesSpecToForm([
    {
      name: 'kv-conductor',
      replicas: 1,
      backend: 'KV Conductor',
      backend_version: '0.1.0',
      image_name: 'local/conductor:qa',
      run_command: '--port {{port}}',
      backend_parameters: ['--pending-ttl-secs 90'],
      env: { RUST_LOG: 'info' },
      resources: { cpu: 1, memory: 2 * 1024 ** 3 },
      worker_selector: { 'worker-name': 'cpu-worker' }
    }
  ]);
  const [payload] = rolesFormToPayload([role], {
    env: { RUST_LOG: 'info' },
    backend_parameters: ['--pending-ttl-secs 90']
  })!;
  assert.equal((role as { scheduleType?: string }).scheduleType, 'manual');
  assert.deepEqual(payload, {
    name: 'kv-conductor',
    replicas: 1,
    image_name: 'local/conductor:qa',
    run_command: '--port {{port}}',
    backend_parameters: ['--pending-ttl-secs 90'],
    env: { RUST_LOG: 'info' },
    resources: { memory: 2 * 1024 ** 3 },
    worker_selector: { 'worker-name': 'cpu-worker' }
  });
  assert.equal('backend' in payload, false);
  assert.equal('backend_version' in payload, false);
  assert.equal(
    isConductorCustomized({
      name: 'kv-conductor',
      replicas: 1,
      backend: 'KV Conductor',
      backend_version: '0.1.0'
    }),
    false
  );
  assert.equal(
    isConductorCustomized({
      name: 'kv-conductor',
      replicas: 1,
      image_name: 'local/conductor:qa'
    }),
    true
  );
});

test('optional defaults are suppressed by canonical flag or env key and survive form round trips', () => {
  assert.deepEqual(
    updateDefaultSuppressions(['--policy=rr'], ['--policy=rr'], [], [], true),
    ['--policy']
  );
  assert.deepEqual(
    updateDefaultSuppressions(
      ['--policy rr'],
      [],
      ['--policy cache'],
      ['--policy'],
      true
    ),
    []
  );
  assert.deepEqual(
    updateDefaultSuppressions(
      ['OPTIONAL_ENV'],
      ['OPTIONAL_ENV', 'REQUIRED'],
      [],
      [],
      false
    ),
    ['OPTIONAL_ENV']
  );
  const default_suppressions = {
    backend_parameters: ['--policy'],
    env: ['OPTIONAL_ENV']
  };
  const [role] = rolesSpecToForm([
    { name: 'router', replicas: 1, default_suppressions }
  ]);
  assert.deepEqual(
    rolesFormToPayload([role])?.[0].default_suppressions,
    default_suppressions
  );
});

test('a role speculative decoding override persists including disabled versus inherit', () => {
  const role = {
    name: 'prefill',
    replicas: 1,
    speculative_config: { enabled: false }
  };
  assert.deepEqual(
    rolesFormToPayload(rolesSpecToForm([role]))?.[0].speculative_config,
    { enabled: false }
  );
  assert.equal(
    rolesFormToPayload(rolesSpecToForm([{ name: 'decode', replicas: 1 }]))?.[0]
      .speculative_config,
    undefined
  );
});

test('role edits keep independent draft settings and strip inactive algorithm fields', () => {
  const common = { enabled: true, num_draft_tokens: 4 };
  const ngram = { ngram_min_match_length: 1, ngram_max_match_length: 10 };
  const eagle = { ...common, algorithm: 'eagle3', draft_model: 'draft' };
  const roles = rolesSpecToForm([
    {
      name: 'prefill',
      replicas: 1,
      speculative_config: { ...eagle, ...ngram }
    },
    {
      name: 'decode',
      replicas: 1,
      speculative_config: { ...eagle, ...ngram }
    }
  ]);
  roles[1].speculative_config!.algorithm = 'mtp';
  roles[0].replicas = 2;
  const settings = () =>
    rolesFormToPayload(roles)?.map((role) => role.speculative_config);
  assert.deepEqual(settings(), [eagle, { ...common, algorithm: 'mtp' }]);

  roles[1].speculative_config!.algorithm = 'ngram';
  assert.deepEqual(settings(), [
    eagle,
    { ...common, ...ngram, algorithm: 'ngram' }
  ]);
  roles[1].speculative_config!.enabled = false;
  assert.deepEqual(settings(), [eagle, { enabled: false }]);
});

test('role recipes keep draft models for custom and inferred algorithms', () => {
  for (const algorithm of ['dflash', 'dspark', undefined]) {
    const config = {
      enabled: true,
      algorithm,
      draft_model: 'org/Draft'
    };
    const roles = rolesSpecToForm([
      { name: 'decode', replicas: 1, speculative_config: config }
    ]);
    assert.deepEqual(rolesFormToPayload(roles)?.[0].speculative_config, config);
    roles[0].speculative_config!.algorithm = 'qwen3_5_mtp';
    assert.equal(
      rolesFormToPayload(roles)?.[0].speculative_config?.draft_model,
      undefined
    );
  }
});

test('an unrelated edit keeps an external MTP draft saved through the API', () => {
  const config = {
    enabled: true,
    algorithm: 'mtp',
    draft_model: 'org/mtp-head'
  };
  const roles = rolesSpecToForm([
    { name: 'decode', replicas: 1, speculative_config: config }
  ]);
  roles[0].replicas = 2;
  assert.deepEqual(rolesFormToPayload(roles)?.[0].speculative_config, config);
});

test('empty role settings inherit while explicit disable overrides model speculation', () => {
  const model = { speculative_config: { enabled: true, algorithm: 'mtp' } };
  for (const speculative_config of [
    null,
    {},
    { enabled: undefined },
    { algorithm: '' },
    { enabled: undefined, draft_model: '' }
  ]) {
    const roles = rolesSpecToForm([
      { name: 'encoder', replicas: 1 },
      { name: 'prefill', replicas: 1, speculative_config },
      { name: 'decode', replicas: 1, speculative_config: { enabled: false } }
    ]);
    assert.deepEqual(
      rolesFormToPayload(roles, model)?.map((role) => role.speculative_config),
      [{ enabled: false }, null, { enabled: false }]
    );
  }
});

test('a selector without GPU IDs does not crash and normalizes to automatic scheduling', () => {
  for (const gpu_ids of [null, []]) {
    const data = { gpu_selector: { gpu_ids, gpus_per_replica: 8 } };
    assert.deepEqual(generateGPUSelector(data, []), { gpu_selector: null });
    assert.equal(generateGPUIds(data as any).gpu_selector, null);

    const [role] = rolesSpecToForm([
      { name: 'prefill', replicas: 1, gpu_selector: data.gpu_selector as any }
    ]);
    assert.equal((role as any).scheduleType, 'auto');
    assert.equal(role.gpu_selector, null);
    assert.equal(rolesFormToPayload([role])?.[0].gpu_selector, null);
  }
});

test('saving a role before GPU inventory loads keeps its flat GPU IDs', () => {
  const gpu_selector = {
    gpu_ids: ['worker-a:gpu:0', 'worker-b:gpu:1'],
    gpus_per_replica: 2
  };
  const roles = rolesSpecToForm(
    [{ name: 'prefill', replicas: 1, gpu_selector }],
    []
  );
  assert.deepEqual(rolesFormToPayload(roles)?.[0].gpu_selector, gpu_selector);
});

test('Auto router omits uncustomized kv-conductor, pins MindIE-Motor when customized, and non-Motor strips it', () => {
  const intent = {
    mode: 'vllm-ascend-mooncake',
    features: ['kv_event_routing']
  };
  const autoRoles = createDefaultRoles();
  const autoWithConductor = syncConductorRole(
    autoRoles,
    intent,
    'MindIE-Motor'
  );
  assert.ok(autoWithConductor.some(({ name }) => name === 'kv-conductor'));

  // Uncustomized kv-conductor with Auto router is omitted from outgoing payload.
  const autoPayload = rolesFormToPayload(autoWithConductor, {
    disaggregation: intent
  })!;
  assert.equal(
    autoPayload.some(({ name }) => name === 'kv-conductor'),
    false
  );
  assert.equal(
    autoPayload.find(({ name }) => name === 'router')?.backend,
    null
  );

  // Transient preview absence keeps the open kv-conductor tab without oscillating,
  // while resolving to a non-Motor router drops it.
  assert.equal(
    syncConductorRole(autoWithConductor, intent, undefined).some(
      ({ name }) => name === 'kv-conductor'
    ),
    true
  );
  assert.equal(
    syncConductorRole(autoWithConductor, intent, 'vLLM Router').some(
      ({ name }) => name === 'kv-conductor'
    ),
    false
  );

  // Customizing kv-conductor under Auto router includes it and pins MindIE-Motor.
  const customized = autoWithConductor.map((role) =>
    role.name === 'kv-conductor'
      ? { ...role, worker_selector: { zone: 'rack-a' } }
      : role
  );
  const customPayload = rolesFormToPayload(customized, {
    disaggregation: intent
  })!;
  assert.equal(
    customPayload.find(({ name }) => name === 'router')?.backend,
    'MindIE-Motor'
  );
  assert.deepEqual(
    customPayload.find(({ name }) => name === 'kv-conductor')?.worker_selector,
    { zone: 'rack-a' }
  );

  // Preview failure keeps a customized kv-conductor draft.
  assert.equal(
    syncConductorRole(customized, intent, undefined).some(
      ({ name }) => name === 'kv-conductor'
    ),
    true
  );

  // Explicit non-Motor router strips kv-conductor from both sync and payload.
  const vllmRouterRoles = customized.map((role) =>
    role.name === 'router' ? { ...role, backend: 'vLLM Router' } : role
  );
  assert.equal(
    syncConductorRole(vllmRouterRoles, intent, 'MindIE-Motor').some(
      ({ name }) => name === 'kv-conductor'
    ),
    false
  );
  assert.equal(
    rolesFormToPayload(vllmRouterRoles, { disaggregation: intent })!.some(
      ({ name }) => name === 'kv-conductor'
    ),
    false
  );
});

test('split-argv backend_parameters stay paired in rolesSpecToForm and parameterRows', () => {
  const [role] = rolesSpecToForm([
    { name: 'prefill', replicas: 1, backend_parameters: ['--block-size', '64'] }
  ]);
  assert.deepEqual(role.backend_parameters, ['--block-size 64']);
  assert.deepEqual(
    parameterRows(
      ['--block-size', '32', '--policy', 'rr'],
      ['--block-size', '64'],
      []
    ),
    ['--block-size 64', '--policy rr']
  );
  assert.deepEqual(
    parameterRows(['--policy rr'], ['--custom 1', '', '-'], []),
    ['--policy rr', '--custom 1', '', '-']
  );
});

test('empty default_suppressions are omitted from role payloads', () => {
  const emptySuppressions = { backend_parameters: [], env: [] };
  const payload = rolesFormToPayload(
    rolesSpecToForm([
      { name: 'router', replicas: 1, default_suppressions: emptySuppressions },
      {
        name: 'kv-conductor',
        replicas: 1,
        image_name: 'local/conductor:qa',
        default_suppressions: emptySuppressions
      }
    ])
  )!;
  assert.equal(payload[0].default_suppressions, undefined);
  assert.equal(payload[1].default_suppressions, undefined);
});

test('custom transport mode enables kv-conductor only when Router is MindIE-Motor and strips it when switched back to Custom', () => {
  const customIntent = { mode: 'custom' };
  const baseRoles = createDefaultRoles();

  // Default or Custom router in custom transport mode has no kv-conductor.
  assert.equal(
    syncConductorRole(baseRoles, customIntent).some(
      ({ name }) => name === 'kv-conductor'
    ),
    false
  );
  const customRouterRoles = baseRoles.map((role) =>
    role.name === 'router'
      ? {
          ...role,
          backend: 'Custom',
          image_name: 'my/router:1',
          run_command: 'router --port {{port}}',
          overrides: { ...role.overrides, backend: true }
        }
      : role
  );
  assert.equal(
    syncConductorRole(customRouterRoles, customIntent).some(
      ({ name }) => name === 'kv-conductor'
    ),
    false
  );

  // Switching Router to MindIE-Motor seeds kv-conductor.
  const motorRoles = baseRoles.map((role) =>
    role.name === 'router'
      ? {
          ...role,
          backend: 'MindIE-Motor',
          image_name: 'my/mindie-motor:3.3.0',
          overrides: { ...role.overrides, backend: true }
        }
      : role
  );
  const withConductor = syncConductorRole(motorRoles, customIntent);
  assert.deepEqual(
    withConductor.map(({ name }) => name),
    ['prefill', 'decode', 'router', 'kv-conductor']
  );

  // Both uncustomized (auto-inheriting) and customized kv-conductor serialize under custom + MindIE-Motor.
  const autoPayload = rolesFormToPayload(withConductor, {
    disaggregation: customIntent
  })!;
  assert.ok(autoPayload.some(({ name }) => name === 'kv-conductor'));
  assert.equal(
    autoPayload.find(({ name }) => name === 'router')?.backend,
    'MindIE-Motor'
  );
  assert.equal(
    autoPayload.find(({ name }) => name === 'router')?.image_name,
    'my/mindie-motor:3.3.0'
  );

  const customizedConductor = withConductor.map((role) =>
    role.name === 'kv-conductor'
      ? {
          ...role,
          image_name: '  my/conductor:custom  ',
          run_command: 'python3 -m conductor --port {{port}}'
        }
      : role
  );
  const customConductorPayload = rolesFormToPayload(customizedConductor, {
    disaggregation: customIntent
  })!;
  assert.deepEqual(
    customConductorPayload.find(({ name }) => name === 'kv-conductor'),
    {
      name: 'kv-conductor',
      replicas: 1,
      image_name: 'my/conductor:custom',
      run_command: 'python3 -m conductor --port {{port}}'
    }
  );

  // Switching Router back to Custom strips kv-conductor in both sync and payload.
  const switchedBack = customizedConductor.map((role) =>
    role.name === 'router' ? { ...role, backend: 'Custom' } : role
  );
  assert.equal(
    syncConductorRole(switchedBack, customIntent).some(
      ({ name }) => name === 'kv-conductor'
    ),
    false
  );
  assert.equal(
    rolesFormToPayload(switchedBack, { disaggregation: customIntent })!.some(
      ({ name }) => name === 'kv-conductor'
    ),
    false
  );
});

test('custom Router image preserves concrete backend and optional run_command while clearing backend_version', () => {
  const roles = createDefaultRoles().map((role) =>
    role.name === 'router'
      ? {
          ...role,
          backend: 'SGLang Model Gateway',
          backend_version: '0.3.2',
          image_name: '  registry.local/sglang-gateway:dev  ',
          run_command: '   ',
          overrides: { ...role.overrides, backend: true }
        }
      : role
  );
  const payload = rolesFormToPayload(roles, {
    disaggregation: { mode: 'sglang-mooncake' }
  })!;
  const router = payload.find(({ name }) => name === 'router')!;
  assert.equal(router.backend, 'SGLang Model Gateway');
  assert.equal(router.image_name, 'registry.local/sglang-gateway:dev');
  assert.equal(router.backend_version, null);
  assert.equal(router.run_command, null);
});
