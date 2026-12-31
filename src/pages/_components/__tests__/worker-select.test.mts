import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test, type TestContext } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

let baseSelectProps: any;
let sealSelectProps: any;
const requests: {
  params: Record<string, unknown>;
  signal: AbortSignal;
  skipErrorHandler?: boolean;
  resolve: (response: object) => void;
  reject: () => void;
}[] = [];

mock.module('@gpustack/core-ui', {
  namedExports: {
    BaseSelect: (props: any) => {
      baseSelectProps = props;
      return props.notFoundContent ?? null;
    },
    Select: (props: any) => {
      sealSelectProps = props;
      return props.notFoundContent ?? null;
    }
  }
});
mock.module('antd', {
  namedExports: {
    Button: ({ onClick, children }: any) =>
      createElement('button', { onClick }, children)
  }
});
mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
mock.module('@/pages/resources/apis', {
  namedExports: {
    queryWorkersList: (params: any, { signal, skipErrorHandler }: any) =>
      new Promise((resolve, reject) =>
        requests.push({ params, signal, skipErrorHandler, resolve, reject })
      )
  }
});

const { default: WorkerSelect } = await import('../worker-select.tsx');

async function setupDom(t: TestContext) {
  requests.length = 0;
  baseSelectProps = null;
  sealSelectProps = null;
  const dom = new JSDOM('<div id="root"></div>');
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true
  });
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
    dom.window.close();
  });
  return root;
}

test('form control forwards state filter, keeps pinnedOption while closed, and emits selected option', async (t) => {
  const root = await setupDom(t);
  const selectedOptions: any[] = [];
  const changedValues: any[] = [];

  await act(async () => {
    root.render(
      createElement(WorkerSelect, {
        control: 'form',
        clusterId: 3,
        state: 'ready',
        value: 10,
        pinnedOption: { label: 'worker-10', value: 10 },
        onChange: (val) => changedValues.push(val),
        onSelectOption: (opt) => selectedOptions.push(opt)
      })
    );
  });

  // Closed form select keeps pinnedOption so Antd renders the label, not raw id.
  assert.equal(requests.length, 0);
  assert.deepEqual(sealSelectProps.options, [
    { label: 'worker-10', value: 10 }
  ]);
  assert.equal(
    sealSelectProps.labelRender({ value: 10, label: undefined }),
    'worker-10'
  );

  // Opening fetches page 1 with state=ready.
  await act(async () => sealSelectProps.onOpenChange(true));
  assert.equal(requests.length, 1);
  assert.deepEqual(requests[0].params, {
    page: 1,
    perPage: 20,
    sort_by: 'name',
    cluster_id: 3,
    search: undefined,
    state: 'ready'
  });

  await act(async () => {
    requests[0].resolve({
      items: [
        { id: 10, name: 'worker-10' },
        { id: 11, name: 'worker-11' }
      ],
      pagination: { totalPage: 1 }
    });
  });

  await act(async () => sealSelectProps.onChange(11));
  assert.deepEqual(changedValues, [11]);
  assert.deepEqual(selectedOptions, [{ label: 'worker-11', value: 11 }]);
});

test('changing clusterId aborts in-flight worker request and clears options', async (t) => {
  const root = await setupDom(t);

  await act(async () => {
    root.render(
      createElement(WorkerSelect, {
        control: 'form',
        clusterId: 1,
        state: 'ready'
      })
    );
  });

  await act(async () => sealSelectProps.onOpenChange(true));
  assert.equal(requests.length, 1);
  assert.equal(requests[0].signal.aborted, false);

  await act(async () => {
    root.render(
      createElement(WorkerSelect, {
        control: 'form',
        clusterId: 2,
        state: 'ready'
      })
    );
  });

  assert.equal(requests[0].signal.aborted, true);
  assert.deepEqual(sealSelectProps.options, []);
  assert.equal(baseSelectProps, null);
});

test('changing clusterId while open aborts prior request and reloads page 1, and clear normalizes null to undefined', async (t) => {
  const root = await setupDom(t);
  const changedValues: any[] = [];
  const selectedOptions: any[] = [];

  await act(async () => {
    root.render(
      createElement(WorkerSelect, {
        control: 'form',
        clusterId: 1,
        state: 'ready',
        onChange: (val) => changedValues.push(val),
        onSelectOption: (opt) => selectedOptions.push(opt)
      })
    );
  });

  await act(async () => sealSelectProps.onOpenChange(true));
  assert.equal(requests.length, 1);

  // Switch clusterId while dropdown is still open -> aborts req 0 and starts req 1 for cluster 2.
  await act(async () => {
    root.render(
      createElement(WorkerSelect, {
        control: 'form',
        clusterId: 2,
        state: 'ready',
        onChange: (val) => changedValues.push(val),
        onSelectOption: (opt) => selectedOptions.push(opt)
      })
    );
  });

  assert.equal(requests[0].signal.aborted, true);
  assert.equal(requests.length, 2);
  assert.equal(requests[1].params.cluster_id, 2);
  assert.equal(requests[1].params.page, 1);

  // SealSelect passes null on clear -> WorkerSelect normalizes it to undefined.
  await act(async () => sealSelectProps.onChange(null));
  assert.deepEqual(changedValues, [undefined]);
  assert.deepEqual(selectedOptions, [undefined]);
});
