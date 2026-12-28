import { PageAction } from '@/config';
import { PaginationKey, TABLE_SORT_DIRECTIONS } from '@/config/settings';
import useTableFetch from '@/hooks/use-table-fetch';
import { PlusOutlined } from '@ant-design/icons';
import {
  DeleteModal,
  FilterBar,
  IconFont,
  NoResult,
  Table as SealTable,
  useAccess,
  type TableOrder
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Button, Divider, message } from 'antd';
import _ from 'lodash';
import { useMemo } from 'react';
import PageBox from '../../_components/page-box';
import { EditorHeader } from '../components/editor-layout';
import {
  deletePriorityClass,
  PRIORITY_CLASS_API,
  queryPriorityClasses
} from './apis';
import EditPriorityClassModal from './components/edit-priority-class-modal';
import { FormData, ListItem } from './config/types';
import usePriorityClassColumns from './hooks/use-priority-class-columns';
import usePriorityClassModal from './hooks/use-priority-class-modal';
import useCreatePriorityClass from './services/use-create-priority-class';
import useUpdatePriorityClass from './services/use-update-priority-class';

// The request priority classes: what a grant names and what a recorded
// request's value is shown as. A section of Settings, the page being the
// platform administrator's; adding, editing and deleting stays a platform
// admin's on the server too.
const PriorityClasses: React.FC = () => {
  const intl = useIntl();
  const access = useAccess() || {};
  const canManage = !!access.canSeeAdmin;

  const {
    dataSource,
    queryParams,
    sortOrder,
    modalRef,
    handleDelete,
    fetchData,
    handlePageChange,
    handleTableChange,
    handleSearch,
    handleNameChange
  } = useTableFetch<ListItem>({
    key: PaginationKey.PriorityClasses,
    fetchAPI: queryPriorityClasses,
    deleteAPI: deletePriorityClass,
    watch: false,
    polling: false,
    API: PRIORITY_CLASS_API,
    // A message id, not text: the delete confirmation formats it itself.
    contentForDelete: 'menu.settings.priorityClasses'
  });

  const { fetchData: createPriorityClass } = useCreatePriorityClass();
  const { fetchData: updatePriorityClass } = useUpdatePriorityClass();
  const { openModalStatus, openModal, closeModal } = usePriorityClassModal();

  const handleAdd = () => {
    openModal(
      PageAction.CREATE,
      intl.formatMessage({ id: 'gateway.priorityClasses.add' })
    );
  };

  // Making a class the default is the one write the row menu does itself:
  // it says nothing about the class's name, value or description, so it
  // carries them back as they are and the mark beside them.
  const handleSetDefault = async (row: ListItem) => {
    try {
      await updatePriorityClass({
        id: row.id,
        data: {
          name: row.name,
          value: row.value,
          description: row.description ?? null,
          is_default: true
        }
      });
      fetchData();
      message.success(intl.formatMessage({ id: 'common.message.success' }));
    } catch (error) {
      // it's handled in interceptor
    }
  };

  const handleEdit = (row: ListItem) => {
    openModal(
      PageAction.EDIT,
      intl.formatMessage({ id: 'gateway.priorityClasses.edit' }),
      row
    );
  };

  const handleModalOk = async (data: FormData) => {
    try {
      if (openModalStatus.currentData) {
        await updatePriorityClass({
          id: openModalStatus.currentData.id,
          data
        });
      } else {
        await createPriorityClass({ data });
      }
      fetchData();
      closeModal();
      message.success(intl.formatMessage({ id: 'common.message.success' }));
    } catch (error) {
      // it's handled in interceptor
    }
  };

  const handleSelect = useMemoizedFn((val: string, row: ListItem) => {
    if (val === 'edit') {
      handleEdit(row);
    } else if (val === 'setDefault') {
      handleSetDefault(row);
    } else if (val === 'delete') {
      handleDelete(
        { ...row },
        {
          tips: intl.formatMessage({
            id: 'gateway.priorityClasses.delete.tips'
          })
        }
      );
    }
  });

  const handleTableSort = (order: TableOrder | Array<TableOrder>) => {
    handleTableChange({}, {}, order, { action: 'sort' });
  };

  const renderEmpty = () => {
    return (
      <NoResult
        minHeight="calc(100vh - 300px)"
        loading={dataSource.loading}
        loadend={dataSource.loadend}
        dataSource={visibleClasses}
        image={<IconFont type="icon-rank1" />}
        filters={_.pick(queryParams, ['search'])}
        noFoundText={intl.formatMessage({
          id: 'noresult.gateway.priorityClasses.nofound'
        })}
        title={intl.formatMessage({
          id: 'noresult.gateway.priorityClasses.title'
        })}
        subTitle={intl.formatMessage({
          id: 'noresult.gateway.priorityClasses.subTitle'
        })}
        onClick={canManage ? handleAdd : undefined}
        buttonText={intl.formatMessage({ id: 'noresult.button.add' })}
      />
    );
  };

  const columns = usePriorityClassColumns({ handleSelect, sortOrder });

  // The server lists the classes without a search, so the keyword is
  // applied here, on the name: the table is a few rows, and a filter bar
  // that sent a word nowhere would be the worse trade.
  const keyword = (queryParams.search || '').trim().toLowerCase();
  const visibleClasses = useMemo(
    () =>
      keyword
        ? dataSource.dataList.filter((row) =>
            row.name.toLowerCase().includes(keyword)
          )
        : dataSource.dataList,
    [dataSource.dataList, keyword]
  );

  return (
    <>
      <PageBox>
        <EditorHeader
          title={intl.formatMessage({ id: 'menu.settings.priorityClasses' })}
          description={intl.formatMessage({
            id: 'settings.priorityClasses.description'
          })}
        >
          {canManage && (
            <Button
              type="primary"
              style={{ height: 36 }}
              icon={<PlusOutlined />}
              onClick={handleAdd}
            >
              {intl.formatMessage({ id: 'gateway.priorityClasses.add' })}
            </Button>
          )}
        </EditorHeader>
        <Divider
          style={{ margin: 'var(--ant-margin) 0 var(--ant-margin-lg)' }}
        />
        <FilterBar
          showSelect={false}
          inputHolder={intl.formatMessage({
            id: 'gateway.priorityClasses.filter.name'
          })}
          handleSearch={handleSearch}
          handleInputChange={handleNameChange}
          showPrimaryButton={false}
          widths={{ input: 300 }}
        />
        <SealTable
          tableName={PaginationKey.PriorityClasses}
          columns={columns}
          dataSource={visibleClasses}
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
            showSizeChanger: true,
            pageSize: queryParams.perPage,
            current: queryParams.page,
            total: keyword ? visibleClasses.length : dataSource.total,
            hideOnSinglePage: queryParams.perPage === 10,
            onChange: handlePageChange
          }}
        />
      </PageBox>
      <EditPriorityClassModal
        open={openModalStatus.open}
        action={openModalStatus.action}
        title={openModalStatus.title}
        data={openModalStatus.currentData}
        onCancel={closeModal}
        onOk={handleModalOk}
      />
      <DeleteModal ref={modalRef} />
    </>
  );
};

export default PriorityClasses;
