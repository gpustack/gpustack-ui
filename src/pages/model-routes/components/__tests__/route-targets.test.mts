import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

const ExpandedRowGrid: any = ({ children }: any) =>
  createElement('div', { className: 'stub-row' }, children);
ExpandedRowGrid.Cell = ({ children }: any) =>
  createElement('div', { className: 'stub-cell' }, children);

mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: ({ children }: any) =>
      createElement('span', { className: 'stub-tooltip' }, children),
    DropdownButtons: () => createElement('span', null),
    ExpandedRowGrid,
    ThemeTag: ({ children }: any) => createElement('span', null, children),
    StatusDot: ({ statusValue }: any) =>
      createElement('span', { className: 'stub-status' }, statusValue?.text),
    icons: {}
  }
});
mock.module(
  new URL(
    '../../../maas-provider/components/provider-logo.tsx',
    import.meta.url
  ).href,
  { defaultExport: () => createElement('img', null) }
);
mock.module('@umijs/max', {
  namedExports: {
    Link: ({ children, to }: any) => createElement('a', { href: to }, children),
    useIntl: () => ({
      formatMessage: ({ id }: { id: string }, values?: any) =>
        id === 'routes.observe.replicas' ? 'replicas ' + values.count : id
    })
  }
});

const dom = new JSDOM('<!doctype html><div id="root"></div>', {
  url: 'http://localhost/'
});
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  SVGElement: { configurable: true, value: dom.window.SVGElement },
  ShadowRoot: { configurable: true, value: dom.window.ShadowRoot },
  Element: { configurable: true, value: dom.window.Element },
  navigator: { configurable: true, value: dom.window.navigator },
  getComputedStyle: {
    configurable: true,
    value: dom.window.getComputedStyle.bind(dom.window)
  },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

const { default: RouteTargets } = await import('../route-targets.tsx');

test('displays full LoRA overridden_model_name for local LoRA targets and base name for base model targets', async () => {
  const root = createRoot(dom.window.document.getElementById('root')!);
  const providerName = 'same-prefix-' + 'production-'.repeat(8) + 'provider';
  const deploymentName = 'same-prefix-' + 'production-'.repeat(8) + 'qwen3-8b';
  try {
    await act(async () => {
      root.render(
        createElement(RouteTargets, {
          onSelect: () => {},
          modelList: [{ label: deploymentName, value: 179 }],
          control: {
            primary: {
              deployments: [{ model_id: 179, ready_replicas: 2, replicas: 4 }]
            },
            backup: { deployments: [] }
          } as any,
          sourceModels: [
            { value: 'deployments', providerType: 'deployments' },
            { value: 7, providerType: 'openai', label: providerName }
          ],
          dataList: [
            {
              id: 4,
              name: 'route-target-provider',
              provider_id: 7,
              fallback_status_codes: ['5xx'],
              overridden_model_name: 'kimi/kimi-k3',
              weight: 100,
              state: 'active',
              created_at: '2026-06-02T00:00:00Z'
            } as any,
            {
              id: 1,
              name: 'route-target-base',
              model_id: 179,
              weight: 50,
              state: 'active',
              created_at: '2026-06-02T00:00:00Z'
            } as any,
            {
              id: 2,
              name: 'route-target-lora-1',
              model_id: 179,
              overridden_model_name: 'qwen3-8b:devops',
              weight: 25,
              state: 'active',
              created_at: '2026-06-02T00:00:00Z'
            } as any,
            {
              id: 3,
              name: 'route-target-lora-2',
              model_id: 179,
              overridden_model_name: 'qwen3-8b:medical',
              weight: 25,
              state: 'active',
              created_at: '2026-06-02T00:00:00Z'
            } as any
          ]
        })
      );
    });

    const rows = Array.from(
      dom.window.document.querySelectorAll('.stub-row')
    ).map((row) => row.textContent || '');

    assert.equal(rows.length, 4);
    // Each label owns its overflow tooltip. A long provider name cannot
    // displace the engine name or share its truncation boundary.
    const labels = (index: number) =>
      Array.from(
        dom.window.document
          .querySelectorAll('.stub-row')
          [index].querySelectorAll('.stub-cell:nth-child(2) .stub-tooltip'),
        (node) => node.textContent
      );
    assert.deepEqual(labels(0), [deploymentName]);
    assert.deepEqual(labels(3), ['kimi/kimi-k3', providerName]);
    rows.slice(0, 3).forEach((row) => assert.match(row, /replicas 2\/4/));
    assert.doesNotMatch(rows[3], /replicas/);
    assert.match(rows[0], /routes.observe.primary/);
    assert.match(rows[3], /routes.observe.backup/);
    assert.match(rows[3], /routes.observe.failover/);
    assert.doesNotMatch(rows[3], /trigger|5xx/);
    assert.match(rows[3], /routes.observe.enabled/);
    assert.doesNotMatch(rows[3], /weight/);
    assert.ok(
      dom.window.document.querySelector(
        'a[href="/gateway/providers?provider_id=7"]'
      )
    );
    assert.ok(
      dom.window.document.querySelector(
        'a[href="/models/deployments/detail?id=179"]'
      )
    );
    assert.match(rows[0], /qwen3-8b/);
    assert.doesNotMatch(rows[0], /LoRA/);
    assert.match(rows[1], /qwen3-8b:devops/);
    assert.match(rows[1], /LoRA/);
    assert.match(rows[2], /qwen3-8b:medical/);
    assert.match(rows[2], /LoRA/);
    assert.match(rows[3], /kimi\/kimi-k3/);
    assert.doesNotMatch(rows[3], /LoRA/);
  } finally {
    await act(async () => root.unmount());
  }
});
