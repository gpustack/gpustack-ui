import { request } from '@umijs/max';
import {
  CustomRecipeDocument,
  CustomRecipeRecord,
  RecipeDetail,
  RecipeEvaluateResult,
  RecipeFeatureChoice,
  RecipeIdentifyResult,
  RecipeModelSource,
  RecipeRenderResult,
  RecipeSourceFilter,
  RecipeSummary,
  RecipeVariantRow
} from '../config/recipes';

export const RECIPES_API = '/recipes';
export const CUSTOM_RECIPES_API = '/custom-recipes';

export async function queryRecipeList(params?: {
  search?: string;
  cluster_id?: number;
}) {
  return request<{ items: RecipeSummary[] }>(RECIPES_API, {
    method: 'GET',
    params
  });
}

export interface RecipeHardwareOption {
  label: string;
  vendor: string;
  count: number;
}

export async function queryRecipeHardware(params?: { vendor?: string }) {
  return request<{ items: RecipeHardwareOption[] }>(`${RECIPES_API}/hardware`, {
    method: 'GET',
    params,
    skipErrorHandler: true
  });
}

export interface RecipeBackendOption {
  backend_name: string;
  backend_source?: string;
  enabled?: boolean;
}

export async function queryRecipeBackends() {
  return request<{ items: RecipeBackendOption[] }>('/inference-backends/list', {
    method: 'GET',
    skipErrorHandler: true
  });
}

export async function queryRecipeVariants(params: {
  page: number;
  perPage?: number;
  search?: string;
  source?: RecipeSourceFilter;
  backend?: string;
  vendor?: string;
  hardware?: string;
  verified?: boolean;
  sort_by?: string;
}) {
  return request<Global.PageResponse<RecipeVariantRow>>(
    `${RECIPES_API}/variants`,
    { method: 'GET', params, skipErrorHandler: true }
  );
}

export async function queryCustomRecipe(id: number) {
  return request<CustomRecipeRecord>(`${CUSTOM_RECIPES_API}/${id}`, {
    method: 'GET'
  });
}

export async function addCustomVariant(data: CustomRecipeDocument) {
  return request<CustomRecipeRecord>(`${CUSTOM_RECIPES_API}/variants`, {
    method: 'POST',
    data
  });
}

export async function updateCustomRecipe(
  id: number,
  data: CustomRecipeDocument,
  revision: number
) {
  return request<CustomRecipeRecord>(`${CUSTOM_RECIPES_API}/${id}`, {
    method: 'PUT',
    params: { revision },
    data
  });
}

/** Configurations as a recipe document, downloaded as a file. */
export async function exportRecipes(params: {
  variants: { recipe_id: string; name: string }[];
}): Promise<{ data: Blob; headers: Record<string, any> }> {
  return request(`${RECIPES_API}/export`, {
    method: 'POST',
    data: params,
    responseType: 'blob',
    getResponse: true,
    skipErrorHandler: true
  });
}

export async function importCustomRecipes(params: { content: string }) {
  return request<{ created: string[]; updated: string[]; variants: number }>(
    `${CUSTOM_RECIPES_API}/import`,
    // What is refused is shown beside the document, not as a toast.
    { method: 'POST', data: params, skipErrorHandler: true }
  );
}

export async function deleteCustomRecipe(id: number, revision: number) {
  return request(`${CUSTOM_RECIPES_API}/${id}`, {
    method: 'DELETE',
    params: { revision }
  });
}

export async function queryRecipe(
  id: string,
  options?: { skipErrorHandler?: boolean; clusterId?: number }
) {
  return request<RecipeDetail>(`${RECIPES_API}/${encodeURIComponent(id)}`, {
    method: 'GET',
    params: { cluster_id: options?.clusterId },
    skipErrorHandler: options?.skipErrorHandler
  });
}

export async function identifyRecipes(
  data: RecipeModelSource & { cluster_id?: number },
  options?: { token?: any }
) {
  return request<RecipeIdentifyResult>(`${RECIPES_API}/identify`, {
    method: 'POST',
    data,
    cancelToken: options?.token
  });
}

// Without a model source, each variant is judged on its own checkpoint.
export async function evaluateRecipe(
  id: string,
  data: Partial<RecipeModelSource> & {
    cluster_id?: number;
    backend?: string;
    variants?: string[];
    // Judge the variants by hardware, version and size alone, unscheduled.
    quick?: boolean;
  },
  options?: { token?: any }
) {
  return request<RecipeEvaluateResult>(
    `${RECIPES_API}/${encodeURIComponent(id)}/evaluate`,
    {
      method: 'POST',
      data,
      cancelToken: options?.token
    }
  );
}

export async function renderRecipe(
  id: string,
  data: Partial<RecipeModelSource> & {
    cluster_id?: number;
    revision?: string;
    variant: string;
    features: Record<string, RecipeFeatureChoice>;
  }
) {
  return request<RecipeRenderResult>(
    `${RECIPES_API}/${encodeURIComponent(id)}/render`,
    {
      method: 'POST',
      data
    }
  );
}
