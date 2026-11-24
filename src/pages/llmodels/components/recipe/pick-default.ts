import { evaluateRecipe, renderRecipe } from '../../apis/recipes';
import {
  RecipeDetail,
  RecipeFit,
  RecipeModelSource,
  RecipeRenderResult,
  RecipeVariant,
  defaultFeatureChoices
} from '../../config/recipes';
import { RecipeSelection } from './recipe-picker';

export interface RecipeDefault {
  variant: RecipeVariant;
  fit: RecipeFit;
  selection: RecipeSelection;
  rendered: RecipeRenderResult;
}

/**
 * The configuration a deployment starts from: on the best-ranked backend, the
 * first variant that deploys, judged by hardware, version and size; the form's
 * compatibility check schedules it. ``unfit`` when the recipe has variants but
 * none deploys on the cluster.
 *
 * Without a ``source``, the variant deploys its own checkpoint; with one, only
 * the ``variants`` written for that model are considered.
 */
export const pickDefault = async (
  recipeId: string,
  detail: RecipeDetail,
  options: {
    clusterId: number;
    source?: RecipeModelSource;
    variants?: string[];
  }
): Promise<{ picked?: RecipeDefault; unfit?: boolean }> => {
  const body = {
    ...options.source,
    cluster_id: options.clusterId,
    variants: options.variants
  };
  const ranked = (await evaluateRecipe(recipeId, body)).backends;
  const backend = ranked[0]?.backend;
  const fits = backend
    ? (await evaluateRecipe(recipeId, { ...body, backend, quick: true }))
        .variants
    : [];
  const fit = fits.find((v) => v.fit !== 'incompatible');
  const variant = detail.variants.find((v) => v.name === fit?.name);
  if (!fit || !variant || !backend) {
    return { unfit: fits.length > 0 };
  }
  const choices = defaultFeatureChoices(variant, detail.features);
  const rendered = await renderRecipe(recipeId, {
    ...options.source,
    cluster_id: options.clusterId,
    variant: variant.name,
    features: choices
  });
  return {
    picked: {
      variant,
      fit: fit.fit,
      selection: { backend, variant: variant.name, choices },
      rendered
    }
  };
};
