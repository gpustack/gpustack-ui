import { HelpTooltip } from '@/pages/_components/monitoring';
import { InstanceStatusMapValue, status } from '@/pages/llmodels/config';
import { convertFileSize } from '@/utils';
import {
  AutoTooltip,
  OverlayScroller,
  ProgressBar,
  StatusDot
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Divider, Flex, Popover, Spin, Typography } from 'antd';
import { useState } from 'react';
import type { GPUAllocations, GPUDeviceItem } from '../config/types';
import useQueryGPUAllocations from '../hooks/use-query-gpu-allocations';
import { calcMemoryAllocation } from '../utils/utilization';
import styles from './gpu-allocation-cell.module.less';

const statusDotStyles = {
  root: { lineHeight: 'var(--ant-line-height)' }
} as const;

// Extends into the popover's padding, so that the scrollbar does not cover the
// amounts and they stay aligned with the summary above.
const scrollerStyle = {
  width: 'calc(100% + 12px)',
  padding: '0 12px 0 0',
  marginInlineEnd: -12
} as const;

const formatVRAM = (value?: number | null) =>
  value == null ? '-' : convertFileSize(value);

const AmountRow = ({
  label,
  value
}: {
  label: string;
  value?: number | null;
}) => (
  <Flex justify="space-between" gap={16}>
    <Typography.Text type="secondary">{label}</Typography.Text>
    <span className={styles.numeric}>{formatVRAM(value)}</span>
  </Flex>
);

const AllocationDetail = ({ data }: { data: GPUAllocations }) => {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });

  return (
    <Flex vertical gap={12}>
      <Flex vertical gap={4}>
        <AmountRow label={t('resources.table.total')} value={data.total} />
        <AmountRow
          label={t('resources.table.systemReserved')}
          value={data.system_reserved}
        />
        <AmountRow
          label={t('resources.table.allocated')}
          value={data.allocated}
        />
        <AmountRow
          label={t('resources.table.allocatable')}
          value={data.allocatable}
        />
      </Flex>
      <Divider style={{ margin: 0 }} />
      <OverlayScroller maxHeight={280} style={scrollerStyle}>
        <Flex vertical gap={8}>
          {data.items.map((item) => (
            <Flex
              key={item.model_instance_id}
              justify="space-between"
              align="flex-start"
              gap={16}
            >
              <Flex vertical style={{ minWidth: 0, flex: 1 }}>
                <Typography.Link
                  href={`#/models/deployments/detail?id=${item.model_id}`}
                >
                  <AutoTooltip ghost>{item.model_instance_name}</AutoTooltip>
                </Typography.Link>
                <StatusDot
                  styles={statusDotStyles}
                  statusValue={{
                    status: status[item.state] || status.unknown,
                    text: InstanceStatusMapValue[item.state] || item.state
                  }}
                />
              </Flex>
              <span className={styles.numeric}>{formatVRAM(item.vram)}</span>
            </Flex>
          ))}
          {data.hidden_vram > 0 ? (
            <AmountRow
              label={t('resources.gpu.allocation.hidden')}
              value={data.hidden_vram}
            />
          ) : null}
          {!data.items.length && !(data.hidden_vram > 0) ? (
            <Typography.Text type="secondary">
              {t('resources.gpu.allocation.empty')}
            </Typography.Text>
          ) : null}
        </Flex>
      </OverlayScroller>
    </Flex>
  );
};

interface GPUAllocationPopoverProps {
  gpuId: string;
  index: number;
  percent: number;
}

const GPUAllocationPopover = ({
  gpuId,
  index,
  percent
}: GPUAllocationPopoverProps) => {
  const intl = useIntl();
  const [open, setOpen] = useState(false);
  const { allocations, loading, failed, fetchAllocations, cancelRequest } =
    useQueryGPUAllocations();

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      fetchAllocations(gpuId);
    } else {
      cancelRequest();
    }
  };

  const title = intl.formatMessage({ id: 'resources.table.vramallocated' });

  const renderDetail = () => {
    if (failed) {
      return (
        <Flex align="center" justify="space-between" gap={16}>
          <Typography.Text type="secondary">
            {intl.formatMessage({ id: 'resources.gpu.allocation.failed' })}
          </Typography.Text>
          <Button size="small" onClick={() => fetchAllocations(gpuId)}>
            {intl.formatMessage({ id: 'common.button.retry' })}
          </Button>
        </Flex>
      );
    }
    if (!allocations) {
      return (
        <Flex justify="center" style={{ paddingBlock: 24 }}>
          <Spin />
        </Flex>
      );
    }
    return (
      <Spin spinning={loading}>
        <AllocationDetail data={allocations} />
      </Spin>
    );
  };

  return (
    <Popover
      trigger="click"
      placement="bottomRight"
      open={open}
      onOpenChange={handleOpenChange}
      content={
        // The popover is a React child of the table row, so its clicks would
        // otherwise reach the row's handlers.
        <Flex
          vertical
          gap={12}
          style={{ width: 340 }}
          onClick={(event) => event.stopPropagation()}
        >
          <Flex align="center" gap={4}>
            <Typography.Text strong>{`${title} [${index}]`}</Typography.Text>
            <HelpTooltip
              label={title}
              content={intl.formatMessage({
                id: 'resources.gpu.allocation.tips'
              })}
            />
          </Flex>
          {renderDetail()}
        </Flex>
      }
    >
      <button
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-label={intl.formatMessage(
          { id: 'resources.gpu.allocation.view' },
          { index, percent }
        )}
        onClick={(event) => event.stopPropagation()}
      >
        <ProgressBar percent={percent} />
      </button>
    </Popover>
  );
};

interface GPUAllocationCellProps {
  // Absent when the device cannot be addressed; the bar is then read-only.
  gpuId?: string | null;
  index: number;
  memory: GPUDeviceItem['memory'];
}

/**
 * Share of a GPU's VRAM the scheduler has allocated. Opening it lists the model
 * instances that hold it.
 */
export default function GPUAllocationCell({
  gpuId,
  index,
  memory
}: GPUAllocationCellProps) {
  const percent = calcMemoryAllocation(memory);

  if (percent === null) {
    return <span>-</span>;
  }

  // Servers that cannot break an allocation down do not report `allocatable`.
  if (!gpuId || memory?.allocatable === undefined) {
    return <ProgressBar percent={percent} />;
  }

  // The popover owns its request and open state, so both end with it when a
  // refresh of the list leaves nothing to open.
  return <GPUAllocationPopover gpuId={gpuId} index={index} percent={percent} />;
}
