export interface Gpu {
  uuid: string;
  name: string;
  vendor: string;
  index: number;
  core: {
    total: number;
    allocated: number;
    utilization_rate: number;
  };
  memory: {
    total: number;
    allocated: number;
    used: number;
    utilization_rate: number;
  };
  temperature: number;
}

export interface GPUMaintenance {
  enabled: boolean;
  message?: string | null;
}

export interface GPUDeviceItem {
  device_index?: number;
  device_chip_index?: number;
  driver_version?: string;
  runtime_version?: string;
  power_used?: number;
  power_limit?: number;
  uuid: string;
  name: string;
  vendor: string;
  // device runtime backend, e.g. cuda / rocm / cann
  type?: string;
  index: number;
  core?: {
    total?: number | null;
    utilization_rate?: number | null;
  } | null;
  memory?: {
    total?: number | null;
    utilization_rate?: number | null;
    is_unified_memory?: boolean | null;
    used?: number | null;
    allocated?: number | null;
    // What the scheduler may still allocate; null when the capacity is unknown.
    allocatable?: number | null;
  } | null;
  temperature?: number | null;
  labels?: Record<string, string>;
  maintenance?: GPUMaintenance | null;
  id: string;
  worker_id: number;
  worker_name: string;
  worker_ip: string;
  cluster_id?: number;
  // Denormalized from the parent worker → cluster on the wire so
  // per-row tenant filtering works without joining.
  owner_principal_id?: number | null;
}

export interface GPUAllocationItem {
  model_id: number;
  model_name: string;
  model_instance_id: number;
  model_instance_name: string;
  state: string;
  vram: number;
}

export interface GPUAllocations {
  total: number | null;
  system_reserved: number;
  allocated: number;
  allocatable: number | null;
  items: GPUAllocationItem[];
  // Held by model instances the caller may not view.
  hidden_vram: number;
}

export interface Filesystem {
  name: string;
  mount_point: string;
  mount_from: string;
  total: number;
  used: number;
  free: number;
  available: number;
}

export interface Kernel {
  name: string;
  release: string;
  version: string;
  architecture: string;
}

export interface WorkerLabelOption {
  key: string;
  values: string[];
}

export interface ListItem {
  name: string;
  hostname: string;
  address: string;
  labels: Record<string, string>;
  state: string;
  ip: string;
  cluster_id: number;
  kv_transfer_ifname?: string | null;
  // Denormalized from the parent cluster on the wire so per-row
  // tenant filtering works without joining.
  owner_principal_id?: number | null;
  state_message: string;
  ssh_key_id: string;
  // Provider-recorded facts about the backing cloud instance. `ssh_endpoint`
  // is only present when SSH does not answer on `advertise_address:22` — see
  // `resolveSSHAccess` in `utils/ssh-access.ts`.
  provider_config?: {
    ssh_endpoint?: {
      host: string;
      port: number;
      user?: string;
    };
    [key: string]: any;
  } | null;
  advertise_address: string;
  provision_progress: string;
  system_reserved?: { ram?: number | null; vram?: number | null } | null;
  worker_version: string;
  maintenance: {
    enabled: boolean;
    message: string;
  };
  status?: {
    cpu?: {
      total?: number | null;
      allocated?: number | null;
      utilization_rate?: number | null;
    } | null;
    memory?: {
      total?: number | null;
      used?: number | null;
      allocated?: number | null;
      allocatable?: number | null;
      is_unified_memory?: boolean | null;
    } | null;
    gpu_devices?: GPUDeviceItem[] | null;
    swap?: {
      total?: number | null;
      used?: number | null;
    } | null;
    filesystem?: Filesystem[] | null;
    os?: {
      name: string;
      version: string;
    } | null;
    kernel?: Kernel | null;
    // Location facts the runtime read off the hardware (today: the NVIDIA
    // NVLink clique), keyed like labels. A label with the same key wins.
    topology_facts?: Record<string, string> | null;
    uptime?: {
      uptime: number;
      boot_time: string;
    } | null;
  } | null;
  id: number;
  created_at: string;
  updated_at: string;
}

export interface ModelFile {
  source: string;
  huggingface_repo_id: string;
  huggingface_filename: string;
  ollama_library_model_name: string;
  model_scope_model_id: string;
  model_scope_file_path: string;
  local_path: string;
  local_dir: string;
  worker_id?: number | null;
  worker_name?: string | null;
  cluster_id?: number | null;
  owner_principal_id?: number | null;
  size: number;
  download_progress: number;
  resolved_paths: string[];
  state: string;
  state_message: string;
  id: number;
  created_at: string;
  updated_at: string;
  is_lora: boolean;
}

export interface ModelFileFormData {
  source: string;
  huggingface_repo_id: string;
  huggingface_filename: string;
  ollama_library_model_name: string;
  model_scope_model_id: string;
  model_scope_file_path: string;
  local_path: string;
  local_dir: string;
  cluster_id?: number;
  worker_id?: number;
  is_lora: boolean;
}

export interface WorkerLabelsFormPayload {
  name: string;
  labels?: Record<string, string>;
  kv_transfer_ifname?: string | null;
}

export interface WorkerLabelsFormData extends WorkerLabelsFormPayload {
  labels: Record<string, string>;
}

export interface WorkerLabelsUpdate {
  worker_ids: number[];
  labels: Record<string, string>;
}

export interface GPUDeviceUpdate {
  labels?: Record<string, string>;
  maintenance?: GPUMaintenance | null;
}

export interface GPUDeviceLabelsUpdate {
  gpu_ids: string[];
  labels: Record<string, string>;
}
