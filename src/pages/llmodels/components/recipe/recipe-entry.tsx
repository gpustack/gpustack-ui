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
import { normalizeModelCategories } from '../../config/categories';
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

const RECIPE_MODEL_FIELDS = [
  'backend',
  'backend_version',
  'image_name',
  'run_command',
  'backend_parameters',
  'distributed_inference_across_workers',
  'categories',
  'env',
  'speculative_config'
] as const;

// Fields stashed by DataForm when PD turns on and restored when PD turns off.
const PD_STASHED_FIELDS = [
  'scheduleType',
  'manualGpuMode',
  'gpu_selector',
  'gpu_type_selector',
  'worker_selector',
  'placement_strategy',
  'extended_kv_cache',
  'speculative_config',
  'backend_parameters',
  'lora_list',
  'replicas',
  'env'
] as const;

// Fields already re-seeded by online repository selection (deploy-modal).
const ONLINE_SEEDED_FIELDS = new Set<string>([
  'backend',
  'backend_parameters',
  'env',
  'categories'
]);

type AppliedRecipeSnapshot = {
  written: Record<string, any>;
  previous: Record<string, any>;
  imageMode: boolean;
  pd: boolean;
};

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
  recipePD?: React.MutableRefObject<boolean>;
}> = ({ allowAutoApply, recipePD }) => {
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
  const appliedSnapshot = useRef<AppliedRecipeSnapshot | null>(null);
  const localRecipePD = useRef(false);
  const ownsPD = recipePD ?? localRecipePD;
  const fromCatalog = formKey === DeployFormKeyMap.CATALOG;

  const modelIdBySource: Record<string, string | undefined> = {
    [modelSourceMap.huggingface_value]: huggingfaceRepoId,
    [modelSourceMap.modelscope_value]: modelScopeModelId,
    [modelSourceMap.local_path_value]: localPath?.trim()
  };
  const modelKey = `${source || ''}:${modelIdBySource[source] || ''}`;

  // A default belongs to the selected model, including an exact local
  // path in a custom recipe. Changing only the cluster keeps the guard.
  const applied = useRef(false);
  const prevModelKey = useRef(modelKey);
  const cleanupGen = useRef(0);
  const cleanupPromise = useRef<Promise<void>>(Promise.resolve());

  const clearAppliedRecipe = async (
    nextSource: string | undefined,
    isCurrent: () => boolean
  ) => {
    try {
      const snapshot = appliedSnapshot.current;
      const leavingPD = ownsPD.current && !recipeEdited?.current;
      if (!snapshot && !leavingPD) {
        return;
      }
      appliedSnapshot.current = null;
      appliedFields.current = [];

      const isOnlineNext =
        nextSource === modelSourceMap.huggingface_value ||
        nextSource === modelSourceMap.modelscope_value;

      // On online sources, deploy-modal has already seeded the next
      // repository's fields before this effect runs. Leaving the previous
      // recipe's PD group restores DataForm's pre-PD stash (which holds the
      // previous recipe's model-level fields), so preserve the new repository's
      // seeded values across the PD exit.
      const preserveAcrossPDLeave =
        leavingPD && isOnlineNext
          ? Object.fromEntries(
              PD_STASHED_FIELDS.map((key) => [
                key,
                _.cloneDeep(form.getFieldValue(key))
              ])
            )
          : null;

      if (leavingPD) {
        // Yield out of the useEffect commit before setPDEnabled calls flushSync.
        await Promise.resolve();
        if (!isCurrent()) return;
        const group = {
          getFieldValue: form.getFieldValue,
          setFieldValue: form.setFieldValue,
          setPDEnabled
        };
        try {
          await leaveRecipeGroup(group, isCurrent);
        } catch {
          if (isCurrent()) {
            form.setFieldValue('roles', null);
            form.setFieldValue('disaggregation', null);
          }
        }
        if (!isCurrent()) return;
        ownsPD.current = false;
        if (preserveAcrossPDLeave) {
          for (const [key, value] of Object.entries(preserveAcrossPDLeave)) {
            if (value === undefined) {
              form.resetFields([key]);
            } else {
              form.setFieldValue(key, value);
            }
          }
        }
      }

      if (snapshot) {
        const resetKeys: string[] = [];
        for (const [key, appliedValue] of Object.entries(snapshot.written)) {
          if (isOnlineNext && ONLINE_SEEDED_FIELDS.has(key)) {
            continue;
          }
          const currentValue = form.getFieldValue(key);
          const matchesWritten =
            _.isEqual(currentValue, appliedValue) ||
            (snapshot.pd &&
              key === 'backend_parameters' &&
              Array.isArray(currentValue) &&
              currentValue.length === 0);
          if (!matchesWritten) {
            continue;
          }
          const prevValue = snapshot.previous[key];
          if (prevValue === undefined) {
            resetKeys.push(key);
          } else {
            form.setFieldValue(key, _.cloneDeep(prevValue));
          }
        }
        if (resetKeys.length) {
          form.resetFields(resetKeys);
        }
        if (snapshot.imageMode && !form.getFieldValue('image_name')) {
          setImageModePicked?.(false);
        }
      }

      onValuesChange?.({}, form.getFieldsValue());
    } catch {
      if (isCurrent()) {
        ownsPD.current = false;
      }
    }
  };

  useEffect(() => {
    if (prevModelKey.current === modelKey) {
      return;
    }
    prevModelKey.current = modelKey;
    applied.current = false;
    const gen = ++cleanupGen.current;
    cleanupPromise.current = clearAppliedRecipe(
      source,
      () => gen === cleanupGen.current
    ).catch(() => {
      if (gen === cleanupGen.current) {
        cleanupPromise.current = Promise.resolve();
      }
    });
  }, [modelKey]);

  useEffect(() => {
    return () => {
      cleanupGen.current += 1;
    };
  }, []);

  const canApplyDefault = () =>
    !applied.current && allowAutoApply() && !recipeEdited?.current;

  const applyRendered = async (rendered: RecipeRenderResult, auto = false) => {
    const generation = applyRef.current;
    const current = () =>
      generation === applyRef.current && !(auto && recipeEdited?.current);
    // PD can be enabled while the backend switch is suspended. Stop writers
    // before they restore model-level defaults cleared by the toggle. Recipe
    // PD installation marks ownsPD before flushing so it does not trigger
    // user-PD suppression.
    const canWriteModel = () => current() && (!auto || allowAutoApply());
    const group = {
      getFieldValue: form.getFieldValue,
      setFieldValue: form.setFieldValue,
      setPDEnabled
    };

    // Preserve the pre-recipe baseline across recipe replacements on the same
    // model so a subsequent model switch without a default recipe can roll
    // back cleanly.
    const { image_name, run_command, ...fields } = _.omit(
      rendered.fields || {},
      ['roles', 'disaggregation']
    );
    const existing = appliedSnapshot.current;
    const previous: Record<string, any> = existing
      ? { ...existing.previous }
      : {};
    const recordPrevious = (key: string) => {
      if (!(key in previous)) {
        previous[key] = _.cloneDeep(form.getFieldValue(key));
      }
    };
    for (const key of [...RECIPE_MODEL_FIELDS, ...Object.keys(fields)]) {
      recordPrevious(key);
    }

    await leaveRecipeGroup(group, canWriteModel);
    if (!canWriteModel()) return false;
    ownsPD.current = false;
    const option = flatBackendOptions?.find(
      (item) => item.value === rendered.backend
    );
    if (appliedFields.current.length) form.resetFields(appliedFields.current);
    onRecipeApply?.();
    form.setFieldValue('backend', rendered.backend);
    appliedSnapshot.current = {
      written: { backend: rendered.backend },
      previous,
      imageMode: existing?.imageMode || false,
      pd: false
    };
    // The form's own backend switch first: it resets what belongs to the
    // previous engine, which the recipe's values then replace.
    await onBackendChange?.(rendered.backend, option, canWriteModel);
    if (!canWriteModel()) return false;
    // The roles are the group's, set up apart from the model-level fields.
    // Only reset fields supplied by this configuration when it is replaced.
    appliedFields.current = Object.keys(fields);
    for (const [key, value] of Object.entries(fields))
      form.setFieldValue(key, value);
    const backendVersion = image_name ? null : rendered.backend_version || null;
    const nextImageName = image_name || null;
    const nextRunCommand = run_command || null;
    const nextBackendParameters = mergeBackendParameters(
      option?.default_backend_param,
      rendered.backend_parameters
    );
    const nextDistributed =
      rendered.distributed_inference_across_workers ?? true;
    const nextSpeculative = fields.speculative_config || { enabled: false };
    form.setFieldsValue({
      backend_version: backendVersion,
      image_name: nextImageName,
      run_command: nextRunCommand,
      backend_parameters: nextBackendParameters,
      distributed_inference_across_workers: nextDistributed,
      ...(rendered.categories?.length
        ? { categories: normalizeModelCategories(rendered.categories) }
        : {})
    });
    // Replaced, not merged: setFieldsValue deep-merges maps.
    form.setFieldValue('env', rendered.env);
    // A configuration without speculative decoding turns off the previous
    // one's rather than keeping it.
    form.setFieldValue('speculative_config', nextSpeculative);
    setImageModePicked?.(!!image_name);
    const written: Record<string, any> = {
      ..._.cloneDeep(fields),
      backend: rendered.backend,
      backend_version: backendVersion,
      image_name: nextImageName,
      run_command: nextRunCommand,
      backend_parameters: _.cloneDeep(nextBackendParameters),
      distributed_inference_across_workers: nextDistributed,
      env: _.cloneDeep(rendered.env),
      speculative_config: _.cloneDeep(nextSpeculative)
    };
    if (rendered.categories?.length) {
      written.categories = normalizeModelCategories(rendered.categories);
    }
    appliedSnapshot.current = {
      written,
      previous,
      imageMode: !!image_name,
      pd: !!rendered.fields?.roles?.length
    };
    await enterRecipeGroup(group, rendered.fields || {}, canWriteModel, () => {
      ownsPD.current = true;
    });
    if (!canWriteModel()) return false;
    onValuesChange?.({}, form.getFieldsValue());
    return canWriteModel();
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
        await cleanupPromise.current;
        if (!current()) {
          return;
        }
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
      await cleanupPromise.current;
      if (applyId !== applyRef.current) return;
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
    const applyId = ++applyRef.current;
    try {
      await cleanupPromise.current;
      if (applyId !== applyRef.current) return;
      if (!(await applyRendered(rendered))) return;
    } catch {
      return;
    }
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
