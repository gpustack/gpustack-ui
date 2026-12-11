import type dayjs from 'dayjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyFilterPatch,
  type AuditQueryParams,
  patchTouchesTag
} from '../config/audit-query';

const range = [undefined, undefined] as unknown as [dayjs.Dayjs, dayjs.Dayjs];

const query = (
  overrides: Partial<AuditQueryParams> = {}
): AuditQueryParams => ({
  dateRange: range,
  tagValue: '',
  requestId: '',
  page: 3,
  perPage: 20,
  ...overrides
});

test('a change that does not mention the status keeps the one in effect', () => {
  const narrowed = query({ statusCode: 500 });

  const byRoute = applyFilterPatch(narrowed, { routeId: 5 });
  assert.equal(byRoute.statusCode, 500);
  assert.equal(byRoute.routeId, 5);

  const byRange = applyFilterPatch(byRoute, { dateRange: range });
  assert.equal(byRange.statusCode, 500);
});

test('a change that does not mention the status class keeps it', () => {
  const narrowed = query({ status: 'failure' });

  const next = applyFilterPatch(narrowed, { clusterId: 9 });

  assert.equal(next.status, 'failure');
  assert.equal(next.statusCode, undefined);
  assert.equal(next.clusterId, 9);
});

test('an exact code replaces the class, and a class replaces the code', () => {
  const byCode = applyFilterPatch(query({ status: 'failure' }), {
    statusCode: 500,
    status: undefined
  });
  assert.equal(byCode.statusCode, 500);
  assert.equal(byCode.status, undefined);

  const byClass = applyFilterPatch(byCode, {
    statusCode: null,
    status: 'success'
  });
  assert.equal(byClass.statusCode, undefined);
  assert.equal(byClass.status, 'success');
});

test('clearing the status drops it and nothing else', () => {
  const next = applyFilterPatch(query({ statusCode: 500, routeId: 5 }), {
    statusCode: null,
    status: undefined
  });

  assert.equal(next.statusCode, undefined);
  assert.equal(next.status, undefined);
  assert.equal(next.routeId, 5);
});

test('picking a tag key keeps it and clears the value typed for the old one', () => {
  const next = applyFilterPatch(query({ tagKey: 'app_id', tagValue: 'web' }), {
    tagKey: 'user-agent'
  });

  assert.equal(next.tagKey, 'user-agent');
  assert.equal(next.tagValue, '');
  assert.equal(patchTouchesTag({ tagKey: 'user-agent' }), true);
});

test('clearing the tag key drops the pair', () => {
  const next = applyFilterPatch(query({ tagKey: 'app_id', tagValue: 'web' }), {
    tagKey: null
  });

  assert.equal(next.tagKey, undefined);
  assert.equal(next.tagValue, '');
});

test('a change that does not mention the tag keeps the pair', () => {
  const next = applyFilterPatch(query({ tagKey: 'app_id', tagValue: 'web' }), {
    requestMethod: 'POST'
  });

  assert.equal(next.tagKey, 'app_id');
  assert.equal(next.tagValue, 'web');
  assert.equal(patchTouchesTag({ requestMethod: 'POST' }), false);
});

test('the patch leaves paging and the text filters to their own handlers', () => {
  const next = applyFilterPatch(
    query({ requestId: 'req-1', requestPath: '/v1/*' }),
    { routeId: 5 }
  );

  assert.equal(next.page, 3);
  assert.equal(next.requestId, 'req-1');
  assert.equal(next.requestPath, '/v1/*');
});
