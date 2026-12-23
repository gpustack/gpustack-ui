import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { act, createContext, createElement, useContext } from 'react';
import { createRoot } from 'react-dom/client';

const HeaderSlotContext = createContext<any>(null);
const RouteContext = createContext<any>({ title: 'API Keys' });

mock.module('@/layouts/extraRender', {
  namedExports: { ExtraContent: () => createElement('div', null, 'extra') }
});

mock.module('@ant-design/pro-components', {
  namedExports: {
    PageContainer: ({ children }: any) =>
      createElement('div', { 'data-testid': 'page-container' }, children),
    RouteContext
  }
});

mock.module('@gpustack/core-ui', {
  namedExports: {
    HeaderSlotContext,
    HeaderLeft: () => null,
    HeaderRight: () => null,
    usePageContentStyle: () => {},
    useOverlayScroller: () => ({
      initialize: () => ({})
    })
  }
});

mock.module('antd', {
  namedExports: {
    Divider: () => createElement('span', { className: 'divider' })
  }
});

mock.module('../styles/page-box.less', {
  defaultExport: {
    containerWrapper: 'containerWrapper',
    title: 'title',
    left: 'left',
    leftSlot: 'leftSlot',
    defaultTitle: 'defaultTitle',
    right: 'right',
    rightSlot: 'rightSlot',
    divider: 'divider',
    contentWrapper: 'contentWrapper',
    footerSlot: 'footerSlot'
  }
});

const { PageContainerInner } = await import('../page-box.tsx');

test('PageContainerInner mounts footerSlot after contentWrapper and exposes both via HeaderSlotContext', () => {
  const dom = new JSDOM(
    '<!doctype html><html><body><div id="root"></div></body></html>'
  );
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  const prevAct = (globalThis as any).IS_REACT_ACT_ENVIRONMENT;

  (globalThis as any).window = dom.window;
  (globalThis as any).document = dom.window.document;
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

  let observedSlot: any = null;
  const Probe = () => {
    observedSlot = useContext(HeaderSlotContext);
    return createElement('div', { 'data-testid': 'page-child' }, 'rows');
  };

  const mountNode = dom.window.document.getElementById('root')!;
  const root = createRoot(mountNode);

  try {
    act(() => {
      root.render(
        createElement(PageContainerInner, null, createElement(Probe))
      );
    });

    const contentEl = mountNode.querySelector('.contentWrapper');
    const footerEl = mountNode.querySelector('.footerSlot');
    const childEl = mountNode.querySelector('[data-testid="page-child"]');

    assert.ok(contentEl, 'contentWrapper should render');
    assert.ok(footerEl, 'footerSlot should render');
    assert.equal(
      contentEl.nextElementSibling,
      footerEl,
      'footerSlot should sit directly after contentWrapper'
    );
    assert.equal(observedSlot?.contentEl, contentEl);
    assert.equal(observedSlot?.footerEl, footerEl);
    assert.equal(contentEl.contains(childEl), true);
    assert.equal(footerEl.contains(childEl), false);
  } finally {
    act(() => {
      root.unmount();
    });
    (globalThis as any).window = prevWindow;
    (globalThis as any).document = prevDocument;
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = prevAct;
  }
});
