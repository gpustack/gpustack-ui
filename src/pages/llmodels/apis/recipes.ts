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

export async function queryRecipeList(params?: { search?: string }) {
  return request<{ items: RecipeSummary[] }>(RECIPES_API, {
    method: 'GET',
    params
  });
}

export async function queryRecipeVariants(params: {
  page: number;
  perPage?: number;
  search?: string;
  source?: RecipeSourceFilter;
  backend?: string;
  vendor?: string;
  verified?: boolean;
}) {
  return request<Global.PageResponse<RecipeVariantRow>>(
    `${RECIPES_API}/variants`,
    { method: 'GET', params }
  );
}

export async function queryCustomRecipes() {
  return request<{ items: CustomRecipeRecord[] }>(CUSTOM_RECIPES_API, {
    method: 'GET'
  });
}

export async function createCustomRecipe(data: CustomRecipeDocument) {
  return request<CustomRecipeRecord>(CUSTOM_RECIPES_API, {
    method: 'POST',
    data
  });
}

export async function updateCustomRecipe(
  id: number,
  data: CustomRecipeDocument
) {
  return request<CustomRecipeRecord>(`${CUSTOM_RECIPES_API}/${id}`, {
    method: 'PUT',
    data
  });
}

export async function deleteCustomRecipe(id: number) {
  return request(`${CUSTOM_RECIPES_API}/${id}`, {
    method: 'DELETE'
  });
}

export async function queryRecipe(
  id: string,
  options?: { skipErrorHandler?: boolean }
) {
  return request<RecipeDetail>(`${RECIPES_API}/${encodeURIComponent(id)}`, {
    method: 'GET',
    ...options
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
