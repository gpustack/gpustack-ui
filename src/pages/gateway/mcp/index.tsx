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
  type ChildGridOptions,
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
  queryAllMcpServerTools,
  queryMcpServerAccess,
  queryMcpServers,
  updateMcpServer,
  updateMcpServerAccess
} from './apis';
import McpClientConfigModal from './components/mcp-client-config-modal';
import McpDrawer from './components/mcp-drawer';
import McpToolSubTable from './components/mcp-tool-sub-table';
import { getMcpPublicUrl } from './config/mcp-display';
import {
  McpAccessData,
  McpAccessPolicy,
  McpFormData,
  McpPrincipalAccess,
  McpServerItem,
  McpToolItem
} from './config/types';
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
  const [clientConfigRow, setClientConfigRow] = useState<McpServerItem | null>(
    null
  );

  const {
    dataSource,
    queryParams,
    modalRef,
    handleTableChange,
    handleDelete,
    handleDeleteBatch: handleDeleteBatchRaw,
    rowSelection,
    fetchData,
    handlePageChange,
    handleSearch,
    handleNameChange
  } = useTableFetch<McpServerItem>({
    key: PaginationKey.McpServers,
    fetchAPI: queryMcpServers,
    deleteAPI: deleteMcpServer,
    // Event-driven like every other resource list: the server streams MCP
    // server events, so the list updates live without periodic polling.
    watch: true,
    API: MCP_SERVERS,
    contentForDelete: 'menu.gateway.mcp'
  });

  // A built-in server cannot be deleted; refuse a batch that includes one
  // rather than let the backend reject it row by row mid-delete.
  const handleDeleteBatch = useMemoizedFn((options = {}) => {
    const builtinSelected = (rowSelection.selectedRows ?? []).filter(
      (row) => row.builtin
    );
    if (builtinSelected.length > 0) {
      message.warning(intl.formatMessage({ id: 'mcp.builtin.cannotDelete' }));
      return;
    }
    handleDeleteBatchRaw(options);
  });

  // Two-level expand: a provider row opens to its governed tools, loaded on
  // demand. Quick toggles live in the sub-table; full management is on detail.
  const [expandedRowKeys, setExpandedRowKeys] = useState<(number | string)[]>(
    []
  );
  const handleExpandChange = useMemoizedFn(
    (expanded: boolean, record: McpServerItem) => {
      setExpandedRowKeys((prev) =>
        expanded
          ? [...prev, record.id]
          : prev.filter((key) => key !== record.id)
      );
    }
  );
  const loadToolChildren = useMemoizedFn(async (record: McpServerItem) => {
    // A failed expansion (upstream down, backend 500) degrades to an empty
    // child list: the request layer already toasted, and an unhandled
    // rejection here would leave the row spinning.
    try {
      // Every server's tools are governed catalog rows now — the built-in
      // helper's included (seeded by the platform, served read-only).
      return await queryAllMcpServerTools(record.id);
    } catch {
      return [];
    }
  });
  const renderToolChildren = useMemoizedFn(
    (list: McpToolItem[], options: ChildGridOptions) => {
      // The table always passes the expanded row as `parent`.
      const parent = options.parent as McpServerItem;
      return (
        <McpToolSubTable
          tools={list}
          server={parent}
          readOnly={!!parent?.builtin || parent?.authz === 'delegated'}
          gridTemplate={options.gridTemplate}
          prefixWidth={options.prefixWidth}
          columns={options.columns}
        />
      );
    }
  );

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
        // Edit always opens on a row; guard anyway rather than assert, so a
        // desynchronized state fails softly instead of with a TypeError.
        if (!drawer.currentData?.id) {
          return;
        }
        // The slug is immutable: the server ignores it, and it is not sent.
        const { slug, ...rest } = data;
        await updateMcpServer({ id: drawer.currentData.id, data: rest });
      } else {
        await createMcpServer({ data });
      }
      fetchData();
      setDrawer((prev) => ({ ...prev, open: false }));
      message.success(intl.formatMessage({ id: 'common.message.success' }));
    } catch {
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
      navigate(`/gateway/mcp/detail?id=${row.id}`);
    } else if (val === 'clientConfig') {
      setClientConfigRow(row);
    }
  });

  const handleAccessSave = async (params: {
    id: number;
    data: AccessControlFormData;
  }) => {
    // The server modal never offers inherit (no allowInherit), so the policy
    // is one of the MCP values; the shared form type is wider (plugin
    // policies, string principal kinds), hence the narrowing the tool access
    // path in the governance table performs as well.
    const policy = params.data.access_policy as McpAccessPolicy;
    const payload: McpAccessData = {
      access_policy: policy,
      ...(params.data.principals
        ? {
            principals: params.data.principals.map((principal) => ({
              principal_type:
                principal.principal_type as McpPrincipalAccess['principal_type'],
              principal_id: principal.principal_id
            }))
          }
        : {})
    };
    await updateMcpServerAccess({ id: params.id, data: payload });
    // The list is event-driven too, but the row should read the new policy
    // right away rather than on the next event.
    fetchData();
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
          // Wired to both the bar and the table: the bar's delete button and
          // the table's checkboxes read the same selection.
          rowSelection={rowSelection}
        />
        <SealTable
          tableName={PaginationKey.McpServers}
          rowKey="id"
          // Long rows (name + status, path, endpoint, policy, time) scroll
          // horizontally like every other primary list instead of squeezing.
          scroll={{ x: true }}
          rowSelection={rowSelection}
          emptyMinHeight="calc(100vh - 300px)"
          sortDirections={TABLE_SORT_DIRECTIONS}
          onTableSort={handleSortChange}
          showSorterTooltip={false}
          dataSource={dataSource.dataList}
          loading={dataSource.loading}
          loadend={dataSource.loadend}
          columns={columns}
          expandable
          childParentKey="mcp_server_id"
          expandedRowKeys={expandedRowKeys}
          onExpand={handleExpandChange}
          pollingChildren={false}
          loadChildren={loadToolChildren}
          loadChildrenAPI={(record: McpServerItem) =>
            `${MCP_SERVERS}/${record.id}/tools`
          }
          renderChildren={renderToolChildren}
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
      <McpClientConfigModal
        open={!!clientConfigRow}
        id={clientConfigRow?.id}
        path={
          clientConfigRow ? getMcpPublicUrl(clientConfigRow.path) : undefined
        }
        accessPolicy={clientConfigRow?.access_policy}
        onCancel={() => setClientConfigRow(null)}
      />
    </>
  );
};

export default McpServers;
