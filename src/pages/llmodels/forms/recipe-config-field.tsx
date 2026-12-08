import { useIntl } from '@umijs/max';
import React from 'react';
import RecipeField from '../components/recipe/recipe-field';
import { DeployFormKeyMap } from '../config';
import { useCatalogFormContext, useFormContext } from '../config/form-context';

/**
 * The recipe configuration a catalog deployment uses. The drawer preselects
 * the first one that deploys on the cluster. With none to offer, the form
 * below is filled in by hand.
 */
const RecipeConfigField: React.FC = () => {
  const intl = useIntl();
  const { formKey } = useFormContext();
  const { recipeConfig, onRecipeConfigChange, onRecipeSelect } =
    useCatalogFormContext();

  if (formKey !== DeployFormKeyMap.CATALOG || !recipeConfig) return null;

  const {
    options = [],
    value,
    adjusted,
    fit,
    loading,
    unfit,
    notices
  } = recipeConfig;
  const text = intl.formatMessage({
    id:
      loading && !options.length
        ? 'models.recipe.evaluating'
        : unfit
          ? 'models.recipe.none.fit'
          : options.length
            ? 'models.recipe.select.placeholder'
            : 'models.recipe.none.manual'
  });

  return (
    <RecipeField
      options={options}
      value={value}
      text={text}
      adjusted={adjusted}
      fit={fit}
      loading={loading}
      onSelect={(item) => onRecipeSelect?.(item)}
      // A recipe that does not fit can still be looked at in the builder.
      onOpenBuilder={options.length ? onRecipeConfigChange : undefined}
      notices={notices}
    />
  );
};

export default RecipeConfigField;
