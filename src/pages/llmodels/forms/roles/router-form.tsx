import {
  backendDisplayName,
  mindieMotorBackend,
  sglangModelGatewayBackend,
  sglRouterBackend
} from '@/pages/backends/config/backend-kind';
import {
  Input as CoreInput,
  Select as SealSelect,
  Textarea as SealTextArea,
  TextAttribute,
  useAppUtils
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex, Form, Input, Segmented, Typography } from 'antd';
import { createStyles } from 'antd-style';
import React from 'react';
import type { PDResolvedRole } from '../../apis/pd-deployments';
import { OverrideGroupMap, PD_MODE_CUSTOM } from '../../config';
import { useFormContext } from '../../config/form-context';
import { PDMode } from '../../config/types';
import { backendOptionsMap } from '../../constants/backend-parameters';
import {
  isStagePolicyFlag,
  usesIGWGlobalPolicy
} from '../../constants/backend-parameters/router';
import { routerCommandSource } from '../../utils/pd-router-command';
import BackendParametersList from '../backend-parameters-list';
import { findBackendOption } from '../find-backend-option';
import RouterCommandHelp from '../router-command-help';
import { RoleVolumeMounts, RoleVolumeMountsMode } from '../volume-mounts-list';
import { isRouterIsolatedForVolumeMounts } from '../volume-mounts-utils';
import LaunchCommandPreview from './launch-command-preview';
import OverrideSection from './override-section';
import {
  commandParameterRows,
  flagLines,
  parameterDefaults,
  parameterFlag,
  reseedRoleInjection
} from './reseed-injection';
import RoleEnvironment, { RoleEnvironmentMode } from './role-environment';
import RouterScheduling, { RouterResources } from './router-scheduling';
import SystemManaged from './system-managed';

type RouterImageMode = 'auto' | 'custom';

const ROUTER_TYPE_AUTO = '__router_type_auto__';

const HiddenField: React.FC<{ value?: unknown; onChange?: unknown }> = () =>
  null;

const useStyles = createStyles(({ token, css }) => ({
  imageCard: css`
    border: 1px solid ${token.colorBorderSecondary};
    border-radius: ${token.borderRadiusLG}px;
    background-color: ${token.colorFillQuaternary};
    padding: 10px 12px;
    margin-bottom: 16px;
    overflow-wrap: anywhere;
  `,
  modeSwitcher: css`
    margin-bottom: 12px;
  `,
  singleRouterHint: css`
    margin-bottom: 12px;
    display: block;
  `
}));

const fallbackRouterTypes = (
  currentMode?: string | null,
  topology?: string | null
): string[] => {
  if (currentMode === PD_MODE_CUSTOM) {
    return [backendOptionsMap.custom, mindieMotorBackend];
  }
  if (currentMode === 'vllm-ascend-mooncake') {
    return topology === 'epd'
      ? ['vLLM Router']
      : ['vLLM Router', mindieMotorBackend];
  }
  if (currentMode === 'sglang-mooncake' || currentMode === 'sglang-nixl') {
    return [sglRouterBackend, sglangModelGatewayBackend];
  }
  if (currentMode === 'vllm-nixl' || currentMode === 'vllm-mooncake') {
    return ['vLLM Router'];
  }
  return [];
};

interface RouterFormProps {
  /** The router's index in `roles`. */
  index: number;
  /** The selected pd mode's catalog entry; its `router` block is what a managed router derives from. */
  mode?: PDMode;
  /** The selected mode's name (e.g. `vllm-nixl`, `vllm-ascend-mooncake`, `custom`). */
  modeName?: string | null;
  resolved?: PDResolvedRole;
  routerFamilies?: string[];
}

const RouterForm: React.FC<RouterFormProps> = ({
  index,
  mode,
  modeName,
  resolved,
  routerFamilies
}) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const { getRuleMessage } = useAppUtils();
  const form = Form.useFormInstance();

  const { flatBackendOptions = [], onValuesChange } = useFormContext();
  const prefix = ['roles', index];
  const path = (...fields: (string | number)[]) => [...prefix, ...fields];

  const roles = Form.useWatch('roles', { form, preserve: true });
  const watchedMode = Form.useWatch(['disaggregation', 'mode'], {
    form,
    preserve: true
  });
  const watchedTopology = Form.useWatch(['disaggregation', 'topology'], {
    form,
    preserve: true
  });
  const role = roles?.[index] || form.getFieldValue(prefix);

  const activeMode =
    modeName ??
    watchedMode ??
    form.getFieldValue(['disaggregation', 'mode']) ??
    mode?.name;
  const activeTopology =
    watchedTopology ??
    form.getFieldValue(['disaggregation', 'topology']) ??
    'pd';
  const isCustomTransport = activeMode === PD_MODE_CUSTOM;

  const baseRouterTypes = isCustomTransport
    ? [backendOptionsMap.custom, mindieMotorBackend]
    : routerFamilies?.length
      ? [...new Set(routerFamilies)]
      : fallbackRouterTypes(activeMode, activeTopology);
  const routerTypes = [...baseRouterTypes];
  if (
    !isCustomTransport &&
    routerTypes.length === 0 &&
    resolved?.backend &&
    resolved.backend !== backendOptionsMap.custom
  ) {
    routerTypes.push(resolved.backend);
  }
  const savedBackend = role?.backend?.trim() || undefined;
  const isLegacySGLangAlias = savedBackend === 'SGLang Router';
  if (
    !isCustomTransport &&
    savedBackend &&
    !routerTypes.includes(savedBackend) &&
    savedBackend !== backendOptionsMap.custom
  ) {
    routerTypes.push(savedBackend);
  }

  const concreteRouterTypes = routerTypes.filter(
    (type) => type !== 'SGLang Router'
  );
  const defaultConcreteRouter = isCustomTransport
    ? backendOptionsMap.custom
    : ((resolved?.backend && concreteRouterTypes.includes(resolved.backend)
        ? resolved.backend
        : concreteRouterTypes[0]) ?? resolved?.backend);
  const selectedConcreteRouter =
    savedBackend && concreteRouterTypes.includes(savedBackend)
      ? savedBackend
      : defaultConcreteRouter;

  const hasExplicitCustomImage = Boolean(
    role?.image_name?.trim() || role?.run_command?.trim()
  );
  const [customImageMode, setCustomImageMode] = React.useState(
    () => hasExplicitCustomImage
  );
  const isCustomImage =
    !isCustomTransport && (customImageMode || hasExplicitCustomImage);
  const showCustomImageFields = isCustomTransport || isCustomImage;
  const showRouterTypeSelector = isCustomTransport || routerTypes.length > 1;

  const effectiveRouter = isCustomTransport
    ? savedBackend || backendOptionsMap.custom
    : isCustomImage
      ? selectedConcreteRouter
      : savedBackend && !isLegacySGLangAlias
        ? savedBackend
        : (resolved?.backend ?? concreteRouterTypes[0] ?? routerTypes[0]);
  const isMotorRouter = effectiveRouter === mindieMotorBackend;
  const runCommandRequired = isCustomTransport && !isMotorRouter;
  const routerMountsConfirmedIsolated = isRouterIsolatedForVolumeMounts({
    isCustomTransport,
    isCustomImage,
    effectiveRouter,
    imageSource: resolved?.image_source,
    adapter: mode?.router?.adapter
  });
  const showRouterVolumeMounts =
    !routerMountsConfirmedIsolated &&
    (isCustomTransport ||
      isCustomImage ||
      resolved?.image_source === 'engine' ||
      Boolean(role?.volume_mounts_override) ||
      role?.volume_mounts != null);

  const notifyValuesChange = React.useCallback(() => {
    onValuesChange?.({}, form.getFieldsValue());
  }, [form, onValuesChange]);

  React.useEffect(() => {
    if (
      routerMountsConfirmedIsolated &&
      (role?.volume_mounts_override || role?.volume_mounts != null)
    ) {
      form.setFieldValue(path('volume_mounts_override'), false);
      form.setFieldValue(path('volume_mounts'), null);
      notifyValuesChange();
    }
  }, [
    routerMountsConfirmedIsolated,
    role?.volume_mounts_override,
    role?.volume_mounts,
    form,
    index,
    notifyValuesChange
  ]);

  const formatRouterLabel = (name: string) => {
    if (name === backendOptionsMap.custom) {
      return intl.formatMessage({ id: 'backend.custom' });
    }
    if (name === sglRouterBackend || name === sglangModelGatewayBackend) {
      return name;
    }
    return backendDisplayName(name, 'router');
  };

  const handleRouterTypeChange = (nextValue: string) => {
    if (nextValue === ROUTER_TYPE_AUTO) {
      setCustomImageMode(false);
      form.setFieldValue(path('backend'), null);
      form.setFieldValue(path('backend_version'), null);
      form.setFieldValue(path('image_name'), null);
      form.setFieldValue(path('run_command'), null);
      form.setFieldValue(path('overrides', OverrideGroupMap.Backend), false);
      form.setFieldValue(path('default_suppressions'), undefined);
      form.setFieldValue(path('backend_parameters'), []);
      form.setFieldValue(path('env'), {});
      form.setFieldValue(path('env_mode'), 'merge');
      form.setFieldValue(path('volume_mounts_override'), false);
      form.setFieldValue(path('volume_mounts'), null);
      notifyValuesChange();
      return;
    }
    const changed = nextValue !== role?.backend;
    form.setFieldValue(path('backend'), nextValue);
    form.setFieldValue(path('backend_version'), null);
    form.setFieldValue(path('overrides', OverrideGroupMap.Backend), true);
    if (changed) {
      form.setFieldValue(path('default_suppressions'), undefined);
      form.setFieldValue(path('backend_parameters'), []);
      form.setFieldValue(path('env'), {});
      form.setFieldValue(path('env_mode'), 'merge');
      form.setFieldValue(path('volume_mounts_override'), false);
      form.setFieldValue(path('volume_mounts'), null);
      if (!isCustomTransport && !isCustomImage) {
        form.setFieldValue(path('image_name'), null);
        form.setFieldValue(path('run_command'), null);
      }
    }
    notifyValuesChange();
  };

  const handleImageModeChange = (nextMode: RouterImageMode) => {
    const nextCustom = nextMode === 'custom';
    setCustomImageMode(nextCustom);
    if (nextCustom) {
      if (selectedConcreteRouter) {
        form.setFieldValue(path('backend'), selectedConcreteRouter);
      }
      form.setFieldValue(path('backend_version'), null);
      form.setFieldValue(path('overrides', OverrideGroupMap.Backend), true);
      notifyValuesChange();
      return;
    }
    form.setFieldValue(path('image_name'), null);
    form.setFieldValue(path('run_command'), null);
    form.setFieldValue(path('backend_version'), null);
    form.setFieldValue(path('volume_mounts_override'), false);
    form.setFieldValue(path('volume_mounts'), null);
    if (concreteRouterTypes.length <= 1) {
      form.setFieldValue(path('backend'), null);
      form.setFieldValue(path('overrides', OverrideGroupMap.Backend), false);
    } else {
      const keepBackend =
        savedBackend && concreteRouterTypes.includes(savedBackend)
          ? savedBackend
          : null;
      form.setFieldValue(path('backend'), keepBackend);
      form.setFieldValue(
        path('overrides', OverrideGroupMap.Backend),
        Boolean(keepBackend)
      );
    }
    notifyValuesChange();
  };

  const ensureCustomBackendFields = () => {
    if (!isCustomTransport) {
      setCustomImageMode(true);
    }
    const targetBackend = isCustomTransport
      ? savedBackend || backendOptionsMap.custom
      : selectedConcreteRouter;
    if (
      targetBackend &&
      form.getFieldValue(path('backend')) !== targetBackend
    ) {
      form.setFieldValue(path('backend'), targetBackend);
    }
    if (form.getFieldValue(path('backend_version')) != null) {
      form.setFieldValue(path('backend_version'), null);
    }
    if (!form.getFieldValue(path('overrides', OverrideGroupMap.Backend))) {
      form.setFieldValue(path('overrides', OverrideGroupMap.Backend), true);
    }
  };

  const mapRouterOption = (type: string) => ({
    value: type,
    label: formatRouterLabel(type),
    ...(type === 'SGLang Router' ? { disabled: true } : {})
  });
  const routerTypeOptions =
    isCustomTransport || isCustomImage
      ? routerTypes.map(mapRouterOption)
      : [
          {
            value: ROUTER_TYPE_AUTO,
            label: resolved?.backend
              ? `${intl.formatMessage({ id: 'common.options.auto' })} · ${formatRouterLabel(resolved.backend)}`
              : intl.formatMessage({ id: 'common.options.auto' })
          },
          ...routerTypes.map(mapRouterOption)
        ];

  const resolvedImage = resolved?.image_name || resolved?.artifact?.image_name;

  const backend = findBackendOption(
    flatBackendOptions,
    resolved?.backend ?? role?.backend
  );
  const { command: selectedCommand } = routerCommandSource(role, backend);
  const command = resolved?.run_command ?? selectedCommand;
  const globalPolicyOnly = usesIGWGlobalPolicy(mode?.name, [
    ...(resolved?.required_args || []),
    ...(command ? [command] : mode?.router?.connection_args || []),
    ...(role?.backend_parameters || [])
  ]);
  const selectedVersion = backend?.versions?.find(
    (item) =>
      item.value === (resolved?.backend_version ?? role?.backend_version)
  );
  const legacy =
    !resolved && !role?.default_suppressions && routerFamilies === undefined;
  const router = !command?.trim() ? mode?.router : undefined;
  const tunableDefaults = (mode?.router?.tunable_args || [])
    .filter((arg) => arg.default != null && arg.default !== '')
    .map((arg) => `${arg.flag} ${arg.default}`);
  const recipeDefaults = flagLines(
    resolved?.required_args ?? router?.connection_args ?? []
  );
  const commandDefaults =
    command && !role?.run_command?.trim() && resolved?.command_source !== 'role'
      ? commandParameterRows(command)
      : [];
  const peerDefaults = flagLines(resolved?.peer_defaults || []);
  const backendDefaults = flagLines(
    backend?.default_backend_param ?? tunableDefaults
  );
  const optionalDefaults = legacy
    ? undefined
    : parameterDefaults(
        backendDefaults,
        commandDefaults,
        recipeDefaults,
        peerDefaults
      ).filter(
        (line) => !globalPolicyOnly || !isStagePolicyFlag(parameterFlag(line))
      );
  const defaultSources = Object.fromEntries([
    ...commandDefaults.map((line) => [line, 'models.form.pd.backendCommand']),
    ...recipeDefaults.map((line) => [line, 'models.form.pd.recipeDefault']),
    ...peerDefaults.map((line) => [line, 'models.form.pd.platformBinding'])
  ]);
  const injectedRouterParams = React.useMemo(
    () =>
      legacy
        ? [
            ...flagLines(router?.connection_args || []),
            ...(router?.tunable_args || [])
              .filter((arg) => arg.default != null && arg.default !== '')
              .filter(
                (arg) => !globalPolicyOnly || !isStagePolicyFlag(arg.flag)
              )
              .map((arg) => `${arg.flag} ${arg.default}`)
          ]
        : [],
    [legacy, router, globalPolicyOnly]
  );

  React.useEffect(() => {
    reseedRoleInjection(form, index, {
      params: injectedRouterParams,
      env: legacy ? (mode?.router?.env ?? {}) : {}
    });
  }, [injectedRouterParams, legacy, mode?.router?.env, form, index]);

  const runCommandPlaceholderId = isMotorRouter
    ? 'models.form.roles.router.command.motor.placeholder'
    : isCustomTransport
      ? 'models.form.roles.router.command.custom.placeholder'
      : 'models.form.roles.router.command.customImage.placeholder';
  const runCommandTipsId = isMotorRouter
    ? 'models.form.roles.router.command.motor.tips'
    : isCustomTransport
      ? 'models.form.roles.router.command.custom.tips'
      : 'models.form.roles.router.command.customImage.tips';

  return (
    <>
      {/* The role's identity has no visible control, so nothing would register
          it — and `onFinish` rebuilds its value from REGISTERED fields only,
          the same rule that makes `useWatch` need `preserve`. Without this the
          submitted role is an anonymous bag of overrides and the API refuses
          it. Same trick `kv-cache.tsx` uses to keep `mode` alive. */}
      <Form.Item name={path('name')} hidden preserve>
        <Input />
      </Form.Item>
      <Form.Item name={path('backend_version')} hidden preserve>
        <HiddenField />
      </Form.Item>
      <Form.Item
        name={path('overrides', OverrideGroupMap.Backend)}
        hidden
        preserve
      >
        <HiddenField />
      </Form.Item>
      {showRouterTypeSelector ? (
        <Form.Item
          name={path('backend')}
          preserve
          getValueProps={(value) => ({
            value:
              value && routerTypes.includes(value)
                ? value
                : isCustomTransport
                  ? backendOptionsMap.custom
                  : isCustomImage
                    ? selectedConcreteRouter
                    : ROUTER_TYPE_AUTO
          })}
          getValueFromEvent={(value) =>
            value === ROUTER_TYPE_AUTO ? null : value
          }
        >
          <SealSelect
            label={intl.formatMessage({ id: 'models.form.roles.router.type' })}
            aria-label={intl.formatMessage({
              id: 'models.form.roles.router.type'
            })}
            options={routerTypeOptions}
            onChange={handleRouterTypeChange}
          />
        </Form.Item>
      ) : (
        <Form.Item name={path('backend')} hidden preserve>
          <Input />
        </Form.Item>
      )}
      {!isCustomTransport && (
        <div className={styles.modeSwitcher}>
          <Segmented<RouterImageMode>
            block
            aria-label={intl.formatMessage({
              id: 'models.form.roles.router.imageSource'
            })}
            value={isCustomImage ? 'custom' : 'auto'}
            onChange={handleImageModeChange}
            options={[
              {
                value: 'auto',
                label: intl.formatMessage({
                  id: 'models.form.roles.router.imageAuto'
                })
              },
              {
                value: 'custom',
                label: intl.formatMessage({
                  id: 'models.form.roles.router.customImage'
                })
              }
            ]}
          />
        </div>
      )}
      {!showCustomImageFields && (
        <Flex
          vertical
          gap={4}
          className={styles.imageCard}
          data-router-image-summary="auto"
        >
          <Typography.Text
            code={Boolean(resolvedImage)}
            type={!resolvedImage ? 'secondary' : undefined}
          >
            {resolvedImage ||
              intl.formatMessage({
                id: 'models.form.roles.router.imageAutoHint'
              })}
          </Typography.Text>
        </Flex>
      )}
      {isCustomImage && !showRouterTypeSelector && effectiveRouter && (
        <Typography.Text
          type="secondary"
          className={styles.singleRouterHint}
          data-router-type-label={effectiveRouter}
        >
          {`${intl.formatMessage({ id: 'models.form.roles.router.type' })}: ${formatRouterLabel(effectiveRouter)}`}
        </Typography.Text>
      )}
      <Form.Item
        name={path('image_name')}
        hidden={!showCustomImageFields}
        preserve
        rules={
          showCustomImageFields
            ? [
                {
                  required: true,
                  whitespace: true,
                  message: getRuleMessage('input', 'backend.imageName')
                }
              ]
            : []
        }
      >
        <CoreInput.Input
          trim
          required
          allowClear
          label={intl.formatMessage({ id: 'backend.imageName' })}
          onChange={ensureCustomBackendFields}
          onBlur={notifyValuesChange}
        />
      </Form.Item>
      <Form.Item
        name={path('run_command')}
        hidden={!showCustomImageFields}
        preserve
        extra={
          showCustomImageFields && !isMotorRouter ? (
            <RouterCommandHelp mode={activeMode} router={effectiveRouter} />
          ) : undefined
        }
        rules={
          runCommandRequired
            ? [
                {
                  required: true,
                  whitespace: true,
                  message: getRuleMessage('input', 'backend.runCommand')
                }
              ]
            : []
        }
      >
        <SealTextArea
          allowClear
          required={runCommandRequired}
          scaleSize={false}
          alwaysFocus={true}
          autoSize={{ minRows: 2, maxRows: 5 }}
          label={intl.formatMessage({ id: 'backend.runCommand' })}
          labelExtra={
            !runCommandRequired ? (
              <TextAttribute className="m-l-4">
                {intl.formatMessage({ id: 'common.form.field.optional' })}
              </TextAttribute>
            ) : undefined
          }
          placeholder={intl.formatMessage({ id: runCommandPlaceholderId })}
          description={intl.formatMessage({ id: runCommandTipsId })}
          onChange={ensureCustomBackendFields}
          onBlur={notifyValuesChange}
        />
      </Form.Item>

      <OverrideSection
        group={OverrideGroupMap.Parameters}
        index={index}
        alwaysOpen
        seedFromModel={false}
      >
        <SystemManaged
          groups={[
            {
              title: intl.formatMessage({
                id: 'models.form.roles.router.routeArgs'
              }),
              description: intl.formatMessage({
                id: 'models.form.roles.router.routeArgs.tips'
              }),
              footer: (
                <BackendParametersList
                  namePrefix={prefix}
                  router={router ?? null}
                  routerHints={resolved?.common_parameters}
                  optionalDefaults={optionalDefaults}
                  defaultSources={defaultSources}
                  globalPolicyOnly={globalPolicyOnly}
                ></BackendParametersList>
              )
            },
            {
              title: intl.formatMessage({ id: 'models.form.env' }),
              description: intl.formatMessage({
                id: 'models.form.roles.managed.env.tips'
              }),
              titleExtra: <RoleEnvironmentMode index={index} />,
              footer: (
                <RoleEnvironment
                  index={index}
                  optionalDefaults={
                    legacy
                      ? undefined
                      : {
                          ...backend?.default_env,
                          ...selectedVersion?.env,
                          ...mode?.router?.env,
                          ...resolved?.required_env
                        }
                  }
                />
              )
            },
            ...(showRouterVolumeMounts
              ? [
                  {
                    title: intl.formatMessage({
                      id: 'models.form.volumeMounts'
                    }),
                    description: intl.formatMessage({
                      id: 'models.form.volumeMounts.role.tips'
                    }),
                    titleExtra: <RoleVolumeMountsMode index={index} />,
                    footer: <RoleVolumeMounts index={index} />
                  }
                ]
              : [])
          ]}
        ></SystemManaged>
        <LaunchCommandPreview tokens={resolved?.launch_preview} />
      </OverrideSection>

      {/* 🔴 Sizing and placement in ONE section, and the switch is over the
          placement half alone.
          
          They used to be two cards: «资源» always visible, and a «资源与调度»
          whose «自定义» branch rendered no children at all — a switch the user
          could click that had nothing behind it. Merging them is what makes
          the switch mean something: «系统托管» is «anywhere that fits, as near
          the group as possible», «自定义» is «and here is my constraint».

          `resources` is not one of the scheduling group's fields, so the
          switch does not touch CPU and memory — which is why they render in
          both branches, as a `prefix`. */}
      <OverrideSection
        group={OverrideGroupMap.Scheduling}
        index={index}
        alwaysOpen
        // Nothing to seed. The three scheduling fields are model-level ones a
        // PD deployment already cleared, and copying a GPU selector onto a
        // role that takes no GPU is the one thing this section must not do.
        seedFromModel={false}
        prefix={<RouterResources index={index}></RouterResources>}
        inheritContent={
          <div className="section-summary">
            {intl.formatMessage({ id: 'models.form.roles.router.locality' })}
          </div>
        }
      >
        <RouterScheduling index={index}></RouterScheduling>
      </OverrideSection>
    </>
  );
};

export default RouterForm;
