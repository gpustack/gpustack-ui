import type { BenchmarkConfig, BenchmarkImport, FormData } from './types';

function isConfig(value: unknown): value is BenchmarkConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.name === 'string' &&
    typeof row.dataset_name === 'string' &&
    (row.description == null || typeof row.description === 'string') &&
    (row.profile == null || typeof row.profile === 'string') &&
    (row.target_mode == null ||
      row.target_mode === 'model_instance' ||
      row.target_mode === 'route') &&
    ![
      'target',
      'id',
      'cluster_id',
      'worker_id',
      'model_id',
      'snapshot',
      'state'
    ].some((key) => key in row)
  );
}

// Validate only the fields used to render the form. The server validates the
// entire workload against the selected deployment before creating a run.
export function parseBenchmarkConfigs(text: string): BenchmarkConfig[] {
  const parsed: unknown = JSON.parse(text);
  const configs: unknown[] = Array.isArray(parsed) ? parsed : [parsed];
  if (!configs.length || configs.length > 20 || !configs.every(isConfig)) {
    throw new Error('Invalid benchmark configuration');
  }
  // Runs recorded before target modes were introduced measured an instance.
  return configs.map((config) => ({
    ...config,
    target_mode: config.target_mode ?? 'model_instance'
  }));
}

export function prepareBenchmarkImport(
  config: BenchmarkConfig,
  values: Pick<
    FormData,
    | 'name'
    | 'description'
    | 'target_mode'
    | 'model_id'
    | 'model_instance_name'
    | 'route_name'
  >
): BenchmarkImport {
  return {
    ...config,
    name: values.name,
    description: values.description,
    target_mode: values.target_mode,
    target: {
      model_id: values.model_id,
      ...(values.target_mode === 'route'
        ? { route_name: values.route_name }
        : { model_instance_name: values.model_instance_name })
    }
  };
}
