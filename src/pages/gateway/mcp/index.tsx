import { PageAction } from '@/config';
import { PaginationKey, TABLE_SORT_DIRECTIONS } from '@/config/settings';
import { PageActionType } from '@/config/types';
import useTableFetch from '@/hooks/use-table-fetch';
import AccessControlModal from '@/pages/llmodels/components/access-control-modal';
import type { AccessControlFormData } from '@/pages/llmodels/config/types';
import {
  DeleteModal,
  FilterBar,
  IconFont,
  NoResult,
  Table as SealTable,
  type TableOrder
} from '@gpustack/core-ui';
import { useIntl, useNavigate } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { message } from 'antd';
import { useState } from 'react';
import PageBox from '../../_components/page-box';
import {
  MCP_SERVERS,
  createMcpServer,
  deleteMcpServer,
  queryMcpServerAccess,
  queryMcpServers,
  updateMcpServer,
  updateMcpServerAccess
} from './apis';
import McpDrawer from './components/mcp-drawer';
import { McpFormData, McpServerItem } from './config/types';
import useMcpColumns from './hooks/use-mcp-columns';

const McpServers: React.FC = () => {
  const intl = useIntl();
  const navigate = useNavigate();
  const [drawer, setDrawer] = useState<{
    open: boolean;
    action: PageActionType;
    currentData?: McpServerItem;
    title: string;
  }>({ open: false, action: PageAction.CREATE, title: '' });
  const [accessOpen, setAccessOpen] = useState<{
    open: boolean;
    currentData?: McpServerItem;
    title: string;
  }>({ open: false, title: '' });

  const {
    dataSource,
    queryParams,
    modalRef,
    handleTableChange,
    handleDelete,
    handleDeleteBatch,
    fetchData,
    handlePageChange,
    handleSearch,
    handleNameChange
  } = useTableFetch<McpServerItem>({
    key: PaginationKey.McpServers,
    fetchAPI: queryMcpServers,
    deleteAPI: deleteMcpServer,
    // Polling rather than an SSE watch: the list is small and the server
    // exposes no MCP watch stream.
    polling: true,
    API: MCP_SERVERS,
    contentForDelete: 'menu.models.mcpServers'
  });

  const openCreate = () => {
    setDrawer({
      open: true,
      action: PageAction.CREATE,
      title: intl.formatMessage({ id: 'mcp.button.add' })
    });
  };

  const openEdit = (row: McpServerItem) => {
    setDrawer({
      open: true,
      action: PageAction.EDIT,
      currentData: row,
      title: intl.formatMessage(
        { id: 'common.button.edit.item' },
        { name: row.name }
      )
    });
  };

  const handleDrawerOk = async (data: McpFormData) => {
    try {
      if (drawer.action === PageAction.EDIT) {
        // The slug is immutable: the server ignores it, and it is not sent.
        const { slug, ...rest } = data;
        await updateMcpServer({ id: drawer.currentData!.id, data: rest });
      } else {
        await createMcpServer({ data });
      }
      fetchData();
      setDrawer((prev) => ({ ...prev, open: false }));
      message.success(intl.formatMessage({ id: 'common.message.success' }));
    } catch (error) {
      // The request layer already showed the error.
    }
  };

  const handleSelect = useMemoizedFn((val: string, row: McpServerItem) => {
    if (val === 'edit') {
      openEdit(row);
    } else if (val === 'delete') {
      handleDelete(row);
    } else if (val === 'accessControl') {
      setAccessOpen({
        open: true,
        currentData: row,
        title: intl.formatMessage({ id: 'models.button.accessSettings' })
      });
    } else if (val === 'detail') {
      navigate(`/models/mcp-servers/detail?id=${row.id}`);
    }
  });

  const handleAccessSave = async (params: {
    id: number;
    data: AccessControlFormData;
  }) => {
    const payload: any = { access_policy: params.data.access_policy };
    if (params.data.principals) {
      payload.principals = params.data.principals;
    }
    await updateMcpServerAccess({ id: params.id, data: payload });
  };

  const handleSortChange = (order: TableOrder | Array<TableOrder>) => {
    handleTableChange({}, {}, order, { action: 'sort' });
  };

  const columns = useMcpColumns({ handleSelect });

  return (
    <>
      <PageBox>
        <FilterBar
          showSelect={false}
          widths={{ input: 300 }}
          buttonText={intl.formatMessage({ id: 'mcp.button.add' })}
          handleInputChange={handleNameChange}
          handleSearch={handleSearch}
          handleDeleteByBatch={handleDeleteBatch}
          handleClickPrimary={openCreate}
        />
        <SealTable
          tableName={PaginationKey.McpServers}
          rowKey="id"
          emptyMinHeight="calc(100vh - 300px)"
          sortDirections={TABLE_SORT_DIRECTIONS}
          onTableSort={handleSortChange}
          showSorterTooltip={false}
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
              image={<IconFont type="icon-captive_portal" />}
              noFoundText={intl.formatMessage({ id: 'noresult.mcp.nofound' })}
              title={intl.formatMessage({ id: 'noresult.mcp.title' })}
              subTitle={intl.formatMessage({ id: 'noresult.mcp.subTitle' })}
              onClick={openCreate}
              buttonText={intl.formatMessage({ id: 'noresult.button.add' })}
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
      </PageBox>
      <McpDrawer
        open={drawer.open}
        action={drawer.action}
        title={drawer.title}
        currentData={drawer.currentData}
        onOk={handleDrawerOk}
        onCancel={() => setDrawer((prev) => ({ ...prev, open: false }))}
      />
      <AccessControlModal
        open={accessOpen.open}
        title={accessOpen.title}
        currentData={accessOpen.currentData as any}
        action={PageAction.EDIT}
        onCancel={() => setAccessOpen((prev) => ({ ...prev, open: false }))}
        queryAccess={async (id) => queryMcpServerAccess(id)}
        updateAccess={handleAccessSave}
        confirmPublic
      />
      <DeleteModal ref={modalRef} />
    </>
  );
};

export default McpServers;
