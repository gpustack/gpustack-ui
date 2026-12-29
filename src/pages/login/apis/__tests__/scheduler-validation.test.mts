import { getDefaultStore } from 'jotai';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

let getConfig = async (): Promise<object> => ({});
const request = mock.fn(
  async (path: string, _options?: { skipErrorHandler?: boolean }) => {
    if (path === '/auth/config') return getConfig();
    assert.equal(path, '/auth/logout');
    return {};
  }
);
const push = mock.fn();
const clearAtomStorage = mock.fn();
mock.module('@umijs/max', { namedExports: { request, history: { push } } });
mock.module('antd', { namedExports: { message: { error: () => {} } } });
mock.module(
  new URL('../../../_components/error-message-content.tsx', import.meta.url)
    .href,
  { defaultExport: () => null }
);
mock.module(new URL('../../../../atoms/utils/index.ts', import.meta.url).href, {
  namedExports: {
    setAtomStorage: (atom: any, value: any) =>
      getDefaultStore().set(atom, value),
    clearAtomStorage,
    clearStorageUserSettings: () => {}
  }
});
mock.module(
  new URL('../../../../utils/access-probes.ts', import.meta.url).href,
  {
    namedExports: { resetAccessProbes: () => {} }
  }
);
mock.module(
  new URL('../../../gpu-service/hooks/use-user-directory.ts', import.meta.url)
    .href,
  {
    namedExports: { resetUserDirectory: () => {} }
  }
);

const { schedulerValidationAtom } = await import('../../../../atoms/system.ts');
const { fetchSchedulerValidation, getSchedulerValidationSession, logout } =
  await import('../index.ts');

const currentPolicy = () => getDefaultStore().get(schedulerValidationAtom);

test('failed public config is retryable and differs from an old API without a policy', async () => {
  await logout();
  getConfig = async () => {
    throw new Error('503');
  };
  await fetchSchedulerValidation();
  assert.equal(currentPolicy(), 'unavailable');
  assert.equal(request.mock.calls.at(-1)?.arguments[1]?.skipErrorHandler, true);
  getConfig = async () => ({});
  await fetchSchedulerValidation();
  assert.equal(currentPolicy(), null);
});

test('logout clears policy and an old session cannot complete or start a config read', async () => {
  let resolveOldConfig!: (value: object) => void;
  getConfig = () => new Promise((resolve) => (resolveOldConfig = resolve));
  const oldSession = getSchedulerValidationSession();
  const old = fetchSchedulerValidation(oldSession);
  await logout();
  assert.equal(currentPolicy(), undefined);
  getConfig = async () => ({ scheduler_validation: 'strict' });
  await fetchSchedulerValidation();
  const reads = request.mock.callCount();
  await fetchSchedulerValidation(oldSession);
  assert.equal(request.mock.callCount(), reads);
  resolveOldConfig({ scheduler_validation: 'warn' });
  await old;
  assert.equal(currentPolicy(), 'strict');
  await logout();
});

test('only a protected request 401 ends the session and fences pending policy reads', async () => {
  const { requestConfig } = await import('../../../../request-config.tsx');
  const unauthorized = (url: string) =>
    requestConfig.errorConfig!.errorHandler!(
      { response: { status: 401, config: { url } } } as any,
      { skipErrorHandler: true }
    );
  getConfig = async () => ({ scheduler_validation: 'warn' });
  await fetchSchedulerValidation();
  const session = getSchedulerValidationSession();
  clearAtomStorage.mock.resetCalls();
  unauthorized('/auth/config');
  assert.equal(getSchedulerValidationSession(), session);
  assert.equal(currentPolicy(), 'warn');
  assert.equal(clearAtomStorage.mock.callCount(), 0);
  assert.equal(push.mock.callCount(), 0);
  let resolveOld!: (value: object) => void;
  getConfig = () => new Promise((resolve) => (resolveOld = resolve));
  const pending = fetchSchedulerValidation();
  unauthorized('/models');
  assert.equal(getSchedulerValidationSession(), session + 1);
  assert.equal(currentPolicy(), undefined);
  assert.equal(clearAtomStorage.mock.callCount(), 1);
  assert.deepEqual(push.mock.calls[0].arguments, ['/login', { replace: true }]);
  resolveOld({ scheduler_validation: 'strict' });
  await pending;
  assert.equal(currentPolicy(), undefined);
});
