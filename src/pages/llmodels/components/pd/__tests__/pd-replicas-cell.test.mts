import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, Fragment } from 'react';
import { createRoot } from 'react-dom/client';

const empty = () => null;
const passChildren = ({ children }: any) =>
  createElement(Fragment, null, children);

mock.module('@ant-design/icons', {
  namedExports: {
    CheckOutlined: empty,
    ClockCircleOutlined: empty,
    EditOutlined: empty,
    FormOutlined: empty,
    InfoCircleOutlined: empty,
    SyncOutlined: empty,
    UndoOutlined: empty,
    WarningOutlined: (props: any) =>
      createElement('span', { 'data-warning-icon': true, ...props })
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    config: {
      StatusColorMap: {
        transitioning: { text: '#1677ff' }
      }
    },
    StatusDot: ({ statusValue }: any) =>
      createElement('span', null, statusValue.text)
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});
mock.module('antd', {
  namedExports: {
    Button: ({ children, onClick, disabled, loading, ...rest }: any) =>
      createElement(
        'button',
        {
          type: 'button',
          onClick,
          disabled: !!disabled,
          'data-loading': loading ? 'true' : undefined,
          ...rest
        },
        children
      ),
    Flex: ({
      children,
      component = 'div',
      vertical: _vertical,
      align: _align,
      justify: _justify,
      gap: _gap,
      wrap: _wrap,
      ...rest
    }: any) => createElement(component, rest, children),
    InputNumber: ({ value, onChange, 'aria-label': ariaLabel }: any) =>
      createElement('input', {
        type: 'number',
        'aria-label': ariaLabel,
        defaultValue: value,
        onInput: (event: any) => onChange(Number(event.currentTarget.value))
      }),
    Tooltip: passChildren
  }
});
mock.module('antd-style', {
  namedExports: {
    createStyles: () => () => ({
      styles: {
        roles: 'roles',
        count: 'count',
        fixed: 'fixed',
        draining: 'draining'
      }
    })
  }
});
mock.module(
  new URL('../../../hooks/use-query-pd-modes.ts', import.meta.url).href,
  {
    defaultExport: () => ({
      getPDModes: async () => [],
      findMode: () => undefined
    })
  }
);
mock.module(new URL('../role-status-detail.tsx', import.meta.url).href, {
  defaultExport: empty
});

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

const { default: PDReplicasCell } = await import('../pd-replicas-cell.tsx');
const { markerTexts } = await import('../pd-markers.tsx');

const pdRecord = {
  id: 1,
  name: 'pd-model',
  replicas: 1,
  roles: [
    { name: 'prefill', replicas: 1 },
    { name: 'decode', replicas: 1 },
    { name: 'router', replicas: 1 }
  ],
  role_status: {
    prefill: { ready: 1, desired: 1 },
    decode: { ready: 1, desired: 1 },
    router: { ready: 1, desired: 1 }
  }
} as any;

test('hybrid fallback and ratio warnings share a keyboard-focusable marker', async (t) => {
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => act(async () => root.unmount()));
  const degradations = ['ratio_unmet', 'hybrid_fallback'];
  const markers = markerTexts(
    { formatMessage: ({ id }: { id: string }) => id } as any,
    false,
    degradations,
    true
  );

  await act(async () =>
    root.render(
      createElement(PDReplicasCell, {
        record: pdRecord,
        markers,
        status: 'success',
        onSave: async () => {}
      })
    )
  );

  const warningWrapper = document.querySelector<HTMLElement>('[role="img"]')!;
  assert.ok(warningWrapper, 'expected accessible warning wrapper');
  assert.equal(warningWrapper.tabIndex, 0);
  assert.equal(
    warningWrapper.getAttribute('aria-label'),
    'models.pd.degraded.ratio; models.pd.degraded.hybridFallback'
  );
});

test('Cancel button is disabled while saving per-role replicas and re-enabled on failure', async (t) => {
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => act(async () => root.unmount()));

  let rejectSave!: (error: Error) => void;
  const onSave = mock.fn(
    () =>
      new Promise<void>((_resolve, reject) => {
        rejectSave = reject;
      })
  );

  await act(async () =>
    root.render(
      createElement(PDReplicasCell, {
        record: pdRecord,
        markers: [],
        status: 'success',
        onSave
      })
    )
  );

  await act(async () => {
    document
      .querySelector<HTMLButtonElement>(
        'button[aria-label="models.table.replicas.edit"]'
      )!
      .click();
  });

  const prefillInput = document.querySelector<HTMLInputElement>(
    'input[aria-label="models.form.roles.prefill"]'
  )!;
  assert.ok(prefillInput, 'expected prefill replica input');
  await act(async () => {
    prefillInput.value = '2';
    prefillInput.dispatchEvent(
      new dom.window.Event('input', { bubbles: true })
    );
  });

  const confirmButton = document.querySelector<HTMLButtonElement>(
    'button[aria-label="common.button.confirm"]'
  )!;
  const cancelButton = document.querySelector<HTMLButtonElement>(
    'button[aria-label="common.button.cancel"]'
  )!;
  assert.equal(confirmButton.disabled, false);
  assert.equal(cancelButton.disabled, false);

  await act(async () => {
    confirmButton.click();
  });
  assert.equal(onSave.mock.callCount(), 1);
  assert.equal(cancelButton.disabled, true);

  await act(async () => {
    rejectSave(new Error('save failed'));
    await Promise.resolve();
  });
  assert.equal(cancelButton.disabled, false);
});

test('PDReplicasCell displays the bound recipe membership policy over mode defaults', async (t) => {
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });

  await act(async () =>
    root.render(
      createElement(PDReplicasCell, {
        record: {
          ...pdRecord,
          pd_membership_update: 'restart'
        },
        mode: 'sglang-mooncake',
        markers: [],
        status: 'success',
        onSave: async () => {}
      })
    )
  );

  await act(async () => {
    document
      .querySelector<HTMLButtonElement>(
        'button[aria-label="models.table.replicas.edit"]'
      )!
      .click();
  });

  assert.ok(
    document.querySelector('[aria-label="models.pd.membership.restart"]'),
    'expected restart membership notice icon in replica editor'
  );
});
