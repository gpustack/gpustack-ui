import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { test } from 'node:test';
import {
  generateK8sRegisterCommand,
  isNoWorkerSelection
} from '../../../cluster-management/config/worker-registration';
import {
  AddWorkerDockerNotes,
  GPUDriverMap,
  dockerEnvCommandMap,
  generateKubernetesEnvCommand,
  registerAddWokerCommandMap
} from '../gpu-driver';

const renderDenglinDockerCommand = () =>
  registerAddWokerCommandMap[GPUDriverMap.DENGLIN]({
    gpu: GPUDriverMap.DENGLIN,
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

test('Denglin Docker worker registration selects the dlrt runtime', () => {
  const args = parseDockerArgs(renderDenglinDockerCommand());
  const runtimeIndex = args.indexOf('--runtime');
  assert.notEqual(runtimeIndex, -1);
  assert.equal(args[runtimeIndex + 1], 'dlrt');
  assert.ok(args.includes('--privileged'));
  assert.ok(
    !args.some((argument) => argument.startsWith('DENGLIN_DEVICES=')),
    'the worker image declares DENGLIN_DEVICES for detection'
  );
});

test('Denglin Docker env check probes dlsmi and the dlrt Docker runtime', () => {
  const cmd = dockerEnvCommandMap[GPUDriverMap.DENGLIN];
  assert.ok(cmd.includes('dlsmi >/dev/null 2>&1'));
  assert.ok(cmd.includes('grep -q "dlrt"'));
});

test('Denglin Kubernetes env check queries the dlrt RuntimeClass', () => {
  const cmd = generateKubernetesEnvCommand(GPUDriverMap.DENGLIN);
  assert.ok(cmd.includes('kubectl get runtimeclass dlrt'));
});

const runKubernetesEnvCheck = (kubectlBody: string) =>
  spawnSync(
    'bash',
    [
      '-c',
      `kubectl() { ${kubectlBody}; }\n${generateKubernetesEnvCommand(GPUDriverMap.DENGLIN)}`
    ],
    { encoding: 'utf8' }
  );

test('Denglin Kubernetes env check passes when the dlrt RuntimeClass exists', () => {
  const result = runKubernetesEnvCheck('true');
  assert.equal(result.status, 0);
  assert.ok(result.stdout.includes('Denglin runtimeclass registered'));
});

test('Denglin Kubernetes env check fails when the dlrt RuntimeClass is missing', () => {
  const result = runKubernetesEnvCheck('return 1');
  assert.notEqual(result.status, 0);
  assert.ok(result.stdout.includes('Denglin runtimeclass issue'));
});

test('Denglin Docker worker notes include the DLRT prerequisite', () => {
  assert.deepEqual(AddWorkerDockerNotes[GPUDriverMap.DENGLIN], [
    'clusters.addworker.denglinNotes'
  ]);
});

test('Denglin Kubernetes manifest request uses the vendor name', () => {
  const command = generateK8sRegisterCommand({
    currentGPU: GPUDriverMap.DENGLIN,
    disableCpuWorker: true,
    server: 'https://gpustack.example',
    clusterId: 1,
    registrationToken: 'fake-token'
  });
  assert.ok(command.includes('?runtime=denglin&disable_cpu_worker=true'));
  assert.ok(!command.includes('runtime=dlrt'));
});

test('Denglin selection counts as a Kubernetes worker', () => {
  assert.equal(
    isNoWorkerSelection({
      disableCpuWorker: true,
      selectedGPUs: [GPUDriverMap.DENGLIN]
    }),
    false
  );
  assert.equal(
    isNoWorkerSelection({ disableCpuWorker: true, selectedGPUs: [] }),
    true
  );
});
