import { modelsExpandKeysAtom, modelsSessionAtom } from '@/atoms/models';
import PluginExtraFields from '@/components/plugin-extra-fields';
import { PageAction } from '@/config';
import { PaginationKey, TABLE_SORT_DIRECTIONS } from '@/config/settings';
import { PageActionType } from '@/config/types';
import useNoResourceResult from '@/pages/llmodels/hooks/use-no-resource-result';
import useOpenPlayground from '@/pages/model-routes/hooks/use-open-playground';
import useGranfanaLink from '@/pages/resources/hooks/use-grafana-link';
import {
  getDeploymentsPlugin,
  hasPluginComponent,
  opensWithoutReplicas,
  withPluginActions
} from '@/plugins/deployments';
import { handleBatchRequest } from '@/utils';
import { DownOutlined } from '@ant-design/icons';
import {
  DeleteModal,
  DropdownActions,
  DropdownButtons,
  PageTools,
  Table as SealTable,
  TableOrder,
  useBodyScroll,
  useExpandedRowKeys,
  useTableRowSelection
} from '@gpustack/core-ui';
import { useIntl, useNavigate, useSearchParams } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Alert, Button, Space, message } from 'antd';
import { useAtom } from 'jotai';
import _ from 'lodash';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import {
  MODELS_API,
  deleteModel,
  deleteModelInstance,
  queryModelDetail,
  queryModelInstancesList,
  restartModel,
  updateModel,
  updateModelLifecycle
} from '../apis';
import { isPDModel, modelSourceMap } from '../config';
import {
  ButtonList,
  modalConfig,
  sourceOptions
} from '../config/button-actions';
import { useDeploymentsContext } from '../config/deploments-context';
import {
  FormData,
  ListItem,
  ModelInstanceListItem,
  SourceType
} from '../config/types';
import useEditDeployment from '../hooks/use-edit-deployment';
import useExportDeployments from '../hooks/use-export-deployments';
import useModelsColumns from '../hooks/use-models-columns';
import { fetchCatalog } from '../hooks/use-query-pd-modes';
import { useBenchmarkTargetInstance } from '../hooks/use-run-benchmark';
import useViewInstanceLogs from '../hooks/use-view-instance-logs';
import LeftFilters from '../instance-view/left-filters';
import { createDeployment } from '../services/create-deployment';
import {
  getDeploymentFormReplicas,
  getStopLabel
} from '../utils/deployment-lifecycle';
import {
  getEditErrorMessage,
  isEditVersionConflict
} from '../utils/edit-conflict';
import { instanceDeleteMessages } from '../utils/instance-recreation';
import { getReplicasUpdate } from '../utils/manual-scaling';
import { selectPrimaryActiveRouteTarget } from '../utils/model-routes';
import { instancesOrStandIn, isStandIn } from '../utils/rows-without-replicas';
import DeployModal from './deployment/deploy-modal';
import ImportYamlModal from './deployment/import-yaml-modal';
import useModelRevisions from './deployment/revisions/hooks/use-model-revisions';
import RevisionHistoryDrawer from './deployment/revisions/revision-history-drawer';
import UpdateModelModal from './deployment/update-modal';
import Instances from './instance/instances';
import useSaveAsRecipe from './recipe-management/use-save-as-recipe';
import ViewLogsModal from './view-logs-modal';
interface ModelsProps {
  // Whether deployments can be saved as deployment recipes: an admin's.
  canSaveRecipe?: boolean;
  handleSearch: (params?: any) => void;
  handleNameChange: (e: any) => void;
  handleShowSizeChange?: (page: number, size: number) => void;
  handlePageChange: (page: number, pageSize: number | undefined) => void;
  handleClusterChange: (value: number) => void;
  handleDeleteSuccess: () => void;
  handleCategoryChange: (val: any) => void;
  onViewLogs: () => void;
  onCancelViewLogs: () => void;
  onExpandedRowsChange?: (hasExpanded: boolean) => void;
  onStop?: (ids: number[]) => void;
  onStart?: () => void;
  onTableSort?: (order: TableOrder | Array<TableOrder>) => void;
  onStatusChange: (value?: any) => void;
  onDeleteInstanceFromCache?: (instanceId: number) => void;
  onFilterChange: (filters: any) => void;
  sortOrder: string[];
  queryParams: {
    page: number;
    perPage: number;
    query?: string;
    categories?: string[];
  };
  deleteIds?: number[];
  dataSource: ListItem[];
  loading: boolean;
  loadError?: 'failed' | 'forbidden';
  loadend: boolean;
  total: number;
  filterValues?: Record<string, any>;
  targetList?: any[];
}

const getFormattedData = (record: any, extraData = {}) => ({
  id: record.id,
  data: {
    ..._.omit(record, [
      'id',
      'ready_replicas',
      'created_at',
      'updated_at',
      'rowIndex'
    ]),
    scaling_schedule: record.scaling_schedule
      ? _.omit(record.scaling_schedule, ['paused'])
      : record.scaling_schedule,
    replicas: getDeploymentFormReplicas(record),
    ...extraData
  }
});

/** The row no longer shows what the server holds. */
class OutdatedRowError extends Error {}

const roleCounts = (record: any) =>
  _.fromPairs(
    (record.roles ?? []).map((role: any) => [role.name, role.replicas])
  );

// What an inline edit of a replica count was decided on. A schedule moves the
// count by itself, so it is not compared while one is on.
const shownScaling = (record: any) => ({
  replicas: record.scaling_schedule?.enabled ? null : record.replicas,
  roles: roleCounts(record),
  schedule: record.scaling_schedule ?? null,
  plugin: getDeploymentsPlugin().shownScaling?.(record)
});

const Models: React.FC<ModelsProps> = ({
  canSaveRecipe,
  handleNameChange,
  handleSearch,
  handlePageChange,
  handleDeleteSuccess,
  onViewLogs,
  onCancelViewLogs,
  handleCategoryChange,
  onExpandedRowsChange,
  handleClusterChange,
  onStop,
  onStart,
  onTableSort,
  onStatusChange,
  onDeleteInstanceFromCache,
  onFilterChange,
  sortOrder,
  deleteIds,
  dataSource,
  queryParams,
  loading,
  loadError,
  loadend,
  total,
  targetList = []
}) => {
  const { generateFormValues, clusterList, deploymentResourcesStatus } =
    useDeploymentsContext();
  const [searchParams] = useSearchParams();
  const page = searchParams.get('page');
  const { saveScrollHeight, restoreScrollHeight } = useBodyScroll();
  const revisionHistory = useModelRevisions(
    () => handleSearch(),
    restoreScrollHeight
  );
  const {
    openEditModalStatus,
    openEditModal,
    openDuplicateModal,
    closeEditModal
  } = useEditDeployment();
  const [expandAtom, setExpandAtom] = useAtom(modelsExpandKeysAtom);
  const [modelsSession, setModelsSession] = useAtom(modelsSessionAtom);
  const intl = useIntl();
  const navigate = useNavigate();
  const rowSelection = useTableRowSelection();
  const {
    handleExpandChange,
    handleExpandAll,
    updateExpandedRowKeys,
    removeExpandedRowKey,
    expandedRowKeys
  } = useExpandedRowKeys(expandAtom);
  const { handleOpenPlayGround } = useOpenPlayground();
  const { openViewLogsModal, openViewLogsModalStatus, closeViewLogsModal } =
    useViewInstanceLogs();
  const { runBenchmarkOnModel } = useBenchmarkTargetInstance();

  const { goToGrafana, ActionButton } = useGranfanaLink({
    type: 'model'
  });

  const [openDeployModal, setOpenDeployModal] = useState<{
    show: boolean;
    width: number | string;
    source: SourceType;
    isGGUF?: boolean;
  }>({
    show: false,
    width: 600,
    isGGUF: false,
    source: modelSourceMap.huggingface_value as SourceType
  });
  const [openImportModal, setOpenImportModal] = useState(false);
  const [editConflictId, setEditConflictId] = useState<number | null>(null);
  const { exportDeployments } = useExportDeployments();
  const modalRef = useRef<any>(null);
  const editSession = useRef(0);
  const editRequest = useRef<{ id: number; controller: AbortController }>();
  const invalidateEdit = useCallback(() => {
    editSession.current += 1;
    editRequest.current?.controller.abort();
    editRequest.current = undefined;
  }, []);
  useEffect(() => invalidateEdit, [invalidateEdit]);
  // The selection holds the rows as they were when they were selected.
  const dataSourceById = useMemo(
    () => new Map(dataSource.map((row) => [row.id, row])),
    [dataSource]
  );
  const deletingIds = useMemo(
    () =>
      new Set(
        dataSource.filter((model) => model.deleted_at).map(({ id }) => id)
      ),
    [dataSource]
  );
  const deletingIdsRef = useRef(deletingIds);
  deletingIdsRef.current = deletingIds;

  const eligibleSelection = {
    ...rowSelection,
    onChange: (keys: React.Key[], rows: ListItem[]) =>
      rowSelection.onChange(
        keys.filter((key) => !deletingIds.has(Number(key))),
        rows.filter(({ deleted_at }) => !deleted_at)
      )
  };

  useEffect(() => {
    const deleting = rowSelection.selectedRowKeys.filter((key) =>
      deletingIds.has(Number(key))
    );
    if (deleting.length) rowSelection.removeSelectedKeys(deleting);
  }, [deletingIds]);

  useEffect(() => {
    if (deleteIds?.length) {
      rowSelection.removeSelectedKey(deleteIds);
    }
  }, [deleteIds]);

  useEffect(() => {
    onExpandedRowsChange?.(expandedRowKeys.length > 0);
  }, [expandedRowKeys.length]);

  useEffect(() => {
    return () => {
      setExpandAtom([]);
    };
  }, []);

  const handleOnSort = (order: TableOrder | Array<TableOrder>) => {
    onTableSort?.(order);
  };

  const showWriteError = (error: any) => {
    const text =
      error instanceof OutdatedRowError || isEditVersionConflict(error)
        ? intl.formatMessage({ id: 'models.form.update.conflict.title' })
        : getEditErrorMessage(error);
    if (text) {
      message.error(text);
    }
  };

  // The row may be old. Only the new count goes onto the latest settings, and
  // only while the row still shows the scaling that is stored.
  const saveInlineEdit = async (
    record: any,
    getUpdate: (latest: any) => Record<string, any>
  ) => {
    try {
      const latest = await queryModelDetail(record.id, {
        skipErrorHandler: true
      });
      if (!_.isEqual(shownScaling(record), shownScaling(latest))) {
        throw new OutdatedRowError();
      }
      await updateModel(getFormattedData(latest, getUpdate(latest)), {
        replicaStateOnly: true,
        skipErrorHandler: true,
        expectedUpdatedAt: latest.updated_at
      });
    } catch (error) {
      showWriteError(error);
      if (error instanceof OutdatedRowError || isEditVersionConflict(error)) {
        handleSearch();
      }
      throw error;
    }
  };

  const handleOnCell = useMemoizedFn(async (record: any, extra: any) => {
    if (record.deleted_at) return;
    if (record.scaling_schedule?.enabled) {
      modalRef.current?.show({
        content: 'models.table.models',
        title: 'models.table.replicas.edit',
        okText: 'common.button.save',
        operation: 'models.scaling.manual.confirm',
        async onOk() {
          await saveInlineEdit(record, (latest) =>
            getReplicasUpdate(latest, extra.newValue)
          );
          if (extra.newValue > extra.oldValue) {
            updateExpandedRowKeys([record.id, ...expandedRowKeys]);
          }
        }
      });
      return;
    }
    try {
      await saveInlineEdit(record, (latest) =>
        getReplicasUpdate(latest, extra.newValue)
      );
      message.success(intl.formatMessage({ id: 'common.message.success' }));
      if (extra.newValue > extra.oldValue) {
        updateExpandedRowKeys([record.id, ...expandedRowKeys]);
      }
    } catch (error) {
      // shown by saveInlineEdit
    }
  });

  // Per-role scaling from the replica cell. Same PUT as every other edit on
  // this page — the server converges role by role rather than restarting the
  // group, because `replicas` is excluded from the spec digest.
  const handleUpdateRoles = useMemoizedFn(
    async (record: ListItem, roles: any[]) => {
      const counts = roleCounts({ roles });
      await saveInlineEdit(record, (latest) => ({
        roles: latest.roles?.map((role: any) => ({
          ...role,
          replicas: counts[role.name] ?? role.replicas
        }))
      }));
      message.success(intl.formatMessage({ id: 'common.message.success' }));
    }
  );

  const changeLifecycle = async (id: number, action: 'start' | 'stop') => {
    try {
      return await updateModelLifecycle(id, action);
    } catch (error) {
      showWriteError(error);
      throw error;
    }
  };

  const handleStartModel = async (row: Pick<ListItem, 'id'>) => {
    const resumed = await changeLifecycle(row.id, 'start');
    if (resumed?.scaling_schedule?.enabled && resumed.replicas === 0) {
      message.info(intl.formatMessage({ id: 'models.scaling.waiting' }));
    }
  };

  const handleStopModel = async (row: Pick<ListItem, 'id'>) => {
    await changeLifecycle(row.id, 'stop');
    removeExpandedRowKey([row.id]);
  };

  // The save went through; a restart that fails leaves the saved change
  // waiting for the next one, which is what the warning says.
  const restartAfterSave = async (id: number) => {
    try {
      await restartModel(id);
      return true;
    } catch (error: any) {
      message.warning(
        error?.response?.data?.message ||
          intl.formatMessage({ id: 'models.form.pd.planRestart.failed' })
      );
      return false;
    }
  };

  const handleModalOk = async (
    data: FormData,
    options?: { restart?: boolean }
  ) => {
    const currentData = openEditModalStatus.currentData;
    let showSuccess = true;
    try {
      if (currentData.realAction === PageAction.COPY) {
        const modelData = await createDeployment(data);

        if (data.replicas > 0) {
          updateExpandedRowKeys([modelData.id, ...expandedRowKeys]);
        }
      }
      if (currentData.realAction === PageAction.EDIT) {
        setEditConflictId(null);
        const save = (options?: Parameters<typeof updateModel>[1]) =>
          updateModel({ data, id: currentData.row.id as number }, options);
        const { saveEdit } = getDeploymentsPlugin();
        if (saveEdit) {
          await saveEdit({
            record: currentData.row,
            data,
            load: () => queryModelDetail(currentData.row.id),
            save
          });
        } else {
          try {
            await save({
              expectedUpdatedAt: currentData.row.updated_at,
              skipErrorHandler: true
            });
          } catch (error: any) {
            if (isEditVersionConflict(error)) {
              setEditConflictId(currentData.row.id as number);
            } else {
              const errMsg = getEditErrorMessage(error);
              if (errMsg) {
                message.error(errMsg);
              }
            }
            throw error;
          }
        }
        if (options?.restart) {
          showSuccess = await restartAfterSave(currentData.row.id);
        }

        if (data.replicas > currentData.row.replicas) {
          updateExpandedRowKeys([currentData.row.id, ...expandedRowKeys]);
        }
      }
      setEditConflictId(null);
      invalidateEdit();
      closeEditModal();
      if (showSuccess)
        message.success(intl.formatMessage({ id: 'common.message.success' }));
      setTimeout(() => {
        handleSearch();
      }, 150);
      restoreScrollHeight();
    } catch (error) {
      // Told already: above, by the plugin that saves, or by the request handler.
    }
  };

  // Aborting frees the request. The session also covers a response that
  // settled just before cancellation, or a transport that ignored the signal.
  const loadEdit = async (id: number) => {
    invalidateEdit();
    const session = editSession.current;
    const controller = new AbortController();
    editRequest.current = { id, controller };
    try {
      const latest = await queryModelDetail(id, { signal: controller.signal });
      if (session !== editSession.current) return;
      const initialValues = generateFormValues(latest, []);
      setEditConflictId(null);
      openEditModal(initialValues, latest);
      if (!openEditModalStatus.open) saveScrollHeight();
    } catch (error) {
      if (session === editSession.current) throw error;
    } finally {
      if (session === editSession.current) editRequest.current = undefined;
    }
  };

  const handleReloadEdit = () =>
    loadEdit(openEditModalStatus.currentData.row.id);

  const handleModalCancel = useCallback(() => {
    invalidateEdit();
    setEditConflictId(null);
    closeEditModal();
    restoreScrollHeight();
  }, []);

  const handleDeployModalCancel = () => {
    setOpenDeployModal({
      ...openDeployModal,
      show: false
    });
  };

  const refreshListStatus = (created: ListItem[]) => {
    // Expanding follows a deployment the user just described one of, so it
    // only applies to a single one. An import creates as many as the file
    // holds, and expanding them all leaves a screen of rows open on nothing:
    // the children are fetched by the expand button's own handler, which
    // putting a key in here does not run.
    if (created.length === 1) {
      setTimeout(() => {
        updateExpandedRowKeys([created[0].id, ...expandedRowKeys]);
      }, 300);
    }
    message.success(intl.formatMessage({ id: 'common.message.success' }));
    setTimeout(() => {
      handleSearch?.();
    }, 150);
  };

  const handleImportOk = (items: ListItem[]) => {
    setOpenImportModal(false);
    refreshListStatus(items ?? []);
  };

  const handleCreateModel = async (data: FormData) => {
    try {
      const modelData = await createDeployment(data);
      setOpenDeployModal({
        ...openDeployModal,
        show: false
      });
      refreshListStatus([modelData]);
    } catch (error) {}
  };

  const handleLogModalCancel = () => {
    onCancelViewLogs();
    closeViewLogsModal();
  };

  const handleDelete = async (row: any) => {
    modalRef.current?.show({
      content: 'models.table.models',
      operation: 'common.delete.single.confirm',
      name: row.name,
      showSuccess: false,
      async onOk() {
        const { status } = await deleteModel(row.id);
        removeExpandedRowKey([row.id]);
        rowSelection.removeSelectedKey(row.id);
        handleDeleteSuccess();
        if (status === 202) {
          message.info(
            intl.formatMessage({ id: 'models.table.delete.pending' })
          );
        } else {
          message.success(intl.formatMessage({ id: 'common.message.success' }));
        }
      }
    });
  };

  const handleDeleteBatch = () => {
    modalRef.current?.show({
      content: 'models.table.models',
      operation: 'common.delete.confirm',
      selection: true,
      showSuccess: false,
      async onOk() {
        const removed: React.Key[] = [];
        let pending = false;
        const result = await handleBatchRequest(
          rowSelection.selectedRowKeys.filter(
            (key) => !deletingIdsRef.current.has(Number(key))
          ),
          async (id: React.Key) => {
            const { status } = await deleteModel(Number(id));
            if (status === 202) pending = true;
            removed.push(id);
          }
        );
        if (removed.length) removeExpandedRowKey(removed);
        rowSelection.removeSelectedKeys(removed);
        handleDeleteSuccess();
        if (pending) {
          message.info(
            intl.formatMessage({ id: 'models.table.delete.pending' })
          );
        } else if (
          removed.length &&
          result.every(({ status }) => status === 'fulfilled')
        ) {
          message.success(intl.formatMessage({ id: 'common.message.success' }));
        }
        return result;
      }
    });
  };

  const handleViewLogs = async (row: any) => {
    openViewLogsModal(row);
    onViewLogs();
  };

  const handleDeleteInstace = async (row: ModelInstanceListItem) => {
    try {
      const model = await queryModelDetail(row.model_id);
      const modes = model.roles?.length ? await fetchCatalog() : [];
      const { okText, tip } = instanceDeleteMessages(
        model,
        modes.find((mode) => mode.name === model.disaggregation?.mode)
      );
      modalRef.current?.show({
        content: 'models.instances',
        okText,
        tips: tip ? intl.formatMessage({ id: tip }) : undefined,
        operation: 'common.delete.single.confirm',
        name: row.name,
        async onOk() {
          try {
            await deleteModelInstance(row.id);
          } catch (error: any) {
            if (!error?.response?.status) {
              message.error(
                error?.message ||
                  intl.formatMessage({ id: 'common.delete.fail' })
              );
            }
            throw error;
          }
          if (!row.group_id) onDeleteInstanceFromCache?.(row.id);
        }
      });
    } catch (error: any) {
      // HTTP errors are reported globally; transport failures need local feedback.
      if (!error?.response?.status) {
        message.error(
          error?.message || intl.formatMessage({ id: 'common.delete.fail' })
        );
      }
      return;
    }
  };

  const getModelInstances = useCallback(async (row: any, options?: any) => {
    try {
      const params = {
        id: row.id,
        page: -1
      };
      const data = await queryModelInstancesList(params, {
        token: options?.token
      });
      return instancesOrStandIn(row, data.items || [], opensWithoutReplicas);
    } catch (error) {
      return [];
    }
  }, []);

  const generateChildrenRequestAPI = useCallback((params: any) => {
    return `${MODELS_API}/${params.id}/instances`;
  }, []);

  const handleEdit = async (row: ListItem, realAction: PageActionType) => {
    if (realAction === PageAction.EDIT) {
      if (editRequest.current?.id === row.id) return;
      await loadEdit(row.id);
    } else if (realAction === PageAction.COPY) {
      invalidateEdit();
      setEditConflictId(null);
      openDuplicateModal(generateFormValues(row, []), row);
      if (!openEditModalStatus.open) saveScrollHeight();
    }
  };

  const saveAsRecipe = useSaveAsRecipe();

  const handleSelect = useMemoizedFn(async (val: any, row: ListItem) => {
    if (row.deleted_at) return;
    const pluginAction = getDeploymentsPlugin().rowActions?.find(
      (action) => action.key === val && (action.show?.(row) ?? true)
    );
    try {
      if (pluginAction) {
        await pluginAction.onClick(row, {
          edit: () => handleSelect('edit', row),
          openDetail: (tab, section) =>
            navigate(
              `/models/deployments/detail?${new URLSearchParams({
                id: String(row.id),
                tab,
                ...(section && { section })
              })}`
            )
        });
        return;
      }
      if (val === 'history') {
        saveScrollHeight();
        revisionHistory.open(row);
      }
      if (val === 'edit') {
        await handleEdit(row, PageAction.EDIT);
      }
      if (val === 'copy') {
        await handleEdit(row, PageAction.COPY);
      }
      if (val === 'saveRecipe') {
        await saveAsRecipe.open(row);
      }
      if (val === 'delete') {
        handleDelete(row);
      }
      if (val === 'start') {
        await handleStartModel(row);
        updateExpandedRowKeys([row.id, ...expandedRowKeys]);
        onStart?.();
        message.success(intl.formatMessage({ id: 'common.message.success' }));
      }

      if (val === 'stop') {
        modalRef.current?.show({
          content: 'models.instances',
          title: 'common.title.stop.confirm',
          okText: 'common.button.stop',
          operation: 'common.stop.single.confirm',
          name: row.name,
          tips: row.scaling_schedule?.enabled
            ? intl.formatMessage({ id: 'models.scaling.pause.tip' })
            : undefined,
          async onOk() {
            await handleStopModel(row);
            onStop?.([row.id]);
          }
        });
      }
      if (val === 'benchmark') {
        // The deployment is the target, so this hands over the model rather
        // than one of its members. For a group that is the only correct
        // answer — no member of it can serve a request alone.
        runBenchmarkOnModel(row);
      }
      if (val === 'chat') {
        const targetRoute = selectPrimaryActiveRouteTarget(targetList, row);
        const routeName = targetRoute?.route_name?.trim();
        if (!routeName) return;

        handleOpenPlayGround({
          categories: row.categories || [],
          name: routeName,
          owner_principal_id: row.owner_principal_id
        });
      }
      if (val === 'metrics') {
        goToGrafana(row);
      }
      if (val === 'export') {
        exportDeployments([row.id]);
      }
    } catch (error: any) {
      // HTTP errors are reported globally; transport failures on edit and what
      // goes wrong in a plugin need local feedback.
      if ((val === 'edit' || pluginAction) && !error?.response?.status) {
        message.error(
          getEditErrorMessage(error) ||
            intl.formatMessage({ id: 'common.message.fail' })
        );
      }
    }
  });

  const handleChildSelect = useMemoizedFn(
    (val: any, row: ModelInstanceListItem) => {
      if (val === 'delete') {
        handleDeleteInstace(row);
      }
      if (val === 'viewlog') {
        handleViewLogs(row);
      }
    }
  );

  const renderChildren = useCallback(
    (list: any, options: { parent?: any; [key: string]: any }) => {
      return (
        <Instances
          list={list.filter((item: any) => !isStandIn(item))}
          currentExpanded={options.currentExpanded}
          modelData={options.parent}
          handleChildSelect={handleChildSelect}
          gridTemplate={options.gridTemplate}
          prefixWidth={options.prefixWidth}
          columns={options.columns}
        ></Instances>
      );
    },
    [handleChildSelect]
  );

  const handleClickDropdown = (item: any) => {
    if (item.key === 'catalog') {
      navigate('/models/catalog');
      return;
    }
    if (item.key === 'import_yaml') {
      setOpenImportModal(true);
      return;
    }

    const config = modalConfig[item.key];
    if (config) {
      setOpenDeployModal(config);
    }
  };

  const handleStartBatch = async () => {
    const activeKeys = rowSelection.selectedRowKeys.filter(
      (key) => !deletingIds.has(Number(key))
    );
    if (!activeKeys.length) return;
    const activeRows = rowSelection.selectedRows.filter(
      (row: ListItem) => !deletingIds.has(row.id)
    );
    modalRef.current?.show({
      content: 'models.table.models',
      title: 'common.title.start.confirm',
      okText: 'common.button.start',
      operation: 'common.start.confirm',
      tips: activeRows.some((row: ListItem) => row.scaling_schedule?.enabled)
        ? intl.formatMessage({ id: 'models.scaling.resume.tip' })
        : undefined,
      async onOk() {
        const ids = rowSelection.selectedRowKeys.filter(
          (key) => !deletingIdsRef.current.has(Number(key))
        );
        if (!ids.length) return;
        await handleBatchRequest(ids, (id) =>
          handleStartModel({ id: Number(id) })
        );
        onStart?.();
      }
    });
  };

  const handleStopBatch = async () => {
    const activeKeys = rowSelection.selectedRowKeys.filter(
      (key) => !deletingIds.has(Number(key))
    );
    if (!activeKeys.length) return;
    const activeRows = rowSelection.selectedRows.filter(
      (row: ListItem) => !deletingIds.has(row.id)
    );
    modalRef.current?.show({
      content: 'models.table.models',
      title: 'common.title.stop.confirm',
      okText: 'common.button.stop',
      operation: 'common.stop.confirm',
      tips: activeRows.some((row: ListItem) => row.scaling_schedule?.enabled)
        ? intl.formatMessage({ id: 'models.scaling.pause.tip' })
        : undefined,
      async onOk() {
        const ids = rowSelection.selectedRowKeys
          .filter((key) => !deletingIdsRef.current.has(Number(key)))
          .map((key) => Number(key));
        if (!ids.length) return;
        await handleBatchRequest(ids, (id) => handleStopModel({ id }));
        onStop?.(ids);
      }
    });
  };

  const handleActionSelect = async (val: any) => {
    const pluginAction = getDeploymentsPlugin().batchActions?.find(
      ({ key }) => key === val
    );
    if (pluginAction) {
      try {
        await pluginAction.onClick(
          rowSelection.selectedRows
            .filter((row: ListItem) => !deletingIds.has(row.id))
            .map((row: ListItem) => dataSourceById.get(row.id) ?? row),
          { refresh: () => onStart?.() }
        );
      } catch (error: any) {
        if (!error?.response?.status) {
          message.error(
            getEditErrorMessage(error) ||
              intl.formatMessage({ id: 'common.message.fail' })
          );
        }
      }
      return;
    }
    if (val === 'delete') {
      handleDeleteBatch();
    }
    if (val === 'start') {
      handleStartBatch();
    }
    if (val === 'stop') {
      handleStopBatch();
    }
    if (val === 'export') {
      const ids = rowSelection.selectedRowKeys
        .filter((key) => !deletingIds.has(Number(key)))
        .map((key) => Number(key));
      if (ids.length) {
        exportDeployments(ids);
      }
    }
  };

  const batchButtons = useMemo(() => {
    const label = getStopLabel(
      rowSelection.selectedRows
        .filter((row: ListItem) => !deletingIds.has(row.id))
        .map((row: ListItem) => dataSourceById.get(row.id) ?? row)
    );
    return ButtonList.map((item) =>
      item.key === 'stop' ? { ...item, label } : item
    );
  }, [dataSourceById, deletingIds, rowSelection.selectedRows]);

  const hasPDModels = useMemo(
    () => dataSource.some((item) => isPDModel(item)),
    [dataSource]
  );

  const options = useMemo(() => {
    return {
      handleSelect,
      clusterList,
      sortOrder,
      targetList: targetList,
      hasPDModels,
      onUpdateRoles: handleUpdateRoles,
      canSaveRecipe
    };
  }, [
    handleSelect,
    clusterList,
    sortOrder,
    targetList,
    hasPDModels,
    handleUpdateRoles,
    canSaveRecipe
  ]);

  const columns = useModelsColumns(options);

  const handleToggleExpandAll = useMemoizedFn((expanded: boolean) => {
    const keys = dataSource.map((item) => item.id);
    handleExpandAll(expanded, keys);
  });

  const { noResourceResult } = useNoResourceResult({
    loadend: loadend,
    loading: loading,
    dataSource: dataSource,
    queryParams: queryParams,
    iconType: 'icon-rocket-launch1',
    title: intl.formatMessage({ id: 'noresult.deployments.title' }),
    noClusters: !clusterList.length,
    noWorkers:
      clusterList.length > 0 &&
      clusterList.every((cluster) => cluster.workers === 0),
    defaultContent: {
      subTitle: intl.formatMessage({ id: 'noresult.deployments.subTitle' }),
      noFoundText: intl.formatMessage({ id: 'noresult.mymodels.nofound' }),
      buttonText: intl.formatMessage({ id: 'models.table.button.deploy' }),
      onClick: () => handleClickDropdown({ key: 'catalog' })
    }
  });
  // One more filter than the row has room for, so that they may wrap.
  const hasToolbarExtra = hasPluginComponent('DeploymentsToolbarExtra');
  const resourcesFailed =
    deploymentResourcesStatus === 'failed' ||
    deploymentResourcesStatus === 'forbidden';
  const failureMessage = loadError
    ? loadError === 'forbidden'
      ? 'common.permission.403'
      : 'models.table.loadFailed'
    : deploymentResourcesStatus === 'forbidden'
      ? 'models.table.resourcesForbidden'
      : resourcesFailed
        ? 'models.table.resourcesLoadFailed'
        : undefined;
  useEffect(() => {
    if (modelsSession.source && loadend) {
      handleClickDropdown({
        key: modelsSession.source
      });
    }
    return () => {
      setModelsSession({});
    };
  }, [loadend]);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-start'
      }}
    >
      <div style={{ flex: 1, minWidth: 0, padding: '24px' }}>
        <PageTools
          marginTop={0}
          marginBottom={16}
          styles={
            hasToolbarExtra
              ? { left: { flex: '1 1 0', minWidth: 240 } }
              : undefined
          }
          left={
            <LeftFilters
              showCategory
              showWorker={false}
              handleNameChange={handleNameChange}
              handleClusterChange={handleClusterChange}
              handleCategoryChange={handleCategoryChange}
              handleStatusChange={onStatusChange}
              handleSearch={handleSearch}
              clusterList={clusterList}
              extra={
                hasToolbarExtra ? (
                  <PluginExtraFields
                    name="DeploymentsToolbarExtra"
                    context={{ onFilterChange }}
                  />
                ) : undefined
              }
            ></LeftFilters>
          }
          right={
            <Space size={12}>
              {ActionButton()}
              <DropdownActions
                menu={{
                  items: sourceOptions,
                  onClick: handleClickDropdown
                }}
                placement="bottomRight"
              >
                <Button
                  icon={<DownOutlined></DownOutlined>}
                  type="primary"
                  iconPlacement="end"
                >
                  {intl?.formatMessage?.({ id: 'models.button.deploy' })}
                </Button>
              </DropdownActions>
              <DropdownButtons
                items={withPluginActions(
                  batchButtons,
                  getDeploymentsPlugin().batchActions ?? []
                )}
                extra={
                  rowSelection.selectedRowKeys.length > 0 && (
                    <span>({rowSelection.selectedRowKeys.length})</span>
                  )
                }
                size="large"
                showText={true}
                disabled={!rowSelection.selectedRowKeys.length}
                onSelect={handleActionSelect}
              />
            </Space>
          }
        ></PageTools>
        {failureMessage && (
          <Alert
            type={loadError ? 'error' : 'warning'}
            showIcon
            title={intl.formatMessage({ id: failureMessage })}
            style={{ marginBottom: 'var(--ant-margin)' }}
            action={
              <Button
                size="small"
                onClick={() => handleSearch()}
                loading={loading}
              >
                {intl.formatMessage({ id: 'common.button.retry' })}
              </Button>
            }
          />
        )}
        <SealTable
          tableName={PaginationKey.Deployments}
          columns={columns}
          scroll={{ x: true }}
          emptyMinHeight="calc(100vh - 300px)"
          sortDirections={TABLE_SORT_DIRECTIONS}
          dataSource={dataSource}
          rowSelection={eligibleSelection}
          expandedRowKeys={expandedRowKeys}
          showSorterTooltip={false}
          onExpand={handleExpandChange}
          onExpandAll={handleToggleExpandAll}
          loading={loading}
          loadend={loadend}
          rowKey="id"
          childParentKey="model_id"
          expandable={true}
          onTableSort={handleOnSort}
          onCell={handleOnCell}
          pollingChildren={false}
          watchChildren={true}
          loadChildren={getModelInstances}
          loadChildrenAPI={generateChildrenRequestAPI}
          renderChildren={renderChildren}
          empty={
            failureMessage || deploymentResourcesStatus === 'loading' ? (
              <></>
            ) : (
              noResourceResult
            )
          }
          pagination={{
            showSizeChanger: true,
            pageSize: queryParams.perPage,
            current: queryParams.page,
            total: total,
            size: 'middle',
            hideOnSinglePage: queryParams.perPage === 10,
            onChange: handlePageChange
          }}
        ></SealTable>
      </div>
      <UpdateModelModal
        open={openEditModalStatus.open}
        action={openEditModalStatus.action}
        title={openEditModalStatus.title}
        currentData={openEditModalStatus.currentData}
        clusterList={clusterList}
        editConflict={
          editConflictId !== null &&
          editConflictId === openEditModalStatus.currentData.row?.id
        }
        onCancel={handleModalCancel}
        onOk={handleModalOk}
        onReload={handleReloadEdit}
      ></UpdateModelModal>
      <DeployModal
        open={openDeployModal.show}
        action={PageAction.CREATE}
        title={intl.formatMessage({ id: 'models.button.deploy' })}
        source={openDeployModal.source}
        width={openDeployModal.width}
        isGGUF={openDeployModal.isGGUF}
        clusterList={clusterList}
        onCancel={handleDeployModalCancel}
        onOk={handleCreateModel}
      ></DeployModal>
      <RevisionHistoryDrawer
        history={revisionHistory}
        onClose={revisionHistory.close}
      />
      <ImportYamlModal
        open={openImportModal}
        onCancel={() => setOpenImportModal(false)}
        onOk={handleImportOk}
      ></ImportYamlModal>
      <ViewLogsModal
        pausesModelWatch
        status={openViewLogsModalStatus.currentData.status}
        restartCount={openViewLogsModalStatus.currentData.restartCount}
        workerId={openViewLogsModalStatus.currentData.workerId}
        url={openViewLogsModalStatus.currentData.url}
        tail={openViewLogsModalStatus.currentData.tail}
        id={openViewLogsModalStatus.currentData.id}
        name={openViewLogsModalStatus.currentData.name}
        modelId={openViewLogsModalStatus.currentData.modelId}
        open={openViewLogsModalStatus.open}
        onCancel={handleLogModalCancel}
      ></ViewLogsModal>
      <DeleteModal ref={modalRef}></DeleteModal>
      {saveAsRecipe.drawer}
      <PluginExtraFields
        name="DeploymentsPageGlobal"
        context={{ refresh: onStart }}
      />
    </div>
  );
};

export default Models;
