import assert from 'node:assert/strict';
import test from 'node:test';
import {
  defaultRequestPriorityMode,
  requestPriorityFamily,
  requestPriorityModeForFamily,
  requestPriorityModes
} from '../request-priority';

const vLLM = 'vLLM';
const SGLang = 'SGLang';

test('a priority is translated for one engine family, and only when every engine is of it', () => {
  assert.equal(requestPriorityFamily([vLLM]), vLLM);
  assert.equal(requestPriorityFamily([SGLang, SGLang]), SGLang);
  // A mixed group, another engine, or no engine at all.
  assert.equal(requestPriorityFamily([vLLM, SGLang]), null);
  assert.equal(requestPriorityFamily([vLLM, 'Custom']), null);
  assert.equal(requestPriorityFamily(['llama-box']), null);
  assert.equal(requestPriorityFamily([undefined]), null);
  assert.equal(requestPriorityFamily([]), null);
});

test('a declared backend shares priority translation only with its own family', () => {
  const options = [{ value: 'vendor-vllm', backend_family: 'vLLM' }] as const;
  assert.equal(requestPriorityFamily(['vendor-vllm', vLLM], options), vLLM);
  assert.equal(requestPriorityFamily(['vendor-vllm', SGLang], options), null);
  assert.equal(requestPriorityFamily(['vendor-vllm']), null);
});

test('the form is one switch, off and on, for every engine it fits', () => {
  // On is AUTO: the server starts the engine on priority scheduling and
  // follows the direction the engine reads a priority in, so no direction
  // is the form's to choose.
  assert.deepEqual(requestPriorityModes(vLLM), ['OFF', 'AUTO']);
  assert.deepEqual(requestPriorityModes(SGLang), ['OFF', 'AUTO']);
  // OFF fits every engine, and is the only one an unknown engine takes.
  assert.deepEqual(requestPriorityModes(null), ['OFF']);
});

test('a deployment starts on where the engine takes a priority, and off elsewhere', () => {
  assert.equal(defaultRequestPriorityMode(vLLM), 'AUTO');
  assert.equal(defaultRequestPriorityMode(SGLang), 'AUTO');
  assert.equal(defaultRequestPriorityMode(null), 'OFF');
});

test('the mode carried into a deployment reads as the switch it is', () => {
  // On is on, whichever spelling an earlier build or the API gave it: a
  // named direction is the server's to follow now, not the form's to keep.
  assert.equal(requestPriorityModeForFamily('AUTO', vLLM), 'AUTO');
  assert.equal(requestPriorityModeForFamily('AUTO', SGLang), 'AUTO');
  assert.equal(requestPriorityModeForFamily('INCREASE', SGLang), 'AUTO');
  assert.equal(requestPriorityModeForFamily('DECREASE', vLLM), 'AUTO');
  // Off is off.
  assert.equal(requestPriorityModeForFamily('OFF', vLLM), 'OFF');
  assert.equal(requestPriorityModeForFamily(undefined, vLLM), 'OFF');
  assert.equal(requestPriorityModeForFamily(null, vLLM), 'OFF');
  // An engine the gateway cannot translate for is off whatever was set.
  assert.equal(requestPriorityModeForFamily('AUTO', null), 'OFF');
  assert.equal(requestPriorityModeForFamily(null, null), 'OFF');
  assert.equal(requestPriorityModeForFamily('OFF', null), 'OFF');
});
