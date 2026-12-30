import { WatchEventType } from '@/config';
import { PaginationKey } from '@/config/settings';
import { usePaginationStatus } from '@/hooks/use-pagination-status';
import { MODEL_ROUTE_TARGETS } from '@/pages/model-routes/apis';
import {
  applyWatchChanges,
  createPaginatedWatchStream,
  recordWatchChanges,
  type WatchChanges
} from '@/utils/paginated-watch';
import {
  TableOrder,
  TableProvider,
  useChunkRequest,
  useTableMultiSort,
  useUpdateChunkedList,
  useWatchList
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

// CREATE only triggers a list refresh: the watch replays every existing model
// on connect, so its rows say nothing about the current page.
const MERGED_EVENTS: ('UPDATE' | 'DELETE')[] = ['UPDATE', 'DELETE'];

// The watch sends runtime rows without calculated PD summaries. Keep those
// summaries from the last paged read until the next read.
const keepPDRevisionStatus = (next: ListItem, previous: ListItem): ListItem =>
  next.disaggregation
    ? { ...next, pd_revision_status: previous.pd_revision_status }
    : next;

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
  const {
    watchDataList: targetList,
    resumeRequestsOnPageActive: resumeTargetsWatch,
    cancelRequestsOnPageInactive: cancelTargetsWatch
  } = useWatchList(MODEL_ROUTE_TARGETS, {
    // this page drives pause/resume from its own tab routing (see llmodels
    // index): an extra listener here would revive the watch on an inactive tab
    pauseOnHidden: false
  });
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
  const modelsWatchId = useRef(0);
  const chunkInstanceRequedtRef = useRef<any>();
  const isPageHidden = useRef(false);
  const pdStatusRefreshTimer = useRef<ReturnType<typeof setTimeout>>();
  const silentSearchTimer = useRef<ReturnType<typeof setTimeout>>();
  const instancesToken = useRef<any>();
  const modelRequest = useRef<ReturnType<typeof createAxiosToken>>();
  const userRequestPending = useRef(false);
  // The latest list request failed with 403: the list watch must not start.
  const listForbidden = useRef(false);
  const pendingWatchChanges = useRef<WatchChanges<ListItem> | null>(null);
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

  const { updateChunkedList, cacheDataListRef } = useUpdateChunkedList({
    events: MERGED_EVENTS,
    dataList: dataSource.dataList,
    onDelete(rows: ListItem[]) {
      if (rows.length && !isPageHidden.current) {
        void fetchData({ loadingVal: false });
      }
    },
    mapFun(model: ListItem): ListItem {
      const previous = cacheDataListRef.current.find(
        (item: ListItem) => item.id === model.id
      );
      return previous ? keepPDRevisionStatus(model, previous) : model;
    },
    setDataList(list, opts?: any) {
      setDataSource((previous) => ({
        ...previous,
        dataList: list,
        deletedIds: opts?.deletedIds || []
      }));
    }
  });

  const {
    updateChunkedList: updateInstanceChunkedList,
    cacheDataListRef: cacheInsDataListRef
  } = useUpdateChunkedList({
    dataList: modelInstances,
    limit: 100,
    setDataList: setModelInstances
  });

  const [filterValues, setFilterValues] = useState<any>({});

  const getAllModelInstances = useMemoizedFn(async () => {
    try {
      instancesToken.current?.cancel?.();
      instancesToken.current = createAxiosToken();
      const params = {
        page: -1
      };
      const res: any = await queryModelsInstances(params, {
        token: instancesToken.current.token
      });
      cacheInsDataListRef.current = res.items || [];
      setModelInstances(res.items || []);
    } catch (error) {
      // ignore
    }
  });

  const refreshList = useMemoizedFn(() => {
    if (!isPageHidden.current) void fetchData({ loadingVal: false });
  });

  const { run: debounceRefreshList, cancel: cancelDebouncedRefresh } =
    useDebounceFn(refreshList, { wait: 1000, maxWait: 3000 });

  const cancelListRefresh = () => {
    cancelDebouncedRefresh();
    clearTimeout(pdStatusRefreshTimer.current);
    pdStatusRefreshTimer.current = undefined;
  };

  // At most one refresh is pending: a PD refresh is the sooner one and reads
  // the same page, so it replaces and absorbs debounced refreshes.
  const scheduleListRefresh = (pdStatusChanged = false) => {
    if (isPageHidden.current || pdStatusRefreshTimer.current !== undefined) {
      return;
    }
    if (!pdStatusChanged) {
      debounceRefreshList();
      return;
    }
    cancelDebouncedRefresh();
    pdStatusRefreshTimer.current = setTimeout(refreshList, 350);
  };

  // Resolves to true when a silent refresh failed and the previous rows were
  // kept.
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
    }): Promise<boolean> => {
      const { loadingVal = true, query } = params || {};
      // This request already covers the events behind a pending refresh.
      cancelListRefresh();
      modelRequest.current?.cancel?.();
      const request = createAxiosToken();
      modelRequest.current = request;
      listForbidden.current = false;
      const isCurrent = () =>
        modelRequest.current === request && !isPageHidden.current;
      const watchChanges: WatchChanges<ListItem> = new Map();
      pendingWatchChanges.current = watchChanges;
      if (loadingVal) {
        userRequestPending.current = true;
        setDataSource((previous) => ({ ...previous, loading: true }));
      }
      try {
        const params = {
          ..._.pickBy(query || queryParams, (val: any) => !!val),
          include_pd_status: true
        };
        const options = { cancelToken: request.token, skipErrorHandler: true };
        let res = await queryModelsList(params, options);
        if (!isCurrent()) return false;

        // if the current page is beyond total page, fetch again
        if (
          !res.items.length &&
          params.page > res.pagination.totalPage &&
          res.pagination.totalPage > 0
        ) {
          const newParams = {
            ...params,
            page: res.pagination.totalPage
          };
          res = await queryModelsList(newParams, options);
          if (!isCurrent()) return false;
        }

        userRequestPending.current = false;
        setDataSource({
          dataList: applyWatchChanges(
            res.items || [],
            watchChanges,
            keepPDRevisionStatus
          ),
          loading: false,
          loadend: true,
          total: res.pagination.total,
          deletedIds: []
        });
      } catch (error) {
        if (isCurrent()) {
          const status = (error as { response?: { status?: number } })?.response
            ?.status;
          listForbidden.current = status === 403;
          // A failed silent refresh says nothing about the rows on screen,
          // unless access was revoked. If it replaced an unfinished user
          // request, those rows belong to the previous query: clear them.
          if (!loadingVal && !userRequestPending.current && status !== 403) {
            setDataSource((previous) => ({ ...previous, loading: false }));
            return true;
          }
          userRequestPending.current = false;
          setDataSource({
            dataList: [],
            loading: false,
            loadend: false,
            total: 0,
            deletedIds: [],
            error: status === 403 ? 'forbidden' : 'failed'
          });
        }
      } finally {
        if (modelRequest.current === request) {
          pendingWatchChanges.current = null;
        }
      }
      return false;
    }
  );

  const handleQueryChange = (params: any) => {
    setQueryParams({
      ...queryParams,
      ...params
    });
    fetchData({ query: { ...queryParams, ...params } });
  };

  const handlePageChange = useMemoizedFn(
    (page: number, pageSize: number | undefined) => {
      console.log('page change', page, pageSize);
      handleQueryChange({
        page: page,
        perPage: pageSize || 10
      });
      setPagination({
        perPage: pageSize || 10
      });
    }
  );

  const updateHandler = (list: any) => {
    recordWatchChanges(pendingWatchChanges.current, list, MERGED_EVENTS);
    _.each(list, (data: any) => {
      const onPage = cacheDataListRef.current.some(
        (row: ListItem) => row.id === data.data?.id
      );
      if (onPage) {
        if (
          data.data.disaggregation &&
          shouldRefreshPDListStatus(data.changed_fields)
        ) {
          scheduleListRefresh(true);
        }
      } else if (
        data.type === WatchEventType.CREATE ||
        data.type === WatchEventType.DELETE
      ) {
        // Rows of other pages change the total and this page's membership.
        scheduleListRefresh();
      }
      updateChunkedList(data);
    });
  };

  const updateInstanceHandler = (list: any) => {
    // filter the data
    _.each(list, (data: any) => {
      updateInstanceChunkedList(data);
    });
  };

  const cancelModelsWatch = () => {
    modelsWatchId.current += 1;
    chunkRequedtRef.current?.current?.cancel?.();
  };

  const createModelsChunkRequest = useMemoizedFn(
    async (params?: {
      search: string;
      categories: any[];
      cluster_id: number;
      state?: string;
    }) => {
      if (listForbidden.current) return;
      cancelModelsWatch();
      // The page can be hidden again while a resume is still in progress.
      if (isPageHidden.current) return;
      const watchId = modelsWatchId.current;
      const isCurrentWatch = () => watchId === modelsWatchId.current;
      try {
        // An explicitly passed empty value clears that filter. `state` stays
        // out: the server stops sending updates for rows that leave the
        // filter, so they would remain on the page.
        const query = _.pick({ ...queryParams, ...params }, [
          'search',
          'categories',
          'cluster_id'
        ]);
        chunkRequedtRef.current = setChunkRequest({
          url: `${MODELS_API}?${qs.stringify(_.pickBy(query, (val: any) => !!val))}`,
          // A reconnect replays existing models but not the deletions missed
          // in between, so it reloads the list.
          ...createPaginatedWatchStream(
            (list) => {
              if (isCurrentWatch()) updateHandler(list);
            },
            () => {
              if (isCurrentWatch()) refreshList();
            }
          )
        });
      } catch (error) {
        // ignore
      }
    }
  );

  const createModelsInstanceChunkRequest = useMemoizedFn(async () => {
    chunkInstanceRequedtRef.current?.current?.cancel?.();
    cacheInsDataListRef.current = [];
    try {
      chunkInstanceRequedtRef.current = setModelInstanceChunkRequest({
        url: `${MODEL_INSTANCE_API}`,
        params: {},
        handler: updateInstanceHandler,
        beforeReconnect() {
          // treat the reconnect snapshot as the new baseline, otherwise
          // instances deleted while the stream was down linger in the cache
          // (their DELETE events are never re-sent)
          cacheInsDataListRef.current = [];
        }
      });
    } catch (error) {
      // ignore
    }
  });

  const cancelRequestsOnPageInactive = useMemoizedFn(() => {
    isPageHidden.current = true;
    modelRequest.current?.cancel?.();
    modelRequest.current = undefined;
    pendingWatchChanges.current = null;
    cancelListRefresh();
    clearTimeout(silentSearchTimer.current);
    silentSearchTimer.current = undefined;
    cancelModelsWatch();
    cacheInsDataListRef.current = [];
    chunkInstanceRequedtRef.current?.current?.cancel?.();
    instancesToken.current?.cancel?.();
    cancelTargetsWatch();
  });

  const resumeRequestsOnPageActive = useMemoizedFn(async () => {
    isPageHidden.current = false;
    void fetchData({ loadingVal: false }).then((keptStaleRows) => {
      // DELETE events missed while hidden are never re-sent, so kept rows need
      // one more list request to drop deleted ones.
      if (keptStaleRows) scheduleListRefresh();
      void createModelsChunkRequest();
    });
    await getAllModelInstances();
    await createModelsInstanceChunkRequest();
    await resumeTargetsWatch();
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
      // re-align the instance cache with the backend as a backstop, in case a
      // DELETE watch event for terminated instances was missed
      getAllModelInstances();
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
    await Promise.all([
      fetchData(),
      deploymentResourcesStatus === 'failed' ||
      deploymentResourcesStatus === 'forbidden'
        ? refreshDeploymentResources?.()
        : undefined
    ]);
  });

  const debounceUpdateFilter = _.debounce((e: any) => {
    handleQueryChange({
      page: 1,
      search: e.target.value
    });
    createModelsChunkRequest({
      search: e.target.value,
      categories: queryParams.categories,
      cluster_id: queryParams.cluster_id || 0
    });
  }, 350);

  const handleNameChange = useMemoizedFn(debounceUpdateFilter);

  const handleCategoryChange = async (value: any) => {
    handleQueryChange({
      page: 1,
      categories: value
    });
    createModelsChunkRequest({
      search: queryParams.search,
      cluster_id: queryParams.cluster_id || 0,
      categories: value
    });
  };

  const handleOnStatusChange = async (value: string | undefined) => {
    handleQueryChange({
      page: 1,
      state: value
    });
    createModelsChunkRequest({
      search: queryParams.search,
      categories: queryParams.categories,
      cluster_id: queryParams.cluster_id || 0,
      state: value
    });
  };

  const handleClusterChange = async (value: number) => {
    handleQueryChange({
      page: 1,
      cluster_id: value
    });
    createModelsChunkRequest({
      search: queryParams.search,
      categories: queryParams.categories,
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
    setQueryParams((pre: any) => {
      return {
        ...pre,
        page: 1,
        sort_by: sortKeys.join(',')
      };
    });
    fetchData({
      query: {
        ...queryParams,
        page: 1,
        sort_by: sortKeys.join(',')
      }
    });
  };

  const handleOnFilterChange = (filters: any) => {
    handleQueryChange({
      page: 1,
      ...filters
    });
    createModelsChunkRequest({
      search: queryParams.search,
      ...filters
    });

    setFilterValues(filters);
  };

  const handleDeleteInstanceFromCache = (id: number) => {
    cacheInsDataListRef.current = cacheInsDataListRef.current.filter(
      (item) => item.id !== id
    );
    setModelInstances(cacheInsDataListRef.current);
  };

  useEffect(() => {
    isPageHidden.current = false;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    const init = async () => {
      await fetchData();
      if (disposed || isPageHidden.current) return;
      timer = setTimeout(() => {
        createModelsInstanceChunkRequest();
        createModelsChunkRequest();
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
        getAllModelInstances();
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
    return !!record?.deleted_at || !record?.replicas;
  });

  useImperativeHandle(ref, () => ({
    cancelRequestsOnPageInactive,
    resumeRequestsOnPageActive
  }));

  return (
    <TableProvider
      value={{
        allChildren: modelInstances,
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
        handleOnToggleExpandAll={createModelsInstanceChunkRequest}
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
