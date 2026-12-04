import { useIntl } from '@umijs/max';
import { Form, Input, Typography } from 'antd';
import React from 'react';
import type { PDResolvedRole } from '../../apis/pd-deployments';
import { OverrideGroupMap } from '../../config';
import { useFormContext } from '../../config/form-context';
import { PDMode } from '../../config/types';
import {
  isStagePolicyFlag,
  usesIGWGlobalPolicy
} from '../../constants/backend-parameters/router';
import { isOfficialVLLMRouter } from '../../utils/pd-role-backends';
import { routerCommandSource } from '../../utils/pd-router-command';
import BackendParametersList from '../backend-parameters-list';
import OverrideSection from './override-section';
import {
  commandParameterRows,
  flagLines,
  parameterDefaults,
  parameterFlag,
  reseedRoleInjection
} from './reseed-injection';
import RoleBackend from './role-backend';
import RoleEnvironment, { RoleEnvironmentMode } from './role-environment';
import RouterScheduling, { RouterResources } from './router-scheduling';
import SystemManaged from './system-managed';

interface RouterFormProps {
  /** The router's index in `roles`. */
  index: number;
  /** The selected pd mode's catalog entry; its `router` block is what a managed router derives from. */
  mode?: PDMode;
  resolved?: PDResolvedRole;
  routerFamilies?: string[];
}

const RouterForm: React.FC<RouterFormProps> = ({
  index,
  mode,
  resolved,
  routerFamilies
}) => {
  const intl = useIntl();
  const form = Form.useFormInstance();

  const { flatBackendOptions = [] } = useFormContext();
  const roles = Form.useWatch('roles', { form, preserve: true });
  const role = roles?.[index] || form.getFieldValue(['roles', index]);
  const backend = flatBackendOptions.find(
    (item) => item.value === (resolved?.backend ?? role?.backend)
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
  const declaredRouter = selectedVersion?.pd_router;
  const legacy =
    !resolved &&
    !declaredRouter &&
    !role?.default_suppressions &&
    routerFamilies === undefined &&
    !isOfficialVLLMRouter(role);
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
    selectedVersion?.default_backend_param ??
      backend?.default_backend_param ??
      tunableDefaults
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

  return (
    <>
      {/* The role's identity has no visible control, so nothing would register
          it — and `onFinish` rebuilds its value from REGISTERED fields only,
          the same rule that makes `useWatch` need `preserve`. Without this the
          submitted role is an anonymous bag of overrides and the API refuses
          it. Same trick `kv-cache.tsx` uses to keep `mode` alive. */}
      <Form.Item name={['roles', index, 'name']} hidden>
        <Input />
      </Form.Item>
      {/* 🔴 No replica field. A router is structurally one — a second would
          split the prefix cache and give the group two addresses — so there
          was never a question here, only a disabled input showing «1» and a
          «?» explaining why it could not be changed. A control that cannot
          be operated is a control that has to be read past.

          Nothing needs to register it: `roleFormToPayload` writes
          `replicas: isRouter ? 1 : …` outright, `createDefaultRoles` seeds 1,
          and `RoleSpec.replicas` is `Field(default=1, ge=1)` server-side. The
          count was decided in three places already; the field was the only
          one that looked like a decision. */}
      <RoleBackend
        index={index}
        routerFamilies={routerFamilies}
        resolvedRouterBackend={resolved?.backend}
        resolvedLabel={
          !role?.backend && resolved
            ? [resolved.backend, resolved.backend_version]
                .filter(Boolean)
                .join(' · ')
            : undefined
        }
      />
      {declaredRouter && (
        <Typography.Paragraph type="secondary">
          {selectedVersion?.image_name ||
            (selectedVersion?.image_name === '' ||
            selectedVersion?.image_name === null
              ? intl.formatMessage({ id: 'models.form.pd.runnerImage' })
              : undefined)}
          {declaredRouter.compatible_with &&
            ` · ${declaredRouter.compatible_with} ${declaredRouter.upstream_version || ''} · ${intl.formatMessage({ id: 'backend.router.declared' })}`}
        </Typography.Paragraph>
      )}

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
                  namePrefix={['roles', index]}
                  router={router ?? null}
                  routerHints={
                    resolved?.common_parameters ??
                    (declaredRouter
                      ? (selectedVersion?.common_parameters ??
                        backend?.common_parameters ??
                        [])
                      : undefined)
                  }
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
            }
          ]}
        ></SystemManaged>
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
