import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { act, createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { PDMode } from '../../../config/types';

let lastBackendParamsProps: any;
let backendParamsRenders: any[] = [];

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: ({ id }: { id: string }) => id
    })
  }
});

mock.module(
  new URL('../../backend-parameters-list.tsx', import.meta.url).href,
  {
    defaultExport: (props: any) => {
      lastBackendParamsProps = props;
      backendParamsRenders.push(props.router);
      return createElement('div', { 'data-testid': 'backend-params-list' });
    }
  }
);

mock.module(new URL('../override-section.tsx', import.meta.url).href, {
  defaultExport: (props: any) =>
    createElement('div', null, props.prefix, props.children)
});

mock.module(new URL('../role-environment.tsx', import.meta.url).href, {
  namedExports: {
    __esModule: true,
    default: () => null,
    RoleEnvironmentMode: () => null
  }
});

mock.module(new URL('../router-scheduling.tsx', import.meta.url).href, {
  namedExports: {
    __esModule: true,
    default: () => null,
    RouterResources: () => null
  }
});

mock.module(new URL('../system-managed.tsx', import.meta.url).href, {
  namedExports: {
    __esModule: true,
    default: (props: any) =>
      createElement(
        'div',
        null,
        ...(props.groups || []).map((group: any, i: number) =>
          createElement('div', { key: i }, group.footer)
        )
      ),
    flagLines: (args?: string[] | null) => {
      const list = args || [];
      const lines: string[] = [];
      for (let i = 0; i < list.length; i += 1) {
        const token = list[i];
        const next = list[i + 1];
        if (
          token.startsWith('-') &&
          !token.includes('=') &&
          next !== undefined &&
          !next.startsWith('-')
        ) {
          lines.push(`${token} ${next}`);
          i += 1;
        } else {
          lines.push(token);
        }
      }
      return lines;
    }
  }
});

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  getComputedStyle: { configurable: true, value: dom.window.getComputedStyle },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  Element: { configurable: true, value: dom.window.Element },
  navigator: { configurable: true, value: dom.window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
dom.window.matchMedia = (media) => ({
  matches: false,
  media,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => false
});

const { Form } = await import('antd');
const { default: RouterForm } = await import('../router-form.tsx');

const sglangMode: PDMode = {
  name: 'sglang-mooncake',
  display_name: 'SGLang + Mooncake',
  backends: ['SGLang'],
  router: {
    entrypoint: ['sgl-router'],
    connection_args: [
      '--model-id',
      '{{model_name}}',
      '--no-tokenizer',
      '--host',
      '{{worker_ip}}'
    ],
    tunable_args: undefined,
    membership_update: 'restart',
    health_path: '/readyz'
  },
  router_variants: [
    {
      backend_versions: '<1.0.0',
      router: {
        entrypoint: ['python3', '-m', 'sglang_router.launch_router'],
        connection_args: [
          '--host',
          '{{worker_ip}}',
          '--prometheus-port',
          '{{ports.prometheus}}'
        ],
        tunable_args: [{ flag: '--prefill-policy', default: 'cache_aware' }],
        membership_update: 'dynamic',
        health_path: '/health'
      }
    }
  ]
};

test('RouterForm hydrates <1.0.0 edit state on first render without clobbering user params matching default sgl-router', async () => {
  backendParamsRenders = [];
  lastBackendParamsProps = undefined;
  const container = dom.window.document.getElementById('root')!;
  const root = createRoot(container);
  let formInstance: any;

  await act(async () => {
    root.render(
      createElement(
        Form,
        {
          initialValues: {
            backend: 'SGLang',
            backend_version: '0.5.23',
            roles: [
              { name: 'prefill', replicas: 1 },
              { name: 'decode', replicas: 1 },
              {
                name: 'router',
                replicas: 1,
                backend_parameters: ['--no-tokenizer', '--user-flag=1']
              }
            ]
          },
          ref: (instance: any) => {
            formInstance = instance;
          }
        },
        createElement(RouterForm, { index: 2, mode: sglangMode })
      )
    );
  });

  // First render already resolved the <1.0.0 variant, never flashing sgl-router.
  assert.ok(backendParamsRenders.length >= 1);
  for (const renderedRouter of backendParamsRenders) {
    assert.deepEqual(renderedRouter?.entrypoint, [
      'python3',
      '-m',
      'sglang_router.launch_router'
    ]);
  }
  const params: string[] = formInstance.getFieldValue([
    'roles',
    2,
    'backend_parameters'
  ]);
  assert.ok(params.includes('--no-tokenizer'));
  assert.ok(params.includes('--user-flag=1'));
  assert.ok(params.includes('--prometheus-port {{ports.prometheus}}'));
  assert.ok(params.includes('--prefill-policy cache_aware'));

  await act(async () => {
    root.unmount();
  });
});

test('RouterForm reseeds params and hints when backend_version switches between 0.5.23 and 1.0.0', async () => {
  backendParamsRenders = [];
  lastBackendParamsProps = undefined;
  const container = dom.window.document.getElementById('root')!;
  const root = createRoot(container);
  let formInstance: any;

  await act(async () => {
    root.render(
      createElement(
        Form,
        {
          initialValues: {
            backend: 'SGLang',
            backend_version: '0.5.23',
            roles: [
              { name: 'prefill', replicas: 1 },
              { name: 'decode', replicas: 1 },
              {
                name: 'router',
                replicas: 1,
                backend_parameters: ['--custom-flag=keep']
              }
            ]
          },
          ref: (instance: any) => {
            formInstance = instance;
          }
        },
        createElement(RouterForm, { index: 2, mode: sglangMode })
      )
    );
  });

  assert.deepEqual(lastBackendParamsProps.router?.entrypoint, [
    'python3',
    '-m',
    'sglang_router.launch_router'
  ]);

  await act(async () => {
    formInstance.setFieldValue('backend_version', '1.0.0');
  });

  assert.deepEqual(lastBackendParamsProps.router?.entrypoint, ['sgl-router']);
  const paramsAfterSwitch: string[] = formInstance.getFieldValue([
    'roles',
    2,
    'backend_parameters'
  ]);
  assert.ok(paramsAfterSwitch.includes('--model-id {{model_name}}'));
  assert.ok(paramsAfterSwitch.includes('--no-tokenizer'));
  assert.ok(paramsAfterSwitch.includes('--custom-flag=keep'));
  assert.ok(
    !paramsAfterSwitch.includes('--prometheus-port {{ports.prometheus}}')
  );
  assert.ok(!paramsAfterSwitch.includes('--prefill-policy cache_aware'));

  await act(async () => {
    root.unmount();
  });
});

test('RouterForm keeps edited and deleted injected params intact when tunable_args is undefined', async () => {
  backendParamsRenders = [];
  lastBackendParamsProps = undefined;
  const container = dom.window.document.getElementById('root')!;
  const root = createRoot(container);
  let formInstance: any;
  let triggerParentRerender: (() => void) | undefined;

  const Wrapper = () => {
    const [form] = Form.useForm();
    const [tick, setTick] = useState(0);
    formInstance = form;
    triggerParentRerender = () => setTick((value) => value + 1);
    return createElement(
      Form,
      {
        form,
        'data-tick': tick,
        initialValues: {
          backend: 'SGLang',
          backend_version: '1.0.0',
          roles: [
            { name: 'prefill', replicas: 1 },
            { name: 'decode', replicas: 1 },
            { name: 'router', replicas: 1, backend_parameters: [] }
          ]
        }
      },
      createElement(RouterForm, { index: 2, mode: sglangMode })
    );
  };

  await act(async () => {
    root.render(createElement(Wrapper));
  });

  const seeded: string[] = formInstance.getFieldValue([
    'roles',
    2,
    'backend_parameters'
  ]);
  assert.deepEqual(seeded, [
    '--model-id {{model_name}}',
    '--no-tokenizer',
    '--host {{worker_ip}}'
  ]);

  // Simulate deleting `--no-tokenizer` and editing `--host`.
  const rendersBeforeEdit = backendParamsRenders.length;
  await act(async () => {
    formInstance.setFieldValue(
      ['roles', 2, 'backend_parameters'],
      ['--model-id {{model_name}}', '--host 0.0.0.0']
    );
  });

  // Narrowed role watch selector avoids re-rendering on parameter edits.
  assert.equal(backendParamsRenders.length, rendersBeforeEdit);
  assert.deepEqual(
    formInstance.getFieldValue(['roles', 2, 'backend_parameters']),
    ['--model-id {{model_name}}', '--host 0.0.0.0']
  );

  // Even when a parent re-render occurs with `tunable_args: undefined`,
  // `injectedRouterParams` stays memoized on `router` and does not reseed.
  await act(async () => {
    triggerParentRerender?.();
  });

  assert.equal(backendParamsRenders.length, rendersBeforeEdit + 1);
  assert.deepEqual(
    formInstance.getFieldValue(['roles', 2, 'backend_parameters']),
    ['--model-id {{model_name}}', '--host 0.0.0.0']
  );

  await act(async () => {
    root.unmount();
  });
});

test('RouterForm hydrates router-role-only <1.0.0 override on first render without flashing sgl-router', async () => {
  backendParamsRenders = [];
  lastBackendParamsProps = undefined;
  const container = dom.window.document.getElementById('root')!;
  const root = createRoot(container);
  let formInstance: any;

  await act(async () => {
    root.render(
      createElement(
        Form,
        {
          initialValues: {
            backend: 'SGLang',
            roles: [
              { name: 'prefill', replicas: 1 },
              { name: 'decode', replicas: 1 },
              {
                name: 'router',
                replicas: 1,
                backend_version: '0.5.23',
                backend_parameters: ['--no-tokenizer']
              }
            ]
          },
          ref: (instance: any) => {
            formInstance = instance;
          }
        },
        createElement(RouterForm, { index: 2, mode: sglangMode })
      )
    );
  });

  assert.ok(backendParamsRenders.length >= 1);
  for (const renderedRouter of backendParamsRenders) {
    assert.deepEqual(renderedRouter?.entrypoint, [
      'python3',
      '-m',
      'sglang_router.launch_router'
    ]);
  }
  const params: string[] = formInstance.getFieldValue([
    'roles',
    2,
    'backend_parameters'
  ]);
  assert.ok(params.includes('--no-tokenizer'));
  assert.ok(params.includes('--prometheus-port {{ports.prometheus}}'));

  await act(async () => {
    root.unmount();
  });
});
