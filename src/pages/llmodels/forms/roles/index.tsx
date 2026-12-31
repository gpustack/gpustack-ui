import { mindieMotorBackend } from '@/pages/backends/config/backend-kind';
import { useIntl } from '@umijs/max';
import { Form } from 'antd';
import React from 'react';
import type { PDResolvedPlan } from '../../apis/pd-deployments';
import {
  PD_MODE_CUSTOM,
  RoleLabelMap,
  RoleOrder,
  RoleValueMap
} from '../../config';
import { PDMode, RoleFormItem } from '../../config/types';
import { isGPUDeploymentRole } from '../../utils/pd-role-backends';
import GatherLocality from '../gather-locality';
import SchedulerValidationField from '../scheduler-validation-field';
import KVConductorForm from './kv-conductor-form';
import RoleForm from './role-form';
import RoleSegmented from './role-segmented';
import RouterForm from './router-form';
import { syncConductorRole } from './transform';

interface RolesProps {
  /** Whether PD is on. Off renders nothing at all — see the note below. */
  enabled: boolean;
  /**
   * The PD block's body: transport picker entry, vendor, notes.
   *
   * Mounted here rather than up in Basic because everything in it is
   * group-wide, and «哪条通道» is the question «最紧到哪一档» is a refinement
   * of — standing them next to each other above the role tabs is what makes
   * the second read as a refinement instead of an unrelated control two
   * sections away.
   */
  pdBody?: React.ReactNode;
  /** The selected pd mode's catalog entry. */
  mode?: PDMode;
  /** The selected mode's name, for the `custom` exclusions. */
  modeName?: string | null;
  /** Whether role scheduling should seed from legacy model-level selectors. */
  seedSchedulingFromModel?: boolean;
  previewPlan?: PDResolvedPlan;
  routerFamilies?: string[];
}

/**
 * The role tabs.
 *
 * ⚠️ Renders nothing when PD is off, and registers no Form.Item — which is what
 * keeps a role-less model byte-for-byte what it is today. rc-field-form builds
 * its submit value from *registered* fields, so an unregistered `roles` path
 * cannot reach the payload.
 */
const Roles: React.FC<RolesProps> = ({
  enabled,
  mode,
  modeName,
  pdBody,
  seedSchedulingFromModel = true,
  previewPlan,
  routerFamilies
}) => {
  const intl = useIntl();
  const form = Form.useFormInstance();
  // `preserve: true` is load-bearing, not defensive. Without it `useWatch`
  // reads `getFieldsValue()`, which returns only REGISTERED fields — and
  // `roles` is written with `setFieldValue`, registered by nothing but the
  // very tabs below. That is a cycle: the value stays invisible, the tabs
  // never render, so nothing ever registers it. `preserve` switches the read
  // to `getFieldsValue(true)`, the whole store.
  const roles: RoleFormItem[] =
    Form.useWatch('roles', { form, preserve: true }) ??
    form.getFieldValue('roles') ??
    [];
  const intent = Form.useWatch('disaggregation', { form, preserve: true });
  const previewRouter =
    previewPlan?.roles?.[RoleValueMap.KVConductor] ||
    previewPlan?.roles?.kv_conductor
      ? mindieMotorBackend
      : previewPlan?.router;
  React.useLayoutEffect(() => {
    const current = form.getFieldValue('roles');
    if (!enabled || !current?.length) return;
    const disaggregation = form.getFieldValue('disaggregation');
    let next = syncConductorRole(current, disaggregation, previewRouter);
    if (
      disaggregation?.topology === 'pd' &&
      next.some((role: RoleFormItem) => role.name === RoleValueMap.Encoder)
    ) {
      next = next.filter(
        (role: RoleFormItem) => role.name !== RoleValueMap.Encoder
      );
    }
    if (next !== current) form.setFieldValue('roles', next);
  }, [enabled, form, intent, previewRouter, roles]);
  const roleNames = RoleOrder.filter((name) =>
    roles.some((role) => role.name === name)
  );
  const firstRole = roleNames[0];
  const [active, setActive] = React.useState(firstRole);
  React.useLayoutEffect(() => setActive(firstRole), [firstRole]);

  // Seeding lives in the PD block's enable handler, not here: this component
  // only mounts when its panel is open, and a value that appears on expand is
  // a value that is missing from a submit that never expanded it.
  if (!enabled || !roles.length) {
    return null;
  }

  const isCustom = modeName === PD_MODE_CUSTOM;
  const cacheDisabledReason = isCustom
    ? intl.formatMessage({ id: 'models.form.roles.cache.custom.conflict' })
    : undefined;
  // Which roles have a validation error, so the user can see it without
  // switching tabs. `getFieldsError` on the role subtree rather than a watch:
  // the errors are not form values and do not move on every keystroke.
  const errorRoles = new Set(
    form
      .getFieldsError()
      .filter((item) => item.errors.length && item.name[0] === 'roles')
      .map((item) => {
        const index = Number(item.name[1]);
        return roles[index]?.name;
      })
      .filter(Boolean)
  );

  const items = roleNames.map((name) => {
    const role = roles.find((item) => item.name === name);
    return {
      value: name,
      label: intl.formatMessage({ id: RoleLabelMap[name] }),
      replicas: role?.replicas ?? 1,
      hasError: errorRoles.has(name)
    };
  });
  const activeRole = roleNames.includes(active) ? active : firstRole;

  return (
    <>
      {pdBody}
      <GatherLocality></GatherLocality>
      <RoleSegmented items={items} value={activeRole} onChange={setActive} />
      {/* Every role is rendered; the inactive ones are hidden rather than
          unmounted. The form is `preserve={false}`, so unmounting a role's
          fields deletes their values — switching tabs would quietly discard
          whatever the user had just typed into the previous one. Hidden is
          cheap here because a collapsed override group renders a summary line,
          not its sub-forms, so nothing fetches for a role nobody opened. */}
      {roles.map(
        (role, index) =>
          (isGPUDeploymentRole(role.name) ||
            role.name === RoleValueMap.Router ||
            role.name === RoleValueMap.KVConductor) && (
            <div
              key={role.name}
              style={{ display: role.name === activeRole ? undefined : 'none' }}
            >
              {role.name === RoleValueMap.Router ? (
                <RouterForm
                  index={index}
                  mode={previewPlan?.mode_spec ?? mode}
                  modeName={modeName}
                  resolved={previewPlan?.roles.router}
                  routerFamilies={routerFamilies}
                ></RouterForm>
              ) : role.name === RoleValueMap.KVConductor ? (
                <KVConductorForm
                  index={index}
                  resolved={
                    previewPlan?.roles[RoleValueMap.KVConductor] ??
                    previewPlan?.roles.kv_conductor
                  }
                />
              ) : (
                <RoleForm
                  mode={previewPlan?.mode_spec ?? mode}
                  role={role.name}
                  index={index}
                  cacheDisabledReason={cacheDisabledReason}
                  injection={
                    (previewPlan?.mode_spec ?? mode)?.roles?.[role.name]
                  }
                  seedSchedulingFromModel={seedSchedulingFromModel}
                  resolved={previewPlan?.roles[role.name]}
                  versionedDefaults={routerFamilies !== undefined}
                ></RoleForm>
              )}
              {role.name !== RoleValueMap.KVConductor && (
                <SchedulerValidationField roleIndex={index} />
              )}
            </div>
          )
      )}
    </>
  );
};

export default Roles;
