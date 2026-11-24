import { useIntl } from '@umijs/max';
import { Form } from 'antd';
import _ from 'lodash';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { identifyRecipes, queryRecipe } from '../../apis/recipes';
import { DeployFormKeyMap, modelSourceMap } from '../../config';
import { useFormContext } from '../../config/form-context';
import {
  RecipeFit,
  RecipeMatch,
  RecipeModelSource,
  RecipeRenderResult,
  renderNotices
} from '../../config/recipes';
import { enterRecipeGroup, leaveRecipeGroup } from './apply-roles';
import { pickDefault } from './pick-default';
import RecipeField from './recipe-field';
import RecipePicker, {
  RecipeApplied,
  RecipeSelection,
  variantLabel
} from './recipe-picker';

// Holds an object value for the form; an <input> would stringify it.
const HiddenValue: React.FC<{ value?: unknown }> = () => null;

type EntryState = {
  loading: boolean;
  // The recipe has variants for the model, none of which deploys here.
  unfit?: boolean;
  label?: string;
  fit?: RecipeFit;
  notices?: string[];
  selection?: RecipeSelection;
};

/**
 * The recipe configuration a deployment of the form's model uses, shown as
 * the catalog drawer shows its own. The model is identified by its source;
 * the first of its recipe's variants that deploys on the cluster is applied,
 * replacing the backend, its version, parameters and env in the form, never
 * the model source. Opening the field picks another.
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
  const [state, setState] = useState<EntryState>({ loading: true });
  const [open, setOpen] = useState(false);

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
    setMatches([]);
    setState({ loading: true });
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
        if (!match || !clusterId) {
          setState({ loading: false });
          return;
        }
        const detail = await queryRecipe(match.recipe.id);
        const { picked, unfit } = await pickDefault(match.recipe.id, detail, {
          clusterId,
          source: modelSource,
          variants: match.variants
        });
        if (cancelled) {
          return;
        }
        if (!picked) {
          setState({ loading: false, unfit });
          return;
        }
        await applyRendered(picked.rendered);
        setState({
          loading: false,
          label: `${match.recipe.title} · ${picked.variant.backend} · ${variantLabel(picked.variant, intl)}`,
          fit: picked.fit,
          notices: noticesOf(picked.rendered),
          selection: picked.selection
        });
      } catch {
        // No recipe is the same as no answer here: the form works without one.
        if (!cancelled) {
          setState({ loading: false });
        }
      }
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [modelSource, clusterId, isGGUF, fromCatalog]);

  const handleApply = async ({
    rendered,
    label,
    fit,
    selection
  }: RecipeApplied) => {
    setOpen(false);
    await applyRendered(rendered);
    setState({
      loading: false,
      label,
      fit,
      notices: noticesOf(rendered),
      selection
    });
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

  const text =
    state.label ||
    intl.formatMessage({
      id: state.loading
        ? 'models.recipe.identifying'
        : state.unfit
          ? 'models.recipe.none.fit'
          : 'models.recipe.none'
    });
  return (
    <>
      {reference}
      <RecipeField
        text={text}
        fit={state.fit}
        loading={state.loading}
        // Without a match the picker searches the recipes.
        openable
        onOpen={() => setOpen(true)}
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
