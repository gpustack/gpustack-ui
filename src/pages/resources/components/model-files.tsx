import { modelsExpandKeysAtom } from '@/atoms/models';
import { PageAction } from '@/config';
import { PaginationKey, TABLE_SORT_DIRECTIONS } from '@/config/settings';
import useTableFetch from '@/hooks/use-table-fetch';
import PageBox from '@/pages/_components/page-box';
import { createModel } from '@/pages/llmodels/apis';
import DeployModal from '@/pages/llmodels/components/deployment/deploy-modal';
import DownloadModal from '@/pages/llmodels/components/download';
import { modelSourceMap } from '@/pages/llmodels/config';
import {
  modalConfig,
  onLineSourceOptions
} from '@/pages/llmodels/config/button-actions';
import { SourceType } from '@/pages/llmodels/config/types';
import { backendOptionsMap } from '@/pages/llmodels/constants/backend-parameters';
import useCheckBackend from '@/pages/llmodels/hooks/use-check-backend';
import {
  useGenerateWorkerOptions,
  type WorkerOption
} from '@/pages/llmodels/hooks/use-form-initial-values';
import useRecognizeAudio from '@/pages/llmodels/hooks/use-recognize-audio';
import {
  DeleteModal,
  FilterBar,
  IconFont,
  NoResult,
  Table as SealTable,
  useAppUtils,
  useBodyScroll,
  type TableOrder
} from '@gpustack/core-ui';
import { useIntl, useNavigate } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { message } from 'antd';
import { useAtom } from 'jotai';
import _ from 'lodash';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  MODEL_FILES_API,
  deleteModelFile,
  downloadModelFile,
  queryModelFilesList,
  retryDownloadModelFile
} from '../apis';
import { WorkerStatusMap } from '../config';
import { ModelFile as ListItem } from '../config/types';
import useFilesColumns from '../hooks/use-files-columns';
import {
  buildBatchDeleteCheckConfig,
  buildSingleDeleteCheckConfig,
  resolveDeleteCleanup
} from './model-files-delete';

const filterPattern = /^(.*?)(?:-\d+-of-\d+)?(\.gguf)?$/;

const DEPLOY_ERROR_MESSAGE_MAP = {
  worker_not_found: 'resources.modelfiles.deploy.workerNotFound',
  cluster_not_found: 'resources.modelfiles.deploy.clusterNotFound',
  fetch_failed: 'resources.modelfiles.deploy.workerLoadFailed'
} as const;

const ModelFiles = () => {
  const { identifyModelTask } = useRecognizeAudio();
  const { checkCurrentbackend } = useCheckBackend();
  const {
    getWorkerOptionList,
    resolveWorkerForDeploy,
    workerOptions,
    clusterList,
    workersList
  } = useGenerateWorkerOptions();
  const { saveScrollHeight, restoreScrollHeight } = useBodyScroll();
  const [modelsExpandKeys, setModelsExpandKeys] = useAtom(modelsExpandKeysAtom);
  const navigate = useNavigate();
  const modelFilesByIdRef = useRef<Map<string | number, ListItem>>(new Map());
  const deployRequestIdRef = useRef(0);
  const mountedRef = useRef(true);
  const isLoadingWorkersRef = useRef(false);
  const hasLoadedWorkersRef = useRef(false);
  const attemptedMissingWorkerIdsRef = useRef<Set<number>>(new Set());
  const [workersFetchCount, setWorkersFetchCount] = useState(0);
  const deleteModelFileSafely = useMemoizedFn(
    async (id: string | number, params: { checked: boolean }) => {
      const record = modelFilesByIdRef.current.get(id);
      return deleteModelFile(id, {
        checked: resolveDeleteCleanup(record, Boolean(params?.checked))
      });
    }
  );
  const {
    dataSource,
    rowSelection,
    queryParams,
    sortOrder,
    modalRef,
    fetchData,
    handleDelete,
    handleDeleteBatch,
    handlePageChange,
    handleTableChange,
    handleSearch,
    handleNameChange,
    handleQueryChange
  } = useTableFetch<ListItem>({
    key: PaginationKey.ModelFiles,
    events: ['UPDATE', 'DELETE', 'CREATE'],
    fetchAPI: queryModelFilesList,
    deleteAPI: deleteModelFileSafely,
    API: MODEL_FILES_API,
    watch: true,
    updateManually: true,
    contentForDelete: 'resources.modelfiles.modelfile'
  });

  useEffect(() => {
    const next = new Map(modelFilesByIdRef.current);
    for (const item of dataSource.dataList) {
      next.set(item.id, item);
    }
    for (const item of (rowSelection.selectedRows || []) as ListItem[]) {
      if (item?.id !== undefined) {
        next.set(item.id, item);
      }
    }
    modelFilesByIdRef.current = next;
  }, [dataSource.dataList, rowSelection.selectedRows]);
  const intl = useIntl();
  const { showSuccess } = useAppUtils();
  const [downloadModalStatus, setDownloadModalStatus] = useState<{
    show: boolean;
    width: number | string;
    source: string;
  }>({
    show: false,
    width: 600,
    source: modelSourceMap.huggingface_value
  });
  const [openDeployModal, setOpenDeployModal] = useState<{
    show: boolean;
    width: number | string;
    source: SourceType;
    initialValues: any;
    isGGUF?: boolean;
  }>({
    show: false,
    width: 600,
    source: modelSourceMap.local_path_value as SourceType,
    initialValues: {},
    isGGUF: false
  });

  const loadWorkerOptions = useMemoizedFn(async () => {
    if (isLoadingWorkersRef.current) {
      return;
    }
    isLoadingWorkersRef.current = true;
    let succeeded = false;
    try {
      await getWorkerOptionList();
      succeeded = true;
    } catch {
      // Ignore error; handled by global request handler or retried on next update.
    } finally {
      isLoadingWorkersRef.current = false;
      hasLoadedWorkersRef.current = true;
      if (succeeded && mountedRef.current) {
        setWorkersFetchCount((count) => count + 1);
      }
    }
  });

  useEffect(() => {
    mountedRef.current = true;
    loadWorkerOptions();
    return () => {
      mountedRef.current = false;
      deployRequestIdRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (!hasLoadedWorkersRef.current || isLoadingWorkersRef.current) {
      return;
    }
    const knownWorkerIds = new Set(workersList.map((worker) => worker.value));
    for (const id of knownWorkerIds) {
      attemptedMissingWorkerIdsRef.current.delete(id);
    }
    const missingWorkerIds = Array.from(
      new Set(
        dataSource.dataList
          .map((item) => item.worker_id)
          .filter(
            (workerId): workerId is number =>
              typeof workerId === 'number' &&
              !knownWorkerIds.has(workerId) &&
              !attemptedMissingWorkerIdsRef.current.has(workerId)
          )
      )
    );
    if (!missingWorkerIds.length) {
      return;
    }
    for (const workerId of missingWorkerIds) {
      attemptedMissingWorkerIdsRef.current.add(workerId);
    }
    loadWorkerOptions();
  }, [dataSource.dataList, workersList, workersFetchCount]);

  const extractFileName = (name: string) => {
    return name.replace(filterPattern, '$1');
  };

  const handleWorkerChange = (value: number) => {
    handleQueryChange({
      page: 1,
      worker_id: value
    });
  };

  const handleRefresh = () => {
    attemptedMissingWorkerIdsRef.current.clear();
    handleSearch();
  };

  const checkIsGGUF = (record: ListItem) => {
    const isGGUF = _.includes(record.resolved_paths?.[0], 'gguf');
    const isOllama = !!record.ollama_library_model_name;
    return isGGUF || isOllama;
  };

  const getModelInfo = (record: ListItem) => {
    if (record.source === modelSourceMap.huggingface_value) {
      return {
        source: modelSourceMap.huggingface_value,
        huggingface_repo_id: record.huggingface_repo_id,
        huggingface_filename: record.huggingface_filename
      };
    }

    if (record.source === modelSourceMap.modelscope_value) {
      return {
        source: modelSourceMap.modelscope_value,
        model_scope_model_id: record.model_scope_model_id,
        model_scope_file_path: record.model_scope_file_path
      };
    }
    return {
      source: modelSourceMap.local_path_value,
      local_path: record.resolved_paths?.[0]
    };
  };

  const generateInitialValues = (
    record: ListItem,
    gpuOptions: any[],
    worker?: WorkerOption
  ) => {
    const isGGUF = checkIsGGUF(record);
    const audioModelTag = identifyModelTask(
      record.source,
      record.resolved_paths?.[0]
    );

    const name = _.toLower(
      _.split(
        record.huggingface_repo_id ||
          record.ollama_library_model_name ||
          record.model_scope_model_id ||
          record.local_path,
        /[\\/]/
      ).pop()
    );

    // select the worker current model file is downloaded to.
    const resolvedWorker =
      worker ?? _.find(workersList, { value: record.worker_id });
    const targetWorker = resolvedWorker?.labels?.['worker-name'];

    return {
      cluster_id: resolvedWorker?.cluster_id,
      ...getModelInfo(record),
      worker_selector: targetWorker
        ? {
            'worker-name': targetWorker
          }
        : {},
      name: extractFileName(name),
      backend: checkCurrentbackend({
        isGGUF: !audioModelTag && isGGUF,
        isAudio: !!audioModelTag,
        gpuOptions: gpuOptions,
        defaultBackend: backendOptionsMap.vllm
      }),
      isGGUF: !audioModelTag && isGGUF
    };
  };

  const handleSelect = useMemoizedFn(async (val: any, record: ListItem) => {
    try {
      if (val === 'delete') {
        modelFilesByIdRef.current.set(record.id, record);
        handleDelete(
          {
            ...record,
            name: record.resolved_paths?.[0]
          },
          {
            checkConfig: buildSingleDeleteCheckConfig(record)
          }
        );
      } else if (val === 'retry') {
        await retryDownloadModelFile(record.id);
        showSuccess();
      } else if (val === 'deploy') {
        const requestId = ++deployRequestIdRef.current;
        const resolved = await resolveWorkerForDeploy(record.worker_id);
        if (requestId !== deployRequestIdRef.current) {
          return;
        }
        if (resolved.status !== 'ok') {
          const messageId = DEPLOY_ERROR_MESSAGE_MAP[resolved.status];
          message.error(intl.formatMessage({ id: messageId }));
          return;
        }

        saveScrollHeight();

        const initialValues = generateInitialValues(
          record,
          [],
          resolved.worker
        );
        setOpenDeployModal((prev) => ({
          ...prev,
          initialValues: initialValues,
          isGGUF: initialValues.isGGUF,
          show: true
        }));
      }
    } catch (error) {
      // console.log('error', error);
    }
  });

  const handleClickDropdown = (item: any) => {
    const config = modalConfig[item.key];
    if (config) {
      setDownloadModalStatus({ ...config });
    }
  };

  const handleTableSort = (order: TableOrder | Array<TableOrder>) => {
    handleTableChange({}, {}, order, { action: 'sort' });
  };

  const renderEmpty = () => {
    return (
      <NoResult
        minHeight="calc(100vh - 300px)"
        loading={dataSource.loading}
        loadend={dataSource.loadend}
        dataSource={dataSource.dataList}
        image={<IconFont type="icon-files" />}
        filters={_.omit(queryParams, ['sort_by'])}
        noFoundText={intl.formatMessage({ id: 'noresult.modelfiles.nofound' })}
        title={intl.formatMessage({ id: 'noresult.modelfiles.title' })}
        subTitle={intl.formatMessage({ id: 'noresult.modelfiles.subTitle' })}
      ></NoResult>
    );
  };

  const handleDownloadCancel = () => {
    setDownloadModalStatus({
      ...downloadModalStatus,
      show: false
    });
  };

  const handleDownload = async (data: any) => {
    try {
      await downloadModelFile(data);
      setDownloadModalStatus({
        ...downloadModalStatus,
        show: false
      });
      fetchData();
      showSuccess();
    } catch (error) {
      // console.log('error', error);
    }
  };

  const handleDeployModalCancel = () => {
    deployRequestIdRef.current += 1;
    setOpenDeployModal((prev) => ({
      ...prev,
      show: false
    }));
    restoreScrollHeight();
  };

  const handleDeleteByBatch = () => {
    const selectedRecords = rowSelection.selectedRowKeys
      .map((key) => modelFilesByIdRef.current.get(key as string | number))
      .filter((item): item is ListItem => Boolean(item));
    handleDeleteBatch({
      checkConfig: buildBatchDeleteCheckConfig(selectedRecords)
    });
  };

  const handleCreateModel = async (data: any) => {
    try {
      const modelData = await createModel({
        data
      });
      setOpenDeployModal({
        ...openDeployModal,
        show: false
      });
      message.success(intl.formatMessage({ id: 'common.message.success' }));
      setModelsExpandKeys([modelData.id]);
      navigate('/models/deployments');
    } catch (error) {
      // console.log('error', error);
    }
  };

  const columns = useFilesColumns({
    handleSelect,
    sortOrder,
    workersList
  });

  const readyWorkers = useMemo(() => {
    return workerOptions.map((item) => ({
      ...item,
      children: item.children?.filter(
        (child) => child.state === WorkerStatusMap.ready
      )
    }));
  }, [workerOptions]);

  return (
    <>
      <PageBox>
        <FilterBar
          actionType="dropdown"
          selectHolder={intl.formatMessage({ id: 'resources.filter.worker' })}
          inputHolder={intl.formatMessage({ id: 'resources.filter.path' })}
          buttonText={intl.formatMessage({
            id: 'resources.modelfiles.download'
          })}
          handleSelectChange={handleWorkerChange}
          handleDeleteByBatch={handleDeleteByBatch}
          handleClickPrimary={handleClickDropdown}
          handleSearch={handleRefresh}
          selectOptions={workersList}
          handleInputChange={handleNameChange}
          rowSelection={rowSelection}
          actionItems={onLineSourceOptions}
          showSelect={true}
        ></FilterBar>
        <SealTable
          tableName={PaginationKey.ModelFiles}
          rowKey="id"
          sortDirections={TABLE_SORT_DIRECTIONS}
          showSorterTooltip={false}
          scroll={{ x: true }}
          onTableSort={handleTableSort}
          dataSource={dataSource.dataList}
          loading={dataSource.loading}
          loadend={dataSource.loadend}
          rowSelection={rowSelection}
          columns={columns}
          empty={renderEmpty()}
          emptyMinHeight="calc(100vh - 300px)"
          pagination={{
            showSizeChanger: true,
            pageSize: queryParams.perPage,
            current: queryParams.page,
            total: dataSource.total,
            hideOnSinglePage: queryParams.perPage === 10,
            onChange: handlePageChange,
            size: 'middle'
          }}
        ></SealTable>
        <DeleteModal ref={modalRef}></DeleteModal>
        <DownloadModal
          onCancel={handleDownloadCancel}
          onOk={handleDownload}
          title={intl.formatMessage({ id: 'resources.modelfiles.download' })}
          open={downloadModalStatus.show}
          source={downloadModalStatus.source}
          width={downloadModalStatus.width}
          workerOptions={readyWorkers}
          workersList={workersList}
        ></DownloadModal>
        <DeployModal
          deploymentType="modelFiles"
          title={intl.formatMessage({ id: 'models.button.deploy' })}
          onCancel={handleDeployModalCancel}
          onOk={handleCreateModel}
          open={openDeployModal.show}
          action={PageAction.CREATE}
          source={openDeployModal.source}
          width={openDeployModal.width}
          initialValues={openDeployModal.initialValues}
          isGGUF={openDeployModal.isGGUF}
          clusterList={clusterList}
        ></DeployModal>
      </PageBox>
    </>
  );
};

export default ModelFiles;
