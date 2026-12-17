import { CardWrapper, SectionTitle, ThemeTag } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Col, Descriptions, Flex, Row, Typography } from 'antd';
import dayjs from 'dayjs';
import PDPlanArtifacts from '../../components/pd/plan-artifacts';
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
  TagList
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

const ConfigurationTab = ({
  deploymentMetadata
}: {
  deploymentMetadata?: DeploymentMetadata | null;
}) => {
  const intl = useIntl();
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
  const enabled = (value: boolean | null | undefined) =>
    value == null
      ? '—'
      : intl.formatMessage({
          id: value ? 'common.button.enabled' : 'common.button.disabled'
        });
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
  const groups = [
    {
      key: 'modelAndBackend',
      items: [
        { key: 'name', label: t('deployment'), children: data.name },
        { key: 'source', label: t('source'), children: data.source },
        {
          key: 'repository',
          label: t('repository'),
          children: formatRepository(data)
        },
        { key: 'backend', label: t('backend'), children: backend },
        ...(data.image_name
          ? [
              {
                key: 'image',
                label: intl.formatMessage({ id: 'backend.imageName' }),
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
        ...(!hasRoles || data.lora_list?.length
          ? [
              {
                key: 'lora',
                label: intl.formatMessage({ id: 'models.form.lora.label' }),
                children: <LoraListValue loraList={data.lora_list} />
              }
            ]
          : []),
        ...(data.volume_mounts?.length
          ? [
              {
                key: 'volumeMounts',
                label: intl.formatMessage({ id: 'models.form.volumeMounts' }),
                children: (
                  <Flex vertical gap={4} align="flex-end">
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
                children: data.description
              }
            ]
          : [])
      ]
    },
    {
      key: 'deploymentScheduling',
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
                children: <TagList items={disaggregationFeatures} />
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
                  <GPUAllocationValue
                    gpuSelector={data.gpu_selector}
                    gpuTypeSelector={data.gpu_type_selector}
                    gpuTypeDisplayNames={
                      deploymentMetadata?.gpuTypeDisplayNames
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
                children: data.gpu_selector?.gpus_per_replica ?? '—'
              }
            ]
          : []),
        ...(!hasRoles
          ? [
              {
                key: 'placement',
                label: t('placementStrategy'),
                children: data.placement_strategy || '—'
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
                children: <TagList items={workerSelectorTags} code />
              }
            ]
          : []),
        ...(!hasRoles
          ? [
              {
                key: 'scalingSchedule',
                label: intl.formatMessage({ id: 'models.form.scaling' }),
                children: (
                  <ScalingScheduleValue schedule={data.scaling_schedule} />
                )
              }
            ]
          : []),
        ...(!hasRoles || data.cpu_offloading != null
          ? [
              {
                key: 'cpuOffloading',
                label: intl.formatMessage({
                  id: 'resources.form.enablePartialOffload'
                }),
                children: enabled(data.cpu_offloading)
              }
            ]
          : []),
        {
          key: 'distributedInference',
          label: intl.formatMessage({
            id: 'resources.form.enableDistributedInferenceAcrossWorkers'
          }),
          children: enabled(data.distributed_inference_across_workers)
        },
        {
          key: 'restart',
          label: t('autoRestart'),
          children: enabled(data.restart_on_error)
        },
        {
          key: 'nativeAnthropicApi',
          label: intl.formatMessage({ id: 'models.form.nativeAnthropicApi' }),
          children: enabled(data.native_anthropic_api)
        },
        {
          key: 'requestPriorityMode',
          label: t('requestPriorityMode'),
          // The server's own value, as the access policy above shows theirs.
          // A deployment saved before the mode existed carries none, which
          // the server reads as OFF.
          children: (
            <ThemeTag style={{ marginInlineEnd: 0 }}>
              {data.request_priority_mode || 'OFF'}
            </ThemeTag>
          )
        },
        {
          key: 'access',
          label: t('access'),
          children: <AccessPolicyField routes={routes} />
        }
      ]
    },
    {
      key: 'cacheEngineParameters',
      items: [
        {
          key: 'cache',
          label: t('cacheConfiguration'),
          children: (
            <Flex vertical gap={4} align="flex-end" style={{ minWidth: 0 }}>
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
    },
    {
      key: 'revisionCapabilities',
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
        {groups.map((group) => (
          <Col xs={24} xl={12} key={group.key}>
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
              <Descriptions
                size="small"
                column={1}
                colon={false}
                styles={descriptionStyles}
                items={group.items}
              />
              {group.key === 'modelAndBackend' && data.run_command && (
                <Flex vertical gap={6} style={{ marginTop: 12 }}>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {intl.formatMessage({ id: 'backend.runCommand' })}
                  </Typography.Text>
                  <ParameterBlock
                    ariaLabel={intl.formatMessage({ id: 'backend.runCommand' })}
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
                <Flex vertical gap={12} style={{ marginTop: 12 }}>
                  <Flex vertical gap={6}>
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      {t('engineParameters')}
                    </Typography.Text>
                    <ParameterBlock
                      ariaLabel={t('engineParameters')}
                      text={(data.backend_parameters || []).join('\n')}
                    />
                  </Flex>
                  <Flex vertical gap={6}>
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      {intl.formatMessage({ id: 'models.form.env' })}
                    </Typography.Text>
                    <EnvBlock
                      ariaLabel={intl.formatMessage({ id: 'models.form.env' })}
                      env={data.env}
                    />
                  </Flex>
                </Flex>
              )}
            </CardWrapper>
          </Col>
        ))}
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
