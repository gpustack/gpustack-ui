import PluginExtraFields from '@/components/plugin-extra-fields';
import { mindieMotorBackend } from '@/pages/backends/config/backend-kind';
import { isPluginFormField } from '@/plugins/deployments';
import { useIntl } from '@umijs/max';
import { Flex, Form, Segmented } from 'antd';
import { createStyles } from 'antd-style';
import React from 'react';
import type { PDResolvedPlan } from '../../apis/pd-deployments';
import {
  PD_MODE_CUSTOM,
  RoleLabelMap,
  RoleOrder,
  RoleValueMap
} from '../../config';
import { useFormContext } from '../../config/form-context';
import { PDMode, RoleFormItem } from '../../config/types';
import { isGPUDeploymentRole } from '../../utils/pd-role-backends';
import GatherLocality from '../gather-locality';
import SchedulerValidationField from '../scheduler-validation-field';
import KVConductorForm from './kv-conductor-form';
import { RoleSection } from './override-section';
import RoleForm from './role-form';
import RouterForm from './router-form';
import { syncConductorRole } from './transform';

const useStyles = createStyles(({ css }) => ({
  count: css`
    padding: 0 5px;
    border-radius: 4px;
    background-color: var(--ant-color-fill-tertiary);
    font-size: 12px;
    line-height: 18px;
    white-space: nowrap;
    color: var(--ant-color-text-tertiary);
  `,
  errorDot: css`
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background-color: var(--ant-color-error);
  `
}));

export interface RolesHandle {
  /** Opens the first role tab that one of these fields belongs to. */
  revealError: (errorFields: { name: (string | number)[] }[]) => void;
}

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
const Roles = React.forwardRef<RolesHandle, RolesProps>(
  (
    {
      enabled,
      mode,
      modeName,
      pdBody,
      seedSchedulingFromModel = true,
      previewPlan,
      routerFamilies
    },
    ref
  ) => {
    const intl = useIntl();
    const { action, realAction } = useFormContext();
    const { styles } = useStyles();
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

    // A plugin keeps its per-role fields under its own root, keyed by role name.
    const roleOfField = (path: (string | number)[]) => {
      if (path[0] === 'roles') return roles[Number(path[1])]?.name;
      return isPluginFormField(path[0])
        ? roleNames.find((name) => path.includes(name))
        : undefined;
    };

    React.useImperativeHandle(ref, () => ({
      revealError: (errorFields) => {
        const names = errorFields.map((item) => roleOfField(item.name));
        const first = roleNames.find((name) => names.includes(name));
        if (first) setActive(first);
      }
    }));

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
    const hasError = (name: string) =>
      form
        .getFieldsError()
        .some((item) => item.errors.length && roleOfField(item.name) === name);

    const options = roleNames.map((name) => {
      const role = roles.find((item) => item.name === name);
      const label = intl.formatMessage({ id: RoleLabelMap[name] });
      return {
        value: name,
        // The count rides the tab as a «×N» tag rather than a bare number:
        // "which role is how big" is the first thing a reader of a PD form
        // wants and it should not need a click, but «Prefill 1» read as an
        // index — «Prefill ×1» reads as a quantity.
        /* 🔴 The error marker is a dot we draw, not `Badge dot`.
         Badge positions its dot against its child's box, and the child stopped
         being a plain string when the count became a tag — so the dot landed
         above the tab's centre, floating between the label and the count with
         nothing under it. An inline dot after the count sits where the eye
         already is. */
        label: (
          <Flex align="center" justify="center" gap="2px 6px" wrap>
            <span>{label}</span>
            <PluginExtraFields
              name="PDRoleReplicaCount"
              context={{ role: name, className: styles.count }}
              fallback={
                <span
                  className={styles.count}
                >{`×${role?.replicas ?? 1}`}</span>
              }
            />
            {/* A correction in a field of a plugin does not change `roles`, so
              the mark follows every change of the form. */}
            <Form.Item noStyle shouldUpdate>
              {() =>
                hasError(name) ? <span className={styles.errorDot} /> : null
              }
            </Form.Item>
          </Flex>
        )
      };
    });
    const activeRole = roleNames.includes(active) ? active : firstRole;

    return (
      <>
        {/* Above the role picker, and outside every role card, because their
          subject is a *pair* rather than a workload. Every other scheduling
          control here answers "where does THIS go"; these answer "which
          channel, and how far apart may THESE be", which belongs to no single
          role — the card below is badged "this role only" and a group-wide
          control inside it would contradict its own label, besides showing
          four copies of one model-level value that all move together.

          Kept in this tab rather than back in the PD block so scheduling
          stays one topic in one place, and read before the per-role panels
          because that is the order the decisions happen in: how close they
          must be, then where each one goes.

          🔴 No «组级设置» card around them any more. Both fields draw the
          standard field frame themselves, so the card was a third border
          around two already-bordered controls — and its title plus «对所有角色
          生效» said in two lines what their position above the role tabs
          already says. The two fields are the group level; nothing else is up
          here for them to be distinguished from. */}
        {pdBody}
        {/* 🔴 No wrapper, and no label of its own. It used to have both — a
          `LabelInfo` reading «拓扑亲和性» above a nested box — which put two
          labels on one field: the section's, and then the select's own
          floating one inside the border. The result read as a field inside a
          field, and sat beside «传输方案» looking like a different kind of
          control when it is the same kind.

          The select carries «拓扑亲和性» as its own floating label now, so the
          two group-level fields are structurally identical. */}
        <GatherLocality></GatherLocality>
        <PluginExtraFields
          name="PDGroupScalingSection"
          context={{ action, realAction, Section: RoleSection }}
        />
        <Segmented
          block
          value={activeRole}
          onChange={setActive}
          options={options}
          styles={{
            label: {
              alignContent: 'center',
              height: '100%',
              lineHeight: 'var(--ant-line-height)',
              padding: 'var(--ant-padding-xxs)',
              whiteSpace: 'normal',
              overflowWrap: 'anywhere'
            }
          }}
          style={{ marginBottom: 12 }}
        />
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
                style={{
                  display: role.name === activeRole ? undefined : 'none'
                }}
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
  }
);

Roles.displayName = 'Roles';

export default Roles;
