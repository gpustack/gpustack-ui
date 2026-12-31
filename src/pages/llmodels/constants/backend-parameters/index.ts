// preset backend parameters for built-in backends
import llamaParameters from './llama';
import mindieParameters from './mindie';
import sglangParameters from './sglang';
import vllmParameters from './vllm';

/**
 * backend label map
 */
export const backendOptionsMap = {
  llamaBox: 'llama-box',
  vllm: 'vLLM',
  voxBox: 'VoxBox',
  ascendMindie: 'MindIE',
  custom: 'Custom',
  SGLang: 'SGLang'
};

// for checking built-in backends when selecting a gguf
export const BuiltInBackendOptions = [
  backendOptionsMap.vllm,
  backendOptionsMap.ascendMindie,
  backendOptionsMap.SGLang,
  backendOptionsMap.voxBox
];

// Built-in backends that support pinning a custom container image instead of
// a runner catalog version on the deployment form.
export const ImageOverrideBackends = [
  backendOptionsMap.vllm,
  backendOptionsMap.SGLang
];

export const supportsBackendImageOverride = (backend?: string | null) =>
  !!backend && ImageOverrideBackends.includes(backend);

export interface BackendParameter {
  label: string;
  value: string;
  options?: Array<string | number>;
}

export const generateBackendParameters = (options: BackendParameter[]) => {
  return options.map((option) => {
    return {
      label: option.label,
      value: option.value,
      opts: option.options?.map((opt) => {
        return {
          label: opt,
          value: opt
        };
      })
    };
  });
};

export default {
  [backendOptionsMap.llamaBox]: generateBackendParameters(llamaParameters),
  [backendOptionsMap.vllm]: generateBackendParameters(vllmParameters),
  [backendOptionsMap.ascendMindie]: generateBackendParameters(mindieParameters),
  [backendOptionsMap.voxBox]: [],
  [backendOptionsMap.custom]: [],
  [backendOptionsMap.SGLang]: generateBackendParameters(sglangParameters)
};
