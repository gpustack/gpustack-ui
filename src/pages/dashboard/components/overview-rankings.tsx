import { withDeletedMark } from '@/pages/usage/utils/deleted-label';
import { getGPUStackPlugin } from '@/plugins';
import { useIntl } from '@umijs/max';
import { Col, Row } from 'antd';
import type { DashboardApiKey, DashboardOverview } from '../config/types';
import OverviewRanking from './overview-ranking';

export default function OverviewRankings({
  data
}: {
  data: DashboardOverview;
}) {
  const intl = useIntl();
  const Layout = getGPUStackPlugin()?.components?.DashboardRankingLayout;
  const deletedLabel = intl.formatMessage({ id: 'usage.table.deleted' });
  const formatApiKeys = (rows?: DashboardApiKey[]) =>
    (rows ?? []).map((row) => ({
      ...row,
      name: withDeletedMark(row.name, row.deleted, deletedLabel, row.id)
    }));

  const userRanking = (
    <OverviewRanking
      key="user-ranking"
      title={intl.formatMessage({ id: 'dashboard.overview.userTop10' })}
      current={data.current}
      tokens={data.users_by_tokens}
      requests={data.users_by_requests}
    />
  );
  const apiKeyRanking = (
    <OverviewRanking
      key="api-key-ranking"
      title={intl.formatMessage({ id: 'dashboard.overview.apiKeyTop10' })}
      current={data.current}
      tokens={formatApiKeys(data.api_keys_by_tokens)}
      requests={formatApiKeys(data.api_keys_by_requests)}
    />
  );

  return (
    <Row gutter={[16, 16]}>
      {Layout ? (
        <Layout context={{ data }} RankingCard={OverviewRanking}>
          {userRanking}
          {apiKeyRanking}
        </Layout>
      ) : (
        <>
          <Col xs={24} xl={12}>
            {userRanking}
          </Col>
          <Col xs={24} xl={12}>
            {apiKeyRanking}
          </Col>
        </>
      )}
    </Row>
  );
}
