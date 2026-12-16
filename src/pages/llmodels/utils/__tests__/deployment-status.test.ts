import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ListItem } from '../../config/types';
import { getDeploymentStatus } from '../deployment-status';

const intl = {
  formatMessage: ({ id }: { id: string }) => id
};

const baseModel = {
  id: 1,
  name: 'qwen-test',
  replicas: 2,
  ready_replicas: 2,
  state: 'running'
} as unknown as ListItem;

test('deleting takes precedence over every other deployment state', () => {
  const result = getDeploymentStatus(
    {
      ...baseModel,
      replicas: 0,
      ready_replicas: 0,
      state: 'error',
      state_message: 'boom',
      deleted_at: '2026-04-01T00:00:00Z'
    },
    intl
  );
  assert.deepEqual(result, {
    inactive: false,
    deleting: true,
    status: 'transitioning',
    text: 'models.table.delete.pending',
    message: ''
  });
});

test('manual stop resolves to inactive Stopped without tooltip message', () => {
  const result = getDeploymentStatus(
    {
      ...baseModel,
      replicas: 0,
      ready_replicas: 0,
      state: 'pending'
    },
    intl
  );
  assert.deepEqual(result, {
    inactive: true,
    deleting: false,
    status: 'inactive',
    text: 'models.mymodels.status.inactive',
    message: ''
  });
});

test('scheduled pause and waiting states omit duplicate tooltip message', () => {
  const schedule = {
    enabled: true,
    baseline_replicas: 0,
    rules: []
  };
  const paused = getDeploymentStatus(
    {
      ...baseModel,
      replicas: 0,
      ready_replicas: 0,
      state: 'pending',
      scaling_schedule: { ...schedule, paused: true }
    },
    intl
  );
  assert.deepEqual(paused, {
    inactive: true,
    deleting: false,
    status: 'inactive',
    text: 'models.scaling.paused',
    message: ''
  });

  const waiting = getDeploymentStatus(
    {
      ...baseModel,
      replicas: 0,
      ready_replicas: 0,
      state: 'pending',
      scaling_schedule: { ...schedule, paused: false }
    },
    intl
  );
  assert.deepEqual(waiting, {
    inactive: true,
    deleting: false,
    status: 'inactive',
    text: 'models.scaling.waiting',
    message: ''
  });
});

test('missing replicas is not misclassified as Stopped', () => {
  const result = getDeploymentStatus(
    {
      ...baseModel,
      replicas: undefined as unknown as number,
      ready_replicas: 0,
      state: 'pending'
    },
    intl
  );
  assert.equal(result.inactive, false);
  assert.equal(result.status, 'warning');
  assert.equal(result.text, 'models.state.pending');
  assert.equal(result.message, 'models.state.pending.noReadyInstances');
});

test('stopping/draining (replicas === 0 with ready > 0) does not resolve to Stopped', () => {
  const result = getDeploymentStatus(
    {
      ...baseModel,
      replicas: 0,
      ready_replicas: 1,
      state: 'running'
    },
    intl
  );
  assert.deepEqual(result, {
    inactive: false,
    deleting: false,
    status: 'success',
    text: 'models.state.running',
    message: ''
  });
});

test('missing model.state before first reconciliation falls back by ready count', () => {
  const notReady = getDeploymentStatus(
    {
      ...baseModel,
      replicas: 1,
      ready_replicas: 0,
      state: null
    },
    intl
  );
  assert.deepEqual(notReady, {
    inactive: false,
    deleting: false,
    status: 'warning',
    text: 'models.state.pending',
    message: 'models.state.pending.noReadyInstances'
  });

  const ready = getDeploymentStatus(
    {
      ...baseModel,
      replicas: 1,
      ready_replicas: 1,
      state: null
    },
    intl
  );
  assert.deepEqual(ready, {
    inactive: false,
    deleting: false,
    status: 'success',
    text: 'models.state.running',
    message: ''
  });
});

test('pending with ready > 0 does not emit noReadyInstances fallback', () => {
  const result = getDeploymentStatus(
    {
      ...baseModel,
      replicas: 2,
      ready_replicas: 1,
      state: 'pending'
    },
    intl
  );
  assert.deepEqual(result, {
    inactive: false,
    deleting: false,
    status: 'warning',
    text: 'models.state.pending',
    message: ''
  });
});

test('pending with zero ready instances derives reason from instance states when model state_message is absent', () => {
  const pendingModel = {
    ...baseModel,
    replicas: 2,
    ready_replicas: 0,
    state: 'pending',
    state_message: null
  };

  const unreachable = getDeploymentStatus(pendingModel, intl, {
    instances: [
      { state: 'unreachable', state_message: 'Worker node-1 is unreachable' }
    ]
  });
  assert.equal(unreachable.status, 'warning');
  assert.equal(unreachable.text, 'models.state.pending');
  assert.equal(
    unreachable.message,
    '1 Unreachable\nWorker node-1 is unreachable'
  );

  const mixed = getDeploymentStatus(pendingModel, intl, {
    instances: [
      { state: 'starting', state_message: '' },
      { state: 'unreachable', state_message: 'Worker node-1 is unreachable' },
      { state: 'unreachable', state_message: 'Worker node-1 is unreachable' }
    ]
  });
  assert.equal(
    mixed.message,
    '2 Unreachable, 1 Starting\nWorker node-1 is unreachable'
  );

  const startingOnly = getDeploymentStatus(pendingModel, intl, {
    instances: [
      { state: 'downloading', state_message: '' },
      { state: 'starting', state_message: '' }
    ]
  });
  assert.equal(startingOnly.message, '1 Downloading, 1 Starting');

  const withBackendMessage = getDeploymentStatus(
    { ...pendingModel, state_message: 'Waiting for GPU scheduling' },
    intl,
    {
      instances: [
        { state: 'unreachable', state_message: 'Worker node-1 is unreachable' }
      ]
    }
  );
  assert.equal(withBackendMessage.message, 'Waiting for GPU scheduling');

  const emptyInstances = getDeploymentStatus(pendingModel, intl, {
    instances: []
  });
  assert.equal(emptyInstances.message, 'models.state.pending.noReadyInstances');
});

test('error and partial states surface backend messages and unrecognized state falls back safely', () => {
  const errored = getDeploymentStatus(
    {
      ...baseModel,
      replicas: 1,
      ready_replicas: 0,
      state: 'error',
      state_message: '1/1 instances failed'
    },
    intl
  );
  assert.deepEqual(errored, {
    inactive: false,
    deleting: false,
    status: 'error',
    text: 'models.state.error',
    message: '1/1 instances failed'
  });

  const partial = getDeploymentStatus(
    {
      ...baseModel,
      replicas: 1,
      ready_replicas: 2,
      state: 'partial',
      state_message: 'roles not ready: router',
      roles: [
        { name: 'prefill', replicas: 1 },
        { name: 'decode', replicas: 1 },
        { name: 'router', replicas: 1 }
      ],
      role_status: {
        prefill: { desired: 1, ready: 1 },
        decode: { desired: 1, ready: 1 },
        router: { desired: 1, ready: 0 }
      }
    },
    intl
  );
  assert.deepEqual(partial, {
    inactive: false,
    deleting: false,
    status: 'warning',
    text: 'models.state.partial',
    message: 'roles not ready: router'
  });

  const unrecognized = getDeploymentStatus(
    {
      ...baseModel,
      replicas: 1,
      ready_replicas: 0,
      state: 'custom_state',
      state_message: 'Custom backend detail'
    },
    intl
  );
  assert.deepEqual(unrecognized, {
    inactive: false,
    deleting: false,
    status: 'inactive',
    text: 'custom_state',
    message: 'Custom backend detail'
  });
});

test('PD model stopped with replicas === 0 and zero ready resolves to Stopped', () => {
  const result = getDeploymentStatus(
    {
      ...baseModel,
      replicas: 0,
      ready_replicas: 0,
      state: 'pending',
      roles: [
        { name: 'prefill', replicas: 2 },
        { name: 'decode', replicas: 1 },
        { name: 'router', replicas: 1 }
      ],
      role_status: {
        prefill: { desired: 2, ready: 0 },
        decode: { desired: 1, ready: 0 },
        router: { desired: 1, ready: 0 }
      }
    },
    intl
  );
  assert.deepEqual(result, {
    inactive: true,
    deleting: false,
    status: 'inactive',
    text: 'models.mymodels.status.inactive',
    message: ''
  });
});
