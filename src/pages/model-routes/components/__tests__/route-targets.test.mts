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
    StatusTag: ({ statusValue }: any) =>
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
    useIntl: () => ({ formatMessage: ({ id }: { id: string }) => id })
  }
});

const dom = new JSDOM('<!doctype html><div id="root"></div>', {
  url: 'http://localhost/'
});
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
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
  try {
    await act(async () => {
      root.render(
        createElement(RouteTargets, {
          onSelect: () => {},
          modelList: [{ label: 'qwen3-8b', value: 179 }],
          sourceModels: [
            { value: 'deployments', providerType: 'deployments' },
            { value: 7, providerType: 'openai' }
          ],
          dataList: [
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
            } as any,
            {
              id: 4,
              name: 'route-target-provider',
              provider_id: 7,
              overridden_model_name: 'kimi/kimi-k3',
              weight: 100,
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
    assert.match(rows[0], /qwen3-8b/);
    assert.doesNotMatch(rows[0], /LoRA/);
    assert.match(rows[1], /qwen3-8b:devops/);
    assert.match(rows[1], /LoRA/);
    assert.match(rows[2], /qwen3-8b:medical/);
    assert.match(rows[2], /LoRA/);
    assert.match(rows[3], /kimi\/kimi-k3/);
    assert.doesNotMatch(rows[3], /LoRA/);

    const statusSubGrid = dom.window.document.querySelector(
      '.stub-row > div[style*="grid-template-columns"]'
    ) as HTMLElement | null;
    assert.ok(statusSubGrid, 'expected merged middle sub-grid');
    assert.match(
      statusSubGrid.style.gridTemplateColumns,
      /minmax\(max-content,\s*3fr\)/
    );
    assert.equal(statusSubGrid.style.overflow, 'hidden');
  } finally {
    await act(async () => root.unmount());
  }
});
