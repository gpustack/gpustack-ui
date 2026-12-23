import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import benchmarkMessages from '../../../../../locales/en-US/benchmark';
import modelMessages from '../../../../../locales/en-US/models';

const translations = {
  ...((modelMessages as any).default ?? modelMessages),
  ...((benchmarkMessages as any).default ?? benchmarkMessages)
};
let members: Record<string, any> = {};

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: ({ id }: any) => translations[id] || id
    })
  }
});
mock.module('antd', {
  namedExports: {
    Flex: ({ children, role, 'aria-label': label }: any) =>
      createElement('div', { role, 'aria-label': label }, children),
    // Render every cell, one row per member, each cell tagged with its column.
    Table: ({ columns, dataSource }: any) =>
      createElement(
        'table',
        null,
        dataSource.map((record: any) =>
          createElement(
            'tr',
            { key: record.name, 'data-row': record.name },
            columns.map((column: any) =>
              createElement(
                'td',
                { key: column.dataIndex, 'data-col': column.dataIndex },
                column.render(record[column.dataIndex], record)
              )
            )
          )
        )
      )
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
    ThemeTag: ({ children }: any) => createElement('i', null, children)
  }
});
mock.module(
  new URL('../../../../llmodels/components/pd/role-status.ts', import.meta.url)
    .href,
  { namedExports: { roleLabel: (_intl: any, role: string) => role } }
);
mock.module(
  new URL('../../../config/detail-context.ts', import.meta.url).href,
  {
    namedExports: {
      useDetailContext: () => ({
        detailData: { snapshot: { instances: members } }
      })
    }
  }
);

const { default: DeploymentMembers } = await import('../deployment-members');

const cell = (row: string, column: string) => {
  const report = JSDOM.fragment(
    renderToStaticMarkup(createElement(DeploymentMembers))
  );
  const value = report.querySelector(
    `tr[data-row="${row}"] td[data-col="${column}"]`
  );
  assert.ok(value, `row ${row}, column ${column} rendered`);
  return value;
};

const source = (section: Element, label: string) => {
  const group = section.querySelector(`[role="group"][aria-label="${label}"]`);
  assert.ok(group, `Launch source ${label} rendered`);
  return group.textContent || '';
};

const pdGroup = () => ({
  prefill: {
    name: 'prefill-0',
    role: 'prefill',
    backend_parameters: ['--reasoning-parser=deepseek_r1'],
    injected_backend_parameters: ['--kv-transfer-config={}'],
    env: { TEST: '123' },
    injected_env: {
      VLLM_NIXL_SIDE_CHANNEL_HOST: '10.0.0.5',
      LMCACHE_RESP_PASSWORD: '••••••'
    }
  },
  router: {
    name: 'router-0',
    role: 'router',
    backend_parameters: [],
    injected_backend_parameters: ['--port=8000'],
    env: null,
    injected_env: null
  }
});

test('each member shows its own parameters alongside the injected ones', () => {
  members = pdGroup();

  const prefill = cell('prefill-0', 'backend_parameters');
  const groups = [...prefill.querySelectorAll('[role="group"]')];
  assert.deepEqual(
    groups.map((group) => group.getAttribute('aria-label')),
    ['User Configured', 'Auto-injected']
  );
  assert.match(
    source(prefill, 'User Configured'),
    /--reasoning-parser=deepseek_r1/
  );
  assert.match(source(prefill, 'Auto-injected'), /--kv-transfer-config=\{\}/);

  const router = cell('router-0', 'backend_parameters');
  assert.match(source(router, 'Auto-injected'), /--port=8000/);
  assert.equal(router.querySelector('[aria-label="User Configured"]'), null);
});

test('the environment column lists the configured and the injected variables', () => {
  members = pdGroup();

  const env = cell('prefill-0', 'env');
  assert.match(source(env, 'User Configured'), /TEST=123/);
  const injected = source(env, 'Auto-injected');
  assert.match(injected, /VLLM_NIXL_SIDE_CHANNEL_HOST=10\.0\.0\.5/);
  assert.match(injected, /LMCACHE_RESP_PASSWORD=••••••/);
  assert.equal(cell('router-0', 'env').textContent, '-');
});

test('a member labels injected environment values when it has no configured environment', () => {
  const group = pdGroup();
  const longValue = 'network-device-'.repeat(20);
  members = {
    ...group,
    router: {
      ...group.router,
      injected_env: { NETWORK_DEVICE_ORDER: longValue }
    }
  };

  const env = cell('router-0', 'env');
  assert.ok(
    source(env, 'Auto-injected').includes(`NETWORK_DEVICE_ORDER=${longValue}`)
  );
  assert.equal(env.querySelector('[aria-label="User Configured"]'), null);
});

test('reports recorded before injected env existed show the configured env alone', () => {
  const group = pdGroup();
  delete (group.prefill as any).injected_env;
  members = group;

  const env = cell('prefill-0', 'env');
  assert.match(env.textContent || '', /TEST=123/);
  assert.equal(env.querySelector('[role="group"]'), null);
});

test('a parameter repeated on one command line is listed every time', () => {
  const group = pdGroup();
  group.prefill.backend_parameters = ['--enable-lora', '--enable-lora'];
  members = group;

  const params = cell('prefill-0', 'backend_parameters');
  assert.equal(params.textContent?.match(/--enable-lora/g)?.length, 2);
});
