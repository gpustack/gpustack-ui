import PluginExtraFields from '@/components/plugin-extra-fields';
import { InputNumber, useAppUtils } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Form, Input } from 'antd';
import React from 'react';
import type { PDResolvedRole } from '../../apis/pd-deployments';
import { OverrideGroupMap, RoleValueMap } from '../../config';
import { useFormContext } from '../../config/form-context';
import { PDMode, PDRoleInjection, RoleSpec } from '../../config/types';
import BackendParametersList from '../backend-parameters-list';
import ScheduleTypeForm from '../schedule-type';
import SpeculativeDecode from '../speculative-decode';
import { RoleVolumeMounts, RoleVolumeMountsMode } from '../volume-mounts-list';
import LaunchCommandPreview from './launch-command-preview';
import OverrideSection, { RoleSection } from './override-section';
import {
  flagLines,
  parameterDefaults,
  reseedRoleInjection
} from './reseed-injection';
import RoleBackend from './role-backend';
import RoleEnvironment, { RoleEnvironmentMode } from './role-environment';
import RoleKVCache from './role-kv-cache';
import SystemManaged from './system-managed';

interface RoleFormProps {
  mode?: PDMode;
  role?: string;
  /** The role's index in `roles`. */
  index: number;
  /** Reason this role cannot configure a cache; from the pd mode. */
  cacheDisabledReason?: string;
  /** What the mode injects into this role. */
  injection?: PDRoleInjection;
  /** Keep legacy PD model-level scheduling migration while blocking stale seeds after PD toggle clear. */
  seedSchedulingFromModel?: boolean;
  resolved?: PDResolvedRole;
  versionedDefaults?: boolean;
}

/**
 * One prefill or decode role.
 *
 * Nothing here is a new field: every group renders the same sub-form the model
 * level does, at the role's Form path. That is what makes a homogeneous 1P1D
 * cost "flip a switch and type two numbers" — the groups all start on "same as
 * model", so a role that overrides nothing has nothing to fill in — and it is
 * also why a heterogeneous group is not a special case: it is the engine group
 * of one role switched on.
 */
const RoleForm: React.FC<RoleFormProps> = ({
  index,
  cacheDisabledReason,
  injection,
  mode,
  role,
  seedSchedulingFromModel = true,
  resolved,
  versionedDefaults
}) => {
  const intl = useIntl();
  const form = Form.useFormInstance();
  const { getRuleMessage } = useAppUtils();

  const { flatBackendOptions = [], action, realAction } = useFormContext();
  const roleDraft: RoleSpec | undefined = Form.useWatch(['roles', index], {
    form,
    preserve: true
  });
  const deploymentBackend =
    Form.useWatch('backend', { form, preserve: true }) ??
    form.getFieldValue('backend');
  const deploymentBackendVersion =
    Form.useWatch('backend_version', { form, preserve: true }) ??
    form.getFieldValue('backend_version');
  const v2 = !!(
    resolved ||
    roleDraft?.default_suppressions ||
    versionedDefaults
  );
  const backend = flatBackendOptions.find(
    (option) =>
      option.value ===
      (resolved?.backend ?? roleDraft?.backend ?? deploymentBackend)
  );
  const version = backend?.versions?.find(
    (option) =>
      option.value ===
      (resolved?.backend_version ??
        roleDraft?.backend_version ??
        deploymentBackendVersion)
  );
  const injectedParams = React.useMemo(() => {
    const connector = Object.keys(injection?.connector || {}).length
      ? [`--kv-transfer-config ${JSON.stringify(injection?.connector)}`]
      : [];
    return [...connector, ...flagLines(injection?.args || [])];
  }, [injection]);
  const injectedEnv = React.useMemo(
    () =>
      Object.entries(injection?.env || {}).reduce<Record<string, string>>(
        (acc, [key, value]) => {
          acc[key] = String(value);
          return acc;
        },
        {}
      ),
    [injection]
  );

  // No early return on an empty injection: switching to `custom` is exactly
  // the case that has to clear the previous recipe's rows and snapshot. See
  // `reseedRoleInjection`.
  React.useEffect(() => {
    reseedRoleInjection(form, index, {
      params: v2 ? [] : injectedParams,
      env: v2 ? {} : injectedEnv
    });
  }, [v2, injectedParams, injectedEnv, form, index]);

  const recipeParameters = parameterDefaults(
    injectedParams,
    flagLines(resolved?.required_args || [])
  );
  const backendDefaults = flagLines(backend?.default_backend_param ?? []);

  const managedGroups = [
    {
      title: intl.formatMessage({ id: 'models.form.backend_parameters' }),
      description: intl.formatMessage({
        id: 'models.form.roles.managed.params.tips'
      }),
      footer: (
        <BackendParametersList
          namePrefix={['roles', index]}
          resolvedBackendVersion={resolved?.backend_version}
          optionalDefaults={
            v2
              ? parameterDefaults(backendDefaults, recipeParameters)
              : undefined
          }
          defaultSources={Object.fromEntries(
            recipeParameters.map((line) => [
              line,
              'models.form.pd.recipeDefault'
            ])
          )}
        />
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
            v2
              ? {
                  ...backend?.default_env,
                  ...version?.env,
                  ...injectedEnv,
                  ...resolved?.required_env
                }
              : undefined
          }
        />
      )
    },
    {
      title: intl.formatMessage({ id: 'models.form.volumeMounts' }),
      description: intl.formatMessage({
        id: 'models.form.volumeMounts.role.tips'
      }),
      titleExtra: <RoleVolumeMountsMode index={index} />,
      footer: <RoleVolumeMounts index={index} />
    }
  ];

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
      {/* The x and the y of xPyD, and the only scaling truth for a group: the
          model-level replica count is a 0/1 deployment switch. At least one,
          because not wanting a role means removing it — a zero would leave
          `dependencies` pointing at a role that never appears.

          🔴 No `RoleSection` wrapper. It put the section's label above a field
          whose own floating label says the same word, so «副本数» rendered
          twice, one above the other. */}
      <PluginExtraFields
        name="PDRoleReplicaField"
        context={{ role, index, action, realAction, Section: RoleSection }}
        fallback={
          <Form.Item
            name={['roles', index, 'replicas']}
            rules={[
              {
                required: true,
                // Explicit, because antd's default builds the message from the
                // field PATH — an empty role replica count read «请输入
                // roles,0,replicas».
                message: getRuleMessage('input', 'models.form.roles.replicas')
              }
            ]}
          >
            <InputNumber
              min={1}
              style={{ width: '100%' }}
              label={intl.formatMessage({ id: 'models.form.roles.replicas' })}
            ></InputNumber>
          </Form.Item>
        }
      />

      <RoleBackend index={index} useVersionedDefaults={v2} />

      <OverrideSection
        group={OverrideGroupMap.Parameters}
        index={index}
        alwaysOpen
        inheritContent={null}
        prefix={
          <>
            <SystemManaged groups={managedGroups} />
            <LaunchCommandPreview tokens={resolved?.launch_preview} />
          </>
        }
      />

      {/* `gpu_type_selector` lives in here, and it is the only way to express a
          heterogeneous group — which is also the precondition for gang
          admission, so this group is load-bearing rather than a convenience.

          🔴 No switch here either, and no «系统托管» summary behind it. That
          summary said "the scheduler picks, using the affinity you set above",
          which is simply what Scheduling Mode «Auto» — the default the group
          now opens on — already says, in a control the user can act on. */}
      <OverrideSection
        group={OverrideGroupMap.Scheduling}
        index={index}
        alwaysOpen
        // Disabled after toggling PD on (when model-level scheduling was
        // cleared and `preserve={false}` may restore stale `initialValues`),
        // while preserved for legacy PD deployments that still carry
        // model-level selectors on open.
        seedFromModel={seedSchedulingFromModel}
      >
        <ScheduleTypeForm namePrefix={['roles', index]}></ScheduleTypeForm>
      </OverrideSection>

      {role !== RoleValueMap.Encoder && (
        <RoleKVCache
          mode={mode}
          role={role}
          index={index}
          disabledReason={cacheDisabledReason}
        />
      )}

      {/* Per role because prefill and decode need different values — upstream
          runs prefill at 1 draft token and decode at 3+, and a prefill that
          skips an MTP draft head fails the NIXL compatibility check outright
          (open-questions F17). Not an override group: there is no "same as
          model" story worth offering when the whole point is that the two
          sides differ.

          After the KV cache and shaped like it: both are optional capabilities
          gated by the same vLLM/SGLang engine rule. A bare checkbox above
          the scheduling card read as a stray option rather than as the gate
          for the fields under it. */}
      {role !== RoleValueMap.Encoder && (
        <SpeculativeDecode
          namePrefix={['roles', index]}
          section={{
            label: intl.formatMessage({ id: 'models.form.speculativeDecoding' })
          }}
        />
      )}
    </>
  );
};

export default RoleForm;
