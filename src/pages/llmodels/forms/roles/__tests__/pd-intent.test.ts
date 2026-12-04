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
  rolesFormToPayload,
  rolesForTopology,
  rolesSpecToForm,
  syncConductorRole
} from '../transform';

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

test('Conductor round-trips isolated parameters, CPU memory and host selection', () => {
  const [role] = rolesSpecToForm([
    {
      name: 'kv-conductor',
      replicas: 1,
      backend: 'KV Conductor',
      image_name: 'local/conductor:qa',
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
    backend: 'KV Conductor',
    image_name: 'local/conductor:qa',
    backend_parameters: ['--pending-ttl-secs 90'],
    env: { RUST_LOG: 'info' },
    resources: { memory: 2 * 1024 ** 3 },
    worker_selector: { 'worker-name': 'cpu-worker' }
  });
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

test('a selector with null IDs keeps its per-replica GPU count', () => {
  const data = { gpu_selector: { gpu_ids: null, gpus_per_replica: 2 } };
  assert.deepEqual(generateGPUSelector(data, []), data);
  assert.deepEqual(generateGPUIds(data as any).gpu_selector, data.gpu_selector);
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
