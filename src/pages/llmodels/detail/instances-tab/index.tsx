import { DownloadOutlined } from '@ant-design/icons';
import {
  AutoTooltip,
  DropdownButtons,
  GrafanaIcon,
  IconFont,
  Table as SealTable,
  StatusTag
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Flex, Typography } from 'antd';
import useGrafanaLink from '../../../resources/hooks/use-grafana-link';
import EngineValidationWarning from '../../components/instance-cells/engine-validation-warning';
import ViewLogsModal from '../../components/view-logs-modal';
import {
  InstanceStatusMap,
  InstanceStatusMapValue,
  status as instanceStatus
} from '../../config';
import type { ModelInstanceListItem } from '../../config/types';
import useDownloadInstanceLogs from '../../hooks/use-download-instance-logs';
import useViewInstanceLogs from '../../hooks/use-view-instance-logs';
import {
  getInstanceStatusMessage,
  getInstanceStatusText
} from '../../utils/instance-status';
import { RequestNotice } from '../components/metric-state';
import ScopeToolbar from '../components/scope-toolbar';
import { useDetail } from '../config/context';
import { monitoringRoleName } from '../utils/monitoring-roles';
import { gpuDeviceLabel, instanceGPUState } from '../utils/resources';
import { instanceBackendDisplay } from './backend-label';
const InstancesTab = () => {
  const intl = useIntl();
  const { model, instances, resources, scope, inspectDevice } = useDetail();
  const { openViewLogsModal, closeViewLogsModal, openViewLogsModalStatus } =
    useViewInstanceLogs();
  const { downloadLogs } = useDownloadInstanceLogs();
  const { goToGrafana, showMonitoring } = useGrafanaLink({ type: 'instance' });
  const t = (key: string) =>
    intl.formatMessage({ id: `modelMonitoring.${key}` });
  const visible = (instances.data || []).filter(
    (instance) =>
      (!scope.instanceIds.length || scope.instanceIds.includes(instance.id)) &&
      (scope.role === 'all' || instance.role === scope.role)
  );
  const columns = [
    {
      dataIndex: 'name',
      title: t('instance'),
      minWidth: 160,
      span: 3,
      render: (name: string) => <AutoTooltip ghost>{name || '—'}</AutoTooltip>
    },
    {
      dataIndex: 'state',
      title: t('status'),
      width: 148,
      render: (value: string, instance: any) => {
        const downloadCompleted =
          value === InstanceStatusMap.Downloading &&
          instance.download_progress === 100;
        return (
          <Flex vertical gap={4} align="flex-start">
            <Flex align="center" gap={4}>
              <StatusTag
                download={
                  value === InstanceStatusMap.Downloading
                    ? { percent: instance.download_progress }
                    : undefined
                }
                extra={
                  value === InstanceStatusMap.Error && instance.worker_id ? (
                    <Button
                      type="link"
                      size="small"
                      style={{ paddingInline: 0 }}
                      onClick={() => openViewLogsModal(instance)}
                    >
                      {t('logs')}
                    </Button>
                  ) : null
                }
                statusValue={{
                  status:
                    instanceStatus[
                      downloadCompleted ? InstanceStatusMap.Running : value
                    ] || instanceStatus[InstanceStatusMap.Unknown],
                  text:
                    getInstanceStatusText(value) ||
                    InstanceStatusMapValue[InstanceStatusMap.Unknown],
                  message: getInstanceStatusMessage(instance, intl)
                }}
              />
              <EngineValidationWarning record={instance} />
            </Flex>
            {instance.draining_since && (
              <Typography.Text type="secondary">
                {t('draining')}
              </Typography.Text>
            )}
          </Flex>
        );
      }
    },
    {
      dataIndex: 'role',
      title: t('role'),
      minWidth: 128,
      render: (value: string) => (
        <span style={{ whiteSpace: 'nowrap' }}>
          {value ? monitoringRoleName(value) : t('inference')}
        </span>
      )
    },
    {
      dataIndex: 'worker_name',
      title: 'Worker',
      minWidth: 140,
      span: 2,
      render: (name: string) => <AutoTooltip ghost>{name || '—'}</AutoTooltip>
    },
    {
      dataIndex: 'gpu_indexes',
      title: t('device'),
      minWidth: 208,
      span: 4,
      render: (_: unknown, instance: any) => (
        <Flex gap={6} wrap style={{ minWidth: 0, width: '100%' }}>
          {(resources.data?.devices || [])
            .filter((device) => device.model_instance_ids.includes(instance.id))
            .map((device) => (
              <Flex
                key={device.id}
                vertical
                gap={4}
                style={{ minWidth: 0, maxWidth: '100%' }}
              >
                <Button
                  size="small"
                  style={{ minWidth: 0, maxWidth: '100%' }}
                  onClick={() => inspectDevice(device)}
                >
                  <Typography.Text
                    ellipsis={{ tooltip: true }}
                    style={{ maxWidth: '100%' }}
                  >
                    {device.worker_name} / {gpuDeviceLabel(device, t('chip'))}
                  </Typography.Text>
                </Button>
                <Typography.Text
                  type="secondary"
                  ellipsis={{ tooltip: true }}
                  style={{ fontSize: 12, maxWidth: '100%' }}
                >
                  {device.name}
                </Typography.Text>
              </Flex>
            ))}
          {!(resources.data?.devices || []).some((device) =>
            device.model_instance_ids.includes(instance.id)
          ) && (
            <Typography.Text type="secondary">
              {t(
                instanceGPUState(instance, resources.data?.devices || []) ===
                  'unallocated'
                  ? 'noGPUAllocated'
                  : 'resourceVisibilityUnavailable'
              )}
            </Typography.Text>
          )}
        </Flex>
      )
    },
    {
      dataIndex: 'backend',
      title: t('backend'),
      minWidth: 180,
      span: 2,
      render: (_: unknown, instance: ModelInstanceListItem) => {
        const { label, launchImage } = instanceBackendDisplay(
          instance,
          model.data
        );
        return launchImage ? (
          <Flex vertical gap={2} style={{ minWidth: 0, width: '100%' }}>
            <AutoTooltip ghost>{label}</AutoTooltip>
            <Typography.Text type="secondary">
              {t('launchImage')}
            </Typography.Text>
            <AutoTooltip ghost>{launchImage}</AutoTooltip>
          </Flex>
        ) : (
          <AutoTooltip ghost>{label}</AutoTooltip>
        );
      }
    },
    {
      dataIndex: 'restart_count',
      title: t('restartCount'),
      width: 116,
      render: (value: number | null) => (
        <span style={{ fontVariantNumeric: 'tabular-nums' }}>
          {value ?? '—'}
        </span>
      )
    },
    {
      dataIndex: 'id',
      title: t('actions'),
      width: 136,
      render: (_: unknown, instance: any) => {
        const canDownload = [
          InstanceStatusMap.Initializing,
          InstanceStatusMap.Running,
          InstanceStatusMap.Sleeping,
          InstanceStatusMap.Error,
          InstanceStatusMap.Starting,
          InstanceStatusMap.Downloading
        ].includes(instance.state);
        const actions = [
          {
            key: 'logs',
            label: 'modelMonitoring.logs',
            icon: <IconFont type="icon-logs" />
          },
          ...(canDownload
            ? [
                {
                  key: 'download',
                  label: 'common.button.downloadLog',
                  icon: <DownloadOutlined />
                }
              ]
            : []),
          ...(showMonitoring
            ? [
                {
                  key: 'grafana',
                  label: 'Grafana',
                  locale: false,
                  icon: <GrafanaIcon />
                }
              ]
            : [])
        ];
        return (
          <DropdownButtons
            items={actions}
            onSelect={(action) => {
              if (action === 'logs') openViewLogsModal(instance);
              else if (action === 'download') void downloadLogs(instance);
              else if (action === 'grafana') goToGrafana(instance);
            }}
          />
        );
      }
    }
  ];
  return (
    <Flex
      vertical
      gap={16}
      aria-busy={instances.loading || resources.loading}
      style={{ minWidth: 0, maxWidth: '100%' }}
    >
      <ScopeToolbar />
      <RequestNotice state={instances} showLoading={false} />
      <RequestNotice state={resources} showLoading={false} />
      <SealTable
        rowKey="id"
        columns={columns}
        dataSource={visible}
        loading={false}
        scroll={{ x: true }}
      />
      <ViewLogsModal
        status={openViewLogsModalStatus.currentData.status}
        restartCount={openViewLogsModalStatus.currentData.restartCount}
        workerId={openViewLogsModalStatus.currentData.workerId}
        url={openViewLogsModalStatus.currentData.url}
        tail={openViewLogsModalStatus.currentData.tail}
        id={openViewLogsModalStatus.currentData.id}
        name={openViewLogsModalStatus.currentData.name}
        modelId={openViewLogsModalStatus.currentData.modelId}
        open={openViewLogsModalStatus.open}
        onCancel={closeViewLogsModal}
      />
    </Flex>
  );
};
export default InstancesTab;
