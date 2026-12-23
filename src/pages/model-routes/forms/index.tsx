import { PageAction } from '@/config';
import { PageActionType } from '@/config/types';
import { modelCategoriesMap } from '@/pages/llmodels/config';
import { categoryOptions } from '@/pages/llmodels/config/categories';
import { QuestionCircleOutlined } from '@ant-design/icons';
import {
  CollapsePanel,
  IconFont,
  ScrollSpyTabs,
  useFinishFailed,
  useScrollActiveChange,
  useWrapperContext
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Alert, Flex, Form, Modal, Spin, Tooltip, Typography } from 'antd';
import { createStyles } from 'antd-style';
import _ from 'lodash';
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState
} from 'react';
import { queryModelRouteDetail } from '../apis';
import TargetGroupsSection, {
  GroupsSummary
} from '../components/lb-policy/target-groups-section';
import { LB_DEFAULT_GROUP_NAME, LB_FORM_MODE } from '../config';
import FormContext from '../config/form-context';
import type { FormData } from '../config/types';
import {
  LbMode,
  RouteItem as ListItem,
  RoutePlugins,
  RouteTargetFormItem
} from '../config/types';
import useEditTargets from '../hooks/use-edit-targets';
import { formatTargets } from '../utils/format-targets';
import { emptyGroupRow, isCatchAllGroup } from '../utils/lb-groups';
import { buildPluginsPayload, toFormPlugins } from '../utils/lb-plugins';
import type { TargetLabels } from '../utils/route-preview';
import Basic from './basic';
import LbPolicySection, { ModeSummary } from './lb-policy';
import Targets, { TargetActions, TargetSummary } from './targets';

interface ProviderFormProps {
  ref?: any;
  open: boolean;
  action: PageActionType;
  realAction?: string;
  currentData?: ListItem & {
    routeTargets?: RouteTargetFormItem[];
  }; // Used when action is EDIT
  onFinish: (values: FormData) => Promise<void>;
  onFinishFailed?: (errorInfo: any) => void;
  onFallbackChange?: (changed: boolean) => void;
}

const TABKeysMap = {
  BASIC: 'basic',
  LB_POLICY: 'lbPolicy',
  LB_GROUPS: 'lbGroups',
  TARGETS: 'targets'
};

const requiredFields = {
  [TABKeysMap.BASIC]: {
    sort: 1,
    fields: ['name', 'categories', 'description', 'generic_proxy']
  },
  [TABKeysMap.LB_POLICY]: {
    sort: 2,
    fields: ['lb_policy_mode', 'plugins']
  },
  [TABKeysMap.LB_GROUPS]: {
    sort: 4,
    fields: ['lb_groups']
  },
  [TABKeysMap.TARGETS]: {
    sort: 3,
    fields: ['targets', 'fallback_target']
  }
};

function BasicSummary() {
  const form = Form.useFormInstance();
  const name = Form.useWatch('name', form);
  const categories = Form.useWatch('categories', form);
  const category = categoryOptions.find(
    (option) => option.value === categories?.[0]
  );
  return name ? (
    <Typography.Text
      type="secondary"
      ellipsis
      style={{ maxWidth: '60%', fontWeight: 400 }}
    >
      · {name}
      {category && ' · ' + category.label}
    </Typography.Text>
  ) : null;
}

// The panel header supplies the gap before its contents.
const useStyles = createStyles(({ css }) => ({
  sections: css`
    > .ant-collapse > .ant-collapse-item-active {
      margin-bottom: var(--ant-margin-sm);
    }
    .ant-collapse-collapsible-header > .ant-collapse-title {
      flex: 1;
    }
  `
}));

const AccessForm: React.FC<ProviderFormProps> = forwardRef((props, ref) => {
  const intl = useIntl();
  const {
    action,
    realAction,
    currentData,
    open,
    onFinish,
    onFinishFailed,
    onFallbackChange
  } = props;
  const { getScrollElementScrollableHeight } = useWrapperContext();
  const [form] = Form.useForm();
  const { styles } = useStyles();
  const scrollTabsRef = useRef<any>(null);
  const targetsRef = useRef<any>(null);
  const { generateTargetData, fetchTargets } = useEditTargets();
  // Snapshot of the plugins section loaded from the detail endpoint; the
  // submit diff (unchanged = omit, cleared = null) is taken against it.
  const originalPluginsRef = useRef<RoutePlugins | undefined>(undefined);
  // Monotonic drawer-session token; guards the async edition init against
  // writing a stale response into a newer session.
  const initSessionRef = useRef(0);
  const originalMode = useRef<string>();
  const [pending, setPending] = useState<FormData>();
  const [preview, setPreview] = useState(false);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>(
    action === PageAction.EDIT ? 'loading' : 'ready'
  );
  const [info, setInfo] = useState<TargetLabels>({ labels: [] });
  const onLabels = useCallback(
    (labels: string[], ready?: (boolean | undefined)[]) =>
      setInfo({ labels, ready }),
    []
  );
  const isEdit = action === PageAction.EDIT;
  const initialTab = isEdit ? TABKeysMap.LB_POLICY : TABKeysMap.BASIC;
  const [selectedTab, setSelectedTab] = useState(initialTab);
  const initialKeys = [
    TABKeysMap.LB_POLICY,
    TABKeysMap.TARGETS,
    ...(isEdit ? [] : [TABKeysMap.BASIC])
  ];
  const {
    activeKey,
    collapseKeys,
    handleActiveChange,
    handleOnCollapseChange,
    updateActiveKey
  } = useScrollActiveChange({
    initalActiveKeys: initialKeys,
    initialCollapseKeys: initialKeys
  });
  const segmentOptions = [
    {
      value: TABKeysMap.BASIC,
      label: intl.formatMessage({ id: 'common.title.basicInfo' }),
      icon: <IconFont type="icon-basic" />,
      field: 'name'
    },
    {
      value: TABKeysMap.LB_POLICY,
      label: intl.formatMessage({ id: 'routes.lb.routeBy' }),
      icon: <IconFont type="icon-alt-route" />,
      field: 'lb_policy_mode'
    },
    {
      value: TABKeysMap.TARGETS,
      label: intl.formatMessage({ id: 'routes.form.target.title' }),
      icon: <IconFont type="icon-language" />,
      field: 'targets'
    },
    {
      value: TABKeysMap.LB_GROUPS,
      label: intl.formatMessage({ id: 'routes.lb.groups.title' }),
      icon: <IconFont type="icon-layers" />,
      field: 'lb_groups'
    }
  ];

  // A selected tab consumes repeat clicks. Only highlight expanded panels
  // so a click always opens the matching section, even with every panel shut.
  const visibleTab = collapseKeys.includes(selectedTab)
    ? selectedTab
    : (segmentOptions.find(({ value }) => collapseKeys.includes(value))
        ?.value ?? '');

  const handleOnFinish = (values: FormData) => {
    // Round-robin and policy both hand every target to the gateway's
    // picker: all weights 0.
    const isSmartMode = values.lb_policy_mode !== LB_FORM_MODE.weighted;
    const targets = formatTargets(values);
    // Smart mode hands every target to scoring/round-robin: all weights 0.
    // Groups stay: they belong to the route in both modes (they narrow, Weight
    // or Policy picks among the survivors).
    const normalized = isSmartMode
      ? targets.map((target) => ({ ...target, weight: 0 }))
      : targets;
    const storedPlugins = form.getFieldValue('plugins');
    const plugins = buildPluginsPayload(
      // Read the store, not `values.plugins`: getFieldsValue() only clones
      // currently-registered field paths (rc-field-form's
      // cloneByNamePathList), so a plugin weight whose Form.Item sits inside a
      // collapsed Advanced section, and enableOnPathSuffix (no Form.Item at
      // all), would silently drop out of `values` -- PUT replaces the plugin
      // section wholesale, losing the stored keys. The store has them.
      // In weighted mode only `lb` is handed over: nothing else of `plugins`
      // is expected there, so buildPluginsPayload nulls the stored policy
      // plugins (as before) while the group definitions ride along.
      isSmartMode ? storedPlugins : { lb: storedPlugins?.lb },
      originalPluginsRef.current
    );
    // `meta` never enters the payload: this drawer mounts no meta Form.Item,
    // so `values.meta` is always undefined, and the backend's
    // update_model_route (include=model_fields_set) already leaves the stored
    // meta untouched when the key is absent.
    const data = {
      ..._.omit(values, [
        'targets',
        'fallback_target',
        'plugins',
        'lb_policy_mode'
      ]),
      targets: normalized,
      ...(plugins ? { plugins } : {})
    };
    if (
      originalMode.current &&
      originalMode.current !== values.lb_policy_mode
    ) {
      setPending(data);
      return;
    }
    onFinish(data);
  };

  // init form values
  useEffect(() => {
    if (!open) {
      form.resetFields();
      originalPluginsRef.current = undefined;
      originalMode.current = undefined;
      setPending(undefined);
      setPreview(false);
      // Invalidate any in-flight edition init: its response must not write
      // into a drawer session that has since closed or switched routes.
      initSessionRef.current += 1;
      return;
    }

    const initSession = ++initSessionRef.current;
    handleActiveChange(initialKeys);
    setSelectedTab(initialTab);
    setLoadState(isEdit ? 'loading' : 'ready');
    // Every session starts without a fallback; the edition init sets the
    // route's own below when it has one. Create and register have none to
    // set, and a session opened for another route while this form is still
    // mounted must not carry the previous route's pointer over.
    targetsRef.current?.resetFallbackValues?.();

    const initEditionForm = async () => {
      const [targetList, detail] = await Promise.all([
        fetchTargets(currentData!.id),
        queryModelRouteDetail(currentData!.id)
      ]);
      // The drawer may have closed or reopened for another route while the
      // requests were in flight; a stale write would poison the form AND the
      // original snapshots the next save diffs against.
      if (initSession !== initSessionRef.current) {
        return;
      }
      if (!detail) {
        setLoadState('error');
        return;
      }
      const { targets, fallbackTarget } = generateTargetData(targetList);
      const plugins = detail?.plugins;
      originalPluginsRef.current = plugins;

      // init form values
      // Prefer the server-derived `lb_mode` (persisted to meta at reconcile
      // time, never derived client-side per the API contract). Weight
      // derivation is only the fallback for a null
      // mode (no usable target). The detail response carries the key inside
      // `meta`; the top-level field is kept as a defensive fallback.
      const lbMode = (detail?.meta?.lb_mode ?? detail?.lb_mode) as
        | LbMode
        | null
        | undefined;
      const mode =
        lbMode != null
          ? lbMode === 'weighted'
            ? LB_FORM_MODE.weighted
            : LB_FORM_MODE.policy
          : targets.some(
                (target) =>
                  target !== fallbackTarget && (target.weight ?? 0) > 0
              )
            ? LB_FORM_MODE.weighted
            : LB_FORM_MODE.policy;
      originalMode.current = mode;
      const formPlugins = toFormPlugins(plugins);
      form.setFieldsValue({
        ...currentData,
        targets,
        fallback_target: fallbackTarget,
        lb_policy_mode: mode,
        plugins: formPlugins
      });
      const groups = formPlugins?.lb?.groups;
      if (
        groups?.some(
          (group: ReturnType<typeof emptyGroupRow>) => !isCatchAllGroup(group)
        ) ||
        (groups?.length &&
          targets.some(
            (t) => t !== fallbackTarget && !t.groups?.includes(groups[0].name)
          ))
      ) {
        updateActiveKey([TABKeysMap.LB_GROUPS]);
      }
      setLoadState('ready');
      targetsRef.current?.initDataList();

      // init fallback value
      if (fallbackTarget) {
        targetsRef.current?.initFallbackValues({
          id: fallbackTarget.id,
          value: fallbackTarget.model_id
            ? [
                'deployments',
                fallbackTarget.overridden_model_name
                  ? `${fallbackTarget.model_id}_lora_${fallbackTarget.overridden_model_name}`
                  : fallbackTarget.model_id
              ]
            : [fallbackTarget.provider_id, fallbackTarget.overridden_model_name]
        });
      }
    };

    const initRegisterForm = () => {
      // Provider registration supplies the initial members of the catch-all.
      const targets: FormData['targets'] = (
        currentData?.routeTargets || []
      ).map((target) => ({
        ...target,
        groups: target?.groups?.length ? target.groups : [LB_DEFAULT_GROUP_NAME]
      }));
      form.setFieldsValue({
        ...currentData,
        targets
      });
      targetsRef.current?.initDataList();
    };

    // --- register from provider page ---
    if (action === PageAction.EDIT && currentData) {
      initEditionForm().catch(() => {
        if (initSession === initSessionRef.current) setLoadState('error');
      });
    } else if (realAction === 'register' && currentData) {
      initRegisterForm();
    }
  }, [action, currentData, form, open, realAction]);

  const onTargetChange = (key: string) => {
    scrollTabsRef.current?.handleTargetChange(key);
  };

  const { handleOnFinishFailed } = useFinishFailed({
    requiredFields,
    onTargetChange,
    updateActiveKey
  });

  const handleFinishFailed = (errorInfo: any) => {
    // LB settings are stored together but edited in different sections.
    const errorFields = errorInfo.errorFields.map(
      (field: { name: (string | number)[] }) => {
        const [root, plugin, setting] = field.name;
        if (root !== 'plugins' || plugin !== 'lb') return field;
        return {
          ...field,
          name: [setting === 'groups' ? 'lb_groups' : 'targets']
        };
      }
    );
    handleOnFinishFailed({ ...errorInfo, errorFields });
    onFinishFailed?.(errorInfo);
  };

  useImperativeHandle(ref, () => ({
    preview: () => {
      if (loadState === 'ready') setPreview(true);
    },
    submit: () => {
      if (loadState !== 'ready') {
        onFinishFailed?.({});
        return;
      }
      form.submit();
    },
    resetFields: () => {
      form.resetFields();
    }
  }));

  return (
    <ScrollSpyTabs
      ref={scrollTabsRef}
      value={visibleTab}
      onChange={setSelectedTab}
      onScrollChange={setSelectedTab}
      segmentOptions={segmentOptions}
      activeKey={activeKey}
      setActiveKey={updateActiveKey}
      segmentedTop={{
        top: 0,
        offsetTop: 40
      }}
      getScrollElementScrollableHeight={getScrollElementScrollableHeight}
    >
      <FormContext.Provider
        value={{ onFallbackChange, action, realAction, currentData }}
      >
        <Form
          form={form}
          onFinish={handleOnFinish}
          onFinishFailed={handleFinishFailed}
          initialValues={{
            categories: [modelCategoriesMap.llm],
            meta: {},
            lb_policy_mode: LB_FORM_MODE.weighted,
            ...(!isEdit && {
              plugins: {
                lb: {
                  groups: [{ ...emptyGroupRow(), name: LB_DEFAULT_GROUP_NAME }]
                }
              }
            })
          }}
        >
          {loadState === 'error' && (
            <Alert
              type="error"
              showIcon
              title={intl.formatMessage({ id: 'routes.lb.preview.loadError' })}
            />
          )}
          <Spin spinning={loadState === 'loading'}>
            <div
              className={styles.sections}
              style={loadState === 'error' ? { display: 'none' } : undefined}
            >
              <CollapsePanel
                activeKey={collapseKeys}
                accordion={false}
                onChange={handleOnCollapseChange}
                items={[
                  {
                    key: TABKeysMap.BASIC,
                    label: (
                      <Flex align="center" gap={8}>
                        {intl.formatMessage({ id: 'common.title.basicInfo' })}
                        {!collapseKeys.includes(TABKeysMap.BASIC) && (
                          <BasicSummary />
                        )}
                      </Flex>
                    ),
                    forceRender: true,
                    children: (
                      <div data-field="basic">
                        <Basic />
                      </div>
                    )
                  },
                  {
                    key: TABKeysMap.LB_POLICY,
                    label: (
                      <Flex component="span" align="center" gap="small">
                        {intl.formatMessage({ id: 'routes.lb.routeBy' })}
                        {!collapseKeys.includes(TABKeysMap.LB_POLICY) && (
                          <ModeSummary />
                        )}
                      </Flex>
                    ),
                    forceRender: true,
                    children: (
                      <LbPolicySection
                        onModeChange={(mode) =>
                          targetsRef.current?.handleLbModeChange(mode)
                        }
                        getTargetModelNames={() =>
                          targetsRef.current?.getTargetModelNames?.() || []
                        }
                      />
                    )
                  },
                  {
                    key: TABKeysMap.TARGETS,
                    label: (
                      <Flex component="span" align="center" gap="small">
                        {intl.formatMessage({ id: 'routes.form.target.title' })}
                        {!collapseKeys.includes(TABKeysMap.TARGETS) && (
                          <TargetSummary />
                        )}
                      </Flex>
                    ),
                    collapsible: 'header',
                    extra: collapseKeys.includes(TABKeysMap.TARGETS) && (
                      <TargetActions
                        onAdd={(backup) =>
                          targetsRef.current?.addTarget(backup)
                        }
                      />
                    ),
                    forceRender: true,
                    children: (
                      <div data-field="targets">
                        <Targets
                          ref={targetsRef}
                          onTargetLabelsChange={onLabels}
                        />
                      </div>
                    )
                  },
                  {
                    key: TABKeysMap.LB_GROUPS,
                    label: (
                      <Flex component="span" align="center" gap={8}>
                        <span>
                          {intl.formatMessage({ id: 'routes.lb.groups.title' })}
                        </span>
                        <Tooltip
                          title={intl.formatMessage({
                            id: 'routes.lb.groups.tips'
                          })}
                        >
                          <QuestionCircleOutlined
                            style={{
                              fontSize: 12,
                              color: 'var(--ant-color-text-tertiary)'
                            }}
                          />
                        </Tooltip>
                        {!collapseKeys.includes(TABKeysMap.LB_GROUPS) && (
                          <GroupsSummary />
                        )}
                      </Flex>
                    ),
                    forceRender: true,
                    children: (
                      <TargetGroupsSection
                        key={
                          open
                            ? action + '-' + (currentData?.id ?? 'new')
                            : 'closed'
                        }
                        info={info}
                        preview={preview}
                        closePreview={() => setPreview(false)}
                      />
                    )
                  }
                ]}
              />
            </div>
          </Spin>
          {pending && (
            <Modal
              open
              title={intl.formatMessage({ id: 'routes.lb.preview.confirm' })}
              onCancel={() => {
                setPending(undefined);
                onFinishFailed?.({});
              }}
              onOk={() => {
                setPending(undefined);
                onFinish(pending);
              }}
            >
              {intl.formatMessage({
                id:
                  originalMode.current === LB_FORM_MODE.weighted
                    ? 'routes.lb.preview.toPolicy'
                    : 'routes.lb.preview.toWeight'
              })}
            </Modal>
          )}
        </Form>
      </FormContext.Provider>
    </ScrollSpyTabs>
  );
});

export default AccessForm;
