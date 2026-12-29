import { usePublishAssistantContext } from '@/components/assistant/page-context';
import ToolbarConfigProvider from '@/components/toolbar-config-provider';
import {
  AutoTooltip,
  BaseSelect,
  DeleteModal,
  PageBreadcrumb
} from '@gpustack/core-ui';
import { Link, useIntl, useNavigate, useSearchParams } from '@umijs/max';
import { useMemoizedFn, useThrottleFn } from 'ahooks';
import { Flex } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
import { HeaderLeft } from '../_components/page-box';
import breadcrumbStyles from '../_components/page-breadcrumb/index.module.less';
import { deleteBenchmark } from './apis';
import BenchmarkStateTag from './components/benchmark-state-tag';
import DashboardLink from './components/dashboard-link';
import DetailContent from './components/detail-content';
import FadeIn from './components/fade-in';
import RowActions from './components/row-actions';
import ViewLogsModal from './components/view-logs-modal';
import DetailContext from './config/detail-context';
import { BenchmarkListItem } from './config/types';
import useCloneBenchmark from './hooks/use-clone-benchmark';
import useViewLogs from './hooks/use-view-logs';
import { useExportBenchmark } from './services/use-export-benchmark';
import useQueryBenchmarkList from './services/use-query-benchmarks';
import useQueryDetail from './services/use-query-detail';
import useQueryProfiles from './services/use-query-profiles';
import useStopBenchmark from './services/use-stop-benchmark';
import useWatchBenchmarkDetail from './services/use-watch-detail';

const benchmarkListPath = '/models/benchmark';

const Details: React.FC = () => {
  const modalRef = useRef<any>(null);
  const [benchmarkSelectOpen, setBenchmarkSelectOpen] = useState(false);
  const navigate = useNavigate();
  const intl = useIntl();
  const {
    dataList: benchmarkList,
    fetchData: fetchBenchmarkList,
    cancelRequest: cancelBenchmarkRequest
  } = useQueryBenchmarkList();
  const {
    profilesOptions,
    fetchProfilesData,
    cancelRequest: cancelProfilesRequest
  } = useQueryProfiles();
  const { loading, detailData, cancelRequest, fetchData } = useQueryDetail();
  const { openViewLogsModal, closeViewLogsModal, openViewLogsModalStatus } =
    useViewLogs();
  const { handleStopBenchmark } = useStopBenchmark();
  const { exportData, exportConfig } = useExportBenchmark();
  const { cloneBenchmarkOnList } = useCloneBenchmark();
  const [searchParams] = useSearchParams();
  const id = searchParams.get('id');
  const hasCurrentDetail = id != null && detailData?.id === Number(id);
  const [activeTab, setActiveTab] = useState('summary');
  usePublishAssistantContext(
    hasCurrentDetail && detailData
      ? {
          resource: 'benchmark',
          resource_id: detailData.id,
          name: detailData.name?.slice(0, 160),
          model_id: detailData.model_id || undefined,
          tab: activeTab
        }
      : undefined
  );
  const requestedName = searchParams.get('name');
  const name = hasCurrentDetail
    ? detailData.name
    : requestedName ||
      benchmarkList.find((item) => item.id === Number(id))?.name ||
      `${intl.formatMessage({ id: 'benchmark.title' })} #${id || '—'}`;
  const currentId = id ? Number(id) : undefined;
  const benchmarkOptions = benchmarkList.some(
    (item) => item.value === currentId
  )
    ? benchmarkList.map((item) =>
        item.value === currentId ? { ...item, label: name } : item
      )
    : currentId
      ? [{ value: currentId, label: name }, ...benchmarkList]
      : benchmarkList;

  // Bumped on each live refresh so the Summary tab re-pulls the per-point
  // results (which don't ride the row's stream).
  const [refreshToken, setRefreshToken] = useState(0);

  // The watch stream fires on every row write — progress ticks ~1s while the
  // partial sync only lands new points ~10s — so throttle the authoritative
  // re-pull. `trailing` guarantees the final (terminal) state still lands.
  const { run: handleLiveRefresh } = useThrottleFn(
    () => {
      if (id) {
        fetchData(id);
      }
      setRefreshToken((token) => token + 1);
    },
    { wait: 3000, leading: true, trailing: true }
  );

  useWatchBenchmarkDetail({
    id: id ? Number(id) : null,
    onChange: handleLiveRefresh
  });

  const handleOnChange = (value: number, option: any) => {
    const params = new URLSearchParams({
      id: String(value),
      name: String(option.label)
    });
    navigate(`/models/benchmark/detail?${params}`, {
      state: 'benchmark-details',
      replace: true
    });
  };

  const renderBenchmarkLabel = useMemoizedFn(
    ({ label }: { label: React.ReactNode }) => (
      <AutoTooltip
        ghost
        showTitle
        style={{ width: 'fit-content' }}
        tooltipProps={{ open: benchmarkSelectOpen ? false : undefined }}
      >
        {label}
      </AutoTooltip>
    )
  );

  const breadcrumbItems = [
    {
      title: (
        <Link to={benchmarkListPath}>
          {intl.formatMessage({ id: 'benchmark.title' })}
        </Link>
      )
    },
    {
      title: (
        <BaseSelect
          size="small"
          variant="borderless"
          options={benchmarkOptions}
          value={currentId}
          aria-label={name}
          showSearch={{ optionFilterProp: 'label' }}
          style={{ width: 'fit-content', maxWidth: '100%' }}
          // The read-only input overlays the selected label when closed.
          styles={{
            input: { pointerEvents: benchmarkSelectOpen ? 'auto' : 'none' },
            popup: {
              root: {
                maxWidth: 'calc(100vw - 2 * var(--ant-padding))'
              }
            }
          }}
          popupMatchSelectWidth={false}
          popupAlign={{ overflow: { shiftX: true, adjustY: true } }}
          labelRender={renderBenchmarkLabel}
          onOpenChange={setBenchmarkSelectOpen}
          onChange={handleOnChange}
        ></BaseSelect>
      )
    }
  ];

  const handleDelete = (row: BenchmarkListItem) => {
    modalRef.current?.show({
      content: 'benchmark.title',
      operation: 'common.delete.single.confirm',
      name: row.name,
      async onOk() {
        await deleteBenchmark(row.id);
        fetchBenchmarkList({ page: -1 }).then((items) => {
          if (items.length === 0) {
            navigate(benchmarkListPath, { replace: true });
          } else {
            handleOnChange(items[0].id, {
              value: items[0].id,
              label: items[0].name
            });
          }
        });
      }
    });
  };

  const handleSelect = useMemoizedFn((val: any, row: BenchmarkListItem) => {
    if (val === 'delete') {
      handleDelete({ ...row, name: row.name });
    } else if (val === 'clone') {
      // The create drawer lives on the list page; hand this run over and let it
      // open pre-filled there.
      cloneBenchmarkOnList(row);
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

  useEffect(() => {
    document.title = `${intl.formatMessage({ id: 'benchmark.title' })} - ${name}`;
  }, [name, intl]);

  useEffect(() => {
    fetchBenchmarkList({ page: -1 });
    fetchProfilesData();
    return () => {
      cancelBenchmarkRequest();
      cancelProfilesRequest();
    };
  }, []);

  useEffect(() => {
    if (id) {
      fetchData(id);
    } else {
      cancelRequest();
    }
  }, [id]);

  return (
    <>
      <HeaderLeft>
        {/* Run status sits next to the name so it's visible on every tab; it
            updates live via the watch-driven detailData refresh. */}
        <Flex align="center" gap={12}>
          <div className={breadcrumbStyles.breadcrumb}>
            <PageBreadcrumb items={breadcrumbItems} />
          </div>
          <BenchmarkStateTag data={hasCurrentDetail ? detailData : null} />
        </Flex>
      </HeaderLeft>
      <DetailContext.Provider
        value={{
          detailData: (hasCurrentDetail ? detailData : {}) as typeof detailData,
          clusterList: [],
          loading: loading,
          id: Number(id),
          profilesOptions: profilesOptions,
          refreshToken: refreshToken
        }}
      >
        <DetailContent
          activeKey={activeTab}
          onChange={setActiveTab}
          tabBarExtraContent={{
            right: hasCurrentDetail ? (
              <FadeIn>
                <ToolbarConfigProvider>
                  <Flex align="center" gap={8}>
                    <DashboardLink id={detailData.id} />
                    <RowActions
                      page="detail"
                      record={detailData as any}
                      handleSelect={handleSelect}
                    />
                  </Flex>
                </ToolbarConfigProvider>
              </FadeIn>
            ) : null
          }}
        />
      </DetailContext.Provider>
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

export default Details;
