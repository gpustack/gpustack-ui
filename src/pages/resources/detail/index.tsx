import { usePublishAssistantContext } from '@/components/assistant/page-context';
import { RequestNotice } from '@/pages/_components/monitoring';
import PageBreadcrumb from '@/pages/_components/page-breadcrumb';
import breadcrumbStyles from '@/pages/_components/page-breadcrumb/index.module.less';
import {
  tenantKey,
  useMonitoringTenant
} from '@/pages/llmodels/detail/hooks/use-monitoring-data';
import { gpuDeviceLabel } from '@/pages/llmodels/detail/utils/resources';
import { HeaderLeft } from '@gpustack/core-ui';
import { useLocation, useSearchParams } from '@umijs/max';
import { Button, Flex, Result, Skeleton, Tabs } from 'antd';
import { useCallback, useState } from 'react';
import styles from './components/detail.module.less';
import GpuSwitcher from './components/gpu-switcher';
import ResourceHeader from './components/resource-header';
import { ResourceContext } from './config/context';
import type {
  MonitoringFocus,
  ResourceTab,
  ResourceTarget,
  TimeScope
} from './config/types';
import ConfigurationTab from './configuration-tab';
import { useResourceDetail } from './hooks/use-resource-detail';
import { useResourceIntl } from './hooks/use-resource-intl';
import InstancesTab from './instances-tab';
import MonitoringTab from './monitoring-tab';
import OverviewTab from './overview-tab';
import TopologyTab from './topology-tab';
import {
  parseResourceTab,
  resourceHref,
  timeScopeFromParams
} from './utils/navigation';
import { rdmaPortKey } from './utils/rdma';

const DetailPage = ({
  target,
  tenant,
  initialScope,
  initialTab
}: {
  target: ResourceTarget;
  tenant: string;
  initialScope: TimeScope;
  initialTab: ResourceTab;
}) => {
  const data = useResourceDetail(target, tenant, initialScope);
  const [tab, setTab] = useState(initialTab);
  const [monitoringFocus, setMonitoringFocus] =
    useState<MonitoringFocus | null>(null);
  const navigateToMonitoringPort = useCallback(
    (adapter: string, port: number) => {
      setMonitoringFocus({
        section: 'network',
        portKey: rdmaPortKey(adapter, port)
      });
      setTab('monitoring');
    },
    []
  );
  const clearMonitoringFocus = useCallback(() => {
    setMonitoringFocus(null);
  }, []);
  const handleTabChange = (nextTab: ResourceTab) => {
    if (nextTab !== 'monitoring') setMonitoringFocus(null);
    setTab(nextTab);
  };
  const t = useResourceIntl();
  const current = data.detail.data;
  usePublishAssistantContext(
    target.kind === 'worker' && current && tenant === tenantKey()
      ? {
          resource: 'worker',
          resource_id: current.worker.id,
          name: current.worker.name.slice(0, 160),
          tab
        }
      : undefined
  );
  if (tenant !== tenantKey()) return <Skeleton active />;
  const selectedDevice = current?.selected_device_id
    ? current.devices.find((d) => d.id === current.selected_device_id)
    : undefined;
  const breadcrumbItems =
    current && selectedDevice
      ? [
          {
            title: <a href="#/resources/gpus">{t('gpus')}</a>
          },
          {
            title: (
              <a
                href={resourceHref(
                  { kind: 'worker', id: String(current.worker.id) },
                  data.scope
                )}
              >
                {current.worker.name}
              </a>
            )
          },
          {
            title:
              current.devices.length > 1 ? (
                <GpuSwitcher
                  workerId={current.worker.id}
                  device={selectedDevice}
                  devices={current.devices}
                  scope={data.scope}
                  tab={tab}
                />
              ) : (
                `${gpuDeviceLabel(selectedDevice, t('chip'))} · ${selectedDevice.name}`
              )
          }
        ]
      : [
          {
            title: (
              <a
                href={`#/resources/${target.kind === 'gpu' ? 'gpus' : 'workers'}`}
              >
                {t(target.kind === 'gpu' ? 'gpus' : 'workers')}
              </a>
            )
          },
          {
            title: current ? current.worker.name : t('details')
          }
        ];
  return (
    <ResourceContext.Provider
      value={{
        ...data,
        tab,
        setTab: handleTabChange,
        monitoringFocus,
        navigateToMonitoringPort,
        clearMonitoringFocus
      }}
    >
      <HeaderLeft>
        <Flex align="center">
          <div className={breadcrumbStyles.breadcrumb}>
            <PageBreadcrumb items={breadcrumbItems} />
          </div>
        </Flex>
      </HeaderLeft>
      <Flex vertical gap={16} className={styles.page}>
        <RequestNotice state={data.detail} showLoading={false} />
        {!current ? (
          data.detail.loading ? (
            <Skeleton active />
          ) : (
            <Result
              status={
                (data.detail.error as any)?.response?.status === 403
                  ? '403'
                  : '404'
              }
              title={t('unavailable')}
              style={{
                minHeight: 'calc(100vh - 300px)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center'
              }}
              extra={
                <Button onClick={() => void data.refresh()}>
                  {t('refresh')}
                </Button>
              }
            />
          )
        ) : (
          <>
            <ResourceHeader
              key={JSON.stringify([
                current.worker.id,
                current.worker.owner_principal_id,
                current.worker.cluster_id
              ])}
            />
            <Tabs
              type="card"
              size="middle"
              activeKey={tab}
              onChange={(key) => handleTabChange(key as ResourceTab)}
              items={[
                {
                  key: 'overview',
                  label: t('overview'),
                  children: <OverviewTab />
                },
                {
                  key: 'monitoring',
                  label: t('monitoring'),
                  children: <MonitoringTab />
                },
                ...(target.kind === 'worker'
                  ? [
                      {
                        key: 'topology',
                        label: t('topology'),
                        children: <TopologyTab />
                      }
                    ]
                  : []),
                {
                  key: 'instances',
                  label: t('modelsAndInstances'),
                  children: <InstancesTab />
                },
                {
                  key: 'configuration',
                  label: t(
                    target.kind === 'gpu' ? 'hardware' : 'configuration'
                  ),
                  children: <ConfigurationTab />
                }
              ]}
            />
          </>
        )}
      </Flex>
    </ResourceContext.Provider>
  );
};
export default function ResourceDetailPage() {
  const [params] = useSearchParams(),
    location = useLocation(),
    tenant = useMonitoringTenant();
  const kind = location.pathname.includes('/gpus/') ? 'gpu' : 'worker';
  const target: ResourceTarget = {
    kind,
    id: params.get('worker_id') || params.get('id') || '',
    deviceId: kind === 'gpu' ? params.get('device_id') || undefined : undefined
  };
  const initialScope = timeScopeFromParams(params);
  const initialTab = parseResourceTab(params.get('tab'), kind);
  const t = useResourceIntl();
  const valid =
    target.id.length > 0 &&
    target.id.length < 512 &&
    ((kind === 'gpu' && !target.deviceId) || /^[1-9][0-9]*$/.test(target.id));
  return valid ? (
    <DetailPage
      key={JSON.stringify([
        location.key,
        tenant,
        target,
        initialScope,
        initialTab
      ])}
      target={target}
      tenant={tenant}
      initialScope={initialScope}
      initialTab={initialTab}
    />
  ) : (
    <Result
      status="404"
      title={t('unavailable')}
      style={{
        minHeight: 'calc(100vh - 300px)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center'
      }}
    />
  );
}
