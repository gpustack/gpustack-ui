import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  instancesOrStandIn,
  isStandIn,
  withStandIns
} from '../rows-without-replicas';

const opens = (row: any) => row.opens === true;

test('a row that opens without replicas lists a stand-in, never shown', () => {
  const [item] = instancesOrStandIn(
    { id: 3, replicas: 0, opens: true } as any,
    [],
    opens
  );
  assert.equal(item.model_id, 3);
  assert.equal(isStandIn(item), true);
  assert.equal(isStandIn({ id: 1, model_id: 3 }), false);
});

test('rows keep their own instances, and other rows get no stand-in', () => {
  const instance = { id: 1, model_id: 3 } as any;
  assert.deepEqual(
    instancesOrStandIn(
      { id: 3, replicas: 0, opens: true } as any,
      [instance],
      opens
    ),
    [instance]
  );
  assert.deepEqual(
    instancesOrStandIn({ id: 4, replicas: 0 } as any, [], opens),
    []
  );
  assert.deepEqual(
    instancesOrStandIn({ id: 5, replicas: 1, opens: true } as any, [], opens),
    []
  );
});

test('the watched list gains a stand-in only where one is needed', () => {
  const instances: any[] = [{ id: 1, model_id: 3 }];
  const rows: any[] = [
    { id: 3, replicas: 0, opens: true },
    { id: 4, replicas: 0, opens: true },
    { id: 5, replicas: 0 },
    { id: 6, replicas: 2, opens: true }
  ];
  const all = withStandIns(instances, rows, opens);
  assert.deepEqual(
    all.filter(isStandIn).map((item) => item.model_id),
    [4]
  );
  // Nothing to add leaves the list as it was.
  assert.equal(withStandIns(instances, [rows[2]], opens), instances);
});
