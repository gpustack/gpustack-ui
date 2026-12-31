import {
  DownOutlined,
  ExportOutlined,
  InfoCircleOutlined,
  RightOutlined,
  WarningOutlined
} from '@ant-design/icons';
import { ModalFooter, ScrollerModal } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import {
  Alert,
  Checkbox,
  Empty,
  Flex,
  type ModalProps,
  Select,
  Spin,
  Tag,
  Tooltip,
  Typography,
  message
} from 'antd';
import { createStyles } from 'antd-style';
import _ from 'lodash';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  evaluateRecipe,
  queryRecipe,
  queryRecipeList,
  renderRecipe
} from '../../apis/recipes';
import { RoleLabelMap, RoleOrder } from '../../config';
import {
  GENERIC_RECIPE_ID,
  ROUTER_ROLE,
  RecipeAdvancedOptions,
  RecipeDetail,
  RecipeDimension,
  RecipeFeature,
  RecipeFeatureChoice,
  RecipeFit,
  RecipeMatch,
  RecipeModeLabels,
  RecipeModelSource,
  RecipeOption,
  RecipeRenderResult,
  RecipeSelection,
  RecipeSelectionKeys,
  RecipeVariant,
  RecipeVariantFit,
  RecipeVendorLabels,
  applyAdvanced,
  defaultFeatureChoices,
  filterLabel,
  fitNotices,
  previewVariant,
  recipeRows,
  renderNotices,
  resolveSelection,
  rolePreviews,
  strategyOptions,
  variantFacts,
  variantKeys,
  variantTitle,
  variantVendor,
  withAdvanced
} from '../../config/recipes';
import { RecipeFitBadge, RecipeVerificationTag } from './fit-badge';
import RecipeSource from './recipe-source';

const useStyles = createStyles(({ css, token }) => ({
  content: css`
    display: flex;
    flex-direction: column;
    min-height: min(680px, calc(100vh - 200px));
  `,
  spinBody: css`
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
  `,
  header: css`
    margin-bottom: 12px;
  `,
  panel: css`
    border: 1px solid ${token.colorBorderSecondary};
    border-radius: ${token.borderRadiusLG}px;
  `,
  row: css`
    display: flex;
    gap: 16px;
    padding: 12px 16px;
    &:not(:last-child) {
      border-bottom: 1px solid ${token.colorBorderSecondary};
    }
  `,
  rowLabel: css`
    flex: none;
    width: 72px;
    padding-top: 4px;
    color: ${token.colorTextTertiary};
    font-size: ${token.fontSizeSM}px;
    font-weight: 600;
  `,
  rowBody: css`
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  `,
  group: css`
    display: flex;
    gap: 8px;
    align-items: flex-start;
  `,
  groupLabel: css`
    flex: none;
    width: 96px;
    padding-top: 4px;
    color: ${token.colorTextQuaternary};
    font-size: ${token.fontSizeSM}px;
  `,
  pills: css`
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  `,
  pill: css`
    font-family: inherit;
    color: inherit;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 2px 10px;
    border: 1px solid ${token.colorBorder};
    border-radius: ${token.borderRadius}px;
    cursor: pointer;
    font-size: ${token.fontSize}px;
    line-height: 22px;
    background: ${token.colorBgContainer};
    &:hover {
      border-color: ${token.colorPrimaryHover};
    }
  `,
  pillActive: css`
    border-color: ${token.colorPrimary};
    background: ${token.colorPrimaryBg};
  `,
  extra: css`
    color: ${token.colorTextTertiary};
    font-size: ${token.fontSizeSM}px;
  `,
  muted: css`
    color: ${token.colorTextTertiary};
    font-size: ${token.fontSizeSM}px;
  `,
  // A note on a selection that deploys.
  notice: css`
    margin-top: 6px;
    color: ${token.colorTextTertiary};
    font-size: ${token.fontSizeSM}px;
  `,
  // Why the selection cannot deploy, as the deployment form warns of it.
  blocked: css`
    margin-top: 6px;
    color: ${token.colorWarningText};
    font-size: ${token.fontSizeSM}px;
  `,
  summary: css`
    margin-top: 12px;
    padding: 12px 16px;
    border-radius: ${token.borderRadiusLG}px;
    background: ${token.colorFillAlter};
  `,
  summaryTitle: css`
    display: block;
    margin-bottom: 8px;
  `,
  // Tall enough for nine configurations in ten to show whole.
  preview: css`
    margin: 8px 0 0;
    max-height: 280px;
    overflow: auto;
    font-family: ${token.fontFamilyCode};
    font-size: ${token.fontSizeSM}px;
    white-space: pre-wrap;
    word-break: break-all;
  `,
  advanced: css`
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  `,
  toggle: css`
    align-self: flex-start;
    font-family: inherit;
    line-height: inherit;
    background: transparent;
    padding: ${token.paddingXXS}px 0;
    border: 0;
    cursor: pointer;
    user-select: none;
  `
}));

export interface RecipeApplied {
  recipeId: string;
  rendered: RecipeRenderResult;
  source?: RecipeModelSource;
  clusterId?: number;
  fit?: RecipeFit;
  selection: RecipeSelection;
  variant: RecipeVariant;
  // Its features or tuning were changed from how it is written.
  adjusted: boolean;
}

type RecipePickerProps = {
  open: boolean;
  onCancel: () => void;
  clusterId?: number;
  /** From a deployment form: the model is the form's. */
  matches?: RecipeMatch[];
  source?: RecipeModelSource;
  /**
   * From the catalog: the recipe is the card's, and each configuration
   * deploys its own checkpoint.
   */
  recipeId?: string;
  /**
   * The model the deployment names now, from the catalog: what a
   * configuration for any model deploys there.
   */
  modelSource?: RecipeModelSource;
  current?: RecipeSelection;
} & (
  | { browse?: never; onApply: (applied: RecipeApplied) => Promise<void> }
  | {
      recipeId: string;
      browse: {
        variant: string;
        onDeploy: (selection: RecipeSelection) => Promise<void>;
      };
      onApply?: never;
    }
);

// Hardware groups, in display order; '' holds what names no single vendor.
const VENDOR_ORDER = [...Object.keys(RecipeVendorLabels), ''];

// A checkpoint by the name upstream gives it (e.g. "FP8 Dynamic (RedHat)"),
// else by its precision; a label that is only the upstream key is no name.
const checkpointName = (variant: RecipeVariant) =>
  (variant.hardware &&
  variant.label &&
  variant.label !== (variant.origin.variant || 'default')
    ? variant.label
    : variant.quantization?.toUpperCase()) ||
  variant.repo_id.split('/').pop() ||
  variant.repo_id;

// A local copy has no page to link to, nor a configuration for any model,
// which names no checkpoint.
const repoUrl = (variant: RecipeVariant) =>
  variant.source === 'local_path' || !variant.repo_id
    ? undefined
    : variant.source === 'model_scope'
      ? `https://modelscope.cn/models/${variant.repo_id}`
      : `https://huggingface.co/${variant.repo_id}`;

type Scope = {
  recipeId?: string;
  detail?: RecipeDetail;
};

type Evaluation = {
  backends: { backend: string; fit?: RecipeFit }[];
  backend?: string;
  fits: RecipeVariantFit[];
};

const EMPTY_EVALUATION: Evaluation = { backends: [], fits: [] };

const previewFooter =
  (tip: string): ModalProps['footer'] =>
  (_, { CancelBtn, OkBtn }) => (
    <Flex justify="end" gap="small">
      <CancelBtn />
      <Tooltip title={tip}>
        <span>
          <OkBtn />
        </span>
      </Tooltip>
    </Flex>
  );

const RecipePicker: React.FC<RecipePickerProps> = (props) => {
  const { open, onCancel, browse, clusterId, matches = [] } = props;
  const fromCatalog = !!props.recipeId;
  const intl = useIntl();
  const { styles, cx } = useStyles();

  const [scope, setScope] = useState<Scope>({});
  const [evaluation, setEvaluation] = useState<Evaluation>(EMPTY_EVALUATION);
  const [keys, setKeys] = useState<RecipeSelectionKeys>({});
  const [choices, setChoices] = useState<Record<string, RecipeFeatureChoice>>(
    {}
  );
  const [advanced, setAdvanced] = useState<string[]>([]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [status, setStatus] = useState({
    loading: false,
    evaluating: false,
    applying: false
  });
  // The model's recipe, which the catalog's card names; the list offers it
  // beside the configurations for any model.
  const modelRecipeRef = useRef<string>();
  // The model's name, which the catalog titles the picker with.
  const [modelTitle, setModelTitle] = useState<string>();
  const [searchOptions, setSearchOptions] = useState<
    { label: string; value: string }[]
  >([]);
  // Only the newest evaluation may land: a slower, older one would show the
  // variants of a backend or recipe the user has already left.
  const requestRef = useRef(0);
  const detailRequest = useRef(0);
  const applyRequest = useRef(0);
  const searchRequest = useRef(0);
  const search = useMemo(
    () =>
      _.debounce(async (text: string, ticket: number) => {
        try {
          const result = await queryRecipeList({
            search: text,
            cluster_id: clusterId
          });
          if (ticket !== searchRequest.current) return;
          setSearchOptions(
            (result.items || []).map((item) => ({
              label: item.title,
              value: item.id
            }))
          );
        } catch {
          if (ticket === searchRequest.current) setSearchOptions([]);
        }
      }, 300),
    [clusterId]
  );
  useEffect(
    () => () => {
      search.cancel();
      searchRequest.current++;
      detailRequest.current++;
      requestRef.current++;
    },
    [open, search]
  );

  useEffect(() => {
    setStatus((state) =>
      state.applying ? { ...state, applying: false } : state
    );
    return () => {
      applyRequest.current += 1;
    };
  }, [open, clusterId, props.source, props.modelSource]);

  const { recipeId, detail } = scope;
  const { backends, backend, fits } = evaluation;
  const { loading, evaluating, applying } = status;

  // Whether a recipe is the configurations for any model; read off the one
  // opened, as one being opened is not yet the one shown.
  const isGeneric = (id?: string) => id === GENERIC_RECIPE_ID;
  const generic = isGeneric(recipeId);
  const previewOnly = browse && isGeneric(props.recipeId);
  // The catalog deploys each variant's own checkpoint, so no model is sent;
  // a configuration for any model deploys the deployment's, wherever it is.
  const sourceOf = (id?: string) =>
    isGeneric(id)
      ? props.source || props.modelSource
      : fromCatalog
        ? undefined
        : props.source;
  const source = sourceOf(recipeId);
  // A matched recipe offers the variants written for the form's model; the
  // catalog, a recipe searched by hand and those for any model, all.
  const variantNamesOf = (next: Scope) =>
    fromCatalog || isGeneric(next.recipeId)
      ? undefined
      : matches.find((m) => m.recipe.id === next.recipeId)?.variants;

  /** The backend's variants in evaluation order: best fit first. */
  const orderedVariants = (
    next: Scope,
    name: string | undefined,
    nextFits: RecipeVariantFit[]
  ) => {
    const allowed = variantNamesOf(next);
    const order = new Map(nextFits.map((f, i) => [f.name, i]));
    const of = (v: RecipeVariant) => order.get(v.name) ?? nextFits.length;
    return (next.detail?.variants || [])
      .filter(
        (v) => v.backend === name && (!allowed || allowed.includes(v.name))
      )
      .map((v, i) => ({ v, i }))
      .sort((a, b) => of(a.v) - of(b.v) || a.i - b.i)
      .map(({ v }) => v);
  };

  const variants = orderedVariants(scope, backend, fits);
  const fitByName: Record<string, RecipeFit> = Object.fromEntries(
    fits.map((f) => [f.name, f.fit])
  );
  const rows = recipeRows(variants, fitByName, keys);
  const { variant: selected, candidates } = resolveSelection(variants, keys);
  const selectedFit = fits.find((f) => f.name === selected?.name);
  const features = (detail?.features || []).filter(
    (f) =>
      selected &&
      f.backend === selected.backend &&
      selected.features.includes(f.name)
  );
  const notes = (detail?.notes || []).filter(
    (note) =>
      selected &&
      (!note.backend || note.backend === selected.backend) &&
      (!note.hardware.length ||
        (!!selected.hardware && note.hardware.includes(selected.hardware.id)))
  );
  const advancedOptions = RecipeAdvancedOptions[backend || ''] || [];
  const preview = selected
    ? previewVariant(selected, features, choices)
    : undefined;

  /** Pick a variant's options in every row, and its feature defaults. */
  const selectVariant = (
    variant: RecipeVariant | undefined,
    nextDetail: RecipeDetail,
    kept?: Record<string, RecipeFeatureChoice>
  ) => {
    setKeys(variant ? variantKeys(variant) : {});
    const defaults = defaultFeatureChoices(variant, nextDetail.features);
    // A switch the user set stays as set on the next variant that has it.
    setChoices(
      kept ? { ...defaults, ..._.pick(kept, Object.keys(defaults)) } : defaults
    );
  };

  /**
   * Rank the backends (unless one is chosen), then evaluate the chosen
   * backend's variants and select the first that deploys, or the
   * configuration the deployment already has.
   */
  const evaluate = async (
    next: Scope,
    chosen?: Pick<Evaluation, 'backend' | 'backends'>,
    current?: RecipeSelection
  ) => {
    // Browsing has no target cluster or deployment model. Resolve the exact
    // list entry locally, including configurations for any model.
    if (browse && next.detail) {
      const { variants } = next.detail;
      const variant = chosen
        ? variants.find((v) => v.backend === chosen.backend)
        : variants.find((v) => v.name === browse.variant);
      if (!variant) {
        message.warning(
          intl.formatMessage({ id: 'models.recipe.manage.changed' })
        );
        onCancel();
        return;
      }
      setEvaluation({
        backend: variant.backend,
        backends: Array.from(
          new Set(variants.map((v) => v.backend)),
          (backend) => ({ backend })
        ),
        fits: []
      });
      selectVariant(variant, next.detail);
      return;
    }
    const nextSource = sourceOf(next.recipeId);
    if (
      !next.recipeId ||
      !next.detail ||
      ((!fromCatalog || isGeneric(next.recipeId)) && !nextSource)
    ) {
      setEvaluation(EMPTY_EVALUATION);
      return;
    }
    const requestId = ++requestRef.current;
    setStatus((state) => ({ ...state, evaluating: true }));
    const body = {
      ...nextSource,
      cluster_id: clusterId,
      variants: variantNamesOf(next)
    };
    try {
      let ranked = chosen?.backends || [];
      let name = chosen?.backend;
      if (!name) {
        ranked = (await evaluateRecipe(next.recipeId, body)).backends;
        if (requestId !== requestRef.current) return;
        name =
          ranked.find((b) => b.backend === current?.backend)?.backend ||
          ranked[0]?.backend;
      }
      // Choosing takes hardware, version and size alone; the deployment
      // form schedules the configuration applied.
      const result = name
        ? await evaluateRecipe(next.recipeId, {
            ...body,
            backend: name,
            quick: true
          })
        : { variants: [] as RecipeVariantFit[] };
      if (requestId !== requestRef.current) {
        return;
      }
      setEvaluation({ backends: ranked, backend: name, fits: result.variants });
      const ordered = orderedVariants(next, name, result.variants);
      const kept = ordered.find((v) => v.name === current?.variant);
      const first =
        kept ||
        ordered.find((v) =>
          result.variants.some(
            (f) => f.name === v.name && f.fit !== 'incompatible'
          )
        ) ||
        ordered[0];
      selectVariant(first, next.detail, kept ? current?.choices : undefined);
    } catch {
      if (requestId === requestRef.current) setEvaluation(EMPTY_EVALUATION);
    } finally {
      if (requestId === requestRef.current) {
        setStatus((state) => ({ ...state, evaluating: false }));
      }
    }
  };

  const openRecipe = async (id: string, current?: RecipeSelection) => {
    const ticket = ++detailRequest.current;
    requestRef.current += 1;
    if (!current) {
      setAdvanced([]);
      setShowAdvanced(false);
    }
    setScope({ recipeId: id });
    setEvaluation(EMPTY_EVALUATION);
    setKeys({});
    setStatus((state) => ({ ...state, loading: true, evaluating: false }));
    try {
      const next: Scope = {
        recipeId: id,
        detail: await queryRecipe(id, {
          clusterId,
          skipErrorHandler: !browse && isGeneric(id)
        })
      };
      if (ticket !== detailRequest.current) return;
      setScope(next);
      if (id !== GENERIC_RECIPE_ID) {
        setModelTitle(next.detail?.title);
      }
      await evaluate(next, undefined, current);
    } catch (error) {
      // A generic recipe is absent until someone creates one.
      if (ticket !== detailRequest.current) return;
      const status = _.get(error, 'response.status');
      if (!status || (!browse && isGeneric(id) && status !== 404)) {
        message.error(
          intl.formatMessage({ id: 'models.recipe.manage.loadFailed' })
        );
      }
      if (browse) {
        onCancel();
        return;
      }
      setScope({ recipeId: id });
    } finally {
      if (ticket === detailRequest.current)
        setStatus((state) => ({ ...state, loading: false }));
    }
  };

  useEffect(() => {
    setStatus({ loading: false, evaluating: false, applying: false });
    setModelTitle(undefined);
    if (!open) return;
    setAdvanced(props.current?.advanced || []);
    setShowAdvanced(!!props.current?.advanced?.length);
    const initial =
      props.current?.recipeId ||
      (matches.length === 1 ? matches[0].recipe.id : undefined);
    modelRecipeRef.current = props.recipeId || initial;
    // Listed beside any model's, whichever is open.
    setSearchOptions(
      matches.map((m) => ({ label: m.recipe.title, value: m.recipe.id }))
    );
    if (props.current?.generic) {
      openRecipe(GENERIC_RECIPE_ID, props.current);
      if (props.recipeId) {
        // The card's model, named in the list without being opened.
        const ticket = detailRequest.current;
        queryRecipe(props.recipeId, { clusterId })
          .then((recipe) => {
            if (ticket === detailRequest.current) setModelTitle(recipe.title);
          })
          .catch(() => {});
      }
      return;
    }
    if (props.recipeId) {
      openRecipe(props.recipeId, props.current);
      return;
    }
    if (initial) {
      openRecipe(initial, props.current);
    } else {
      setScope({});
      setEvaluation(EMPTY_EVALUATION);
    }
  }, [open, clusterId]);

  const handleRecipeChange = (id: string) => {
    if (!isGeneric(id)) {
      modelRecipeRef.current = id;
    }
    openRecipe(id);
  };

  const handleBackendChange = (value: string) => {
    if (value === backend) return;
    setAdvanced([]);
    setShowAdvanced(false);
    setEvaluation({ ...EMPTY_EVALUATION, backends, backend: value });
    setKeys({});
    evaluate(scope, { backend: value, backends });
  };

  const handleOptionSelect = (dimension: RecipeDimension, key: string) => {
    if (!detail) {
      return;
    }
    const resolved = resolveSelection(variants, { ...keys, [dimension]: key });
    if (resolved.variant?.name === selected?.name) {
      setKeys(resolved.keys);
      return;
    }
    selectVariant(resolved.variant, detail, choices);
  };

  const updateChoice = (name: string, patch: Partial<RecipeFeatureChoice>) => {
    setChoices((current) => ({
      ...current,
      [name]: {
        ...(current[name] ?? { enabled: false, mode: null }),
        ...patch
      }
    }));
  };

  const toggleAdvanced = (flag: string, checked: boolean) => {
    setAdvanced((current) =>
      checked ? _.uniq([...current, flag]) : current.filter((f) => f !== flag)
    );
  };

  // The model's recipes, the card's alone from the catalog, then the
  // configurations for any model, last whatever is searched for.
  const anyModel = {
    label: intl.formatMessage({ id: 'models.recipe.manage.anyModel' }),
    value: GENERIC_RECIPE_ID
  };
  const recipeOptions = [
    ...(fromCatalog
      ? [
          {
            label: modelTitle || modelRecipeRef.current || '',
            value: modelRecipeRef.current || ''
          }
        ].filter((option) => option.value)
      : searchOptions.filter((option) => !isGeneric(option.value))),
    anyModel
  ];

  const handleApply = async () => {
    if (
      previewOnly ||
      !recipeId ||
      !selected ||
      ((!fromCatalog || generic) && !source)
    ) {
      return;
    }
    const selection: RecipeSelection = {
      recipeId,
      backend: selected.backend,
      variant: selected.name,
      choices,
      advanced,
      generic
    };
    const ticket = ++applyRequest.current;
    setStatus((state) => ({ ...state, applying: true }));
    try {
      if (props.browse) {
        await props.browse.onDeploy(selection);
        return;
      }
      const rendered = await renderRecipe(recipeId, {
        ...source,
        cluster_id: clusterId,
        variant: selected.name,
        revision: detail?.revision,
        features: choices
      });
      if (ticket !== applyRequest.current) return;
      await props.onApply({
        recipeId,
        rendered: applyAdvanced(rendered, advanced),
        source,
        clusterId,
        fit: selectedFit?.fit,
        selection,
        variant: selected,
        adjusted:
          advanced.length > 0 ||
          !_.isEqual(
            choices,
            defaultFeatureChoices(selected, detail?.features || [])
          )
      });
    } catch {
      // Request errors are displayed by the API client. Keep the selection for retry.
    } finally {
      if (ticket === applyRequest.current)
        setStatus((state) => ({ ...state, applying: false }));
    }
  };

  const renderPill = (
    dimension: RecipeDimension,
    option: RecipeOption,
    label: React.ReactNode,
    extra?: React.ReactNode
  ) => (
    <button
      type="button"
      aria-pressed={keys[dimension] === option.key}
      key={option.key}
      className={cx(
        styles.pill,
        keys[dimension] === option.key && styles.pillActive
      )}
      onClick={() => handleOptionSelect(dimension, option.key)}
    >
      <RecipeFitBadge fit={option.fit} showText={false} />
      {label}
      {extra && <span className={styles.extra}>{extra}</span>}
    </button>
  );

  const renderRow = (title: string, body: React.ReactNode) => (
    <div className={styles.row}>
      <div className={styles.rowLabel}>{title}</div>
      <div className={styles.rowBody}>{body}</div>
    </div>
  );

  // A catalog spec sits in its vendor's group, named by what its filters ask
  // for beyond the vendor; one without filters takes any hardware.
  const hardwareLabel = (variant: RecipeVariant) => {
    if (variant.hardware) {
      return variant.hardware.label;
    }
    return (
      filterLabel(variant) ||
      intl.formatMessage({
        id: variantVendor(variant)
          ? 'models.recipe.anyCard'
          : 'models.recipe.anyHardware'
      })
    );
  };

  const renderHardware = () => {
    const groups: Record<string, RecipeOption[]> = {};
    rows.hardware.forEach((o) => {
      const vendor = variantVendor(o.variant);
      (groups[vendor] = groups[vendor] || []).push(o);
    });
    const rank = (vendor: string) => {
      const index = VENDOR_ORDER.indexOf(vendor);
      return index < 0 ? VENDOR_ORDER.length - 1 : index;
    };
    const vendors = Object.keys(groups).sort((a, b) => rank(a) - rank(b));
    return vendors.map((vendor) => (
      <div key={vendor} className={styles.group}>
        {/* What names no vendor needs no group name: its option says so.
            The column stays only to align it with vendor groups. */}
        {vendors.some(Boolean) && (
          <span className={styles.groupLabel}>
            {RecipeVendorLabels[vendor] || vendor}
          </span>
        )}
        <div className={styles.pills}>
          {groups[vendor].map((o) =>
            renderPill(
              'hardware',
              o,
              hardwareLabel(o.variant),
              o.variant.hardware?.memory_gb
                ? `${o.variant.hardware.memory_gb}G/GPU`
                : undefined
            )
          )}
        </div>
      </div>
    ));
  };

  const renderCheckpoints = () => {
    const names = rows.checkpoint.map((o) => checkpointName(o.variant));
    // Two checkpoints of one precision are told apart by their publisher.
    const label = (o: RecipeOption, i: number) =>
      names.filter((n) => n === names[i]).length > 1
        ? `${names[i]} (${o.variant.source === 'local_path' ? o.variant.repo_id : o.variant.repo_id.split('/')[0]})`
        : names[i];
    return (
      <>
        <div className={styles.pills}>
          {rows.checkpoint.map((o, i) =>
            renderPill(
              'checkpoint',
              o,
              label(o, i),
              o.variant.vram_gb ? `${o.variant.vram_gb} GiB` : undefined
            )
          )}
        </div>
        {selected && (
          <span className={styles.muted}>
            {selected.description && `${selected.description} · `}
            {repoUrl(selected) ? (
              <a href={repoUrl(selected)} target="_blank" rel="noreferrer">
                {selected.repo_id} <ExportOutlined />
              </a>
            ) : (
              selected.repo_id
            )}
          </span>
        )}
      </>
    );
  };

  const strategies = strategyOptions(rows.strategy, intl.formatMessage);

  const renderStrategies = () => {
    const orientation = selected?.hardware ? selected.mode : undefined;
    const description =
      selected?.hardware && selected.strategy
        ? detail?.strategies?.[selected.strategy]
        : undefined;
    return (
      <>
        <div className={styles.pills}>
          {strategies.map((o) => renderPill('strategy', o, o.label))}
        </div>
        {(description || orientation) && (
          <span className={styles.muted}>
            {orientation && (
              <Tag color="green" style={{ marginInlineEnd: 6 }}>
                {intl.formatMessage({
                  id: RecipeModeLabels[orientation] || orientation,
                  defaultMessage: orientation
                })}
              </Tag>
            )}
            {description}
          </span>
        )}
      </>
    );
  };

  const renderFeature = (feature: RecipeFeature) => {
    const choice = choices[feature.name] || { enabled: false };
    return (
      <Flex key={feature.name} align="center" gap={4}>
        <Tooltip title={feature.description}>
          <button
            type="button"
            aria-pressed={choice.enabled}
            className={cx(styles.pill, choice.enabled && styles.pillActive)}
            onClick={() =>
              updateChoice(feature.name, { enabled: !choice.enabled })
            }
          >
            {_.startCase(feature.name)}
          </button>
        </Tooltip>
        {choice.enabled && feature.modes.length > 0 && (
          <Select
            size="small"
            style={{ width: 110 }}
            value={choice.mode || feature.default_mode}
            options={feature.modes.map((m) => ({
              label: m.label || m.name,
              value: m.name
            }))}
            onChange={(mode) => updateChoice(feature.name, { mode })}
          />
        )}
      </Flex>
    );
  };

  const renderAdvanced = () => (
    <>
      <button
        type="button"
        aria-expanded={showAdvanced}
        className={cx(styles.muted, styles.toggle)}
        onClick={() => setShowAdvanced((value) => !value)}
      >
        {showAdvanced ? <DownOutlined /> : <RightOutlined />}{' '}
        {intl.formatMessage({ id: 'models.recipe.advanced.tips' })}
      </button>
      {showAdvanced && (
        <div className={styles.advanced}>
          {advancedOptions.map((option) => (
            <Checkbox
              key={option.flag}
              checked={advanced.includes(option.flag)}
              onChange={(e) => toggleAdvanced(option.flag, e.target.checked)}
            >
              <code>{`${option.flag.replace(/^--/, '')}=${option.value}`}</code>
              <div className={styles.muted}>
                {intl.formatMessage({ id: option.tips })}
              </div>
            </Checkbox>
          ))}
        </div>
      )}
    </>
  );

  const renderSummary = () => {
    if (!selected) {
      return null;
    }
    const params = withAdvanced(
      preview?.args || [],
      selected.backend,
      advanced
    );
    const env = Object.entries(preview?.env || {}).map(
      ([key, value]) => `${key}=${value}`
    );
    // A disaggregated variant is shown role by role, each written out whole
    // as it is deployed, and the router GPUStack runs for the PD mode, with
    // what the variant adds to it.
    const roles = selected.disaggregation
      ? rolePreviews(
          selected,
          { args: preview?.args || [], env: preview?.env || {} },
          advanced
        )
      : [];
    const roleLines = (role: (typeof roles)[number]) => [
      ...Object.entries(role.env).map(([key, value]) => `${key}=${value}`),
      ...role.args
    ];
    const pd = selected.disaggregation;
    const imageName = selected.deployment?.image_name?.trim();
    const runCommand = selected.deployment?.run_command?.trim();
    const lines = pd
      ? [
          `# ${[
            pd.topology === 'epd' ? 'E/P/D' : 'P/D',
            pd.mode,
            ...(pd.features || []).map((f) =>
              f === 'kv_event_routing'
                ? intl.formatMessage({ id: 'models.form.pd.preview.kvEvents' })
                : f
            )
          ].join(' · ')}`,
          ...RoleOrder.flatMap((name) => {
            const role = roles.find((r) => r.name === name);
            if (!role && name !== ROUTER_ROLE) return [];
            const label = intl.formatMessage({
              id: RoleLabelMap[name] || name
            });
            const backend =
              name === ROUTER_ROLE
                ? pd.roles.find((r) => r.name === name)?.backend ||
                  intl.formatMessage({ id: 'models.recipe.preview.router' })
                : undefined;
            return [
              '',
              backend ? `# ${label}: ${backend}` : `# ${label}`,
              ...(role ? roleLines(role) : [])
            ];
          })
        ]
      : [
          ...(imageName ? [`# ${imageName}`] : []),
          ...(runCommand ? [runCommand] : []),
          ...env,
          ...params
        ];
    const facts = variantFacts(selected);
    const version = imageName
      ? imageName
      : browse
        ? selected.backend_version
        : selectedFit?.backend_version;
    // Why the selection does not fit, in the user's language where known.
    const notices =
      selectedFit?.fit === 'incompatible'
        ? renderNotices(
            {
              backend: selected.backend,
              missing_vendors: selectedFit.missing_vendors,
              missing_version: selectedFit.missing_version,
              required_workers: selectedFit.required_workers,
              available_workers: selectedFit.available_workers,
              gpus_per_worker:
                selectedFit.gpus_per_worker ?? selected.hardware?.gpu_count,
              required_vram_gb: selectedFit.required_vram_gb,
              available_vram_gb: selectedFit.available_vram_gb,
              missing_modelscope: selectedFit.missing_modelscope
            },
            selected.hardware?.worker_count
          )
        : [];
    const reasons =
      selectedFit?.fit !== 'incompatible'
        ? []
        : notices.length
          ? notices.map(({ id, values }) => intl.formatMessage({ id }, values))
          : selectedFit.messages;
    return (
      <div className={styles.summary}>
        <Typography.Text strong className={styles.summaryTitle}>
          {variantTitle(selected, intl.formatMessage)}
        </Typography.Text>
        <Flex justify="space-between" align="center" gap={8} wrap>
          <Flex align="center" gap={12} wrap>
            <RecipeFitBadge fit={selectedFit?.fit} />
            <Typography.Text>
              {version ? `${selected.backend} ${version}` : selected.backend}
            </Typography.Text>
            {facts.hardware && (
              <span className={styles.muted}>
                {intl.formatMessage(
                  {
                    id:
                      facts.hardware.workers > 1
                        ? 'models.recipe.gpusOnWorkers'
                        : 'models.recipe.gpus'
                  },
                  facts.hardware
                )}
              </span>
            )}
            <RecipeVerificationTag variant={selected} />
          </Flex>
          <RecipeSource
            origin={selected.origin}
            linkOnly
            className={styles.muted}
          />
        </Flex>
        {fitNotices(selected, selectedFit?.fit).map(({ id, values }) => (
          <div key={id} className={styles.notice}>
            <InfoCircleOutlined /> {intl.formatMessage({ id }, values)}
          </div>
        ))}
        {reasons.length > 0 && (
          <div className={styles.blocked}>
            <WarningOutlined /> {reasons.join(' ')}
          </div>
        )}
        <pre className={styles.preview}>
          {lines.join('\n') ||
            intl.formatMessage({ id: 'models.recipe.preview.empty' })}
        </pre>
      </div>
    );
  };

  return (
    <ScrollerModal
      open={open}
      centered={true}
      width={960}
      maxContentHeight="calc(100vh - 200px)"
      destroyOnHidden
      title={[
        intl.formatMessage({ id: 'models.recipe.builder' }),
        previewOnly ? anyModel.label : fromCatalog && modelTitle
      ]
        .filter(Boolean)
        .join(' · ')}
      onCancel={onCancel}
      closable={!applying}
      keyboard={!applying}
      mask={{ closable: !applying }}
      cancelButtonProps={{ disabled: applying }}
      onOk={handleApply}
      cancelText={
        browse ? intl.formatMessage({ id: 'common.button.close' }) : undefined
      }
      okText={intl.formatMessage({
        id: browse ? 'common.button.deploy' : 'models.recipe.apply'
      })}
      okButtonProps={{
        disabled: previewOnly || !selected || loading || evaluating,
        loading: applying
      }}
      footer={
        previewOnly ? (
          previewFooter(
            intl.formatMessage({
              id: 'models.recipe.manage.anyModelDeployTips'
            })
          )
        ) : (
          <ModalFooter
            onOk={handleApply}
            onCancel={onCancel}
            loading={applying}
            okText={intl.formatMessage({
              id: browse ? 'common.button.deploy' : 'models.recipe.apply'
            })}
            cancelText={
              browse
                ? intl.formatMessage({ id: 'common.button.close' })
                : undefined
            }
            cancelBtnProps={{ disabled: applying }}
            okBtnProps={{
              disabled: previewOnly || !selected || loading || evaluating
            }}
          />
        )
      }
    >
      <div className={styles.content}>
        {(!browse || generic) && (
          <div className={styles.header}>
            {!browse && (
              <Select
                disabled={applying}
                showSearch={!fromCatalog}
                style={{ width: '100%', marginBottom: 6 }}
                value={recipeId}
                placeholder={intl.formatMessage({ id: 'models.recipe.search' })}
                options={recipeOptions}
                filterOption={false}
                onSearch={
                  fromCatalog
                    ? undefined
                    : (text) => search(text, ++searchRequest.current)
                }
                onChange={handleRecipeChange}
              />
            )}
            {generic ? (
              <div className={styles.muted}>
                {intl.formatMessage({ id: 'models.recipe.generic.tips' })}
              </div>
            ) : (
              detail && <div className={styles.muted}>{detail.description}</div>
            )}
          </div>
        )}
        <Spin
          spinning={loading || evaluating || applying}
          wrapperClassName={styles.spinBody}
        >
          <div className={styles.spinBody}>
            {recipeId && !loading && !evaluating && variants.length === 0 && (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={intl.formatMessage({
                  id: 'models.recipe.noVariants'
                })}
              />
            )}
            {detail && backends.length > 0 && (
              <div className={styles.panel}>
                {renderRow(
                  intl.formatMessage({ id: 'models.recipe.backend' }),
                  <div className={styles.pills}>
                    {backends.map((b) => (
                      <button
                        type="button"
                        aria-pressed={b.backend === backend}
                        key={b.backend}
                        className={cx(
                          styles.pill,
                          b.backend === backend && styles.pillActive
                        )}
                        onClick={() => handleBackendChange(b.backend)}
                      >
                        <RecipeFitBadge fit={b.fit} showText={false} />
                        {b.backend}
                      </button>
                    ))}
                  </div>
                )}
                {variants.length > 0 && (
                  <>
                    {renderRow(
                      intl.formatMessage({ id: 'models.recipe.hardware' }),
                      renderHardware()
                    )}
                    {/* A configuration for any model names no checkpoint: the
                    deployment's model is the one it runs. */}
                    {rows.checkpoint.some((o) => o.variant.repo_id) &&
                      renderRow(
                        intl.formatMessage({ id: 'models.recipe.checkpoint' }),
                        renderCheckpoints()
                      )}
                    {strategies.length > 0 &&
                      renderRow(
                        intl.formatMessage({ id: 'models.recipe.strategy' }),
                        renderStrategies()
                      )}
                    {candidates.length > 1 &&
                      detail &&
                      renderRow(
                        intl.formatMessage({ id: 'models.recipe.title' }),
                        <Select
                          style={{ width: '100%' }}
                          value={selected?.name}
                          options={candidates.map((v) => ({
                            value: v.name,
                            label:
                              v.title || variantTitle(v, intl.formatMessage)
                          }))}
                          onChange={(name) =>
                            selectVariant(
                              candidates.find((v) => v.name === name),
                              detail,
                              choices
                            )
                          }
                        />
                      )}
                    {features.length > 0 &&
                      renderRow(
                        intl.formatMessage({ id: 'models.recipe.features' }),
                        <div className={styles.pills}>
                          {features.map(renderFeature)}
                        </div>
                      )}
                    {advancedOptions.length > 0 &&
                      renderRow(
                        intl.formatMessage({ id: 'models.recipe.advanced' }),
                        renderAdvanced()
                      )}
                  </>
                )}
              </div>
            )}
            {renderSummary()}
            {notes.length > 0 && (
              <Flex vertical gap={8} style={{ marginTop: 12 }}>
                {notes.map((note) => (
                  <Alert
                    key={JSON.stringify([note.title, note.body])}
                    type="info"
                    showIcon
                    message={note.title}
                    description={
                      <Typography.Paragraph
                        ellipsis={{ rows: 3, expandable: true }}
                        style={{ marginBottom: 0, whiteSpace: 'pre-wrap' }}
                      >
                        {note.body}
                      </Typography.Paragraph>
                    }
                  />
                ))}
              </Flex>
            )}
          </div>
        </Spin>
      </div>
    </ScrollerModal>
  );
};

export default RecipePicker;
