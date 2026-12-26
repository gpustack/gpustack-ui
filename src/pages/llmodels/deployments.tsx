import { PaginationKey } from '@/config/settings';
import { usePaginationStatus } from '@/hooks/use-pagination-status';
import { queryRouteTargets } from '@/pages/model-routes/apis';
import { opensWithoutReplicas } from '@/plugins/deployments';
import {
  TableOrder,
  TableProvider,
  useChunkRequest,
  useTableMultiSort,
  useUpdateChunkedList
} from '@gpustack/core-ui';
import { useAccess } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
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
  const isPageHidden = useRef(false);
  const pdStatusRefreshTimer = useRef<ReturnType<typeof setTimeout>>();
  const silentSearchTimer = useRef<ReturnType<typeof setTimeout>>();
  const instancesToken = useRef<any>();
  const targetsToken = useRef<any>();
  const hasExpandedRows = useRef(false);
  const instanceWatchActive = useRef(false);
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

  const { updateChunkedList, cacheDataListRef } = useUpdateChunkedList({
    events: ['UPDATE', 'DELETE'],
    dataList: dataSource.dataList,
    onDelete(rows: ListItem[]) {
      if (rows.length && !isPageHidden.current) {
        void fetchData({ loadingVal: false });
      }
    },
    mapFun(model: ListItem): ListItem {
      // The watch sends runtime rows without calculated PD summaries.
      // Keep those summaries from the last paged read until the next read.
      const previous = cacheDataListRef.current.find(
        (item: ListItem) => item.id === model.id
      );
      if (!model.disaggregation || !previous) return model;
      return {
        ...model,
        pd_revision_status: previous.pd_revision_status
      };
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
        const params = {
          ..._.pickBy(query || queryParams, (val: any) => !!val),
          include_pd_status: true
        };
        const options = { cancelToken: request.token, skipErrorHandler: true };
        let res = await queryModelsList(params, options);
        if (!isCurrent()) return;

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
          if (!isCurrent()) return;
        }

        setDataSource({
          dataList: res.items || [],
          loading: false,
          loadend: true,
          total: res.pagination.total,
          deletedIds: []
        });
      } catch (error) {
        if (isCurrent()) {
          const status = (error as { response?: { status?: number } })?.response
            ?.status;
          setDataSource({
            dataList: [],
            loading: false,
            loadend: false,
            total: 0,
            deletedIds: [],
            error: status === 403 ? 'forbidden' : 'failed'
          });
        }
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

  const updateHandler = (list: any) => {
    _.each(list, (data: any) => {
      const previous = data.data?.disaggregation
        ? cacheDataListRef.current.find(
            (row: ListItem) => row.id === data.data.id
          )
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
      updateChunkedList(data);
    });
  };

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
      const search = params?.search || queryParams.search;
      const categories = params?.categories || queryParams.categories;
      chunkRequedtRef.current?.current?.cancel?.();
      try {
        const query = {
          search: search,
          categories: categories
        };
        chunkRequedtRef.current = setChunkRequest({
          url: `${MODELS_API}?${qs.stringify(_.pickBy(query, (val: any) => !!val))}`,
          handler: updateHandler
        });
      } catch (error) {
        // ignore
      }
    }
  );

  const createModelsInstanceChunkRequest = useMemoizedFn(
    async (options?: { preserveCache?: boolean }) => {
      chunkInstanceRequedtRef.current?.current?.cancel?.();
      if (!options?.preserveCache) {
        cacheInsDataListRef.current = [];
      }
      instanceWatchActive.current = true;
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
        instanceWatchActive.current = false;
        // ignore
      }
    }
  );

  const stopModelsInstanceWatch = useMemoizedFn(() => {
    instanceWatchActive.current = false;
    chunkInstanceRequedtRef.current?.current?.cancel?.();
    instancesToken.current?.cancel?.();
  });

  const startModelsInstanceWatch = useMemoizedFn(async () => {
    if (isPageHidden.current || instanceWatchActive.current) return;
    // Mark active before awaiting so rapid expand clicks don't open two streams.
    instanceWatchActive.current = true;
    await getAllModelInstances();
    if (isPageHidden.current || !hasExpandedRows.current) {
      instanceWatchActive.current = false;
      return;
    }
    await createModelsInstanceChunkRequest({ preserveCache: true });
  });

  const handleExpandedRowsChange = useMemoizedFn((hasExpanded: boolean) => {
    hasExpandedRows.current = hasExpanded;
    if (hasExpanded) {
      void startModelsInstanceWatch();
    } else {
      stopModelsInstanceWatch();
    }
  });

  const cancelRequestsOnPageInactive = useMemoizedFn(() => {
    isPageHidden.current = true;
    modelRequest.current?.cancel?.();
    modelRequest.current = undefined;
    clearTimeout(pdStatusRefreshTimer.current);
    pdStatusRefreshTimer.current = undefined;
    clearTimeout(silentSearchTimer.current);
    silentSearchTimer.current = undefined;
    chunkRequedtRef.current?.current?.cancel?.();
    cacheDataListRef.current = [];
    cacheInsDataListRef.current = [];
    stopModelsInstanceWatch();
    targetsToken.current?.cancel?.();
  });

  const resumeRequestsOnPageActive = useMemoizedFn(async () => {
    isPageHidden.current = false;
    fetchData({
      loadingVal: false
    });
    void getAllRouteTargets();
    if (hasExpandedRows.current) {
      await getAllModelInstances();
      if (isPageHidden.current) return;
      if (hasExpandedRows.current) {
        await createModelsInstanceChunkRequest({ preserveCache: true });
      }
    }
    if (isPageHidden.current) return;
    await createModelsChunkRequest();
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
    await Promise.all([
      fetchData(),
      getAllRouteTargets(),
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
      await Promise.all([fetchData(), getAllRouteTargets()]);
      if (disposed || isPageHidden.current) return;
      timer = setTimeout(() => {
        if (hasExpandedRows.current) {
          void startModelsInstanceWatch();
        }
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
        handleOnToggleExpandAll={startModelsInstanceWatch}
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
