import useCoolColors from '@/hooks/use-cool-colors';
import { ThemeTag } from '@gpustack/core-ui';
import { Link, useAccess } from '@umijs/max';
import {
  Alert,
  Button,
  Card,
  Col,
  Flex,
  Row,
  Statistic,
  Tooltip,
  Typography
} from 'antd';
import dayjs from 'dayjs';
import {
  observationWindows,
  type ObservationWindow,
  type ReportCounts,
  type RouteDetails,
  type TargetResult
} from '../config/observations';
import { useObservationText } from '../hooks/use-observation-text';
import { percent, reportedCounts, usageHint } from '../services/observations';

function TargetLink({
  target,
  end,
  modelName
}: {
  target: TargetResult;
  end: string;
  modelName?: string;
}) {
  const t = useObservationText();
  const {
    model_id: model,
    provider_id: provider,
    name,
    target_id,
    role
  } = target;
  const access = useAccess();
  const path = model
    ? '/models/deployments/detail?id=' + model
    : provider
      ? '/gateway/providers?provider_id=' + provider
      : null;
  const label = modelName || name || '#' + target_id;
  return (
    <Flex
      gap="small"
      align="center"
      wrap
      style={{ minWidth: 0, overflowWrap: 'anywhere' }}
    >
      <ThemeTag>{t(role)}</ThemeTag>
      {path ? (
        <Link to={path}>{label}</Link>
      ) : (
        <Typography.Text>{label}</Typography.Text>
      )}
      {model && access.canSeeAdmin && (
        <Link to={path + '&tab=request-traces&trace_end=' + dayjs(end).unix()}>
          {t('trace')}
        </Link>
      )}
    </Flex>
  );
}

function Trend({
  counts,
  minutes,
  backupUnknown
}: {
  counts: ReportCounts;
  minutes: RouteDetails['minutes'];
  backupUnknown: boolean;
}) {
  const t = useObservationText();
  const high = Math.max(1, ...minutes.map((row) => row.requests));
  const series = (
    ['primary_success', 'backup_success', 'no_success'] as const
  ).filter((key) => !backupUnknown || key !== 'backup_success');
  const single = minutes.length === 1;
  const coolColors = useCoolColors();
  const colors = [
    ...coolColors(backupUnknown ? 1 : 2),
    'var(--color-status-warning-dot)'
  ];
  return (
    <Card size="small" title={t(single ? 'outcomes' : 'trend')}>
      <Flex vertical gap="small">
        <Flex justify="space-between" gap="small" wrap>
          {series.map((key, i) => (
            <Typography.Text key={key}>
              <span style={{ color: colors[i] }}>●</span> {t(key)}{' '}
              {counts[key].toLocaleString()}
            </Typography.Text>
          ))}
        </Flex>
        {single ? (
          <Flex
            style={{
              height: 'var(--ant-padding-sm)',
              borderRadius: 'var(--ant-border-radius-sm)',
              overflow: 'hidden'
            }}
          >
            {series.map((key, i) => (
              <div
                key={key}
                style={{ flex: counts[key], background: colors[i] }}
              />
            ))}
          </Flex>
        ) : (
          <Flex gap={4} align="end" style={{ height: 86 }}>
            {minutes.map((row) => (
              <Tooltip
                key={row.start}
                title={
                  <>
                    {dayjs(row.start).format('HH:mm:ss')}
                    {row.requests ? (
                      series.map((k) => (
                        <div key={k}>
                          {t(k)} {row[k]}
                        </div>
                      ))
                    ) : (
                      <div>{t('noReports')}</div>
                    )}
                    {row.unknown > 0 && (
                      <div>{t('excluded', { count: row.unknown })}</div>
                    )}
                  </>
                }
              >
                <Flex
                  vertical
                  flex={1}
                  justify="end"
                  style={{
                    height: '100%',
                    background: 'var(--ant-color-fill-quaternary)'
                  }}
                >
                  {series.map((key, i) => (
                    <div
                      key={key}
                      style={{
                        height: (row[key] / high) * 100 + '%',
                        background: colors[i]
                      }}
                    />
                  ))}
                </Flex>
              </Tooltip>
            ))}
          </Flex>
        )}
        <Flex justify="space-between">
          <Typography.Text type="secondary">
            {dayjs(minutes[0].start).format('HH:mm:ss')}
          </Typography.Text>
          <Typography.Text type="secondary">
            {dayjs(minutes.at(-1)?.start).add(1, 'minute').format('HH:mm:ss')}
          </Typography.Text>
        </Flex>
      </Flex>
    </Card>
  );
}

export default function UsageDetails({
  data,
  modelList,
  minutes,
  onWindowChange
}: {
  data: RouteDetails;
  minutes: ObservationWindow;
  onWindowChange: (value: ObservationWindow) => void;
  modelList: Global.BaseOption<number>[];
}) {
  const t = useObservationText();
  const access = useAccess();
  const counts = reportedCounts(data);
  const names = new Map(modelList.map((model) => [model.value, model.label]));
  const { usage, as_of, route_id } = data;
  const partial = usage?.status === 'partial';
  const backupUnknown = partial && !counts?.backup_requests;
  const end = usage?.end ?? as_of;
  const auditParams = new URLSearchParams({
    route_id: String(route_id),
    start_date: dayjs(
      usage?.start ?? dayjs(end).subtract(minutes, 'minute')
    ).format('YYYY-MM-DD'),
    end_date: dayjs(end).format('YYYY-MM-DD')
  });
  return (
    <>
      <Flex align="center" justify="space-between" wrap gap="small">
        <Typography.Text strong>{t('statistics')}</Typography.Text>
        {access.canSeeOrgAdmin && (
          <Tooltip title={t('auditScope')}>
            <Link to={'/gateway/audit?' + auditParams}>{t('audit')}</Link>
          </Tooltip>
        )}
      </Flex>
      {usage && usage.status !== 'available' && (
        <Alert
          showIcon
          type={usage.status === 'limited' ? 'warning' : 'info'}
          title={t(usageHint(usage))}
          description={
            usage.status === 'limited' && minutes > 1 ? (
              <Flex wrap gap="small">
                {observationWindows
                  .filter((value) => value < minutes)
                  .reverse()
                  .map((value) => (
                    <Button
                      key={value}
                      size="small"
                      onClick={() => onWindowChange(value)}
                    >
                      {t('viewMinutes', { count: value })}
                    </Button>
                  ))}
              </Flex>
            ) : undefined
          }
        />
      )}
      {(!usage || (usage.status === 'available' && !counts)) && (
        <Typography.Text type="secondary">{t('unavailable')}</Typography.Text>
      )}
      {data.window && data.window.unknown > 0 && (
        <Typography.Text type="secondary">
          {t('excluded', { count: data.window.unknown })}
        </Typography.Text>
      )}
      {counts &&
        (counts.requests > 0 ? (
          <>
            <Row gutter={[12, 12]}>
              {(['requests', 'backup_requests', 'backup_success'] as const).map(
                (key) => (
                  <Col key={key} xs={24} sm={8}>
                    <Card size="small">
                      <Statistic
                        title={t(key)}
                        value={
                          backupUnknown && key !== 'requests'
                            ? '—'
                            : counts[key]
                        }
                        suffix={
                          key === 'backup_requests' && !partial ? (
                            <Typography.Text type="secondary">
                              {percent(counts.backup_requests, counts.requests)}
                            </Typography.Text>
                          ) : undefined
                        }
                      />
                    </Card>
                  </Col>
                )
              )}
            </Row>
            <Flex gap="small" justify="space-between" wrap>
              {usage?.last_primary_at && (
                <Typography.Text type="secondary">
                  {t('latestPrimary', {
                    time: dayjs(usage.last_primary_at).format('HH:mm:ss')
                  })}
                </Typography.Text>
              )}
              {usage?.last_backup_at && (
                <Typography.Text type="secondary">
                  {t('latestBackup', {
                    time: dayjs(usage.last_backup_at).format('HH:mm:ss')
                  })}
                </Typography.Text>
              )}
            </Flex>
            {!!data.minutes.length && (
              <Trend
                counts={counts}
                minutes={data.minutes}
                backupUnknown={backupUnknown}
              />
            )}
            {data.targets.length > 0 && (
              <Card size="small" title={t('byTarget')}>
                <Flex vertical gap="middle">
                  {data.targets.map((row) => (
                    <Flex
                      key={row.target_id}
                      align="center"
                      wrap
                      gap="small"
                      justify="space-between"
                    >
                      <TargetLink
                        target={row}
                        end={end}
                        modelName={
                          row.model_id == null
                            ? undefined
                            : names.get(row.model_id)
                        }
                      />
                      <Typography.Text type="secondary">
                        {partial && !row.requests
                          ? t('insufficient')
                          : t('targetCounts', {
                              requests: row.requests,
                              success: row.success
                            })}
                      </Typography.Text>
                    </Flex>
                  ))}
                </Flex>
              </Card>
            )}
          </>
        ) : (
          <Typography.Text type="secondary">
            {partial || counts.unknown ? t('insufficient') : t('noReports')}
          </Typography.Text>
        ))}
      <Typography.Text type="secondary" className="font-size-12">
        {t('scope')}
      </Typography.Text>
    </>
  );
}
