import { HeaderLeft, usePageContentStyle } from '@/pages/_components/page-box';
import { queryWorker } from '@/pages/resources/apis';
import { IconFont } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Segmented, Tabs } from 'antd';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DeploymentsContext,
  type DeploymentResourcesStatus
} from './config/deploments-context';
import ModelView from './deployments';
import useFormInitialValues from './hooks/use-form-initial-values';
import { createWorkerLookup } from './hooks/use-instance-workers';
import InstanceView from './instance-view';
import { subscribeModelChanges } from './model-changes';

const TabsValueMap = {
  ModelView: 'modelView',
  InstanceView: 'instanceView'
};

const LLModels: React.FC = () => {
  const intl = useIntl();
  const { generateFormValues, clusterList, getClusterList } =
    useFormInitialValues();
  const [lookupWorker] = useState(() => createWorkerLookup(queryWorker));
  const [activeKey, setActiveKey] = useState(TabsValueMap.ModelView);
  const modelViewRef = useRef<any>(null);
  const instanceViewRef = useRef<any>(null);
  const [deploymentResourcesStatus, setDeploymentResourcesStatus] =
    useState<DeploymentResourcesStatus>('loading');
  const resourcesRequest = useRef<Promise<void>>();

  const refreshDeploymentResources = useMemoizedFn(() => {
    if (resourcesRequest.current) return resourcesRequest.current;
    setDeploymentResourcesStatus('loading');
    const request = getClusterList({ reportFailure: true })
      .then(
        () => setDeploymentResourcesStatus('ready'),
        (error) =>
          setDeploymentResourcesStatus(
            error?.response?.status === 403 ? 'forbidden' : 'failed'
          )
      )
      .finally(() => {
        resourcesRequest.current = undefined;
      });
    resourcesRequest.current = request;
    return request;
  });

  useEffect(() => {
    void refreshDeploymentResources();
  }, []);

  const handleTabChange = useMemoizedFn((key: string) => {
    if (key === TabsValueMap.ModelView) {
      modelViewRef.current?.resumeRequestsOnPageActive();
      instanceViewRef.current?.cancelRequestsOnPageInactive();
    }
    if (key === TabsValueMap.InstanceView) {
      instanceViewRef.current?.resumeRequestsOnPageActive();
      modelViewRef.current?.cancelRequestsOnPageInactive();
    }
    setActiveKey(key);
  });

  const title = useMemo(() => {
    return (
      <div className="flex items-center">
        <span
          className="flex-center"
          style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
        >
          {intl.formatMessage({ id: 'menu.models.deployment' })}
        </span>
        <Segmented
          shape="round"
          style={{
            backgroundColor: 'var(--ant-color-fill-secondary)',
            fontSize: 13
          }}
          size="middle"
          className="m-l-24 font-400"
          options={[
            {
              label: intl.formatMessage({ id: 'models.table.modelView' }),
              value: TabsValueMap.ModelView,
              icon: <IconFont type={'icon-models'}></IconFont>
            },
            {
              label: intl.formatMessage({ id: 'models.table.instanceView' }),
              value: TabsValueMap.InstanceView,
              icon: <IconFont type={'icon-instance-outline'}></IconFont>
            }
          ]}
          value={activeKey}
          onChange={handleTabChange}
        ></Segmented>
      </div>
    );
  }, [activeKey, intl]);

  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (document.visibilityState === 'visible') {
        if (document.querySelector('[data-paused-model-watch]')) return;
        if (activeKey === TabsValueMap.ModelView) {
          modelViewRef.current?.resumeRequestsOnPageActive();
        }
        if (activeKey === TabsValueMap.InstanceView) {
          instanceViewRef.current?.resumeRequestsOnPageActive();
        }
      } else {
        if (activeKey === TabsValueMap.ModelView) {
          modelViewRef.current?.cancelRequestsOnPageInactive();
        }
        if (activeKey === TabsValueMap.InstanceView) {
          instanceViewRef.current?.cancelRequestsOnPageInactive();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [activeKey]);

  useEffect(
    () =>
      subscribeModelChanges(() => {
        if (
          document.visibilityState !== 'visible' ||
          document.querySelector('[data-paused-model-watch]')
        )
          return;
        const view =
          activeKey === TabsValueMap.ModelView ? modelViewRef : instanceViewRef;
        view.current?.resumeRequestsOnPageActive();
      }),
    [activeKey]
  );

  usePageContentStyle({ padding: 0 });

  return (
    <>
      <HeaderLeft>{title}</HeaderLeft>
      <DeploymentsContext.Provider
        value={{
          generateFormValues,
          clusterList,
          lookupWorker,
          deploymentResourcesStatus,
          refreshDeploymentResources
        }}
      >
        <Tabs
          renderTabBar={() => <></>}
          items={[
            {
              key: TabsValueMap.ModelView,
              label: intl.formatMessage({ id: 'models.table.modelView' }),
              children: <ModelView ref={modelViewRef}></ModelView>
            },
            {
              key: TabsValueMap.InstanceView,
              label: intl.formatMessage({ id: 'models.table.instanceView' }),
              children: (
                <InstanceView
                  ref={instanceViewRef}
                  active={activeKey === TabsValueMap.InstanceView}
                />
              )
            }
          ]}
          activeKey={activeKey}
        ></Tabs>
      </DeploymentsContext.Provider>
    </>
  );
};

export default LLModels;
