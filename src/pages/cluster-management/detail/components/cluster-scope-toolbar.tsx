import { HelpTooltip, TimeRangeControl } from '@/pages/_components/monitoring';
import useGrafanaLink from '@/pages/resources/hooks/use-grafana-link';
import { ReloadOutlined } from '@ant-design/icons';
import { GrafanaIcon } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, ConfigProvider, Flex, Space, Tooltip, Typography } from 'antd';
import classNames from 'classnames';
import dayjs from 'dayjs';
import type { ReactNode } from 'react';
import { useClusterDetailContext } from '../config/context';
import { clusterGrafanaHref } from '../services/requests';
import styles from './detail.module.less';

export default function ClusterScopeToolbar({
  embedded = false,
  extra
}: {
  embedded?: boolean;
  extra?: ReactNode;
}) {
  const { clusterId, scope, changeScope, capabilities, refresh, metrics } =
    useClusterDetailContext();
  const intl = useIntl();
  const { showMonitoring } = useGrafanaLink({ type: 'cluster' });
  const t = (id: string, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);

  const toolbar = (
    <Flex
      align="center"
      wrap
      justify="space-between"
      style={{ gap: 'var(--ant-padding-xs) var(--ant-padding-sm)' }}
      className={classNames(styles.toolbar, embedded && styles.embeddedToolbar)}
    >
      <Flex
        align="center"
        wrap
        style={{ gap: 'var(--ant-padding-xs) var(--ant-padding-sm)' }}
      >
        <TimeRangeControl
          variant="presets"
          scope={scope}
          changeScope={changeScope}
          capabilities={capabilities}
          historyNote={t('clusters.monitoring.historyHelp')}
        />
        {metrics.data && (
          <Flex gap={4} align="center">
            <Typography.Text className={styles.timestamp}>
              {t('resourceDetail.queryStep', { seconds: metrics.data.step })}
            </Typography.Text>
            <HelpTooltip
              label={t('resourceDetail.queryStep', {
                seconds: metrics.data.step
              })}
              content={t('resourceDetail.queryStepHelp')}
            />
          </Flex>
        )}
      </Flex>
      <Space wrap align="center" size={8} style={{ marginInlineStart: 'auto' }}>
        {metrics.data ? (
          <Flex align="center" className={styles.refreshGroup}>
            <Typography.Text className={styles.refreshTimestamp}>
              {t(
                metrics.stale
                  ? 'resourceDetail.lastSuccess'
                  : 'resourceDetail.updatedAt'
              )}{' '}
              {dayjs(metrics.data.last_refreshed_at * 1000).format('HH:mm:ss')}
            </Typography.Text>
            <Tooltip
              title={t('resourceDetail.refreshHelp')}
              trigger={['hover', 'focus']}
            >
              <Button
                type="text"
                className={styles.refreshButton}
                icon={<ReloadOutlined />}
                onClick={() => void refresh()}
                aria-label={t('resourceDetail.refresh')}
                loading={metrics.loading}
              />
            </Tooltip>
          </Flex>
        ) : (
          <Tooltip
            title={t('resourceDetail.refreshHelp')}
            trigger={['hover', 'focus']}
          >
            <Button
              icon={<ReloadOutlined />}
              onClick={() => void refresh()}
              aria-label={t('resourceDetail.refresh')}
              loading={metrics.loading}
            />
          </Tooltip>
        )}
        {showMonitoring && (
          <Button
            icon={
              <Flex component="span" align="center" aria-hidden>
                <GrafanaIcon style={{ width: 16, height: 16 }} />
              </Flex>
            }
            href={clusterGrafanaHref(clusterId, scope)}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t('resourceDetail.grafana')}
          </Button>
        )}
        {extra}
      </Space>
    </Flex>
  );

  return embedded ? (
    <ConfigProvider componentSize="middle">{toolbar}</ConfigProvider>
  ) : (
    toolbar
  );
}
