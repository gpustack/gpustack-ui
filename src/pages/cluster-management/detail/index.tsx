import { RequestNotice } from '@/pages/_components/monitoring';
import PageBreadcrumb from '@/pages/_components/page-breadcrumb';
import breadcrumbStyles from '@/pages/_components/page-breadcrumb/index.module.less';
import {
  tenantKey,
  useMonitoringTenant
} from '@/pages/llmodels/detail/hooks/use-monitoring-data';
import GPUList from '@/pages/resources/components/gpus';
import WorkerList from '@/pages/resources/components/workers';
import { timeScopeFromParams } from '@/pages/resources/detail/utils/navigation';
import { getGPUStackPlugin } from '@/plugins';
import { BaseSelect, HeaderLeft } from '@gpustack/core-ui';
import { useIntl, useNavigate, useSearchParams } from '@umijs/max';
import {
  Button,
  Flex,
  Result,
  Skeleton,
  Spin,
  Tabs,
  type TabsProps
} from 'antd';
import { useEffect, useState } from 'react';
import TopologyDrawer from '../components/topology';
import { useQueryClusterList } from '../services/use-query-cluster-list';
import ClusterHeader from './components/cluster-header';
import styles from './components/detail.module.less';
import { ClusterDetailContext } from './config/context';
import type { ClusterTab, TimeScope } from './config/types';
import { useClusterDetailData } from './hooks/use-cluster-detail-data';
import MonitoringTab from './monitoring-tab';
import OverviewTab from './overview-tab';

const ClusterDetailContent = ({
  clusterId,
  tenant,
  initialScope,
  initialTab
}: {
  clusterId: number;
  tenant: string;
  initialScope: TimeScope;
  initialTab: ClusterTab;
}) => {
  const intl = useIntl();
  const navigate = useNavigate();
  const data = useClusterDetailData(clusterId, tenant, initialScope);
  const [tab, setTab] = useState<string>(initialTab);
  const [topologyOpen, setTopologyOpen] = useState(false);
  const { clusterList, fetchClusterList, cancelRequest } =
    useQueryClusterList();

  useEffect(() => {
    fetchClusterList({ page: -1 });
    return () => {
      cancelRequest();
    };
  }, []);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  if (tenant !== tenantKey()) return <Skeleton active />;

  const current = data.detail.data;

  const handleClusterSwitch = (value: number) => {
    const params = new URLSearchParams();
    params.set('id', String(value));
    if (tab !== 'overview') params.set('tab', tab);
    if (data.scope.start != null && data.scope.end != null) {
      params.set('start', String(data.scope.start));
      params.set('end', String(data.scope.end));
    } else if (data.scope.window !== '1h') {
      params.set('window', data.scope.window);
    }
    navigate(`/resources/clusters/detail?${params.toString()}`, {
      replace: true
    });
  };

  const breadcrumbItems = [
    {
      title: (
        <a href="#/resources/clusters/list">
          {intl.formatMessage({ id: 'clusters.title' })}
        </a>
      )
    },
    {
      title:
        clusterList.length > 1 ? (
          <BaseSelect
            size="small"
            variant="borderless"
            options={clusterList}
            value={clusterId}
            style={{ minWidth: 120 }}
            popupMatchSelectWidth={false}
            onChange={handleClusterSwitch}
          />
        ) : (
          current?.name || intl.formatMessage({ id: 'resourceDetail.details' })
        )
    }
  ];

  type TabItem = NonNullable<TabsProps['items']>[number];
  const extraTabs = (getGPUStackPlugin()?.clusterDetail?.extraTabs?.(
    clusterId,
    intl
  ) ?? []) as TabItem[];

  return (
    <ClusterDetailContext.Provider value={{ ...data, tab, setTab }}>
      <HeaderLeft>
        <Flex align="center">
          <div className={breadcrumbStyles.breadcrumb}>
            <PageBreadcrumb items={breadcrumbItems} />
          </div>
        </Flex>
      </HeaderLeft>
      <Flex vertical gap={20} className={styles.page}>
        <RequestNotice state={data.detail} showLoading={false} />
        {!current ? (
          data.detail.loading ? (
            <Skeleton active />
          ) : (
            <Result
              status="404"
              title={intl.formatMessage({ id: 'resourceDetail.unavailable' })}
              extra={
                <Button onClick={() => void data.refresh()}>
                  {intl.formatMessage({ id: 'resourceDetail.refresh' })}
                </Button>
              }
            />
          )
        ) : (
          <Spin spinning={data.switching} size="middle">
            <Flex vertical gap={20}>
              <ClusterHeader
                onConfigureTopology={() => setTopologyOpen(true)}
              />
              <Tabs
                type="card"
                size="middle"
                activeKey={tab}
                onChange={(key) => setTab(key)}
                items={[
                  {
                    key: 'overview',
                    label: intl.formatMessage({
                      id: 'resourceDetail.overview'
                    }),
                    children: <OverviewTab />
                  },
                  {
                    key: 'monitoring',
                    label: intl.formatMessage({
                      id: 'resourceDetail.monitoring'
                    }),
                    children: <MonitoringTab />
                  },
                  {
                    key: 'workers',
                    label: intl.formatMessage({ id: 'resources.nodes' }),
                    children: (
                      <WorkerList
                        key={clusterId}
                        clusterId={clusterId}
                        source="clusterDetail"
                      />
                    )
                  },
                  {
                    key: 'gpus',
                    label: intl.formatMessage({ id: 'menu.resources.gpus' }),
                    children: (
                      <GPUList
                        key={clusterId}
                        clusterId={clusterId}
                        source="clusterDetail"
                      />
                    )
                  },
                  ...extraTabs
                ]}
              />
            </Flex>
            <TopologyDrawer
              open={topologyOpen}
              clusterId={current.id}
              clusterName={current.name}
              onClose={() => setTopologyOpen(false)}
            />
          </Spin>
        )}
      </Flex>
    </ClusterDetailContext.Provider>
  );
};

export default function ClusterDetailPage() {
  const [params] = useSearchParams();
  const tenant = useMonitoringTenant();
  const intl = useIntl();

  const rawId = params.get('id') || '';
  const valid = /^[1-9][0-9]*$/.test(rawId);
  const clusterId = valid ? Number(rawId) : 0;
  const initialScope = timeScopeFromParams(params);
  const requestedTab = params.get('tab');
  const initialTab: ClusterTab = (
    ['overview', 'monitoring', 'workers', 'gpus'] as const
  ).includes(requestedTab as ClusterTab)
    ? (requestedTab as ClusterTab)
    : 'overview';

  return valid ? (
    <ClusterDetailContent
      key={tenant}
      clusterId={clusterId}
      tenant={tenant}
      initialScope={initialScope}
      initialTab={initialTab}
    />
  ) : (
    <Result
      status="404"
      title={intl.formatMessage({ id: 'resourceDetail.unavailable' })}
    />
  );
}
