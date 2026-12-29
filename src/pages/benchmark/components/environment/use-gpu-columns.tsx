import { convertFileSize } from '@/utils';
import { AutoTooltip } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';

const monoStyle = { fontFamily: 'var(--ant-font-family-code)' };

export default function useGPUColumns(): {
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
      title: intl.formatMessage({ id: 'benchmark.env.gpuName' }),
      dataIndex: 'name',
      key: 'name',
      span: 6,
      colStyle: { paddingLeft: 12 },
      render: (value: string) => <AutoTooltip ghost>{value}</AutoTooltip>
    },
    {
      title: intl.formatMessage({ id: 'benchmark.env.index' }),
      dataIndex: 'index',
      key: 'index',
      span: 4,
      render: (value: number) => <span style={monoStyle}>{value ?? '-'}</span>
    },
    {
      title: intl.formatMessage({ id: 'resources.table.vendor' }),
      dataIndex: 'vendor',
      key: 'vendor',
      span: 4
    },
    {
      title: intl.formatMessage({ id: 'resources.table.vram' }),
      dataIndex: 'memory_total',
      key: 'memory_total',
      span: 6,
      render: (value: number) => (
        <span style={monoStyle}>{convertFileSize(value)}</span>
      )
    },
    {
      title: intl.formatMessage({ id: 'resources.table.core' }),
      dataIndex: 'core_total',
      key: 'core_total',
      span: 4,
      render: (value: number) => <span style={monoStyle}>{value ?? '-'}</span>
    }
  ];
}
