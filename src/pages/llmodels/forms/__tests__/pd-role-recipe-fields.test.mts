import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, Fragment } from 'react';
import { createRoot } from 'react-dom/client';

const empty = () => null;
mock.module('@gpustack/core-ui', {
  namedExports: {
    InputNumber: empty,
    useAppUtils: () => ({ getRuleMessage: () => '' })
  }
});
mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
for (const path of [
  '../roles/role-backend',
  '../roles/role-kv-cache',
  '../schedule-type',
  '../speculative-decode'
]) {
  mock.module(new URL(`${path}.tsx`, import.meta.url).href, {
    defaultExport: empty
  });
}
mock.module(new URL('../roles/override-section.tsx', import.meta.url).href, {
  defaultExport: ({ prefix, children }: any) =>
    createElement(Fragment, null, prefix, children)
});
const env = mock.fn(empty);
const parameterList = mock.fn(empty);
const panels = mock.fn(({ groups }: any) =>
  createElement(Fragment, null, ...groups.map((group: any) => group.footer))
);
mock.module(new URL('../backend-parameters-list.tsx', import.meta.url).href, {
  defaultExport: parameterList
});
mock.module(new URL('../roles/system-managed.tsx', import.meta.url).href, {
  defaultExport: panels
});
mock.module(new URL('../roles/role-environment.tsx', import.meta.url).href, {
  defaultExport: { __esModule: true, default: env, RoleEnvironmentMode: empty }
});
mock.module(new URL('../volume-mounts-list.tsx', import.meta.url).href, {
  defaultExport: {
    __esModule: true,
    default: empty,
    RoleVolumeMounts: empty,
    RoleVolumeMountsMode: empty
  }
});

const dom = new JSDOM('<div id="root"></div>');
for (const key of [
  'window',
  'document',
  'navigator',
  'HTMLElement',
  'Element',
  'SVGElement',
  'ShadowRoot',
  'getComputedStyle'
]) {
  Object.defineProperty(globalThis, key, {
    configurable: true,
    value: key === 'window' ? dom.window : (dom.window as any)[key]
  });
}
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
  configurable: true,
  value: true
});
dom.window.matchMedia = () =>
  ({ matches: false, addListener() {}, removeListener() {} }) as any;
after(() => dom.window.close());
const { Form } = await import('antd');
const { default: RoleForm } = await import('../roles/role-form.tsx');

test('checking NIXL compatibility keeps the connector and environment in the editable role inputs', async () => {
  const root = createRoot(dom.window.document.getElementById('root')!);
  const injection = {
    connector: { kv_connector: 'NixlConnector', kv_role: 'kv_producer' },
    env: {
      VLLM_NIXL_SIDE_CHANNEL_HOST: '{{worker_ip}}',
      VLLM_NIXL_SIDE_CHANNEL_PORT: '{{ports.kv_side_channel}}',
      UCX_NET_DEVICES: '{{net_device}}'
    }
  };
  for (const resolved of [
    undefined,
    {
      backend: 'vLLM',
      required_args: [],
      required_env: injection.env,
      env_sources: Object.fromEntries(
        Object.keys(injection.env).map((key) => [key, 'recipe'])
      )
    }
  ]) {
    await act(async () =>
      root.render(
        createElement(
          Form,
          { initialValues: { roles: [{ name: 'prefill' }] } },
          createElement(RoleForm, {
            index: 0,
            role: 'prefill',
            mode: { name: 'vllm-nixl' },
            injection,
            versionedDefaults: true,
            resolved
          } as any)
        )
      )
    );
    const last = (fn: any) => fn.mock.calls.at(-1).arguments[0];
    assert.deepEqual(last(parameterList).optionalDefaults, [
      `--kv-transfer-config ${JSON.stringify(injection.connector)}`
    ]);
    assert.deepEqual(last(env).optionalDefaults, injection.env);
    assert.ok(last(panels).groups.every((group: any) => !group.rows?.length));
  }
  await act(async () => root.unmount());
});

test('EPD EC arguments, media flags, and recipe variables are editable defaults', async () => {
  const root = createRoot(dom.window.document.getElementById('root')!);
  const required = [
    '--enable-mm-embeds',
    '--ec-transfer-config {"ec_role":"ec_consumer","ec_port":{{ports.ec_control}}}'
  ];
  const recipeEnv = { RECIPE_ADDRESS: '{{worker_ip}}' };
  try {
    await act(async () =>
      root.render(
        createElement(
          Form,
          { initialValues: { roles: [{ name: 'prefill' }] } },
          createElement(RoleForm, {
            index: 0,
            role: 'prefill',
            mode: { name: 'vllm-nixl' },
            resolved: {
              backend: 'vLLM',
              required_args: required,
              required_env: recipeEnv
            }
          } as any)
        )
      )
    );
    assert.deepEqual(
      (parameterList as any).mock.calls.at(-1).arguments[0].optionalDefaults,
      required
    );
    assert.deepEqual(
      (env as any).mock.calls.at(-1).arguments[0].optionalDefaults,
      recipeEnv
    );
    assert.ok(
      (panels as any).mock.calls
        .at(-1)
        .arguments[0].groups.every((group: any) => !group.rows?.length)
    );
  } finally {
    await act(async () => root.unmount());
  }
});

test('Motor KV Events recipe parameters stay intact and launch_preview renders read-only without polluting BackendParametersList', async () => {
  const root = createRoot(dom.window.document.getElementById('root')!);
  const connector = {
    kv_connector: 'MooncakeConnectorStoreV1',
    kv_role: 'kv_producer'
  };
  const kvEventsConfig = '{"enable_kv_cache_events":true,"publisher":"zmq"}';
  const requiredArgs = [
    '--block-size',
    '128',
    '--enable-prefix-caching',
    '--prefix-caching-hash-algo',
    'sha256_cbor',
    '--kv-events-config',
    kvEventsConfig
  ];
  const launchPreview = [
    'vllm',
    'serve',
    '--served-model-name',
    'qwen3',
    '--max-model-len',
    '8192',
    '--block-size',
    '128',
    '--enable-prefix-caching',
    '--prefix-caching-hash-algo',
    'sha256_cbor',
    '--kv-events-config',
    kvEventsConfig,
    '--kv-transfer-config',
    JSON.stringify(connector)
  ];
  try {
    await act(async () =>
      root.render(
        createElement(
          Form,
          { initialValues: { roles: [{ name: 'prefill' }] } },
          createElement(RoleForm, {
            index: 0,
            role: 'prefill',
            mode: { name: 'vllm-ascend-mooncake' },
            injection: { connector, args: requiredArgs },
            resolved: {
              backend: 'vLLM',
              required_args: requiredArgs,
              required_env: {},
              launch_preview: launchPreview
            }
          } as any)
        )
      )
    );
    const paramsProps = (parameterList as any).mock.calls.at(-1).arguments[0];
    assert.deepEqual(paramsProps.optionalDefaults, [
      `--kv-transfer-config ${JSON.stringify(connector)}`,
      '--block-size 128',
      '--enable-prefix-caching',
      '--prefix-caching-hash-algo sha256_cbor',
      `--kv-events-config ${kvEventsConfig}`
    ]);

    const previewBox = dom.window.document.querySelector(
      '[data-launch-command-preview]'
    )!;
    assert.ok(previewBox);
    const toggle = previewBox.querySelector<HTMLButtonElement>(
      'button[aria-expanded]'
    )!;
    assert.equal(toggle.getAttribute('aria-expanded'), 'false');
    assert.equal(previewBox.querySelector('pre'), null);

    await act(async () => toggle.click());
    assert.equal(toggle.getAttribute('aria-expanded'), 'true');
    const pre = previewBox.querySelector('pre')!;
    assert.ok(pre);
    assert.match(pre.textContent || '', /vllm serve/);
    assert.match(pre.textContent || '', /--max-model-len 8192/);
    assert.match(pre.textContent || '', /--block-size 128/);
    assert.match(pre.textContent || '', /--enable-prefix-caching/);
    assert.match(
      pre.textContent || '',
      /--prefix-caching-hash-algo sha256_cbor/
    );
    assert.match(
      pre.textContent || '',
      /--kv-events-config '\{"enable_kv_cache_events":true,"publisher":"zmq"\}'/
    );
    assert.match(
      previewBox.textContent || '',
      /models\.form\.pd\.preview\.launchCommandNote/
    );
  } finally {
    await act(async () => root.unmount());
  }
});
