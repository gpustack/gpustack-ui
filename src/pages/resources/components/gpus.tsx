import { PaginationKey, TABLE_SORT_DIRECTIONS } from '@/config/settings';
import useTableFetch from '@/hooks/use-table-fetch';
import PageBox from '@/pages/_components/page-box';
import { useQueryClusterList } from '@/pages/cluster-management/services/use-query-cluster-list';
import {
  FilterBar,
  IconFont,
  NoResult,
  Table as SealTable,
  type TableOrder
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Button, message } from 'antd';
import _ from 'lodash';
import { useEffect, useState } from 'react';
import {
  GPU_DEVICES_API,
  queryGpuDevicesList,
  updateGPUDevice,
  updateGPUDeviceLabels
} from '../apis';
import { GPUDeviceItem } from '../config/types';
import useGPUColumns from '../hooks/use-gpu-columns';
import useGPULabelOptions from '../hooks/use-gpu-label-options';
import useGPUMaintenance from '../hooks/use-gpu-maintenance';
import UpdateGPULabels from './update-gpu-labels';
import WorkerFilters from './worker-filters';

// Optional ``clusterId`` pins the list to a single cluster (used by
// the cluster-detail page) and hides the cluster-filter dropdown so
// the user can't change scope away from the cluster they're already
// inside.
interface GPUListProps {
  clusterId?: number;
  source?: 'clusterDetail';
}

const GPUList: React.FC<GPUListProps> = ({ clusterId, source }) => {
  const {
    dataSource,
    rowSelection,
    queryParams,
    extraStatus,
    sortOrder,
    fetchData,
    handlePageChange,
    handleTableChange,
    handleQueryChange,
    handleSearch,
    handleNameChange
  } = useTableFetch<GPUDeviceItem>({
    key: PaginationKey.GPUs,
    fetchAPI: queryGpuDevicesList,
    polling: true,
    API: GPU_DEVICES_API,
    defaultQueryParams: clusterId ? { cluster_id: clusterId } : undefined
  });
  const intl = useIntl();
  const { labelOptions, labelOptionsLoading, fetchLabelOptions } =
    useGPULabelOptions(queryParams.cluster_id);
  const { MaintenanceModal, handleStopMaintenance, setOpenStatus } =
    useGPUMaintenance({
      fetchData: () => {
        fetchData();
      }
    });
  const [clusterList, setClusterList] = useState<Global.BaseOption<number>[]>(
    []
  );
  const [batchLabelTargets, setBatchLabelTargets] = useState<string[]>([]);
  const [updateLabelsData, setUpdateLabelsData] = useState<{
    open: boolean;
    data: GPUDeviceItem;
  }>({
    open: false,
    data: {} as GPUDeviceItem
  });
  const { fetchClusterList } = useQueryClusterList({
    useStateData: false
  });

  const getClusterList = async () => {
    try {
      const items = await fetchClusterList({ page: -1 });
      const list = items?.map((item) => ({
        label: item.name,
        value: item.id
      }));
      setClusterList(list || []);
    } catch (error) {
      setClusterList([]);
    }
  };

  const handleClusterChange = (value: number) => {
    fetchLabelOptions(value);
    handleQueryChange({
      page: 1,
      cluster_id: value
    });
  };

  const handleLabelChange = (label: string[]) => {
    handleQueryChange({ page: 1, label });
  };

  const handleMaintenanceFilterChange = (maintenance?: boolean) => {
    handleQueryChange({ page: 1, maintenance });
  };

  const handleLabelFilter = useMemoizedFn((label: string) => {
    const selected: string[] = queryParams.label || [];
    if (!selected.includes(label)) {
      handleLabelChange([...selected, label]);
    }
  });

  const handleRefresh = () => {
    handleSearch();
    fetchLabelOptions(queryParams.cluster_id);
  };

  const handleUpdateLabelsOk = async (labels: Record<string, string>) => {
    try {
      if (batchLabelTargets.length) {
        if (!Object.keys(labels).length) {
          return;
        }
        await updateGPUDeviceLabels({
          gpu_ids: batchLabelTargets,
          labels
        });
        message.success(intl.formatMessage({ id: 'common.message.success' }));
        rowSelection?.clearSelections?.();
      } else {
        await updateGPUDevice(updateLabelsData.data.id, { labels });
        message.success(intl.formatMessage({ id: 'common.message.success' }));
      }
      fetchData();
      fetchLabelOptions(queryParams.cluster_id);
      setBatchLabelTargets([]);
      setUpdateLabelsData({ open: false, data: {} as GPUDeviceItem });
    } catch {
      // The global request handler reports the error; keep the form for retry.
    }
  };

  const handleCancelUpdateLabels = () => {
    setBatchLabelTargets([]);
    setUpdateLabelsData({
      ...updateLabelsData,
      open: false
    });
  };

  const handleUpdateLabelsByBatch = () => {
    const ids = (rowSelection?.selectedRowKeys || []) as string[];
    if (!ids.length) {
      return;
    }
    setBatchLabelTargets(ids);
    setUpdateLabelsData({
      open: true,
      data: {} as GPUDeviceItem
    });
  };

  const handleSelect = useMemoizedFn((val: string, record: GPUDeviceItem) => {
    if (val === 'edit') {
      setBatchLabelTargets([]);
      setUpdateLabelsData({
        open: true,
        data: { ...record }
      });
      return;
    }
    if (val === 'start_maintenance') {
      setOpenStatus({
        open: true,
        currentData: record
      });
      return;
    }
    if (val === 'stop_maintenance') {
      handleStopMaintenance(record);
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
        dataSource={dataSource.dataList}
        image={<IconFont type="icon-gpu1" />}
        filters={{
          ..._.omit(queryParams, ['sort_by']),
          maintenance:
            queryParams.maintenance === undefined
              ? undefined
              : String(queryParams.maintenance)
        }}
        noFoundText={intl.formatMessage({ id: 'noresult.gpus.nofound' })}
        title={intl.formatMessage({ id: 'noresult.gpus.title' })}
        subTitle={intl.formatMessage({ id: 'noresult.gpus.subTitle' })}
      ></NoResult>
    );
  };

  const columns = useGPUColumns({
    clusterList,
    loadend: dataSource.loadend,
    sortOrder,
    firstLoad: extraStatus.firstLoad,
    source,
    handleSelect,
    onLabelFilter: handleLabelFilter
  });

  useEffect(() => {
    getClusterList();
    fetchLabelOptions(queryParams.cluster_id);
  }, []);

  const selectedCount = rowSelection?.selectedRowKeys?.length || 0;

  return (
    <>
      <PageBox>
        <FilterBar
          styles={{
            root: { flexWrap: 'wrap', gap: 'var(--ant-margin-sm)' },
            left: { minWidth: 0, maxWidth: '100%' },
            right: { maxWidth: '100%' }
          }}
          left={
            <WorkerFilters
              label={queryParams.label}
              labelOptions={labelOptions}
              labelOptionsLoading={labelOptionsLoading}
              showCluster={source !== 'clusterDetail'}
              clusterOptions={clusterList}
              showMaintenance={true}
              maintenance={queryParams.maintenance}
              onNameChange={handleNameChange}
              onLabelChange={handleLabelChange}
              onClusterChange={handleClusterChange}
              onMaintenanceChange={handleMaintenanceFilterChange}
              onRefresh={handleRefresh}
            />
          }
          right={
            source === 'clusterDetail' ? (
              <></>
            ) : (
              <Button
                icon={<IconFont type="icon-tag-outlined" />}
                disabled={!selectedCount}
                onClick={handleUpdateLabelsByBatch}
              >
                {intl.formatMessage({ id: 'resources.gpu.setLabels' })}
                {selectedCount > 0 ? ` (${selectedCount})` : ''}
              </Button>
            )
          }
          buttonText={intl.formatMessage({ id: 'resources.button.create' })}
          selectHolder={intl.formatMessage({ id: 'clusters.filterBy.cluster' })}
          handleSearch={handleRefresh}
          handleInputChange={handleNameChange}
          handleSelectChange={handleClusterChange}
          selectOptions={clusterList}
          showSelect={source !== 'clusterDetail'}
        ></FilterBar>
        <SealTable
          tableName={
            source === 'clusterDetail'
              ? 'ClusterDetailGPUs'
              : PaginationKey.GPUs
          }
          columns={columns}
          sortDirections={TABLE_SORT_DIRECTIONS}
          showSorterTooltip={false}
          scroll={{ x: true }}
          dataSource={dataSource.dataList}
          loading={dataSource.loading}
          loadend={dataSource.loadend}
          rowKey="id"
          rowSelection={source === 'clusterDetail' ? undefined : rowSelection}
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
        <UpdateGPULabels
          open={updateLabelsData.open}
          onOk={handleUpdateLabelsOk}
          onCancel={handleCancelUpdateLabels}
          batch={batchLabelTargets.length > 0}
          count={batchLabelTargets.length}
          data={{
            name: updateLabelsData.data.id
              ? `${updateLabelsData.data.name} (${updateLabelsData.data.worker_name}:${updateLabelsData.data.index})`
              : '',
            labels: updateLabelsData.data.labels || {}
          }}
        />
        {MaintenanceModal}
      </PageBox>
    </>
  );
};

export default GPUList;
