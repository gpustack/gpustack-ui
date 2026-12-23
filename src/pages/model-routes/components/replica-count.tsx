import { Tooltip, Typography } from 'antd';
import { useObservationText } from '../hooks/use-observation-text';
import type { ReplicaCounts } from '../services/replicas';

export default function ReplicaCount({
  counts
}: {
  counts?: ReplicaCounts | null;
}) {
  const t = useObservationText();
  const label = t('replicas', {
    count: counts ? counts.ready + '/' + counts.total : '—'
  });
  const hint = t('replicasHint');
  return (
    <Tooltip title={hint}>
      <Typography.Text
        aria-label={label + ' · ' + hint}
        type="secondary"
        className="font-size-12"
        style={{
          whiteSpace: 'nowrap',
          flexShrink: 0,
          fontVariantNumeric: 'tabular-nums',
          color:
            counts && counts.ready < counts.total
              ? 'var(--color-status-warning-outline)'
              : undefined
        }}
      >
        {label}
      </Typography.Text>
    </Tooltip>
  );
}
