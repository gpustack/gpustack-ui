import { PageAction } from '@/config';
import { PageActionType } from '@/config/types';
import { modelCategoriesMap } from '@/pages/llmodels/config';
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
import { Flex, Form, Tag, Tooltip, Typography } from 'antd';
import { createStyles } from 'antd-style';
import _ from 'lodash';
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { queryModelRouteDetail } from '../apis';
import TargetGroupsSection, {
  GroupsSummary
} from '../components/lb-policy/target-groups-section';
import {
  LB_DEFAULT_GROUP_NAME,
  LB_FORM_MODE,
  LB_POLICY_PLUGINS
} from '../config';
import FormContext from '../config/form-context';
import type { FormData } from '../config/types';
import {
  LbMode,
  RouteItem as ListItem,
  RoutePlugins,
  RouteTargetFormItem
} from '../config/types';
import useEditTargets from '../hooks/use-edit-targets';
import { findFallbackRow } from '../utils/fallback-target';
import { buildPluginsPayload, toFormPlugins } from '../utils/lb-plugins';
import Basic from './basic';
import LbPolicySection from './lb-policy';
import Targets from './targets';

const normalizeTarget = (
  target: RouteTargetFormItem | null | undefined
): RouteTargetFormItem => {
  const normalizedTarget = {
    id: target?.id,
    weight: target?.weight ?? 0,
    model_id: target?.model_id,
    provider_id: target?.provider_id,
    overridden_model_name: target?.overridden_model_name,
    // Explicitly null on every row the pointer does not name (formatTargets):
    // the server patches a target by the fields present, so an omitted key
    // would keep the stored codes -- a cancelled fallback would stay one.
    fallback_status_codes: target?.fallback_status_codes ?? null,
    max_running_requests: target?.max_running_requests ?? null,
    groups: target?.groups
  };

  return _.omitBy(normalizedTarget, _.isUndefined) as RouteTargetFormItem;
};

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

// `fields` are matched against errorFields[].name[0] (useFinishFailed), so a
// nested error under `plugins` opens every section that owns a piece of it.
const requiredFields = {
  [TABKeysMap.BASIC]: {
    sort: 1,
    fields: ['name']
  },
  [TABKeysMap.LB_POLICY]: {
    sort: 2,
    fields: ['lb_policy_mode', 'plugins']
  },
  [TABKeysMap.LB_GROUPS]: {
    sort: 3,
    fields: ['plugins']
  },
  [TABKeysMap.TARGETS]: {
    sort: 4,
    fields: ['targets']
  }
};

// The Route By label's summary, right after the title with a dot between:
// `Route By · Target Weight` when no policy is enabled, `Route By · Round Robin` in policy
// mode with nothing switched on (the gateway then falls back to round
// robin, which the (?) explains), otherwise one tag per enabled plugin,
// each plugin its own colour. Reads the store; a mirror, never edits.
const ROUTE_BY_TAG_COLORS: Record<keyof typeof LB_POLICY_PLUGINS, string> = {
  'session-affinity': 'blue',
  'least-load': 'green',
  'decision-service': 'purple'
};

const RouteBySummary = () => {
  const intl = useIntl();
  const form = Form.useFormInstance<FormData>();
  const mode = Form.useWatch('lb_policy_mode', form);
  const plugins = Form.useWatch('plugins', form);
  const isPolicy = mode === LB_FORM_MODE.policy;
  const enabledPlugins = isPolicy
    ? (
        Object.keys(LB_POLICY_PLUGINS) as (keyof typeof LB_POLICY_PLUGINS)[]
      ).filter((name) => !!plugins?.[name]?.enabled)
    : [];
  const muted = { color: 'var(--ant-color-text-tertiary)' };
  return (
    <Flex component="span" align="center" gap={6}>
      <span style={muted}>·</span>
      {!isPolicy ? (
        <Typography.Text style={muted}>
          {intl.formatMessage({ id: 'routes.lb.routeBy.weight' })}
        </Typography.Text>
      ) : enabledPlugins.length === 0 ? (
        <Flex component="span" align="center" gap={2}>
          <Typography.Text style={muted}>
            {intl.formatMessage({ id: 'routes.lb.routeBy.rr' })}
          </Typography.Text>
          <Tooltip
            title={intl.formatMessage({ id: 'routes.lb.routeBy.rr.tips' })}
          >
            <QuestionCircleOutlined
              style={{ fontSize: 12, color: 'var(--ant-color-text-tertiary)' }}
            />
          </Tooltip>
        </Flex>
      ) : (
        enabledPlugins.map((name) => (
          <Tag
            key={name}
            bordered={false}
            color={ROUTE_BY_TAG_COLORS[name]}
            style={{ marginInlineEnd: 0, fontWeight: 400 }}
          >
            {intl.formatMessage({ id: LB_POLICY_PLUGINS[name].titleId })}
          </Tag>
        ))
      )}
    </Flex>
  );
};

// Each collapse item is one box (header and body share a fill), so the
// body's own padding cannot separate boxes: only a margin on the item can.
const useStyles = createStyles(({ css }) => ({
  sections: css`
    > .ant-collapse > .ant-collapse-item {
      margin-bottom: var(--ant-margin-sm);
    }
  `,
  // A section that is always open: no inset of its own, so its fields start
  // at the drawer edge exactly as the fields of every other form do, and
  // the gap to the next section is the same as between collapse items.
  plain: css`
    margin-bottom: var(--ant-margin-sm);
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
  const {
    activeKey,
    collapseKeys,
    handleActiveChange,
    handleOnCollapseChange,
    updateActiveKey
  } = useScrollActiveChange({
    initalActiveKeys: [
      TABKeysMap.BASIC,
      TABKeysMap.LB_POLICY,
      TABKeysMap.LB_GROUPS,
      TABKeysMap.TARGETS
    ],
    // Every section starts collapsed: each header carries a summary of
    // what it holds, and a failed submit still opens the ones with errors
    // through useFinishFailed.
    initialCollapseKeys: []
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
      value: TABKeysMap.LB_GROUPS,
      label: intl.formatMessage({ id: 'routes.lb.groups.title' }),
      icon: <IconFont type="icon-layers" />,
      field: 'lb_groups'
    },
    {
      value: TABKeysMap.TARGETS,
      label: intl.formatMessage({ id: 'routes.form.target.title' }),
      icon: <IconFont type="icon-language" />,
      field: 'targets'
    }
  ];

  const formatTargets = (values: FormData) => {
    const fallbackTarget = values.fallback_target;
    // The fallback role rides on the row the pointer names, so every row
    // starts with the codes cleared -- explicitly null, not omitted: the
    // server patches a target by the fields present, so a row that carried
    // the codes when the form loaded and has since lost the tag would
    // otherwise keep them, and stay a second fallback next to the new one.
    // normalizeTarget passes the null through.
    let targetList: RouteTargetFormItem[] = (values.targets || []).map(
      (target) => ({ ...target, fallback_status_codes: null })
    );

    if (fallbackTarget) {
      // The row the codes go to, by the pointer's identity: a row added in
      // this form by its rowKey, a stored row by its id (several targets
      // may serve the same model, and the pointer names one of them). A
      // stored identity that matches no row is kept as a target of its own
      // below rather than reassigned to a look-alike row; the matching
      // rules live with the pointer (utils/fallback-target).
      const matchedTarget = findFallbackRow(fallbackTarget, targetList);
      if (matchedTarget) {
        targetList = targetList.map((ep) =>
          ep === matchedTarget
            ? {
                // Memberships ride along as they stand in the form: the
                // gateway ignores them for the fallback tier, and an absent
                // `groups` means "leave untouched" server-side -- so a group
                // renamed or removed while this row held the role would
                // otherwise stay a stale reference on the stored target.
                ...ep,
                fallback_status_codes: ['4xx', '5xx']
              }
            : ep
        );
      } else {
        targetList.push({
          ...fallbackTarget,
          weight: 0,
          fallback_status_codes: ['4xx', '5xx']
        });
      }
    }

    return targetList.map((target) => normalizeTarget(target));
  };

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
    onFinish(data);
  };

  // init form values
  useEffect(() => {
    if (!open) {
      form.resetFields();
      originalPluginsRef.current = undefined;
      // Invalidate any in-flight edition init: its response must not write
      // into a drawer session that has since closed or switched routes.
      initSessionRef.current += 1;
      return;
    }

    const initSession = ++initSessionRef.current;
    // Every session starts without a fallback; the edition init sets the
    // route's own below when it has one. Create and register have none to
    // set, and a session opened for another route while this form is still
    // mounted must not carry the previous route's pointer over.
    targetsRef.current?.resetFallbackValues?.();

    const initDataList = async (targets: RouteTargetFormItem[]) => {
      // init targets form list
      targetsRef.current?.initDataList(
        targets?.map((ep) => ({
          weight: ep.weight,
          value: ep.model_id
            ? [
                'deployments',
                ep.overridden_model_name
                  ? `${ep.model_id}_lora_${ep.overridden_model_name}`
                  : ep.model_id
              ]
            : [ep.provider_id, ep.overridden_model_name]
        })) || []
      );
    };

    const initEditionForm = async () => {
      const [targetList, detail] = await Promise.all([
        fetchTargets(currentData!.id),
        queryModelRouteDetail(currentData!.id).catch(() => null)
      ]);
      // The drawer may have closed or reopened for another route while the
      // requests were in flight; a stale write would poison the form AND the
      // original snapshots the next save diffs against.
      if (initSession !== initSessionRef.current) {
        return;
      }
      const { targets, fallbackTarget } = generateTargetData(targetList);
      const plugins = detail?.plugins;
      originalPluginsRef.current = plugins;

      // init form values
      // Prefer the server-derived `lb_mode` (persisted to meta at reconcile
      // time, never derived client-side per the API contract). Weight
      // derivation is only the fallback for a failed detail fetch / null
      // mode (no usable target). The detail response carries the key inside
      // `meta`; the top-level field is kept as a defensive fallback.
      const lbMode = (detail?.meta?.lb_mode ?? detail?.lb_mode) as
        | LbMode
        | null
        | undefined;
      form.setFieldsValue({
        ...currentData,
        targets: targets,
        fallback_target: fallbackTarget,
        lb_policy_mode:
          lbMode != null
            ? lbMode === 'weighted'
              ? LB_FORM_MODE.weighted
              : LB_FORM_MODE.policy
            : targets.some((target) => (target.weight ?? 0) > 0)
              ? LB_FORM_MODE.weighted
              : LB_FORM_MODE.policy,
        plugins: toFormPlugins(plugins) as any
      });

      initDataList(targets);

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
      // Rows registered from the provider page join the `default` catch-all
      // here. The create seeding (TargetGroupsSection) joins the rows it
      // finds -- but child effects run first, so it found none; left alone,
      // the seeded group would have no member and block the save.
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
      initDataList(targets);
    };

    // --- register from provider page ---
    if (action === PageAction.EDIT && currentData) {
      initEditionForm();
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
    handleOnFinishFailed(errorInfo);
    // The groups' rules live under `plugins`, like the policy cards' own, so
    // the matcher above -- by name[0] and lowest sort -- opens Route By for
    // an error that is the groups'. Theirs name `plugins.lb`; open and
    // scroll to Target Groups for those.
    const groupsFailed = (errorInfo?.errorFields || []).some(
      (field: any) =>
        field?.name?.[0] === 'plugins' && field?.name?.[1] === 'lb'
    );
    if (groupsFailed) {
      updateActiveKey([TABKeysMap.LB_GROUPS]);
      onTargetChange(TABKeysMap.LB_GROUPS);
    }
    onFinishFailed?.(errorInfo);
  };

  useImperativeHandle(ref, () => ({
    submit: () => {
      form.submit();
    },
    resetFields: () => {
      form.resetFields();
    }
  }));

  return (
    <ScrollSpyTabs
      ref={scrollTabsRef}
      defaultTarget="basic"
      segmentOptions={segmentOptions}
      activeKey={activeKey}
      setActiveKey={handleActiveChange}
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
            lb_policy_mode: LB_FORM_MODE.weighted
          }}
        >
          <div className={styles.sections}>
            {/* Basic and Route Targets are plain sections: always open, no
                summary to hide behind a header. Route By and Target Groups
                stay collapsible (closed by default) because their headers
                summarise them well enough to leave shut. */}
            <div className={styles.plain} data-field="basic">
              <Basic />
            </div>
            <CollapsePanel
              activeKey={collapseKeys}
              onChange={handleOnCollapseChange}
              items={[
                {
                  key: TABKeysMap.LB_POLICY,
                  label: (
                    <Flex component="span" align="center" gap={6}>
                      <span>
                        {intl.formatMessage({ id: 'routes.lb.routeBy' })}
                      </span>
                      <RouteBySummary />
                    </Flex>
                  ),
                  // forceRender: the plugins' Form.Items must be registered
                  // even when the panel was never opened, or a submit would
                  // drop their stored keys (the payload reads the store).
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
                  key: TABKeysMap.LB_GROUPS,
                  label: (
                    <Flex
                      component="span"
                      align="center"
                      gap="var(--ant-padding-xs)"
                    >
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
                      <GroupsSummary />
                    </Flex>
                  ),
                  forceRender: true,
                  children: (
                    <TargetGroupsSection
                      // Keyed by drawer session: the section's list and editor
                      // are local state that a form reset does not reach, so
                      // closing and reopening (create or an edit without
                      // groups) must remount it -- or the stale rows would show
                      // and edit a list the store no longer holds, and the
                      // create seeding would not run again.
                      key={
                        open
                          ? `${action}-${currentData?.id ?? 'new'}`
                          : 'closed'
                      }
                      getTargetsByModel={() =>
                        targetsRef.current?.getTargetsByModel?.() || []
                      }
                      seedDefault={action === PageAction.CREATE}
                    />
                  )
                }
              ]}
            ></CollapsePanel>
            <div className={styles.plain} data-field="targets">
              <Targets ref={targetsRef}></Targets>
            </div>
          </div>
        </Form>
      </FormContext.Provider>
    </ScrollSpyTabs>
  );
});

export default AccessForm;
