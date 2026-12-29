import { RequestPriorityModeValueMap } from '../config';
import type { BackendOption, RequestPriorityMode } from '../config/types';
import { backendOptionsMap } from '../constants/backend-parameters';
import { resolveBackendEngine } from './backend-engine';

// The engine families the gateway can translate a request priority into.
export type RequestPriorityFamily =
  | typeof backendOptionsMap.vllm
  | typeof backendOptionsMap.SGLang;

export const requestPriorityFamily = (
  backends: readonly (string | null | undefined)[],
  options?: readonly Pick<BackendOption, 'value' | 'backend_family'>[]
): RequestPriorityFamily | null => {
  const engineBackends = backends.map((name) =>
    resolveBackendEngine(
      name,
      options?.find((option) => option.value === name)
    )
  );
  if (!engineBackends.length) return null;
  // Every engine has to be of the one family: a mixed group has no
  // translation that is right for all of its members.
  if (engineBackends.every((backend) => backend === backendOptionsMap.vllm)) {
    return backendOptionsMap.vllm;
  }
  if (engineBackends.every((backend) => backend === backendOptionsMap.SGLang)) {
    return backendOptionsMap.SGLang;
  }
  return null;
};

// The modes a deployment of `family` may be saved with. The form is one
// switch -- off or on -- and on is `AUTO`: the server starts the engine on
// priority scheduling itself and follows whichever direction the engine
// reads a priority in. `OFF` fits every engine.
export const requestPriorityModes = (
  family: RequestPriorityFamily | null
): RequestPriorityMode[] =>
  family === null
    ? [RequestPriorityModeValueMap.OFF]
    : [RequestPriorityModeValueMap.OFF, RequestPriorityModeValueMap.AUTO];

// The mode a deployment starts on before one is chosen: on where the gateway
// can translate for the engine, and `OFF` where it cannot. A deployment saved
// without one settles on this.
export const defaultRequestPriorityMode = (
  family: RequestPriorityFamily | null
): RequestPriorityMode =>
  family === null
    ? RequestPriorityModeValueMap.OFF
    : RequestPriorityModeValueMap.AUTO;

// The mode to carry into a deployment of `family`. On is on: a direction
// named by an earlier build or through the API reads as the switch being on,
// since the server now follows the engine's own direction. Off is off, and a
// family the gateway cannot translate for is off whatever was set, since a
// mode left on there would be refused on save with no field to fix it from.
export const requestPriorityModeForFamily = (
  mode: RequestPriorityMode | null | undefined,
  family: RequestPriorityFamily | null
): RequestPriorityMode => {
  if (family === null || !mode || mode === RequestPriorityModeValueMap.OFF) {
    return RequestPriorityModeValueMap.OFF;
  }
  return RequestPriorityModeValueMap.AUTO;
};
