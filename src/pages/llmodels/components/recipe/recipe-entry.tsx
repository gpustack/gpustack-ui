import { useIntl } from '@umijs/max';
import { Form } from 'antd';
import _ from 'lodash';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { identifyRecipes, queryRecipe } from '../../apis/recipes';
import {
  DeployFormKeyMap,
  mergeBackendParameters,
  modelSourceMap
} from '../../config';
import { useFormContext } from '../../config/form-context';
import {
  GENERIC_RECIPE_ID,
  RecipeDetail,
  RecipeFit,
  RecipeMatch,
  RecipeModelSource,
  RecipeOptionItem,
  RecipeRenderResult,
  RecipeSelection,
  RecipeVariantFit,
  optionKey,
  renderNotices
} from '../../config/recipes';
import { enterRecipeGroup, leaveRecipeGroup } from './apply-roles';
import { loadGenericOptions, pickDefault, renderOption } from './pick-default';
import RecipeField from './recipe-field';
import RecipePicker, { RecipeApplied } from './recipe-picker';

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
// No model to identify yet.
const IDLE: EntryState = { loading: false, options: [] };

const IDENTIFIED_SOURCES = [
  modelSourceMap.huggingface_value,
  modelSourceMap.modelscope_value,
  modelSourceMap.local_path_value
];

/**
 * A unique exact checkpoint match applies the first compatible variant
 * automatically. Fingerprint matches are suggestions for manual selection.
 * Applying a variant updates the backend, version, parameters and environment
 * while preserving the model source.
 *
 * The catalog drawer picks its configuration itself (the model source comes
 * with it), so there this only holds the recipe reference.
 */
const RecipeEntry: React.FC<{
  allowAutoApply: () => boolean;
}> = ({ allowAutoApply }) => {
  const intl = useIntl();
  const form = Form.useFormInstance();
  const {
    formKey,
    isGGUF,
    flatBackendOptions,
    onBackendChange,
    onValuesChange,
    setImageModePicked,
    setPDEnabled,
    onRecipeApply,
    recipeEdited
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
    if (source === modelSourceMap.local_path_value && localPath?.trim()) {
      return { source, local_path: localPath.trim() };
    }
    return null;
  }, [source, huggingfaceRepoId, modelScopeModelId, localPath]);

  // Only the newest choice may land: a slower render would apply one the
  // user has already replaced.
  const applyRef = useRef(0);
  const appliedFields = useRef<string[]>([]);
  const fromCatalog = formKey === DeployFormKeyMap.CATALOG;

  // A default belongs to the selected model, including an exact local
  // path in a custom recipe. Changing only the cluster keeps the guard.
  const applied = useRef(false);
  useEffect(() => {
    applied.current = false;
  }, [source, huggingfaceRepoId, modelScopeModelId, localPath]);

  const canApplyDefault = () =>
    !applied.current && allowAutoApply() && !recipeEdited?.current;

  const applyRendered = async (rendered: RecipeRenderResult, auto = false) => {
    const generation = applyRef.current;
    const current = () =>
      generation === applyRef.current && !(auto && recipeEdited?.current);
    // PD can be enabled while the backend switch is suspended. Stop both
    // writers before they restore model-level defaults cleared by the toggle.
    // Once the recipe installs its own roles it may itself turn PD on.
    const canWriteModel = () => current() && (!auto || allowAutoApply());
    const group = {
      getFieldValue: form.getFieldValue,
      setFieldValue: form.setFieldValue,
      setPDEnabled
    };
    await leaveRecipeGroup(group, canWriteModel);
    if (!canWriteModel()) return false;
    const option = flatBackendOptions?.find(
      (item) => item.value === rendered.backend
    );
    if (appliedFields.current.length) form.resetFields(appliedFields.current);
    onRecipeApply?.();
    form.setFieldValue('backend', rendered.backend);
    // The form's own backend switch first: it resets what belongs to the
    // previous engine, which the recipe's values then replace.
    await onBackendChange?.(rendered.backend, option, canWriteModel);
    if (!canWriteModel()) return false;
    // The roles are the group's, set up apart from the model-level fields.
    const { image_name, run_command, ...fields } = _.omit(
      rendered.fields || {},
      ['roles', 'disaggregation']
    );
    // Only reset fields supplied by this configuration when it is replaced.
    appliedFields.current = Object.keys(fields);
    for (const [key, value] of Object.entries(fields))
      form.setFieldValue(key, value);
    form.setFieldsValue({
      backend_version: image_name ? null : rendered.backend_version || null,
      image_name: image_name || null,
      run_command: run_command || null,
      backend_parameters: mergeBackendParameters(
        option?.default_backend_param,
        rendered.backend_parameters
      ),
      distributed_inference_across_workers:
        rendered.distributed_inference_across_workers ?? true,
      ...(rendered.categories?.[0]
        ? { categories: rendered.categories[0] }
        : {})
    });
    // Replaced, not merged: setFieldsValue deep-merges maps.
    form.setFieldValue('env', rendered.env);
    // A configuration without speculative decoding turns off the previous
    // one's rather than keeping it.
    form.setFieldValue(
      'speculative_config',
      fields.speculative_config || { enabled: false }
    );
    setImageModePicked?.(!!image_name);
    await enterRecipeGroup(group, rendered.fields || {}, current);
    if (!current()) return false;
    onValuesChange?.({}, form.getFieldsValue());
    return current();
  };

  const noticesOf = (rendered: RecipeRenderResult) =>
    renderNotices(rendered).map(({ id, values }) =>
      intl.formatMessage({ id }, values)
    );

  useEffect(() => {
    if (fromCatalog) {
      return;
    }
    const generation = ++applyRef.current;
    const current = () => generation === applyRef.current;
    detailsRef.current = {};
    setMatches([]);
    if (!modelSource || isGGUF) {
      setState(IDLE);
      return;
    }
    setState(LOADING);
    // Typed paths change on every keystroke; identify once typing settles.
    const timer = setTimeout(async () => {
      try {
        const found =
          (
            await identifyRecipes({ ...modelSource, cluster_id: clusterId })
          ).matches?.filter((m) => m.variants.length) || [];
        if (!current()) {
          return;
        }
        setMatches(found);
        const match = found.length === 1 ? found[0] : undefined;
        if (!clusterId) {
          setState({ loading: false, options: [] });
          return;
        }
        const [own, generic] = await Promise.all([
          match
            ? queryRecipe(match.recipe.id, { clusterId }).then((detail) => {
                if (!current()) return;
                detailsRef.current[match.recipe.id] = detail;
                return pickDefault(match.recipe.id, detail, {
                  clusterId,
                  source: modelSource,
                  variants: match.variants,
                  suggestOnly:
                    match.matched_by !== 'repo_id' || !canApplyDefault()
                });
              })
            : undefined,
          loadGenericOptions(clusterId, modelSource)
        ]);
        if (!current()) {
          return;
        }
        if (generic.detail) {
          detailsRef.current[GENERIC_RECIPE_ID] = generic.detail;
        }
        const options = [...(own?.options || []), ...generic.options];
        const picked = own?.picked;
        if (!match || !picked || !canApplyDefault()) {
          setState({ loading: false, unfit: own?.unfit, options });
          return;
        }
        const didApply = await applyRendered(picked.rendered, true);
        if (!current()) return;
        if (!didApply) {
          setState({ loading: false, options });
          return;
        }
        applied.current = true;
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
        if (current()) {
          setState({ loading: false, options: [] });
        }
      }
    }, 500);
    return () => {
      applyRef.current += 1;
      clearTimeout(timer);
    };
  }, [modelSource, clusterId, isGGUF, fromCatalog]);

  const handleSelect = async (item: RecipeOptionItem) => {
    applied.current = true;
    const applyId = ++applyRef.current;
    setState((current) => ({ ...current, loading: true }));
    try {
      const detail =
        detailsRef.current[item.recipeId] ||
        (await queryRecipe(item.recipeId, { clusterId }));
      if (applyId !== applyRef.current) return;
      detailsRef.current[item.recipeId] = detail;
      const picked = await renderOption(item, detail, {
        clusterId,
        source: modelSource || undefined
      });
      if (applyId !== applyRef.current) {
        return;
      }
      if (
        !(await applyRendered(picked.rendered)) ||
        applyId !== applyRef.current
      )
        return;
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
    applied.current = true;
    applyRef.current += 1;
    if (!(await applyRendered(rendered))) return;
    setOpen(false);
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

  // Shown as soon as the source is one a model is identified from, so the
  // form does not shift once a model is chosen; a GGUF model has no recipe.
  if (fromCatalog || !IDENTIFIED_SOURCES.includes(source) || isGGUF) {
    return null;
  }

  const text = intl.formatMessage({
    id: !modelSource
      ? source === modelSourceMap.local_path_value
        ? 'models.recipe.waiting.path'
        : 'models.recipe.waiting.model'
      : state.loading && !state.options.length
        ? 'models.recipe.identifying'
        : state.unfit
          ? 'models.recipe.none.fit'
          : matches.length
            ? 'models.recipe.select.placeholder'
            : 'models.recipe.none'
  });
  return (
    <>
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
        disabled={!modelSource}
        notices={state.notices}
      />
      <RecipePicker
        open={open && !!modelSource}
        matches={matches}
        source={modelSource || undefined}
        clusterId={clusterId}
        current={state.selection}
        onCancel={() => setOpen(false)}
        onApply={handleApply}
      />
    </>
  );
};

export default RecipeEntry;
