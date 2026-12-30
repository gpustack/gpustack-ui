import { mock } from 'node:test';
import {
  empty,
  queryList,
  stubModules,
  testWatchCreate
} from '../../../hooks/__tests__/helpers/list-page.mts';

mock.module('@/components/responsive-filters', {
  namedExports: { ResponsiveFilterBar: empty }
});
mock.module('@/pages/llmodels/hooks/use-run-benchmark', {
  namedExports: {
    useBenchmarkTargetInstance: () => ({ benchmarkTargetInstance: {} })
  }
});
stubModules(import.meta.url, {
  '../../cluster-management/services/use-query-cluster-list.tsx': {
    namedExports: {
      useQueryClusterList: () => ({
        fetchClusterList: async () => [],
        cancelRequest: empty,
        clusterList: []
      })
    }
  },
  '../apis/index.ts': {
    namedExports: {
      BENCHMARKS_API: '/benchmarks',
      createBenchmark: empty,
      deleteBenchmark: empty,
      queryBenchmarkList: queryList,
      updateBenchmark: empty
    }
  },
  '../components/add-benchmark-modal.tsx': null,
  '../components/left-actions.tsx': null,
  '../components/right-actions.tsx': null,
  '../components/view-logs-modal.tsx': null,
  '../config/index.ts': {
    namedExports: { datasetList: [], prepareBenchmarkSubmitParams: empty }
  },
  '../hooks/use-benchmark-columns.tsx': { defaultExport: () => [] },
  '../hooks/use-clone-benchmark.ts': { defaultExport: () => ({}) },
  '../hooks/use-column-settings.tsx': { defaultExport: () => ({}) },
  '../hooks/use-create-benchmark.ts': {
    defaultExport: () => ({ openBenchmarkModalStatus: {} })
  },
  '../hooks/use-view-logs.ts': {
    defaultExport: () => ({ openViewLogsModalStatus: {} })
  },
  '../services/clone-benchmark.ts': {
    namedExports: { cloneErrorMessage: empty, genBenchmarkCloneName: empty }
  },
  '../services/use-export-benchmark.ts': {
    namedExports: { useExportBenchmark: () => ({}) }
  },
  '../services/use-query-profiles.ts': {
    defaultExport: () => ({ fetchProfilesData: empty, cancelRequest: empty })
  },
  '../services/use-stop-benchmark.ts': { defaultExport: () => ({}) }
});

const { default: Benchmark } = await import('../index.tsx');

testWatchCreate('Benchmarks', Benchmark);
