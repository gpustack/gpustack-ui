// Turn model and role diffs into review rows without changing the proposed payload.

import { roleLabel } from '@/pages/llmodels/components/pd/role-status';
import { useIntl } from '@umijs/max';
import type { ReactNode } from 'react';
import styles from './action-card.module.less';
import { displayConfig, redactActionConfig } from './action-edit';
import {
  ActionCode,
  actionRoles,
  asRecord,
  ParameterLines,
  summarizeGpu
} from './action-summary';
import type { ModelAction } from './api';

const labels: Record<string, string> = {
  backend: 'models.form.backend',
  backend_version: 'models.form.backendVersion',
  backend_parameters: 'models.form.backend_parameters',
  description: 'common.table.description',
  replicas: 'models.form.replicas',
  ready_replicas: 'assistant.action.ready',
  image_name: 'assistant.action.image',
  run_command: 'assistant.action.runCommand',
  resources: 'models.form.roles.resources',
  roles: 'models.form.roles',
  env: 'models.form.env',
  env_mode: 'models.form.roles.env.mode',
  gpu_selector: 'models.form.gpuselector',
  gpu_type_selector: 'models.form.gpuType',
  scaling_schedule: 'models.form.scaling',
  gather: 'models.form.gather.title',
  speculative_config: 'models.form.speculativeDecoding',
  lora_list: 'models.form.lora.label'
};

const render = (field: string, value: unknown) =>
  value == null || value === ''
    ? '–'
    : typeof value === 'object'
      ? displayConfig({ [field]: value })
      : String(redactActionConfig({ [field]: value })[field]);

type Change = {
  key: string;
  label: string;
  before?: ReactNode;
  after?: ReactNode;
  note?: ReactNode;
};

export function ActionChanges({ rows }: { rows: Change[] }) {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });
  if (!rows.length) return null;
  return (
    <div className={styles.changes}>
      <table aria-label={t('assistant.action.fields')}>
        <thead>
          <tr>
            <th scope="col">{t('assistant.action.field')}</th>
            <th scope="col">{t('assistant.action.before')}</th>
            <th scope="col">{t('assistant.action.after')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ key, label, before, after, note }) => (
            <tr key={key}>
              <th scope="row">{label}</th>
              {note ? (
                <td colSpan={2}>{note}</td>
              ) : (
                <>
                  <td className={styles.before}>{before}</td>
                  <td className={styles.after}>{after}</td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function modelActionChanges(
  action: ModelAction,
  intl: ReturnType<typeof useIntl>
) {
  const t = (id: string) => intl.formatMessage({ id });
  const label = (field: string) => (labels[field] ? t(labels[field]) : field);
  const paramChanges = action.parameter_changes;
  const summary: Change[] = [];
  const advanced: Change[] = [];
  const advancedFields = new Set<string>();
  let parameterRowsChanged = false;
  const appendEnvChange = (role?: string, keys?: string[]) => {
    summary.push({
      key: role ? `${role}:env` : 'env',
      label: role ? `${roleLabel(intl, role)} · ${label('env')}` : label('env'),
      note: [t('assistant.action.envValuesChanged'), keys?.join(', ')]
        .filter(Boolean)
        .join(' · ')
    });
  };
  const appendChange = (
    field: string,
    before: unknown,
    after: unknown,
    role?: string
  ) => {
    const display = (value: unknown) =>
      field === 'env_mode' && (value === 'merge' || value === 'replace')
        ? t(`models.form.roles.env.${value}`)
        : render(field, value);
    const original = display(before);
    const proposed = display(after);
    if (field === 'backend_parameters' && paramChanges) {
      if (original !== proposed) parameterRowsChanged = true;
      return;
    }
    if (field === 'env') {
      // Older cards only provide masked before/after values.
      if (
        !action.env_changes &&
        (original !== proposed ||
          (!role && action.changed_fields.includes('env')))
      ) {
        appendEnvChange(role);
      }
      return;
    }
    if (
      original === proposed &&
      !(
        field === 'run_command' &&
        (before !== after || (!role && action.changed_fields.includes(field)))
      )
    )
      return;
    const title = role
      ? `${roleLabel(intl, role)} · ${label(field)}`
      : label(field);
    const key = role ? `${role}:${field}` : field;
    if (field === 'backend_parameters') {
      const parameters = (value: unknown) => {
        const lines = Array.isArray(value)
          ? value.filter((entry): entry is string => typeof entry === 'string')
          : [];
        return lines.length ? <ParameterLines parameters={lines} /> : '–';
      };
      summary.push({
        key,
        label: title,
        before: parameters(before),
        after: parameters(after)
      });
      return;
    }
    const technical =
      field === 'run_command' ||
      (before != null && typeof before === 'object') ||
      (after != null && typeof after === 'object');
    if (!technical) {
      summary.push({ key, label: title, before: original, after: proposed });
      return;
    }
    const technicalValue = (value: unknown, text: string) => {
      if (text === '–') return text;
      return (
        <ActionCode label={title}>
          {field === 'run_command'
            ? '••••••'
            : typeof value === 'object'
              ? displayConfig({ [field]: value }, 2)
              : text}
        </ActionCode>
      );
    };
    advanced.push({
      key,
      label: title,
      before: technicalValue(before, original),
      after: technicalValue(after, proposed)
    });
    if (field === 'gpu_selector' || field === 'gpu_type_selector') {
      const oldGpu = summarizeGpu({ [field]: before }, intl);
      const newGpu = summarizeGpu({ [field]: after }, intl);
      if (oldGpu !== newGpu) {
        summary.push({
          key,
          label: title,
          before: oldGpu || '–',
          after: newGpu || '–'
        });
        return;
      }
    }
    advancedFields.add(title);
  };

  for (const field of Object.keys(action.after)) {
    if (field !== 'roles')
      appendChange(field, action.before[field], action.after[field]);
  }
  if (Object.hasOwn(action.after, 'roles')) {
    const original = new Map(
      actionRoles(action.before.roles).map((role) => [
        role.name,
        asRecord(role)
      ])
    );
    const proposed = new Map(
      actionRoles(action.after.roles).map((role) => [role.name, asRecord(role)])
    );
    for (const name of new Set([...original.keys(), ...proposed.keys()])) {
      const before = original.get(name);
      const after = proposed.get(name);
      if (!before || !after) {
        const role = roleLabel(intl, name);
        summary.push({
          key: name,
          label: label('roles'),
          before: before ? role : '–',
          after: after ? role : '–'
        });
      }
      for (const field of new Set([
        ...Object.keys(before ?? {}),
        ...Object.keys(after ?? {})
      ])) {
        if (field === 'name') continue;
        appendChange(field, before?.[field], after?.[field], name);
      }
    }
  }

  // A role can inherit changed values without a roles field in the patch.
  for (const { role, keys } of action.env_changes ?? []) {
    appendEnvChange(role ?? undefined, keys);
  }

  if (paramChanges) {
    for (const change of paramChanges) {
      const title = change.role
        ? `${roleLabel(intl, change.role)} · ${label('backend_parameters')}`
        : label('backend_parameters');
      summary.push({
        key: (change.role ?? '') + ':' + change.flag,
        label: title,
        before: change.before.length ? (
          <ParameterLines parameters={change.before} />
        ) : (
          '–'
        ),
        after: change.after.length ? (
          <ParameterLines parameters={change.after} />
        ) : (
          '–'
        )
      });
    }
    if (
      !paramChanges.length &&
      !summary.length &&
      !advanced.length &&
      parameterRowsChanged
    ) {
      summary.push({
        key: 'parameter-format',
        label: label('backend_parameters'),
        note: t('assistant.action.parameterFormatUpdated')
      });
    }
  }

  if (
    !summary.length &&
    !advanced.length &&
    action.changed_fields.includes('roles')
  ) {
    summary.push({
      key: 'roles',
      label: label('roles'),
      note: t('assistant.action.roleConfigChanged')
    });
  }
  if (action.plan_changed) {
    summary.push({
      key: 'pd-plan',
      label: t('models.revisions.pd.targetPlan'),
      note: t('models.revisions.pd.planChanged')
    });
  }

  const current = ['replicas', 'ready_replicas']
    .filter(
      (field) =>
        Object.hasOwn(action.before, field) &&
        !summary.some((row) => row.key === field)
    )
    .map((field) => ({
      label: label(field),
      value: render(field, action.before[field])
    }));
  return { summary, advanced, advancedFields: [...advancedFields], current };
}
