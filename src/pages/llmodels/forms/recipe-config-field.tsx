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
  const { recipeConfig, onRecipeConfigChange } = useCatalogFormContext();

  if (formKey !== DeployFormKeyMap.CATALOG || !recipeConfig) return null;

  const { label, fit, loading, unfit, notices } = recipeConfig;
  const text =
    label ||
    intl.formatMessage({
      id: loading
        ? 'models.recipe.evaluating'
        : unfit
          ? 'models.recipe.none.fit'
          : 'models.recipe.none.manual'
    });

  return (
    <RecipeField
      text={text}
      fit={fit}
      loading={loading}
      // A recipe that does not fit can still be looked at in the picker.
      openable={!!label || !!unfit}
      onOpen={() => onRecipeConfigChange?.()}
      notices={notices}
    />
  );
};

export default RecipeConfigField;
