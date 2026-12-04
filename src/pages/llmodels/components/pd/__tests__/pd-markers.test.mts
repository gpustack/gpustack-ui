import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { act, createElement, Fragment } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';

const intl = { formatMessage: ({ id }: { id: string }) => id };
const passChildren = ({ children }: any) =>
  createElement(Fragment, null, children);

mock.module('@umijs/max', {
  namedExports: { useIntl: () => intl }
});
mock.module('@gpustack/core-ui', {
  namedExports: { ThemeTag: passChildren }
});
mock.module('antd', {
  namedExports: {
    Flex: passChildren,
    Tooltip: ({ children, title }: any) =>
      createElement(
        'span',
        { 'data-tooltip': typeof title === 'string' ? title : undefined },
        children
      )
  }
});

const {
  default: PDMarkers,
  markerTexts,
  PDDeploymentStatusMarkers
} = await import('../pd-markers.tsx');

for (const degradations of [undefined, null, [], ['pairing_remote']]) {
  test(`no warning or tooltip for ${JSON.stringify(degradations)}`, () => {
    assert.deepEqual(markerTexts(intl as any, false, degradations), []);
    assert.equal(
      renderToStaticMarkup(createElement(PDMarkers, { degradations })),
      ''
    );
  });
}

test('legacy configurations do not add a marker to the deployment list', () => {
  for (const [status, missing] of [
    ['incomplete', ['Frozen PD execution plan']],
    ['stopped', ['Running launch record']],
    ['registered', ['Frozen PD execution plan']],
    ['registered', []]
  ]) {
    const markup = renderToStaticMarkup(
      createElement(PDDeploymentStatusMarkers, {
        record: { id: 42, pd_legacy_status: { status, missing } } as any,
        onOpenHistory() {}
      })
    );
    assert.equal(markup, '');
  }
});

test('a catalog update badge opens history and clears for stale or pinned deployments', async () => {
  const dom = new JSDOM('<div id="root"></div>');
  Object.defineProperties(globalThis, {
    window: { configurable: true, value: dom.window },
    document: { configurable: true, value: dom.window.document },
    IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
  });
  const root = createRoot(document.getElementById('root')!);
  const open = mock.fn();
  const render = (record: any) =>
    act(async () =>
      root.render(
        createElement(PDDeploymentStatusMarkers, {
          record,
          onOpenHistory: open
        })
      )
    );
  try {
    await render({ pd_catalog_update_revision: 2 });
    const button = document.querySelector('button');
    assert.equal(button?.textContent, 'models.revisions.catalog.listUpdate');
    await act(async () => button?.click());
    assert.equal(open.mock.callCount(), 1);
    for (const pending of [
      { stale: true },
      { disaggregation: { recipe_revision: 1 } }
    ]) {
      await render({ pd_catalog_update_revision: 2, ...pending });
      assert.equal(document.querySelector('button'), null);
    }
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
  }
});

for (const [degradations, stale, expected] of [
  [
    ['pairing_remote', 'cache_not_injected'],
    false,
    ['models.pd.degraded.cache']
  ],
  [['pairing_remote'], true, ['models.pd.recreation.paused']],
  [['pairing_remote', 'future_degradation'], false, ['future_degradation']]
] as const) {
  test(`other markers remain visible for ${JSON.stringify({ degradations, stale })}`, () => {
    const reasons = [...degradations];
    assert.deepEqual(markerTexts(intl as any, stale, reasons, true), expected);
    const markup = renderToStaticMarkup(
      createElement(PDMarkers, {
        degradations: reasons,
        stale,
        hasRoles: true
      })
    );
    for (const text of expected) {
      assert.ok(markup.includes(`aria-label="${text}"`));
    }
    assert.doesNotMatch(markup, /pairing_remote|models\.pd\.degraded\.pairing/);
    assert.deepEqual(reasons, degradations);
  });
}
