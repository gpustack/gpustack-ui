import { useIntl } from '@umijs/max';
import type { DashboardMetric, DashboardMetrics } from '../config/types';
import { cachedShare, compactCount } from '../utils/overview';
import css from './overview.module.less';

export interface OverviewMetricTooltipProps {
  row: DashboardMetrics;
  metric: DashboardMetric;
  share: string;
  owner?: string | null;
}

export default function OverviewMetricTooltip({
  row,
  metric,
  share,
  owner
}: OverviewMetricTooltipProps) {
  const intl = useIntl();
  const t = (key: string, values?: Record<string, any>) =>
    intl.formatMessage({ id: `dashboard.overview.${key}` }, values);

  const isTokens = metric === 'total_tokens';
  const primaryLabel = t(isTokens ? 'tokens' : 'requests');
  const secondaryLabel = t(isTokens ? 'requests' : 'tokens');
  const primaryValue = row[metric];
  const secondaryValue = isTokens ? row.api_requests : row.total_tokens;
  const cached = cachedShare(row.input_tokens, row.input_cached_tokens);
  const showBreakdown = row.total_tokens > 0;

  return (
    <div className={css.metricTooltip}>
      {owner ? (
        <div className={css.metricTooltipMeta}>
          {t('apiKeyOwner', { user: owner })}
        </div>
      ) : null}
      <div className={css.metricTooltipPrimary}>
        {primaryLabel}: {primaryValue.toLocaleString()} ({share}%)
      </div>
      <div className={css.metricTooltipMeta}>
        {secondaryLabel}: {secondaryValue.toLocaleString()}
      </div>
      {showBreakdown ? (
        <>
          <div className={css.metricTooltipMeta}>
            {t('input')}: {compactCount(row.input_tokens)}
          </div>
          {row.input_cached_tokens > 0 && cached != null ? (
            <div className={css.metricTooltipMeta}>
              {t('cachedInput')}: {compactCount(row.input_cached_tokens)} (
              {cached.toFixed(1)}%)
            </div>
          ) : null}
          <div className={css.metricTooltipMeta}>
            {t('output')}: {compactCount(row.output_tokens)}
          </div>
        </>
      ) : null}
    </div>
  );
}
