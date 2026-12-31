import { useQueryClusterList } from '@/pages/cluster-management/services/use-query-cluster-list';
import _ from 'lodash';
import { useEffect, useMemo } from 'react';

// fleet-wide cluster id -> name lookups for the list and detail pages,
// derived from the shared query hook — it owns request cancellation,
// so superseded and unmount-time fetches are aborted instead of
// writing state late. Worker names and IPs are hydrated directly on
// cache service / instance responses to avoid fleet-wide GET /workers?page=-1.
const useClusterWorkerNames = () => {
  const { clusterList, fetchClusterList } = useQueryClusterList();

  useEffect(() => {
    fetchClusterList({ page: -1 }).catch(() => {});
  }, []);

  const clusterNameMap = useMemo(
    () => _.fromPairs(clusterList.map((item) => [item.id, item.name])),
    [clusterList]
  );

  return {
    clusterNameMap,
    // the shared hook's rows already carry {label, value}
    clusterOptions: clusterList
  };
};

export default useClusterWorkerNames;
