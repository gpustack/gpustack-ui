import assert from 'node:assert/strict';
import { test } from 'node:test';
import type {
  RouteDetails,
  RouteObservation,
  UsageEvidence
} from '../../config/observations';
const {
  observedState,
  reportedCounts,
  percent,
  tone,
  trafficState,
  parseRouteQuery,
  splitIDs
} = await import('../observations.ts');

const timestamp = '2026-12-23T01:17:30Z';

function summary(overrides: Partial<UsageEvidence> = {}): RouteObservation {
  const pool = {
    local_total: 1,
    local_ready: 1,
    external_enabled: 0,
    external_total: 0
  };
  return {
    route_id: 99,
    control: { primary: { ...pool }, backup: { ...pool }, flags: [] },
    usage: {
      status: 'available',
      start: '2026-12-23T01:15:00Z',
      end: '2026-12-23T01:30:00Z',
      last_backup_at: null,
      last_primary_at: null,
      ...overrides
    }
  };
}

test('a ready primary and a reported backup call are independent signals', () => {
  const ob = summary({ last_backup_at: timestamp });
  assert.equal(observedState(ob), 'primary_ready');
  assert.equal(trafficState(ob), 'backupObserved');
  ob.control.flags = ['primary_unready'];
  assert.equal(observedState(ob), 'primary_unready');
  assert.equal(trafficState(ob), 'backupObserved');
  ob.control.flags = ['no_ready_target', 'backup_unready', 'primary_unready'];
  assert.equal(tone(observedState(ob)), 'error');
});

test('external targets cannot be declared reachable from the control data', () => {
  const ob = summary();
  ob.control.primary.external_total = 1;
  ob.control.primary.external_enabled = 1;
  ob.control.flags = ['external_unverified'];
  assert.equal(tone(observedState(ob)), 'inactive');
});

test('missing usage, absent configuration and observed primary calls are distinct', () => {
  const ob = summary();
  assert.equal(trafficState(ob), 'noReports');
  assert.equal(
    trafficState(summary({ last_primary_at: timestamp })),
    'noBackupObserved'
  );
  ob.usage = null;
  assert.equal(trafficState(ob), 'unavailable');
  ob.control.backup.local_total = 0;
  assert.equal(trafficState(ob), 'noBackup');
});

test('partial reports only establish positive backup evidence', () => {
  assert.equal(trafficState(summary({ status: 'partial' })), 'partial');
  assert.equal(
    trafficState(summary({ status: 'partial', last_backup_at: timestamp })),
    'backupObserved'
  );
  for (const status of ['limited', 'insufficient'] as const) {
    assert.equal(
      trafficState(summary({ status, last_backup_at: timestamp })),
      status
    );
  }
});

test('do not display misleading totals for limited or ambiguous time windows', () => {
  const counts = {
    requests: 3,
    backup_requests: 1,
    backup_success: 1,
    primary_success: 2,
    no_success: 0,
    unknown: 1
  };
  const data: RouteDetails = {
    ...summary({ status: 'partial' }),
    as_of: timestamp,
    window: counts,
    minutes: [],
    targets: []
  };
  assert.deepEqual(reportedCounts(data), counts);
  assert.equal(reportedCounts({ ...data, usage: null }), null);
  for (const status of ['limited', 'insufficient'] as const)
    assert.equal(reportedCounts({ ...data, ...summary({ status }) }), null);
});

test('zero requests do not display as zero percent', () => {
  assert.equal(percent(0, 0), '—');
  assert.notEqual(percent(0, 10), '—');
  assert.equal(
    percent(240, 1000),
    new Intl.NumberFormat(undefined, { style: 'percent' }).format(0.24)
  );
});
test('the route table accepts only positive IDs and known attention filters', () => {
  const a = parseRouteQuery(
    new URLSearchParams(
      'route_id=17&model_id=6&provider_id=4&attention=control&org_id=5&tab=events'
    )
  );
  assert.deepEqual(a, {
    ids: { route_id: 17, model_id: 6, provider_id: 4 },
    attention: 'control'
  });
  assert.deepEqual(
    parseRouteQuery(
      new URLSearchParams(
        'route_id=-1&model_id=1.2&provider_id=Infinity&attention=takeover'
      )
    ),
    { ids: {}, attention: '' }
  );
});
test('bulk requests are bounded and do not duplicate a watched route', () => {
  const ids = Array.from({ length: 201 }, (_, i) => 201 - i);
  const batches = splitIDs([...ids, 17, 17, 120]);
  assert.deepEqual(
    batches.map((b) => b.length),
    [100, 100, 1]
  );
  assert.deepEqual(batches.flat(), ids.reverse());
  assert.deepEqual(splitIDs([]), []);
});
