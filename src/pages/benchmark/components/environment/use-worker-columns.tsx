import { roleLabel } from '@/pages/llmodels/components/pd/role-status';
import { convertFileSize } from '@/utils';
import { AutoTooltip, ThemeTag } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex } from 'antd';

const monoStyle: React.CSSProperties = {
  fontFamily: 'var(--ant-font-family-code)',
  whiteSpace: 'nowrap'
};

export default function useWorkerColumns(): {
  title: string;
  dataIndex: string;
  key: string;
  span: number;
  colStyle?: React.CSSProperties;
  render?: (value: any, record: any) => React.ReactNode;
}[] {
  const intl = useIntl();

  return [
    {
      title: intl.formatMessage({ id: 'benchmark.env.workerName' }),
      dataIndex: 'name',
      key: 'name',
      span: 4,
      render: (value: string, record: any) => {
        return (
          <Flex align="center" gap={8} style={{ minWidth: 0 }}>
            <AutoTooltip ghost>{value}</AutoTooltip>
            {record.isMain && (
              <ThemeTag color="geekblue" style={{ flexShrink: 0 }}>
                {intl.formatMessage({ id: 'resourceDetail.mainWorker' })}
              </ThemeTag>
            )}
          </Flex>
        );
      }
    },
    {
      // Which members of the deployment ran here. The point of the column is a
      // disaggregated group: without it the rows are indistinguishable
      // machines, and the reader cannot tell prefill from decode — nor why the
      // Main row has no driver version (a router holds no card).
      title: intl.formatMessage({ id: 'benchmark.env.hostedMembers' }),
      dataIndex: 'hosted',
      key: 'hosted',
      span: 4,
      render: (hosted: { name: string; role?: string }[]) => {
        if (!hosted?.length) {
          return '-';
        }
        return (
          <Flex gap={4} wrap>
            {hosted.map((member) => (
              <ThemeTag key={member.name}>
                {/* The role when the member has one, the instance name
                    otherwise: a plain model's members carry no role, and there
                    the name is the only thing that tells two replicas apart. */}
                {member.role ? roleLabel(intl, member.role) : member.name}
              </ThemeTag>
            ))}
          </Flex>
        );
      }
    },
    {
      title: intl.formatMessage({ id: 'benchmark.env.system' }),
      dataIndex: 'os',
      key: 'system',
      span: 4,
      render: (_os: { name: string; version: string }, record: any) => {
        return (
          <AutoTooltip
            ghost
          >{`${record.os?.name || ''} (${record.os?.version || ''})`}</AutoTooltip>
        );
      }
    },
    {
      title: intl.formatMessage({ id: 'benchmark.env.runtimeVersion' }),
      dataIndex: 'runtime_version',
      key: 'runtime_version',
      span: 3,
      render: (_val: any, record: any) => {
        return (
          <AutoTooltip ghost>
            <span style={monoStyle}>{record.runtime_version || ''}</span>
          </AutoTooltip>
        );
      }
    },
    {
      title: intl.formatMessage({ id: 'benchmark.env.driverVersion' }),
      dataIndex: 'driver_version',
      key: 'driver_version',
      span: 3,
      render: (_val: any, record: any) => {
        return (
          <AutoTooltip ghost>
            <span style={monoStyle}>{record.driver_version || ''}</span>
          </AutoTooltip>
        );
      }
    },
    {
      title: intl.formatMessage({ id: 'benchmark.env.cpuCounts' }),
      dataIndex: 'cpu_total',
      key: 'cpu_total',
      span: 3,
      render: (value: number) => <span style={monoStyle}>{value ?? '-'}</span>
    },
    {
      title: intl.formatMessage({ id: 'resources.table.memory' }),
      dataIndex: 'memory_total',
      key: 'memory_total',
      span: 3,
      render: (value: number) => (
        <span style={monoStyle}>{convertFileSize(value)}</span>
      )
    }
  ];
}
