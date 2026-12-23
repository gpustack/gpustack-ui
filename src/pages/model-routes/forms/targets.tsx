import { PageAction } from '@/config';
import { modelCategoriesMap } from '@/pages/llmodels/config';
import { isDecisionServiceType } from '@/pages/maas-provider/config/providers';
import {
  EditOutlined,
  MinusCircleOutlined,
  MoreOutlined,
  PlusOutlined,
  QuestionCircleOutlined
} from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import {
  Button,
  Dropdown,
  Flex,
  Form,
  InputNumber,
  Table,
  Tooltip,
  Typography
} from 'antd';
import { createStyles } from 'antd-style';
import type { ColumnsType } from 'antd/es/table';
import _ from 'lodash';
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState
} from 'react';
import ReselectionBudgetField from '../components/reselection-budget-field';
import TargetActionDialog, {
  type TargetAction
} from '../components/target-action';
import {
  TargetModel,
  TargetModelPicker,
  targetDetails
} from '../components/target-model';
import { LB_FORM_MODE } from '../config';
import { useFormContext } from '../config/form-context';
import type {
  FormData,
  LbGroupFormItem,
  RouteTargetFormItem
} from '../config/types';
import useTargetSourceModels from '../hooks/use-target-source-models';
import { targetTableLayout } from '../services/target-layout';
import {
  fallbackCodeLabel,
  fallbackStatusCodes,
  findFallbackRow
} from '../utils/fallback-target';
import { isCatchAllGroup } from '../utils/lb-groups';
import {
  orderedTargets,
  sourcePath,
  swapRoles,
  targetLabels,
  targetRowKey,
  type SourcePath
} from '../utils/target-roles';

const useStyles = createStyles(({ css }) => ({
  action: css`
    color: var(--ant-color-text-tertiary);
    &:hover {
      color: var(--ant-color-primary);
    }
  `,
  table: css`
    --seal-table-row-min-height: 52px;
    .ant-table-tbody > .ant-table-row > td {
      padding-block: var(--ant-padding-xxs) !important;
    }
    .ant-table-cell > .ant-flex {
      min-width: 0;
    }
  `,
  cell: css`
    min-width: 0;
    flex: 1;
    > :first-child {
      min-width: 0;
      flex: 1;
    }

    .seal-cascader-wrapper-small .ant-select-placeholder {
      transform: translateY(-50%);
    }

    /* The model menu floats outside the table, leaving the field exposed. */
    .seal-select-wrapper.dropdown-visible
      .__wrapper__
      .ant-cascader.ant-select.ant-select-outlined {
      border-radius: var(--ant-border-radius);
      border-bottom: 1px solid var(--ant-input-active-border-color) !important;
      &::before {
        display: none;
      }
    }
  `,
  number: css`
    cursor: pointer;
    background: none;
    border: 0;
    color: inherit;
    font: inherit;
    text-align: start;
    padding: 0;
  `,
  hint: css`
    font-size: var(--ant-font-size-sm);
    color: var(--ant-color-text-secondary);
  `
}));

type Target = RouteTargetFormItem;
type Row = ReturnType<typeof orderedTargets>[number];
type Pointer = { value: SourcePath; id?: number; rowKey?: number };
type Props = {
  onTargetLabelsChange?: (
    labels: string[],
    ready?: (boolean | undefined)[]
  ) => void;
};

// A form registration must not forward its value to a DOM element.
const Field = ({ children }: { children?: React.ReactNode }) => <>{children}</>;

function useConfiguredTargets() {
  const form = Form.useFormInstance<FormData>();
  const targets: Target[] =
    Form.useWatch('targets', { form, preserve: true }) || [];
  const pointer = Form.useWatch('fallback_target', { form, preserve: true });
  return { targets, backup: findFallbackRow(pointer, targets) };
}

export function TargetSummary() {
  const intl = useIntl();
  const { targets, backup } = useConfiguredTargets();
  const count = targets.filter(
    (row) => row !== backup && sourcePath(row).length
  ).length;
  return (
    <Typography.Text type="secondary" style={{ fontWeight: 400 }}>
      · {intl.formatMessage({ id: 'routes.observe.primary' })} {count}
      {' · '}
      {intl.formatMessage({ id: 'routes.form.target.fallback' })}{' '}
      {backup && sourcePath(backup).length ? 1 : 0}
    </Typography.Text>
  );
}

export function TargetActions({ onAdd }: { onAdd: (backup: boolean) => void }) {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });
  const { backup } = useConfiguredTargets();
  return (
    <Flex align="center" gap="small" wrap>
      <Button
        type="link"
        size="small"
        icon={<PlusOutlined />}
        data-field="targets_add"
        onClick={() => onAdd(false)}
      >
        {t('routes.form.target.addPrimary')}
      </Button>
      {!backup && (
        <Button
          type="link"
          size="small"
          icon={<PlusOutlined />}
          data-field="targets_add_backup"
          onClick={() => onAdd(true)}
        >
          {t('routes.form.target.addBackup')}
        </Button>
      )}
    </Flex>
  );
}

const TargetsForm = forwardRef<unknown, Props>(
  ({ onTargetLabelsChange }, ref) => {
    const { onFallbackChange, action, realAction } = useFormContext();
    const intl = useIntl();
    const t = (id: string) => intl.formatMessage({ id });
    const { styles } = useStyles();
    const form = Form.useFormInstance<FormData>();
    const targets: Target[] = Form.useWatch('targets', form) || [];
    const pointer = Form.useWatch('fallback_target', form);
    const rules = (Form.useWatch(['plugins', 'lb', 'groups'], {
      form,
      preserve: true
    }) || []) as LbGroupFormItem[];
    const weighted =
      Form.useWatch('lb_policy_mode', form) !== LB_FORM_MODE.policy;
    const { sourceModels, fetchSourceModels } = useTargetSourceModels();
    const categories = Form.useWatch('categories', form);
    const sources = categories?.includes(modelCategoriesMap.decision)
      ? sourceModels
      : sourceModels.filter(
          (item) => !isDecisionServiceType(item.providerType)
        );
    const rowKey = useRef(0);
    const initialBackup = useRef<Pointer>({ value: [] });
    const [dialog, setDialog] = useState<TargetAction | null>(null);
    const [editing, setEditing] = useState<{
      cell: string;
      version: number;
    } | null>(null);
    const edit = (cell: string) =>
      setEditing((prev) => ({
        cell,
        version: (prev?.version ?? 0) + 1
      }));
    const [invalid, setInvalid] = useState(false);
    const targetList = (): Target[] => form.getFieldValue('targets') || [];
    const backup = findFallbackRow(pointer, targets);
    const rows = orderedTargets(targets, pointer);
    const primaryCount = rows.filter(
      (row) => !row.backup && sourcePath(row.target).length
    ).length;
    const details = targets.map((target) => targetDetails(target, sources));
    const labels = targetLabels(targets, details);
    const ready = details.map((item) => item.ready);
    const lastLabels = useRef<{
      labels: string[];
      ready: (boolean | undefined)[];
    }>();
    const layout = targetTableLayout(weighted);

    function primaryGroups() {
      const groups: LbGroupFormItem[] =
        form.getFieldValue(['plugins', 'lb', 'groups']) || [];
      const last = groups.at(-1);
      return last && isCatchAllGroup(last) ? [last.name] : undefined;
    }

    function newTarget(standby: boolean): Target {
      return {
        rowKey: rowKey.current++,
        weight: standby ? 0 : 100,
        ...(standby ? {} : { groups: primaryGroups() })
      };
    }

    useEffect(() => {
      fetchSourceModels();
    }, []);
    useEffect(() => {
      if (
        action !== PageAction.CREATE ||
        realAction === 'register' ||
        targetList().length
      )
        return;
      form.setFieldValue('targets', [newTarget(false)]);
    }, [action, realAction]);

    // Both the async catalog and external rule edits can change this projection.
    // Keep it in form order, independent of the table's role-based ordering.
    useEffect(() => {
      if (
        !onTargetLabelsChange ||
        _.isEqual(lastLabels.current, { labels, ready })
      )
        return;
      lastLabels.current = { labels, ready };
      onTargetLabelsChange(labels, ready);
    }, [labels, ready, onTargetLabelsChange]);

    function validate() {
      form.validateFields(['targets']).catch(() => {});
    }

    function handleLbModeChange(mode: string) {
      const current = targetList();
      const fallback = findFallbackRow(
        form.getFieldValue('fallback_target'),
        current
      );
      const next = current.map((target) =>
        target !== fallback &&
        mode === LB_FORM_MODE.weighted &&
        (target.weight ?? 0) <= 0
          ? { ...target, weight: 100 }
          : target
      );
      form.setFieldsValue({ lb_policy_mode: mode, targets: next });
      if (invalid) validate();
    }

    useImperativeHandle(ref, () => ({
      addTarget,
      handleLbModeChange,
      initFallbackValues: (value: Pointer) => {
        initialBackup.current = value;
      },
      resetFallbackValues: () => {
        initialBackup.current = { value: [] };
        setDialog(null);
        setEditing(null);
        setInvalid(false);
      },
      initDataList: () => {
        // Provider registration supplies rows without a server identity.
        const current = targetList();
        if (current.some((item) => item.id == null && item.rowKey == null)) {
          form.setFieldValue(
            'targets',
            current.map((item) =>
              item.id == null && item.rowKey == null
                ? { ...item, rowKey: rowKey.current++ }
                : item
            )
          );
        }
      },
      getTargetLabels: () => {
        const current = targetList();
        return targetLabels(
          current,
          current.map((row) => targetDetails(row, sources))
        );
      },
      getTargetModelNames: () => {
        const current = targetList();
        const fallback = findFallbackRow(
          form.getFieldValue('fallback_target'),
          current
        );
        return _.uniq(
          current
            .filter((row) => row !== fallback)
            .map((row) => targetDetails(row, sources).name)
            .filter(Boolean)
        );
      }
    }));

    function changeBackup(target?: Target) {
      // Replace rather than deep merge so a draft row cannot retain a saved ID.
      const next = target
        ? _.pick(target, [
            'id',
            'rowKey',
            'model_id',
            'provider_id',
            'overridden_model_name'
          ])
        : null;
      form.setFieldValue('fallback_target', next);
      if (action === PageAction.EDIT && (!next || sourcePath(next).length)) {
        const initial = initialBackup.current;
        onFallbackChange?.(
          !_.isEqual(initial.value, sourcePath(next)) ||
            initial.id !== next?.id ||
            initial.rowKey !== next?.rowKey
        );
      }
    }

    function updateRow(row: Row, patch: Target) {
      const next = [...targetList()];
      const current = next[row.index];
      // A rule can be edited while the new row is still empty.
      const firstPick =
        !row.backup && !sourcePath(current).length && 'model_id' in patch;
      next[row.index] = {
        ...current,
        ...patch,
        ...(firstPick ? { groups: primaryGroups() } : {})
      };
      form.setFieldValue('targets', next);
      if (row.backup && 'model_id' in patch) changeBackup(next[row.index]);
      if (invalid || 'weight' in patch) validate();
    }

    function addTarget(standby: boolean) {
      const current = targetList();
      const fallback = findFallbackRow(
        form.getFieldValue('fallback_target'),
        current
      );
      const pending = standby
        ? fallback
        : current.find(
            (row) =>
              row !== fallback && row.id == null && !sourcePath(row).length
          );
      if (pending && sourcePath(pending).length) return;
      const row = pending ?? newTarget(standby);
      if (!pending) {
        form.setFieldValue('targets', [...current, row]);
        if (standby) changeBackup(row);
      }
      const index = pending ? current.indexOf(pending) : current.length;
      edit(targetRowKey(row, index) + '-model');
    }

    function removeTarget(index: number) {
      const current = targetList();
      const fallback = findFallbackRow(
        form.getFieldValue('fallback_target'),
        current
      );
      if (current[index] === fallback) changeBackup();
      form.setFieldValue(
        'targets',
        current.filter((_, i) => i !== index)
      );
      setEditing(null);
      if (invalid) validate();
    }

    function confirm() {
      if (!dialog) return;
      if (dialog.kind === 'remove') {
        removeTarget(dialog.index);
      } else {
        const current = targetList();
        const fallback = findFallbackRow(
          form.getFieldValue('fallback_target'),
          current
        );
        const next = swapRoles(
          current,
          current[dialog.index],
          fallback,
          weighted
        );
        form.setFieldValue('targets', next.targets);
        changeBackup(next.backup);
        setEditing(null);
        if (invalid) validate();
      }
      setDialog(null);
    }

    function cell(
      row: Row,
      field: 'model' | 'weight' | 'max_running_requests'
    ) {
      const { target, index } = row;
      const key = row.key + '-' + field;
      const empty = !sourcePath(target).length;
      const active = editing?.cell === key;
      const open = active || (field === 'model' && empty);
      const start = () => edit(key);
      const stop = () => setEditing(null);
      const title =
        t('common.button.edit') +
        ' ' +
        t(
          'routes.form.target.' +
            (field === 'max_running_requests' ? 'maxRunningRequests' : field)
        ) +
        ' ' +
        labels[index];
      const invalidWeight =
        invalid && field === 'weight' && !(Number(target.weight) > 0);
      return (
        <Flex
          className={styles.cell}
          gap={4}
          align="center"
          onKeyDown={(e) => {
            if (e.key === 'Escape') stop();
          }}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) stop();
          }}
        >
          {open ? (
            field === 'model' ? (
              <TargetModelPicker
                key={active ? editing.version : 0}
                sources={sources}
                current={target}
                targets={targets}
                editing={active}
                onPick={(source) => {
                  updateRow(row, source);
                  stop();
                }}
              />
            ) : (
              <Form.Item noStyle validateStatus="">
                <InputNumber
                  autoFocus
                  min={1}
                  precision={0}
                  controls={false}
                  aria-label={title}
                  style={{
                    width: '100%',
                    height: 'var(--ant-control-height-lg)',
                    fontSize: 'var(--ant-font-size)'
                  }}
                  value={target[field] ?? null}
                  onPressEnter={stop}
                  onChange={(next) => updateRow(row, { [field]: next ?? null })}
                />
              </Form.Item>
            )
          ) : (
            <>
              {field === 'model' ? (
                <TargetModel
                  target={target}
                  details={details[index]}
                  className={styles.action}
                  onEdit={start}
                />
              ) : (
                <button
                  type="button"
                  className={styles.number}
                  style={
                    invalidWeight
                      ? { color: 'var(--ant-color-error)' }
                      : undefined
                  }
                  onClick={start}
                >
                  {target[field] ??
                    (field === 'weight'
                      ? '—'
                      : t('routes.form.target.unlimited'))}
                </button>
              )}
              <Button
                size="small"
                type="text"
                className={styles.action}
                aria-label={title}
                title={title}
                icon={<EditOutlined />}
                onClick={start}
              />
            </>
          )}
        </Flex>
      );
    }

    const header = (label: string, tips: string) => (
      <Flex align="center" gap={4}>
        {t(label)}
        <Tooltip title={t(tips)}>
          <QuestionCircleOutlined className={styles.hint} />
        </Tooltip>
      </Flex>
    );
    const columns: ColumnsType<Row> = [
      {
        title: t('common.table.type'),
        key: 'role',
        width: intl.locale?.startsWith('ru')
          ? 136
          : intl.locale?.startsWith('ja')
            ? 108
            : 92,
        render: (_, row) =>
          t(
            row.backup
              ? 'routes.form.target.fallback'
              : 'routes.observe.primary'
          )
      },
      {
        title: t('routes.form.target.model'),
        key: 'model',
        render: (_, row) => cell(row, 'model')
      },
      ...(weighted
        ? [
            {
              key: 'weight',
              width: layout.weight,
              title: header(
                'routes.lb.routeBy.weight',
                'routes.form.weight.tips'
              ),
              render: (_: unknown, row: Row) =>
                row.backup ? (
                  <span className={styles.hint}>—</span>
                ) : (
                  cell(row, 'weight')
                )
            }
          ]
        : []),
      {
        key: 'limit',
        width: layout.maxInflight,
        title: header(
          'routes.form.target.maxRunningRequests',
          'routes.form.target.maxRunningRequests.tips'
        ),
        render: (_, row) => cell(row, 'max_running_requests')
      },
      {
        key: 'actions',
        width: layout.actions,
        render: (_, row) => {
          const empty = !sourcePath(row.target).length;
          const last = !row.backup && primaryCount <= (empty ? 0 : 1);
          const name = labels[row.index];
          const roleAction = t(
            backup
              ? 'routes.form.target.swap'
              : 'routes.form.target.setFallback'
          );
          const remove = t('routes.form.target.remove');
          return (
            <Flex justify="end" align="center">
              {!row.backup && !empty && (
                <Dropdown
                  trigger={['click']}
                  menu={{
                    items: [
                      {
                        key: 'switch',
                        label: roleAction,
                        disabled: backup ? !sourcePath(backup).length : last
                      }
                    ],
                    onClick: () =>
                      setDialog({ kind: 'switch', index: row.index })
                  }}
                >
                  <Button
                    size="small"
                    type="text"
                    icon={<MoreOutlined />}
                    aria-label={name + ' ' + t('common.button.more')}
                  />
                </Dropdown>
              )}
              <Button
                size="small"
                type="text"
                icon={<MinusCircleOutlined />}
                title={last ? t('routes.form.target.lastPrimary') : remove}
                aria-label={remove + ' ' + name}
                disabled={last}
                onClick={() =>
                  empty
                    ? removeTarget(row.index)
                    : setDialog({ kind: 'remove', index: row.index })
                }
              />
            </Flex>
          );
        }
      }
    ];

    return (
      <>
        <Form.Item name="fallback_target" hidden noStyle>
          <Field />
        </Form.Item>
        <Form.Item
          name="targets"
          style={{ marginBottom: 0 }}
          trigger=""
          rules={[
            {
              validator(_, value: Target[] = []) {
                const standby = findFallbackRow(
                  form.getFieldValue('fallback_target'),
                  value
                );
                const missing =
                  !value.length || value.some((row) => !sourcePath(row).length);
                const badWeight =
                  form.getFieldValue('lb_policy_mode') !==
                    LB_FORM_MODE.policy &&
                  value.some(
                    (target) =>
                      target !== standby &&
                      (!Number.isInteger(target.weight) ||
                        !(Number(target.weight) > 0))
                  );
                setInvalid(missing || badWeight);
                if (missing)
                  return Promise.reject(t('providers.form.rules.model'));
                if (badWeight)
                  return Promise.reject(t('routes.lb.weight.mixed'));
                return Promise.resolve();
              }
            }
          ]}
        >
          <Field>
            <Table<Row>
              size="small"
              pagination={false}
              tableLayout="fixed"
              className={styles.table}
              scroll={{ x: layout.minWidth }}
              rowKey="key"
              dataSource={rows}
              columns={columns}
            />
            <ReselectionBudgetField
              creating={action === PageAction.CREATE}
              backupCodes={
                backup
                  ? fallbackCodeLabel(
                      intl.locale,
                      fallbackStatusCodes(backup, pointer)
                    )
                  : undefined
              }
              external={backup?.provider_id != null}
            />
          </Field>
        </Form.Item>
        {dialog && (
          <TargetActionDialog
            action={dialog}
            targets={targets}
            backup={backup}
            labels={labels}
            rules={rules}
            weighted={weighted}
            onConfirm={confirm}
            onCancel={() => setDialog(null)}
          />
        )}
      </>
    );
  }
);
export default TargetsForm;
