import { WatchEventType } from '@/config';
import { PaginationKey } from '@/config/settings';
import { usePaginationStatus } from '@/hooks/use-pagination-status';
import { MODEL_ROUTE_TARGETS } from '@/pages/model-routes/apis';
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
  useUpdateChunkedList,
  useWatchList
} from '@gpustack/core-ui';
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
import { ListItem } from './config/types';

const MODEL_WATCH_EVENTS = ['UPDATE', 'DELETE'];

const Models = forwardRef((props, ref) => {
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
    deselectIds: number[];
    loading: boolean;
    loadend: boolean;
    total: number;
  }>({
    dataList: [],
    deselectIds: [],
    loading: false,
    loadend: false,
    total: 0
  });
  const chunkRequedtRef = useRef<any>();
  const chunkInstanceRequedtRef = useRef<any>();
  const isPageHidden = useRef(false);
  const instancesToken = useRef<any>();
  const modelsToken = useRef<any>();
  const modelRows = useRef<ListItem[]>([]);
  const pendingModelChanges = useRef<WatchChanges<ListItem> | null>(null);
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
      modelsToken.current?.cancel?.();
      const token = createAxiosToken();
      modelsToken.current = token;
      const changes: WatchChanges<ListItem> = new Map();
      pendingModelChanges.current = changes;
      setDataSource((previous) => ({
        ...previous,
        loading: loadingVal ?? true
      }));
      try {
        const params = _.pickBy(
          query || queryParams,
          (value: unknown) => !!value
        );
        const options = { cancelToken: token.token };
        let response = await queryModelsList(params, options);
        if (modelsToken.current !== token) return;

        // The final deletion on a page can move the last valid page back.
        const lastPage = Math.max(response.pagination.totalPage, 1);
        if (!response.items.length && params.page > lastPage) {
          if (response.pagination.totalPage > 0) {
            response = await queryModelsList(
              { ...params, page: lastPage },
              options
            );
            if (modelsToken.current !== token) return;
          }
          setQueryParams((previous: typeof queryParams) => ({
            ...previous,
            page: lastPage
          }));
        }

        const rows = applyWatchChanges(response.items || [], changes);
        modelRows.current = rows;
        setDataSource((previous) => ({
          ...previous,
          dataList: rows,
          loading: false,
          loadend: true,
          total: response.pagination.total
        }));
      } catch {
        if (modelsToken.current === token && !isPageHidden.current) {
          setDataSource((previous) => ({
            ...previous,
            loading: false,
            loadend: true
          }));
        }
      } finally {
        if (pendingModelChanges.current === changes)
          pendingModelChanges.current = null;
      }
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

  const { run: refreshWatchPage, cancel: cancelWatchRefresh } = useDebounceFn(
    () => {
      if (!isPageHidden.current) fetchData({ loadingVal: false });
    },
    { wait: 200, maxWait: 1000 }
  );

  const updateHandler = useMemoizedFn((list: any[]) => {
    if (isPageHidden.current) return;
    recordWatchChanges(pendingModelChanges.current, list, MODEL_WATCH_EVENTS);
    const { dataList, deletedIds, needsRefresh } = reconcileWatchPage(
      modelRows.current,
      list,
      { events: MODEL_WATCH_EVENTS, sortBy: queryParams.sort_by }
    );
    const pendingIds = list.flatMap((event) =>
      event.type === WatchEventType.UPDATE && event.data?.deleted_at
        ? [event.data.id]
        : []
    );
    const deselectIds = [...deletedIds, ...pendingIds];
    if (dataList !== modelRows.current || deselectIds.length) {
      modelRows.current = dataList;
      setDataSource((previous) => ({
        ...previous,
        dataList,
        deselectIds: deselectIds.length
          ? [...new Set([...previous.deselectIds, ...deselectIds])]
          : previous.deselectIds
      }));
    }
    if (needsRefresh) refreshWatchPage();
  });

  const updateInstanceHandler = (list: any) => {
    // filter the data
    _.each(list, (data: any) => {
      updateInstanceChunkedList(data);
    });
  };

  const createModelsChunkRequest = useMemoizedFn(
    async (params?: {
      search: string;
      categories: any[];
      cluster_id: number;
      state?: string;
    }) => {
      const search = params?.search ?? queryParams.search;
      const categories = params?.categories ?? queryParams.categories;
      chunkRequedtRef.current?.current?.cancel?.();
      try {
        const query = {
          search: search,
          categories: categories
        };
        const stream = createPaginatedWatchStream(
          updateHandler,
          refreshWatchPage
        );
        // The preceding REST read may predate the subscription. Reconcile on
        // its first response even if only a heartbeat arrives.
        stream.beforeReconnect();
        chunkRequedtRef.current = setChunkRequest({
          url: `${MODELS_API}?${qs.stringify(_.pickBy(query, (val: any) => !!val))}`,
          ...stream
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
    cancelWatchRefresh();
    modelsToken.current?.cancel?.();
    modelsToken.current = null;
    pendingModelChanges.current = null;
    chunkRequedtRef.current?.current?.cancel?.();
    cacheInsDataListRef.current = [];
    chunkInstanceRequedtRef.current?.current?.cancel?.();
    instancesToken.current?.cancel?.();
    cancelTargetsWatch();
  });

  const resumeRequestsOnPageActive = useMemoizedFn(async () => {
    isPageHidden.current = false;
    fetchData({
      loadingVal: false
    });
    await getAllModelInstances();
    if (isPageHidden.current) return;
    await createModelsInstanceChunkRequest();
    await createModelsChunkRequest();
    await resumeTargetsWatch();
  });

  const handleOnCancelViewLogs = useMemoizedFn(async () => {
    resumeRequestsOnPageActive();
  });

  const handleSearchBySilent = useMemoizedFn(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 300);
    });
    fetchData({
      loadingVal: false
    });
    // re-align the instance cache with the backend as a backstop, in case a
    // DELETE watch event for terminated instances was missed
    getAllModelInstances();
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

  const handleSearch = useMemoizedFn(async (params?: any) => {
    await fetchData(params);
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
    let active = true;
    isPageHidden.current = false;
    let timer: any = null;
    const init = async () => {
      await fetchData();
      if (!active || isPageHidden.current) return;
      timer = setTimeout(() => {
        if (isPageHidden.current) return;
        createModelsInstanceChunkRequest();
        createModelsChunkRequest();
      }, 1000);
    };
    init();
    return () => {
      active = false;
      clearTimeout(timer);
      cancelRequestsOnPageInactive();
    };
  }, []);

  useEffect(() => {
    if (!dataSource.deselectIds.length) return;
    // The table has consumed these IDs. Keep any deletion that arrived after
    // this render for its next selection update.
    const consumedIds = new Set(dataSource.deselectIds);
    setDataSource((previous) => ({
      ...previous,
      deselectIds: previous.deselectIds.filter((id) => !consumedIds.has(id))
    }));
  }, [dataSource.deselectIds]);

  // watch events can still be lost (stream hiccup, reconnect gap); a low
  // frequency relist keeps the instance cache eventually consistent, so a
  // missed DELETE event can't leave a stale instance behind for good
  useEffect(() => {
    const timer = setInterval(() => {
      if (!isPageHidden.current) {
        getAllModelInstances();
      }
    }, 60 * 1000);
    return () => {
      clearInterval(timer);
    };
  }, []);

  const setDisableExpand = useMemoizedFn((record: any) => {
    return !record?.replicas;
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
        dataSource={dataSource.dataList}
        onStatusChange={handleOnStatusChange}
        handleNameChange={handleNameChange}
        handleCategoryChange={handleCategoryChange}
        handleClusterChange={handleClusterChange}
        handleSearch={handleSearch}
        handlePageChange={handlePageChange}
        handleDeleteSuccess={() => fetchData({ loadingVal: false })}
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
        loadend={dataSource.loadend}
        total={dataSource.total}
        deselectIds={dataSource.deselectIds}
        filterValues={filterValues}
        targetList={targetList}
      ></TableList>
    </TableProvider>
  );
});

export default Models;
