import { mock } from 'node:test';
import {
  empty,
  queryList,
  stubModules,
  testWatchCreate
} from '../../../../hooks/__tests__/helpers/list-page.mts';

mock.module('@/atoms/clusters', {
  namedExports: { clusterSessionAtom: null }
});
mock.module('@/pages/cluster-management/config', {
  namedExports: { ProviderValueMap: {} }
});
mock.module('@/pages/cluster-management/services/use-query-cluster-list', {
  namedExports: {
    useQueryClusterList: () => ({
      fetchClusterList: empty,
      cancelRequest: empty,
      clusterList: []
    })
  }
});
stubModules(import.meta.url, {
  '../../storage/apis/index.ts': {
    namedExports: { queryGPUServiceStorage: async () => ({ items: [] }) }
  },
  '../apis/index.ts': {
    namedExports: {
      GPU_SERVICE_INSTANCES_API: '/gpu-instances',
      deleteGPUServiceInstance: empty,
      queryGPUServiceInstances: queryList,
      startGPUServiceInstance: empty,
      stopGPUServiceInstance: empty
    }
  },
  '../components/add-modal.tsx': null,
  '../components/view-events-modal.tsx': null,
  '../components/view-logs-modal.tsx': null,
  '../config/index.ts': { namedExports: { batchActionList: [] } },
  '../hooks/use-create-instance.ts': {
    defaultExport: () => ({ openInstanceModalStatus: {} })
  },
  '../hooks/use-instances-columns.tsx': { defaultExport: () => [] },
  '../hooks/use-view-events.ts': {
    defaultExport: () => ({ openViewEventsModalStatus: {} })
  },
  '../hooks/use-view-logs.ts': {
    defaultExport: () => ({ openViewLogsModalStatus: {} })
  },
  '../services/use-create-instance.ts': { defaultExport: () => ({}) },
  '../services/use-query-instance-metrics.ts': { defaultExport: () => ({}) },
  '../services/use-update-instance.ts': { defaultExport: () => ({}) }
});

const { default: Instances } = await import('../index.tsx');

testWatchCreate('GPU Instances', Instances);
