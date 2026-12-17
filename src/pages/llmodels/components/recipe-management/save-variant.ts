import {
  addCustomVariant,
  queryRecipe,
  updateCustomRecipe
} from '../../apis/recipes';
import {
  CustomRecipeRecord,
  GENERIC_RECIPE_NAME,
  RecipeDetail,
  RecipeVariant
} from '../../config/recipes';
import {
  NEW_MODEL,
  VariantFormValues,
  checkpointTitle,
  customRecipeName,
  formToVariant,
  withVariant
} from './custom-recipe';

/**
 * Store a configuration from the recipe drawer: in place of the one it edits,
 * or added to the custom recipe of the model ``recipe`` is, or of the one
 * chosen in the drawer (of any model, for one written for any), which is
 * created when there is none yet.
 */
export const saveCustomVariant = async (options: {
  values: VariantFormValues;
  recipe?: RecipeDetail;
  // The configuration it was started from, for what the drawer does not edit.
  base?: Partial<RecipeVariant>;
  editing?: { record: CustomRecipeRecord; name: string };
}) => {
  const { values, base, editing } = options;
  // The model chosen for a configuration added to none.
  const recipe =
    options.recipe ||
    (values.scope === 'model' &&
    values.recipe_id &&
    values.recipe_id !== NEW_MODEL
      ? await queryRecipe(values.recipe_id)
      : undefined);
  const definitions = (recipe?.features || []).filter(
    (f) => values.scope !== 'any' && f.backend === values.backend
  );
  const features = definitions.map((f) => f.name);
  const variant = formToVariant(values, features, base);
  const generic = values.scope === 'any';
  if (editing) {
    await updateCustomRecipe(
      editing.record.id,
      withVariant(
        {
          ...editing.record.recipe,
          features: [
            ...(editing.record.recipe.features || []).filter(
              (f: { backend: string }) => f.backend !== values.backend
            ),
            ...definitions
          ]
        },
        variant,
        editing.name
      ),
      editing.record.revision
    );
    return;
  }
  const name = generic
    ? GENERIC_RECIPE_NAME
    : customRecipeName(recipe, variant.repo_id || '');
  await addCustomVariant({
    features: definitions,
    modelscope_ids: generic ? undefined : recipe?.modelscope_ids,
    name,
    title: generic
      ? 'Any model'
      : recipe?.title ||
        values.model_title?.trim() ||
        checkpointTitle(variant.repo_id || '') ||
        name,
    variants: [variant]
  });
};
