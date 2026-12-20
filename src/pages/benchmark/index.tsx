import { ResponsiveFilterBar } from '@/components/responsive-filters';
import { PageAction } from '@/config';
import { PaginationKey, TABLE_SORT_DIRECTIONS } from '@/config/settings';
import useTableFetch from '@/hooks/use-table-fetch';
import { useBenchmarkTargetInstance } from '@/pages/llmodels/hooks/use-run-benchmark';
import {
  DeleteModal,
  IconFont,
  NoResult,
  Table as SealTable,
  type TableOrder
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { message } from 'antd';
import { isAxiosError } from 'axios';
import _ from 'lodash';
import { useEffect } from 'react';
import PageBox from '../_components/page-box';
import { useQueryClusterList } from '../cluster-management/services/use-query-cluster-list';
import {
  BENCHMARKS_API,
  createBenchmark,
  deleteBenchmark,
  queryBenchmarkList,
  updateBenchmark
} from './apis';
import AddBenchmarkModal from './components/add-benchmark-modal';
import LeftActions from './components/left-actions';
import RightActions from './components/right-actions';
import ViewLogsModal from './components/view-logs-modal';
import { datasetList, prepareBenchmarkSubmitParams } from './config';
import { FormData, BenchmarkListItem as ListItem } from './config/types';
import useBenchmarkColumns from './hooks/use-benchmark-columns';
import useCloneBenchmark from './hooks/use-clone-benchmark';
import useColumnSettings from './hooks/use-column-settings';
import useCreateBenchmark from './hooks/use-create-benchmark';
import useViewLogs from './hooks/use-view-logs';
import {
  createBenchmarkClone,
  genBenchmarkCloneName
} from './services/clone-benchmark';
import { useExportBenchmark } from './services/use-export-benchmark';
import useQueryProfiles from './services/use-query-profiles';
import useStopBenchmark from './services/use-stop-benchmark';

const Benchmark: React.FC = () => {
  const {
    dataSource,
    rowSelection,
    queryParams,
    sortOrder,
    modalRef,
    handleDelete,
    handleDeleteBatch,
    fetchData,
    handlePageChange,
    handleTableChange,
    handleQueryChange,
    handleSearch,
    handleNameChange
  } = useTableFetch<ListItem>({
    key: PaginationKey.Benchmarks,
    fetchAPI: queryBenchmarkList,
    deleteAPI: deleteBenchmark,
    API: BENCHMARKS_API,
    watch: true,
    contentForDelete: 'menu.models.benchmark'
  });
  const intl = useIntl();
  const { openBenchmarkModal, closeBenchmarkModal, openBenchmarkModalStatus } =
    useCreateBenchmark();
  const { openViewLogsModal, closeViewLogsModal, openViewLogsModalStatus } =
    useViewLogs();
  const { handleStopBenchmark } = useStopBenchmark();
  const { exportData, exportConfig } = useExportBenchmark();
  const {
    fetchClusterList,
    cancelRequest: cancelClusterRequest,
    clusterList
  } = useQueryClusterList();
  const { benchmarkTargetInstance } = useBenchmarkTargetInstance();
  const { cloneSource, clearCloneSource } = useCloneBenchmark();
  const {
    profilesOptions,
    fetchProfilesData,
    cancelRequest: cancelProfilesRequest
  } = useQueryProfiles();
  const { columns: metricColumns, columnGroups } = useColumnSettings({
    contentHeight: 320,
    clusterList,
    profileOptions: profilesOptions
  });
  useEffect(() => {
    fetchProfilesData();
    fetchClusterList({ page: -1 }).then(() => {
      // Clone raised from the detail page, which has no drawer of its own: the
      // row travelled here in an atom. Cleared on open so coming back to the
      // list later doesn't re-open the drawer.
      if (cloneSource) {
        handleClone(cloneSource);
        clearCloneSource();
      } else if (benchmarkTargetInstance.model_name) {
        openBenchmarkModal(
          PageAction.CREATE,
          intl.formatMessage({ id: 'benchmark.button.add' })
        );
      }
    });
    return () => {
      cancelClusterRequest();
      cancelProfilesRequest();
    };
  }, []);

  const handleAddBenchmark = () => {
    openBenchmarkModal(
      PageAction.CREATE,
      intl.formatMessage({ id: 'benchmark.button.add' })
    );
  };

  const handleModalOk = async (data: FormData) => {
    // Expand `slo_targets`, strip UI-only fields (`dataset_worker_*`,
    // `sharegpt_filter_enabled`), and normalize `env` (omitting empty objects).
    const params = prepareBenchmarkSubmitParams(data) as FormData;
    const { action, currentData } = openBenchmarkModalStatus;
    const clone = action === PageAction.CREATE && currentData;
    try {
      if (action === PageAction.EDIT) {
        await updateBenchmark({
          data: {
            ...params
          },
          id: currentData!.id
        });
      } else if (clone) {
        await createBenchmarkClone(params, clone.name);
      } else {
        await createBenchmark({ data: params });
      }
      fetchData();
      closeBenchmarkModal();
      message.success(intl.formatMessage({ id: 'common.message.success' }));
    } catch (error) {
      if (clone) {
        // Automatic retries suppress intermediate errors. Show only the final failure.
        if (params.name === clone.name) {
          message.error(
            (isAxiosError<{ message: string }>(error) &&
              error.response?.data?.message) ||
              (error instanceof Error && error.message) ||
              intl.formatMessage({ id: 'common.text.error' })
          );
        }
        return false;
      }
      closeBenchmarkModal();
    }
    return true;
  };

  const handleModalCancel = () => {
    closeBenchmarkModal();
  };

  const handleEdit = (row: ListItem) => {
    openBenchmarkModal(
      PageAction.EDIT,
      intl.formatMessage({ id: 'benchmark.button.edit' }),
      row
    );
  };

  const handleClone = (row: ListItem) => {
    openBenchmarkModal(
      PageAction.CREATE,
      intl.formatMessage({ id: 'benchmark.button.clone' }),
      { ...row, name: genBenchmarkCloneName(row.name) }
    );
  };

  const handleSelect = useMemoizedFn((val: any, row: ListItem) => {
    if (val === 'edit') {
      handleEdit(row);
    } else if (val === 'clone') {
      handleClone(row);
    } else if (val === 'delete') {
      handleDelete({ ...row, name: row.name });
    } else if (val === 'viewlog') {
      openViewLogsModal(row);
    } else if (val === 'stop') {
      handleStopBenchmark(row.id);
    } else if (val === 'export-config') {
      exportConfig([row.id], row.name);
    } else if (val === 'export') {
      exportData([row.id], row.name);
    }
  });

  const handleTableSort = (order: TableOrder | Array<TableOrder>) => {
    handleTableChange({}, {}, order, { action: 'sort' });
  };

  const renderEmpty = () => {
    return (
      <NoResult
        minHeight="calc(100vh - 300px)"
        loading={dataSource.loading}
        loadend={dataSource.loadend}
        dataSource={[]}
        image={<IconFont type="icon-speed" />}
        filters={_.omit(queryParams, ['sort_by'])}
        noFoundText={intl.formatMessage({
          id: 'noresult.benchmark.nofound'
        })}
        title={intl.formatMessage({ id: 'noresult.benchmark.title' })}
        subTitle={intl.formatMessage({
          id: 'noresult.benchmark.subTitle'
        })}
        onClick={handleAddBenchmark}
        buttonText={intl.formatMessage({ id: 'noresult.button.add' })}
      ></NoResult>
    );
  };

  const columns = useBenchmarkColumns({
    sortOrder,
    columns: metricColumns,
    handleSelect
  });

  const handleExportData = () => {
    exportData(rowSelection.selectedRowKeys);
  };

  return (
    <>
      <PageBox>
        <ResponsiveFilterBar
          showSelect={false}
          handleSearch={handleSearch}
          // Required by FilterBar, but unreachable here: passing `left` replaces
          // the bar's own search input, and the name filter lives in LeftActions.
          handleInputChange={handleNameChange}
          rowSelection={rowSelection}
          widths={{ input: 300 }}
          left={
            <LeftActions
              handleSearch={handleSearch}
              handleQueryChange={handleQueryChange}
              filters={queryParams}
            ></LeftActions>
          }
          right={
            <RightActions
              handleDeleteByBatch={handleDeleteBatch}
              handleClickPrimary={handleAddBenchmark}
              handleExport={handleExportData}
              handleExportConfig={() =>
                exportConfig(rowSelection.selectedRowKeys)
              }
              clusterList={clusterList}
              onImported={() => fetchData()}
              buttonText={intl.formatMessage({
                id: 'benchmark.button.add'
              })}
              rowSelection={rowSelection}
            />
          }
        ></ResponsiveFilterBar>
        <SealTable
          tableName={PaginationKey.Benchmarks}
          columns={columns}
          dataSource={dataSource.dataList}
          rowSelection={rowSelection}
          loading={dataSource.loading}
          loadend={dataSource.loadend}
          sortDirections={TABLE_SORT_DIRECTIONS}
          showSorterTooltip={false}
          rowKey="id"
          scroll={{ x: true }}
          columnSettings={{
            groups: columnGroups,
            width: 420,
            maxHeight: 320
          }}
          onTableSort={handleTableSort}
          empty={renderEmpty()}
          emptyMinHeight="calc(100vh - 300px)"
          pagination={{
            size: 'middle',
            showSizeChanger: true,
            pageSize: queryParams.perPage,
            current: queryParams.page,
            total: dataSource.total,
            hideOnSinglePage: queryParams.perPage === 10,
            onChange: handlePageChange
          }}
        ></SealTable>
      </PageBox>

      <AddBenchmarkModal
        clusterList={clusterList}
        open={openBenchmarkModalStatus.open}
        action={openBenchmarkModalStatus.action}
        title={openBenchmarkModalStatus.title}
        currentData={openBenchmarkModalStatus.currentData}
        profilesOptions={profilesOptions}
        datasetList={datasetList}
        onCancel={handleModalCancel}
        onOk={handleModalOk}
      ></AddBenchmarkModal>
      <ViewLogsModal
        open={openViewLogsModalStatus.open}
        benchmark={openViewLogsModalStatus.benchmark}
        url={openViewLogsModalStatus.url}
        tail={openViewLogsModalStatus.tail}
        onCancel={closeViewLogsModal}
      ></ViewLogsModal>
      <DeleteModal ref={modalRef}></DeleteModal>
    </>
  );
};

export default Benchmark;
