import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

const offer = (id: string) => ({ id });
const pageOf = (currentPage: number, totalPages: number, ids: string[]) => ({
  items: ids.map(offer),
  pagination: { currentPage, totalPages, perPage: 2, totalRecords: 5 }
});

let respond: (page?: number) => any = () => undefined;

const request = mock.fn(async (_url: string, options: any) =>
  respond(options?.params?.page)
);
mock.module('@umijs/max', { namedExports: { request } });
mock.module('@gpustack/core-ui', { namedExports: { icons: {} } });

const { queryCloudInstanceTypes } = await import('../index.ts');

test('Fluence offers walk every page by number and merge the items', async () => {
  const pages: Record<number, any> = {
    1: pageOf(1, 3, ['a', 'b']),
    2: pageOf(2, 3, ['c', 'd']),
    3: pageOf(3, 3, ['e'])
  };
  respond = (page) => pages[page || 1];
  request.mock.resetCalls();

  const res: any = await queryCloudInstanceTypes({
    id: 4,
    provider: 'Fluence'
  });

  assert.deepEqual(
    res.items.map((item: any) => item.id),
    ['a', 'b', 'c', 'd', 'e']
  );
  assert.equal(res.pagination.currentPage, 3);
  assert.equal(request.mock.callCount(), 3);
  const [url, first] = request.mock.calls[0].arguments;
  assert.equal(url, '/cloud-credentials/4/provider-proxy/v3/gpu/offers');
  assert.deepEqual(first.params, { workload: 'vm', perPage: 500 });
  assert.deepEqual(request.mock.calls[1].arguments[1].params, {
    workload: 'vm',
    perPage: 500,
    page: 2
  });
});

test('a single page is returned after one request', async () => {
  const only = pageOf(1, 1, ['a']);
  respond = () => only;
  request.mock.resetCalls();
  const res = await queryCloudInstanceTypes({ id: 4, provider: 'Fluence' });
  assert.equal(res, only);
  assert.equal(request.mock.callCount(), 1);
});

test('a malformed follow-up page keeps the loaded offers and warns', async () => {
  respond = (page) =>
    page === 2 ? { error: 'rate_limited' } : pageOf(1, 3, ['a', 'b']);
  request.mock.resetCalls();
  const warn = mock.method(console, 'warn', () => {});
  const res: any = await queryCloudInstanceTypes({
    id: 4,
    provider: 'Fluence'
  });
  assert.deepEqual(
    res.items.map((item: any) => item.id),
    ['a', 'b']
  );
  assert.equal(res.error, undefined);
  assert.equal(request.mock.callCount(), 2);
  assert.match(String(warn.mock.calls[0].arguments[0]), /invalid page 2/);
  warn.mock.restore();
});

test('a walk past the page cap fails loudly', async () => {
  respond = (page) => pageOf(page || 1, 99, ['x']);
  request.mock.resetCalls();
  await assert.rejects(
    queryCloudInstanceTypes({ id: 4, provider: 'Fluence' }),
    /exceeded 20 pages/
  );
});
