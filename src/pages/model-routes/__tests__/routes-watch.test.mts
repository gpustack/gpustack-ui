import { mock } from 'node:test';
import {
  empty,
  queryList,
  stubModules,
  testWatchCreate
} from '../../../hooks/__tests__/helpers/list-page.mts';

mock.module('@/atoms/clusters', { namedExports: { expandKeysAtom: [] } });
mock.module('@/atoms/routes', {
  namedExports: { registerRouteConfigAtom: { create: false } }
});
stubModules(import.meta.url, {
  '../../../components/plugin-extra-fields.tsx': null,
  '../../llmodels/apis/index.ts': {
    namedExports: { queryModelsList: async () => ({ items: [] }) }
  },
  '../../llmodels/components/access-control-modal/index.tsx': null,
  '../../llmodels/components/api-access-info.tsx': null,
  '../apis/index.ts': {
    namedExports: {
      MODEL_ROUTES: '/model-routes',
      MODEL_ROUTE_TARGETS: '/model-route-targets',
      createModelRoute: empty,
      deleteModelRoute: empty,
      deleteModelRouteTarget: empty,
      queryModelRoutes: queryList,
      queryRouteTargets: empty,
      setRouteTargetAsFallback: empty,
      updateModelRoute: empty
    }
  },
  '../components/add-route-modal.tsx': null,
  '../components/route-targets.tsx': null,
  '../hooks/use-access-control.ts': {
    defaultExport: () => ({ openAccessControlModalStatus: {} })
  },
  '../hooks/use-create-route.ts': {
    defaultExport: () => ({ openRouteModalStatus: {} })
  },
  '../hooks/use-open-playground.ts': { defaultExport: () => ({}) },
  '../hooks/use-routes-columns.tsx': { defaultExport: () => [] },
  '../hooks/use-target-source-models.tsx': {
    defaultExport: () => ({ sourceModels: [], fetchSourceModels: empty })
  },
  '../hooks/use-view-api-info.ts': {
    defaultExport: () => ({ apiAccessInfo: {} })
  },
  '../plugin.tsx': {
    namedExports: {
      ModelRouteConfigActionMount: empty,
      getModelRouteConfigActions: () => []
    }
  }
});

const { default: ModelRoutes } = await import('../index.tsx');

testWatchCreate('Model Routes', ModelRoutes);
