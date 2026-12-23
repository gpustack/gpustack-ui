import { PaginationKey, TABLE_SORT_DIRECTIONS } from '@/config/settings';
import useTableFetch from '@/hooks/use-table-fetch';
import { MY_MCP_SERVERS, queryMyMcpServers } from '@/pages/gateway/mcp/apis';
import McpClientConfigModal from '@/pages/gateway/mcp/components/mcp-client-config-modal';
import { getMcpPublicUrl } from '@/pages/gateway/mcp/config/mcp-display';
import type { McpServerPublic } from '@/pages/gateway/mcp/config/types';
import {
  FilterBar,
  IconFont,
  NoResult,
  Table as SealTable,
  type TableOrder
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { useState } from 'react';
import PageBox from '../../_components/page-box';
import McpToolsDrawer from './components/mcp-tools-drawer';
import useUserMcpColumns from './hooks/use-user-mcp-columns';

const UserMcpServers: React.FC = () => {
  const intl = useIntl();
  const [toolsDrawer, setToolsDrawer] = useState<{
    open: boolean;
    server?: McpServerPublic;
  }>({ open: false });
  const [clientConfig, setClientConfig] = useState<{
    open: boolean;
    server?: McpServerPublic;
  }>({ open: false });
  const {
    dataSource,
    queryParams,
    handleTableChange,
    handlePageChange,
    handleSearch,
    handleNameChange
  } = useTableFetch<McpServerPublic>({
    key: PaginationKey.MyMcpServers,
    fetchAPI: queryMyMcpServers,
    API: MY_MCP_SERVERS,
    watch: false
  });

  const handleSelect = useMemoizedFn((val: string, row: McpServerPublic) => {
    if (val === 'viewTools') {
      setToolsDrawer({ open: true, server: row });
    } else if (val === 'clientConfig') {
      setClientConfig({ open: true, server: row });
    }
  });
  const columns = useUserMcpColumns({ handleSelect });

  const handleSortChange = (order: TableOrder | Array<TableOrder>) => {
    handleTableChange({}, {}, order, { action: 'sort' });
  };

  return (
    <PageBox>
      <FilterBar
        showSelect={false}
        widths={{ input: 240 }}
        inputHolder={intl.formatMessage({ id: 'mcp.user.filter.nameOrSlug' })}
        handleInputChange={handleNameChange}
        handleSearch={handleSearch}
      />
      <SealTable
        tableName={PaginationKey.MyMcpServers}
        rowKey="id"
        emptyMinHeight="calc(100vh - 300px)"
        sortDirections={TABLE_SORT_DIRECTIONS}
        onTableSort={handleSortChange}
        showSorterTooltip={false}
        scroll={{ x: true }}
        dataSource={dataSource.dataList}
        loading={dataSource.loading}
        loadend={dataSource.loadend}
        columns={columns}
        empty={
          <NoResult
            minHeight="calc(100vh - 300px)"
            loading={dataSource.loading}
            loadend={dataSource.loadend}
            dataSource={dataSource.dataList}
            image={<IconFont type="icon-connection" />}
            filters={queryParams.search ? { search: queryParams.search } : {}}
            title={intl.formatMessage({ id: 'mcp.user.empty.title' })}
            noFoundText={intl.formatMessage({ id: 'mcp.user.empty.nofound' })}
          />
        }
        pagination={{
          size: 'middle',
          showSizeChanger: true,
          pageSize: queryParams.perPage,
          current: queryParams.page,
          total: dataSource.total,
          hideOnSinglePage: queryParams.perPage === 10,
          onChange: handlePageChange
        }}
      />
      <McpToolsDrawer
        open={toolsDrawer.open}
        server={toolsDrawer.server}
        onClose={() => setToolsDrawer((prev) => ({ ...prev, open: false }))}
      />
      <McpClientConfigModal
        open={clientConfig.open}
        id={clientConfig.server?.id}
        path={getMcpPublicUrl(clientConfig.server?.path)}
        accessPolicy={clientConfig.server?.access_policy}
        onCancel={() => setClientConfig((prev) => ({ ...prev, open: false }))}
      />
    </PageBox>
  );
};

export default UserMcpServers;
