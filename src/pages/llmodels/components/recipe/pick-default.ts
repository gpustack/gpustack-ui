import _ from 'lodash';
import { evaluateRecipe, queryRecipe, renderRecipe } from '../../apis/recipes';
import {
  GENERIC_RECIPE_ID,
  RecipeDetail,
  RecipeFit,
  RecipeModelSource,
  RecipeOptionItem,
  RecipeRenderResult,
  RecipeSelection,
  RecipeVariant,
  applyAdvanced,
  defaultFeatureChoices
} from '../../config/recipes';

export interface RecipeDefault {
  variant: RecipeVariant;
  fit: RecipeFit;
  selection: RecipeSelection;
  rendered: RecipeRenderResult;
  adjusted?: boolean;
}

type LoadOptions = {
  clusterId: number;
  source?: RecipeModelSource;
  variants?: string[];
  generic?: boolean;
};

/**
 * Every configuration of a recipe, judged by hardware, version and size
 * alone, in the order the server ranks them: those that fit the cluster
 * best first, then an admin's own, then those serving from a single worker,
 * then by backend. The deployment form schedules the one applied.
 *
 * Without a ``source``, each configuration deploys its own checkpoint; with
 * one, only the ``variants`` written for that model are offered.
 */
export const loadRecipeOptions = async (
  recipeId: string,
  detail: RecipeDetail,
  options: LoadOptions
): Promise<RecipeOptionItem[]> => {
  const body = {
    ...options.source,
    cluster_id: options.clusterId,
    variants: options.variants
  };
  const { variants } = await evaluateRecipe(recipeId, { ...body, quick: true });
  const byName = new Map(detail.variants.map((v) => [v.name, v]));
  return variants.flatMap((fit) => {
    const variant = byName.get(fit.name);
    return variant
      ? [{ recipeId, variant, fit, generic: options.generic }]
      : [];
  });
};

/**
 * The configurations for any model, deploying ``source``; none when there
 * are none, or no model to deploy yet.
 */
export const loadGenericOptions = async (
  clusterId: number,
  source?: RecipeModelSource
): Promise<{ detail?: RecipeDetail; options: RecipeOptionItem[] }> => {
  if (!source) {
    return { options: [] };
  }
  try {
    // Absent until someone writes one: not an error to show.
    const detail = await queryRecipe(GENERIC_RECIPE_ID, {
      clusterId,
      skipErrorHandler: true
    });
    if (!detail.variants.length) {
      return { options: [] };
    }
    return {
      detail,
      options: await loadRecipeOptions(GENERIC_RECIPE_ID, detail, {
        clusterId,
        source,
        generic: true
      })
    };
  } catch {
    return { options: [] };
  }
};

/** Render against the target cluster, preserving any choices made in the builder. */
export const renderOption = async (
  item: RecipeOptionItem,
  detail: RecipeDetail,
  options: { clusterId: number; source?: RecipeModelSource },
  selection?: RecipeSelection
): Promise<RecipeDefault> => {
  const defaults = defaultFeatureChoices(item.variant, detail.features);
  const choices = selection?.choices ?? defaults;
  const advanced = selection?.advanced || [];
  const rendered = await renderRecipe(item.recipeId, {
    ...options.source,
    cluster_id: options.clusterId,
    variant: item.variant.name,
    revision: detail.revision,
    features: choices
  });
  return {
    variant: item.variant,
    fit: item.fit.fit,
    selection: selection ?? {
      recipeId: item.recipeId,
      backend: item.variant.backend,
      variant: item.variant.name,
      choices,
      generic: item.generic
    },
    adjusted: advanced.length > 0 || !_.isEqual(choices, defaults),
    rendered: advanced.length ? applyAdvanced(rendered, advanced) : rendered
  };
};

/**
 * The configuration a deployment starts from: the first that deploys, in the
 * order ``loadRecipeOptions`` gives, so it heads the field's list; the form's
 * compatibility check schedules it. ``unfit`` when the recipe has variants but
 * none deploys on the cluster. ``options`` are all of them, for the field to
 * offer.
 */
export const pickDefault = async (
  recipeId: string,
  detail: RecipeDetail,
  options: LoadOptions & {
    // A configuration chosen already: applied whether it deploys or not.
    preferred?: string | RecipeSelection;
    // A fingerprint can be shared by different checkpoints.
    suggestOnly?: boolean;
  }
): Promise<{
  picked?: RecipeDefault;
  unfit?: boolean;
  missingSelection?: boolean;
  options: RecipeOptionItem[];
}> => {
  const offered = await loadRecipeOptions(recipeId, detail, options);
  const selection =
    typeof options.preferred === 'object' ? options.preferred : undefined;
  const name =
    typeof options.preferred === 'string'
      ? options.preferred
      : selection?.variant;
  const preferred = offered.find((o) => o.variant.name === name);
  // A cluster may expose a different organization's configurations. Never
  // transfer builder settings to a different variant.
  if (
    selection &&
    (!preferred ||
      (selection.recipeId && selection.recipeId !== recipeId) ||
      preferred.variant.backend !== selection.backend)
  ) {
    return { missingSelection: true, options: offered };
  }
  const item = preferred || offered.find((o) => o.fit.fit !== 'incompatible');
  if (!item) {
    return { unfit: offered.length > 0, options: offered };
  }
  if (options.suggestOnly) {
    return { options: offered };
  }
  return {
    picked: await renderOption(item, detail, options, selection),
    options: offered
  };
};
