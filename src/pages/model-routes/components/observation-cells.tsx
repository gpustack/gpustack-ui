import { RightOutlined } from '@ant-design/icons';
import { StatusDot } from '@gpustack/core-ui';
import { Button, Flex, Tooltip, Typography } from 'antd';
import dayjs from 'dayjs';
import type { RoleCapacity, RouteObservation } from '../config/observations';
import { useObservationText } from '../hooks/use-observation-text';
import { observedState, tone, trafficState } from '../services/observations';
import { poolReplicas } from '../services/replicas';
import css from './observation-cells.module.less';
import ReplicaCount from './replica-count';

const Capacity = ({
  role,
  counts
}: {
  role: 'primary' | 'backup';
  counts: RoleCapacity;
}) => {
  const t = useObservationText();
  const { local_total, local_ready, external_total, external_enabled } = counts;
  return (
    <>
      <Typography.Text type="secondary">{t(role)}</Typography.Text>
      <Flex align="baseline" gap="small" wrap>
        {local_total > 0 && (
          <Typography.Text>
            {t('local', { ready: local_ready, total: local_total })}
          </Typography.Text>
        )}
        {local_total > 0 && (
          <ReplicaCount counts={poolReplicas(counts.deployments)} />
        )}
        {external_total > 0 && (
          <Tooltip title={t('external_unverified')}>
            <Typography.Text>
              {t('external', {
                enabled: external_enabled,
                total: external_total
              })}
            </Typography.Text>
          </Tooltip>
        )}
        {!local_total && !external_total && (
          <Typography.Text type="secondary">{t('none')}</Typography.Text>
        )}
      </Flex>
    </>
  );
};

export const CapacityCell = ({
  control
}: {
  control: RouteObservation['control'];
}) => {
  return (
    <div className={css.capacity}>
      <Capacity role="primary" counts={control.primary} />
      <Capacity role="backup" counts={control.backup} />
    </div>
  );
};

type CellProps = {
  ob: RouteObservation;
  open?: () => void;
};

export const StateCell = ({ ob }: CellProps) => {
  const t = useObservationText();
  const state = observedState(ob);
  const hints = ob.control.flags.filter((f) => f !== state);
  return (
    <Tooltip title={hints.map((f) => t(f)).join(' · ')}>
      <span>
        <StatusDot
          statusValue={{ status: tone(state), text: t(state) }}
          style={{
            lineHeight: 'var(--ant-line-height)',
            gap: 'var(--ant-margin-xs)'
          }}
        />
      </span>
    </Tooltip>
  );
};

export const TrafficCell = ({ ob, open }: CellProps) => {
  const t = useObservationText();
  const state = trafficState(ob);
  const usage = ob.usage;
  const latest = state === 'backupObserved' && usage?.last_backup_at;
  const hint =
    usage && usage.status !== 'available'
      ? t('hint.' + (usage.limit_reason ?? usage.status))
      : t('details');
  return (
    <Flex vertical align="start">
      <Tooltip
        title={
          <>
            {hint}
            {usage?.end && (
              <div>
                {t('asOf', {
                  time: dayjs(usage.end).format('YYYY-MM-DD HH:mm:ss')
                })}
              </div>
            )}
          </>
        }
      >
        <Button
          type="text"
          className={css.statusAction}
          aria-haspopup="dialog"
          aria-label={t(state) + ' · ' + t('details')}
          onClick={open}
        >
          {latest ? (
            <StatusDot
              statusValue={{ status: 'warning', text: t(state) }}
              style={{
                lineHeight: 'var(--ant-line-height)',
                gap: 'var(--ant-margin-xs)'
              }}
            />
          ) : (
            <Typography.Text type="secondary">{t(state)}</Typography.Text>
          )}
          <RightOutlined className={css.arrow} />
        </Button>
      </Tooltip>
      {latest && (
        <Typography.Text type="secondary" className="font-size-12">
          {t('latest', { time: dayjs(latest).format('HH:mm:ss') })}
          {usage?.status === 'partial' && ' · ' + t('partial')}
        </Typography.Text>
      )}
    </Flex>
  );
};
