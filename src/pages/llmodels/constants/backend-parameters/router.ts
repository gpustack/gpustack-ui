import type { PDMode } from '../../config/types';
import type { BackendParameter } from './index';
import { generateBackendParameters } from './index';

// CLI references for the executables declared by the PD mode catalog:
// https://github.com/vllm-project/router/blob/main/py_src/vllm_router/router_args.py
// https://github.com/sgl-project/sglang/blob/main/sgl-model-gateway/bindings/python/src/sglang_router/router_args.py
const commonFlags = [
  '--host',
  '--port',
  '--enable-igw',
  '--mini-lb',
  '--worker-startup-timeout-secs',
  '--worker-startup-check-interval',
  '--cache-threshold',
  '--balance-abs-threshold',
  '--balance-rel-threshold',
  '--eviction-interval-secs',
  '--max-tree-size',
  '--max-payload-size',
  '--api-key',
  '--log-dir',
  '--prometheus-host',
  '--prometheus-port',
  '--request-id-headers',
  '--request-timeout-secs',
  '--max-concurrent-requests',
  '--queue-size',
  '--queue-timeout-secs',
  '--rate-limit-tokens-per-second',
  '--cors-allowed-origins',
  '--retry-max-retries',
  '--retry-initial-backoff-ms',
  '--retry-max-backoff-ms',
  '--retry-backoff-multiplier',
  '--retry-jitter-factor',
  '--disable-retries',
  '--cb-failure-threshold',
  '--cb-success-threshold',
  '--cb-timeout-duration-secs',
  '--cb-window-duration-secs',
  '--disable-circuit-breaker',
  '--health-failure-threshold',
  '--health-success-threshold',
  '--health-check-timeout-secs',
  '--health-check-interval-secs',
  '--health-check-endpoint'
];

const vllmPolicies = [
  'random',
  'round_robin',
  'cache_aware',
  'power_of_two',
  'consistent_hash'
];
const sglangPolicies = [
  'random',
  'round_robin',
  'cache_aware',
  'power_of_two',
  'bucket',
  'manual',
  'consistent_hashing',
  'prefix_hash'
];
const nativeSglRouterPolicies = [
  'round_robin',
  'random',
  'power_of_two',
  'load_based',
  'fused_score',
  'score_policy',
  'session_aware',
  'cache_aware'
];
const nativeSglRouterDecodePolicies = ['power_of_two', 'legacy_host_affinity'];
const nativeSglRouterFlags = [
  '--model-id',
  '--model-alias',
  '--tokenizer-path',
  '--no-tokenizer',
  '--disable-input-ids-forwarding',
  '--default-chat-template-kwargs',
  '--override-sampling-params',
  '--host',
  '--port',
  '--grpc-port',
  '--shutdown-drain-secs',
  '--termination-grace-secs',
  '--worker-api-key',
  '--request-timeout-secs',
  '--stream-idle-timeout-secs',
  '--retry-max-attempts',
  '--retry-initial-backoff-ms',
  '--retry-max-backoff-ms',
  '--pd-stream-after-prefill',
  '--decode-dispatch-limit',
  '--stale-request-timeout-secs',
  '--dp-aware',
  '--bucket-config',
  '--max-inflight-requests',
  '--max-kv-usage',
  '--max-running-usage',
  '--max-waiting-requests',
  '--max-pending-prefill-tokens',
  '--prefix-cache-min-share',
  '--cb-threshold',
  '--cb-cool-down-secs',
  '--disable-circuit-breaker'
];

const flags = (values: string[]): BackendParameter[] =>
  values.map((value) => ({ label: value, value }));

const policies = (options: string[]): BackendParameter[] =>
  ['--policy', '--prefill-policy', '--decode-policy'].map((value) => ({
    label: value,
    value,
    options
  }));

const routerCatalogs = {
  vllm: {
    backend: 'vLLM Router',
    link: 'https://github.com/vllm-project/router/',
    parameters: [
      ...policies(vllmPolicies),
      ...flags(commonFlags),
      ...flags(['--vllm-pd-disaggregation', '--intra-node-data-parallel-size']),
      {
        label: '--kv-connector',
        value: '--kv-connector',
        options: ['nixl', 'mooncake', 'moriio']
      },
      {
        label: '--log-level',
        value: '--log-level',
        options: ['debug', 'info', 'warning', 'error', 'critical']
      }
    ]
  },
  sglang: {
    backend: 'SGLang Router',
    link: 'https://docs.sglang.io/docs/advanced_features/sgl_model_gateway#configuration-reference',
    parameters: [
      ...policies(sglangPolicies),
      ...flags(commonFlags),
      ...flags([
        '--pd-disaggregation',
        '--dp-aware',
        '--bucket-adjust-interval-secs',
        '--max-idle-secs',
        '--json-log',
        '--shutdown-grace-period-secs',
        '--disable-health-check'
      ]),
      {
        label: '--assignment-mode',
        value: '--assignment-mode',
        options: ['random', 'min_load', 'min_group']
      },
      {
        label: '--log-level',
        value: '--log-level',
        options: ['debug', 'info', 'warn', 'error']
      }
    ]
  },
  sglRouter: {
    backend: 'sgl-router',
    link: 'https://github.com/sgl-project/sglang/tree/main/sgl-router',
    parameters: [
      {
        label: '--policy',
        value: '--policy',
        options: nativeSglRouterPolicies
      },
      {
        label: '--decode-policy',
        value: '--decode-policy',
        options: nativeSglRouterDecodePolicies
      },
      {
        label: '--chat-routing',
        value: '--chat-routing',
        options: ['legacy', 'reorg']
      },
      {
        label: '--tokenizer-backend',
        value: '--tokenizer-backend',
        options: ['hf', 'fast']
      },
      {
        label: '--log-format',
        value: '--log-format',
        options: ['text', 'json']
      },
      {
        label: '--log-level',
        value: '--log-level',
        options: ['trace', 'debug', 'info', 'warn', 'error']
      },
      ...flags(nativeSglRouterFlags)
    ]
  }
};

const isNativeSglRouter = (entrypoint: string[]): boolean => {
  const first = entrypoint[0];
  return first === 'sgl-router' || Boolean(first?.endsWith('/sgl-router'));
};

export const getRouterParameterConfig = (router: PDMode['router']) => {
  const entrypoint = router?.entrypoint || [];
  let catalog: (typeof routerCatalogs)[keyof typeof routerCatalogs] | undefined;
  if (router?.protocol !== 'user_provided') {
    if (entrypoint[0] === 'vllm-router') {
      catalog = routerCatalogs.vllm;
    } else if (isNativeSglRouter(entrypoint)) {
      catalog = routerCatalogs.sglRouter;
    } else if (entrypoint.includes('sglang_router.launch_router')) {
      catalog = routerCatalogs.sglang;
    }
  }
  // The recipe's choices describe the shipped router version. Prefer them
  // over upstream choices, which can include policies added in newer releases.
  const parameters = new Map<string, BackendParameter>(
    (catalog?.parameters || []).map((parameter) => [parameter.value, parameter])
  );
  for (const arg of router?.tunable_args || []) {
    parameters.set(arg.flag, {
      label: arg.flag,
      value: arg.flag,
      options: arg.options
    });
  }
  // Peer flags append extra workers and are rejected by managed-router
  // admission. GPUStack supplies them from the group's ready members.
  parameters.delete('--prefill');
  parameters.delete('--decode');
  parameters.delete('--worker-urls');
  return {
    backend: catalog?.backend || '',
    link: catalog?.link || '',
    holder: catalog ? 'models.form.backend_parameters.router.placeholder' : '',
    options: generateBackendParameters([...parameters.values()])
  };
};
