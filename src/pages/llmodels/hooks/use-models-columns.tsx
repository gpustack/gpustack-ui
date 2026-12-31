// columns.ts
import { systemConfigAtom } from '@/atoms/system';
import PluginExtraFields from '@/components/plugin-extra-fields';
import { OPENAI_COMPATIBLE, tableSorter } from '@/config/settings';
import {
  canOpenDeploymentInPlayground,
  getDeploymentsPlugin,
  hasPluginComponent,
  withPluginActions
} from '@/plugins/deployments';
import { usePluginListColumns } from '@/plugins/list-extra-columns';
import {
  HistoryOutlined,
  QuestionCircleOutlined,
  WarningOutlined
} from '@ant-design/icons';
import {
  AutoTooltip,
  DropdownButtons,
  GrafanaIcon,
  IconFont,
  icons,
  StatusDot,
  type TableColumnProps
} from '@gpustack/core-ui';
import { Link, useIntl } from '@umijs/max';
import { Flex, Tooltip } from 'antd';
import { createStyles } from 'antd-style';
import dayjs from 'dayjs';
import { useAtomValue } from 'jotai';
import _ from 'lodash';
import { useCallback, useMemo, type CSSProperties } from 'react';
import ModelTag from '../../_components/model-tag';
import { MarkerReasons, markerTexts } from '../components/pd/pd-markers';
import PDReplicasCell from '../components/pd/pd-replicas-cell';
import { canSaveRecipeRoles } from '../components/recipe-management/pd-options';
import {
  isModelServable,
  isPDModel,
  modelCategoriesMap,
  modelReplicaCounts,
  modelSourceMap
} from '../config';
import { generateSource } from '../config/button-actions';
import { ListItem, RoleSpec } from '../config/types';
import { backendOptionsMap } from '../constants/backend-parameters';
import {
  canPauseDeployment,
  canResumeDeployment,
  getStopLabel,
  isSchedulePaused,
  isWaitingForSchedule
} from '../utils/deployment-lifecycle';
import { getDeploymentStatus } from '../utils/deployment-status';
import { selectPrimaryActiveRouteTarget } from '../utils/model-routes';

interface ActionItem {
  label: string;
  key: string;
  icon: React.ReactNode;
  props?: {
    danger?: boolean;
    disabled?: boolean;
  };
}

const useStyles = createStyles(({ css }) => ({
  modelDetailLink: css`
    color: var(--ant-color-link);

    &:hover {
      color: var(--ant-color-link-hover);
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    &:focus-visible {
      outline: 2px solid var(--ant-color-primary);
      outline-offset: 2px;
      border-radius: var(--ant-border-radius-xs);
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  `,
  // Suppressing the column's own inline editor on one row only.
  //
  // core-ui's editable cell renders its pencil as the *next sibling* of
  // whatever the column's `render` returned, and `editable` is a column-level
  // prop with no per-row form — so `render` is the only per-row hook there is.
  // A PD row takes the pencil away because that editor is a single number and
  // a group's size is a shape: `PDReplicasCell` puts its own editor, one input
  // per role, behind a click on the cell. A deleting row also suppresses it so
  // users cannot open an invalid replica input on a deployment being removed.
  // Every other row is untouched, which is what keeps a role-less model's
  // replica cell exactly what it is today.
  hideInlineEditor: css`
    & + span {
      display: none;
    }
  `
}));

/**
 * The replica cell's own line: the deployment's state as a dot, and the counts
 * as the dot's text.
 *
 * 🔴 A `StatusTag` here renders the state as a worded pill («运行中»), and in a
 * cell whose whole content is «9 / 9» that word is the same fact twice —
 * «ready equals total» already says running. Worse, the pill is the widest
 * thing in a narrow column, so it pushes the numbers it describes off to the
 * side. The dot carries the one thing the numbers cannot: the deployment's own
 * state, as a colour, with the reason on hover when there is one.
 *
 * 🔑 `lineHeight` because `StatusDot` sets `1` and this line sits among the
 * table's 22px text; `flexShrink` because its label truncates by default and a
 * count is not a thing to ellipsize.
 */
const REPLICA_LINE: CSSProperties = {
  flexShrink: 0,
  gap: 8,
  lineHeight: '22px'
};

// 🔴 An «xPyD» tag used to be built here — first beside the name, then beside
// the group total in the replica cell. It is gone because the cell now prints
// one line per role: the desired counts running down that block ARE the 1P3D,
// and a badge repeating them would state the shape twice on one row.

const ActionList: ActionItem[] = [
  {
    label: 'common.button.edit',
    key: 'edit',
    icon: icons.EditOutlined
  },
  {
    label: 'models.openinplayground',
    key: 'chat',
    icon: icons.ExperimentOutlined
  },
  {
    label: 'resources.metrics.details',
    key: 'metrics',
    icon: (
      <span className="flex-center">
        <GrafanaIcon style={{ width: 14, height: 14 }}></GrafanaIcon>
      </span>
    )
  },
  {
    label: 'models.table.instance.benchmark',
    key: 'benchmark',
    icon: <IconFont type="icon-speed" />
  },
  {
    label: 'common.button.start',
    key: 'start',
    icon: icons.Play
  },
  {
    label: 'common.button.stop',
    key: 'stop',
    icon: icons.Stop
  },
  {
    label: 'models.revisions.title',
    key: 'history',
    icon: <HistoryOutlined />
  },
  {
    key: 'copy',
    label: 'common.button.clone',
    icon: icons.CopyOutlined
  },
  {
    key: 'saveRecipe',
    label: 'models.recipe.manage.saveFromDeployment',
    // The icon of the recipes it joins, on the Model Catalog page.
    icon: <IconFont type="icon-receipt_outlined" />
  },
  {
    key: 'export',
    label: 'models.button.exportYaml',
    icon: icons.DownloadOutlined
  },
  {
    label: 'common.button.delete',
    key: 'delete',
    props: {
      danger: true
    },
    icon: icons.DeleteOutlined
  }
];

interface ModelsColumnsHookProps {
  handleSelect: (val: string, record: ListItem) => void;
  sortOrder: string[];
  clusterList: Global.BaseOption<
    number,
    { provider: string; state: string | number }
  >[];
  // Widen the replicas column only when the current page has PD deployments
  // whose inline multi-role editor needs room for role inputs + save controls.
  hasPDModels?: boolean;
  // Per-role scaling from the replica cell. Separate from the column's
  // `editable` hook, which is a single number and cannot express a shape.
  onUpdateRoles: (record: ListItem, roles: RoleSpec[]) => Promise<void>;
  // Whether a deployment can be saved as a deployment recipe: an admin's.
  canSaveRecipe?: boolean;
}

const useStaticRowActions = () => getDeploymentsPlugin().rowActions;

const useModelsColumns = ({
  handleSelect,
  clusterList,
  sortOrder,
  targetList,
  hasPDModels = false,
  onUpdateRoles,
  canSaveRecipe
}: ModelsColumnsHookProps & { targetList: any[] }): TableColumnProps[] => {
  const intl = useIntl();
  const systemConfig = useAtomValue(systemConfigAtom);
  const pluginCols = usePluginListColumns('llmodels');
  const { styles } = useStyles();

  // The plugin is registered once before the deployments page mounts.
  const useRowActions =
    getDeploymentsPlugin().useRowActions ?? useStaticRowActions;
  const rowActions = useRowActions();
  const setModelActionList = useCallback(
    (record: any) => {
      const filteredActions = _.filter(ActionList, (action: any) => {
        if (action.key === 'chat') {
          // `isModelServable` is the whole servability half of this gate: under
          // PD a running-instance count no longer implies the model can answer
          // (a 3P1D with its router down is four RUNNING instances and zero
          // service), so the counter is not it. A plugin may additionally mark
          // an unservable deployment as wakeable in the Playground (e.g.
          // autoscaled idle-zero / idle-sleep / waking). The route-target half
          // stays — it is a different question, "is there a live route to send
          // the playground at", and the playground is opened by route name.
          return (
            (isModelServable(record) ||
              canOpenDeploymentInPlayground(record)) &&
            Boolean(selectPrimaryActiveRouteTarget(targetList, record))
          );
        }

        if (action.key === 'start') {
          return canResumeDeployment(record);
        }

        if (action.key === 'stop') {
          return canPauseDeployment(record);
        }
        if (action.key === 'benchmark') {
          // Same servability gate as the playground, for the same reason: a
          // group whose router is down has RUNNING members and answers nothing,
          // and a run pointed at it would measure a connection error. No route
          // target needed though — the load goes straight at the deployment,
          // not through the gateway.
          return (
            isModelServable(record) &&
            record.categories?.includes(modelCategoriesMap.llm)
          );
        }
        if (action.key === 'metrics') {
          return systemConfig?.showMonitoring;
        }
        if (action.key === 'saveRecipe') {
          return (
            !!canSaveRecipe &&
            record.backend !== backendOptionsMap.custom &&
            record.disaggregation?.mode !== 'custom' &&
            record.source !== modelSourceMap.ollama_library_value &&
            canSaveRecipeRoles(record.backend, record.roles)
          );
        }

        return true;
      });

      const actions = filteredActions.map((action: ActionItem) => {
        if (
          action.key === 'start' &&
          isSchedulePaused(record) &&
          record.scaling_schedule?.enabled
        ) {
          return { ...action, label: 'models.scaling.resume' };
        }
        if (action.key === 'stop') {
          return { ...action, label: getStopLabel([record]) };
        }
        return action;
      });
      return withPluginActions(
        actions,
        (rowActions ?? []).filter((action) => action.show?.(record) ?? true)
      );
    },
    [rowActions, canSaveRecipe, targetList, systemConfig?.showMonitoring]
  );

  return useMemo(() => {
    // Two prebuilt span maps for the 24-unit SealTable grid: one for
    // the default layout, one for when a plugin contributes an extra
    // column (currently always the 4-span Organization cell). Width
    // absorbed comes from the widest non-name columns (`source`,
    // `replicas`, `created_at`). See the matching map in
    // `use-cluster-columns.tsx` for rationale.
    const SPANS_DEFAULT = {
      source: 5,
      replicas: 4,
      createTime: 4
    };
    const SPANS_WITH_PLUGIN = {
      source: 3,
      replicas: 3,
      createTime: 3
    };
    const spans = pluginCols.length > 0 ? SPANS_WITH_PLUGIN : SPANS_DEFAULT;
    const pluginRendered = pluginCols.map((c) => ({
      title: intl.formatMessage({ id: c.titleId }),
      dataIndex: c.key,
      key: c.key,
      span: c.span ?? 4,
      minWidth: 112,
      render: (_text: any, record: ListItem) => c.render(record)
    }));
    return [
      {
        title: intl.formatMessage({ id: 'common.table.name' }),
        dataIndex: 'name',
        key: 'name',
        hideable: false,
        sorter: tableSorter(1),
        span: 5,
        minWidth: 206,
        render: (text: string, record: ListItem) => (
          <Flex align="center" gap={4} style={{ maxWidth: '100%' }}>
            <AutoTooltip
              ghost
              title={
                <span style={{ color: 'var(--ant-color-text-light-solid)' }}>
                  {text}
                </span>
              }
            >
              <Link
                className={`${styles.modelDetailLink} font-400`}
                to={`/models/deployments/detail?id=${record.id}`}
              >
                {text}
              </Link>
            </AutoTooltip>
            <ModelTag categories={record.categories} />
            {/* 🔴 The «xPyD» tag lived here, with the transport mode on its
                tooltip. Both moved into the replica cell: the shape is now
                printed beside the ready count it is the shape *of* («2P2D ·
                5 / 5»), which is the comparison a reader was making anyway,
                and keeping a second copy here would have said it twice on one
                row. The mode went with it, onto that cell's tooltip. */}
          </Flex>
        )
      },
      ...pluginRendered,
      {
        title: intl.formatMessage({ id: 'clusters.title' }),
        dataIndex: 'cluster_id',
        key: 'cluster_id',
        sorter: tableSorter(2),
        span: 3,
        minWidth: 122,
        render: (text: string, record: ListItem) => (
          <span className="flex flex-column" style={{ width: '100%' }}>
            <AutoTooltip ghost>
              {
                clusterList.find((item) => item.value === record.cluster_id)
                  ?.label
              }
            </AutoTooltip>
          </span>
        )
      },
      {
        title: intl.formatMessage({ id: 'models.form.source' }),
        dataIndex: 'source',
        key: 'source',
        sorter: tableSorter(3),
        span: spans.source,
        minWidth: 132,
        render: (text: string, record: ListItem) => (
          <span className="flex flex-column" style={{ width: '100%' }}>
            <AutoTooltip ghost>{generateSource(record)}</AutoTooltip>
          </span>
        )
      },
      {
        title: (
          <Tooltip
            title={intl.formatMessage(
              { id: 'models.form.replicas.tips' },
              { api: `${window.location.origin}/${OPENAI_COMPATIBLE}` }
            )}
          >
            <span>{intl.formatMessage({ id: 'models.form.replicas' })}</span>
            <QuestionCircleOutlined className="m-l-5" />
          </Tooltip>
        ),
        dataIndex: 'replicas',
        key: 'replicas',
        align: 'left',
        sorter: tableSorter(4),
        span: hasPDModels ? spans.replicas : 3,
        // Keep the PD replica editor's inputs and save controls on one line
        // when PD models are present. Plain deployments need room for the 80px
        // inline number editor, and for the state that is written beside or
        // below the counts.
        minWidth: hasPDModels ? 280 : 186,
        editable: {
          valueType: 'number',
          title: intl.formatMessage({ id: 'models.table.replicas.edit' })
        },
        render: (text: number, record: ListItem) => {
          if (record.deleted_at) {
            const deletingStatus = getDeploymentStatus(record, intl);
            return (
              <Flex align="center" className={styles.hideInlineEditor}>
                <StatusDot
                  statusValue={{
                    status: deletingStatus.status,
                    text: deletingStatus.text
                  }}
                  style={REPLICA_LINE}
                />
              </Flex>
            );
          }
          // Not `ready_replicas / replicas`: under PD `Model.replicas` is a
          // 0/1 deployment switch, so a 4P1D would render "5 / 1". The
          // declared size of a group is the sum of its roles' counts, which is
          // what `modelReplicaCounts` returns — and it degenerates to
          // `replicas` for a model without roles, leaving that cell's numbers
          // unchanged.
          const { ready, total } = modelReplicaCounts(record);
          const isManaged =
            !!getDeploymentsPlugin().isReplicaCountManaged?.(record);
          const withBadge = (content: React.ReactElement) =>
            isManaged || hasPluginComponent('DeploymentReplicaBadge') ? (
              <Flex
                vertical
                align="flex-start"
                gap={4}
                className={isManaged ? styles.hideInlineEditor : undefined}
              >
                {content}
                <PluginExtraFields
                  name="DeploymentReplicaBadge"
                  context={{ record }}
                />
              </Flex>
            ) : (
              content
            );
          const isPD = isPDModel(record);
          const markers = markerTexts(
            intl,
            record.stale,
            record.degradations,
            isPD
          );

          // The colour still comes from `getDeploymentStatus` — i.e. from
          // `Model.state` and `state_message`, not from the numbers. Only the
          // WORD is gone. Driving it off the counts instead (which is what
          // this cell did before PD) would have collapsed «starting» and
          // «failed» into one orange, and dropped the message entirely; a
          // status nobody can read the reason of is the silent-failure mode
          // this feature exists to beat.
          const dotStatus = getDeploymentStatus(record, intl, { ready });
          const isScheduleWait =
            isSchedulePaused(record) || isWaitingForSchedule(record);
          const statusLine = (
            <StatusDot
              statusValue={{
                status: dotStatus.status,
                text: isScheduleWait
                  ? `${ready} / ${total} · ${dotStatus.text}`
                  : `${ready} / ${total}`
              }}
              style={
                isScheduleWait
                  ? { ...REPLICA_LINE, flexShrink: 1 }
                  : REPLICA_LINE
              }
              styles={
                isScheduleWait ? { text: { whiteSpace: 'normal' } } : undefined
              }
            />
          );
          // `StatusDot` is a plain function component, so the tooltip gets an
          // element of its own to anchor on.
          const dotNode = dotStatus.message ? (
            <Tooltip title={dotStatus.message}>
              <span style={{ display: 'inline-flex' }}>{statusLine}</span>
            </Tooltip>
          ) : (
            statusLine
          );
          // A PD row has no row-level dot any more — one per role, below — so
          // the state and its message travel as values instead of a node.

          // Only when something is wrong. `stale` is computed for every model,
          // not only groups — an edited plain model is just as silently
          // un-applied — so this is outside any PD guard.
          //
          // 🔴 There used to be a neutral ⓘ here whenever the row had a
          // tooltip at all, which under PD meant every single row. An icon
          // that is always present signals nothing; the tooltip now hangs off
          // the value itself (see `PDReplicasCell`), leaving this glyph to
          // mean what its colour says.
          const glyphNode = markers.length ? (
            <WarningOutlined
              style={{ flexShrink: 0, color: 'var(--ant-color-warning)' }}
            />
          ) : null;

          const cell = (
            <Flex
              component="span"
              align="center"
              gap={8}
              style={{ minWidth: 23, color: 'var(--ant-color-text)' }}
            >
              {dotNode}
              {glyphNode}
            </Flex>
          );
          if (!isPD) {
            // A plain model with a marker still owes the reader its reason.
            return withBadge(
              markers.length ? (
                <Tooltip title={<MarkerReasons texts={markers} />}>
                  {cell}
                </Tooltip>
              ) : (
                cell
              )
            );
          }
          // A group's roles fail independently, so the cell prints them
          // independently — one `ready / desired` line each — instead of the
          // group total a role-less row shows. That split has to work on the
          // list response, which carries no instances, hence `role_status`
          // rather than a count of the expanded row's children.
          return (
            <Flex vertical gap={4} className={styles.hideInlineEditor}>
              {isScheduleWait && <span>{dotStatus.text}</span>}
              <PDReplicasCell
                record={record}
                markers={markers}
                mode={record.disaggregation?.mode}
                status={dotStatus.status}
                statusMessage={dotStatus.message}
                readOnly={isManaged}
                onSave={(roles) => onUpdateRoles(record, roles)}
              ></PDReplicasCell>
              <PluginExtraFields
                name="DeploymentReplicaBadge"
                context={{ record }}
              />
            </Flex>
          );
        }
      },
      {
        title: intl.formatMessage({ id: 'common.table.createTime' }),
        dataIndex: 'created_at',
        key: 'created_at',
        sorter: tableSorter(5),
        width: 176,
        render: (text: number) => (
          <AutoTooltip ghost>
            {dayjs(text).format('YYYY-MM-DD HH:mm:ss')}
          </AutoTooltip>
        )
      },
      {
        title: intl.formatMessage({ id: 'common.table.operation' }),
        key: 'operation',
        dataIndex: 'operation',
        hideable: false,
        resizable: false,
        width: 130,
        render: (_text: any, record: ListItem) =>
          record.deleted_at ? null : (
            <DropdownButtons
              items={setModelActionList(record)}
              onSelect={(val) => handleSelect(val, record)}
            />
          )
      }
    ];
  }, [
    sortOrder,
    canSaveRecipe,
    clusterList,
    intl,
    handleSelect,
    hasPDModels,
    onUpdateRoles,
    setModelActionList,
    pluginCols,
    styles.modelDetailLink,
    styles.hideInlineEditor
  ]);
};

export default useModelsColumns;
