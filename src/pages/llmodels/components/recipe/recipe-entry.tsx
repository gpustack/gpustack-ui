import { useIntl } from '@umijs/max';
import { Form } from 'antd';
import _ from 'lodash';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { identifyRecipes, queryRecipe } from '../../apis/recipes';
import { DeployFormKeyMap, modelSourceMap } from '../../config';
import { useFormContext } from '../../config/form-context';
import {
  GENERIC_RECIPE_ID,
  RecipeDetail,
  RecipeFit,
  RecipeMatch,
  RecipeModelSource,
  RecipeOptionItem,
  RecipeRenderResult,
  RecipeVariantFit,
  optionKey,
  renderNotices
} from '../../config/recipes';
import { enterRecipeGroup, leaveRecipeGroup } from './apply-roles';
import { loadGenericOptions, pickDefault, renderOption } from './pick-default';
import RecipeField from './recipe-field';
import RecipePicker, { RecipeApplied, RecipeSelection } from './recipe-picker';

// Holds an object value for the form; an <input> would stringify it.
const HiddenValue: React.FC<{ value?: unknown }> = () => null;

type EntryState = {
  loading: boolean;
  // The recipe has variants for the model, none of which deploys here.
  unfit?: boolean;
  options: RecipeOptionItem[];
  // The option applied, by ``optionKey``.
  value?: string;
  adjusted?: boolean;
  fit?: RecipeFit;
  notices?: string[];
  selection?: RecipeSelection;
};

const LOADING: EntryState = { loading: true, options: [] };

/**
 * The recipe configuration a deployment of the form's model uses, chosen in
 * a dropdown as the catalog drawer chooses its own. The model is identified by
 * its source; the first of its recipe's variants that deploys on the cluster
 * is applied, replacing the backend, its version, parameters and env in the
 * form, never the model source. The recipe builder picks one option by option.
 *
 * The catalog drawer picks its configuration itself (the model source comes
 * with it), so there this only holds the recipe reference.
 */
const RecipeEntry: React.FC = () => {
  const intl = useIntl();
  const form = Form.useFormInstance();
  const {
    formKey,
    isGGUF,
    flatBackendOptions,
    onBackendChange,
    onValuesChange,
    setImageModePicked,
    setPDEnabled
  } = useFormContext();

  const source = Form.useWatch('source', form);
  const huggingfaceRepoId = Form.useWatch('huggingface_repo_id', form);
  const modelScopeModelId = Form.useWatch('model_scope_model_id', form);
  const localPath = Form.useWatch('local_path', form);
  const clusterId = Form.useWatch('cluster_id', form);

  const [matches, setMatches] = useState<RecipeMatch[]>([]);
  const [state, setState] = useState<EntryState>(LOADING);
  const [open, setOpen] = useState(false);
  // The recipes the options come from, to render one chosen.
  const detailsRef = useRef<Record<string, RecipeDetail>>({});

  const modelSource: RecipeModelSource | null = useMemo(() => {
    if (source === modelSourceMap.huggingface_value && huggingfaceRepoId) {
      return { source, huggingface_repo_id: huggingfaceRepoId };
    }
    if (source === modelSourceMap.modelscope_value && modelScopeModelId) {
      return { source, model_scope_model_id: modelScopeModelId };
    }
    if (source === modelSourceMap.local_path_value && localPath) {
      return { source, local_path: localPath };
    }
    return null;
  }, [source, huggingfaceRepoId, modelScopeModelId, localPath]);

  // The model the applied recipe was written for. Another model makes the
  // reference wrong; the first one seen may have arrived with it, from the
  // recipe list.
  const sourceKeyRef = useRef<string>();
  // Only the newest choice may land: a slower render would apply one the
  // user has already replaced.
  const applyRef = useRef(0);
  const fromCatalog = formKey === DeployFormKeyMap.CATALOG;

  const applyRendered = async (rendered: RecipeRenderResult) => {
    const group = {
      getFieldValue: form.getFieldValue,
      setFieldValue: form.setFieldValue,
      setPDEnabled
    };
    await leaveRecipeGroup(group, rendered.fields || {});
    const option = flatBackendOptions?.find(
      (item) => item.value === rendered.backend
    );
    form.setFieldValue('backend', rendered.backend);
    // The form's own backend switch first: it resets what belongs to the
    // previous engine, which the recipe's values then replace.
    await onBackendChange?.(rendered.backend, option);
    // The roles are the group's, set up apart from the model-level fields.
    const { image_name, run_command, ...fields } = _.omit(
      rendered.fields || {},
      ['roles', 'disaggregation']
    );
    form.setFieldsValue({
      ...fields,
      backend_version: image_name ? null : rendered.backend_version || null,
      image_name: image_name || null,
      run_command: run_command || null,
      backend_parameters: rendered.backend_parameters,
      ...(rendered.distributed_inference_across_workers != null
        ? {
            distributed_inference_across_workers:
              rendered.distributed_inference_across_workers
          }
        : {}),
      ...(rendered.categories?.[0]
        ? { categories: rendered.categories[0] }
        : {})
    });
    // Replaced, not merged: setFieldsValue deep-merges maps.
    form.setFieldValue('env', rendered.env);
    form.setFieldValue(['meta', 'recipe'], rendered.recipe);
    setImageModePicked?.(!!image_name);
    await enterRecipeGroup(group, rendered.fields || {});
    onValuesChange?.({}, form.getFieldsValue());
  };

  const noticesOf = (rendered: RecipeRenderResult) =>
    renderNotices(rendered).map(({ id, values }) =>
      intl.formatMessage({ id }, values)
    );

  useEffect(() => {
    if (fromCatalog) {
      return;
    }
    const sourceKey = JSON.stringify(modelSource);
    if (
      sourceKeyRef.current !== undefined &&
      sourceKeyRef.current !== sourceKey
    ) {
      form.setFieldValue(['meta', 'recipe'], undefined);
    }
    sourceKeyRef.current = sourceKey;
    applyRef.current += 1;
    detailsRef.current = {};
    setMatches([]);
    setState(LOADING);
    if (!modelSource || isGGUF) {
      return;
    }
    let cancelled = false;
    // Typed paths change on every keystroke; identify once typing settles.
    const timer = setTimeout(async () => {
      try {
        const found =
          (await identifyRecipes({ ...modelSource, cluster_id: clusterId }))
            .matches || [];
        if (cancelled) {
          return;
        }
        setMatches(found);
        const match = found[0];
        if (!clusterId) {
          setState({ loading: false, options: [] });
          return;
        }
        const [own, generic] = await Promise.all([
          match
            ? queryRecipe(match.recipe.id).then((detail) => {
                detailsRef.current[match.recipe.id] = detail;
                return pickDefault(match.recipe.id, detail, {
                  clusterId,
                  source: modelSource,
                  variants: match.variants
                });
              })
            : undefined,
          loadGenericOptions(clusterId, modelSource)
        ]);
        if (cancelled) {
          return;
        }
        if (generic.detail) {
          detailsRef.current[GENERIC_RECIPE_ID] = generic.detail;
        }
        const options = [...(own?.options || []), ...generic.options];
        const picked = own?.picked;
        if (!match || !picked) {
          setState({ loading: false, unfit: own?.unfit, options });
          return;
        }
        await applyRendered(picked.rendered);
        setState({
          loading: false,
          options,
          value: optionKey(match.recipe.id, picked.variant.name),
          fit: picked.fit,
          notices: noticesOf(picked.rendered),
          selection: picked.selection
        });
      } catch {
        // No recipe is the same as no answer here: the form works without one.
        if (!cancelled) {
          setState({ loading: false, options: [] });
        }
      }
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [modelSource, clusterId, isGGUF, fromCatalog]);

  const handleSelect = async (item: RecipeOptionItem) => {
    const detail =
      detailsRef.current[item.recipeId] || (await queryRecipe(item.recipeId));
    const applyId = ++applyRef.current;
    setState((current) => ({ ...current, loading: true }));
    try {
      const picked = await renderOption(item, detail, {
        clusterId,
        source: modelSource || undefined
      });
      if (applyId !== applyRef.current) {
        return;
      }
      await applyRendered(picked.rendered);
      setState((current) => ({
        ...current,
        loading: false,
        value: optionKey(item.recipeId, item.variant.name),
        adjusted: false,
        fit: picked.fit,
        notices: noticesOf(picked.rendered),
        selection: picked.selection
      }));
    } catch {
      if (applyId === applyRef.current) {
        setState((current) => ({ ...current, loading: false }));
      }
    }
  };

  const handleApply = async ({
    recipeId,
    rendered,
    fit,
    selection,
    variant,
    adjusted
  }: RecipeApplied) => {
    setOpen(false);
    applyRef.current += 1;
    await applyRendered(rendered);
    const value = optionKey(recipeId, variant.name);
    setState((current) => ({
      ...current,
      loading: false,
      // A recipe the builder found by name joins those offered.
      options: current.options.some(
        (o) => optionKey(o.recipeId, o.variant.name) === value
      )
        ? current.options
        : [
            ...current.options,
            {
              recipeId,
              variant,
              fit: {
                name: variant.name,
                fit: fit || 'incompatible'
              } as RecipeVariantFit,
              generic: selection.generic
            }
          ],
      value,
      adjusted,
      fit,
      notices: noticesOf(rendered),
      selection
    }));
  };

  // Registered whatever else renders: only registered fields are submitted.
  const reference = (
    <Form.Item name={['meta', 'recipe']} hidden noStyle>
      <HiddenValue />
    </Form.Item>
  );

  if (fromCatalog || !modelSource || isGGUF) {
    return reference;
  }

  const text = intl.formatMessage({
    id:
      state.loading && !state.options.length
        ? 'models.recipe.identifying'
        : state.unfit
          ? 'models.recipe.none.fit'
          : matches.length
            ? 'models.recipe.select.placeholder'
            : 'models.recipe.none'
  });
  return (
    <>
      {reference}
      <RecipeField
        options={state.options}
        value={state.value}
        text={text}
        adjusted={state.adjusted}
        fit={state.fit}
        loading={state.loading}
        onSelect={handleSelect}
        // Without a match the builder searches the recipes.
        onOpenBuilder={() => setOpen(true)}
        notices={state.notices}
      />
      <RecipePicker
        open={open}
        matches={matches}
        source={modelSource}
        clusterId={clusterId}
        current={state.selection}
        onCancel={() => setOpen(false)}
        onApply={handleApply}
      />
    </>
  );
};

export default RecipeEntry;
