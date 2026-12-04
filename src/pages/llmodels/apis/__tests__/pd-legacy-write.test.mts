import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import type { FormData } from '../../config/types';

const request = mock.fn(async (_path: string, _options: unknown) => ({}));
mock.module('@umijs/max', { namedExports: { request } });
const { createModel, updateModel, importModels } = await import('../index');

test('legacy model writes accept P/D and reject every versioned PD intent before calling the server', async () => {
  const legacy = {
    disaggregation: { mode: 'vllm-nixl', topology: 'pd' },
    roles: [{ name: 'prefill', replicas: 1 }]
  } as FormData;
  await createModel({ data: legacy });
  await updateModel({ id: 42, data: legacy });
  assert.equal(request.mock.callCount(), 2);

  for (const disaggregation of [
    { mode: 'vllm-nixl', topology: 'epd' as const },
    { mode: 'vllm-nixl', recipe_revision: 2 },
    { mode: 'vllm-nixl', features: ['kv_event_routing'] }
  ]) {
    await assert.rejects(createModel({ data: { ...legacy, disaggregation } }), {
      name: 'PDBindingRequiredError'
    });
  }
  await assert.rejects(
    updateModel({
      id: 42,
      data: {
        ...legacy,
        roles: [
          {
            name: 'router',
            replicas: 1,
            default_suppressions: { backend_parameters: ['--policy'], env: [] }
          }
        ]
      }
    }),
    { name: 'PDBindingRequiredError' }
  );
  assert.equal(request.mock.callCount(), 2);
});

test('versioned YAML remains inspectable in dry-run and is rejected at the import boundary', async () => {
  const content =
    'name: plain\n---\nname: advanced\ndisaggregation:\n  mode: vllm-nixl\n  recipe_revision: 2\n';
  request.mock.resetCalls();
  await importModels({ content, dry_run: true });
  await assert.rejects(importModels({ content, dry_run: false }), {
    name: 'PDBindingRequiredError'
  });
  await assert.rejects(
    importModels({
      content:
        '- name: advanced\n  disaggregation: {mode: vllm-nixl, topology: epd}\n'
    }),
    { name: 'PDBindingRequiredError' }
  );
  await importModels({
    content: 'name: legacy\ndisaggregation: {mode: vllm-nixl}\n'
  });
  assert.equal(request.mock.callCount(), 2);
});

test('explicit built-in Router families require a confirmed plan even with Auto version', async () => {
  request.mock.resetCalls();
  for (const backend of ['vLLM Router', 'sgl-router', 'SGLang Model Gateway']) {
    await assert.rejects(
      createModel({
        data: {
          disaggregation: { mode: 'vllm-nixl' },
          roles: [{ name: 'router', replicas: 1, backend }]
        } as FormData
      }),
      { name: 'PDBindingRequiredError' }
    );
  }
  assert.equal(request.mock.callCount(), 0);
});

test('confirmed PD create and edit retain preview token and all expected revision references', async () => {
  request.mock.resetCalls();
  const pd_plan_commit = {
    preview_token: 'fixture-token',
    expected_saved_revision: 9,
    expected_running_revision: 8,
    expected_target_revision: null
  };
  const data = {
    name: 'fixture',
    disaggregation: { mode: 'vllm-nixl', recipe_revision: 2 },
    roles: [{ name: 'prefill', replicas: 1 }],
    pd_plan_commit
  } as FormData;
  await createModel({ data });
  await updateModel({ id: 42, data });
  assert.deepEqual(
    request.mock.calls.map(({ arguments: [path, options] }) => [path, options]),
    [
      ['/models', { method: 'POST', data }],
      ['/models/42', { method: 'PUT', data }]
    ]
  );
});

test('an official standalone Router requires a preview-bound write', async () => {
  request.mock.resetCalls();
  const data = {
    name: 'official-router-deployment',
    disaggregation: { mode: 'vllm-nixl' },
    roles: [
      {
        name: 'router',
        replicas: 1,
        backend: 'vLLM Router',
        image_name: 'vllm/vllm-router:v0.1.17',
        backend_version: null,
        run_command: null
      }
    ]
  } as FormData;
  await assert.rejects(createModel({ data }), {
    name: 'PDBindingRequiredError'
  });
  await assert.rejects(updateModel({ id: 8, data }), {
    name: 'PDBindingRequiredError'
  });
  assert.equal(request.mock.callCount(), 0);
  await createModel({
    data: {
      ...data,
      pd_plan_commit: {
        preview_token: 'official-router-preview',
        expected_saved_revision: null,
        expected_running_revision: null,
        expected_target_revision: null
      }
    }
  });
  assert.equal(request.mock.callCount(), 1);
});

test('native sgl-router requires a bound write and legacy Custom Router still saves', async () => {
  request.mock.resetCalls();
  const data = {
    disaggregation: { mode: 'sglang-nixl' },
    roles: [{ name: 'router', replicas: 1, backend: 'sgl-router' }]
  } as FormData;
  await assert.rejects(createModel({ data }), {
    name: 'PDBindingRequiredError'
  });
  await createModel({
    data: {
      ...data,
      roles: [
        {
          name: 'router',
          replicas: 1,
          backend: 'Custom',
          image_name: 'vllm/vllm-router:v0.1.17',
          run_command: 'router'
        }
      ]
    }
  });
  assert.equal(request.mock.callCount(), 1);
});

test('versioned YAML write must attach a preview token for each advanced entry by name', async () => {
  request.mock.resetCalls();
  const content = [
    'name: planned-deployment',
    'disaggregation: {mode: vllm-nixl, recipe_revision: 2}',
    ''
  ].join('\n');
  const plan = {
    preview_token: 'fixture-yaml-token',
    expected_saved_revision: null,
    expected_running_revision: null,
    expected_target_revision: null
  };
  await assert.rejects(
    importModels({
      content,
      versioned_pd: true,
      pd_plan_commits: { wrong: plan }
    }),
    { name: 'PDBindingRequiredError' }
  );
  const body = {
    content,
    versioned_pd: true,
    pd_plan_commits: { 'planned-deployment': plan }
  };
  await importModels(body);
  assert.deepEqual(request.mock.calls[0].arguments[1], {
    data: body,
    method: 'POST',
    signal: undefined,
    skipErrorHandler: true
  });
});
