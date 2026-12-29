import {
  CardWrapper,
  SectionTitle,
  TextAttribute,
  ThemeTag
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Col, Descriptions, Flex, Row, Typography } from 'antd';
import type { ListItem, PDPlanSummary, RoleSpec } from '../../../config/types';
import {
  formatVolumeMountSummary,
  isRouterIsolatedForVolumeMounts
} from '../../../forms/volume-mounts-utils';
import type { DeploymentMetadata } from '../../services/deployment-metadata';
import { monitoringRoleName } from '../../utils/monitoring-roles';
import {
  formatEnvEntries,
  formatLocalKVCacheDetails,
  formatRecordTags,
  formatRoleResources,
  formatSpeculativeSummary,
  resolveRoleBackendInfo,
  resolveRoleEffectiveEnv,
  sortRoles
} from '../utils/formatters';
import {
  descriptionStyles,
  EnvBlock,
  GPUAllocationValue,
  ParameterBlock,
  TagList
} from './config-blocks';

const formatRoleCacheSummary = (
  intl: ReturnType<typeof useIntl>,
  role: RoleSpec,
  model: ListItem,
  metadata?: DeploymentMetadata | null
): { text: string; details: string | null; inherited: boolean } | null => {
  const inherited = role.extended_kv_cache == null;
  const cache = role.extended_kv_cache ?? model.extended_kv_cache;
  if (!cache) return null;
  const status = intl.formatMessage({
    id: cache.enabled ? 'common.button.enabled' : 'common.button.disabled'
  });
  const mode = cache.enabled ? cache.mode || 'local' : null;
  const service =
    cache.enabled && cache.mode === 'shared' && cache.cache_service_id != null
      ? metadata?.cacheServices[cache.cache_service_id]
      : null;
  const serviceLabel =
    cache.enabled && cache.mode === 'shared' && cache.cache_service_id != null
      ? service
        ? [service.name, service.provider].filter(Boolean).join(' · ')
        : `#${cache.cache_service_id}`
      : null;
  return {
    text: [status, mode, serviceLabel].filter(Boolean).join(' · '),
    details: formatLocalKVCacheDetails(intl, cache),
    inherited: inherited && Boolean(cache.enabled)
  };
};

export default function RoleConfiguration({
  model,
  savedPlan,
  deploymentMetadata
}: {
  model: ListItem;
  savedPlan?: PDPlanSummary | null;
  deploymentMetadata?: DeploymentMetadata | null;
}) {
  const intl = useIntl();
  const roles = sortRoles(model.roles);
  if (!roles.length) return null;

  const t = (key: string) =>
    intl.formatMessage({ id: `modelMonitoring.${key}` });
  const inheritedBadge = <TextAttribute>{t('inherited')}</TextAttribute>;

  return (
    <CardWrapper style={{ paddingBlock: 16 }}>
      <SectionTitle>{t('roleConfiguration')}</SectionTitle>
      <Row gutter={[12, 12]}>
        {roles.map((role) => {
          const {
            inheritsEngine,
            program,
            effectiveImage,
            effectiveCommand,
            parameters
          } = resolveRoleBackendInfo(role, model, savedPlan);

          const hasOwnGpuSelector = Boolean(
            role.gpu_selector?.gpu_ids?.length ||
            role.gpu_selector?.gpus_per_replica != null ||
            Object.keys(role.gpu_selector?.label_selector || {}).length
          );
          const hasOwnGpuType = Boolean(role.gpu_type_selector?.type);
          const effectiveGpuType = inheritsEngine
            ? (role.gpu_type_selector ??
              (hasOwnGpuSelector ? null : model.gpu_type_selector))
            : null;
          const effectiveGpuSelector = inheritsEngine
            ? (role.gpu_selector ?? (hasOwnGpuType ? null : model.gpu_selector))
            : null;
          const gpuAllocationInherited =
            inheritsEngine &&
            !hasOwnGpuSelector &&
            !hasOwnGpuType &&
            Boolean(
              model.gpu_type_selector?.type ||
              model.gpu_selector?.gpu_ids?.length ||
              Object.keys(model.gpu_selector?.label_selector || {}).length
            );
          const gpusPerInstanceInherited =
            inheritsEngine &&
            !hasOwnGpuSelector &&
            !hasOwnGpuType &&
            model.gpu_selector?.gpus_per_replica != null;

          const effectiveWorkerSelector =
            role.name === 'kv-conductor'
              ? role.worker_selector
              : (role.worker_selector ?? model.worker_selector);
          const workerTags = formatRecordTags(effectiveWorkerSelector);
          const workerInherited =
            role.name !== 'kv-conductor' &&
            role.worker_selector == null &&
            workerTags.length > 0;

          const showCacheAndSpeculative =
            inheritsEngine && role.name !== 'encoder';
          const cacheSummary =
            showCacheAndSpeculative || role.extended_kv_cache != null
              ? formatRoleCacheSummary(intl, role, model, deploymentMetadata)
              : null;

          const effectiveSpeculative =
            showCacheAndSpeculative || role.speculative_config != null
              ? (role.speculative_config ?? model.speculative_config)
              : null;
          const speculativeInherited =
            role.speculative_config == null &&
            Boolean(model.speculative_config?.enabled);
          const speculativeSummary = formatSpeculativeSummary(
            intl,
            effectiveSpeculative
          );

          const resourcesSummary = !inheritsEngine
            ? formatRoleResources(intl, role.resources)
            : null;

          const effectiveEnv = resolveRoleEffectiveEnv(role, model.env);
          const envEntries = formatEnvEntries(effectiveEnv);
          const hasOwnEnv = Boolean(
            role.env && Object.keys(role.env).length > 0
          );
          const envModeLabel = role.env_mode
            ? intl.formatMessage({
                id:
                  role.env_mode === 'replace'
                    ? 'models.form.roles.env.replace'
                    : 'models.form.roles.env.merge'
              })
            : null;
          const envInherited =
            role.name !== 'kv-conductor' &&
            role.env == null &&
            role.env_mode !== 'replace' &&
            envEntries.length > 0;

          const planRole = savedPlan?.roles?.[role.name];
          const roleIgnoresMounts =
            role.name === 'kv-conductor' ||
            (role.name === 'router' &&
              isRouterIsolatedForVolumeMounts({
                isCustomTransport: model.disaggregation?.mode === 'custom',
                isCustomImage: Boolean(
                  role.image_name?.trim() || role.run_command?.trim()
                ),
                effectiveRouter: planRole?.backend ?? role.backend ?? undefined,
                imageSource: planRole?.image_source
              }));
          const hasVolumeMountsOverride =
            !roleIgnoresMounts && role.volume_mounts != null;
          const effectiveVolumeMounts = roleIgnoresMounts
            ? []
            : hasVolumeMountsOverride
              ? role.volume_mounts || []
              : model.volume_mounts || [];
          const volumeMountsInherited =
            !roleIgnoresMounts &&
            !hasVolumeMountsOverride &&
            effectiveVolumeMounts.length > 0;
          const volumeMountsOverriddenEmpty =
            hasVolumeMountsOverride && effectiveVolumeMounts.length === 0;

          const items = [
            ...(effectiveImage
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
                        {effectiveImage}
                      </Typography.Text>
                    )
                  }
                ]
              : []),
            ...(inheritsEngine
              ? [
                  {
                    key: 'gpuAllocation',
                    label: intl.formatMessage({
                      id: 'models.form.gpuallocation'
                    }),
                    children: (
                      <GPUAllocationValue
                        gpuSelector={effectiveGpuSelector}
                        gpuTypeSelector={effectiveGpuType}
                        gpuTypeDisplayNames={
                          deploymentMetadata?.gpuTypeDisplayNames
                        }
                        inherited={gpuAllocationInherited}
                      />
                    )
                  },
                  ...(effectiveGpuSelector?.gpus_per_replica != null
                    ? [
                        {
                          key: 'gpusPerInstance',
                          label: t('gpuPerInstance'),
                          children: (
                            <>
                              {effectiveGpuSelector.gpus_per_replica}
                              {gpusPerInstanceInherited && inheritedBadge}
                            </>
                          )
                        }
                      ]
                    : [])
                ]
              : []),
            ...(resourcesSummary
              ? [
                  {
                    key: 'resources',
                    label: intl.formatMessage({
                      id: 'models.form.roles.resources'
                    }),
                    children: resourcesSummary
                  }
                ]
              : []),
            {
              key: 'workerSelector',
              label: intl.formatMessage({
                id: 'resources.form.workerSelector'
              }),
              children: workerTags.length ? (
                <Flex align="center" justify="flex-end" gap={4} wrap>
                  <TagList items={workerTags} code />
                  {workerInherited && inheritedBadge}
                </Flex>
              ) : (
                '—'
              )
            },
            ...(cacheSummary
              ? [
                  {
                    key: 'kvCache',
                    label: t('cacheConfiguration'),
                    children: (
                      <Flex
                        vertical
                        gap={2}
                        align="flex-end"
                        style={{ minWidth: 0 }}
                      >
                        <Flex align="center" justify="flex-end" gap={4} wrap>
                          <ThemeTag style={{ marginInlineEnd: 0 }}>
                            {cacheSummary.text}
                          </ThemeTag>
                          {cacheSummary.inherited && inheritedBadge}
                        </Flex>
                        {cacheSummary.details && (
                          <Typography.Text
                            type="secondary"
                            style={{ fontSize: 12 }}
                          >
                            {cacheSummary.details}
                          </Typography.Text>
                        )}
                      </Flex>
                    )
                  }
                ]
              : []),
            ...(showCacheAndSpeculative || role.speculative_config != null
              ? [
                  {
                    key: 'speculative',
                    label: intl.formatMessage({
                      id: 'models.form.speculativeDecoding'
                    }),
                    children: speculativeSummary ? (
                      <>
                        {speculativeSummary}
                        {speculativeInherited && inheritedBadge}
                      </>
                    ) : (
                      intl.formatMessage({ id: 'common.button.disabled' })
                    )
                  }
                ]
              : []),
            ...(role.dependencies?.length
              ? [
                  {
                    key: 'dependencies',
                    label: t('roleDependencies'),
                    children: (
                      <TagList
                        items={role.dependencies.map((dep) =>
                          monitoringRoleName(dep)
                        )}
                      />
                    )
                  }
                ]
              : [])
          ];

          return (
            <Col xs={24} xl={12} key={role.name}>
              <Flex
                vertical
                gap={10}
                style={{
                  height: '100%',
                  padding: 'var(--ant-padding-sm) var(--ant-padding)',
                  background: 'var(--ant-color-fill-quaternary)',
                  border: '1px solid var(--ant-color-border-secondary)',
                  borderRadius: 'var(--ant-border-radius-lg)'
                }}
              >
                <Flex align="center" justify="space-between" gap={8} wrap>
                  <Typography.Text strong>
                    {monitoringRoleName(role.name)}
                    {program && ` · ${program}`}
                  </Typography.Text>
                  <ThemeTag style={{ marginInlineEnd: 0 }}>
                    {`${intl.formatMessage({ id: 'models.form.replicas' })}: ${role.replicas}`}
                  </ThemeTag>
                </Flex>

                <Descriptions
                  size="small"
                  column={1}
                  colon={false}
                  styles={descriptionStyles}
                  items={items}
                />

                {effectiveCommand && (
                  <Flex vertical gap={4}>
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      {intl.formatMessage({ id: 'backend.runCommand' })}
                    </Typography.Text>
                    <ParameterBlock
                      ariaLabel={`${monitoringRoleName(role.name)} ${intl.formatMessage({ id: 'backend.runCommand' })}`}
                      text={effectiveCommand}
                    />
                  </Flex>
                )}

                <Flex vertical gap={4}>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {t('engineParameters')}
                  </Typography.Text>
                  <ParameterBlock
                    ariaLabel={`${monitoringRoleName(role.name)} ${t('engineParameters')}`}
                    text={parameters.join('\n')}
                  />
                </Flex>

                {(envEntries.length > 0 || hasOwnEnv || role.env_mode) && (
                  <Flex vertical gap={4}>
                    <Flex align="center" gap={6} wrap>
                      <Typography.Text
                        type="secondary"
                        style={{ fontSize: 12 }}
                      >
                        {intl.formatMessage({ id: 'models.form.env' })}
                      </Typography.Text>
                      {envModeLabel && (
                        <TextAttribute>{envModeLabel}</TextAttribute>
                      )}
                      {envInherited && inheritedBadge}
                    </Flex>
                    <EnvBlock
                      ariaLabel={`${monitoringRoleName(role.name)} ${intl.formatMessage({ id: 'models.form.env' })}`}
                      env={effectiveEnv}
                    />
                  </Flex>
                )}

                {(effectiveVolumeMounts.length > 0 ||
                  hasVolumeMountsOverride) && (
                  <Flex vertical gap={4}>
                    <Flex align="center" gap={6} wrap>
                      <Typography.Text
                        type="secondary"
                        style={{ fontSize: 12 }}
                      >
                        {intl.formatMessage({ id: 'models.form.volumeMounts' })}
                      </Typography.Text>
                      {volumeMountsInherited && inheritedBadge}
                      {hasVolumeMountsOverride && (
                        <TextAttribute>
                          {intl.formatMessage({
                            id: volumeMountsOverriddenEmpty
                              ? 'models.form.volumeMounts.role.overrideEmpty'
                              : 'models.form.volumeMounts.role.override'
                          })}
                        </TextAttribute>
                      )}
                    </Flex>
                    {effectiveVolumeMounts.length > 0 ? (
                      <Flex vertical gap={4}>
                        {effectiveVolumeMounts.map((mount, idx) => (
                          <Typography.Text
                            key={`${mount.mount_path}-${idx}`}
                            code
                            style={{
                              fontSize: 'var(--font-size-code)',
                              overflowWrap: 'anywhere'
                            }}
                          >
                            {formatVolumeMountSummary(mount)}
                          </Typography.Text>
                        ))}
                      </Flex>
                    ) : (
                      <Typography.Text type="secondary">—</Typography.Text>
                    )}
                  </Flex>
                )}
              </Flex>
            </Col>
          );
        })}
      </Row>
    </CardWrapper>
  );
}
