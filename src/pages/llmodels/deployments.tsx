import { PaginationKey } from '@/config/settings';
import { usePaginationStatus } from '@/hooks/use-pagination-status';
import { queryRouteTargets } from '@/pages/model-routes/apis';
import { opensWithoutReplicas } from '@/plugins/deployments';
import {
  applyWatchChanges,
  createPaginatedWatchStream,
  reconcileWatchPage,
  recordWatchChanges,
  type WatchChanges
} from '@/utils/paginated-watch';
import {
  TableOrder,
  TableProvider,
  useChunkRequest,
  useTableMultiSort,
  useUpdateChunkedList
} from '@gpustack/core-ui';
import { useAccess } from '@umijs/max';
import { useDebounceFn, useMemoizedFn } from 'ahooks';
import _ from 'lodash';
import qs from 'query-string';
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState
} from 'react';
import {
  MODELS_API,
  MODEL_INSTANCE_API,
  queryModelsInstances,
  queryModelsList
} from './apis';
import TableList from './components/table-list';
import { useDeploymentsContext } from './config/deploments-context';
import { ListItem } from './config/types';
import { shouldRefreshPDListStatus } from './utils/deployment-lifecycle';
import { withStandIns } from './utils/rows-without-replicas';

const MODEL_WATCH_EVENTS = ['UPDATE', 'DELETE', 'CREATE'] as const;

const mergeDeploymentWatchItem = (
  incoming: ListItem,
  previous: ListItem
): ListItem => {
  // The watch sends runtime rows without calculated PD summaries.
  // Keep those summaries from the last paged read until the next read.
  if (!incoming.disaggregation) {
    return incoming;
  }
  const hasRevisionStatus = incoming.pd_revision_status != null;
  const hasMembershipUpdate = incoming.pd_membership_update != null;
  if (hasRevisionStatus && hasMembershipUpdate) {
    return incoming;
  }
  return {
    ...incoming,
    pd_revision_status: hasRevisionStatus
      ? incoming.pd_revision_status
      : previous?.pd_revision_status,
    pd_membership_update: hasMembershipUpdate
      ? incoming.pd_membership_update
      : previous?.pd_membership_update
  };
};

const Models = forwardRef((props, ref) => {
  const canSaveRecipe = !!useAccess().canSeeOrgAdmin;
  const { deploymentResourcesStatus, refreshDeploymentResources } =
    useDeploymentsContext();
  const { pagination, setPagination } = usePaginationStatus(
    PaginationKey.Deployments
  );
  const { sortOrder, handleMultiSortChange } = useTableMultiSort();
  const { setChunkRequest, createAxiosToken } = useChunkRequest();
  const { setChunkRequest: setModelInstanceChunkRequest } = useChunkRequest();
  const [targetList, setTargetList] = useState<any[]>([]);
  const [modelInstances, setModelInstances] = useState<any[]>([]);
  const [dataSource, setDataSource] = useState<{
    dataList: ListItem[];
    deletedIds: number[];
    loading: boolean;
    loadend: boolean;
    total: number;
    error?: 'failed' | 'forbidden';
  }>({
    dataList: [],
    deletedIds: [],
    loading: true,
    loadend: false,
    total: 0
  });
  const chunkRequedtRef = useRef<any>();
  const chunkInstanceRequedtRef = useRef<any>();
  const cacheDataListRef = useRef<ListItem[]>([]);
  const pendingWatchChangesRef = useRef<WatchChanges<ListItem> | null>(null);
  const watchGenerationRef = useRef(0);
  const modelsWatchActiveRef = useRef(false);
  const streamsSuspendedRef = useRef(false);
  const isPageHidden = useRef(false);
  const pdStatusRefreshTimer = useRef<ReturnType<typeof setTimeout>>();
  const silentSearchTimer = useRef<ReturnType<typeof setTimeout>>();
  const instancesToken = useRef<any>();
  const targetsToken = useRef<any>();
  const hasExpandedRows = useRef(false);
  const instanceWatchActive = useRef(false);
  const instanceWatchGenRef = useRef(0);
  const isCurrentInstanceWatch = (generation: number) =>
    !isPageHidden.current && generation === instanceWatchGenRef.current;
  const modelRequest = useRef<ReturnType<typeof createAxiosToken>>();
  const [queryParams, setQueryParams] = useState({
    page: 1,
    perPage: 10,
    search: '',
    cluster_id: 0,
    categories: [],
    state: '',
    sort_by: '',
    ...pagination
  });
  const queryParamsRef = useRef(queryParams);

  const {
    updateChunkedList: updateInstanceChunkedList,
    cacheDataListRef: cacheInsDataListRef
  } = useUpdateChunkedList({
    dataList: modelInstances,
    limit: 100,
    setDataList: setModelInstances
  });

  const [filterValues, setFilterValues] = useState<any>({});

  const getAllRouteTargets = useMemoizedFn(async () => {
    try {
      targetsToken.current?.cancel?.();
      targetsToken.current = createAxiosToken();
      const res: any = await queryRouteTargets(
        {},
        { token: targetsToken.current.token, skipErrorHandler: true }
      );
      if (!isPageHidden.current) {
        setTargetList(res?.items || []);
      }
    } catch (error) {
      // ignore
    }
  });

  const getAllModelInstances = useMemoizedFn(async () => {
    const generation = instanceWatchGenRef.current;
    try {
      instancesToken.current?.cancel?.();
      const request = createAxiosToken();
      instancesToken.current = request;
      const params = {
        page: -1
      };
      const res: any = await queryModelsInstances(params, {
        token: request.token
      });
      if (
        !isCurrentInstanceWatch(generation) ||
        request !== instancesToken.current
      )
        return;
      cacheInsDataListRef.current = res.items || [];
      setModelInstances(res.items || []);
    } catch (error) {
      // ignore
    }
  });

  const fetchData = useMemoizedFn(
    async (params?: {
      loadingVal?: boolean;
      query?: {
        page: number;
        perPage: number;
        search: string;
        categories: any[];
        sort_by: string;
      };
    }) => {
      const { loadingVal, query } = params || {};
      const watchChanges: WatchChanges<ListItem> = new Map();
      pendingWatchChangesRef.current = watchChanges;
      modelRequest.current?.cancel?.();
      const request = createAxiosToken();
      modelRequest.current = request;
      const isCurrent = () =>
        modelRequest.current === request && !isPageHidden.current;
      setDataSource((previous) => ({
        ...previous,
        loading: loadingVal ?? true
      }));
      try {
        const currentQuery = query || queryParamsRef.current;
        const requestParams = {
          ..._.pickBy(currentQuery, (val: any) => !!val),
          include_pd_status: true
        };
        const options = { cancelToken: request.token, skipErrorHandler: true };
        let res = await queryModelsList(requestParams, options);
        if (!isCurrent()) return false;

        // if the current page is beyond total page, fetch again
        if (
          !res.items.length &&
          requestParams.page > res.pagination.totalPage &&
          res.pagination.totalPage > 0
        ) {
          const fallbackPage = res.pagination.totalPage;
          const newParams = {
            ...requestParams,
            page: fallbackPage
          };
          res = await queryModelsList(newParams, options);
          if (!isCurrent()) return false;
          const nextQuery = { ...queryParamsRef.current, page: fallbackPage };
          queryParamsRef.current = nextQuery;
          setQueryParams(nextQuery);
        }

        const dataList = applyWatchChanges(
          res.items || [],
          watchChanges,
          mergeDeploymentWatchItem
        );
        cacheDataListRef.current = dataList;
        setDataSource({
          dataList,
          loading: false,
          loadend: true,
          total: res.pagination.total,
          deletedIds: []
        });
        return true;
      } catch (error) {
        if (isCurrent()) {
          const status = (error as { response?: { status?: number } })?.response
            ?.status;
          cacheDataListRef.current = [];
          setDataSource({
            dataList: [],
            loading: false,
            loadend: false,
            total: 0,
            deletedIds: [],
            error: status === 403 ? 'forbidden' : 'failed'
          });
        }
        return false;
      } finally {
        if (modelRequest.current === request) {
          pendingWatchChangesRef.current = null;
        }
      }
    }
  );

  const { run: debounceFetchData, cancel: cancelDebouncedFetch } =
    useDebounceFn(
      () => {
        if (!isPageHidden.current) {
          void fetchData({ loadingVal: false });
        }
      },
      { wait: 1000, maxWait: 3000 }
    );

  const handleQueryChange = (params: any) => {
    const nextQuery = {
      ...queryParamsRef.current,
      ...params
    };
    cancelDebouncedFetch();
    queryParamsRef.current = nextQuery;
    setQueryParams(nextQuery);
    return fetchData({ query: nextQuery });
  };

  const handlePageChange = useMemoizedFn(
    (page: number, pageSize: number | undefined) => {
      console.log('page change', page, pageSize);
      void handleQueryChange({
        page: page,
        perPage: pageSize || 10
      });
      setPagination({
        perPage: pageSize || 10
      });
    }
  );

  const updateHandler = useMemoizedFn((list: any[]) => {
    for (const data of list) {
      const row = data.data ?? data.collection?.[0];
      const previous = row?.disaggregation
        ? cacheDataListRef.current.find((item: ListItem) => item.id === row.id)
        : undefined;
      if (
        previous &&
        shouldRefreshPDListStatus(data.changed_fields) &&
        !isPageHidden.current &&
        pdStatusRefreshTimer.current === undefined
      ) {
        pdStatusRefreshTimer.current = setTimeout(() => {
          pdStatusRefreshTimer.current = undefined;
          if (!isPageHidden.current) void fetchData({ loadingVal: false });
        }, 350);
      }
    }

    recordWatchChanges(
      pendingWatchChangesRef.current,
      list,
      MODEL_WATCH_EVENTS
    );
    const { dataList, needsRefresh, deletedIds } = reconcileWatchPage(
      cacheDataListRef.current,
      list,
      {
        events: MODEL_WATCH_EVENTS,
        sortBy: queryParamsRef.current.sort_by,
        mergeItem: mergeDeploymentWatchItem
      }
    );
    if (dataList !== cacheDataListRef.current) {
      cacheDataListRef.current = dataList;
      setDataSource((previous) => ({
        ...previous,
        dataList,
        deletedIds
      }));
    }
    if (needsRefresh && !isPageHidden.current) {
      debounceFetchData();
    }
  });

  const updateInstanceHandler = (list: any) => {
    // filter the data
    _.each(list, (data: any) => {
      updateInstanceChunkedList(data);
    });
  };

  const cancelModelsChunkRequest = () => {
    modelsWatchActiveRef.current = false;
    watchGenerationRef.current += 1;
    cancelDebouncedFetch();
    chunkRequedtRef.current?.current?.cancel?.();
  };

  const createModelsChunkRequest = useMemoizedFn(async () => {
    cancelModelsChunkRequest();
    const generation = watchGenerationRef.current;
    const isCurrentWatch = () =>
      !isPageHidden.current && generation === watchGenerationRef.current;
    try {
      // The watch follows the same merged host and plugin filters as the
      // paged read, including explicit clears, but watches every page.
      const query = _.omit(queryParamsRef.current, [
        'page',
        'perPage',
        'sort_by'
      ]);
      const stream = createPaginatedWatchStream(
        (list: any[]) => {
          if (isCurrentWatch()) updateHandler(list);
        },
        () => {
          if (isCurrentWatch()) {
            cancelDebouncedFetch();
            void fetchData({ loadingVal: false });
          }
        }
      );
      chunkRequedtRef.current = setChunkRequest({
        url: `${MODELS_API}?${qs.stringify(_.pickBy(query, (val: any) => !!val))}`,
        ...stream
      });
      modelsWatchActiveRef.current = true;
    } catch (error) {
      // ignore
    }
  });

  const createModelsInstanceChunkRequest = useMemoizedFn(
    (generation: number) => {
      if (!isCurrentInstanceWatch(generation)) return;
      chunkInstanceRequedtRef.current?.current?.cancel?.();
      try {
        chunkInstanceRequedtRef.current = setModelInstanceChunkRequest({
          url: `${MODEL_INSTANCE_API}`,
          params: {},
          handler(list) {
            if (isCurrentInstanceWatch(generation)) updateInstanceHandler(list);
          },
          beforeReconnect() {
            // treat the reconnect snapshot as the new baseline, otherwise
            // instances deleted while the stream was down linger in the cache
            // (their DELETE events are never re-sent)
            if (isCurrentInstanceWatch(generation))
              cacheInsDataListRef.current = [];
          }
        });
      } catch (error) {
        instanceWatchActive.current = false;
        // ignore
      }
    }
  );

  const stopModelsInstanceWatch = useMemoizedFn(() => {
    instanceWatchGenRef.current += 1;
    instanceWatchActive.current = false;
    chunkInstanceRequedtRef.current?.current?.cancel?.();
    instancesToken.current?.cancel?.();
  });

  const startModelsInstanceWatch = useMemoizedFn(async () => {
    if (isPageHidden.current || instanceWatchActive.current) return;
    // Mark active before awaiting so rapid expand clicks don't open two streams.
    instanceWatchActive.current = true;
    const generation = ++instanceWatchGenRef.current;
    await getAllModelInstances();
    createModelsInstanceChunkRequest(generation);
  });

  const handleExpandedRowsChange = useMemoizedFn((hasExpanded: boolean) => {
    hasExpandedRows.current = hasExpanded;
    if (hasExpanded) {
      void startModelsInstanceWatch();
    } else {
      stopModelsInstanceWatch();
    }
  });

  const restoreSuspendedStreams = useMemoizedFn(async () => {
    if (isPageHidden.current) return;
    void getAllRouteTargets();
    if (hasExpandedRows.current) {
      await startModelsInstanceWatch();
      if (isPageHidden.current) return;
    }
    await createModelsChunkRequest();
    if (!isPageHidden.current) {
      streamsSuspendedRef.current = false;
    }
  });

  const ensureActiveWatchStreams = useMemoizedFn(async (generation: number) => {
    if (isPageHidden.current || generation !== watchGenerationRef.current) {
      return;
    }
    if (streamsSuspendedRef.current) {
      await restoreSuspendedStreams();
    } else if (!modelsWatchActiveRef.current) {
      await createModelsChunkRequest();
    }
  });

  const handleFilterQueryChange = useMemoizedFn(async (params: any) => {
    cancelModelsChunkRequest();
    const generation = watchGenerationRef.current;
    const loaded = await handleQueryChange(params);
    if (loaded) {
      await ensureActiveWatchStreams(generation);
    }
  });

  const { run: handleNameChange, cancel: cancelSearchFilterDebounce } =
    useDebounceFn(
      (e: any) => {
        void handleFilterQueryChange({
          page: 1,
          search: e.target.value
        });
      },
      { wait: 350 }
    );

  const cancelRequestsOnPageInactive = useMemoizedFn(() => {
    isPageHidden.current = true;
    streamsSuspendedRef.current = true;
    cancelSearchFilterDebounce();
    modelRequest.current?.cancel?.();
    modelRequest.current = undefined;
    pendingWatchChangesRef.current = null;
    clearTimeout(pdStatusRefreshTimer.current);
    pdStatusRefreshTimer.current = undefined;
    clearTimeout(silentSearchTimer.current);
    silentSearchTimer.current = undefined;
    cancelModelsChunkRequest();
    cacheDataListRef.current = [];
    cacheInsDataListRef.current = [];
    stopModelsInstanceWatch();
    targetsToken.current?.cancel?.();
  });

  const resumeRequestsOnPageActive = useMemoizedFn(async () => {
    isPageHidden.current = false;
    streamsSuspendedRef.current = true;
    const loaded = await fetchData({
      loadingVal: false
    });
    if (!loaded || isPageHidden.current) return;
    await restoreSuspendedStreams();
  });

  const handleOnCancelViewLogs = useMemoizedFn(async () => {
    resumeRequestsOnPageActive();
  });

  const handleSearchBySilent = useMemoizedFn(() => {
    clearTimeout(silentSearchTimer.current);
    silentSearchTimer.current = setTimeout(() => {
      silentSearchTimer.current = undefined;
      if (isPageHidden.current) return;
      fetchData({
        loadingVal: false
      });
      void getAllRouteTargets();
      // re-align the instance cache with the backend as a backstop, in case a
      // DELETE watch event for terminated instances was missed
      if (hasExpandedRows.current) {
        getAllModelInstances();
      }
    }, 300);
  });

  // proactively drop a model's instances from the cache when it is stopped, so
  // a stale (terminating) instance can't linger and show up alongside the new
  // one after an immediate restart
  const handleStop = useMemoizedFn(async (modelIds: number[]) => {
    const idSet = new Set(modelIds);
    cacheInsDataListRef.current = cacheInsDataListRef.current.filter(
      (item) => !idSet.has(item.model_id)
    );
    setModelInstances(cacheInsDataListRef.current);
    handleSearchBySilent();
  });

  const handleSearch = useMemoizedFn(async () => {
    const generation = watchGenerationRef.current;
    const [loaded] = await Promise.all([
      fetchData(),
      getAllRouteTargets(),
      deploymentResourcesStatus === 'failed' ||
      deploymentResourcesStatus === 'forbidden'
        ? refreshDeploymentResources?.()
        : undefined
    ]);
    if (loaded) {
      await ensureActiveWatchStreams(generation);
    }
  });

  const handleCategoryChange = async (value: any) => {
    await handleFilterQueryChange({
      page: 1,
      categories: value
    });
  };

  const handleOnStatusChange = async (value: string | undefined) => {
    await handleFilterQueryChange({
      page: 1,
      state: value
    });
  };

  const handleClusterChange = async (value: number) => {
    await handleFilterQueryChange({
      page: 1,
      cluster_id: value
    });
  };

  const handleOnSortChange = (order: TableOrder | Array<TableOrder>) => {
    const orderList = Array.isArray(order) ? order : [order];
    if (orderList[0].columnKey === 'replicas') {
      orderList.push({
        columnKey: 'ready_replicas',
        order: orderList[0].order
      });
    }
    const sortKeys = handleMultiSortChange(orderList);
    const nextQuery = {
      ...queryParamsRef.current,
      page: 1,
      sort_by: sortKeys.join(',')
    };
    cancelDebouncedFetch();
    queryParamsRef.current = nextQuery;
    setQueryParams(nextQuery);
    void fetchData({
      query: nextQuery
    });
  };

  const handleOnFilterChange = (filters: any) => {
    setFilterValues((previous: Record<string, unknown>) => ({
      ...previous,
      ...filters
    }));
    void handleFilterQueryChange({
      page: 1,
      ...filters
    });
  };

  const handleDeleteInstanceFromCache = (id: number) => {
    cacheInsDataListRef.current = cacheInsDataListRef.current.filter(
      (item) => item.id !== id
    );
    setModelInstances(cacheInsDataListRef.current);
  };

  useEffect(() => {
    isPageHidden.current = false;
    streamsSuspendedRef.current = false;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    const init = async () => {
      const [loaded] = await Promise.all([fetchData(), getAllRouteTargets()]);
      if (disposed || isPageHidden.current) return;
      if (!loaded) {
        streamsSuspendedRef.current = true;
        return;
      }
      timer = setTimeout(() => {
        if (disposed || isPageHidden.current) return;
        if (hasExpandedRows.current) {
          void startModelsInstanceWatch();
        }
        if (!modelsWatchActiveRef.current) {
          createModelsChunkRequest();
        }
      }, 1000);
    };
    void init();
    return () => {
      disposed = true;
      clearTimeout(timer);
      cancelRequestsOnPageInactive();
    };
  }, []);

  // watch events can still be lost (stream hiccup, reconnect gap); a low
  // frequency relist keeps the instance cache eventually consistent, so a
  // missed DELETE event can't leave a stale instance behind for good
  useEffect(() => {
    const timer = setInterval(() => {
      if (!isPageHidden.current) {
        void getAllRouteTargets();
        if (hasExpandedRows.current) {
          getAllModelInstances();
        }
        if (
          cacheDataListRef.current.some((model: ListItem) => model.deleted_at)
        ) {
          void fetchData({ loadingVal: false });
        }
      }
    }, 60 * 1000);
    return () => {
      clearInterval(timer);
    };
  }, []);

  const setDisableExpand = useMemoizedFn((record: any) => {
    return (
      !!record?.deleted_at ||
      (!record?.replicas && !opensWithoutReplicas(record))
    );
  });

  useImperativeHandle(ref, () => ({
    cancelRequestsOnPageInactive,
    resumeRequestsOnPageActive
  }));

  return (
    <TableProvider
      value={{
        allChildren: withStandIns(
          modelInstances,
          dataSource.dataList,
          opensWithoutReplicas
        ),
        setDisableExpand: setDisableExpand
      }}
    >
      <TableList
        canSaveRecipe={canSaveRecipe}
        dataSource={dataSource.dataList}
        onStatusChange={handleOnStatusChange}
        handleNameChange={handleNameChange}
        handleCategoryChange={handleCategoryChange}
        handleClusterChange={handleClusterChange}
        handleSearch={handleSearch}
        handlePageChange={handlePageChange}
        handleDeleteSuccess={fetchData}
        onExpandedRowsChange={handleExpandedRowsChange}
        onViewLogs={cancelRequestsOnPageInactive}
        onCancelViewLogs={handleOnCancelViewLogs}
        onStop={handleStop}
        onStart={handleSearchBySilent}
        onTableSort={handleOnSortChange}
        onFilterChange={handleOnFilterChange}
        onDeleteInstanceFromCache={handleDeleteInstanceFromCache}
        sortOrder={sortOrder}
        queryParams={queryParams}
        loading={dataSource.loading}
        loadError={dataSource.error}
        loadend={dataSource.loadend}
        total={dataSource.total}
        deleteIds={dataSource.deletedIds}
        filterValues={filterValues}
        targetList={targetList}
      ></TableList>
    </TableProvider>
  );
});

export default Models;
