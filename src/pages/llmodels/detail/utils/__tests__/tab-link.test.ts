import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  linkableTabs,
  paramsOfDeployment,
  paramsOfTab,
  requestOfLink,
  tabOfLink
} from '../tab-link';

const params = (query: string) => new URLSearchParams(query);
const open = linkableTabs({ scaling: false, benchmark: false, traces: true });
const owner = linkableTabs({ scaling: true, benchmark: true, traces: false });
const admin = linkableTabs({ scaling: true, benchmark: true, traces: true });

test('without a plugin only the configuration is linked to', () => {
  assert.deepEqual(open, ['configuration']);
  for (const tab of [
    'scaling',
    'benchmark',
    'request-traces',
    'monitoring',
    'x'
  ]) {
    assert.equal(tabOfLink(params(`id=7&tab=${tab}`), open), 'overview');
  }
  assert.equal(
    tabOfLink(params('id=7&tab=configuration'), open),
    'configuration'
  );
});

test('a tab the user may not see opens the overview', () => {
  assert.equal(tabOfLink(params('tab=scaling'), owner), 'scaling');
  assert.equal(tabOfLink(params('tab=request-traces'), owner), 'overview');
  assert.equal(
    tabOfLink(params('tab=request-traces'), admin),
    'request-traces'
  );
});

test('the address names the linked tabs and forgets their details', () => {
  assert.equal(
    paramsOfTab(params('id=7'), 'scaling', admin)?.toString(),
    'id=7&tab=scaling'
  );
  assert.equal(
    paramsOfTab(params('id=7&tab=scaling'), 'benchmark', admin)?.toString(),
    'id=7&tab=benchmark'
  );
  assert.equal(paramsOfTab(params('id=7&tab=scaling'), 'scaling', admin), null);
  assert.equal(paramsOfTab(params('id=7'), 'monitoring', admin), null);
  // Opened by a click, the traces leave the address as it was.
  assert.equal(paramsOfTab(params('id=7'), 'request-traces', admin), null);
  assert.equal(
    paramsOfTab(
      params('id=7&tab=scaling&section=events'),
      'gpu',
      admin
    )?.toString(),
    'id=7'
  );
});

test('another deployment keeps the tab but not what was looked for', () => {
  const next = (query: string) =>
    paramsOfDeployment(params(query), 8, admin).toString();
  assert.equal(next('id=7&tab=scaling&section=events'), 'id=8&tab=scaling');
  assert.equal(next('id=7&tab=request-traces&q=abcdefgh1'), 'id=8');
  assert.equal(next('id=7&tab=nothing'), 'id=8');
});

test('only an identifier is searched for', () => {
  const id = '4bf92f3577b34da6a3ce929d0e0e4736';
  assert.equal(requestOfLink(params(`q=${id}`)), id);
  for (const q of [
    '',
    'short',
    'two words here',
    '<script>alert(1)</script>'
  ]) {
    assert.equal(requestOfLink(new URLSearchParams({ q })), undefined);
  }
});
