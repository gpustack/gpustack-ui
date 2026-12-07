import { convertFileSize } from '@/utils';
import { AutoTooltip, type TableColumnProps } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import OverviewLabel from '../components/overview-label';
import type { DashboardDeployment, DashboardPeriod } from '../config/types';
import { compactCount, modelName, periodMessage } from '../utils/overview';

export default function useOverviewDeploymentColumns(
  period: DashboardPeriod
): TableColumnProps[] {
  const intl = useIntl();
  const t = (key: string, values?: Record<string, any>) =>
    intl.formatMessage({ id: `dashboard.overview.${key}` }, values);
  const periodLabel = intl.formatMessage({ id: periodMessage(period) });
  return [
    {
      dataIndex: 'name',
      title: t('name'),
      minWidth: 180,
      span: 6,
      render: (_: unknown, row: DashboardDeployment) => (
        <AutoTooltip ghost>
          <span>{modelName(row)}</span>
        </AutoTooltip>
      )
    },
    {
      dataIndex: 'resource_claim',
      title: (
        <OverviewLabel help={t('resourceHelp')}>
          {intl.formatMessage({ id: 'dashboard.allocatevram' })}
        </OverviewLabel>
      ),
      minWidth: 180,
      span: 5,
      render: (_: unknown, row: DashboardDeployment) =>
        row.provider_id != null
          ? 'N/A'
          : `${convertFileSize(row.resource_claim?.vram || 0)} / ${convertFileSize(row.resource_claim?.ram || 0)}`
    },
    {
      dataIndex: 'instance_count',
      title: (
        <OverviewLabel help={t('replicasHelp')}>
          {intl.formatMessage({ id: 'models.form.replicas' })}
        </OverviewLabel>
      ),
      minWidth: 115,
      span: 3,
      align: 'right',
      render: (value: number, row: DashboardDeployment) =>
        row.provider_id != null ? 'N/A' : value
    },
    {
      dataIndex: 'period_token_count',
      title: (
        <OverviewLabel help={t('deploymentPeriodTokensHelp')}>
          {t('periodTokens', { period: periodLabel })}
        </OverviewLabel>
      ),
      minWidth: 210,
      span: 5,
      align: 'right',
      render: (value: number) => {
        const count = value ?? 0;
        return (
          <AutoTooltip ghost showTitle title={count.toLocaleString()}>
            {compactCount(count)}
          </AutoTooltip>
        );
      }
    },
    {
      dataIndex: 'token_count',
      title: (
        <OverviewLabel help={t('deploymentTokensHelp')}>
          {t('cumulativeTokens')}
        </OverviewLabel>
      ),
      minWidth: 185,
      span: 5,
      align: 'right',
      render: (value: number) => (
        <AutoTooltip ghost showTitle title={value.toLocaleString()}>
          {compactCount(value)}
        </AutoTooltip>
      )
    }
  ];
}

export const deploymentKey = (row: DashboardDeployment) =>
  row.id != null
    ? `model:${row.id}`
    : `provider:${row.provider_id ?? ''}:${row.name}`;
