import { PageAction } from '@/config';
import { modelCategoriesMap } from '@/pages/llmodels/config';
import ProviderLogo from '@/pages/maas-provider/components/provider-logo';
import { isDecisionServiceType } from '@/pages/maas-provider/config/providers';
import {
  CloseOutlined,
  EditOutlined,
  ExclamationCircleFilled,
  MinusOutlined,
  PlusOutlined,
  QuestionCircleOutlined
} from '@ant-design/icons';
import {
  AutoTooltip,
  InputNumber,
  Cascader as SealCascader,
  useAppUtils
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Flex, Form, Table, Tag, Tooltip } from 'antd';
import { createStyles } from 'antd-style';
import type { ColumnsType } from 'antd/es/table';
import _ from 'lodash';
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState
} from 'react';
import styled from 'styled-components';
import type { TargetsByModelEntry } from '../components/lb-policy/target-groups-section';
import ReselectionBudgetField from '../components/reselection-budget-field';
import TargetGroupMembership from '../components/target-group-membership';
import { LB_DEFAULT_GROUP_NAME, LB_FORM_MODE } from '../config';
import { useFormContext } from '../config/form-context';
import {
  FormData,
  LbGroupFormItem,
  RouteTargetFormItem
} from '../config/types';
import useTargetSourceModels from '../hooks/use-target-source-models';
import { isFallbackTarget } from '../utils/fallback-target';
const OptionWrapper = styled.span`
  display: flex;
  align-items: center;
  gap: 4px;
  .lora-tag {
    font-size: 12px;
    color: var(--ant-color-text-tertiary);
  }
`;

// stands in for a selected target's title on the collapsed card header,
// matching the kv-cache form's L2 storage backend entry title (createStyles,
// per the no-new-styled-components rule; OptionWrapper above is legacy).
const useStyles = createStyles(({ css }) => ({
  // Typography for the section's action row. The row layout itself is an
  // antd Flex at the usage site (no hand-written display:flex per the layout
  // convention).
  sectionTitle: css`
    font-size: 14px;
    font-weight: 500;
  `,
  // A cell's pencil / clear: a quiet tertiary mark that only gains ink when
  // pointed at, so the row reads as data first.
  cellAction: css`
    color: var(--ant-color-text-quaternary);
    font-size: 12px;

    &:hover {
      color: var(--ant-color-primary);
    }
  `,
  // An editing cell: the editor fills it and the clear icon sits inside the
  // editor's right edge, over room made for it in the input itself.
  editorWrap: css`
    position: relative;
    flex: 1;
    min-width: 0;

    > *:first-child {
      width: 100%;
    }
  `,
  // Room for the clear icon, only where there is one.
  hasClear: css`
    .ant-input-number-input,
    .ant-select-selection-search-input {
      padding-right: 22px;
    }
  `,
  // The Fallback cell of a candidate: "Set" appears when the row is
  // pointed at, since a standing link in every row would outweigh the one
  // tag that matters. The row hover is tracked in state (set from the
  // table's onRow) so the link shows wherever the pointer enters the row,
  // not only over the cell; focus within keeps it visible for keyboards.
  fallbackCell: css`
    // A link in full (primary color) whenever shown, disabled or not: the
    // disabled state is carried by the tooltip and the no-click, not by a
    // grey that would read as "hidden" next to the invisible state. Two
    // classes deep, so it outranks the button's own .cellAction grey and
    // antd's link color; no :global here, which antd-style drops from a
    // selector list.
    .set-link {
      opacity: 0;
      transition: opacity 0.15s;
      color: var(--ant-color-primary);
    }

    &:focus-within .set-link {
      opacity: 1;
    }
  `,
  // The section's header row (an antd Flex at the usage site): the title on
  // the left, the add entry on the right, so the list is read first and the
  // way to grow it second.
  header: css`
    margin-bottom: var(--ant-margin-sm);
  `,
  value: css`
    font-family: var(--ant-font-family-code);
  `
}));

// A value cell that is a table cell first and an input on demand: the value
// with a pencil beside it; the pencil swaps in the editor with a clear (x)
// next to it. The cell goes back to showing the value when focus leaves it
// -- the blur check keeps it open while focus moves inside (the cascader's
// popup is mounted in the cell), and the clear button is pressed with
// mouse-down so the click never blurs the cell first.
const EditableCell = ({
  editing,
  editLabel,
  clearLabel,
  onStart,
  onStop,
  display,
  editor,
  onClear
}: {
  editing: boolean;
  editLabel: string;
  clearLabel: string;
  onStart: () => void;
  onStop: () => void;
  display: React.ReactNode;
  editor: React.ReactNode;
  // Omitted for a field that can only be replaced, never emptied (the
  // model picker): no clear icon, and no room kept for one.
  onClear?: () => void;
}) => {
  const { styles } = useStyles();
  return (
    <Flex
      align="center"
      gap={4}
      style={{ minWidth: 0 }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          onStop();
        }
      }}
    >
      {editing ? (
        <div
          className={`${styles.editorWrap} ${onClear ? styles.hasClear : ''}`}
        >
          {editor}
          {/* Inside the input's right edge, where a clear icon is
              expected; mouse-down is suppressed so the click never blurs
              the cell first. */}
          {onClear && (
            <Button
              type="text"
              size="small"
              className={styles.cellAction}
              style={{
                position: 'absolute',
                right: 4,
                top: '50%',
                transform: 'translateY(-50%)'
              }}
              aria-label={clearLabel}
              title={clearLabel}
              icon={<CloseOutlined />}
              onMouseDown={(e) => e.preventDefault()}
              onClick={onClear}
            />
          )}
        </div>
      ) : (
        <>
          <div style={{ flex: 1, minWidth: 0 }}>{display}</div>
          {/* Quiet icons: a 12px tertiary mark, so the values stay what
              the table is about and the affordance gains ink on hover. */}
          <Button
            type="text"
            size="small"
            className={styles.cellAction}
            aria-label={editLabel}
            title={editLabel}
            icon={<EditOutlined />}
            onClick={onStart}
          />
        </>
      )}
    </Flex>
  );
};

// The empty value of a cell: the plain hyphen the routes list table uses.
const Dash = () => (
  <span style={{ color: 'var(--ant-color-text-secondary)' }}>-</span>
);

// Group tags take the list page's rounded tag shape (the "(LLM)" tag of
// the routes table) rather than antd's square default.
const pillTag = { borderRadius: 12, marginInlineEnd: 0 } as const;

// Form.Item clones its child with value/onChange; a plain DOM node would
// surface them as unknown-attribute warnings, so render through this
// pass-through component like MetadataList did before.
const ListContainer = ({ children }: { children?: React.ReactNode }) => (
  <>{children}</>
);

// Registers a field without forwarding value/onChange anywhere: the store
// holds the value, the registration only makes it visible to useWatch.
const FieldRegistrar = () => null;

const TargetsForm = forwardRef((props, ref) => {
  const { onFallbackChange, action } = useFormContext();
  const intl = useIntl();
  const { styles } = useStyles();
  const { getRuleMessage } = useAppUtils();
  const { sourceModels, fetchSourceModels } = useTargetSourceModels();
  const [validTriggered, setValidTriggered] = useState<boolean>(false);
  const form = Form.useFormInstance<FormData>();
  const targets = Form.useWatch('targets', form) || [];
  const lbPolicyMode = Form.useWatch('lb_policy_mode', form);
  // Decision-service providers (TypeSafe / Jev) are legitimate route targets
  // only for routes in the decision category (gpustack/gpustack#6813). The
  // source-models hook is category-agnostic (shared by every route form), so
  // the category scoping happens here, at the form boundary: a decision
  // provider's "models" are decision engines — never inference backends — and
  // an ordinary LLM route must not be saved with one as its target.
  const routeCategories = Form.useWatch('categories', form);
  const isDecisionRoute =
    !!routeCategories?.includes?.(modelCategoriesMap.decision) &&
    !routeCategories?.includes?.(modelCategoriesMap.llm);
  const selectableSourceModels = useMemo(
    () =>
      isDecisionRoute
        ? sourceModels
        : sourceModels.filter(
            (group) => !isDecisionServiceType((group as any).providerType)
          ),
    [sourceModels, isDecisionRoute]
  );
  // `=== policy`, not `!== weighted`: Form.useWatch returns undefined on the
  // first frame (it initializes in an effect), and undefined should fall to
  // weighted — the create-flow default — instead of flashing the weight
  // inputs / Segmented state off and back on each time the drawer opens.
  const isSmartMode = lbPolicyMode === LB_FORM_MODE.policy;
  // Defined group names (plugins.lb.groups) are the only membership options
  // a target can pick, so the form cannot produce a dangling reference. A
  // stored name whose definition is gone stays listed so it can be removed.
  const definedGroups = Form.useWatch(['plugins', 'lb', 'groups'], form) as
    | LbGroupFormItem[]
    | undefined;
  const groupOptions = (target?: RouteTargetFormItem): string[] =>
    _.uniq([
      ...(definedGroups || []).map((group) => group?.name?.trim()),
      ...(target?.groups || [])
    ]).filter(Boolean);
  // The fallback's source as the picker sees it, plus the row's identity:
  // the stored id, or the form-only rowKey of a row added in this form.
  // Several targets may share a model, and the identity is what tells them
  // apart.
  type FallbackPointer = { value: any[]; id?: number; rowKey?: number };
  const fallbackCacheRef = useRef<FallbackPointer>({
    value: []
  });
  const [fallbackValues, setFallbackValues] = useState<FallbackPointer>({
    value: []
  });
  const [dataList, setDataList] = useState<
    {
      weight: number | null;
      value: any[];
    }[]
  >([]);
  // The form-only identity of a row added in this form (RouteTargetFormItem
  // .rowKey); rows loaded from the server carry their id instead.
  const rowKeyRef = useRef(0);

  // The fallback is a role on a target row, not a row of its own: the row
  // stays where it is, and `fallback_target` -- what formatTargets merges
  // the fallback codes into -- points at its source. One pointer, so the
  // role is exclusive by construction: setting it on a row unsets it on
  // any other. The row is found by the pointer's identity (isFallbackTarget:
  // rowKey, else id -- never by source, which two rows may share); a pointer
  // with neither (a stored fallback loaded from a route whose rows carry no
  // id) falls back to the first row with that source.
  const fallbackIndex = (() => {
    if (!fallbackValues.value?.length) {
      return -1;
    }
    if (fallbackValues.rowKey != null || fallbackValues.id != null) {
      // Not found means the row is gone; the pointer keeps the stored row
      // alive through formatTargets instead.
      return targets.findIndex((target) =>
        isFallbackTarget(fallbackValues, target)
      );
    }
    return dataList.findIndex((row) =>
      _.isEqual(row.value, fallbackValues.value)
    );
  })();
  const isFallback = (index?: number) =>
    index != null && index === fallbackIndex;

  const handleLbModeChange = (mode: string) => {
    const shouldValidate =
      validTriggered || form.getFieldError('targets').length > 0;
    const currentTargets: FormData['targets'] =
      form.getFieldValue('targets') || [];
    const nextTargets = currentTargets.map((target, index) => ({
      ...target,
      // The fallback row keeps its weight: it is tried on failure, not
      // split by weight.
      weight:
        !isFallback(index) &&
        mode === LB_FORM_MODE.weighted &&
        (target.weight ?? 0) <= 0
          ? 100
          : target.weight
    }));

    // The form store and the controlled target cards change in the same action.
    form.setFieldsValue({ lb_policy_mode: mode, targets: nextTargets });
    setDataList((prev) =>
      prev.map((item, index) => ({
        ...item,
        weight: nextTargets[index]?.weight ?? null
      }))
    );
    if (shouldValidate) {
      form.validateFields(['targets']).catch(() => {});
    }
  };

  // A target's model name as the LB plugins see it: a LoRA's overridden
  // name, a provider model's name (also stored in overridden_model_name), or
  // the deployment's model name looked up from the cascader source.
  // sourceModels is fetched at mount, so the lookup is available by the time
  // the user reaches the LB section. Empty until a deployment / provider is
  // picked.
  const targetList = (): FormData['targets'] =>
    form.getFieldValue('targets') || [];
  const resolveTargetModel = (target?: RouteTargetFormItem): string => {
    if (target?.overridden_model_name) {
      return target.overridden_model_name;
    }
    if (target?.model_id != null) {
      const deployments = selectableSourceModels.find(
        (group) => group.value === 'deployments'
      );
      const option = deployments?.children?.find(
        (child) => child.value === target.model_id
      );
      return (option?.label as string) || '';
    }
    return '';
  };

  useImperativeHandle(ref, () => ({
    handleLbModeChange,
    initFallbackValues: (values: { value: any[]; id?: number }) => {
      setFallbackValues(values);
      fallbackCacheRef.current = values;
    },
    // Every drawer session starts without a fallback: a session opened for
    // another route while this one is still mounted (the init effect re-runs
    // with a new currentData) must not keep the previous route's pointer,
    // or its row would be treated as the fallback here and the change
    // warning compared against the wrong route. initFallbackValues then
    // sets the route's own, when it has one.
    resetFallbackValues: () => {
      const empty: { value: any[] } = { value: [] };
      setFallbackValues(empty);
      fallbackCacheRef.current = empty;
    },
    initDataList: (
      list: {
        weight: number | null;
        value: any[];
      }[]
    ) => {
      setDataList(list);
      // the caller fills the form before handing over the list, so a target
      // that already carries advanced values opens with them visible —
      // otherwise editing a route would silently hide what it is set to
      //
      // Rows without a server id (registered from the provider page) get
      // the form-only identity here, from the counter new rows use: the
      // fallback pointer names such rows by it.
      const current: FormData['targets'] = form.getFieldValue('targets') || [];
      const next = [...current];
      let assigned = false;
      next.forEach((target, index) => {
        if (target?.id == null && target?.rowKey == null) {
          next[index] = { ...target, rowKey: rowKeyRef.current++ };
          assigned = true;
        }
      });
      if (assigned) {
        form.setFieldValue('targets', next);
      }
    },
    // Model names of the currently selected (non-fallback) targets, for the
    // systemone plugin's criteria skeleton: a LoRA's overridden name, a
    // provider model's name (also stored in overridden_model_name), or the
    // deployment's model name looked up from the cascader source. sourceModels
    // is fetched at mount, so the lookup is available by the time the user
    // reaches the LB section.
    getTargetModelNames: (): string[] =>
      _.uniq(
        targetList()
          .filter((_target, index) => !isFallback(index))
          .map(resolveTargetModel)
          .filter(Boolean)
      ),
    // The same resolution, kept per target: "By model name" groups need to
    // know which targets serve each model. Targets without a resolved model
    // are left out, and so is the fallback row: the gateway keeps the
    // fallback tier out of groups, so joining it would make a group whose
    // only member never routes through it.
    getTargetsByModel: (): TargetsByModelEntry[] => {
      const byModel = new Map<string, number[]>();
      targetList().forEach((target, index) => {
        if (isFallback(index)) {
          return;
        }
        const model = resolveTargetModel(target);
        if (model) {
          byModel.set(model, [...(byModel.get(model) || []), index]);
        }
      });
      return [...byModel].map(([model, indexes]) => ({ model, indexes }));
    }
  }));

  const handleTargetsChange = (value: any[], index: number, options: any[]) => {
    const selectedOption =
      options?.find?.((opt) => opt.value === value[1]) || {};
    // Read the store, not the watched value: the watch lags by a render, and
    // a write built on it would drop what another handler wrote this tick.
    const nextTargets: FormData['targets'] = [
      ...(form.getFieldValue('targets') || [])
    ];
    // Repointing a row replaces its source only: weight, max inflight and
    // group membership are properties of the target, not of the model it
    // serves, and survive the change. Both ids come from the pick (the one
    // it does not carry is undefined), so a deployment pick cannot leave a
    // stale provider id behind.
    const source = selectedOption?.data ?? {};
    nextTargets[index] = {
      ...nextTargets[index],
      ..._.omit(source, ['parentId']),
      model_id: source.model_id,
      provider_id: source.provider_id,
      // Explicit, so a pick that carries no alias clears the stored one (a
      // provider or LoRA row re-pointed at a plain deployment): an omitted
      // key would keep it server-side, and the stale alias is a 422 there.
      overridden_model_name: source.overridden_model_name ?? null
    };
    form.setFieldValue('targets', nextTargets);
    // A row that is (or is about to be) the fallback carries the pointer
    // with it: the fallback codes must land on what the row now points at.
    if (isFallback(index) && value?.length) {
      pointFallbackAt(index, value);
    }

    const newDataList = [...dataList];
    newDataList[index] = {
      weight: newDataList[index]?.weight || null,
      value: value
    };
    form.validateFields(['targets']).catch(() => {});
    setDataList(newDataList);
  };

  const handleOnAdd = () => {
    // A target added while the `default` catch-all exists joins it, or it
    // would never be picked: every request matches `default` once some
    // target lists it, narrowing the pool to its members. Read from the
    // store, not the watched value: on create the seeded first row and the
    // group seeding land in the same tick, and the watch lags by a render.
    const joinsDefault = (
      (form.getFieldValue(['plugins', 'lb', 'groups']) ||
        []) as LbGroupFormItem[]
    ).some((group) => group?.name?.trim() === LB_DEFAULT_GROUP_NAME);
    const newTarget = {
      weight: 100,
      value: [],
      // The form-only identity the fallback pointer names this row by until
      // the server gives it an id.
      rowKey: rowKeyRef.current++,
      ...(joinsDefault && { groups: [LB_DEFAULT_GROUP_NAME] })
    };
    const newDataList = [...dataList, { weight: 100, value: [] }];
    setDataList(newDataList);
    const newTargets: FormData['targets'] = [
      ...(form.getFieldValue('targets') || []),
      newTarget
    ];

    form.setFieldValue('targets', newTargets);
    // the new entry opens for immediate editing; cards already expanded stay
    // expanded (a wholesale new Set would collapse them)
  };

  const handleOnDelete = (index: number, item: any) => {
    const newDataList = dataList.filter((_, i) => i !== index);
    setDataList(newDataList);

    const nextTargets: FormData['targets'] = [
      ...(form.getFieldValue('targets') || [])
    ];
    nextTargets.splice(index, 1);
    form.setFieldValue('targets', nextTargets);
    // keep open/advanced cards attached to the entries they belong to
  };

  // Edit mode: the drawer warns that a fallback change takes a minute to
  // take effect, so every change to the role -- set on a row, repointed,
  // or unset -- is reported against the fallback the route was loaded with.
  const reportFallbackChange = (now: FallbackPointer) => {
    if (action !== PageAction.EDIT) {
      return;
    }
    const loaded = fallbackCacheRef.current;
    const changed =
      !_.isEqual(loaded.value, now.value) ||
      loaded.id !== now.id ||
      loaded.rowKey !== now.rowKey;
    onFallbackChange?.(changed);
  };

  const handleOnWeightChange = (value: any, index: number) => {
    const weight = value || 0;
    const nextTargets: FormData['targets'] = [
      ...(form.getFieldValue('targets') || [])
    ];
    if (nextTargets[index]) {
      nextTargets[index] = {
        ...nextTargets[index],
        weight: weight
      };
      form.setFieldValue('targets', nextTargets);
    }

    const newDataList = [...dataList];
    newDataList[index] = {
      ...newDataList[index],
      weight: weight
    };
    form.validateFields(['targets']).catch(() => {});
    setDataList(newDataList);
  };

  // Point the fallback at a row: the pointer carries the row's source and
  // identity; weight, max inflight and memberships stay on the row (weight
  // and max inflight are read back by formatTargets when it merges the codes
  // in; memberships are submitted as they stand -- the gateway ignores them
  // for the fallback tier -- and hidden in the column only while the role
  // lasts, intact again when it moves on).
  const pointFallbackAt = (index: number, value: any[]) => {
    const target = (form.getFieldValue('targets') || [])[index];
    if (!target) {
      return;
    }
    form.setFieldValue(
      'fallback_target',
      _.omit(target, [
        'weight',
        'max_running_requests',
        'fallback_status_codes',
        'groups'
      ])
    );
    const pointer: FallbackPointer = {
      value,
      id: target.id,
      rowKey: target.rowKey
    };
    setFallbackValues(pointer);
    reportFallbackChange(pointer);
  };

  // Only a row with a source can take the role (the server requires one);
  // the Set link is disabled otherwise.
  const setAsFallback = (index: number) => {
    const value = dataList[index]?.value || [];
    if (!value.length) {
      return;
    }
    pointFallbackAt(index, value);
  };

  // The tag's (x): the row stays a target, only the role goes.
  const unsetFallback = () => {
    form.setFieldValue('fallback_target', null);
    const pointer: FallbackPointer = { value: [] };
    setFallbackValues(pointer);
    reportFallbackChange(pointer);
  };

  const handleAdvancedChange = (
    index: number,
    patch: { max_running_requests?: number | null; groups?: string[] }
  ) => {
    const nextTargets: FormData['targets'] = [
      ...(form.getFieldValue('targets') || [])
    ];
    if (nextTargets[index]) {
      nextTargets[index] = { ...nextTargets[index], ...patch };
      form.setFieldValue('targets', nextTargets);
    }
  };

  const buildKey = (path?: any[]) =>
    Array.isArray(path) ? path.join('/') : '';

  const filterOptions = (currentValue: any[]) => {
    const currKey = buildKey(currentValue);

    const selectedDataList = [...dataList, { value: fallbackValues.value }];

    const selectedKeys = new Set(
      selectedDataList
        .filter((item) => item.value)
        .map((item) => buildKey(item.value))
    );

    return selectableSourceModels
      .map((model) => {
        const children = model.children?.filter((child) => {
          const key = buildKey([child.data?.parentId, child.value]);

          return !selectedKeys.has(key) || key === currKey;
        });

        return {
          ...model,
          children
        };
      })
      .filter((model) => model.children && model.children.length > 0);
  };

  const renderPrefix = (value: any[]) => {
    // Reserve space for the logo in both the selected label and search input.
    const providerType = _.get(
      selectableSourceModels.find((model) => model.value === value?.[0]),
      'providerType'
    );

    return providerType ? <ProviderLogo provider={providerType} /> : undefined;
  };

  const displayRender = (labels: any[]) => {
    return (
      <AutoTooltip
        ghost
        maxWidth={300}
        title={
          <span>
            {labels[0]} / {labels[1]}
          </span>
        }
      >
        <span>
          {labels[0]} / {labels[1]}
        </span>
      </AutoTooltip>
    );
  };

  const optionRender = (option: any) => {
    const { data } = option;

    if (!data.isParent) {
      if (data.isLora) {
        return (
          <OptionWrapper>
            <AutoTooltip ghost>{data.label}</AutoTooltip>
            <span className="lora-tag">[LoRA]</span>
          </OptionWrapper>
        );
      }
      return <AutoTooltip ghost>{data.label}</AutoTooltip>;
    }

    if (data.providerType === 'deployments') {
      return (
        <OptionWrapper>
          <ProviderLogo provider={data.providerType as string} />
          <AutoTooltip ghost maxWidth={105}>
            {intl.formatMessage({ id: 'menu.models.deployment' })}
          </AutoTooltip>
        </OptionWrapper>
      );
    }

    return (
      <OptionWrapper>
        <ProviderLogo provider={data.providerType as string} />
        <AutoTooltip ghost maxWidth={105}>
          <span>{data.label}</span>
        </AutoTooltip>
      </OptionWrapper>
    );
  };

  useEffect(() => {
    fetchSourceModels();
  }, []);

  useEffect(() => {
    if (action === PageAction.CREATE) {
      handleOnAdd();
    }
  }, [action]);

  // Membership is offered once any target can name a group (a definition
  // exists, or a stored membership is still listed so it can be removed);
  // otherwise the column would be a row of empty pickers.
  // ...and the column stays up while any group is defined, even if no row
  // lists one yet (every row's picker offers the defined names).
  const showGroups =
    (definedGroups || []).length > 0 ||
    targets.some((target) => (target?.groups || []).length > 0);
  type TargetRow = (typeof dataList)[number];

  // ---- editable cells -------------------------------------------------------
  // Which cell is in its input state, keyed `<column>-<row>`; every other
  // cell shows its value with a pencil beside it, so the table reads as a
  // table first and a form on demand. A cell leaves the input state on blur
  // (the cascader: once its dropdown closes and focus leaves the cell).
  const [editingCell, setEditingCell] = useState<string | null>(null);
  // The row under the pointer, for the Fallback cell's hover-only "Set".
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const cellKey = (column: string, index: number) => `${column}-${index}`;
  const isEditing = (column: string, index: number) =>
    editingCell === cellKey(column, index);
  const stopEditing = () => setEditingCell(null);

  const editLabel = intl.formatMessage({ id: 'common.button.edit' });
  const clearLabel = intl.formatMessage({ id: 'common.button.clear' });
  const addLabel = intl.formatMessage({ id: 'routes.form.target.add' });
  const dash = <Dash />;

  // The shown form of a picked source: its logo, then "provider / model",
  // resolved from the cascader options (the same labels the dropdown shows).
  const modelDisplay = (value: any[]) => {
    if (!value || value.length === 0) {
      // The cell keeps its empty look; the requirement is a flag on it and
      // the one message under the table, not text that reshapes the cell.
      return validTriggered ? (
        <Flex align="center" gap={4}>
          {dash}
          <Tooltip
            title={getRuleMessage('input', 'providers.form.target.placeholder')}
          >
            <ExclamationCircleFilled
              style={{ color: 'var(--ant-color-error)', fontSize: 14 }}
            />
          </Tooltip>
        </Flex>
      ) : (
        dash
      );
    }
    const parent = selectableSourceModels.find(
      (model) => model.value === value[0]
    );
    const child = parent?.children?.find((option) => option.value === value[1]);
    const providerLabel = (parent as any)?.locale
      ? intl.formatMessage({ id: (parent as any).label as string })
      : parent?.label;
    const modelLabel = child?.data?.label ?? child?.label;
    return (
      <Flex align="center" gap={8} style={{ minWidth: 0 }}>
        {renderPrefix(value)}
        <AutoTooltip
          ghost
          maxWidth={300}
          title={`${providerLabel} / ${modelLabel}`}
        >
          <span>
            {providerLabel} / {modelLabel}
          </span>
        </AutoTooltip>
      </Flex>
    );
  };

  const cascaderProps = (
    value: any[],
    onChange: (value: any[], options: any[]) => void
  ): any => ({
    showSearch: true,
    expandTrigger: 'hover' as const,
    multiple: false,
    alwaysFocus: true,
    classNames: {
      popup: { root: 'cascader-popup-wrapper gpu-selector' }
    },
    styles: {
      popup: {
        listItem: {
          padding: '5px 10px',
          width: '100%',
          maxWidth: 'none',
          boxSizing: 'border-box'
        }
      }
    },
    maxTagCount: 1,
    placeholder: intl.formatMessage({
      id: 'providers.form.target.placeholder'
    }),
    value,
    prefix: renderPrefix(value),
    options: filterOptions(value),
    onChange,
    showCheckedStrategy: 'SHOW_CHILD' as const,
    displayRender,
    optionNode: optionRender,
    getPopupContainer: (triggerNode: HTMLElement) => triggerNode.parentElement!
  });

  const columns: ColumnsType<TargetRow> = [
    {
      title: intl.formatMessage({ id: 'routes.form.target.model' }),
      key: 'model',
      width: '40%',
      render: (_, item, index) => (
        <EditableCell
          editing={isEditing('model', index)}
          editLabel={editLabel}
          clearLabel={clearLabel}
          onStart={() => setEditingCell(cellKey('model', index))}
          onStop={stopEditing}
          display={modelDisplay(item.value)}
          editor={
            <SealCascader
              {...cascaderProps(item.value, (value, options) => {
                handleTargetsChange(value, index, options);
                if (value?.length) {
                  stopEditing();
                }
              })}
            />
          }
        />
      )
    },
    {
      // Wide enough for the tag with its (x), so Set / unset never
      // re-flows the table.
      title: intl.formatMessage({ id: 'routes.form.target.fallback' }),
      key: 'fallback',
      width: 120,
      render: (_, item, index) =>
        isFallback(index) ? (
          <Tag
            color="warning"
            bordered={false}
            closable
            style={pillTag}
            onClose={(e) => {
              e.preventDefault();
              unsetFallback();
            }}
          >
            {intl.formatMessage({ id: 'routes.form.target.fallbackShort' })}
          </Tag>
        ) : (
          <span className={styles.fallbackCell}>
            <Tooltip
              title={intl.formatMessage({
                id: item?.value?.length
                  ? 'routes.form.target.setFallback.tips'
                  : 'routes.form.target.setFallback.pending'
              })}
            >
              <Button
                type="link"
                size="small"
                className={`set-link ${styles.cellAction}`}
                style={{
                  padding: 0,
                  height: 'auto',
                  opacity: hoveredRow === index ? 1 : undefined
                }}
                disabled={!item?.value?.length}
                onClick={() => setAsFallback(index)}
              >
                [{intl.formatMessage({ id: 'routes.form.target.setFallback' })}]
              </Button>
            </Tooltip>
          </span>
        )
    },
    // Weight only exists in weighted mode -- round-robin and policy hand every
    // target to the gateway's picker with weight 0, so the field has nothing to
    // say there. The value survives in the form; switching back keeps positive
    // weights and defaults zero or empty weights to 100.
    ...(isSmartMode
      ? []
      : [
          {
            title: (
              <Tooltip
                title={intl.formatMessage({ id: 'routes.form.weight.tips' })}
              >
                <span>
                  {intl.formatMessage({ id: 'routes.form.target.weight' })}
                </span>
              </Tooltip>
            ),
            key: 'weight',
            width: 130,
            render: (_: unknown, item: TargetRow, index: number) => (
              <EditableCell
                editing={isEditing('weight', index)}
                editLabel={editLabel}
                clearLabel={clearLabel}
                onStart={() => setEditingCell(cellKey('weight', index))}
                onStop={stopEditing}
                display={
                  item.weight != null && item.weight !== 0 ? (
                    <span className={styles.value}>{item.weight}</span>
                  ) : (
                    dash
                  )
                }
                editor={
                  <InputNumber
                    autoFocus
                    min={0}
                    controls={false}
                    status={
                      (item.weight ?? 0) <= 0 && validTriggered
                        ? 'error'
                        : 'success'
                    }
                    style={{ width: '100%' }}
                    value={item.weight}
                    onChange={(value) => handleOnWeightChange(value, index)}
                  />
                }
                onClear={() => handleOnWeightChange(null, index)}
              />
            )
          } as ColumnsType<TargetRow>[number]
        ]),
    {
      // This optional field does not share target selection or weight errors
      // from the enclosing Form.Item.
      title: (
        <Tooltip
          title={intl.formatMessage({
            id: 'routes.form.target.maxRunningRequests.tips'
          })}
        >
          <span>
            {intl.formatMessage({
              id: 'routes.form.target.maxRunningRequests'
            })}
            <QuestionCircleOutlined
              style={{
                marginLeft: 4,
                fontSize: 12,
                color: 'var(--ant-color-text-tertiary)'
              }}
            />
          </span>
        </Tooltip>
      ),
      key: 'maxRunningRequests',
      width: 150,
      render: (_, _item, index) => (
        <EditableCell
          editing={isEditing('maxInflight', index)}
          editLabel={editLabel}
          clearLabel={clearLabel}
          onStart={() => setEditingCell(cellKey('maxInflight', index))}
          onStop={stopEditing}
          display={
            targets[index]?.max_running_requests != null ? (
              <span className={styles.value}>
                {targets[index]?.max_running_requests}
              </span>
            ) : (
              dash
            )
          }
          editor={
            <Form.Item noStyle validateStatus="">
              <InputNumber
                autoFocus
                min={1}
                precision={0}
                controls={false}
                style={{ width: '100%' }}
                value={targets[index]?.max_running_requests ?? null}
                onChange={(value: any) =>
                  handleAdvancedChange(index, {
                    max_running_requests: (value as number) ?? null
                  })
                }
              />
            </Form.Item>
          }
          onClear={() =>
            handleAdvancedChange(index, { max_running_requests: null })
          }
        />
      )
    },
    ...(showGroups
      ? [
          {
            title: intl.formatMessage({ id: 'routes.form.target.inGroups' }),
            key: 'groups',
            width: 260,
            render: (_: unknown, _item: TargetRow, index: number) =>
              // The gateway keeps the fallback tier out of target groups, so
              // the row shows no membership while it holds the role. What it
              // had stays in the store and rides along in the payload -- back
              // in the column, intact, when the role moves on.
              isFallback(index) ? (
                <Tooltip
                  title={intl.formatMessage({
                    id: 'routes.form.target.inGroups.fallback'
                  })}
                >
                  {dash}
                </Tooltip>
              ) : (
                <TargetGroupMembership
                  value={targets[index]?.groups ?? []}
                  options={groupOptions(targets[index])}
                  onChange={(groups: string[]) =>
                    handleAdvancedChange(index, { groups })
                  }
                />
              )
          } as ColumnsType<TargetRow>[number]
        ]
      : []),
    {
      title: '',
      key: 'actions',
      width: 48,
      render: (_, item, index) => (
        <Button
          size="small"
          shape="circle"
          aria-label={intl.formatMessage({ id: 'routes.form.target.remove' })}
          onClick={() => {
            // A cell in its input state is keyed by row index; the rows
            // shift under a removal, so the editor closes first rather than
            // landing on the next row's value.
            stopEditing();
            // Deleting the fallback row takes the role with it.
            if (isFallback(index)) {
              unsetFallback();
            }
            handleOnDelete(index, item);
          }}
        >
          <MinusOutlined />
        </Button>
      )
    }
  ];

  return (
    <>
      <Form.Item
        name="targets"
        data-field="targets"
        trigger=""
        rules={[
          {
            validator(rule, value) {
              if (value && value?.length > 0) {
                if (
                  _.some(
                    dataList,
                    (item: any) => !item.value || item.value.length === 0
                  )
                ) {
                  setValidTriggered(true);
                  return Promise.reject(
                    getRuleMessage('input', 'providers.form.target.placeholder')
                  );
                }
                // Weighted mode: every target must carry weight>0. Mixing
                // weighted and unweighted targets yields lb_mode "invalid"
                // and the gateway refuses to render the route. The fallback
                // row is excluded: it is tried on failure, not split by
                // weight, and may carry 0.
                if (
                  form.getFieldValue('lb_policy_mode') !==
                    LB_FORM_MODE.policy &&
                  _.some(
                    value,
                    (target: any, index: number) =>
                      !isFallback(index) && !(target?.weight > 0)
                  )
                ) {
                  setValidTriggered(true);
                  return Promise.reject(
                    intl.formatMessage({ id: 'routes.lb.weight.mixed' })
                  );
                }
              }
              setValidTriggered(false);
              return Promise.resolve();
            }
          }
        ]}
      >
        <ListContainer>
          <Flex
            align="center"
            justify="space-between"
            className={styles.header}
          >
            <span className={styles.sectionTitle}>
              {intl.formatMessage({ id: 'routes.form.target.title' })}
            </span>
            <Button type="link" onClick={handleOnAdd} data-field="targets_add">
              <PlusOutlined />
              {addLabel}
            </Button>
          </Flex>
          {/* The fallback slot's field is registered here, permanently: the
              groups column and the group cards watch it, and useWatch only
              sees registered fields. The model editor above is driven by
              fallbackValues, so it needs no Form.Item of its own. */}
          <Form.Item name="fallback_target" hidden noStyle>
            <FieldRegistrar />
          </Form.Item>
          <Table<TargetRow>
            size="small"
            pagination={false}
            tableLayout="fixed"
            rowKey={(_, index) => String(index)}
            dataSource={dataList}
            columns={columns}
            onRow={(_, index) => ({
              onMouseEnter: () => setHoveredRow(index ?? null),
              onMouseLeave: () => setHoveredRow(null)
            })}
          ></Table>
          <ReselectionBudgetField />
        </ListContainer>
      </Form.Item>
    </>
  );
});

export default TargetsForm;
