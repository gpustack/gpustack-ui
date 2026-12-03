import { modelsExpandKeysAtom, modelsSessionAtom } from '@/atoms/models';
import { PageAction } from '@/config';
import { PaginationKey, TABLE_SORT_DIRECTIONS } from '@/config/settings';
import { PageActionType } from '@/config/types';
import useNoResourceResult from '@/pages/llmodels/hooks/use-no-resource-result';
import { TargetStatusValueMap } from '@/pages/model-routes/config';
import useOpenPlayground from '@/pages/model-routes/hooks/use-open-playground';
import useGranfanaLink from '@/pages/resources/hooks/use-grafana-link';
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
import { Button, Space, message } from 'antd';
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
  createModel,
  deleteModel,
  deleteModelInstance,
  queryModelDetail,
  queryModelInstancesList,
  updateModel,
  updateModelLifecycle
} from '../apis';
import { modelSourceMap } from '../config';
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
import { instanceDeleteMessages } from '../utils/instance-recreation';
import DeployModal from './deployment/deploy-modal';
import ImportYamlModal from './deployment/import-yaml-modal';
import useModelRevisions from './deployment/revisions/hooks/use-model-revisions';
import RevisionHistoryDrawer from './deployment/revisions/revision-history-drawer';
import UpdateModelModal from './deployment/update-modal';
import Instances from './instance/instances';
import ViewLogsModal from './view-logs-modal';
interface ModelsProps {
  handleSearch: (params?: any) => void;
  handleNameChange: (e: any) => void;
  handleShowSizeChange?: (page: number, size: number) => void;
  handlePageChange: (page: number, pageSize: number | undefined) => void;
  handleClusterChange: (value: number) => void;
  handleDeleteSuccess: () => void;
  handleCategoryChange: (val: any) => void;
  onViewLogs: () => void;
  onCancelViewLogs: () => void;
  handleOnToggleExpandAll: () => void;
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
  deselectIds?: number[];
  dataSource: ListItem[];
  loading: boolean;
  loadend: boolean;
  total: number;
  filterValues?: Record<string, any>;
  targetList?: any[];
}

const Models: React.FC<ModelsProps> = ({
  handleNameChange,
  handleSearch,
  handlePageChange,
  handleDeleteSuccess,
  onViewLogs,
  onCancelViewLogs,
  handleCategoryChange,
  handleOnToggleExpandAll,
  handleClusterChange,
  onStop,
  onStart,
  onTableSort,
  onStatusChange,
  onDeleteInstanceFromCache,
  sortOrder,
  deselectIds,
  dataSource,
  queryParams,
  loading,
  loadend,
  total,
  targetList = []
}) => {
  const { generateFormValues, clusterList, workerList } =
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
    hasLinuxWorker?: boolean;
    source: SourceType;
    isGGUF?: boolean;
  }>({
    show: false,
    hasLinuxWorker: false,
    width: 600,
    isGGUF: false,
    source: modelSourceMap.huggingface_value as SourceType
  });
  const [openImportModal, setOpenImportModal] = useState(false);
  const { exportDeployments } = useExportDeployments();
  const modalRef = useRef<any>(null);
  const pendingDeleteIds = useRef(new Set<React.Key>());
  const removeSelectedKeys = useMemoizedFn((ids: React.Key[]) =>
    rowSelection.removeSelectedKeys(ids)
  );

  useEffect(() => {
    const pending = dataSource
      .filter((row) => row.deleted_at)
      .map((row) => row.id);
    deselectIds?.forEach((id) => pendingDeleteIds.current.delete(id));
    pending.forEach((id) => pendingDeleteIds.current.add(id));
    const unavailable = new Set<React.Key>([
      ...pending,
      ...(deselectIds || [])
    ]);
    if (rowSelection.selectedRowKeys.some((id) => unavailable.has(id))) {
      removeSelectedKeys([...unavailable]);
    }
  }, [dataSource, deselectIds]);

  useEffect(() => {
    return () => {
      setExpandAtom([]);
    };
  }, []);

  const handleOnSort = (order: TableOrder | Array<TableOrder>) => {
    onTableSort?.(order);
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
          await updateModelLifecycle(record.id, {
            action: 'scale',
            replicas: extra.newValue,
            disable_schedule: true
          });
          if (extra.newValue > extra.oldValue) {
            updateExpandedRowKeys([record.id, ...expandedRowKeys]);
          }
        }
      });
      return;
    }
    try {
      const updated = await updateModelLifecycle(record.id, {
        action: 'scale',
        replicas: extra.newValue
      });
      if (!updated) return;
      message.success(intl.formatMessage({ id: 'common.message.success' }));
      if (extra.newValue > extra.oldValue) {
        updateExpandedRowKeys([record.id, ...expandedRowKeys]);
      }
    } catch (error) {
      // ignore
    }
  });

  const handleUpdateRoles = useMemoizedFn(
    async (record: ListItem, replicaCounts: Record<string, number>) => {
      const updated = await updateModelLifecycle(record.id, {
        action: 'scale_roles',
        replicas_by_role: replicaCounts
      });
      if (updated) {
        message.success(intl.formatMessage({ id: 'common.message.success' }));
      }
    }
  );

  const handleStartModel = async (row: Pick<ListItem, 'id'>) => {
    const resumed = await updateModelLifecycle(row.id, { action: 'start' });
    if (resumed?.scaling_schedule?.enabled && resumed.replicas === 0) {
      message.info(intl.formatMessage({ id: 'models.scaling.waiting' }));
    }
    return resumed;
  };

  const handleStopModel = async (row: Pick<ListItem, 'id'>) => {
    const stopped = await updateModelLifecycle(row.id, { action: 'stop' });
    if (stopped) removeExpandedRowKey([row.id]);
    return stopped;
  };

  const handleModalOk = async (data: FormData) => {
    const currentData = openEditModalStatus.currentData;
    try {
      if (currentData.realAction === PageAction.COPY) {
        const modelData = await createModel({
          data
        });

        if (data.replicas > 0) {
          updateExpandedRowKeys([modelData.id, ...expandedRowKeys]);
        }
      }
      if (currentData.realAction === PageAction.EDIT) {
        await updateModel({
          data,
          id: currentData.row.id as number
        });

        if (data.replicas > currentData.row.replicas) {
          updateExpandedRowKeys([currentData.row.id, ...expandedRowKeys]);
        }
      }
      closeEditModal();
      message.success(intl.formatMessage({ id: 'common.message.success' }));
      setTimeout(() => {
        handleSearch();
      }, 150);
      restoreScrollHeight();
    } catch (error) {}
  };

  const handleModalCancel = useCallback(() => {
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
      const modelData = await createModel({
        data
      });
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
        const response = await deleteModel(row.id);
        removeSelectedKeys([row.id]);
        if (response?.status === 202) {
          pendingDeleteIds.current.add(row.id);
          message.info(intl.formatMessage({ id: 'models.delete.pending' }));
          handleDeleteSuccess();
          return;
        }
        removeExpandedRowKey([row.id]);
        handleDeleteSuccess();
        handleSearch();
        message.success(intl.formatMessage({ id: 'common.message.success' }));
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
        const accepted: React.Key[] = [];
        let pending = false;
        let deleted = false;
        const res = await handleBatchRequest(
          rowSelection.selectedRowKeys,
          async (id: any) => {
            const response = await deleteModel(id);
            accepted.push(id);
            if (response?.status === 202) {
              pendingDeleteIds.current.add(id);
              pending = true;
            } else {
              deleted = true;
            }
          }
        );
        if (pending) {
          message.info(intl.formatMessage({ id: 'models.delete.pending' }));
        } else if (res.every((result) => result.status === 'fulfilled')) {
          message.success(intl.formatMessage({ id: 'common.message.success' }));
        }
        if (accepted.length) {
          removeSelectedKeys(accepted);
          handleDeleteSuccess();
        }
        if (deleted) handleSearch();
        return res;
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
        showSuccess: false,
        async onOk() {
          try {
            const response = await deleteModelInstance(row.id);
            if (response?.status === 202) {
              message.info(intl.formatMessage({ id: 'models.delete.pending' }));
              return;
            }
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
          message.success(intl.formatMessage({ id: 'common.message.success' }));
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
      return data.items || [];
    } catch (error) {
      return [];
    }
  }, []);

  const generateChildrenRequestAPI = useCallback((params: any) => {
    return `${MODELS_API}/${params.id}/instances`;
  }, []);

  const handleEdit = async (row: ListItem, realAction: PageActionType) => {
    const initialValues = generateFormValues(row, []);
    if (realAction === PageAction.EDIT) {
      openEditModal(initialValues, row);
    } else if (realAction === PageAction.COPY) {
      openDuplicateModal(initialValues, row);
    }
    saveScrollHeight();
  };

  const handleSelect = useMemoizedFn(async (val: any, row: ListItem) => {
    try {
      if (val === 'history') {
        saveScrollHeight();
        revisionHistory.open(row);
      }
      if (val === 'edit') {
        handleEdit(row, PageAction.EDIT);
      }
      if (val === 'copy') {
        handleEdit(row, PageAction.COPY);
      }
      if (val === 'delete') {
        handleDelete(row);
      }
      if (val === 'start') {
        if (!(await handleStartModel(row))) return;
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
          showSuccess: false,
          tips: row.scaling_schedule?.enabled
            ? intl.formatMessage({ id: 'models.scaling.pause.tip' })
            : undefined,
          async onOk() {
            if (await handleStopModel(row)) {
              onStop?.([row.id]);
              message.success(
                intl.formatMessage({ id: 'common.message.success' })
              );
            }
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
        const targetRoute = targetList.find(
          (target) =>
            target.model_id === row.id &&
            target.state === TargetStatusValueMap.Active
        );

        handleOpenPlayGround({
          categories: row.categories || [],
          name: targetRoute?.route_name || '',
          owner_principal_id: row.owner_principal_id
        });
      }
      if (val === 'metrics') {
        goToGrafana(row);
      }
      if (val === 'export') {
        exportDeployments([row.id]);
      }
    } catch (error) {
      // ignore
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
          list={list}
          currentExpanded={options.currentExpanded}
          modelData={options.parent}
          workerList={workerList}
          handleChildSelect={handleChildSelect}
          gridTemplate={options.gridTemplate}
          prefixWidth={options.prefixWidth}
          columns={options.columns}
        ></Instances>
      );
    },
    [workerList]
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
    const hasLinuxWorker = workerList.some(
      (worker) => _.toLower(worker.labels?.os) === 'linux'
    );

    if (config) {
      setOpenDeployModal({
        ...config,
        hasLinuxWorker: hasLinuxWorker
      });
    }
  };

  const getLifecycleKeys = useMemoizedFn((keys: React.Key[]) => {
    const selected = new Set(rowSelection.selectedRowKeys);
    return keys.filter(
      (id) => selected.has(id) && !pendingDeleteIds.current.has(id)
    );
  });

  const handleLifecycleBatch = (action: 'start' | 'stop') => {
    const requested = getLifecycleKeys(rowSelection.selectedRowKeys);
    if (!requested.length) {
      message.info(intl.formatMessage({ id: 'models.delete.pending' }));
      return;
    }
    const start = action === 'start';
    modalRef.current?.show({
      content: 'models.table.models',
      title: start ? 'common.title.start.confirm' : 'common.title.stop.confirm',
      okText: start ? 'common.button.start' : 'common.button.stop',
      operation: start ? 'common.start.confirm' : 'common.stop.confirm',
      showSuccess: false,
      tips: rowSelection.selectedRows.some(
        (row: ListItem) =>
          requested.includes(row.id) && row.scaling_schedule?.enabled
      )
        ? intl.formatMessage({
            id: start ? 'models.scaling.resume.tip' : 'models.scaling.pause.tip'
          })
        : undefined,
      async onOk() {
        // A watch update can mark a deployment for deletion while this dialog is open.
        const updatedIds: number[] = [];
        const update = start ? handleStartModel : handleStopModel;
        const results = await handleBatchRequest(
          getLifecycleKeys(requested),
          async (id) => {
            const modelId = Number(id);
            if (await update({ id: modelId })) {
              updatedIds.push(modelId);
            }
          }
        );
        if (updatedIds.length) {
          if (start) {
            onStart?.();
          } else {
            onStop?.(updatedIds);
          }
          if (results.every((result) => result.status === 'fulfilled')) {
            message.success(
              intl.formatMessage({ id: 'common.message.success' })
            );
          }
        }
        return results;
      }
    });
  };

  const handleActionSelect = (val: any) => {
    if (val === 'delete') {
      handleDeleteBatch();
    }
    if (val === 'start' || val === 'stop') {
      handleLifecycleBatch(val);
    }
    if (val === 'export') {
      exportDeployments(rowSelection.selectedRowKeys as number[]);
    }
  };

  const options = useMemo(() => {
    return {
      handleSelect,
      clusterList,
      sortOrder,
      targetList: targetList,
      onUpdateRoles: handleUpdateRoles
    };
  }, [handleSelect, clusterList, sortOrder, targetList, handleUpdateRoles]);

  const columns = useModelsColumns(options);

  const handleToggleExpandAll = useMemoizedFn((expanded: boolean) => {
    const keys = dataSource.map((item) => item.id);
    handleExpandAll(expanded, keys);
    if (expanded) {
      handleOnToggleExpandAll();
    }
  });

  const { noResourceResult } = useNoResourceResult({
    loadend: loadend,
    loading: loading,
    dataSource: dataSource,
    queryParams: queryParams,
    iconType: 'icon-rocket-launch1',
    title: intl.formatMessage({ id: 'noresult.deployments.title' }),
    noClusters: !clusterList.length,
    noWorkers: workerList.length === 0 && clusterList.length > 0,
    defaultContent: {
      subTitle: intl.formatMessage({ id: 'noresult.deployments.subTitle' }),
      noFoundText: intl.formatMessage({ id: 'noresult.mymodels.nofound' }),
      buttonText: intl.formatMessage({ id: 'models.table.button.deploy' }),
      onClick: () => handleClickDropdown({ key: 'catalog' })
    }
  });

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
            ></LeftFilters>
          }
          right={
            <Space size={16}>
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
                items={ButtonList}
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
        <SealTable
          tableName={PaginationKey.Deployments}
          columns={columns}
          scroll={{ x: true }}
          emptyMinHeight="calc(100vh - 300px)"
          sortDirections={TABLE_SORT_DIRECTIONS}
          dataSource={dataSource}
          rowSelection={rowSelection}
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
          empty={noResourceResult}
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
        onCancel={handleModalCancel}
        onOk={handleModalOk}
      ></UpdateModelModal>
      <DeployModal
        open={openDeployModal.show}
        action={PageAction.CREATE}
        title={intl.formatMessage({ id: 'models.button.deploy' })}
        source={openDeployModal.source}
        width={openDeployModal.width}
        isGGUF={openDeployModal.isGGUF}
        hasLinuxWorker={openDeployModal.hasLinuxWorker}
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
        status={openViewLogsModalStatus.currentData.status}
        url={openViewLogsModalStatus.currentData.url}
        tail={openViewLogsModalStatus.currentData.tail}
        id={openViewLogsModalStatus.currentData.id}
        modelId={openViewLogsModalStatus.currentData.modelId}
        open={openViewLogsModalStatus.open}
        onCancel={handleLogModalCancel}
      ></ViewLogsModal>
      <DeleteModal ref={modalRef}></DeleteModal>
    </div>
  );
};

export default Models;
