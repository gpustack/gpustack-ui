import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

const dom = new JSDOM('<html><body></body></html>');
Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  IS_REACT_ACT_ENVIRONMENT: true
});
after(() => dom.window.close());

mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
mock.module(
  new URL('../../../backends/config/index.ts', import.meta.url).href,
  {
    namedExports: {
      BackendSourceLabelMap: {},
      BackendSourceValueMap: { CUSTOM: 'custom', USER_DEFINED: 'user_defined' }
    }
  }
);
const requests = new Map<
  number,
  ReturnType<typeof Promise.withResolvers<any>>
>();
mock.module(new URL('../../apis/index.ts', import.meta.url).href, {
  namedExports: {
    queryBackendList: ({ cluster_id }: { cluster_id: number }) => {
      const request = Promise.withResolvers<any>();
      requests.set(cluster_id, request);
      return request.promise;
    }
  }
});
const { default: useQueryBackends } = await import('../use-query-backends.ts');
const response = (backend_name: string) => ({ items: [{ backend_name }] });

async function mount() {
  const root = createRoot(document.createElement('div'));
  let options: ReturnType<typeof useQueryBackends>;
  function Form() {
    options = useQueryBackends();
    return null;
  }
  await act(async () => root.render(createElement(Form)));
  return {
    load: (id: number, current?: () => boolean) => {
      let pending!: ReturnType<typeof options.getBackendOptions>;
      act(() => {
        pending = options.getBackendOptions({ cluster_id: id }, current);
      });
      return pending;
    },
    names: () => [
      options.flatBackendOptions.map((o) => o.value),
      options.backendOptions.flatMap((g) => g.options.map((o) => o.value))
    ],
    unmount: () => act(async () => root.unmount())
  };
}

for (const outcome of ['success', 'failure']) {
  test(`a late ${outcome} from the previous cluster preserves the current backend choices`, async (t) => {
    const form = await mount();
    t.after(form.unmount);
    const first = form.load(1);
    const second = form.load(2);
    await act(async () => {
      requests.get(2)!.resolve(response('B-only'));
      await second;
    });
    assert.deepEqual(form.names(), [['B-only'], ['B-only']]);
    await act(async () => {
      if (outcome === 'success') requests.get(1)!.resolve(response('A-only'));
      else requests.get(1)!.reject(new Error('A unavailable'));
      await first;
    });
    assert.deepEqual(form.names(), [['B-only'], ['B-only']]);
  });
}

test('a closed form cannot replace the backend groups in a newly opened form', async (t) => {
  const first = await mount();
  const previous = first.load(1);
  await first.unmount();
  const current = await mount();
  t.after(current.unmount);
  const next = current.load(2);
  await act(async () => {
    requests.get(2)!.resolve(response('B-only'));
    await next;
    requests.get(1)!.resolve(response('A-only'));
    await previous;
  });
  assert.deepEqual(current.names(), [['B-only'], ['B-only']]);
});

test('a missing backend list clears the form and keeps catalog initialization unready', async (t) => {
  const form = await mount();
  t.after(form.unmount);
  const first = form.load(1);
  await act(async () => {
    requests.get(1)!.resolve(response('A-only'));
    await first;
  });
  for (const guard of [undefined, () => true]) {
    const refresh = form.load(1, guard);
    await act(async () => {
      requests.get(1)!.resolve(guard ? undefined : {});
      assert.deepEqual(await refresh, guard ? undefined : []);
    });
    assert.deepEqual(form.names(), [[], []]);
  }
});

test('switching clusters clears old choices immediately while refreshing the same cluster keeps them', async (t) => {
  const form = await mount();
  t.after(form.unmount);
  const first = form.load(1);
  await act(async () => {
    requests.get(1)!.resolve(response('A-only'));
    await first;
  });
  const refresh = form.load(1);
  assert.deepEqual(form.names(), [['A-only'], ['A-only']]);
  const second = form.load(2);
  assert.deepEqual(form.names(), [[], []]);
  await act(async () => {
    requests.get(1)!.resolve(response('A-only'));
    requests.get(2)!.resolve(response('B-only'));
    await Promise.all([refresh, second]);
  });
  assert.deepEqual(form.names(), [['B-only'], ['B-only']]);
});

test('the cluster seed and drawer share an in-flight lookup and keep their own validity checks', async (t) => {
  const form = await mount();
  t.after(form.unmount);
  const seed = form.load(1);
  const lookup = requests.get(1)!;
  const open = form.load(1, () => true);
  let active = true;
  const closed = form.load(1, () => active);
  active = false;
  assert.equal(requests.get(1), lookup);
  await act(async () => {
    lookup.resolve(response('A-only'));
    const [seedOptions, openOptions, stale] = await Promise.all([
      seed,
      open,
      closed
    ]);
    assert.equal(seedOptions?.[0].value, 'A-only');
    assert.equal(openOptions?.[0].value, 'A-only');
    assert.equal(stale, undefined);
  });
  assert.deepEqual(form.names(), [['A-only'], ['A-only']]);
});
