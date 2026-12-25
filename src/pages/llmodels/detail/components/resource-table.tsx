import { EyeOutlined } from '@ant-design/icons';
import {
  AutoTooltip,
  DropdownButtons,
  Table as SealTable,
  SectionTitle,
  type TableOrder
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex, Typography } from 'antd';
import { useState, type CSSProperties } from 'react';
import { useDetail } from '../config/context';
import type { ResourceDevice } from '../config/types';
import { metricStateMessageId } from '../utils/metric-state';
import { displayCapacityValue, displayMetricValue } from '../utils/metrics';
import { monitoringRoleName } from '../utils/monitoring-roles';
import { gpuDeviceLabel, sortResourceDevices } from '../utils/resources';
import HelpTooltip from './help-tooltip';
import { AvailabilityNotice, RequestNotice } from './metric-state';

const ResourceTable = ({
  showTitle = true,
  compact = false,
  showNotices = true
}: {
  showTitle?: boolean;
  compact?: boolean;
  showNotices?: boolean;
}) => {
  const intl = useIntl();
  const { resources, instances, inspectDevice } = useDetail();
  const [order, setOrder] = useState<'ascend' | 'descend' | null>(null);
  const t = (key: string) =>
    intl.formatMessage({ id: `modelMonitoring.${key}` });
  const devices = sortResourceDevices(resources.data?.devices || [], order);
  const availabilityReason = resources.data?.reason;
  const availabilityMessageId = metricStateMessageId({
    reason: availabilityReason
  });
  const showAvailabilityNotice =
    devices.length > 0 ||
    (availabilityMessageId !== 'modelMonitoring.state.no_data' &&
      availabilityMessageId !== 'modelMonitoring.state.no_samples');
  const instanceLabels = (ids: number[]) =>
    ids.map((id) => {
      const instance = instances.data?.find((item) => item.id === id);
      return `${instance?.name || `#${id}`} · ${instance ? (instance.role ? monitoringRoleName(instance.role) : t('inference')) : t('unknown')}`;
    });
  const compactText = (value: string, tooltip: string = value) => (
    <Typography.Text
      ellipsis={{ tooltip }}
      style={{ width: '100%', whiteSpace: 'nowrap' }}
    >
      {value}
    </Typography.Text>
  );
  return (
    <Flex
      vertical
      gap={12}
      aria-busy={resources.loading}
      style={
        compact
          ? ({
              '--seal-table-row-min-height': '52px',
              fontVariantNumeric: 'tabular-nums'
            } as CSSProperties)
          : { fontVariantNumeric: 'tabular-nums' }
      }
    >
      {showTitle && (
        <Flex justify="space-between" align="center" gap={12}>
          <Flex align="center" gap={4}>
            <SectionTitle style={{ marginBlockEnd: 0 }}>
              {t('resourceInventory')}
            </SectionTitle>
            <HelpTooltip
              label={t('resourceInventory')}
              content={
                <Flex vertical gap={8}>
                  <span>{t('sharedHardware')}</span>
                  <span>{t('liveResourceSnapshot')}</span>
                </Flex>
              }
            />
          </Flex>
          <Typography.Text type="secondary">{t('current')}</Typography.Text>
        </Flex>
      )}
      {showNotices && (
        <>
          <RequestNotice state={resources} showLoading={false} />
          {showAvailabilityNotice && (
            <AvailabilityNotice
              available={resources.data?.available}
              reason={availabilityReason}
              history
            />
          )}
        </>
      )}
      <SealTable
        rowKey="id"
        dataSource={devices}
        loading={false}
        onTableSort={(sort: TableOrder | TableOrder[]) =>
          setOrder((Array.isArray(sort) ? sort[0]?.order : sort.order) || null)
        }
        columns={[
          {
            dataIndex: 'model_instance_ids',
            title: `${t('instance')} / ${t('role')}`,
            minWidth: 190,
            render: (ids: number[]) =>
              compact ? (
                compactText(instanceLabels(ids).join(', '))
              ) : (
                <Flex vertical gap={4}>
                  {ids.map((id) => {
                    const instance = instances.data?.find(
                      (item) => item.id === id
                    );
                    return (
                      <div key={id}>
                        {instance?.name || `#${id}`}
                        <Typography.Text type="secondary">
                          {' '}
                          ·{' '}
                          {instance
                            ? instance.role
                              ? monitoringRoleName(instance.role)
                              : t('inference')
                            : t('unknown')}
                        </Typography.Text>
                      </div>
                    );
                  })}
                </Flex>
              )
          },
          {
            dataIndex: 'worker_name',
            title: 'Worker',
            minWidth: 150,
            render: (name: string) =>
              compact ? (
                compactText(name)
              ) : (
                <AutoTooltip ghost>{name}</AutoTooltip>
              )
          },
          {
            dataIndex: 'name',
            title: 'GPU',
            minWidth: compact ? 220 : 180,
            render: (_: unknown, device: ResourceDevice) =>
              compact ? (
                compactText(
                  `${gpuDeviceLabel(device, t('chip'))} · ${device.name}`,
                  `${gpuDeviceLabel(device, t('chip'))} · ${device.name} · ${t(device.scope === 'partition' ? 'partition' : 'physicalGPU')}`
                )
              ) : (
                <Flex vertical gap={4} style={{ minWidth: 0, width: '100%' }}>
                  <AutoTooltip ghost>
                    {device.name} · {gpuDeviceLabel(device, t('chip'))}
                  </AutoTooltip>
                  <Typography.Text type="secondary">
                    {t(
                      device.scope === 'partition' ? 'partition' : 'physicalGPU'
                    )}
                  </Typography.Text>
                </Flex>
              )
          },
          {
            dataIndex: 'gpu_utilization',
            title: t('metric.gpu_utilization'),
            minWidth: 130,
            sorter: true,
            sortOrder: order,
            render: (_: unknown, device: ResourceDevice) =>
              displayMetricValue(device.current?.gpu_utilization, 'percent')
          },
          {
            dataIndex: 'gpu_memory',
            title: t('metric.gpu_memory_used'),
            minWidth: 160,
            render: (_: unknown, device: ResourceDevice) =>
              displayCapacityValue(
                device.current?.gpu_memory_used,
                device.current?.gpu_memory_total
              )
          },
          ...(compact
            ? [
                {
                  dataIndex: 'gpu_power',
                  title: t('metric.gpu_power'),
                  minWidth: 100,
                  render: (_: unknown, device: ResourceDevice) =>
                    displayMetricValue(device.current?.gpu_power, 'watts')
                },
                {
                  dataIndex: 'gpu_temperature',
                  title: t('metric.gpu_temperature'),
                  minWidth: 100,
                  render: (_: unknown, device: ResourceDevice) =>
                    displayMetricValue(
                      device.current?.gpu_temperature,
                      'celsius'
                    )
                }
              ]
            : []),
          {
            dataIndex: 'id',
            title: t('actions'),
            minWidth: 100,
            render: (_: unknown, device: ResourceDevice) => (
              <DropdownButtons
                items={[
                  {
                    key: 'details',
                    label: 'modelMonitoring.viewDetails',
                    icon: <EyeOutlined />
                  }
                ]}
                onSelect={(action) => {
                  if (action === 'details') inspectDevice(device);
                }}
              />
            )
          }
        ]}
        scroll={{ x: true }}
      />
    </Flex>
  );
};
export default ResourceTable;
