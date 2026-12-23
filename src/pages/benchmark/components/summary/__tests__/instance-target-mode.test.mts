import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const element = ({ children }: any) => createElement('span', null, children);
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: ({ id }: any, values?: any) =>
        values?.route ? `${id} ${values.route}` : id
    })
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: { AutoTooltip: element, TextAttribute: element }
});
mock.module('antd', {
  namedExports: {
    Descriptions: ({ items }: any) =>
      createElement(
        'dl',
        null,
        items.map(({ key, label, children, styles }: any) =>
          createElement(
            'div',
            { key },
            createElement('dt', { style: styles?.label }, label),
            createElement('dd', null, children)
          )
        )
      ),
    Flex: ({ children, style }: any) =>
      createElement('div', { style }, children),
    Tag: element
  }
});
mock.module(
  new URL('../../../../llmodels/components/pd/role-status.ts', import.meta.url)
    .href,
  { namedExports: { roleLabel: (_intl: unknown, role: string) => role } }
);
mock.module(new URL('../deployment-members.tsx', import.meta.url).href, {
  defaultExport: () => null
});

const { default: DetailContext } =
  await import('../../../config/detail-context.ts');
const { default: Instance } = await import('../instance.tsx');

const render = (
  targetMode: string,
  role?: string,
  routeName?: string,
  instances: Record<string, unknown> = {
    router: { name: 'measured-endpoint', role }
  }
) =>
  renderToStaticMarkup(
    createElement(
      DetailContext.Provider,
      {
        value: {
          detailData: {
            target_mode: targetMode,
            model_instance_name: 'measured-endpoint',
            snapshot: {
              route_name: routeName,
              instances
            }
          },
          id: 12,
          profilesOptions: []
        } as any
      },
      createElement(Instance)
    )
  );

test('a direct Router benchmark names the Router as its target type', () => {
  assert.match(
    render('model_instance', 'router'),
    /benchmark\.detail\.targetMode\.router/
  );
});

test('ordinary instances and route benchmarks retain their own target labels', () => {
  assert.match(
    render('model_instance'),
    /benchmark\.form\.targetMode\.instance/
  );
  assert.match(
    render('route', 'router', 'measured-route'),
    /benchmark\.detail\.targetMode\.route measured-route/
  );
  assert.match(render('route', 'router'), /benchmark\.form\.targetMode\.route/);
});

test('a single deployment shows both sources of runtime configuration', () => {
  const html = render('model_instance', undefined, undefined, {
    engine: {
      name: 'measured-endpoint',
      backend_parameters: ['--enforce-eager', '--enforce-eager'],
      injected_backend_parameters: ['--port=8000'],
      env: { TEST: '123', CUSTOM_PASSWORD: '••••••' },
      injected_env: { OMP_NUM_THREADS: '1', INJECTED_AUTH: '••••••' }
    }
  });

  assert.equal(html.match(/models\.instance\.params\.configured/g)?.length, 2);
  assert.equal(
    html.match(/benchmark\.detail\.members\.autoInjected/g)?.length,
    2
  );
  assert.equal(html.match(/--enforce-eager/g)?.length, 2);
  assert.match(html, /--port=8000/);
  assert.match(html, /TEST=123/);
  assert.match(html, /CUSTOM_PASSWORD=••••••/);
  assert.match(html, /OMP_NUM_THREADS=1/);
  assert.match(html, /INJECTED_AUTH=••••••/);
  assert.equal(
    html.match(/font-weight:var\(--ant-font-weight-strong\)/g)?.length,
    2
  );
  assert.equal(html.match(/font-size:var\(--ant-font-size-sm\)/g)?.length, 4);
  assert.equal(
    html.match(/padding-inline-start:var\(--ant-padding-xs\)/g)?.length,
    4
  );
});

test('a single deployment labels injection with no configured overrides', () => {
  const html = render('model_instance', undefined, undefined, {
    engine: {
      name: 'measured-endpoint',
      injected_backend_parameters: ['--port=8000'],
      injected_env: { OMP_NUM_THREADS: '1' }
    }
  });

  assert.equal(
    html.match(/benchmark\.detail\.members\.autoInjected/g)?.length,
    2
  );
  assert.match(html, /--port=8000/);
  assert.match(html, /OMP_NUM_THREADS=1/);
  assert.doesNotMatch(html, /models\.instance\.params\.configured/);
});

test('a legacy single deployment shows the configuration that was captured', () => {
  const html = render('model_instance', undefined, undefined, {
    engine: {
      name: 'measured-endpoint',
      backend_parameters: ['--enforce-eager'],
      env: { TEST: '123' }
    }
  });

  assert.match(html, /--enforce-eager/);
  assert.match(html, /TEST=123/);
  assert.doesNotMatch(html, /benchmark\.detail\.members\.autoInjected/);
  assert.doesNotMatch(html, /padding-inline-start/);
});

test('a multi-member deployment keeps member-specific injections in the member table', () => {
  const html = render('model_instance', 'router', undefined, {
    router: { name: 'measured-endpoint', role: 'router' },
    prefill: {
      name: 'prefill',
      role: 'prefill',
      backend: 'vLLM',
      backend_parameters: ['--enforce-eager'],
      injected_backend_parameters: ['--port=8000'],
      env: { TEST: '123' },
      injected_env: { OMP_NUM_THREADS: '1' }
    }
  });

  assert.match(html, /--enforce-eager/);
  assert.match(html, /TEST=123/);
  assert.doesNotMatch(html, /--port=8000|OMP_NUM_THREADS/);
});
