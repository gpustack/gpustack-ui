import PluginExtraFields from '@/components/plugin-extra-fields';
import { TABLE_SORT_DIRECTIONS } from '@/config/settings';
import PageBox from '@/pages/_components/page-box';
import { useIntl } from '@umijs/max';
import { Table, type TableProps } from 'antd';
import type { SorterResult } from 'antd/es/table/interface';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { BreakdownFilters, BreakdownItem } from '../../config/types';
import useQueryBreakdownList from '../../services/use-query-breakdown-list';
import getBreakdownRowKey from '../../utils/get-breakdown-row-key';
import {
  getDefaultMediaSort,
  type MediaModality
} from '../../utils/media-usage';
import useMediaColumns, {
  type MediaDimension
} from '../hooks/use-media-columns';

const ROW_KEY_TYPE: Record<MediaDimension, string> = {
  route: 'models',
  user: 'users',
  api_key: 'api_keys'
};

const resolveSortParam = (
  sorter: SorterResult<BreakdownItem> | SorterResult<BreakdownItem>[],
  defaultSort: string
): string => {
  const active = Array.isArray(sorter) ? sorter[0] : sorter;
  if (!active?.order || !active.field) {
    return defaultSort;
  }
  const field = String(active.field);
  return active.order === 'ascend' ? field : `-${field}`;
};

interface MediaBreakdownTableProps {
  dimension: MediaDimension;
  modality: MediaModality;
  filters: BreakdownFilters;
  dateRange: { start_date: string; end_date: string };
  scope: string;
  pageResetKey?: number;
  refreshKey?: number;
}

const MediaBreakdownTable: React.FC<MediaBreakdownTableProps> = ({
  dimension,
  modality,
  filters,
  dateRange,
  scope,
  pageResetKey = 0,
  refreshKey = 0
}) => {
  const intl = useIntl();
  const defaultSort = getDefaultMediaSort(modality);

  const { loading, dataSource, fetchData } = useQueryBreakdownList({
    key: `mediaTableData_${dimension}`
  });
  const [queryParams, setQueryParams] = useState<{
    page: number;
    perPage: number;
    sort_by: string;
  }>({
    page: 1,
    perPage: 10,
    sort_by: defaultSort
  });
  const pendingPageResetRef = useRef(false);

  useEffect(() => {
    setQueryParams((prev) =>
      prev.sort_by === defaultSort && prev.page === 1
        ? prev
        : { ...prev, sort_by: defaultSort, page: 1 }
    );
  }, [defaultSort]);

  const handleTableChange: TableProps<BreakdownItem>['onChange'] = (
    _pagination,
    _filters,
    sorter
  ) => {
    const sort_by = resolveSortParam(sorter, defaultSort);
    setQueryParams((prev) =>
      prev.sort_by === sort_by ? prev : { ...prev, sort_by, page: 1 }
    );
  };

  const handlePageChange = (page: number, pageSize: number) => {
    setQueryParams((prev) => ({
      ...prev,
      page,
      perPage: pageSize
    }));
  };

  const columns = useMediaColumns({ dimension, modality });

  useEffect(() => {
    if (queryParams.page !== 1) {
      pendingPageResetRef.current = true;
      setQueryParams((prev) => ({ ...prev, page: 1 }));
    }
  }, [pageResetKey]);

  useEffect(() => {
    if (pendingPageResetRef.current && queryParams.page !== 1) {
      return;
    }
    pendingPageResetRef.current = false;

    fetchData({
      ...queryParams,
      group_by: [dimension],
      filters,
      scope,
      ...dateRange
    });
  }, [
    dateRange.end_date,
    dateRange.start_date,
    dimension,
    filters,
    queryParams.page,
    queryParams.perPage,
    queryParams.sort_by,
    refreshKey,
    scope
  ]);

  const pluginContext = useMemo(
    () => ({
      routeIds:
        dimension === 'route'
          ? (dataSource.dataList || [])
              .map((r) => r.route?.identity?.current?.route_id)
              .filter((id): id is number => id != null)
          : [],
      refreshToken: refreshKey
    }),
    [dimension, dataSource.dataList, refreshKey]
  );

  return (
    <PageBox>
      {dimension === 'route' && (
        <PluginExtraFields
          name="UsageModelsPageGlobal"
          context={pluginContext}
        />
      )}
      {/* Keep antd Table for visual/behavioral parity with the sibling Tokens / Instances / Storage breakdown tables. */}
      <Table
        rowKey={(record: BreakdownItem) =>
          getBreakdownRowKey(record, ROW_KEY_TYPE[dimension])
        }
        tableLayout="fixed"
        dataSource={dataSource.dataList}
        loading={loading}
        columns={columns}
        sortDirections={TABLE_SORT_DIRECTIONS}
        onChange={handleTableChange}
        pagination={{
          pageSize: queryParams.perPage,
          current: queryParams.page,
          total: dataSource.total,
          hideOnSinglePage: queryParams.perPage === 10,
          pageSizeOptions: [10, 20, 50, 100],
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (total) =>
            intl.formatMessage({ id: 'common.table.total' }, { total }),
          onChange: handlePageChange
        }}
      />
    </PageBox>
  );
};

export default MediaBreakdownTable;
