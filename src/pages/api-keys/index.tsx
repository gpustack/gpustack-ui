import { PageAction } from '@/config';
import { PaginationKey } from '@/config/settings';
import type { PageActionType } from '@/config/types';
import {
  formatPriorityClassName,
  RequestPriorityPolicy,
  useRequestPriorityClasses
} from '@/hooks/use-request-priority-classes';
import useTableFetch from '@/hooks/use-table-fetch';
import { renderUserOption } from '@/pages/users/components/user-option-content';
import useQueryUserList from '@/pages/users/services/use-query-user-list';
import {
  formatUserOption,
  matchesUserOption
} from '@/pages/users/utils/format-user-option';
import { SearchOutlined, SyncOutlined } from '@ant-design/icons';
import {
  BaseSelect,
  DeleteModal,
  FilterBar,
  IconFont,
  NoResult,
  Table as SealTable,
  type TableOrder
} from '@gpustack/core-ui';
import { useAccess, useIntl, useModel } from '@umijs/max';
import useMemoizedFn from 'ahooks/lib/useMemoizedFn';
import { Button, Input, Space } from 'antd';
import _ from 'lodash';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PageBox from '../_components/page-box';
import { deleteApisKey, queryApisKeysList } from './apis';
import AddAPIKeyModal from './components/add-apikey-modal';
import { ListItem } from './config/types';
import useKeysColumns from './hooks/use-keys-columns';
import {
  APIKeyConfigActionMount,
  getAPIKeyConfigActions,
  type APIKeyConfigActionController
} from './plugin';

const APIKeys: React.FC = () => {
  const access = useAccess();
  // `canSeeOrgAdmin` widens to Org owners in the enterprise build —
  // mirrors the BE's "platform admin OR current-Org owner" gate on
  // listing every key in scope. Personal/member users continue to see
  // only their own keys (`user_id: undefined`).
  const canSeeAllKeys = !!access.canSeeOrgAdmin;
  const {
    TABLE_SORT_DIRECTIONS,
    dataSource,
    rowSelection,
    queryParams,
    sortOrder,
    modalRef,
    handleDelete,
    handleDeleteBatch,
    fetchData,
    handlePageChange,
    handleTableChange,
    handleQueryChange,
    handleSearch,
    handleNameChange
  } = useTableFetch<ListItem>({
    key: PaginationKey.APIKeys,
    fetchAPI: queryApisKeysList,
    deleteAPI: deleteApisKey,
    contentForDelete: 'apikeys.table.apikeys',
    defaultQueryParams: {
      user_id: canSeeAllKeys ? '*' : undefined
    }
  });
  const {
    dataList: userList,
    fetchData: fetchUserData,
    cancelRequest: cancelUserRequest
  } = useQueryUserList({
    getLabel: (item) => formatUserOption(item).label,
    getValue: (item) => item.id
  });
  const userOptions = useMemo(
    () => userList.map((user) => ({ ...user, ...formatUserOption(user) })),
    [userList]
  );

  const intl = useIntl();

  // Generic per-row plugin slot. Each enterprise plugin contributes a
  // `{ key, labelId, icon, priority, form, useCreate }` entry; the
  // host renders a button per entry in the dropdown and renders one
  // `APIKeyConfigActionMount` per entry — those mounts own each
  // entry's controller and register it back into `controllersRef` so
  // dropdown clicks can route to the correct `openModal`. See
  // `./plugin.tsx`.
  //
  // The action list is read once. Plugins are registered at boot and
  // never recompute, so the reference is stable for the lifetime of
  // the page and `useMemo([])` is safe.
  const configActions = useMemo(() => getAPIKeyConfigActions(), []);
  const controllersRef = useRef<Record<string, APIKeyConfigActionController>>(
    {}
  );
  const registerController = useCallback(
    (key: string, controller: APIKeyConfigActionController) => {
      controllersRef.current[key] = controller;
    },
    []
  );

  const [openAddModal, setOpenAddModal] = useState<{
    open: boolean;
    action: PageActionType;
    title: string;
    currentData?: Partial<ListItem> | null;
  }>({
    open: false,
    action: PageAction.CREATE,
    title: '',
    currentData: null
  });

  useEffect(() => {
    // `scope=current_org` limits the creator dropdown to members of the
    // active Org. Without it, an Org owner sees every user in the
    // system — most of whom can't own a key visible in this list, so
    // selecting them produces an empty result. The BE drops the
    // param silently when the request has no Org context, so callers
    // without an Org keep the full-directory behavior.
    fetchUserData({
      page: -1,
      scope: 'current_org'
    });
    return () => {
      cancelUserRequest();
    };
  }, []);

  const handleAddKey = () => {
    setOpenAddModal({
      open: true,
      title: intl.formatMessage({ id: 'apikeys.button.create' }),
      action: PageAction.CREATE,
      currentData: null
    });
  };

  const handleEditKey = (record: ListItem) => {
    setOpenAddModal({
      open: true,
      title: intl.formatMessage({ id: 'apikeys.button.edit' }),
      action: PageAction.EDIT,
      currentData: record
    });
  };

  // The caller's own class and policy: the hint above the list, and what
  // their own keys may run as. An administrator editing someone else's key
  // is bound by that owner's grant, not their own -- the drawer is given
  // the owner, looked up in the directory the creator filter already loads.
  const { initialState } = useModel('@@initialState') || {};
  const currentUser = initialState?.currentUser as Global.UserInfo | undefined;
  const { classes: priorityClasses, byId: priorityClassesById } =
    useRequestPriorityClasses();
  const currentPriorityClass =
    currentUser?.request_priority == null
      ? undefined
      : priorityClasses.find(
          (cls) => cls.value === currentUser.request_priority
        );
  const currentPolicyFixed =
    currentUser?.request_priority_policy === RequestPriorityPolicy.FIXED;
  // The owner of the key being created or edited: the caller on create and
  // on their own keys, the user the key belongs to otherwise. The list
  // names a key's owner by name only, so the name is what is matched.
  const editedOwnerName = openAddModal.currentData?.user_name;
  const keyOwner =
    openAddModal.action === PageAction.CREATE ||
    !editedOwnerName ||
    editedOwnerName === currentUser?.username
      ? currentUser
      : userOptions.find((user) => user.username === editedOwnerName);

  const handleModalOk = async () => {
    try {
      await fetchData();
    } catch (error) {
      // do nothing
    }
  };

  const handleModalCancel = () => {
    setOpenAddModal({
      open: false,
      title: '',
      action: PageAction.CREATE,
      currentData: null
    });
  };

  const onSelect = useMemoizedFn(
    async (
      val: string,
      record: ListItem,
      item?: { onClick?: (r: ListItem) => void }
    ) => {
      if (item?.onClick) {
        item.onClick(record);
        return;
      }
      if (val === 'delete') {
        handleDelete(record);
      } else if (val === 'edit') {
        handleEditKey(record);
      }
    }
  );

  // Each plugin entry's button onClick routes here. The controller
  // registry is populated by each `APIKeyConfigActionMount` on mount.
  const handleConfigAction = useMemoizedFn(
    (actionKey: string, record: ListItem) => {
      controllersRef.current[actionKey]?.openModal(record);
    }
  );

  const handleUserChange = (val: string) => {
    handleQueryChange({
      user_id: val || '*'
    });
  };

  const handleTableSort = (order: TableOrder | Array<TableOrder>) => {
    handleTableChange({}, {}, order, { action: 'sort' });
  };

  const renderEmpty = () => {
    return (
      <NoResult
        minHeight="calc(100vh - 300px)"
        loading={dataSource.loading}
        loadend={dataSource.loadend}
        dataSource={dataSource.dataList}
        image={<IconFont type="icon-key" />}
        filters={{
          ..._.omit(queryParams, ['sort_by']),
          user_id: queryParams.user_id === '*' ? undefined : queryParams.user_id
        }}
        noFoundText={intl.formatMessage({
          id: 'noresult.keys.nofound'
        })}
        title={intl.formatMessage({ id: 'noresult.keys.title' })}
        subTitle={intl.formatMessage({ id: 'noresult.keys.subTitle' })}
        onClick={handleAddKey}
        buttonText={intl.formatMessage({ id: 'noresult.button.add' })}
      ></NoResult>
    );
  };

  const columns = useKeysColumns({
    handleSelect: onSelect,
    sortOrder,
    showCreator: canSeeAllKeys,
    priorityClasses: priorityClassesById,
    // A fixed policy runs every key of that owner at the owner's class,
    // whatever class a key carries; the cell says what runs. Stated for the
    // caller only: the rows of other owners are judged by their own.
    fixedPolicyOwner:
      currentPolicyFixed && currentPriorityClass && currentUser?.username
        ? { userName: currentUser.username, classId: currentPriorityClass.id }
        : undefined,
    configActions,
    onConfigAction: handleConfigAction
  });

  return (
    <>
      <PageBox>
        <FilterBar
          left={
            <Space>
              <Input
                prefix={
                  <SearchOutlined
                    style={{ color: 'var(--ant-color-text-placeholder)' }}
                  />
                }
                placeholder={intl.formatMessage({ id: 'common.filter.name' })}
                style={{ width: 300 }}
                allowClear
                onChange={handleNameChange}
              />
              {canSeeAllKeys && (
                <BaseSelect
                  allowClear
                  showSearch={{ filterOption: matchesUserOption }}
                  placeholder={intl.formatMessage({
                    id: 'common.filter.byCreator'
                  })}
                  style={{ width: 230 }}
                  options={userOptions}
                  optionRender={renderUserOption}
                  onChange={handleUserChange}
                />
              )}
              <Button
                type="text"
                style={{ color: 'var(--ant-color-text-tertiary)' }}
                onClick={handleSearch}
                aria-label={intl.formatMessage({ id: 'common.button.refresh' })}
                title={intl.formatMessage({ id: 'common.button.refresh' })}
                icon={<SyncOutlined />}
              />
            </Space>
          }
          buttonText={intl.formatMessage({ id: 'apikeys.button.create' })}
          handleSearch={handleSearch}
          handleDeleteByBatch={handleDeleteBatch}
          handleClickPrimary={handleAddKey}
          handleSelectChange={handleUserChange}
          handleInputChange={handleNameChange}
          rowSelection={rowSelection}
        ></FilterBar>
        {/* The caller's own class and policy, so the choices in the column
            read as what they follow from. An administrator is held to the
            same rule on their own keys. */}
        {currentPriorityClass && (
          <div
            style={{
              marginBottom: 12,
              color: 'var(--ant-color-text-secondary)',
              fontSize: 12
            }}
          >
            {intl.formatMessage(
              { id: 'apikeys.requestPriority.current' },
              {
                name: formatPriorityClassName(currentPriorityClass.name),
                value: currentPriorityClass.value,
                policy: intl.formatMessage({
                  id: `requestPriority.policy.${(
                    currentUser?.request_priority_policy ?? 'DECREASE_ONLY'
                  ).toLowerCase()}`
                })
              }
            )}
            {currentPolicyFixed &&
              ` ${intl.formatMessage({ id: 'apikeys.requestPriority.fixedHint' })}`}
          </div>
        )}
        <SealTable
          tableName={PaginationKey.APIKeys}
          columns={columns}
          dataSource={dataSource.dataList}
          rowSelection={rowSelection}
          loading={dataSource.loading}
          loadend={dataSource.loadend}
          sortDirections={TABLE_SORT_DIRECTIONS}
          showSorterTooltip={false}
          rowKey="id"
          scroll={{ x: true }}
          onTableSort={handleTableSort}
          empty={renderEmpty()}
          emptyMinHeight="calc(100vh - 300px)"
          pagination={{
            size: 'middle',
            showSizeChanger: true,
            pageSize: queryParams.perPage,
            current: queryParams.page,
            total: dataSource.total,
            hideOnSinglePage: queryParams.perPage === 10,
            onChange: handlePageChange
          }}
        ></SealTable>
      </PageBox>
      <AddAPIKeyModal
        open={openAddModal.open}
        action={openAddModal.action}
        title={openAddModal.title}
        currentData={openAddModal.currentData}
        priorityClasses={priorityClasses}
        owner={keyOwner}
        onCancel={handleModalCancel}
        onOk={handleModalOk}
      ></AddAPIKeyModal>
      <DeleteModal ref={modalRef}></DeleteModal>
      {/* One mount per registered action. Each mount calls its
          entry's `useCreate` (single hook per component, so iterating
          the plugin list doesn't violate the Rules of Hooks),
          renders the form, and registers its controller so dropdown
          clicks can dispatch to it. */}
      {configActions.map((action) => (
        <APIKeyConfigActionMount
          key={action.key}
          action={action}
          registerController={registerController}
          onOk={fetchData}
        />
      ))}
    </>
  );
};

export default APIKeys;
