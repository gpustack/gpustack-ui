import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

const dom = new JSDOM('<main></main>');
Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  IS_REACT_ACT_ENVIRONMENT: true
});
after(() => dom.window.close());

let admin = false;
let plugin = false;
let fail = false;
let delay: Promise<void> | undefined;
const users = [{ id: 1, username: 'admin' }];
const queryUserDirectory = mock.fn(async (params: { page: number }) => {
  assert.deepEqual(params, { page: -1 });
  if (fail) throw new Error('unavailable');
  const items = users.slice();
  await delay;
  return { items };
});
mock.module(new URL('../../../users/apis/index.ts', import.meta.url).href, {
  namedExports: { queryUserDirectory }
});
mock.module(new URL('../../../../plugins/index.ts', import.meta.url).href, {
  namedExports: {
    getGPUStackPlugin: () =>
      plugin ? { listExtraColumns: { gpuInstances: true } } : null
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useAccess: () => ({ canSeeAdmin: admin }),
    useIntl: () => ({ formatMessage: () => 'Creator' })
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    AutoTooltip: ({ children }: { children: ReactNode }) => children,
    ThemeTag: ({ children }: { children: ReactNode }) => children
  }
});

const { default: useCreatorColumn } = await import('../use-creator-column.tsx');
const { default: useUserDirectory, resetUserDirectory } =
  await import('../use-user-directory.ts');
const { default: OwnerTag } = await import('../../components/owner-tag.tsx');
type Row = { creator_id?: number; owner_principal_id?: number };
function Table({ rows }: { rows: Row[] }) {
  const [column] = useCreatorColumn<Row>('gpuInstances');
  return rows.map((row, index) =>
    createElement('div', { key: index }, column?.render(undefined, row))
  );
}

test('the admin creator column refreshes a warm directory for new rows', async () => {
  const container = document.querySelector('main')!;
  const root = createRoot(container);
  async function render(rows: Row[], key = 'list') {
    await act(async () => root.render(createElement(Table, { rows, key })));
    return Array.from(container.children, (cell) => cell.textContent);
  }
  const initial = [{ creator_id: 1 }];
  try {
    await render(initial);
    admin = true;
    plugin = true;
    await render(initial);
    assert.equal(queryUserDirectory.mock.callCount(), 0);

    plugin = false;
    assert.deepEqual(await render(initial), ['admin']);
    assert.equal(queryUserDirectory.mock.callCount(), 1);
    users.push({ id: 2, username: 'alice' }, { id: 3, username: 'bob' });
    const rows = [
      ...initial,
      { creator_id: 2, owner_principal_id: 10 },
      { creator_id: 2 },
      { creator_id: 3 },
      { owner_principal_id: 1 },
      { owner_principal_id: 10 }
    ];
    const labels = ['admin', 'alice', 'alice', 'bob', 'admin', '-'];
    assert.deepEqual(await render(rows), labels);
    assert.deepEqual(await render([...rows]), labels);
    assert.equal(queryUserDirectory.mock.callCount(), 2);

    const missing = [...rows, { creator_id: 4 }];
    fail = true;
    assert.deepEqual(await render(missing), [...labels, '-']);
    assert.deepEqual(await render([...missing, ...initial]), [
      ...labels,
      '-',
      'admin'
    ]);
    assert.equal(queryUserDirectory.mock.callCount(), 3);
    fail = false;
    users.push({ id: 4, username: 'carol' });
    assert.deepEqual(await render([...missing, { creator_id: 4 }]), [
      ...labels,
      'carol',
      'carol'
    ]);
    assert.deepEqual(await render(missing, 'reopened'), [...labels, 'carol']);
    assert.equal(queryUserDirectory.mock.callCount(), 4);

    const deleted = [...missing, { creator_id: 99 }, { creator_id: 100 }];
    await render(deleted, 'reopened');
    assert.deepEqual(await render([...deleted], 'reopened'), [
      ...labels,
      'carol',
      '-',
      '-'
    ]);
    await render(deleted, 'revisited');
    assert.equal(queryUserDirectory.mock.callCount(), 5);
  } finally {
    await act(async () => root.unmount());
  }
});

test('a pending lookup cannot start another request after admin access ends', async () => {
  const container = document.querySelector('main')!;
  const root = createRoot(container);
  const render = (ids: number[]) =>
    act(async () => {
      const rows = ids.map((creator_id) => ({ creator_id }));
      root.render(createElement(Table, { rows }));
    });
  const before = queryUserDirectory.mock.callCount();
  const read = Promise.withResolvers<void>();
  delay = read.promise;
  admin = true;
  try {
    await render([7]);
    await render([7, 8]);
    admin = false;
    await render([7, 8]);
    await act(async () => read.resolve());
    assert.equal(queryUserDirectory.mock.callCount(), before + 1);
  } finally {
    delay = undefined;
    await act(async () => root.unmount());
  }
});

for (const { name, first, next, label, reads } of [
  { name: 'a new account', first: 20, next: 22, label: 'dave', reads: 2 },
  { name: 'the same missing ID', first: 21, next: 21, label: '-', reads: 1 }
]) {
  test(`a row remounts during a directory read with ${name}`, async () => {
    const container = document.querySelector('main')!;
    const root = createRoot(container);
    const render = (key: string, id: number) =>
      act(async () => {
        const rows = [{ creator_id: id }];
        root.render(createElement(Table, { rows, key }));
      });
    const before = queryUserDirectory.mock.callCount();
    const read = Promise.withResolvers<void>();
    delay = read.promise;
    admin = true;
    try {
      await render('first', first);
      if (next !== first) users.push({ id: next, username: label });
      await render('second', next);
      assert.equal(queryUserDirectory.mock.callCount(), before + 1);
      await act(async () => read.resolve());
      assert.equal(container.textContent, label);
      await render('third', next);
      assert.equal(queryUserDirectory.mock.callCount(), before + reads);
    } finally {
      delay = undefined;
      await act(async () => root.unmount());
    }
  });
}

test('resetUserDirectory discards in-flight reads and forces a fresh lookup after logout', async () => {
  const container = document.querySelector('main')!;
  const root = createRoot(container);
  const render = async (rows: Row[], key: string) => {
    await act(async () => root.render(createElement(Table, { rows, key })));
    return Array.from(container.children, (cell) => cell.textContent);
  };
  const staleRead = Promise.withResolvers<void>();
  admin = true;
  plugin = false;
  fail = false;
  resetUserDirectory();
  const before = queryUserDirectory.mock.callCount();
  delay = staleRead.promise;
  try {
    await render([{ creator_id: 1 }], 'session-1');
    assert.equal(queryUserDirectory.mock.callCount(), before + 1);

    await act(async () => {
      resetUserDirectory();
      staleRead.resolve();
    });

    delay = undefined;
    users.push({ id: 30, username: 'erin' });
    assert.deepEqual(
      await render([{ creator_id: 1 }, { creator_id: 30 }], 'session-2'),
      ['admin', 'erin']
    );
    assert.equal(queryUserDirectory.mock.callCount(), before + 2);
  } finally {
    delay = undefined;
    await act(async () => root.unmount());
  }
});

test('OwnerTag refreshes the shared directory for a newly created template owner', async () => {
  const container = document.querySelector('main')!;
  const root = createRoot(container);
  admin = true;
  plugin = false;
  fail = false;
  resetUserDirectory();
  const before = queryUserDirectory.mock.callCount();
  try {
    await act(async () => {
      root.render(createElement(OwnerTag, { ownerId: 1 }));
    });
    assert.equal(container.textContent, 'admin');
    assert.equal(queryUserDirectory.mock.callCount(), before + 1);

    users.push({ id: 31, username: 'frank' });
    await act(async () => {
      root.render(createElement(OwnerTag, { ownerId: 31 }));
    });
    assert.equal(container.textContent, 'frank');
    assert.equal(queryUserDirectory.mock.callCount(), before + 2);
  } finally {
    await act(async () => root.unmount());
  }
});

test('useUserDirectory refreshes once for an array of target IDs and bounds missing entries', async () => {
  const container = document.querySelector('main')!;
  const root = createRoot(container);
  function MultiConsumer({ ids }: { ids: Array<number | null> }) {
    const dir = useUserDirectory(true, ids);
    return ids.map((id, i) =>
      createElement('div', { key: i }, (id != null && dir.get(id)) || '-')
    );
  }
  resetUserDirectory();
  const before = queryUserDirectory.mock.callCount();
  try {
    await act(async () => {
      root.render(createElement(MultiConsumer, { ids: [1] }));
    });
    assert.equal(container.textContent, 'admin');
    assert.equal(queryUserDirectory.mock.callCount(), before + 1);

    users.push({ id: 32, username: 'grace' }, { id: 33, username: 'heidi' });
    await act(async () => {
      root.render(
        createElement(MultiConsumer, { ids: [1, 32, 33, 999, null] })
      );
    });
    assert.deepEqual(
      Array.from(container.children, (el) => el.textContent),
      ['admin', 'grace', 'heidi', '-', '-']
    );
    assert.equal(queryUserDirectory.mock.callCount(), before + 2);

    // Remounting with the same missing ID does not trigger another fetch.
    await act(async () => {
      root.render(
        createElement(MultiConsumer, {
          key: 'remount',
          ids: [1, 32, 33, 999]
        })
      );
    });
    assert.equal(queryUserDirectory.mock.callCount(), before + 2);
  } finally {
    await act(async () => root.unmount());
  }
});
