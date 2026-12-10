import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';

const dom = new JSDOM(
  '<!doctype html><html><body><div id="root"></div></body></html>'
);
Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  IS_REACT_ACT_ENVIRONMENT: true
});
after(() => dom.window.close());

let tenant = 'org-1';
const current = {
  id: 11,
  name: 'qwen',
  source: 'huggingface',
  huggingface_repo_id: 'Qwen/Qwen3-0.6B',
  cluster_id: 9,
  owner_principal_id: 42,
  updated_at: 'expected',
  replicas: 0,
  env: { HF_TOKEN: 'unchanged-token' },
  role_status: { prefill: { ready: 0 } }
};
let currentPD: Record<string, unknown> | undefined;
const commitContext = {
  expected_saved_revision: 4,
  expected_running_revision: 3,
  expected_target_revision: null
};
const resolution = {
  status: 'satisfied',
  can_commit: true,
  plan: { roles: {} },
  commit_context: commitContext,
  preview_token: 'reviewed-token'
};
const request = mock.fn(async (path: string, options?: any) => {
  if (path === '/model-evaluations')
    return evaluationsModelSpec(options.data, {
      signal: options.signal,
      skipErrorHandler: options.skipErrorHandler
    });
  if (path === '/pd-deployments/resolve') return resolution;
  return { ...current, ...currentPD };
});
const evaluationsModelSpec = mock.fn(
  async (_data: unknown, _options: unknown) => ({
    results: [{ compatible: true }]
  })
);
const moduleUrl = (path: string) => new URL(path, import.meta.url).href;
mock.module(moduleUrl('../../../pages/llmodels/forms/pd-preview-result.tsx'), {
  defaultExport: () => null
});
mock.module(moduleUrl('../../../pages/llmodels/model-changes.ts'), {
  namedExports: { modelTenantKey: () => tenant }
});
mock.module(moduleUrl('../../../atoms/settings.ts'), {
  namedExports: { userSettingsHelperAtom: null }
});
mock.module('@umijs/max', {
  namedExports: {
    request,
    useIntl: () => ({ formatMessage: ({ id }: { id: string }) => id })
  }
});
mock.module('jotai', {
  namedExports: { useAtomValue: () => ({ isDarkTheme: false }) }
});
mock.module('@gpustack/core-ui/json-editor', {
  namedExports: { JsonEditor: () => null }
});
mock.module('antd', {
  namedExports: {
    Button: () => null,
    Flex: () => null,
    Typography: { Text: () => null }
  }
});
mock.module(moduleUrl('../action-summary.tsx'), {
  namedExports: {
    ActionCode: () => null,
    ActionDetails: () => null,
    ActionNotice: () => null
  }
});

const {
  deployEditableConfig,
  displayConfig,
  editedModelAction,
  evaluateActionConfig,
  evaluateDeployment,
  evaluateModelAction,
  parseActionConfig,
  redactActionConfig
} = await import('../action-edit.ts');
const { useActionEditor } = await import('../action-editor.tsx');
const {
  applyModelAction,
  deployAssistantModel,
  isStaleModelAction,
  PDReviewRequired,
  restartSavedModel,
  resumeSavedModel,
  retrySavedModelRestart,
  StaleModelAction
} = await import('../model-action.ts');

test('preserves credentials and lets unmasked configuration be edited', () => {
  const original = {
    name: 'qwen',
    cluster_id: 9,
    backend_version: '0.8.1',
    backend_parameters: ['--max-model-len=8192'],
    env: {
      CUDA_VISIBLE_DEVICES: '0',
      NCCL_P2P_DISABLE: '1',
      HF_TOKEN: 'unchanged-token'
    },
    roles: [
      {
        name: 'prefill',
        replicas: 1,
        gpu_selector: { label_selector: { pool: 'fast' }, gpus_per_replica: 2 }
      },
      { name: 'decode', replicas: 1, env: { TOKEN: 'decode-token' } }
    ]
  };
  const config = deployEditableConfig(original);
  const view = redactActionConfig(config) as typeof original;
  assert.equal(view.backend_version, '0.8.1');
  assert.deepEqual(view.backend_parameters, ['--max-model-len=8192']);
  assert.doesNotMatch(JSON.stringify(view), /unchanged-token|decode-token/);

  const draft = {
    ...view,
    backend_parameters: ['--max-model-len=16384'],
    roles: [
      {
        ...view.roles[0],
        replicas: 2,
        gpu_selector: { ...view.roles[0].gpu_selector, gpus_per_replica: 1 }
      },
      view.roles[1]
    ]
  };
  const applied = parseActionConfig(config, JSON.stringify(draft), true);
  assert.deepEqual(applied.backend_parameters, ['--max-model-len=16384']);
  assert.ok(Array.isArray(applied.roles));
  assert.equal(applied.roles[0].replicas, 2);
  assert.deepEqual(applied.roles[0].gpu_selector, {
    label_selector: { pool: 'fast' },
    gpus_per_replica: 1
  });
  assert.deepEqual(applied.env, original.env);
  assert.deepEqual(applied.roles[1].env, original.roles[1].env);
  for (const bad of [
    { ...draft, cluster_id: 10 },
    { ...draft, model_id: 1 },
    { ...draft, env: { ...view.env, HF_TOKEN: 'replacement' } },
    { ...draft, backend_parameters: ['--api-key=new-token'] },
    { ...draft, roles: [{ ...view.roles[0], name: 'router' }, view.roles[1]] },
    { ...draft, roles: [view.roles[0], { ...view.roles[1], env: {} }] }
  ]) {
    assert.throws(
      () => parseActionConfig(config, JSON.stringify(bad), true),
      /editLockedField|editInvalidField/
    );
  }
});

const action = {
  type: 'update_model' as const,
  model_id: 11,
  model_name: 'qwen',
  expected_updated_at: 'expected',
  patch: {
    backend_parameters: ['--max-model-len=8192'],
    env: { HF_TOKEN: 'unchanged-token' }
  },
  before: { backend_parameters: ['--max-model-len=4096'], replicas: 0 },
  after: {
    backend_parameters: ['--max-model-len=8192'],
    env: { HF_TOKEN: '••••••' }
  },
  changed_fields: ['backend_parameters', 'env'],
  parameter_changes: [
    {
      flag: '--max-model-len',
      before: ['--max-model-len=4096'],
      after: ['--max-model-len=8192']
    }
  ]
};

test('evaluates a replacement and saves the same edited configuration without resuming a paused model', async () => {
  request.mock.resetCalls();
  evaluationsModelSpec.mock.resetCalls();
  const signal = new AbortController().signal;
  const patch = parseActionConfig(
    action.patch,
    JSON.stringify({
      ...redactActionConfig(action.patch),
      backend_parameters: ['--max-model-len=16384']
    }),
    false
  );
  const edited = editedModelAction(action, patch);
  assert.equal(edited.parameter_changes, null);
  assert.deepEqual(edited.after.backend_parameters, ['--max-model-len=16384']);
  assert.deepEqual(edited.after.env, { HF_TOKEN: '••••••' });
  assert.throws(
    () =>
      parseActionConfig(
        action.patch,
        JSON.stringify({
          ...redactActionConfig(action.patch),
          replicas: 1
        }),
        false
      ),
    /editLockedField/
  );

  await evaluateModelAction(edited, signal, tenant);
  const [data, options] = evaluationsModelSpec.mock.calls[0].arguments;
  assert.deepEqual(data, {
    replacement_model_id: 11,
    include_placement: true,
    cluster_id: 9,
    model_specs: [
      {
        name: 'qwen',
        source: 'huggingface',
        huggingface_repo_id: 'Qwen/Qwen3-0.6B',
        backend_parameters: ['--max-model-len=16384'],
        env: { HF_TOKEN: 'unchanged-token' },
        replicas: 0
      }
    ]
  });
  assert.deepEqual(options, { signal, skipErrorHandler: true });
  await applyModelAction(edited, tenant);
  const write = request.mock.calls.find(
    ({ arguments: [, options] }) => options.method === 'PUT'
  )!.arguments[1];
  assert.equal(write.headers['X-GPUStack-Expected-Updated-At'], 'expected');
  assert.equal(write.headers['X-GPUStack-Source'], 'assistant');
  assert.deepEqual(write.data.env, { HF_TOKEN: 'unchanged-token' });
  assert.deepEqual(write.data.backend_parameters, ['--max-model-len=16384']);
  assert.equal(Object.hasOwn(write.data, 'replicas'), false);
  await assert.rejects(
    evaluateModelAction(
      { ...edited, expected_updated_at: 'expired' },
      signal,
      tenant
    ),
    StaleModelAction
  );
  assert.equal(evaluationsModelSpec.mock.calls.length, 1);
});

test('requires a check for the latest valid draft and restores the original on discard', async (t) => {
  const preview = (number: number) => ({
    requested_replicas: number,
    placeable_replicas: number,
    instances: []
  });
  const checks: { number: number; signal: AbortSignal; resolve: () => void }[] =
    [];
  const initial = { number: 1 };
  let editor!: ReturnType<typeof useActionEditor<typeof initial>>;
  const Probe = () => {
    editor = useActionEditor({
      initial,
      config: initial,
      enabled: true,
      parse: JSON.parse,
      initialPlacement: preview(1),
      evaluate: (candidate, signal) =>
        new Promise<{ placement: ReturnType<typeof preview> }>((resolve) =>
          checks.push({
            number: candidate.number,
            signal,
            resolve: () => resolve({ placement: preview(candidate.number) })
          })
        )
    });
    return null;
  };
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => act(async () => root.unmount()));
  await act(async () => root.render(h(Probe)));
  assert.deepEqual(editor.confirmed(), { number: 1 });
  assert.deepEqual(editor.placement, preview(1));
  await act(async () => editor.onChange('{"number":2}'));
  assert.deepEqual(editor.preview, { number: 2 });
  assert.equal(editor.confirmed(), undefined);
  await act(async () => {
    void editor.check();
  });
  assert.equal(editor.checking, true);
  assert.equal(editor.confirmed(), undefined);
  await act(async () => editor.onChange('{"number":'));
  assert.equal(checks[0].signal.aborted, true);
  assert.deepEqual(editor.preview, { number: 2 });
  assert.equal(editor.error?.key, 'editInvalidJson');
  await act(async () => editor.onChange('{"number":3}'));
  await act(async () => {
    void editor.check();
  });
  await act(async () => checks[0].resolve());
  assert.equal(editor.placement, undefined);
  assert.equal(editor.confirmed(), undefined);
  await act(async () => checks[1].resolve());
  assert.deepEqual(editor.confirmed(), { number: 3 });
  assert.deepEqual(editor.placement, preview(3));
  await act(async () => editor.reset());
  assert.deepEqual(editor.placement, preview(1));
  assert.deepEqual(editor.confirmed(), initial);

  await act(async () => editor.onChange('{"number":4}'));
  await act(async () => {
    void editor.check();
  });
  tenant = 'org-2';
  await act(async () => checks[2].resolve());
  assert.equal(editor.confirmed(), undefined);
  tenant = 'org-1';
});

test('a resource refusal keeps editor confirmation unavailable and masks secret text', async () => {
  evaluationsModelSpec.mock.mockImplementationOnce(async () => ({
    results: [
      { compatible: false, scheduling_messages: ['Cannot place private-token'] }
    ]
  }));
  await assert.rejects(
    evaluateActionConfig(
      {
        cluster_id: 9,
        source: 'huggingface',
        env: { HF_TOKEN: 'private-token' }
      },
      new AbortController().signal
    ),
    {
      key: 'editCheckFailed',
      field: 'Cannot place ••••••'
    }
  );
});

test('evaluation errors retain env switches while masking credentials', async () => {
  const detail = 'Requires 24.0 GiB on GPU 1 (false, warning)';
  evaluationsModelSpec.mock.mockImplementationOnce(async () => ({
    results: [
      {
        compatible: false,
        scheduling_messages: [
          detail,
          'hf_secret_123 supersecretvalue edge xyz -1234.50 DISABLED'
        ]
      }
    ]
  }));
  await assert.rejects(
    evaluateActionConfig(
      {
        cluster_id: 9,
        source: 'huggingface',
        env: {
          CUDA_VISIBLE_DEVICES: '0',
          VLLM_USE_V1: '1',
          TOKENIZERS_PARALLELISM: 'false',
          VLLM_LOGGING_LEVEL: 'warning',
          HF_TOKEN: 'hf_secret_123',
          CUSTOM_CRED: 'supersecretvalue'
        },
        required_env: {
          SERVICE_KEY_PRIMARY: 'edge',
          SERVICE_TOKEN: 'xyz',
          SERVICE_THRESHOLD: '-1234.50',
          SERVICE_MODE: 'DISABLED'
        }
      },
      new AbortController().signal
    ),
    {
      key: 'editCheckFailed',
      field: `${detail} •••••• •••••• •••••• xyz -1234.50 DISABLED`
    }
  );
});

test('an unknown initial preflight error cannot be cleared by the editor', async (t) => {
  const initial = { number: 1 };
  const evaluate = mock.fn(async () => undefined);
  let editor!: ReturnType<typeof useActionEditor<typeof initial>>;
  const Probe = () => {
    editor = useActionEditor({
      initial,
      config: initial,
      enabled: true,
      initiallyBlocked: true,
      parse: JSON.parse,
      evaluate
    });
    return null;
  };
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => act(async () => root.unmount()));
  await act(async () => root.render(h(Probe)));
  await act(async () => editor.onChange('{"number":2}'));
  await act(async () => editor.check());
  assert.equal(editor.editable, false);
  assert.equal(evaluate.mock.calls.length, 0);
  assert.equal(editor.confirmed(), undefined);
});

const pdConfig = {
  disaggregation: { mode: 'vllm-nixl', topology: 'pd' },
  roles: [
    {
      name: 'prefill',
      replicas: 1,
      backend_parameters: ['--max-model-len=4096']
    },
    { name: 'decode', replicas: 2 }
  ]
};
const versioned = { ...pdConfig, pd_revision_status: { saved_revision: 4 } };
const pdCalls = (path: string) =>
  request.mock.calls
    .filter(({ arguments: [url] }) => url === path)
    .map(({ arguments: [, options] }) => options);

test('checks an edited versioned role against the sparse save and resumes only on a separate write', async (t) => {
  currentPD = versioned;
  t.after(() => {
    currentPD = undefined;
  });
  request.mock.resetCalls();
  const signal = new AbortController().signal;
  const roles = [
    { ...pdConfig.roles[0], backend_parameters: ['--max-model-len=8192'] },
    pdConfig.roles[1]
  ];
  const edited = editedModelAction(
    {
      ...action,
      resume_replicas: 1,
      execution_changed: false,
      patch: { roles: pdConfig.roles }
    },
    { roles }
  );
  assert.equal(edited.execution_changed, undefined);
  const checked = await evaluateModelAction(edited, signal, tenant);
  const [resolve] = pdCalls('/pd-deployments/resolve');
  assert.equal(resolve.signal, signal);
  assert.equal(resolve.data.model_id, 11);
  assert.equal(resolve.data.deployment.cluster_id, 9);
  assert.deepEqual(resolve.data.deployment.roles, roles);
  assert.equal(Object.hasOwn(resolve.data.deployment, 'replicas'), false);
  assert.equal(Object.hasOwn(resolve.data.deployment, 'role_status'), false);
  assert.equal(
    pdCalls('/model-evaluations')[0].data.model_specs[0].replicas,
    1
  );
  assert.ok(checked?.pdPreview);
  await applyModelAction(edited, tenant, checked.pdPreview);
  const [write] = pdCalls('/models/11').filter(
    ({ method }) => method === 'PUT'
  );
  assert.deepEqual(write.data.roles, roles);
  assert.equal(Object.hasOwn(write.data, 'replicas'), false);
  assert.equal(Object.hasOwn(write.data, 'cluster_id'), false);
  assert.equal(write.headers['X-GPUStack-Expected-Updated-At'], 'expected');
  assert.equal(write.skipErrorHandler, true);
  assert.deepEqual(write.data.pd_plan_commit, {
    ...commitContext,
    preview_token: 'reviewed-token'
  });
  assert.equal(pdCalls('/pd-deployments/resolve').length, 1);
  const changed = editedModelAction(edited, {
    roles: [
      { ...roles[0], backend_parameters: ['--max-model-len=16384'] },
      roles[1]
    ]
  });
  await assert.rejects(
    applyModelAction(changed, tenant, checked.pdPreview),
    PDReviewRequired
  );
  assert.equal(
    pdCalls('/models/11').filter(({ method }) => method === 'PUT').length,
    1
  );
  await resumeSavedModel(
    { ...edited, execution_changed: true },
    { updated_at: 'expected' },
    tenant
  );
  const resume = pdCalls('/models/11').at(-1);
  assert.equal(resume.data.replicas, 1);
  assert.equal(resume.headers['X-GPUStack-Source'], 'assistant');
  assert.equal(Object.hasOwn(resume.data, 'pd_plan_commit'), false);
  assert.equal(Object.hasOwn(resume.data, 'roles'), false);
});

test('edited creation discards expired, blocked or mismatched PD previews without writing', async () => {
  request.mock.resetCalls();
  const config = {
    ...current,
    ...pdConfig,
    disaggregation: { ...pdConfig.disaggregation, topology: 'epd' }
  };
  const signal = new AbortController().signal;
  const { pdPreview } = await evaluateDeployment(config, signal, tenant);
  assert.ok(pdPreview);
  const [resolve] = pdCalls('/pd-deployments/resolve');
  assert.equal(resolve.signal, signal);
  assert.deepEqual(resolve.data, { deployment: config });
  for (const change of [
    { preview_token: '1.signature' },
    { can_commit: false },
    { commit_context: null }
  ]) {
    await assert.rejects(
      deployAssistantModel(config, tenant, {
        ...pdPreview,
        resolution: { ...pdPreview.resolution, ...change }
      }),
      PDReviewRequired
    );
  }
  await assert.rejects(
    deployAssistantModel(
      { ...config, backend_version: 'changed' },
      tenant,
      pdPreview
    ),
    PDReviewRequired
  );
  await assert.rejects(
    deployAssistantModel(config, 'org-2', pdPreview),
    StaleModelAction
  );
  assert.equal(pdCalls('/models').length, 0);
  await deployAssistantModel(config, tenant, pdPreview);
  assert.deepEqual(pdCalls('/models')[0], {
    method: 'POST',
    skipErrorHandler: true,
    headers: { 'X-GPUStack-Source': 'assistant' },
    data: {
      ...config,
      pd_plan_commit: { ...commitContext, preview_token: 'reviewed-token' }
    }
  });
});

test('legacy PD, replica-only changes and pause skip plan binding', async (t) => {
  request.mock.resetCalls();
  t.after(() => {
    currentPD = undefined;
  });
  currentPD = pdConfig;
  await deployAssistantModel({ ...current, ...pdConfig }, tenant);
  await applyModelAction(action, tenant);
  currentPD = {
    ...versioned,
    roles: [
      ...pdConfig.roles,
      { name: 'router', replicas: 1, backend: 'vLLM Router' }
    ]
  };
  const roles = (currentPD.roles as typeof pdConfig.roles).map((role) =>
    role.name === 'decode' ? { ...role, replicas: 3 } : role
  );
  for (const patch of [{ roles }, { replicas: 0 }, { description: 'new' }]) {
    await applyModelAction({ ...action, patch }, tenant);
  }
  await applyModelAction(
    {
      ...action,
      execution_changed: false,
      patch: { scaling_schedule: { paused: true } }
    },
    tenant
  );
  assert.equal(pdCalls('/pd-deployments/resolve').length, 0);
  const writes = pdCalls('/models/11').filter(({ method }) => method === 'PUT');
  assert.equal(writes.length, 5);
  assert.ok(writes.every(({ data }) => !Object.hasOwn(data, 'pd_plan_commit')));
});

const proposal = {
  model_id: 11,
  model_name: 'qwen',
  before: { replicas: 1 },
  after: { replicas: 2 },
  changed_fields: ['replicas'],
  configuration_fingerprint: 'a'.repeat(64)
};
const expectedHeaders = {
  'X-GPUStack-Source': 'assistant',
  'X-GPUStack-Expected-Configuration-Fingerprint':
    proposal.configuration_fingerprint
};

test('ordinary model controls do not inherit Assistant write headers', async () => {
  const { restartModel } =
    await import('../../../pages/llmodels/apis/index.ts');
  request.mock.resetCalls();
  await restartModel(11);
  assert.deepEqual(pdCalls('/models/11/restart'), [
    { method: 'POST', skipErrorHandler: true }
  ]);
});

test('distinguishes a locked configuration conflict from an in-flight restart', () => {
  const response = {
    status: 409,
    data: { details: { code: 'model_configuration_changed' } }
  };
  assert.equal(isStaleModelAction({ isAxiosError: true, response }), true);
  assert.equal(
    isStaleModelAction({ isAxiosError: true, response: { status: 409 } }),
    false
  );
});

for (const type of ['scale_model', 'restart_model'] as const) {
  test(`${type} binds the proposal to the reviewed configuration, ignoring status writes`, async (t) => {
    t.after(() => {
      currentPD = undefined;
    });
    request.mock.resetCalls();
    const card = { ...proposal, type };
    currentPD = { replicas: 1, configuration_fingerprint: 'changed' };
    await assert.rejects(applyModelAction(card, tenant), StaleModelAction);
    currentPD = {
      replicas: 1,
      configuration_fingerprint: proposal.configuration_fingerprint
    };
    await assert.rejects(
      applyModelAction(
        { ...card, configuration_fingerprint: undefined },
        tenant
      ),
      StaleModelAction
    );
    if (type === 'scale_model') {
      await assert.rejects(
        applyModelAction({ ...card, before: { replicas: 0 } }, tenant),
        StaleModelAction
      );
    }
    currentPD = { ...currentPD, ready_replicas: 1, updated_at: 'status-only' };
    await applyModelAction(card, tenant);
    const writes = request.mock.calls.filter(
      ({ arguments: [, options] }) => options.method !== 'GET'
    );
    assert.equal(writes.length, 1);
    assert.deepEqual(writes[0].arguments[1].headers, expectedHeaders);
    assert.ok(
      pdCalls('/models/11')
        .filter(({ method }) => method === 'GET')
        .every(({ headers }) => !headers)
    );
  });
}

test('both restart after save and a retry send the saved fingerprint', async (t) => {
  t.after(() => {
    currentPD = undefined;
  });
  request.mock.resetCalls();
  const saved = {
    updated_at: 'saved',
    configuration_fingerprint: proposal.configuration_fingerprint
  };
  currentPD = { ...saved, replicas: 1 };
  await assert.rejects(restartSavedModel(11), StaleModelAction);
  await restartSavedModel(11, saved.configuration_fingerprint);
  await retrySavedModelRestart(proposal, saved, tenant);
  currentPD = { ...currentPD, configuration_fingerprint: 'changed' };
  await assert.rejects(
    retrySavedModelRestart(proposal, saved, tenant),
    StaleModelAction
  );
  assert.deepEqual(
    pdCalls('/models/11/restart').map(({ headers }) => headers),
    [expectedHeaders, expectedHeaders]
  );
});

test('delete requires the same identity, independent of status and configuration', async (t) => {
  t.after(() => {
    currentPD = undefined;
  });
  request.mock.resetCalls();
  const card = { ...proposal, type: 'delete_model' as const };
  for (const other of [
    { id: 12 },
    { name: 'renamed' },
    { deleted_at: 'now' }
  ]) {
    currentPD = other;
    await assert.rejects(applyModelAction(card, tenant), StaleModelAction);
  }
  currentPD = {
    replicas: 3,
    configuration_fingerprint: 'latest',
    updated_at: 'now'
  };
  await applyModelAction(card, tenant);
  const writes = pdCalls('/models/11').filter(
    ({ method }) => method === 'DELETE'
  );
  assert.equal(writes.length, 1);
  assert.deepEqual(writes[0].headers, { 'X-GPUStack-Source': 'assistant' });
});

test('masks nested credentials and commands without mutating the executable payload', () => {
  const config = {
    preview_token: 'preview-value',
    roles: [
      {
        run_command: 'private-command',
        backend_parameters: ['--api-key', 'private-key']
      },
      { backend_parameters: ['--max-tokens=12', '--tensor-parallel-size=1'] }
    ]
  };
  const view = redactActionConfig(config);
  assert.deepEqual(JSON.parse(displayConfig(config, 2)), view);
  assert.doesNotMatch(
    JSON.stringify(view),
    /preview-value|private-command|private-key/
  );
  assert.deepEqual(
    view.roles[1].backend_parameters,
    config.roles[1].backend_parameters
  );
  assert.equal(config.preview_token, 'preview-value');
  assert.equal(config.roles[0].backend_parameters[1], 'private-key');
});

test('allows CPU resources and scheduling for kv-conductor and locks GPU-only role edits', () => {
  const original = {
    roles: [
      {
        name: 'kv-conductor',
        resources: { cpu: 2 },
        worker_selector: null,
        backend_parameters: []
      },
      { name: 'prefill', replicas: 1 }
    ]
  };
  const parse = (conductor: object, prefill: object = {}) =>
    parseActionConfig(
      original,
      JSON.stringify({
        roles: [
          { ...original.roles[0], ...conductor },
          { ...original.roles[1], ...prefill }
        ]
      }),
      true
    );
  const update = {
    resources: { cpu: 4, memory: 1024 },
    worker_selector: { pool: 'cpu' },
    backend_parameters: ['--workers=2']
  };
  assert.deepEqual(parse(update).roles, [
    { name: 'kv-conductor', ...update },
    original.roles[1]
  ]);
  assert.throws(() => parse({ replicas: 2 }), { key: 'editLockedField' });
  assert.throws(() => parse({ gpu_selector: { gpus_per_replica: 1 } }), {
    key: 'editLockedField'
  });
  assert.throws(() => parse({}, { resources: { cpu: 4 } }), {
    key: 'editLockedField'
  });
});

test('masks prefixed credentials and removes longer secrets before their prefixes in check errors', async () => {
  const config = {
    cluster_id: 9,
    source: 'huggingface',
    backend_parameters: ['--vllm-api-key=prefix'],
    launch_preview: ['--redis-password', 'prefix-longer'],
    run_command: 'engine --openai-api-key="a private key"',
    required_env: { SERVICE_CREDENTIAL: 'custom-secret' },
    aws_access_key: 'access-key-value'
  };
  const detail =
    'prefix-longer prefix a private key custom-secret access-key-value';
  evaluationsModelSpec.mock.mockImplementationOnce(async () => ({
    results: [{ compatible: false, scheduling_messages: [detail] }]
  }));
  assert.doesNotMatch(
    displayConfig(config),
    /prefix|private key|custom-secret|access-key-value/
  );
  await assert.rejects(
    evaluateActionConfig(config, new AbortController().signal),
    { key: 'editCheckFailed', field: '•••••• •••••• •••••• •••••• ••••••' }
  );
});
