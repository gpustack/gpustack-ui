import PluginExtraFields from '@/components/plugin-extra-fields';
import { hasPluginComponent } from '@/plugins/deployments';
import {
  CardWrapper,
  CopyButton,
  SectionTitle,
  StatusDot
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Col, Descriptions, Flex, Row, Typography } from 'antd';
import { createStyles } from 'antd-style';
import dayjs from 'dayjs';
import styled from 'styled-components';
import PDPlanArtifacts from '../../components/pd/plan-artifacts';
import { hasScalingScheduleConfig } from '../../forms/scaling-schedule';
import { formatVolumeMountSummary } from '../../forms/volume-mounts-utils';
import DeploymentCacheSummary from '../components/deployment-cache-summary';
import { AccessPolicyField } from '../components/route-summary-fields';
import { useDetail } from '../config/context';
import type { DeploymentMetadata } from '../services/deployment-metadata';
import { monitoringRoleName } from '../utils/monitoring-roles';
import {
  descriptionStyles,
  EnvBlock,
  GPUAllocationValue,
  LoraListValue,
  ParameterBlock,
  ScalingScheduleValue,
  TagList,
  verticalDescriptionStyles
} from './components/config-blocks';
import ReadOnlyRevisions, {
  ReadOnlyRevisionActions
} from './components/read-only-revisions';
import RoleConfiguration from './components/role-configuration';
import useReadOnlyRevisions from './hooks/use-read-only-revisions';
import {
  formatGatherSummary,
  formatLocalKVCacheDetails,
  formatRecordTags,
  formatRepository,
  formatSpeculativeSummary
} from './utils/formatters';

const useStyles = createStyles(({ css }) => ({
  pluginColumn: css`
    &:empty {
      display: none;
    }
  `
}));

const VerticalDescriptionsWrap = styled.div`
  .ant-descriptions.ant-descriptions-small .ant-descriptions-row > th {
    padding-bottom: 4px;
    padding-inline-end: 20px;
  }

  .ant-descriptions.ant-descriptions-small .ant-descriptions-row > td {
    padding-bottom: 16px;
    padding-inline-end: 20px;
  }

  .ant-descriptions.ant-descriptions-small
    .ant-descriptions-row:last-child
    > td {
    padding-bottom: 0;
  }
`;

const ToggleSection = styled.div`
  margin-top: var(--ant-margin);
  padding-top: var(--ant-padding);
  border-top: 1px solid var(--ant-color-border-secondary);
`;

const ToggleItem = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ant-padding-sm);
  min-height: 40px;
  padding: var(--ant-padding-xs) var(--ant-padding-sm);
  background: var(--ant-color-fill-quaternary);
  border-radius: var(--ant-border-radius);
`;

const ToggleLabel = styled.span`
  font-size: var(--ant-font-size);
  color: var(--ant-color-text-secondary);
  min-width: 0;
  overflow-wrap: anywhere;
`;

const MutedDash = () => (
  <span style={{ color: 'var(--ant-color-text-quaternary)' }}>—</span>
);

const FULL_ROW_SPAN = { xs: 1, sm: 2, md: 3, lg: 3, xl: 3, xxl: 3 } as const;
const TWO_COL_SPAN = { xs: 1, sm: 2, md: 2, lg: 2, xl: 2, xxl: 2 } as const;

const ConfigurationTab = ({
  deploymentMetadata
}: {
  deploymentMetadata?: DeploymentMetadata | null;
}) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const { model } = useDetail();
  const t = (key: string) =>
    intl.formatMessage({ id: `modelMonitoring.${key}` });
  const data = model.data;
  const history = useReadOnlyRevisions(data);
  if (!data) return null;

  const hasRoles = Boolean(data.roles?.length);
  const revisions = data.pd_revision_status;
  const showActualRunning = Boolean(
    data.disaggregation || revisions || data.pd_running_plan
  );
  const savedPlan =
    history.savedPlan ??
    (data.pd_revision_status?.running_revision != null &&
    data.pd_revision_status.running_revision ===
      data.pd_revision_status.saved_revision
      ? data.pd_running_plan
      : null);
  const renderToggleStatus = (value: boolean | null | undefined) => {
    if (value == null) return <MutedDash />;
    return (
      <StatusDot
        statusValue={{
          status: value ? 'success' : 'inactive',
          text: intl.formatMessage({
            id: value ? 'common.button.enabled' : 'common.button.disabled'
          })
        }}
        styles={{
          root: { flexShrink: 0 },
          text: {
            color: value
              ? 'var(--ant-color-text)'
              : 'var(--ant-color-text-tertiary)'
          }
        }}
      />
    );
  };
  const repository = formatRepository(data);
  const backend =
    [data.backend, data.backend_version].filter(Boolean).join(' ') || '—';
  const hasModelGpuConfig = Boolean(
    data.gpu_type_selector?.type ||
    data.gpu_selector?.gpu_ids?.length ||
    data.gpu_selector?.gpus_per_replica != null ||
    Object.keys(data.gpu_selector?.label_selector || {}).length
  );
  const workerSelectorTags = formatRecordTags(data.worker_selector);
  const localCacheDetails = !hasRoles
    ? formatLocalKVCacheDetails(intl, data.extended_kv_cache)
    : null;
  const modelSpeculative = formatSpeculativeSummary(
    intl,
    data.speculative_config
  );

  const disaggregationParts = data.disaggregation
    ? [
        data.disaggregation.mode,
        data.disaggregation.topology?.toUpperCase(),
        data.disaggregation.vendor
      ].filter(Boolean)
    : [];
  const disaggregationFeatures = (data.disaggregation?.features || []).map(
    (feature) =>
      feature === 'kv_event_routing'
        ? intl.formatMessage({ id: 'models.form.pd.preview.kvEvents' })
        : feature
  );
  const routes =
    deploymentMetadata?.routes ??
    (deploymentMetadata?.target ? [deploymentMetadata.target] : []);
  const priorityMode = data.request_priority_mode || 'OFF';
  const priorityEnabled = priorityMode !== 'OFF';

  const deploymentToggles = [
    {
      key: 'restart',
      label: t('autoRestart'),
      children: renderToggleStatus(data.restart_on_error)
    },
    {
      key: 'distributedInference',
      label: intl.formatMessage({
        id: 'resources.form.enableDistributedInferenceAcrossWorkers'
      }),
      children: renderToggleStatus(data.distributed_inference_across_workers)
    },
    ...(!hasRoles || data.cpu_offloading != null
      ? [
          {
            key: 'cpuOffloading',
            label: intl.formatMessage({
              id: 'resources.form.enablePartialOffload'
            }),
            children: renderToggleStatus(data.cpu_offloading)
          }
        ]
      : []),
    {
      key: 'nativeAnthropicApi',
      label: intl.formatMessage({ id: 'models.form.nativeAnthropicApi' }),
      children: renderToggleStatus(data.native_anthropic_api)
    },
    ...(!hasRoles
      ? [
          {
            key: 'scalingSchedule',
            label: intl.formatMessage({ id: 'models.form.scaling' }),
            children: hasScalingScheduleConfig(data.scaling_schedule) ? (
              <ScalingScheduleValue
                schedule={data.scaling_schedule}
                align="flex-end"
              />
            ) : (
              renderToggleStatus(false)
            )
          }
        ]
      : []),
    {
      key: 'requestPriorityMode',
      label: t('requestPriorityMode'),
      // The server's own value, as the access policy above shows theirs.
      // A deployment saved before the mode existed carries none, which
      // the server reads as OFF.
      children: (
        <StatusDot
          statusValue={{
            status: priorityEnabled ? 'success' : 'inactive',
            text: priorityMode
          }}
          styles={{
            root: { flexShrink: 0 },
            text: {
              color: priorityEnabled
                ? 'var(--ant-color-text)'
                : 'var(--ant-color-text-tertiary)'
            }
          }}
        />
      )
    }
  ];

  const groups = [
    {
      key: 'modelAndBackend',
      xlSpan: 16,
      gridColumn: { xs: 1, sm: 2, md: 3, lg: 3, xl: 3, xxl: 3 },
      items: [
        { key: 'name', label: t('deployment'), children: data.name },
        { key: 'source', label: t('source'), children: data.source },
        { key: 'backend', label: t('backend'), children: backend },
        {
          key: 'repository',
          label: t('repository'),
          span:
            !hasRoles || data.lora_list?.length ? TWO_COL_SPAN : FULL_ROW_SPAN,
          children:
            repository === '—' ? (
              <MutedDash />
            ) : (
              <Flex align="center" gap={4} style={{ minWidth: 0 }}>
                <span style={{ overflowWrap: 'anywhere' }}>{repository}</span>
                <CopyButton
                  text={repository}
                  size="small"
                  btnStyle={{ height: 22, width: 22, padding: 0 }}
                />
              </Flex>
            )
        },
        ...(!hasRoles || data.lora_list?.length
          ? [
              {
                key: 'lora',
                label: intl.formatMessage({ id: 'models.form.lora.label' }),
                children: (
                  <LoraListValue loraList={data.lora_list} align="flex-start" />
                )
              }
            ]
          : []),
        ...(data.image_name
          ? [
              {
                key: 'image',
                label: intl.formatMessage({ id: 'backend.imageName' }),
                span: FULL_ROW_SPAN,
                children: (
                  <Typography.Text
                    code
                    copyable
                    style={{
                      fontSize: 'var(--font-size-code)',
                      overflowWrap: 'anywhere'
                    }}
                  >
                    {data.image_name}
                  </Typography.Text>
                )
              }
            ]
          : []),
        ...(data.volume_mounts?.length
          ? [
              {
                key: 'volumeMounts',
                label: intl.formatMessage({ id: 'models.form.volumeMounts' }),
                span: FULL_ROW_SPAN,
                children: (
                  <Flex vertical gap={4} align="flex-start">
                    {data.volume_mounts.map((mount, idx) => (
                      <Typography.Text
                        key={`${mount.mount_path}-${idx}`}
                        code
                        style={{ fontSize: 'var(--font-size-code)' }}
                      >
                        {formatVolumeMountSummary(mount)}
                      </Typography.Text>
                    ))}
                  </Flex>
                )
              }
            ]
          : []),
        ...(data.description
          ? [
              {
                key: 'description',
                label: intl.formatMessage({ id: 'common.table.description' }),
                span: FULL_ROW_SPAN,
                children: data.description
              }
            ]
          : [])
      ]
    },
    {
      key: 'revisionCapabilities',
      xlSpan: 8,
      items: [
        {
          key: 'updated',
          label: intl.formatMessage({ id: 'common.table.updateTime' }),
          children: data.updated_at
            ? dayjs(data.updated_at).format('YYYY-MM-DD HH:mm:ss')
            : '—'
        },
        ...(data.pd_revision_status
          ? (
              [
                'running_revision',
                'saved_revision',
                'target_revision',
                'last_successful_revision'
              ] as const
            ).map((key) => {
              const revision = data.pd_revision_status?.[key];
              return {
                key,
                label: intl.formatMessage({ id: `models.revisions.pd.${key}` }),
                children:
                  revision == null
                    ? '—'
                    : intl.formatMessage(
                        { id: 'models.revisions.target' },
                        { revision }
                      )
              };
            })
          : [])
      ]
    },
    {
      key: 'deploymentScheduling',
      xlSpan: 24,
      gridColumn: { xs: 1, sm: 2, md: 3, lg: 3, xl: 4, xxl: 4 },
      items: [
        {
          key: 'cluster',
          label: t('cluster'),
          children:
            deploymentMetadata?.clusterName ||
            intl.formatMessage(
              { id: 'modelMonitoring.clusterFallback' },
              { id: data.cluster_id }
            )
        },
        {
          key: 'mode',
          label: t('deploymentMode'),
          children: disaggregationParts.length
            ? disaggregationParts.join(' · ')
            : t('standardReplicas')
        },
        ...(disaggregationFeatures.length
          ? [
              {
                key: 'pdFeatures',
                label: intl.formatMessage({
                  id: 'models.revisions.pd.features'
                }),
                children: (
                  <TagList items={disaggregationFeatures} align="flex-start" />
                )
              }
            ]
          : []),
        ...(hasRoles
          ? [
              {
                key: 'gather',
                label: intl.formatMessage({ id: 'models.form.gather.title' }),
                children: formatGatherSummary(intl, data.gather)
              }
            ]
          : []),
        {
          key: 'replicas',
          label: t('desiredInstances'),
          children: data.roles?.length
            ? data.roles
                .map(
                  (role) => `${monitoringRoleName(role.name)}: ${role.replicas}`
                )
                .join(' · ')
            : data.replicas
        },
        ...(!hasRoles || hasModelGpuConfig
          ? [
              {
                key: 'gpuAllocation',
                label: intl.formatMessage({ id: 'models.form.gpuallocation' }),
                children: (
                  <PluginExtraFields
                    name="DeploymentGPUAllocation"
                    context={{ record: data }}
                    fallback={
                      <GPUAllocationValue
                        gpuSelector={data.gpu_selector}
                        gpuTypeSelector={data.gpu_type_selector}
                        gpuTypeDisplayNames={
                          deploymentMetadata?.gpuTypeDisplayNames
                        }
                        align="flex-start"
                      />
                    }
                  />
                )
              }
            ]
          : []),
        ...((!hasRoles && !data.gpu_type_selector?.type) ||
        data.gpu_selector?.gpus_per_replica != null
          ? [
              {
                key: 'gpus',
                label: t('gpuPerInstance'),
                children: data.gpu_selector?.gpus_per_replica ?? <MutedDash />
              }
            ]
          : []),
        ...(!hasRoles
          ? [
              {
                key: 'placement',
                label: t('placementStrategy'),
                children: data.placement_strategy || <MutedDash />
              }
            ]
          : []),
        ...(!hasRoles || workerSelectorTags.length > 0
          ? [
              {
                key: 'workerSelector',
                label: intl.formatMessage({
                  id: 'resources.form.workerSelector'
                }),
                children: workerSelectorTags.length ? (
                  <TagList items={workerSelectorTags} code align="flex-start" />
                ) : (
                  <MutedDash />
                )
              }
            ]
          : []),
        {
          key: 'access',
          label: t('access'),
          children: <AccessPolicyField routes={routes} align="flex-start" />
        }
      ]
    },
    {
      key: 'cacheEngineParameters',
      xlSpan: 24,
      gridColumn: { xs: 1, sm: 1, md: 1, lg: 2, xl: 2, xxl: 2 },
      items: [
        {
          key: 'cache',
          label: t('cacheConfiguration'),
          children: (
            <Flex vertical gap={4} align="flex-start" style={{ minWidth: 0 }}>
              <DeploymentCacheSummary
                model={data}
                metadata={deploymentMetadata ?? null}
                tagged
              />
              {localCacheDetails && (
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {localCacheDetails}
                </Typography.Text>
              )}
            </Flex>
          )
        },
        ...(!hasRoles || data.speculative_config?.enabled
          ? [
              {
                key: 'speculativeDecoding',
                label: intl.formatMessage({
                  id: 'models.form.speculativeDecoding'
                }),
                children:
                  modelSpeculative ??
                  intl.formatMessage({ id: 'common.button.disabled' })
              }
            ]
          : [])
      ]
    }
  ];

  return (
    <Flex vertical gap={16}>
      <Row gutter={[16, 16]}>
        {showActualRunning && (
          <Col xs={24}>
            <CardWrapper style={{ paddingBlock: 16 }}>
              <SectionTitle>{t('actualRunning')}</SectionTitle>
              <Flex vertical gap={12}>
                {data.pd_running_plan ? (
                  <PDPlanArtifacts
                    layout="grid"
                    title={intl.formatMessage(
                      {
                        id:
                          revisions?.running_revision == null
                            ? 'models.revisions.pd.runningPlan'
                            : 'models.revisions.pd.runningPlanRevision'
                      },
                      { revision: revisions?.running_revision }
                    )}
                    plan={data.pd_running_plan}
                    extra={
                      revisions?.saved_revision != null &&
                      revisions.saved_revision !==
                        revisions.running_revision ? (
                        <Typography.Text
                          type="secondary"
                          style={{ fontSize: 12 }}
                        >
                          {intl.formatMessage(
                            { id: 'models.revisions.pd.savedPlanRevision' },
                            { revision: revisions.saved_revision }
                          )}
                        </Typography.Text>
                      ) : undefined
                    }
                  />
                ) : (
                  <Flex align="center" justify="space-between" gap={8} wrap>
                    <Typography.Text type="secondary">
                      {t('pdNoRunningPlan')}
                    </Typography.Text>
                    {revisions?.saved_revision != null &&
                      revisions.saved_revision !==
                        revisions.running_revision && (
                        <Typography.Text
                          type="secondary"
                          style={{ fontSize: 12 }}
                        >
                          {intl.formatMessage(
                            { id: 'models.revisions.pd.savedPlanRevision' },
                            { revision: revisions.saved_revision }
                          )}
                        </Typography.Text>
                      )}
                  </Flex>
                )}
              </Flex>
            </CardWrapper>
          </Col>
        )}
        {hasPluginComponent('DeploymentConfigurationSection') && (
          <Col xs={24} className={styles.pluginColumn}>
            <PluginExtraFields
              name="DeploymentConfigurationSection"
              context={{ record: data }}
            />
          </Col>
        )}
        {groups.map((group) => {
          const isVerticalGrid = Boolean(group.gridColumn);
          return (
            <Col xs={24} xl={group.xlSpan} key={group.key}>
              <CardWrapper style={{ paddingBlock: 16, height: '100%' }}>
                <SectionTitle
                  style={
                    group.key === 'revisionCapabilities'
                      ? { justifyContent: 'space-between', flexWrap: 'wrap' }
                      : undefined
                  }
                  extra={
                    group.key === 'revisionCapabilities' ? (
                      <ReadOnlyRevisionActions history={history} />
                    ) : undefined
                  }
                >
                  {t(group.key)}
                </SectionTitle>
                {isVerticalGrid ? (
                  <VerticalDescriptionsWrap>
                    <Descriptions
                      size="small"
                      layout="vertical"
                      column={group.gridColumn}
                      colon={false}
                      styles={verticalDescriptionStyles}
                      items={group.items}
                    />
                  </VerticalDescriptionsWrap>
                ) : (
                  <Descriptions
                    size="small"
                    column={1}
                    colon={false}
                    styles={descriptionStyles}
                    items={group.items}
                  />
                )}
                {group.key === 'deploymentScheduling' && (
                  <ToggleSection>
                    <Row gutter={[12, 10]}>
                      {deploymentToggles.map((item) => (
                        <Col xs={24} md={12} xl={8} key={item.key}>
                          <ToggleItem data-item={item.key}>
                            <ToggleLabel>{item.label}</ToggleLabel>
                            {item.children}
                          </ToggleItem>
                        </Col>
                      ))}
                    </Row>
                  </ToggleSection>
                )}
                {group.key === 'modelAndBackend' && data.run_command && (
                  <Flex vertical gap={6} style={{ marginTop: 12 }}>
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      {intl.formatMessage({ id: 'backend.runCommand' })}
                    </Typography.Text>
                    <ParameterBlock
                      ariaLabel={intl.formatMessage({
                        id: 'backend.runCommand'
                      })}
                      text={data.run_command}
                    />
                  </Flex>
                )}
                {group.key === 'revisionCapabilities' && (
                  <ReadOnlyRevisions
                    model={data}
                    history={history}
                    showActions={false}
                  />
                )}
                {group.key === 'cacheEngineParameters' && (
                  <Row gutter={[16, 12]} style={{ marginTop: 16 }}>
                    <Col xs={24} lg={12}>
                      <Flex vertical gap={6}>
                        <Typography.Text
                          type="secondary"
                          style={{ fontSize: 12 }}
                        >
                          {t('engineParameters')}
                        </Typography.Text>
                        <ParameterBlock
                          ariaLabel={t('engineParameters')}
                          text={(data.backend_parameters || []).join('\n')}
                        />
                      </Flex>
                    </Col>
                    <Col xs={24} lg={12}>
                      <Flex vertical gap={6}>
                        <Typography.Text
                          type="secondary"
                          style={{ fontSize: 12 }}
                        >
                          {intl.formatMessage({ id: 'models.form.env' })}
                        </Typography.Text>
                        <EnvBlock
                          ariaLabel={intl.formatMessage({
                            id: 'models.form.env'
                          })}
                          env={data.env}
                        />
                      </Flex>
                    </Col>
                  </Row>
                )}
              </CardWrapper>
            </Col>
          );
        })}
        {hasRoles && (
          <Col xs={24}>
            <RoleConfiguration
              model={data}
              savedPlan={savedPlan}
              deploymentMetadata={deploymentMetadata}
            />
          </Col>
        )}
      </Row>
    </Flex>
  );
};
export default ConfigurationTab;
