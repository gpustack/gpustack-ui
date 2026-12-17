import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  builtinPriorityClassDescriptionId,
  formatPriorityClassName
} from '../config/format';
import { getRowActions } from '../config/row-actions';
import {
  PRIORITY_CLASS_NAME_PATTERN,
  PRIORITY_CLASS_VALUE_MAX,
  PRIORITY_CLASS_VALUE_MIN
} from '../config/types';

test('a built-in class is editable, may be made the default, never deleted', () => {
  assert.deepEqual(getRowActions({ builtin: true }), ['edit', 'setDefault']);
});

test('the default is offered to every class but the one that is it', () => {
  assert.deepEqual(getRowActions({ builtin: true, is_default: true }), [
    'edit'
  ]);
  assert.deepEqual(getRowActions({ builtin: false }), [
    'edit',
    'setDefault',
    'delete'
  ]);
  assert.deepEqual(getRowActions({ builtin: false, is_default: true }), [
    'edit',
    'delete'
  ]);
});

test('a class name is a lowercase identifier', () => {
  for (const name of ['realtime', 'urgent2', 'night-batch', 'after_hours']) {
    assert.match(name, PRIORITY_CLASS_NAME_PATTERN);
  }
  for (const name of [
    'Urgent',
    '2urgent',
    '-leading',
    '_leading',
    'has space',
    '',
    'a'.repeat(33)
  ]) {
    assert.doesNotMatch(name, PRIORITY_CLASS_NAME_PATTERN);
  }
});

test('the built-in values fit the range the form enforces', () => {
  for (const value of [40, 20, 0, -20, -40]) {
    assert.ok(value >= PRIORITY_CLASS_VALUE_MIN);
    assert.ok(value <= PRIORITY_CLASS_VALUE_MAX);
  }
});

test('a class is shown with its first letter capitalised and nothing else changed', () => {
  // The identifier stays lowercase; the display differs only in the first letter.
  assert.equal(formatPriorityClassName('urgent'), 'Urgent');
  assert.equal(formatPriorityClassName('night-batch'), 'Night-batch');
  assert.equal(formatPriorityClassName('urgent2'), 'Urgent2');
  assert.equal(formatPriorityClassName(''), '');
});

test("a built-in class has a description of its own; one of the operator's has none", () => {
  // The names the server seeds each read as a queue position; nothing is
  // invented for a class the operator added, nor for one the server no
  // longer seeds.
  for (const name of ['urgent', 'elevated', 'baseline', 'deferred']) {
    assert.ok(builtinPriorityClassDescriptionId(name));
  }
  assert.equal(builtinPriorityClassDescriptionId('batch'), undefined);
  assert.equal(builtinPriorityClassDescriptionId('realtime'), undefined);
  assert.equal(builtinPriorityClassDescriptionId('Realtime'), undefined);
});
