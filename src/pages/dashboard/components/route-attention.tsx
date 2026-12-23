import { Link, useAccess } from '@umijs/max';
import { Alert, Card, Flex } from 'antd';
import { observe } from '../../model-routes/apis/observations';
import type { RouteAttention } from '../../model-routes/config/observations';
import { useObservation } from '../../model-routes/hooks/use-observation';
import { useObservationText } from '../../model-routes/hooks/use-observation-text';
import css from './overview.module.less';

export default function RouteAttentionNotice() {
  const access = useAccess();
  const t = useObservationText();
  const { data, error } = useObservation(
    access.canSeeOrgAdmin ? 'attention' : '',
    (signal) => observe<RouteAttention>('/attention', signal, { limit: 1 })
  );
  if (!access.canSeeOrgAdmin) return null;
  if (error) {
    if ([401, 403, 404].includes((error as any).response?.status)) return null;
    return <Alert type="warning" showIcon title={t('unavailable')} />;
  }
  if (!data?.counts.total) return null;
  return (
    <Card size="small">
      <Flex wrap gap="small" justify="space-between" align="center">
        <Flex wrap gap="small" align="center">
          <span
            className={css.statusBadge}
            data-tone="warning"
            style={{ color: 'var(--color-status-warning-text)' }}
          >
            <span className={css.statusDot} aria-hidden="true" />
            {t('notice', { count: data.counts.total })}
          </span>
        </Flex>
        <Link to="/gateway/routes?attention=control">{t('allRoutes')}</Link>
      </Flex>
    </Card>
  );
}
