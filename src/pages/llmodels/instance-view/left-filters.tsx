import CategorySelect from '@/pages/_components/category-select';
import { SearchOutlined, SyncOutlined } from '@ant-design/icons';
import { BaseSelect, type StatusType } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Input, Space } from 'antd';
import React from 'react';
import useFilterStatus from '../hooks/use-filter-status';
import WorkerFilter from './worker-filter';
interface LeftFiltersProps {
  handleNameChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleClusterChange: (value: number) => void;
  handleStatusChange: (value: string) => void;
  handleWorkerChange?: (value?: number) => void;
  handleCategoryChange?: (value: string) => void;
  handleSearch: () => void;
  clusterList: Global.BaseOption<number>[];
  clusterId?: number;
  showWorker?: boolean;
  showCategory?: boolean;
  extra?: React.ReactNode;
  filterOptions?: {
    optionList: {
      label: string;
      value: string;
      status: StatusType;
    }[];
  };
}

const LeftFilters: React.FC<LeftFiltersProps> = (props) => {
  const {
    handleNameChange,
    handleClusterChange,
    handleStatusChange,
    handleWorkerChange,
    handleCategoryChange,
    handleSearch,
    clusterList,
    clusterId,
    showWorker = true,
    showCategory = false,
    extra,
    filterOptions
  } = props;
  const { labelRender, optionRender, statusOptions } =
    useFilterStatus(filterOptions);
  const intl = useIntl();

  return (
    <Space wrap={!!extra}>
      <Input
        prefix={
          <SearchOutlined
            style={{ color: 'var(--ant-color-text-placeholder)' }}
          ></SearchOutlined>
        }
        placeholder={intl.formatMessage({ id: 'common.filter.name' })}
        style={{ width: 200 }}
        size="large"
        allowClear
        onChange={handleNameChange}
      ></Input>
      <BaseSelect
        allowClear
        showSearch={false}
        placeholder={intl.formatMessage({
          id: 'clusters.filterBy.cluster'
        })}
        style={{ width: 160 }}
        size="large"
        maxTagCount={1}
        onChange={handleClusterChange}
        options={clusterList}
      ></BaseSelect>
      {showCategory && (
        <CategorySelect
          control="filter"
          allowClear
          showSearch={false}
          placeholder={intl.formatMessage({
            id: 'models.filter.category'
          })}
          style={{ width: 160 }}
          size="large"
          maxTagCount={1}
          onChange={handleCategoryChange}
        />
      )}
      {showWorker && (
        <WorkerFilter
          key={clusterId}
          clusterId={clusterId}
          onChange={handleWorkerChange}
        />
      )}
      <BaseSelect
        allowClear
        showSearch={false}
        placeholder={intl.formatMessage({ id: 'common.filter.status' })}
        style={{ width: 180 }}
        size="large"
        maxTagCount={1}
        optionRender={optionRender}
        labelRender={labelRender}
        options={statusOptions}
        onChange={handleStatusChange}
      ></BaseSelect>
      {extra}
      <Button
        type="text"
        aria-label={intl.formatMessage({ id: 'common.button.refresh' })}
        style={{ color: 'var(--ant-color-text-tertiary)' }}
        onClick={handleSearch}
        icon={<SyncOutlined></SyncOutlined>}
      ></Button>
    </Space>
  );
};

export default LeftFilters;
