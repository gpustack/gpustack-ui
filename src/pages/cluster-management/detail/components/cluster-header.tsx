import ToolbarConfigProvider from '@/components/toolbar-config-provider';
import { StarFilled } from '@ant-design/icons';
import { StatusTag } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Flex, Tooltip } from 'antd';
import {
  ClusterStatus,
  ClusterStatusLabelMap,
  ProviderLabelMap
} from '../../config';
import { useClusterDetailContext } from '../config/context';
import styles from './detail.module.less';

export default function ClusterHeader({
  onConfigureTopology
}: {
  onConfigureTopology: () => void;
}) {
  const { detail } = useClusterDetailContext();
  const intl = useIntl();
  const cluster = detail.data!;

  return (
    <Flex gap={16} justify="space-between" align="start" wrap>
      <Flex vertical gap={6} className={styles.identity}>
        <Flex gap={10} align="center" wrap>
          <h1 className={styles.title}>{cluster.name}</h1>
          {cluster.is_default && (
            <Tooltip
              title={intl.formatMessage({
                id: 'clusters.form.setDefault.tips'
              })}
            >
              <StarFilled style={{ color: 'var(--ant-gold-6)' }} />
            </Tooltip>
          )}
          <StatusTag
            statusValue={{
              status:
                ClusterStatus[cluster.state] || ClusterStatus.provisioning,
              text: ClusterStatusLabelMap[cluster.state] || cluster.state,
              message: cluster.state_message || undefined
            }}
          />
        </Flex>
        <Flex gap={8} align="center" wrap className={styles.meta}>
          <span>
            {ProviderLabelMap[cluster.provider || ''] || cluster.provider}
          </span>
          {cluster.region && (
            <>
              <span>·</span>
              <span>{cluster.region}</span>
            </>
          )}
          <span>·</span>
          <span>
            {intl.formatMessage({ id: 'resources.nodes' })}:{' '}
            {cluster.ready_workers} / {cluster.workers}
          </span>
          <span>·</span>
          <span>
            {intl.formatMessage({ id: 'dashboard.totalgpus' })}: {cluster.gpus}
          </span>
          <span>·</span>
          <span>
            {intl.formatMessage({ id: 'clusters.table.deployments' })}:{' '}
            {cluster.models}
          </span>
        </Flex>
      </Flex>
      <ToolbarConfigProvider>
        <Flex gap={12} wrap className={styles.actions}>
          <Button onClick={onConfigureTopology}>
            {intl.formatMessage({ id: 'clusters.topology.title' })}
          </Button>
        </Flex>
      </ToolbarConfigProvider>
    </Flex>
  );
}
