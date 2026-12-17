import {
  RecipeOptionItem,
  RecipeRenderResult,
  RecipeVariant
} from '../../config/recipes';
import { CatalogSpec } from '../../config/types';

/** A legacy catalog already filters specs by cluster. Keep the original
 * checkpoint and runtime together when changing the selected spec. */
export const catalogSpecOptions = (
  specs: (CatalogSpec & { env?: Record<string, string> })[],
  recipeId: string
) =>
  specs.map((spec, index) => {
    const {
      source,
      huggingface_repo_id,
      huggingface_filename,
      model_scope_model_id,
      model_scope_file_path,
      local_path,
      backend,
      backend_parameters,
      backend_version,
      env,
      categories,
      distributed_inference_across_workers,
      quantization,
      mode,
      name: _name,
      ready_replicas: _ready,
      ...deployment
    } = spec;
    const variant: RecipeVariant = {
      name: `catalog-${index + 1}`,
      backend,
      repo_id:
        local_path ||
        model_scope_model_id ||
        huggingface_repo_id ||
        spec.ollama_library_model_name ||
        '',
      source,
      mode,
      quantization,
      backend_version,
      label: '',
      description: '',
      backend_parameters: backend_parameters || [],
      env: env || {},
      deployment,
      features: [],
      default_features: [],
      default_modes: {},
      requires_hf_access: false,
      verification: 'custom-provided',
      origin: { source: 'custom-catalog' }
    };
    const option: RecipeOptionItem = {
      recipeId,
      variant,
      fit: { name: variant.name, fit: 'matched', messages: [] }
    };
    const rendered: RecipeRenderResult = {
      model_source: {
        source,
        huggingface_repo_id,
        huggingface_filename,
        model_scope_model_id,
        model_scope_file_path,
        local_path
      },
      backend,
      backend_version,
      backend_parameters: variant.backend_parameters,
      env: variant.env,
      categories: categories || [],
      distributed_inference_across_workers,
      fields: deployment,
      requires_hf_access: false
    };
    return { option, rendered };
  });
