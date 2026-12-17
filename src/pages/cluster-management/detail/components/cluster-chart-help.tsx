import { HelpTooltip } from '@/pages/_components/monitoring';
import { useIntl } from '@umijs/max';
import styles from './detail.module.less';

export default function ClusterChartHelp() {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });

  return (
    <HelpTooltip
      label={t('modelMonitoring.chartInteractionHelp')}
      content={
        <ul className={`${styles.helpContent} ${styles.helpList}`}>
          <li>{t('clusters.monitoring.helpValues')}</li>
          <li>{t('clusters.monitoring.helpAvgPeak')}</li>
          <li>{t('clusters.monitoring.historyHelp')}</li>
        </ul>
      }
    />
  );
}
