import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { test } from 'node:test';
import {
  AddWorkerDockerNotes,
  GPUDriverMap,
  dockerEnvCommandMap,
  generateKubernetesEnvCommand,
  registerAddWokerCommandMap
} from '../gpu-driver';

const renderIntelDockerCommand = () =>
  registerAddWokerCommandMap[GPUDriverMap.INTEL]({
    gpu: GPUDriverMap.INTEL,
    image: 'gpustack/gpustack:example',
    server: 'https://gpustack.example',
    tag: 'example',
    token: 'fake-token',
    registrationInfo: {
      env: { GPUSTACK_TOKEN: 'fake-token' }
    }
  });

const parseDockerArgs = (command: string) => {
  const cleaned = command.trim().replace(/\s+$/gm, '').replace(/\\+$/, '');
  return execFileSync(
    'bash',
    ['-c', `set -e\nsudo() { printf '%s\\0' "$@"; }\n${cleaned}`],
    { encoding: 'utf8' }
  )
    .split('\0')
    .slice(0, -1);
};

test('Intel Docker worker registration enables CDI policy and mounts /var/run/cdi', () => {
  const args = parseDockerArgs(renderIntelDockerCommand());
  assert.ok(
    args.includes('GPUSTACK_RUNTIME_DOCKER_RESOURCE_INJECTION_POLICY=CDI')
  );
  assert.ok(args.includes('/var/run/cdi:/var/run/cdi'));
  assert.ok(!args.includes('--runtime'));
});

test('Intel Docker env check probes the DRM render node and notes discrete GPUs only', () => {
  const cmd = dockerEnvCommandMap[GPUDriverMap.INTEL];
  assert.ok(cmd.includes('/dev/dri/renderD*'));
  assert.ok(!cmd.includes('/dev/dri/card*'));
  assert.ok(cmd.includes('integrated-only GPUs are not reported'));
});

test('Intel Kubernetes env check looks for operator and NFD Intel GPU labels, not a RuntimeClass', () => {
  const cmd = generateKubernetesEnvCommand(GPUDriverMap.INTEL);
  assert.ok(cmd.includes('feature.gpustack.ai/pci-intel.present=true'));
  assert.ok(
    cmd.includes('feature.node.kubernetes.io/pci-03_8086.present=true')
  );
  assert.ok(cmd.includes('intel.feature.node.kubernetes.io/gpu=true'));
  assert.ok(!cmd.includes('runtimeclass'));
});

const runKubernetesEnvCheck = (kubectlBody: string) =>
  spawnSync(
    'bash',
    [
      '-c',
      `kubectl() { ${kubectlBody}; }\n${generateKubernetesEnvCommand(GPUDriverMap.INTEL)}`
    ],
    { encoding: 'utf8' }
  );

test('Intel Kubernetes env check passes when any supported Intel GPU label matches', () => {
  for (const label of [
    'feature.gpustack.ai/pci-intel.present=true',
    'feature.node.kubernetes.io/pci-03_8086.present=true',
    'intel.feature.node.kubernetes.io/gpu=true'
  ]) {
    const result = runKubernetesEnvCheck(
      `case "$*" in *"${label}"*) printf '%s' node/gpu-0;; esac`
    );
    assert.equal(result.status, 0, `expected pass for label ${label}`);
    assert.ok(result.stdout.includes('GPU nodes found'));
  }
});

test('Intel Kubernetes env check fails when no node is labelled', () => {
  const result = runKubernetesEnvCheck('true');
  assert.notEqual(result.status, 0);
  assert.ok(result.stdout.includes('Node Feature Discovery'));
  assert.ok(result.stdout.includes('worker.intel.nodeSelector'));
});

test('Intel Kubernetes env check tells a kubectl failure from missing labels', () => {
  const result = runKubernetesEnvCheck(
    "echo 'error: You must be logged in to the server' >&2; return 1"
  );
  assert.notEqual(result.status, 0);
  assert.ok(result.stdout.includes('check the cluster access'));
  assert.ok(!result.stdout.includes('Node Feature Discovery'));
});

test('Intel Docker worker notes include CDI guidance', () => {
  assert.deepEqual(AddWorkerDockerNotes[GPUDriverMap.INTEL], [
    'clusters.addworker.intelNotes'
  ]);
});
