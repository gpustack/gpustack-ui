import { useIntl } from '@umijs/max';
import { Col, Flex, Row, Tooltip, Typography } from 'antd';
import type { DashboardOverview } from '../config/types';
import {
  cachedShare,
  compactCount,
  percentageChange,
  periodMessage
} from '../utils/overview';
import OverviewCard from './overview-card';
import OverviewLabel from './overview-label';
import css from './overview.module.less';

export default function OverviewStats({ data }: { data: DashboardOverview }) {
  const intl = useIntl();
  const t = (key: string) =>
    intl.formatMessage({ id: `dashboard.overview.${key}` });
  const window = intl.formatMessage({ id: periodMessage(data.period) });
  const hourly = data.period === '24h';
  const ratio = cachedShare(
    data.current.input_tokens,
    data.current.input_cached_tokens
  );
  const previousRatio = cachedShare(
    data.previous.input_tokens,
    data.previous.input_cached_tokens
  );
  const latestActive = data.buckets.at(-1)?.active_users ?? 0;
  const avgActive = data.buckets.length
    ? Math.round(
        data.buckets.reduce((sum, bucket) => sum + bucket.active_users, 0) /
          data.buckets.length
      )
    : 0;
  const definitions = [
    {
      key: 'total_tokens' as const,
      title: `${window} ${t('tokens')}`,
      help: t('tokensHelp'),
      value: compactCount(data.current.total_tokens)
    },
    {
      key: 'api_requests' as const,
      title: `${window} ${t('requests')}`,
      help: t('requestsHelp'),
      value: compactCount(data.current.api_requests)
    },
    {
      key: 'active_users' as const,
      title: t('activeUsers'),
      help: t('activeHelp'),
      value: String(data.current.active_users)
    },
    {
      key: 'cache' as const,
      title: t('cacheShare'),
      help: t('cacheHelp'),
      value: ratio === null ? '—' : `${ratio.toFixed(1)}%`
    }
  ];
  const comparison = t(`comparedWith.${data.period}`);
  const comparisonHelp = t('comparisonHelp');
  const cacheComparisonHelp = t('cacheComparisonHelp');
  return (
    <Row gutter={[16, 16]}>
      {definitions.map((item) => {
        const isTotal =
          item.key === 'total_tokens' || item.key === 'api_requests';
        const change =
          item.key === 'cache'
            ? ratio === null || previousRatio === null
              ? null
              : ratio - previousRatio
            : percentageChange(
                data.current[
                  item.key as 'total_tokens' | 'api_requests' | 'active_users'
                ],
                data.previous[
                  item.key as 'total_tokens' | 'api_requests' | 'active_users'
                ]
              );
        const direction =
          typeof change === 'number'
            ? Number(change.toFixed(1)) === 0
              ? 'unchanged'
              : change > 0
                ? 'up'
                : 'down'
            : undefined;
        const changeText =
          change === null
            ? '—'
            : change === 'new'
              ? t('new')
              : direction === 'unchanged'
                ? t('unchanged')
                : `${direction === 'up' ? '↑ ' : '↓ '}${Math.abs(change).toFixed(1)}${item.key === 'cache' ? ` ${t('percentagePoints')}` : '%'}`;
        return (
          <Col key={item.key} xs={24} sm={12} xl={6}>
            <OverviewCard>
              <Flex vertical style={{ height: '100%' }}>
                <Flex vertical gap={8}>
                  <Typography.Text type="secondary" className={css.kpiLabel}>
                    <OverviewLabel help={item.help}>{item.title}</OverviewLabel>
                  </Typography.Text>
                  <Flex align="center" gap={8} wrap>
                    <strong className={css.value}>{item.value}</strong>
                    <Tooltip
                      title={
                        <>
                          {changeText} {comparison}
                          <br />
                          {item.key === 'cache'
                            ? cacheComparisonHelp
                            : comparisonHelp}
                        </>
                      }
                      trigger={['hover', 'focus']}
                    >
                      <span
                        className={css.comparisonValue}
                        data-direction={direction}
                        tabIndex={0}
                      >
                        {changeText}
                      </span>
                    </Tooltip>
                  </Flex>
                </Flex>
                <div className={css.kpiFooter}>
                  {isTotal ? (
                    <Flex vertical gap={4} style={{ width: '100%' }}>
                      <Flex
                        justify="space-between"
                        gap="small"
                        className={css.kpiFooterRow}
                      >
                        <span className={css.secondary}>
                          <OverviewLabel help={t('todayHelp')}>
                            {t('today')}
                          </OverviewLabel>
                        </span>
                        <span
                          className={css.kpiFooterValue}
                          data-testid={`today-${item.key}`}
                        >
                          {data.today[
                            item.key as 'total_tokens' | 'api_requests'
                          ].toLocaleString('en-US')}
                        </span>
                      </Flex>
                      <Flex
                        justify="space-between"
                        gap="small"
                        className={css.kpiFooterRow}
                      >
                        <span className={css.secondary}>
                          <OverviewLabel help={t('lifetimeHelp')}>
                            {t('lifetime')}
                          </OverviewLabel>
                        </span>
                        <span className={css.kpiFooterValue}>
                          {compactCount(
                            data.lifetime[
                              item.key as 'total_tokens' | 'api_requests'
                            ]
                          )}
                        </span>
                      </Flex>
                    </Flex>
                  ) : item.key === 'active_users' ? (
                    <Flex vertical gap={4} style={{ width: '100%' }}>
                      <Flex
                        justify="space-between"
                        gap="small"
                        className={css.kpiFooterRow}
                      >
                        <span className={css.secondary}>
                          <OverviewLabel help={t('bucketActivityHelp')}>
                            {t(hourly ? 'latestHour' : 'todayActive')}
                          </OverviewLabel>
                        </span>
                        <span className={css.kpiFooterValue}>
                          {latestActive.toLocaleString('en-US')}
                        </span>
                      </Flex>
                      <Flex
                        justify="space-between"
                        gap="small"
                        className={css.kpiFooterRow}
                      >
                        <span className={css.secondary}>
                          <OverviewLabel help={t('averageActivityHelp')}>
                            {t(hourly ? 'hourlyAverage' : 'dailyAverage')}
                          </OverviewLabel>
                        </span>
                        <span className={css.kpiFooterValue}>
                          {avgActive.toLocaleString('en-US')}
                        </span>
                      </Flex>
                    </Flex>
                  ) : (
                    <Flex vertical gap={4} style={{ width: '100%' }}>
                      <Flex
                        justify="space-between"
                        gap="small"
                        className={css.kpiFooterRow}
                      >
                        <span className={css.secondary}>
                          <OverviewLabel help={t('cachedHelp')}>
                            {t('cachedInput')}
                          </OverviewLabel>
                        </span>
                        <span className={css.kpiFooterValue}>
                          {compactCount(data.current.input_cached_tokens)}
                        </span>
                      </Flex>
                      <Flex
                        justify="space-between"
                        gap="small"
                        className={css.kpiFooterRow}
                      >
                        <span className={css.secondary}>{t('input')}</span>
                        <span className={css.kpiFooterValue}>
                          {compactCount(data.current.input_tokens)}
                        </span>
                      </Flex>
                    </Flex>
                  )}
                </div>
              </Flex>
            </OverviewCard>
          </Col>
        );
      })}
    </Row>
  );
}
