import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GPUStackPluginManager } from '../../../../../plugins/manager';
import type { LoraListItem } from '../../../config/types';
import { rolesSpecToForm } from '../../../forms/roles/transform';
import {
  hasRecreateRelevantChanges,
  isRoleNonRecreateOnlyChange
} from '../recreate-check';

test('validation preference edits do not recreate existing instances', () => {
  const roles = [
    { name: 'prefill', replicas: 1, scheduler_validation: 'strict' }
  ];
  assert.ok(
    isRoleNonRecreateOnlyChange({ roles: [{ scheduler_validation: 'warn' }] })
  );
  assert.equal(
    hasRecreateRelevantChanges({
      originalValues: { roles, scheduler_validation: null },
      currentValues: {
        roles: [{ ...roles[0], scheduler_validation: null }],
        scheduler_validation: 'warn'
      }
    }),
    false
  );
});

test('a validation-only Conductor added to an Auto router does not require recreation', () => {
  const original = {
    roles: [{ name: 'router', replicas: 1 }],
    disaggregation: {
      mode: 'vllm-ascend-mooncake',
      features: ['kv_event_routing']
    }
  };
  assert.equal(
    hasRecreateRelevantChanges({
      originalValues: original,
      currentValues: {
        ...original,
        roles: [
          ...original.roles,
          { name: 'kv-conductor', replicas: 1, scheduler_validation: 'warn' }
        ]
      }
    }),
    false
  );
});

const injectedPrefill = {
  params: [
    '--kv-transfer-config {"kv_connector":"NixlConnector","kv_role":"kv_both"}',
    '--port {{ports.kv_port}}'
  ],
  env: {
    VLLM_NIXL_SIDE_CHANNEL_HOST: '{{worker_ip}}',
    UCX_NET_DEVICES: '{{net_device}}'
  }
};

const injectedRouter = {
  params: ['--host {{worker_ip}}', '--policy round_robin']
};

const basePDOriginal = () => ({
  name: 'qwen3-0.6b',
  source: 'huggingface',
  cluster_id: 1,
  backend: 'vLLM',
  backend_version: '0.29.0',
  replicas: 1,
  description: 'initial',
  categories: 'llm',
  env: { COMMON: '1' },
  disaggregation: {
    mode: 'vllm-nixl',
    vendor: 'nvidia',
    readiness: 'any_per_role',
    kv_load_failure_policy: 'fail'
  },
  gather: null,
  roles: rolesSpecToForm([
    {
      name: 'prefill',
      replicas: 1,
      gpu_selector: { gpu_ids: ['gpu-0'], gpus_per_replica: 1 }
    },
    {
      name: 'decode',
      replicas: 1,
      gpu_selector: { gpu_ids: ['gpu-1'], gpus_per_replica: 1 }
    },
    {
      name: 'router',
      replicas: 1
    }
  ])
});

// Mirrors live PD form state after mount effects: pdMode registered, gather
// hidden inputs initialized to undefined, roles seeded with recipe injection
// and overrides flags, and role GPU ids lifted into cascader pairs.
const livePDForm = (
  original: Record<string, any>,
  overrides: {
    prefillReplicas?: number;
    decodeReplicas?: number;
    prefillParams?: string[];
    prefillGpuIds?: string[][];
    disaggregation?: Record<string, any>;
    gather?: Record<string, any> | null;
    description?: string;
  } = {}
) => {
  const roles = original.roles.map((role: any) => {
    if (role.name === 'prefill') {
      return {
        ...role,
        replicas: overrides.prefillReplicas ?? role.replicas,
        backend_parameters: [
          ...injectedPrefill.params,
          ...(overrides.prefillParams || [])
        ],
        env: { ...injectedPrefill.env },
        __injected: injectedPrefill,
        overrides: { ...role.overrides, parameters: true, scheduling: true },
        ...(role.gpu_selector || overrides.prefillGpuIds
          ? {
              gpu_selector: {
                ...role.gpu_selector,
                gpu_ids: overrides.prefillGpuIds ?? [['worker-a', 'gpu-0']]
              }
            }
          : {})
      };
    }
    if (role.name === 'decode') {
      return {
        ...role,
        replicas: overrides.decodeReplicas ?? role.replicas,
        overrides: { ...role.overrides, parameters: true, scheduling: true },
        ...(role.gpu_selector
          ? {
              gpu_selector: {
                ...role.gpu_selector,
                gpu_ids: [['worker-a', 'gpu-1']]
              }
            }
          : {})
      };
    }
    return {
      ...role,
      backend_parameters: [...injectedRouter.params],
      __injected: injectedRouter,
      overrides: { ...role.overrides, parameters: true, scheduling: true }
    };
  });

  const allStoreValues = {
    ...original,
    pdMode: 'disaggregated',
    description: overrides.description ?? original.description,
    disaggregation: overrides.disaggregation ?? original.disaggregation,
    gather:
      overrides.gather !== undefined
        ? overrides.gather
        : { strategy: undefined, layer: undefined },
    roles
  };

  // Registered fields omit `__injected`, router's unregistered `replicas`, and
  // backend-defaulted `disaggregation` fields (`readiness`,
  // `kv_load_failure_policy`) that have no Form.Item.
  const registeredDisaggregation = allStoreValues.disaggregation
    ? {
        mode: allStoreValues.disaggregation.mode,
        vendor: allStoreValues.disaggregation.vendor
      }
    : allStoreValues.disaggregation;
  const currentValues = {
    ...allStoreValues,
    disaggregation: registeredDisaggregation,
    roles: roles.map(({ __injected: _injected, ...role }: any) =>
      role.name === 'router'
        ? (({ replicas: _replicas, ...rest }) => rest)(role)
        : role
    )
  };

  return { currentValues, allStoreValues };
};

test('scaling prefill or decode replicas on a PD deployment does not require recreation', () => {
  const original = basePDOriginal();

  for (const scaling of [
    { prefillReplicas: 2 },
    { prefillReplicas: 3, decodeReplicas: 2 },
    { decodeReplicas: 4 },
    { prefillReplicas: 2, description: 'updated note' }
  ]) {
    const { currentValues, allStoreValues } = livePDForm(original, scaling);
    assert.equal(
      hasRecreateRelevantChanges({
        currentValues,
        allStoreValues,
        originalValues: original
      }),
      false
    );
  }
});

test('role speculation ignores unset subfields but detects changes in draft depth and inheritance', () => {
  const original = basePDOriginal();
  const mtp = { enabled: true, algorithm: 'mtp' };
  const saved = { ...mtp, num_draft_tokens: null, draft_model: null };
  const originalValues = {
    ...original,
    roles: original.roles.map((role) =>
      role.name === 'decode' ? { ...role, speculative_config: saved } : role
    )
  };
  const live = livePDForm(original, { prefillReplicas: 2 });
  const changed = () => hasRecreateRelevantChanges({ ...live, originalValues });
  live.allStoreValues.roles[1].speculative_config = mtp;
  assert.equal(changed(), false);
  live.allStoreValues.roles[1].speculative_config = {
    ...mtp,
    num_draft_tokens: 3
  };
  assert.equal(changed(), true);
  live.allStoreValues.roles[1].speculative_config = mtp;
  live.allStoreValues.roles[0].speculative_config = { enabled: false };
  assert.equal(changed(), true);
});

test('custom PD mode with undefined vendor does not trigger false recreation warning on scale', () => {
  const original = {
    ...basePDOriginal(),
    disaggregation: { mode: 'custom' }
  };
  const { currentValues, allStoreValues } = livePDForm(original, {
    prefillReplicas: 2,
    disaggregation: { mode: 'custom', vendor: undefined }
  });
  assert.equal(
    hasRecreateRelevantChanges({
      currentValues,
      allStoreValues,
      originalValues: original
    }),
    false
  );
});

test('editing role parameters or GPU selection requires recreation and reverting clears it', () => {
  const original = basePDOriginal();

  const editedParams = livePDForm(original, {
    prefillReplicas: 2,
    prefillParams: ['--max-model-len=4096']
  });
  assert.equal(
    hasRecreateRelevantChanges({
      ...editedParams,
      originalValues: original
    }),
    true
  );

  const editedGpu = livePDForm(original, {
    prefillReplicas: 2,
    prefillGpuIds: [['worker-a', 'gpu-2']]
  });
  assert.equal(
    hasRecreateRelevantChanges({
      ...editedGpu,
      originalValues: original
    }),
    true
  );

  const reverted = livePDForm(original, {
    prefillReplicas: 2
  });
  assert.equal(
    hasRecreateRelevantChanges({
      ...reverted,
      originalValues: original
    }),
    false
  );
});

test('changing PD transport mode, gather locality, or toggling PD requires recreation', () => {
  const original = basePDOriginal();

  assert.equal(
    hasRecreateRelevantChanges({
      ...livePDForm(original, {
        disaggregation: { mode: 'vllm-mooncake', vendor: 'nvidia' }
      }),
      originalValues: original
    }),
    true
  );

  assert.equal(
    hasRecreateRelevantChanges({
      ...livePDForm(original, {
        gather: { strategy: 'must', layer: 'node' }
      }),
      originalValues: original
    }),
    true
  );

  const monolithic = {
    name: 'qwen3-0.6b',
    backend: 'vLLM',
    replicas: 1,
    scheduleType: 'auto',
    worker_selector: null,
    env: null,
    roles: null,
    disaggregation: null
  };
  assert.equal(
    hasRecreateRelevantChanges({
      currentValues: monolithic,
      allStoreValues: monolithic,
      originalValues: original
    }),
    true
  );
  assert.equal(
    hasRecreateRelevantChanges({
      ...livePDForm(original),
      originalValues: monolithic
    }),
    true
  );
});

test('monolithic deployments still ignore top-level replicas and flag parameter edits', () => {
  const original = {
    name: 'qwen3-0.6b',
    backend: 'vLLM',
    replicas: 1,
    description: 'old',
    scheduleType: 'auto',
    worker_selector: null,
    env: null,
    backend_parameters: ['--max-model-len=2048']
  };

  assert.equal(
    hasRecreateRelevantChanges({
      currentValues: { ...original, replicas: 3, description: 'new' },
      originalValues: original
    }),
    false
  );

  assert.equal(
    hasRecreateRelevantChanges({
      currentValues: {
        ...original,
        backend_parameters: ['--max-model-len=4096']
      },
      originalValues: original
    }),
    true
  );
});

test('monolithic speculative_config and extended_kv_cache ignore API null subfields while flagging real edits', () => {
  const original = {
    name: 'qwen3-0.6b',
    backend: 'vLLM',
    replicas: 1,
    description: 'old',
    scheduleType: 'auto',
    worker_selector: null,
    env: null,
    speculative_config: {
      enabled: true,
      algorithm: 'eagle3',
      draft_model: 'org/draft',
      num_draft_tokens: 4,
      ngram_min_match_length: null,
      ngram_max_match_length: null
    },
    extended_kv_cache: {
      enabled: true,
      mode: 'shared',
      cache_service_id: 5,
      ram_ratio: null,
      ram_size: null,
      chunk_size: null
    }
  };

  const registeredCurrent = {
    ...original,
    replicas: 2,
    speculative_config: {
      enabled: true,
      algorithm: 'eagle3',
      draft_model: 'org/draft',
      num_draft_tokens: 4
    },
    extended_kv_cache: {
      enabled: true,
      mode: 'shared',
      cache_service_id: 5
    }
  };

  assert.equal(
    hasRecreateRelevantChanges({
      currentValues: registeredCurrent,
      originalValues: original
    }),
    false
  );

  // Changing a speculative subfield or disabling it must still require recreation.
  assert.equal(
    hasRecreateRelevantChanges({
      currentValues: {
        ...registeredCurrent,
        speculative_config: {
          ...registeredCurrent.speculative_config,
          num_draft_tokens: 6
        }
      },
      originalValues: original
    }),
    true
  );
  assert.equal(
    hasRecreateRelevantChanges({
      currentValues: {
        ...registeredCurrent,
        speculative_config: { enabled: false }
      },
      originalValues: original
    }),
    true
  );

  // Disabled forms ({ enabled: false } vs null/absent) stay equal on monolithic models.
  assert.equal(
    hasRecreateRelevantChanges({
      currentValues: {
        ...registeredCurrent,
        speculative_config: { enabled: false },
        extended_kv_cache: { enabled: false }
      },
      originalValues: {
        ...original,
        speculative_config: null,
        extended_kv_cache: { enabled: false, mode: 'local', ram_ratio: 1.2 }
      }
    }),
    false
  );
});

test('explicitly clearing env or worker_selector to null is detected while omitted keys fall back', () => {
  const pdOriginal = basePDOriginal();
  const pdLive = livePDForm(pdOriginal, { prefillReplicas: 2 });

  // Clearing PD deployment env to null or {} must trigger recreation warning.
  for (const clearedEnv of [null, {}]) {
    assert.equal(
      hasRecreateRelevantChanges({
        currentValues: { ...pdLive.currentValues, env: clearedEnv },
        allStoreValues: { ...pdLive.allStoreValues, env: clearedEnv },
        originalValues: pdOriginal
      }),
      true
    );
  }

  // Omitting an unregistered env key falls back to original without false positive.
  const pdWithoutEnv: Record<string, any> = { ...pdLive.currentValues };
  delete pdWithoutEnv.env;
  assert.equal(
    hasRecreateRelevantChanges({
      currentValues: pdWithoutEnv,
      allStoreValues: pdLive.allStoreValues,
      originalValues: pdOriginal
    }),
    false
  );

  const monoOriginal = {
    name: 'qwen3-0.6b',
    backend: 'vLLM',
    replicas: 1,
    scheduleType: 'auto',
    worker_selector: { zone: 'a' },
    env: { FOO: 'bar' }
  };

  // Clearing worker_selector or env to null must trigger recreation warning.
  assert.equal(
    hasRecreateRelevantChanges({
      currentValues: { ...monoOriginal, worker_selector: null },
      originalValues: monoOriginal
    }),
    true
  );
  assert.equal(
    hasRecreateRelevantChanges({
      currentValues: { ...monoOriginal, env: null },
      originalValues: monoOriginal
    }),
    true
  );

  // Manual monolithic clearing env to null also triggers recreation warning.
  const manualOriginal = {
    ...monoOriginal,
    scheduleType: 'manual',
    worker_selector: null,
    gpu_selector: { gpu_ids: [['worker-a', 'gpu-0']], gpus_per_replica: 1 }
  };
  assert.equal(
    hasRecreateRelevantChanges({
      currentValues: { ...manualOriginal, env: null },
      originalValues: manualOriginal
    }),
    true
  );
});

test('backend-defaulted disaggregation and null-vs-undefined nested fields do not false-positive on scale', () => {
  const original = {
    ...basePDOriginal(),
    disaggregation: {
      mode: 'vllm-nixl',
      vendor: null,
      readiness: 'any_per_role',
      kv_load_failure_policy: 'fail'
    },
    gather: { strategy: 'PreferGather', layer: null },
    roles: rolesSpecToForm([
      {
        name: 'prefill',
        replicas: 1,
        extended_kv_cache: {
          enabled: true,
          mode: 'shared',
          cache_service_id: 5,
          ram_ratio: null,
          ram_size: null,
          chunk_size: null
        }
      },
      { name: 'decode', replicas: 1 },
      { name: 'router', replicas: 1 }
    ])
  };

  const live = livePDForm(original, {
    prefillReplicas: 2,
    decodeReplicas: 2,
    disaggregation: { mode: 'vllm-nixl', vendor: undefined },
    gather: { strategy: 'PreferGather', layer: undefined }
  });
  live.allStoreValues.roles[0].extended_kv_cache = {
    enabled: true,
    mode: 'shared',
    cache_service_id: 5
  };

  assert.equal(
    hasRecreateRelevantChanges({
      ...live,
      originalValues: original
    }),
    false
  );

  // Clearing a previously set vendor must still require recreation.
  const withVendor = basePDOriginal();
  const clearedVendor = livePDForm(withVendor, {
    prefillReplicas: 2,
    disaggregation: { mode: 'vllm-nixl', vendor: null }
  });
  assert.equal(
    hasRecreateRelevantChanges({
      ...clearedVendor,
      originalValues: withVendor
    }),
    true
  );
});

test('LoRA comparison ignores API nulls, runtime metadata and equivalent source and path representations', () => {
  const remote = {
    lora_name: 'hf',
    lora_repo_name: 'org/hf',
    huggingface_filename: 'hf/adapter.bin'
  };
  const originalValues = {
    env: null,
    worker_selector: null,
    lora_list: [
      {
        ...remote,
        source: 'HuggingFace',
        local_path: null,
        model_scope_file_path: null,
        path: '/cache/hf',
        model_file_id: 42
      },
      {
        lora_name: 'local',
        lora_repo_name: '/models/local',
        source: 'local_path'
      },
      {
        lora_name: 'explicit',
        lora_repo_name: null,
        source: 'local_path',
        local_path: '/models/explicit'
      }
    ]
  };
  const local = [
    { lora_name: 'local', source: 'LOCAL_PATH', local_path: '/models/local' },
    { ...originalValues.lora_list[2], lora_repo_name: '/models/explicit' }
  ];
  const requiresRecreate = (lora_list: LoraListItem[]) =>
    hasRecreateRelevantChanges({
      currentValues: { lora_list },
      originalValues
    });
  assert.equal(requiresRecreate([remote, ...local]), false);
  assert.equal(requiresRecreate([{ ...remote, source: '' }, ...local]), false);

  for (const patch of [
    { lora_name: 'renamed' },
    { source: 'model_scope' },
    { lora_repo_name: 'org/other' },
    { huggingface_filename: 'hf/other.bin' },
    { huggingface_filename: null }
  ]) {
    assert.equal(requiresRecreate([{ ...remote, ...patch }, ...local]), true);
  }
  assert.equal(
    requiresRecreate([remote, { ...local[0], local_path: '/other' }, local[1]]),
    true
  );
});

test('repairing a legacy LoRA that resolves to the base path requires recreation with or without Advanced mounted', () => {
  const base = { local_path: '/models/base', env: null, worker_selector: null };
  const adapter = {
    source: 'local_path',
    lora_name: 'adapter',
    local_path: base.local_path,
    lora_repo_name: '/models/adapter'
  };
  const originalValues = { ...base, lora_list: [adapter] };
  const repaired = {
    ...base,
    lora_list: [{ ...adapter, local_path: adapter.lora_repo_name }]
  };
  for (const [currentValues, allStoreValues] of [
    [repaired, repaired],
    [base, originalValues]
  ]) {
    assert.equal(
      hasRecreateRelevantChanges({
        currentValues,
        allStoreValues,
        originalValues
      }),
      true
    );
  }
});

test('isRoleNonRecreateOnlyChange matches only role replica patches', () => {
  assert.equal(isRoleNonRecreateOnlyChange({ roles: [{ replicas: 2 }] }), true);
  assert.equal(
    isRoleNonRecreateOnlyChange({ roles: [undefined, { replicas: 3 }] }),
    true
  );
  assert.equal(
    isRoleNonRecreateOnlyChange({
      roles: [{ replicas: 2 }, { replicas: 3 }]
    }),
    true
  );
  assert.equal(
    isRoleNonRecreateOnlyChange({
      roles: [{ replicas: 2, backend_parameters: ['--foo'] }]
    }),
    false
  );
  assert.equal(
    isRoleNonRecreateOnlyChange({
      roles: [{ backend_parameters: ['--foo'] }]
    }),
    false
  );
  assert.equal(
    isRoleNonRecreateOnlyChange({ roles: [{ replicas: 2 }], name: 'other' }),
    false
  );
  assert.equal(isRoleNonRecreateOnlyChange({}), false);
  assert.equal(isRoleNonRecreateOnlyChange({ roles: [] }), false);
});

test('editing Auto gpu_selector.label_selector triggers recreation warning while empty forms stay equivalent', () => {
  const originalEmpty = {
    name: 'qwen3-0.6b',
    backend: 'vLLM',
    replicas: 1,
    scheduleType: 'auto',
    worker_selector: null,
    gpu_selector: null,
    env: null
  };

  for (const emptySelector of [null, undefined, {}, { label_selector: {} }]) {
    assert.equal(
      hasRecreateRelevantChanges({
        currentValues: { ...originalEmpty, gpu_selector: emptySelector },
        originalValues: originalEmpty
      }),
      false
    );
  }

  assert.equal(
    hasRecreateRelevantChanges({
      currentValues: {
        ...originalEmpty,
        gpu_selector: { label_selector: { tier: 'prod' } }
      },
      originalValues: originalEmpty
    }),
    true
  );

  const originalLabeled = {
    ...originalEmpty,
    gpu_selector: { label_selector: { tier: 'prod' } }
  };

  assert.equal(
    hasRecreateRelevantChanges({
      currentValues: {
        ...originalLabeled,
        gpu_selector: { label_selector: { tier: 'staging' } }
      },
      originalValues: originalLabeled
    }),
    true
  );

  for (const cleared of [null, {}, { label_selector: {} }]) {
    assert.equal(
      hasRecreateRelevantChanges({
        currentValues: { ...originalLabeled, gpu_selector: cleared },
        originalValues: originalLabeled
      }),
      true
    );
  }
});

test('PD recreate check normalizes deployment volume_mounts and treats undefined role mounts as null', () => {
  const originalPD = {
    name: 'qwen-pd',
    backend: 'vLLM',
    disaggregation: { mode: 'vllm-nixl', vendor: null },
    volume_mounts: [
      {
        type: 'host_path',
        host_path: '/mnt/data',
        mount_path: '/data',
        claim_name: null,
        sub_path: null,
        read_only: false
      }
    ],
    roles: [
      { name: 'prefill', replicas: 1, volume_mounts: null },
      { name: 'decode', replicas: 1, volume_mounts: null }
    ]
  };

  // 4-key form item matches 6-key API payload when Advanced is collapsed (store holds mounts).
  assert.equal(
    hasRecreateRelevantChanges({
      currentValues: {
        name: 'qwen-pd',
        backend: 'vLLM',
        disaggregation: { mode: 'vllm-nixl' }
      },
      allStoreValues: {
        ...originalPD,
        volume_mounts: [
          {
            type: 'host_path',
            host_path: '/mnt/data',
            mount_path: '/data',
            read_only: false
          }
        ]
      },
      originalValues: originalPD
    }),
    false
  );

  // Changing deployment volume_mounts in store while Advanced is collapsed still triggers recreate.
  assert.equal(
    hasRecreateRelevantChanges({
      currentValues: {
        name: 'qwen-pd',
        backend: 'vLLM',
        disaggregation: { mode: 'vllm-nixl' }
      },
      allStoreValues: {
        ...originalPD,
        volume_mounts: [
          {
            type: 'host_path',
            host_path: '/mnt/other',
            mount_path: '/data',
            read_only: false
          }
        ]
      },
      originalValues: originalPD
    }),
    true
  );

  // Role toggled Inherit -> Override -> Inherit leaves volume_mounts undefined in store; matches null.
  assert.equal(
    hasRecreateRelevantChanges({
      currentValues: {
        name: 'qwen-pd',
        backend: 'vLLM',
        disaggregation: { mode: 'vllm-nixl' }
      },
      allStoreValues: {
        ...originalPD,
        roles: [
          {
            name: 'prefill',
            replicas: 1,
            volume_mounts_override: false,
            volume_mounts: undefined
          },
          { name: 'decode', replicas: 1, volume_mounts: null }
        ]
      },
      originalValues: originalPD
    }),
    false
  );

  // Explicit empty array override [] remains distinct from null inherit.
  assert.equal(
    hasRecreateRelevantChanges({
      currentValues: {
        name: 'qwen-pd',
        backend: 'vLLM',
        disaggregation: { mode: 'vllm-nixl' }
      },
      allStoreValues: {
        ...originalPD,
        roles: [
          {
            name: 'prefill',
            replicas: 1,
            volume_mounts_override: true,
            volume_mounts: []
          },
          { name: 'decode', replicas: 1, volume_mounts: null }
        ]
      },
      originalValues: originalPD
    }),
    true
  );
});

test('a restart is asked for the settings of the host, never for those of a plugin', () => {
  GPUStackPluginManager.register('enterprise', {
    llmodels: { form: { fields: ['plugin_policy'] } }
  } as any);
  const mounts = [
    { type: 'host_path', host_path: '/mnt/a', mount_path: '/data' }
  ];
  const plain = {
    name: 'qwen',
    backend: 'vLLM',
    scheduleType: 'auto',
    env: null,
    volume_mounts: null,
    request_priority_mode: 'OFF',
    gpu_selector: null,
    worker_selector: null,
    scheduler_validation: null,
    plugin_policy: null
  };
  const disaggregated = {
    ...plain,
    disaggregation: { mode: 'vllm-nixl' },
    roles: [
      { name: 'prefill', replicas: 1 },
      { name: 'decode', replicas: 1 }
    ]
  };
  const asks = (original: Record<string, any>, change: Record<string, any>) => {
    const currentValues = { ...original, ...change };
    return hasRecreateRelevantChanges({
      currentValues,
      allStoreValues: currentValues,
      originalValues: original
    });
  };
  try {
    for (const original of [plain, disaggregated]) {
      const policy = { plugin_policy: { min_replicas: 0 } };
      assert.equal(asks(original, policy), false);
      assert.equal(
        asks(original, { ...policy, scheduler_validation: 'warn' }),
        false
      );
      assert.equal(asks(original, { ...policy, volume_mounts: mounts }), true);
      assert.equal(
        asks(original, { ...policy, request_priority_mode: 'AUTO' }),
        true
      );
    }
    assert.equal(
      asks(plain, {
        plugin_policy: { min_replicas: 0 },
        gpu_selector: { label_selector: { zone: 'a' } }
      }),
      true
    );
  } finally {
    GPUStackPluginManager.register('enterprise', {} as any);
  }
});
