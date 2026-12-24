import _ from 'lodash';

export const GPUDriverMap = {
  NVIDIA: 'cuda',
  AMD: 'rocm',
  ASCEND: 'cann',
  HYGON: 'dtk',
  MOORE_THREADS: 'musa',
  ILUVATAR: 'corex',
  CAMBRICON: 'neuware',
  METAX: 'maca',
  THEAD: 'hggc',
  INTEL: 'oneapi',
  DENGLIN: 'dl'
};

export const ManufacturerMap = {
  [GPUDriverMap.NVIDIA]: 'NVIDIA',
  [GPUDriverMap.AMD]: 'AMD',
  [GPUDriverMap.ASCEND]: 'vendor.ascend',
  [GPUDriverMap.HYGON]: 'vendor.hygon',
  [GPUDriverMap.MOORE_THREADS]: 'vendor.moorthreads',
  [GPUDriverMap.ILUVATAR]: 'vendor.iluvatar',
  [GPUDriverMap.CAMBRICON]: 'vendor.cambricon',
  [GPUDriverMap.METAX]: 'vendor.metax',
  [GPUDriverMap.THEAD]: 'vendor.thead',
  [GPUDriverMap.INTEL]: 'vendor.intel',
  [GPUDriverMap.DENGLIN]: 'vendor.denglin'
};

export const manfacturerValueMap = {
  NVIDIA: 'nvidia',
  AMD: 'amd',
  ASCEND: 'ascend',
  HYGON: 'hygon',
  MOORE_THREADS: 'moorthreads',
  ILUVATAR: 'iluvatar',
  CAMBRICON: 'cambricon',
  METAX: 'metax',
  THEAD: 'thead',
  INTEL: 'intel',
  DENGLIN: 'denglin'
};

// A GPU device reports its manufacturer in `status.gpu_devices[].vendor` using
// the slugs above. Map them back to the driver key the vendor cards are keyed
// by, so a cluster's already-registered vendors can be resolved from its
// workers.
export const VendorDriverKeyMap: Record<string, string> = {
  [manfacturerValueMap.NVIDIA]: GPUDriverMap.NVIDIA,
  [manfacturerValueMap.AMD]: GPUDriverMap.AMD,
  [manfacturerValueMap.ASCEND]: GPUDriverMap.ASCEND,
  [manfacturerValueMap.HYGON]: GPUDriverMap.HYGON,
  [manfacturerValueMap.MOORE_THREADS]: GPUDriverMap.MOORE_THREADS,
  [manfacturerValueMap.ILUVATAR]: GPUDriverMap.ILUVATAR,
  [manfacturerValueMap.CAMBRICON]: GPUDriverMap.CAMBRICON,
  [manfacturerValueMap.METAX]: GPUDriverMap.METAX,
  [manfacturerValueMap.THEAD]: GPUDriverMap.THEAD,
  [manfacturerValueMap.INTEL]: GPUDriverMap.INTEL,
  [manfacturerValueMap.DENGLIN]: GPUDriverMap.DENGLIN
};

export const getDriverKeysByVendors = (vendors: (string | undefined)[]) => {
  return _.uniq(
    vendors
      .map((vendor) => VendorDriverKeyMap[_.toLower(vendor || '')])
      .filter(Boolean)
  );
};

export const GPUsConfigs: Record<
  string,
  {
    label: string;
    value: string;
    runtime: string;
    driver: string;
    gpuVendor?: string;
    locales: {
      label: string;
      locale?: boolean;
    };
  }
> = {
  [GPUDriverMap.NVIDIA]: {
    label: 'NVIDIA', // this label is used in echo command, do not translate
    value: GPUDriverMap.NVIDIA,
    runtime: 'nvidia',
    driver: 'nvidia-smi',
    gpuVendor: 'nvidia',
    locales: {
      label: 'NVIDIA',
      locale: false
    }
  },
  [GPUDriverMap.AMD]: {
    label: 'AMD',
    value: GPUDriverMap.AMD,
    runtime: 'amd',
    driver: 'amd-smi static',
    gpuVendor: 'amd',
    locales: {
      label: 'AMD',
      locale: false
    }
  },
  [GPUDriverMap.ASCEND]: {
    label: 'Ascend',
    value: GPUDriverMap.ASCEND,
    runtime: 'ascend',
    driver: 'npu-smi info',
    gpuVendor: 'ascend',
    locales: {
      label: 'vendor.ascend',
      locale: true
    }
  },
  [GPUDriverMap.HYGON]: {
    label: 'Hygon',
    value: GPUDriverMap.HYGON,
    runtime: 'hygon', // TODO: confirm runtime name
    driver: 'hy-smi',
    gpuVendor: 'hygon',
    locales: {
      label: 'vendor.hygon',
      locale: true
    }
  },
  [GPUDriverMap.MOORE_THREADS]: {
    label: 'Moore Threads',
    value: GPUDriverMap.MOORE_THREADS,
    runtime: 'mthreads',
    driver: 'mthreads-gmi',
    gpuVendor: 'mthreads',
    locales: {
      label: 'vendor.moorthreads',
      locale: true
    }
  },
  [GPUDriverMap.ILUVATAR]: {
    label: 'Iluvatar',
    value: GPUDriverMap.ILUVATAR,
    runtime: 'iluvatar',
    driver: 'ixsmi',
    gpuVendor: 'iluvatar',
    locales: {
      label: 'vendor.iluvatar',
      locale: true
    }
  },
  [GPUDriverMap.CAMBRICON]: {
    label: 'Cambricon',
    value: GPUDriverMap.CAMBRICON,
    runtime: 'cambricon',
    driver: 'cnmon info',
    gpuVendor: 'cambricon',
    locales: {
      label: 'vendor.cambricon',
      locale: true
    }
  },
  [GPUDriverMap.METAX]: {
    label: 'Metax',
    value: GPUDriverMap.METAX,
    runtime: 'metax',
    driver: 'mx-smi',
    gpuVendor: 'metax',
    locales: {
      label: 'vendor.metax',
      locale: true
    }
  },
  [GPUDriverMap.THEAD]: {
    label: 'T-Head PPU',
    value: GPUDriverMap.THEAD,
    runtime: 'thead', // TODO: confirm runtime name
    driver: 'ppu-smi',
    gpuVendor: 'thead',
    locales: {
      label: 'vendor.thead',
      locale: true
    }
  },
  [GPUDriverMap.INTEL]: {
    label: 'Intel',
    value: GPUDriverMap.INTEL,
    runtime: 'intel',
    // The worker image bundles the Level Zero libraries, so the host needs no
    // user-space driver: check that the kernel driver (i915 or xe) exposes a DRM
    // render node. The card node is not required.
    driver: 'ls /dev/dri/renderD*',
    gpuVendor: 'intel',
    locales: {
      label: 'vendor.intel',
      locale: true
    }
  },
  [GPUDriverMap.DENGLIN]: {
    label: 'Denglin',
    value: GPUDriverMap.DENGLIN,
    runtime: 'dlrt',
    driver: 'dlsmi',
    gpuVendor: 'denglin',
    locales: {
      label: 'vendor.denglin',
      locale: true
    }
  }
};

// Generate a Docker environment check for a host driver and OCI runtime.
const generateNvidiaDockerEnvCommand = (config: {
  label: string;
  value: string;
  runtime: string;
  driver: string;
}) => {
  const runtimeCheck =
    config.runtime === 'nvidia' ? 'Runtime.*nvidia' : config.runtime;

  return `${config.driver} >/dev/null 2>&1 && echo "${config.label} driver OK" || (echo "${config.label} driver issue"; exit 1) && sudo docker info 2>/dev/null | grep -q "${runtimeCheck}" && echo "${config.label} Container Toolkit OK" || (echo "${config.label} Container Toolkit not configured"; exit 1)`;
};

// avaliable for Hygon、Iluvatar、MetaX 、Cambricon、T-Head
const generateHygonDockerEnvCommand = (config: {
  label: string;
  value: string;
  runtime: string;
  driver: string;
}) => {
  return `${config.driver} >/dev/null 2>&1 && echo "${config.label} driver OK" || (echo "${config.label} driver issue"; exit 1)`;
};

const generateIntelDockerEnvCommand = (config: {
  label: string;
  driver: string;
}) => {
  return `${config.driver} >/dev/null 2>&1 && echo "${config.label} driver OK (discrete GPUs only; integrated-only GPUs are not reported)" || (echo "${config.label} driver issue"; exit 1)`;
};

// available for Kubernetes
export const generateKubernetesEnvCommand = (gpu: string) => {
  const config = GPUsConfigs[gpu] || {};
  if (gpu === GPUDriverMap.INTEL) {
    // Intel has no container runtime hook, hence no RuntimeClass to look for.
    // Check instead that NFD labelled a node as an Intel GPU node: the
    // operator's label (`feature.gpustack.ai/pci-intel.present=true`), the
    // chart's class-scoped NodeFeatureRule label, or Intel's own label. A
    // cluster that selects its Intel nodes with other labels
    // (`worker.intel.nodeSelector`) does not match any of these, hence the
    // hint. A kubectl failure is reported as such, not as missing labels.
    return `(nodes="$(kubectl get nodes -l feature.gpustack.ai/pci-intel.present=true -o name && kubectl get nodes -l feature.node.kubernetes.io/pci-03_8086.present=true -o name && kubectl get nodes -l intel.feature.node.kubernetes.io/gpu=true -o name)" || { echo "${config.label} kubectl cannot list the nodes, please check the cluster access"; exit 1; }; [ -n "$nodes" ] || { echo "${config.label} no node is labelled as an Intel GPU node, is Node Feature Discovery installed? A cluster that uses its own node labels sets worker.intel.nodeSelector instead"; exit 1; }; echo "${config.label} GPU nodes found (no RuntimeClass required)")`;
  }
  return `kubectl get runtimeclass ${config.runtime} > /dev/null 2>&1  && echo "${config.label} runtimeclass registered" || (echo "${config.label} runtimeclass issue"; exit 1)`;
};

export const dockerEnvCommandMap = {
  [GPUDriverMap.NVIDIA]: generateNvidiaDockerEnvCommand(
    GPUsConfigs[GPUDriverMap.NVIDIA]
  ),
  [GPUDriverMap.AMD]: generateNvidiaDockerEnvCommand(
    GPUsConfigs[GPUDriverMap.AMD]
  ),
  [GPUDriverMap.ASCEND]: generateNvidiaDockerEnvCommand(
    GPUsConfigs[GPUDriverMap.ASCEND]
  ),
  [GPUDriverMap.MOORE_THREADS]: generateNvidiaDockerEnvCommand(
    GPUsConfigs[GPUDriverMap.MOORE_THREADS]
  ),
  [GPUDriverMap.HYGON]: generateHygonDockerEnvCommand(
    GPUsConfigs[GPUDriverMap.HYGON]
  ),
  [GPUDriverMap.ILUVATAR]: generateNvidiaDockerEnvCommand(
    GPUsConfigs[GPUDriverMap.ILUVATAR]
  ),
  [GPUDriverMap.CAMBRICON]: generateHygonDockerEnvCommand(
    GPUsConfigs[GPUDriverMap.CAMBRICON]
  ),
  [GPUDriverMap.METAX]: generateHygonDockerEnvCommand(
    GPUsConfigs[GPUDriverMap.METAX]
  ),
  [GPUDriverMap.THEAD]: generateHygonDockerEnvCommand(
    GPUsConfigs[GPUDriverMap.THEAD]
  ),
  [GPUDriverMap.INTEL]: generateIntelDockerEnvCommand(
    GPUsConfigs[GPUDriverMap.INTEL]
  ),
  [GPUDriverMap.DENGLIN]: generateNvidiaDockerEnvCommand(
    GPUsConfigs[GPUDriverMap.DENGLIN]
  )
};

interface AddWorkerCommandParams {
  server: string;
  tag: string;
  token: string;
  image: string;
  gpu: string;
  workerIP?: string;
  modelDir?: string;
  containerName?: string;
  gpustackDataVolume?: string;
  cacheDir?: string;
  dtkVersion?: string;
  kvTransferIfname?: string;
  registrationInfo?: { env?: Record<string, string> };
}

const generateEnvArgs = (params: any, kvTransferIfname?: string) => {
  const env = {
    ...params.registrationInfo?.env,
    ...params.extraEnv
  };
  if (params.gpu === GPUDriverMap.NVIDIA) {
    // Only the explicit Worker selection belongs in the startup environment.
    delete env.GPUSTACK_KV_TRANSFER_IFNAME;
    if (kvTransferIfname) {
      env.GPUSTACK_KV_TRANSFER_IFNAME = kvTransferIfname;
    }
  }
  let envArgs = '';
  Object.entries(env).forEach(([key, value]) => {
    const argument = `${key}=${value}`;
    const quoted =
      key === 'GPUSTACK_KV_TRANSFER_IFNAME'
        ? `'${argument.replaceAll("'", "'\\''")}'`
        : `"${argument}"`;
    envArgs += `-e ${quoted} \\\n      `;
  });
  return envArgs;
};

// concat the args, the args is a key-value
const generateExtraArgs = (params: any) => {
  const args = params.registrationInfo?.args || [];
  if (args.length === 0) {
    return '';
  }
  let argsStr = '';
  args.forEach((item: string[]) => {
    argsStr += `${item[0]} ${_.isBoolean(item[1]) ? item[1] : item[1] || ''} \\\n      `;
  });
  return argsStr;
};

const generateExtraModelDirArg = (modelDir: string) => {
  const pathList = modelDir
    ?.split(',')
    .map((item) => item.trim())
    .filter((item) => item);
  if (pathList && pathList.length > 0) {
    return pathList
      .map((item) => `--volume ${item}:${item} \\`)
      .join('\n      ');
  }
  return '';
};

const setNormalArgs = (params: any, kvTransferIfname?: string) => {
  return `sudo docker run -d --name ${params.containerName || 'gpustack-worker'} \\
      -e "GPUSTACK_RUNTIME_DEPLOY_MIRRORED_NAME=${params.containerName || 'gpustack-worker'}" \\
      ${generateEnvArgs(params, kvTransferIfname)}
      --restart=unless-stopped \\
      --privileged \\
      --network=host \\
      --volume /var/run/docker.sock:/var/run/docker.sock \\
      --volume ${params.gpustackDataVolume || 'gpustack-data'}:/var/lib/gpustack \\
      ${generateExtraModelDirArg(params.modelDir)}
      ${params.cacheDir ? `--volume ${params.cacheDir}:/var/lib/gpustack/cache \\` : ''}`;
};

const setWorkerIPArg = (params: any) => {
  return `${params.workerIP ? `--worker-ip ${params.workerIP} \\` : ''}
      ${params.advertisAddress ? `--advertise-address ${params.advertisAddress} \\` : ''}`;
};

const setImageArgs = (params: any) => {
  return `${params.image} \\
      --server-url ${params.server} \\`;
};

// avaliable for  NVIDIA、MThreads
const registerWorker = (params: AddWorkerCommandParams) => {
  const config = GPUsConfigs[params.gpu];
  const kvTransferIfname =
    params.gpu === GPUDriverMap.NVIDIA && params.kvTransferIfname?.trim()
      ? params.kvTransferIfname
      : undefined;
  const commonArgs = setNormalArgs(params, kvTransferIfname);
  const imageArgs = setImageArgs(params);

  // remove empty enter lines and trailing backslash
  return `${commonArgs}
      --runtime ${config.runtime} \\
      ${imageArgs}
      ${setWorkerIPArg(params)}`;
};

// avaliable for AMD
const registerAMDWorker = (params: AddWorkerCommandParams) => {
  const config = GPUsConfigs[params.gpu];
  const commonArgs = setNormalArgs(params);
  const imageArgs = setImageArgs(params);
  // remove empty enter lines and trailing backslash
  return `${commonArgs}
      --volume /opt/rocm:/opt/rocm:ro \\
      --volume /opt/rocm/lib:/opt/rocm/lib:ro \\
      --runtime ${config.runtime} \\
      ${imageArgs}
      ${setWorkerIPArg(params)}`;
};

// avaliable for Ascend
const registerAscendWorker = (params: AddWorkerCommandParams) => {
  const config = GPUsConfigs[params.gpu];
  const commonArgs = setNormalArgs(params);
  const imageArgs = setImageArgs(params);
  // The host driver tree, which the containers this worker deploys inherit
  // along with the rest of its mounts. A transport that puts KV cache on
  // another node over Device RoCE reads the NPU NIC addresses through
  // hccn_tool, which lives here and which neither the accelerator runtime
  // nor the image supplies — without it that transport cannot start.
  return `${commonArgs}
      --volume /usr/local/Ascend/driver:/usr/local/Ascend/driver:ro \\
      --env "ASCEND_VISIBLE_DEVICES=$(sudo ls /dev/davinci* | head -1 | grep -o '[0-9]\\+' || echo "0")" \\
      --runtime ${config.runtime} \\
      ${imageArgs}
      ${setWorkerIPArg(params)}`;
};

// avaliable for t-head

const registerTHeadWorker = (params: AddWorkerCommandParams) => {
  const config = GPUsConfigs[params.gpu];
  const commonArgs = setNormalArgs({
    ...params,
    extraEnv: {
      GPUSTACK_RUNTIME_DOCKER_RESOURCE_INJECTION_POLICY: 'CDI'
    }
  });
  const imageArgs = setImageArgs(params);
  return `${commonArgs}
      --volume /usr/local/PPU_SDK:/usr/local/PPU_SDK:ro \\
      --volume /var/run/cdi:/var/run/cdi \\
      ${imageArgs}
      ${setWorkerIPArg(params)}`;
};

const registerHygonWorker = (params: AddWorkerCommandParams) => {
  const config = GPUsConfigs[params.gpu];
  // DTK 26.04 relocates the ROCm runtime under /opt/dtk/.hyhal and needs the
  // mirrored-deployment seam to leave ROCM_PATH untouched; DTK 25.04 keeps the
  // classic /opt/dtk layout.
  const isDTK2604 = params.dtkVersion === '26.04';
  const rocmPath = isDTK2604 ? '/opt/dtk/.hyhal' : '/opt/dtk';
  const commonArgs = setNormalArgs(
    isDTK2604
      ? {
          ...params,
          extraEnv: {
            GPUSTACK_RUNTIME_DEPLOY_MIRRORED_DEPLOYMENT_IGNORE_ENVIRONMENTS:
              'ROCM_PATH'
          }
        }
      : params
  );
  const imageArgs = setImageArgs(params);
  return `${commonArgs}
      --volume /opt/hyhal:/opt/hyhal:ro \\
      --volume /opt/dtk:/opt/dtk:ro \\
      --env ROCM_PATH=${rocmPath} \\
      --env ROCM_SMI_LIB_PATH=/opt/hyhal/lib \\
      ${imageArgs}
      ${setWorkerIPArg(params)}`;
};

const registerIluvatarWorker = (params: AddWorkerCommandParams) => {
  const config = GPUsConfigs[params.gpu];
  const commonArgs = setNormalArgs(params);
  const imageArgs = setImageArgs(params);
  return `${commonArgs}
      --volume /usr/local/corex:/usr/local/corex:ro \\
      --runtime ${config.runtime} \\
      ${imageArgs}
      ${setWorkerIPArg(params)}`;
};

const registerMetaXWorker = (params: AddWorkerCommandParams) => {
  const config = GPUsConfigs[params.gpu];
  const commonArgs = setNormalArgs(params);
  const imageArgs = setImageArgs(params);
  return `${commonArgs}
      --volume /opt/mxdriver:/opt/mxdriver:ro \\
      --volume /opt/maca:/opt/maca:ro \\
      ${imageArgs}
      ${setWorkerIPArg(params)}`;
};

const registerCambriconWorker = (params: AddWorkerCommandParams) => {
  const config = GPUsConfigs[params.gpu];
  const commonArgs = setNormalArgs(params);
  const imageArgs = setImageArgs(params);
  return `${commonArgs}
      --volume /usr/local/neuware:/usr/local/neuware:ro \\
      --volume /usr/bin/cnmon:/usr/bin/cnmon \\
      ${imageArgs}
      ${setWorkerIPArg(params)}`;
};

const registerIntelWorker = (params: AddWorkerCommandParams) => {
  const commonArgs = setNormalArgs({
    ...params,
    extraEnv: {
      GPUSTACK_RUNTIME_DOCKER_RESOURCE_INJECTION_POLICY: 'CDI'
    }
  });
  const imageArgs = setImageArgs(params);
  return `${commonArgs}
      --volume /var/run/cdi:/var/run/cdi \\
      ${imageArgs}
      ${setWorkerIPArg(params)}`;
};

export const registerAddWokerCommandMap = {
  [GPUDriverMap.NVIDIA]: registerWorker,
  [GPUDriverMap.AMD]: registerAMDWorker,
  [GPUDriverMap.ASCEND]: registerAscendWorker,
  [GPUDriverMap.HYGON]: registerHygonWorker,
  [GPUDriverMap.ILUVATAR]: registerIluvatarWorker,
  [GPUDriverMap.CAMBRICON]: registerCambriconWorker,
  [GPUDriverMap.METAX]: registerMetaXWorker,
  [GPUDriverMap.MOORE_THREADS]: registerWorker,
  [GPUDriverMap.THEAD]: registerTHeadWorker,
  [GPUDriverMap.INTEL]: registerIntelWorker,
  [GPUDriverMap.DENGLIN]: registerWorker
};

export const AddWorkerDockerNotes: Record<string, string[]> = {
  [GPUDriverMap.NVIDIA]: ['clusters.addworker.nvidiaNotes'],
  [GPUDriverMap.AMD]: [
    'clusters.addworker.amdNotes-01',
    'clusters.addworker.amdNotes-02'
  ],
  [GPUDriverMap.MOORE_THREADS]: [],
  [GPUDriverMap.ASCEND]: ['clusters.addworker.ascendNotes'],
  [GPUDriverMap.HYGON]: [
    'clusters.addworker.hygonNotes',
    'clusters.addworker.hygonNotes-02'
  ],
  [GPUDriverMap.ILUVATAR]: ['clusters.addworker.corexNotes'],
  [GPUDriverMap.CAMBRICON]: ['clusters.addworker.cambriconNotes'],
  [GPUDriverMap.METAX]: ['clusters.addworker.metaxNotes'],
  [GPUDriverMap.THEAD]: ['clusters.addworker.theadNotes-02'],
  [GPUDriverMap.INTEL]: ['clusters.addworker.intelNotes'],
  [GPUDriverMap.DENGLIN]: ['clusters.addworker.denglinNotes']
};
