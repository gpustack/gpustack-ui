import assert from 'node:assert/strict';
import { test } from 'node:test';
import { instanceBackendDisplay, instanceBackendLabel } from '../backend-label';

test('inheriting router shows Router with effective backend and version', () => {
  const model = {
    backend: 'vLLM',
    backend_version: '0.33.0',
    roles: [
      { name: 'router', replicas: 1, backend: null, backend_version: null }
    ]
  };

  assert.equal(
    instanceBackendLabel(
      { role: 'router', backend: 'vLLM', backend_version: '0.33.0' },
      model
    ),
    'Router (vLLM 0.33.0)'
  );
  assert.equal(
    instanceBackendLabel({ role: 'router' }, model),
    'Router (vLLM 0.33.0)'
  );
  assert.equal(
    instanceBackendLabel(
      { role: 'router', backend: 'vLLM', backend_version: '0.33.0' },
      {
        backend: 'vLLM',
        backend_version: undefined,
        roles: [{ name: 'router', replicas: 1, backend: null }]
      }
    ),
    'Router (vLLM 0.33.0)'
  );
  assert.equal(
    instanceBackendLabel(
      { role: 'router', backend: 'vLLM' },
      {
        backend: 'vLLM',
        roles: [{ name: 'router', replicas: 1, backend: null }]
      }
    ),
    'Router (vLLM)'
  );
  assert.equal(instanceBackendLabel({ role: 'router' }, {}), 'Router');
});

test('inheriting router shows the resolved image name directly when inheriting a custom or overridden image', () => {
  assert.equal(
    instanceBackendLabel(
      { role: 'router', backend: 'Custom' },
      {
        backend: 'Custom',
        image_name: 'repo/custom:v1',
        roles: [
          { name: 'router', replicas: 1, backend: null, image_name: null }
        ]
      }
    ),
    'Router (repo/custom:v1)'
  );
  assert.equal(
    instanceBackendLabel(
      { role: 'router', backend: 'vLLM' },
      {
        backend: 'vLLM',
        image_name: 'repo/vllm:dev',
        roles: [
          { name: 'router', replicas: 1, backend: null, image_name: null }
        ]
      }
    ),
    'Router (repo/vllm:dev)'
  );
  assert.equal(
    instanceBackendLabel(
      { role: 'router', backend: 'Custom' },
      {
        backend: 'Custom',
        image_name: null,
        roles: [{ name: 'router', replicas: 1, backend: null }]
      }
    ),
    'Router (Custom)'
  );
});

test('router with explicit backend or custom image uses its own declaration without inheriting parent fields', () => {
  const baseModel = {
    backend: 'vLLM',
    backend_version: '0.33.0',
    image_name: 'repo/parent:v1'
  };

  assert.equal(
    instanceBackendLabel(
      { role: 'router', backend: 'Custom' },
      {
        ...baseModel,
        roles: [
          {
            name: 'router',
            replicas: 1,
            backend: 'Custom',
            backend_version: null,
            image_name: 'repo/router:v2'
          }
        ]
      }
    ),
    'Custom (repo/router:v2)'
  );
  assert.equal(
    instanceBackendLabel(
      { role: 'router', backend: 'Custom' },
      {
        ...baseModel,
        roles: [
          { name: 'router', replicas: 1, backend: 'Custom', image_name: null }
        ]
      }
    ),
    'Custom'
  );
  assert.equal(
    instanceBackendLabel(
      { role: 'router', backend: 'declared-router', backend_version: '1.2.3' },
      {
        ...baseModel,
        roles: [
          {
            name: 'router',
            replicas: 1,
            backend: 'declared-router',
            backend_version: '1.2.3'
          }
        ]
      }
    ),
    'declared-router 1.2.3'
  );
  assert.equal(
    instanceBackendLabel(
      { role: 'router', backend: 'declared-router', backend_version: '1.2.3' },
      {
        ...baseModel,
        roles: [
          {
            name: 'router',
            replicas: 1,
            backend: 'declared-router',
            backend_version: null
          }
        ]
      }
    ),
    'declared-router 1.2.3'
  );
  assert.equal(
    instanceBackendLabel(
      { role: 'router', backend: 'declared-router' },
      {
        ...baseModel,
        roles: [
          {
            name: 'router',
            replicas: 1,
            backend: 'declared-router',
            backend_version: null
          }
        ]
      }
    ),
    'declared-router'
  );
  assert.equal(
    instanceBackendLabel(
      { role: 'router', backend: 'vLLM' },
      {
        ...baseModel,
        roles: [
          {
            name: 'router',
            replicas: 1,
            backend: 'vLLM',
            image_name: 'repo/vllm-router:dev'
          }
        ]
      }
    ),
    'vLLM (repo/vllm-router:dev)'
  );
});

test('non-router roles and plain deployments show custom images and isolate independent role fields', () => {
  assert.equal(
    instanceBackendLabel(
      { backend: 'Custom' },
      { backend: 'Custom', image_name: 'repo/plain:latest' }
    ),
    'Custom (repo/plain:latest)'
  );
  assert.equal(
    instanceBackendLabel(
      { backend: 'vllm' },
      { backend: 'vLLM', image_name: 'repo/vllm-custom:dev' }
    ),
    'vllm (repo/vllm-custom:dev)'
  );
  assert.equal(
    instanceBackendLabel(
      { role: 'prefill', backend: 'Custom' },
      {
        backend: 'vLLM',
        backend_version: '0.33.0',
        roles: [
          {
            name: 'prefill',
            replicas: 1,
            backend: 'Custom',
            image_name: 'repo/prefill:v1'
          }
        ]
      }
    ),
    'Custom (repo/prefill:v1)'
  );
  assert.equal(
    instanceBackendLabel(
      { role: 'decode', backend: 'SGLang' },
      {
        backend: 'vLLM',
        backend_version: '0.33.0',
        roles: [
          {
            name: 'decode',
            replicas: 1,
            backend: 'SGLang',
            backend_version: null
          }
        ]
      }
    ),
    'SGLang'
  );
  assert.equal(
    instanceBackendLabel(
      { role: 'decode', backend: 'SGLang', backend_version: '0.5.9' },
      {
        backend: 'vLLM',
        backend_version: '0.33.0',
        roles: [
          {
            name: 'decode',
            replicas: 1,
            backend: 'SGLang',
            backend_version: null
          }
        ]
      }
    ),
    'SGLang 0.5.9'
  );
  assert.equal(instanceBackendLabel({}, {}), '—');
});

test('stale instances do not attach a mismatched declaration image or version', () => {
  assert.equal(
    instanceBackendLabel(
      { role: 'router', backend: 'vLLM', backend_version: '0.33.0' },
      {
        backend: 'Custom',
        image_name: 'repo/new-custom:v2',
        roles: [{ name: 'router', replicas: 1, backend: null }]
      }
    ),
    'Router (vLLM 0.33.0)'
  );
  assert.equal(
    instanceBackendLabel(
      { role: 'decode', backend: 'reported-engine', backend_version: '2.0' },
      {
        backend: 'vLLM',
        backend_version: '0.33.0',
        roles: [
          {
            name: 'decode',
            replicas: 1,
            backend: 'Custom',
            image_name: 'repo/new-decode:v2'
          }
        ]
      }
    ),
    'reported-engine 2.0'
  );
  assert.equal(
    instanceBackendLabel(
      { role: 'decode', backend: 'vLLM' },
      {
        backend: 'SGLang',
        backend_version: '0.5.0',
        roles: [{ name: 'decode', replicas: 1, backend: null }]
      }
    ),
    'vLLM'
  );
});

test('worker-reported launch image and bound PD revision router take precedence over configured fields', () => {
  assert.deepEqual(
    instanceBackendDisplay(
      { role: 'router', image_name: 'example/running:v1' },
      {
        roles: [
          {
            name: 'router',
            replicas: 1,
            backend: 'Custom',
            image_name: 'example/configured:v2'
          }
        ]
      }
    ),
    {
      label: 'Custom',
      launchImage: 'example/running:v1'
    }
  );
  assert.deepEqual(
    instanceBackendDisplay(
      {
        role: 'router',
        pd_revision_id: 17,
        backend: 'vLLM Router',
        backend_version: '0.1.17',
        image_name: 'example/running-router:0.1.17'
      },
      {
        roles: [
          {
            name: 'router',
            replicas: 1,
            backend: 'next-router',
            backend_version: '2.0',
            image_name: 'example/next-router:2.0'
          }
        ]
      }
    ),
    {
      label: 'Router (vLLM Router 0.1.17)',
      launchImage: 'example/running-router:0.1.17'
    }
  );
  assert.deepEqual(
    instanceBackendDisplay(
      {
        role: 'router',
        backend: 'vLLM',
        backend_version: '0.33.0',
        image_name: 'repo/vllm:0.33.0'
      },
      {
        backend: 'vLLM',
        backend_version: '0.33.0',
        image_name: 'repo/vllm:old',
        roles: [{ name: 'router', replicas: 1, backend: null }]
      }
    ),
    {
      label: 'Router (vLLM 0.33.0)',
      launchImage: 'repo/vllm:0.33.0'
    }
  );
  assert.equal(
    instanceBackendLabel(
      { role: 'router', image_name: 'example/running:v1' },
      {
        backend: 'Custom',
        image_name: 'example/configured:v2',
        roles: [{ name: 'router', replicas: 1, backend: null }]
      }
    ),
    'Router (example/running:v1)'
  );
});

test('kv-conductor never inherits parent model backend, version, or image', () => {
  const parentModel = {
    backend: 'vLLM',
    backend_version: '0.33.0',
    image_name: 'repo/vllm:0.33.0',
    roles: [
      { name: 'prefill', replicas: 1, backend: null },
      { name: 'decode', replicas: 1, backend: null }
    ]
  };

  assert.deepEqual(
    instanceBackendDisplay({ role: 'kv-conductor' }, parentModel),
    { label: '—', launchImage: null }
  );
  assert.equal(
    instanceBackendLabel({ role: 'kv-conductor' }, parentModel),
    '—'
  );
  assert.equal(
    instanceBackendLabel(
      { role: 'kv-conductor' },
      {
        ...parentModel,
        roles: [
          ...parentModel.roles,
          {
            name: 'kv-conductor',
            replicas: 1,
            backend: null,
            backend_version: null,
            image_name: null
          }
        ]
      }
    ),
    '—'
  );
  assert.equal(
    instanceBackendLabel(
      { role: 'kv-conductor' },
      {
        ...parentModel,
        roles: [
          ...parentModel.roles,
          {
            name: 'kv-conductor',
            replicas: 1,
            image_name: 'repo/kv-conductor:v1'
          }
        ]
      }
    ),
    'repo/kv-conductor:v1'
  );
  assert.deepEqual(
    instanceBackendDisplay(
      {
        role: 'kv-conductor',
        backend: 'MindIE-Motor',
        backend_version: '3.3.0',
        image_name: 'repo/conductor:3.3.0'
      },
      parentModel
    ),
    {
      label: 'MindIE-Motor 3.3.0',
      launchImage: 'repo/conductor:3.3.0'
    }
  );
  assert.equal(
    instanceBackendLabel(
      { role: 'kv-conductor', image_name: 'repo/conductor:run' },
      parentModel
    ),
    'repo/conductor:run'
  );
});
