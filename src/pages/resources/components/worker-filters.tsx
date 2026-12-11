import { SearchOutlined, SyncOutlined } from '@ant-design/icons';
import { BaseSelect, SimpleSelect } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Flex, Input } from 'antd';
import type { ChangeEvent } from 'react';
import { formatWorkerLabel } from '../utils/worker-labels';

interface WorkerFiltersProps {
  label?: string[];
  labelOptions?: Global.BaseOption<string>[];
  labelOptionsLoading?: boolean;
  showCluster: boolean;
  clusterOptions: Global.BaseOption<number>[];
  showMaintenance?: boolean;
  maintenance?: boolean;
  onNameChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onLabelChange: (value: string[]) => void;
  onClusterChange: (value: number) => void;
  onMaintenanceChange?: (value?: boolean) => void;
  onRefresh: () => void;
}

export default function WorkerFilters({
  label,
  labelOptions = [],
  labelOptionsLoading,
  showCluster,
  clusterOptions,
  showMaintenance,
  maintenance,
  onNameChange,
  onLabelChange,
  onClusterChange,
  onMaintenanceChange,
  onRefresh
}: WorkerFiltersProps) {
  const intl = useIntl();
  const namePlaceholder = intl.formatMessage({ id: 'common.filter.name' });
  const labelPlaceholder = intl.formatMessage({ id: 'resources.filter.label' });
  const refreshLabel = intl.formatMessage({ id: 'common.button.refresh' });

  return (
    <Flex
      gap="small"
      wrap
      align="center"
      style={{ width: '100%', minWidth: 0 }}
    >
      <Input
        allowClear
        prefix={
          <SearchOutlined
            style={{ color: 'var(--ant-color-text-placeholder)' }}
          />
        }
        placeholder={namePlaceholder}
        aria-label={namePlaceholder}
        onChange={onNameChange}
        style={{ width: 200 }}
      />
      <SimpleSelect
        mode="multiple"
        showSearch
        allowClear
        options={labelOptions}
        loading={labelOptionsLoading}
        optionFilterProp="label"
        labelRender={({ value }) => formatWorkerLabel(String(value))}
        maxTagCount="responsive"
        value={label || []}
        suffixIcon={
          <SearchOutlined
            style={{ color: 'var(--ant-color-text-placeholder)' }}
          />
        }
        placeholder={labelPlaceholder}
        aria-label={labelPlaceholder}
        onChange={onLabelChange}
        styles={{
          wrapper: {
            width: 300,
            flex: '0 1 300px',
            minWidth: 0,
            maxWidth: '100%'
          }
        }}
      />
      {showCluster ? (
        <BaseSelect
          allowClear
          placeholder={intl.formatMessage({ id: 'clusters.filterBy.cluster' })}
          options={clusterOptions}
          onChange={onClusterChange}
          style={{ width: 200 }}
        />
      ) : null}
      {showMaintenance ? (
        <BaseSelect
          allowClear
          value={maintenance === undefined ? undefined : String(maintenance)}
          placeholder={intl.formatMessage({
            id: 'resources.gpu.filter.maintenance'
          })}
          options={[
            {
              label: intl.formatMessage({
                id: 'resources.gpu.filter.maintenance.enabled'
              }),
              value: 'true'
            },
            {
              label: intl.formatMessage({
                id: 'resources.gpu.filter.maintenance.disabled'
              }),
              value: 'false'
            }
          ]}
          onChange={(val) =>
            onMaintenanceChange?.(
              val === undefined ? undefined : val === 'true'
            )
          }
          style={{ width: 180 }}
        />
      ) : null}
      <Button
        type="text"
        icon={<SyncOutlined />}
        aria-label={refreshLabel}
        title={refreshLabel}
        onClick={onRefresh}
        style={{ color: 'var(--ant-color-text-tertiary)' }}
      />
    </Flex>
  );
}
