import assert from 'node:assert/strict';
import test from 'node:test';
import { getEditErrorMessage, isEditVersionConflict } from '../edit-conflict';

test('identifies optimistic-lock 409 responses as edit version conflicts', () => {
  assert.equal(
    isEditVersionConflict({
      response: {
        status: 409,
        data: {
          code: 409,
          reason: 'Conflict',
          message: 'Model changed after the proposal. Request a new proposal.'
        }
      }
    }),
    true
  );
  assert.equal(
    isEditVersionConflict({
      response: {
        status: 409,
        data: {
          code: 409,
          reason: 'Conflict',
          message:
            'The deployment has changed since it was opened. Refresh it and try again.',
          details: { code: 'model_updated_at_conflict' }
        }
      }
    }),
    true
  );
  assert.equal(
    isEditVersionConflict({
      response: {
        status: 409,
        data: {
          reason: 'Conflict',
          details: { code: 'model_configuration_changed' }
        }
      }
    }),
    true
  );
  assert.equal(isEditVersionConflict({ response: { status: 409 } }), true);
});

test('does not classify duplicate names, PD rule conflicts, or other statuses as version conflicts', () => {
  assert.equal(
    isEditVersionConflict({
      response: {
        status: 409,
        data: {
          code: 409,
          reason: 'AlreadyExists',
          message: "Model with name 'chat' already exists."
        }
      }
    }),
    false
  );
  for (const message of [
    'Stop the PD deployment before changing its cluster.',
    'Preview the PD deployment before changing its cluster.',
    'Preview and confirm the changed PD deployment settings before saving.',
    'The saved PD execution plan is unavailable',
    'A deployment restart is already in progress.',
    'The model is being deleted; wait for its workloads to stop.',
    'The deployment revision changed. Refresh the PD preview.',
    'The PD execution requirements must be confirmed before saving.',
    'The PD preview expired or the deployment inputs changed. Refresh the preview.',
    'Something a later server says.'
  ]) {
    assert.equal(
      isEditVersionConflict({
        response: {
          status: 409,
          data: { code: 409, reason: 'Conflict', message }
        }
      }),
      false,
      message
    );
  }
  assert.equal(
    isEditVersionConflict({
      response: { status: 409, data: { detail: 'The name is taken.' } }
    }),
    false
  );
  assert.equal(isEditVersionConflict({ response: { status: 422 } }), false);
  assert.equal(isEditVersionConflict({ response: { status: 500 } }), false);
  assert.equal(isEditVersionConflict(new Error('network error')), false);
});

test('extracts non-conflict error messages consistently and skips 401', () => {
  assert.equal(
    getEditErrorMessage({
      response: {
        status: 409,
        data: {
          reason: 'AlreadyExists',
          message: "Model with name 'chat' already exists."
        }
      }
    }),
    "Model with name 'chat' already exists."
  );
  assert.equal(
    getEditErrorMessage({
      response: {
        status: 422,
        data: {
          detail: [
            { loc: ['body', 'config', 'type'], msg: 'wrong literal' },
            { loc: ['body', 'replicas'], msg: 'must be >= 0' }
          ]
        }
      }
    }),
    'must be >= 0'
  );
  assert.equal(
    getEditErrorMessage({
      response: {
        status: 400,
        data: { error: { message: 'bad parameter' } }
      }
    }),
    'bad parameter'
  );
  assert.equal(
    getEditErrorMessage({
      response: {
        status: 401,
        data: { message: 'Unauthorized' }
      }
    }),
    undefined
  );
});
