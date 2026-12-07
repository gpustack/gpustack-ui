import { Table as SealTable, SectionTitle } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex } from 'antd';
import type { DashboardDeployment, DashboardPeriod } from '../config/types';
import useOverviewDeploymentColumns, {
  deploymentKey
} from '../hooks/use-overview-deployment-columns';
import OverviewCard from './overview-card';
import OverviewLabel from './overview-label';
import css from './overview.module.less';

export default function OverviewDeployments({
  models,
  period
}: {
  models: DashboardDeployment[];
  period: DashboardPeriod;
}) {
  const intl = useIntl();
  const columns = useOverviewDeploymentColumns(period);
  return (
    <section
      id="dashboard-active-deployments"
      aria-labelledby="dashboard-active-deployments-title"
      style={{ height: '100%' }}
    >
      <OverviewCard>
        <Flex
          justify="space-between"
          align="center"
          gap="small"
          style={{ marginBottom: 16 }}
        >
          <SectionTitle
            id="dashboard-active-deployments-title"
            role="heading"
            aria-level={2}
            className={css.title}
          >
            <OverviewLabel
              help={intl.formatMessage({
                id: 'dashboard.overview.deploymentsHelp'
              })}
            >
              {intl.formatMessage({ id: 'dashboard.activeDeployments' })}
            </OverviewLabel>
          </SectionTitle>
        </Flex>
        <SealTable
          rowKey="key"
          columns={columns}
          dataSource={models.map((model) => ({
            ...model,
            key: deploymentKey(model)
          }))}
          loadend
          loading={false}
          scroll={{ x: true }}
        />
      </OverviewCard>
    </section>
  );
}
