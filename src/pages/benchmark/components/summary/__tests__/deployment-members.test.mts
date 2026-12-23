import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement, Fragment } from 'react';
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
    Flex: ({ children }: any) => createElement('div', null, children),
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
    AutoTooltip: ({ children }: any) => createElement(Fragment, null, children),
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
  const html = renderToStaticMarkup(createElement(DeploymentMembers));
  const rowHtml = html.match(
    new RegExp(`<tr data-row="${row}">(.*?)</tr>`)
  )?.[1];
  assert.ok(rowHtml, `row ${row} rendered`);
  const value = rowHtml.match(
    new RegExp(`<td data-col="${column}">(.*?)</td>`)
  )?.[1];
  assert.ok(value !== undefined, `column ${column} rendered`);
  return value;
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
  assert.match(prefill, /User Configured/);
  assert.match(prefill, /--reasoning-parser=deepseek_r1/);
  assert.match(prefill, /Auto-injected/);
  assert.match(prefill, /--kv-transfer-config=\{\}/);
  assert.ok(
    prefill.indexOf('--reasoning-parser') < prefill.indexOf('--kv-transfer'),
    'configured parameters come first'
  );

  // A router replaces the inherited parameters, so it lists only what was
  // injected — without labels, since there is nothing to tell it apart from.
  const router = cell('router-0', 'backend_parameters');
  assert.match(router, /--port=8000/);
  assert.doesNotMatch(router, /reasoning-parser|User Configured|Auto-injected/);
});

test('the environment column lists the configured and the injected variables', () => {
  members = pdGroup();

  const env = cell('prefill-0', 'env');
  assert.match(env, /User Configured/);
  assert.match(env, /TEST=123/);
  assert.match(env, /Auto-injected/);
  assert.match(env, /VLLM_NIXL_SIDE_CHANNEL_HOST=10\.0\.0\.5/);
  assert.match(env, /LMCACHE_RESP_PASSWORD=••••••/);
  assert.equal(cell('router-0', 'env'), '-');
});

test('reports recorded before injected env existed show the configured env alone', () => {
  const group = pdGroup();
  delete (group.prefill as any).injected_env;
  members = group;

  const env = cell('prefill-0', 'env');
  assert.match(env, /TEST=123/);
  assert.doesNotMatch(env, /User Configured|Auto-injected/);
});

test('a parameter repeated on one command line is listed every time', () => {
  const group = pdGroup();
  group.prefill.backend_parameters = ['--enable-lora', '--enable-lora'];
  members = group;

  const params = cell('prefill-0', 'backend_parameters');
  assert.equal(params.match(/--enable-lora/g)?.length, 2);
});
