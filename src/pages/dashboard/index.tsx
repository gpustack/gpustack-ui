import PluginExtraFields from '@/components/plugin-extra-fields';
import ToolbarConfigProvider from '@/components/toolbar-config-provider';
import { getGPUStackPlugin } from '@/plugins';
import { ReloadOutlined } from '@ant-design/icons';
import { BaseSelect } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Alert, Button, Col, Flex, Grid, Row, Segmented, Spin } from 'antd';
import PageBox from '../_components/page-box';
import OverviewDeployments from './components/overview-deployments';
import OverviewModels from './components/overview-models';
import OverviewRankings from './components/overview-rankings';
import OverviewResources from './components/overview-resources';
import OverviewStats from './components/overview-stats';
import OverviewTrends from './components/overview-trends';
import css from './components/overview.module.less';
import type { DashboardPageProps, DashboardPeriod } from './config/types';
import useDashboardOverview from './services/use-dashboard-overview';
import { periodMessage } from './utils/overview';

function DashboardPage({ requestOverview }: DashboardPageProps) {
  const intl = useIntl();
  const screens = Grid.useBreakpoint();
  const t = (key: string) =>
    intl.formatMessage({ id: `dashboard.overview.${key}` });
  const { data, filters, loading, error, load, options } =
    useDashboardOverview(requestOverview);
  return (
    <PageBox style={{ height: '100%' }}>
      <Spin spinning={loading} size="middle" wrapperClassName={css.loading}>
        <Flex vertical gap="middle" className={css.page} aria-busy={loading}>
          {data?.resources ? (
            <OverviewResources resources={data.resources} />
          ) : null}
          <ToolbarConfigProvider>
            <Flex
              justify="space-between"
              align="center"
              gap="middle"
              wrap
              className={css.filterToolbar}
            >
              <Flex gap="small" wrap>
                <PluginExtraFields
                  name="DashboardFilters"
                  context={{ options, filters, onChange: load }}
                />
                <BaseSelect
                  aria-label={t('cluster')}
                  placeholder={t('allClusters')}
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  style={{ minWidth: 220 }}
                  value={filters.cluster_id}
                  options={options.clusters.map((c) => ({
                    value: c.id,
                    label: c.name
                  }))}
                  onChange={(cluster_id) => {
                    void load({ ...filters, cluster_id });
                  }}
                />
              </Flex>
              <Flex
                gap="small"
                align="center"
                wrap
                className={css.periodControls}
              >
                <Segmented
                  block={!screens.sm}
                  className={css.periodFilter}
                  value={filters.period}
                  options={(['24h', '7d', '30d'] as DashboardPeriod[]).map(
                    (period) => ({
                      value: period,
                      label: period,
                      title: intl.formatMessage({ id: periodMessage(period) })
                    })
                  )}
                  onChange={(period) => {
                    void load({
                      ...filters,
                      period: period as DashboardPeriod
                    });
                  }}
                />
                <Button
                  aria-label={t('refresh')}
                  icon={<ReloadOutlined />}
                  loading={loading}
                  onClick={() => void load(filters)}
                />
              </Flex>
            </Flex>
          </ToolbarConfigProvider>
          {error ? (
            <Alert
              type="error"
              showIcon
              title={t('loadError')}
              action={
                <Button size="small" onClick={() => void load(filters)}>
                  {t('retry')}
                </Button>
              }
            />
          ) : null}
          {data ? (
            <>
              {data.unassigned_cluster_requests > 0 ? (
                <Alert type="info" showIcon title={t('clusterCoverage')} />
              ) : null}
              <OverviewStats data={data} />
              <Row gutter={[16, 16]}>
                <OverviewTrends data={data} panels={['tokens']} />
                <Col xs={24} xl={12}>
                  <OverviewModels data={data} />
                </Col>
                <OverviewTrends data={data} panels={['requests', 'activity']} />
              </Row>
              <OverviewRankings data={data} />
              <OverviewDeployments
                models={data.active_models}
                period={data.period}
              />
            </>
          ) : null}
        </Flex>
      </Spin>
    </PageBox>
  );
}

export default function Dashboard() {
  const Page = getGPUStackPlugin()?.components?.DashboardPage;
  return Page ? <Page DashboardPage={DashboardPage} /> : <DashboardPage />;
}
