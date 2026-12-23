import { JSDOM } from 'jsdom';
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
  namedExports: {
    AutoTooltip: ({ children, title }: any) =>
      createElement(
        'span',
        { title: typeof title === 'string' ? title : undefined },
        children
      ),
    TextAttribute: element,
    ThemeTag: element
  }
});
mock.module('antd', {
  namedExports: {
    Descriptions: ({ items }: any) =>
      createElement(
        'dl',
        null,
        items.map(({ key, label, children }: any) =>
          createElement(
            'div',
            { key },
            createElement('dt', null, label),
            createElement('dd', null, children)
          )
        )
      ),
    Flex: ({ children, role, 'aria-label': label }: any) =>
      createElement('div', { role, 'aria-label': label }, children),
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

const configuredLabel = 'models.instance.params.configured';
const injectedLabel = 'benchmark.detail.members.autoInjected';

const field = (report: DocumentFragment, name: string) => {
  const value = [...report.querySelectorAll('dt')].find(
    (label) => label.textContent === name
  )?.nextElementSibling;
  assert.ok(value, `Deployment field ${name} rendered`);
  return value;
};

const sourceLabels = (section: Element) =>
  [...section.querySelectorAll('[role="group"]')].map((group) =>
    group.getAttribute('aria-label')
  );

const source = (section: Element, label: string) => {
  const group = section.querySelector(`[role="group"][aria-label="${label}"]`);
  assert.ok(group, `Launch source ${label} rendered`);
  return group;
};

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

test('a single deployment groups parameters and environment values below their headings', () => {
  const longParameter = `--served-model-name=${'long-model-name-'.repeat(20)}`;
  const longValue = 'config-segment-'.repeat(30);
  const report = JSDOM.fragment(
    render('model_instance', undefined, undefined, {
      engine: {
        name: 'measured-endpoint',
        backend_parameters: [
          '--enforce-eager',
          '--enforce-eager',
          longParameter
        ],
        injected_backend_parameters: ['--port=8000'],
        env: { TEST: '123', CUSTOM_PASSWORD: '••••••' },
        injected_env: {
          OMP_NUM_THREADS: '1',
          INJECTED_AUTH: '••••••',
          CUSTOM_CONFIG: longValue
        }
      }
    })
  );

  const parameters = field(report, 'models.form.backend_parameters');
  assert.deepEqual(sourceLabels(parameters), [configuredLabel, injectedLabel]);
  const configured = source(parameters, configuredLabel).textContent || '';
  assert.equal(configured.match(/--enforce-eager/g)?.length, 2);
  assert.ok(configured.includes(longParameter));
  assert.match(
    source(parameters, injectedLabel).textContent || '',
    /--port=8000/
  );

  const environment = field(report, 'models.form.env');
  assert.deepEqual(sourceLabels(environment), [configuredLabel, injectedLabel]);
  assert.match(
    source(environment, configuredLabel).textContent || '',
    /TEST=123/
  );
  assert.match(
    source(environment, configuredLabel).textContent || '',
    /CUSTOM_PASSWORD=••••••/
  );
  const injected = source(environment, injectedLabel).textContent || '';
  assert.match(injected, /OMP_NUM_THREADS=1/);
  assert.match(injected, /INJECTED_AUTH=••••••/);
  assert.ok(injected.includes(`CUSTOM_CONFIG=${longValue}`));
});

test('a single deployment labels injection with no configured overrides', () => {
  const report = JSDOM.fragment(
    render('model_instance', undefined, undefined, {
      engine: {
        name: 'measured-endpoint',
        injected_backend_parameters: ['--port=8000'],
        injected_env: { OMP_NUM_THREADS: '1' }
      }
    })
  );

  const parameters = field(report, 'models.form.backend_parameters');
  assert.deepEqual(sourceLabels(parameters), [injectedLabel]);
  assert.match(
    source(parameters, injectedLabel).textContent || '',
    /--port=8000/
  );
  const environment = field(report, 'models.form.env');
  assert.deepEqual(sourceLabels(environment), [injectedLabel]);
  assert.match(
    source(environment, injectedLabel).textContent || '',
    /OMP_NUM_THREADS=1/
  );
});

test('a single deployment groups just the field with injected settings', () => {
  const report = JSDOM.fragment(
    render('model_instance', undefined, undefined, {
      engine: {
        name: 'measured-endpoint',
        backend_parameters: ['--enforce-eager'],
        env: { TEST: '123' },
        injected_env: { OMP_NUM_THREADS: '1' }
      }
    })
  );

  const parameters = field(report, 'models.form.backend_parameters');
  assert.deepEqual(sourceLabels(parameters), []);
  assert.match(parameters.textContent || '', /--enforce-eager/);
  assert.deepEqual(sourceLabels(field(report, 'models.form.env')), [
    configuredLabel,
    injectedLabel
  ]);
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
  assert.deepEqual(
    sourceLabels(field(JSDOM.fragment(html), 'models.form.env')),
    []
  );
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
