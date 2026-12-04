import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

const registerLegacyDeployment = mock.fn(async (_id: number) => ({}));
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: { id: string }) => id }),
    Link: ({ to, children }: any) => createElement('a', { href: to }, children)
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    useSubmitLock: () => ({
      loading: false,
      guard: (callback: () => void) => callback(),
      run: (callback: () => Promise<void>) => callback()
    })
  }
});
mock.module(
  new URL(
    '../../../../components/deployment/revisions/services/index.ts',
    import.meta.url
  ).href,
  {
    namedExports: { registerLegacyDeployment }
  }
);
const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  getComputedStyle: { configurable: true, value: dom.window.getComputedStyle },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  Element: { configurable: true, value: dom.window.Element },
  SVGElement: { configurable: true, value: dom.window.SVGElement },
  ShadowRoot: { configurable: true, value: dom.window.ShadowRoot },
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

const LegacyPDRegistration = (await import('../legacy-pd-registration.tsx'))
  .default;

test('legacy PD registration reviews known and missing data before sending a write', async () => {
  const container = document.getElementById('root')!;
  const root = createRoot(container);
  const onRegistered = mock.fn();
  const render = (status?: 'registered' | 'incomplete' | 'stopped') =>
    act(async () =>
      root.render(
        createElement(LegacyPDRegistration, {
          modelId: 42,
          registration: status
            ? { status, known: ['runner image'], missing: ['router version'] }
            : null,
          onRegistered
        })
      )
    );
  try {
    await render();
    assert.equal(container.textContent, '');
    await render('registered');
    assert.match(
      container.textContent || '',
      /models\.revisions\.legacy\.registered/
    );
    assert.match(container.textContent || '', /router version/);
    assert.match(
      container.textContent || '',
      /models\.revisions\.legacy\.previewBeforeRestart/
    );
    assert.equal(container.querySelector('button'), null);
    assert.equal(container.querySelector('a'), null);

    await render('stopped');
    assert.equal(container.querySelector('button'), null);
    assert.match(container.textContent || '', /router version/);
    assert.doesNotMatch(
      container.textContent || '',
      /models\.revisions\.legacy\.previewBeforeRestart/
    );
    const preview = container.querySelector('a')!;
    assert.equal(preview.textContent, 'models.revisions.legacy.previewStart');
    assert.equal(
      preview.getAttribute('href'),
      '/models/deployments?previewPDStart=42'
    );
    assert.equal(registerLegacyDeployment.mock.callCount(), 0);

    await render('incomplete');
    assert.match(
      container.textContent || '',
      /models\.revisions\.legacy\.incomplete/
    );
    await act(async () => container.querySelector('button')!.click());
    const dialog = document.querySelector('[role="dialog"]')!;
    assert.match(dialog.textContent || '', /runner image/);
    assert.match(dialog.textContent || '', /router version/);
    assert.equal(registerLegacyDeployment.mock.callCount(), 0);

    await act(async () =>
      dialog.querySelector<HTMLButtonElement>('button.ant-btn-primary')!.click()
    );
    assert.deepEqual(registerLegacyDeployment.mock.calls[0].arguments, [42]);
    assert.equal(onRegistered.mock.callCount(), 1);
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
  }
});
