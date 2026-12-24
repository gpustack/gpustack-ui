// Share card layout, target details and placement previews.
// Render before-and-after differences in model-action-changes.tsx.

import type { StatusType } from '@/config/types';
import { CLUSTERS_API } from '@/pages/cluster-management/apis';
import { queryModelDetail } from '@/pages/llmodels/apis';
import { formatGPUTypeAllocation } from '@/pages/llmodels/components/instance-cells/vgpu-info';
import {
  orderedRoleStatus,
  roleLabel
} from '@/pages/llmodels/components/pd/role-status';
import { RoleValueMap } from '@/pages/llmodels/config';
import type { PlacementPreview, RoleSpec } from '@/pages/llmodels/config/types';
import { modelTenantKey } from '@/pages/llmodels/model-changes';
import { isGPUDeploymentRole } from '@/pages/llmodels/utils/pd-role-backends';
import { CollapsePanel, OverlayScroller, StatusDot } from '@gpustack/core-ui';
import { request, useIntl } from '@umijs/max';
import { Alert, Card, Col, Flex, Row, Typography } from 'antd';
import {
  Fragment,
  useEffect,
  useState,
  type ComponentProps,
  type ReactNode
} from 'react';
import styles from './action-card.module.less';
import { redactActionConfig } from './action-edit';
import type { ModelAction } from './api';

export function ActionCard({
  title,
  status,
  tone,
  children,
  footer
}: {
  title: string;
  status: string;
  tone: StatusType;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Card
      size="small"
      className={styles.card}
      styles={{
        header: {
          minHeight: 38,
          paddingInline: 'var(--ant-padding-sm)'
        },
        title: {
          fontSize: 'var(--ant-font-size)',
          fontWeight: 'var(--ant-font-weight-medium, 500)',
          whiteSpace: 'normal',
          overflowWrap: 'anywhere',
          paddingBlock: 'var(--ant-padding-xs)'
        },
        extra: { maxWidth: '50%', marginInlineStart: 'var(--ant-margin-xs)' },
        body: { padding: 0 }
      }}
      title={title}
      extra={
        <div className={styles.badge} data-tone={tone} role="status">
          <StatusDot
            statusValue={{ status: tone, text: status }}
            styles={{
              root: { lineHeight: 'var(--ant-line-height)' },
              text: { whiteSpace: 'normal' }
            }}
          />
        </div>
      }
    >
      <Flex vertical gap="small" className={styles.content}>
        {children}
      </Flex>
      {footer && (
        <footer className={styles.footer}>
          <Flex justify="end" align="center" wrap gap="small">
            {footer}
          </Flex>
        </footer>
      )}
    </Card>
  );
}

export function ActionTarget({
  label,
  name,
  id
}: {
  label: string;
  name: string;
  id?: number;
}) {
  return (
    <Flex align="baseline" wrap gap={6}>
      <Typography.Text type="secondary" className={styles.targetLabel}>
        {label}
      </Typography.Text>
      <Typography.Text strong className={styles.target}>
        {name}
      </Typography.Text>
      {id != null && (
        <Typography.Text type="secondary" className={styles.targetId}>
          #{id}
        </Typography.Text>
      )}
    </Flex>
  );
}

export function ActionMetadata({ items }: { items: ReactNode[] }) {
  const visible = items.filter(Boolean);
  if (!visible.length) return null;
  return (
    <Typography.Text type="secondary" className={styles.metadata}>
      {visible.map((item, index) => (
        <Fragment key={index}>
          {index > 0 && ' · '}
          {item}
        </Fragment>
      ))}
    </Typography.Text>
  );
}

export function ActionFacts({
  items
}: {
  items: { key: string; label: ReactNode; value: ReactNode }[];
}) {
  if (!items.length) return null;
  return (
    <Row gutter={[8, 8]}>
      {items.map(({ key, label, value }) => (
        <Col key={key} flex="1 1 8rem" style={{ minWidth: 0 }}>
          <Flex vertical gap={2} className={styles.tile}>
            <Typography.Text type="secondary" className={styles.factLabel}>
              {label}
            </Typography.Text>
            {value != null && value !== '' && (
              <Typography.Text className={styles.factValue}>
                {value}
              </Typography.Text>
            )}
          </Flex>
        </Col>
      ))}
    </Row>
  );
}

export function ActionNotice(props: ComponentProps<typeof Alert>) {
  return (
    <Alert
      {...props}
      classNames={{
        title: styles.noticeTitle,
        description: styles.noticeDescription
      }}
      styles={{
        root: { padding: '8px 10px' },
        title: {
          fontSize: 13,
          lineHeight: 1.5,
          margin: 0
        },
        description: {
          fontSize: 'var(--ant-font-size-sm)',
          lineHeight: 1.5
        }
      }}
    />
  );
}

export function ActionDetails({
  title,
  children,
  open,
  onOpenChange
}: {
  title: string;
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className={styles.details}>
      <CollapsePanel
        activeKey={(open ?? expanded) ? ['details'] : []}
        onChange={(keys) => {
          const next = keys.includes('details');
          if (open == null) setExpanded(next);
          onOpenChange?.(next);
        }}
        items={[
          {
            key: 'details',
            label: title,
            children: (
              <Flex vertical gap="small" className={styles.detailsBody}>
                {children}
              </Flex>
            )
          }
        ]}
      />
    </div>
  );
}

export function ActionCode({
  label,
  children
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <OverlayScroller maxHeight="14rem" style={{ padding: 0 }}>
      <pre className={styles.code} aria-label={label} tabIndex={0}>
        <code>{children}</code>
      </pre>
    </OverlayScroller>
  );
}

export function ParameterLines({ parameters }: { parameters: string[] }) {
  const { backend_parameters } = redactActionConfig({
    backend_parameters: parameters
  });
  return (
    <Flex vertical align="start" gap={4}>
      {backend_parameters.map((parameter, index) => (
        <Typography.Text key={index} code style={{ overflowWrap: 'anywhere' }}>
          {parameter}
        </Typography.Text>
      ))}
    </Flex>
  );
}

export const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

export function actionRoles(value: unknown): RoleSpec[] {
  return Array.isArray(value)
    ? value.filter((role): role is RoleSpec => typeof role?.name === 'string')
    : [];
}

export function ActionCluster({ id }: { id: number }) {
  const tenant = modelTenantKey();
  const [label, setLabel] = useState<{
    id: number;
    tenant: string;
    name: string;
  }>();
  useEffect(() => {
    const controller = new AbortController();
    void request<{ name?: string }>(`${CLUSTERS_API}/${id}`, {
      signal: controller.signal,
      skipErrorHandler: true
    })
      .then(({ name }) => {
        if (name && !controller.signal.aborted && modelTenantKey() === tenant) {
          setLabel({ id, tenant, name });
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [id, tenant]);

  return (
    <>
      {label?.id === id && label.tenant === tenant ? `${label.name} · ` : ''}#
      {id}
    </>
  );
}

export function summarizeGpu(
  config: Record<string, unknown>,
  intl: ReturnType<typeof useIntl>
) {
  const selector = asRecord(config.gpu_selector);
  const gpuType = asRecord(config.gpu_type_selector);
  const t = (id: string) => intl.formatMessage({ id });
  return [
    typeof selector.gpus_per_replica === 'number' &&
      `${t('models.form.gpuCount')} ${selector.gpus_per_replica}`,
    typeof gpuType.type === 'string' &&
      formatGPUTypeAllocation(intl, { ...gpuType, type: gpuType.type }),
    Array.isArray(selector.gpu_ids) && selector.gpu_ids.join(', '),
    ...Object.entries(asRecord(selector.label_selector)).map(
      ([key, value]) => `${key}=${value}`
    )
  ]
    .filter(Boolean)
    .join(' · ');
}

function ActionRoles({ config }: { config: Record<string, unknown> }) {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });
  const roles = actionRoles(config.roles);
  const byName = new Map(roles.map((role) => [role.name, role]));
  const names = orderedRoleStatus(null, roles).map(({ name }) => name);
  const orderedNames = names.includes(RoleValueMap.Router)
    ? [
        RoleValueMap.Router,
        ...names.filter((name) => name !== RoleValueMap.Router)
      ]
    : names;
  return (
    <ActionFacts
      items={orderedNames.map((name) => {
        const role = byName.get(name)!;
        const resources = !isGPUDeploymentRole(name)
          ? [
              role.resources?.cpu != null
                ? `${t('models.form.roles.resources.cpu')} ${role.resources.cpu}`
                : t('assistant.deploy.routerCpu'),
              role.resources?.memory != null &&
                `${t('models.form.roles.resources.memory')} ${intl.formatNumber(role.resources.memory / 1024 ** 3, { maximumFractionDigits: 2 })}`
            ]
              .filter(Boolean)
              .join(' · ')
          : summarizeGpu(
              {
                gpu_selector: role.gpu_selector ?? config.gpu_selector,
                gpu_type_selector:
                  role.gpu_type_selector ?? config.gpu_type_selector
              },
              intl
            );
        return {
          key: name,
          label: roleLabel(intl, name),
          value: [
            role.replicas != null &&
              `${t('models.form.replicas')} ${role.replicas}`,
            resources,
            [role.backend, role.backend_version].filter(Boolean).join(' ')
          ]
            .filter(Boolean)
            .join(' · ')
        };
      })}
    />
  );
}

export function EstimatedPlacement({
  placement,
  scale = false
}: {
  placement?: PlacementPreview | null;
  scale?: boolean;
}) {
  const intl = useIntl();
  if (!placement?.instances.length) return null;
  const title = intl.formatMessage({
    id: scale
      ? 'assistant.deploy.additionalPlacement'
      : 'assistant.deploy.estimatedPlacement'
  });
  return (
    <Flex vertical gap="small">
      <Typography.Text strong>{title}</Typography.Text>
      <OverlayScroller maxHeight="14rem">
        <Flex vertical gap="small">
          {placement.instances.map(
            ({ role, workers, parallelism, vram }, index) => (
              <Flex vertical key={index} className={styles.tile}>
                <Typography.Text strong>
                  {role ? roleLabel(intl, role) : null} #{index + 1}
                </Typography.Text>
                {workers.map(({ worker_name, gpu_type, gpu_indexes }) => (
                  <Typography.Text
                    key={JSON.stringify([worker_name, gpu_type, gpu_indexes])}
                    style={{ overflowWrap: 'anywhere' }}
                  >
                    {worker_name} · {gpu_type ?? 'GPU'} [
                    {gpu_indexes.join(', ')}]
                  </Typography.Text>
                ))}
                <ActionMetadata
                  items={[
                    ...Object.entries(parallelism ?? {}).map(
                      ([key, value]) => `${key.toUpperCase()} ${value}`
                    ),
                    `${(vram / 1024 ** 3).toLocaleString(intl.locale, { maximumFractionDigits: 2 })} GiB`
                  ]}
                />
              </Flex>
            )
          )}
        </Flex>
      </OverlayScroller>
    </Flex>
  );
}

export function ActionPlacement({
  config,
  source,
  newDeployment = false
}: {
  config: Record<string, unknown>;
  source?: string | null;
  newDeployment?: boolean;
}) {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });
  const {
    cluster_id: cluster,
    backend,
    backend_version: version,
    replicas
  } = config;
  const multiRole = actionRoles(config.roles).length > 0;
  const gpu = summarizeGpu(config, intl);
  const showMode =
    newDeployment ||
    Boolean(config.disaggregation) ||
    multiRole ||
    typeof backend === 'string';
  const mode =
    showMode &&
    t(
      config.disaggregation
        ? 'models.form.pd.shape.pd'
        : multiRole
          ? 'assistant.deploy.multiRole'
          : 'models.form.pd.shape.mono'
    );
  const standalone = [];
  if (newDeployment && typeof replicas === 'number') {
    standalone.push({
      key: 'replicas',
      label: t('models.form.replicas'),
      value: String(replicas)
    });
  }
  if (gpu)
    standalone.push({
      key: 'gpu',
      label: t('models.form.gpuselector'),
      value: gpu
    });
  return (
    <>
      <ActionMetadata
        items={[
          source,
          typeof cluster === 'number' && <ActionCluster id={cluster} />,
          typeof backend === 'string' &&
            [backend, typeof version === 'string' && version]
              .filter(Boolean)
              .join(' '),
          mode
        ]}
      />
      {multiRole ? (
        <ActionRoles config={config} />
      ) : (
        <ActionFacts items={standalone} />
      )}
    </>
  );
}

export function ModelActionSummary({
  action,
  active
}: {
  action: ModelAction;
  active: boolean;
}) {
  const intl = useIntl();
  const tenant = modelTenantKey();
  const [model, setModel] = useState<{
    tenant: string;
    id: number;
    config: Record<string, unknown>;
  }>();
  const { model_id: id, model_name: name } = action;
  const deleting = action.type === 'delete_model';
  const version = deleting ? undefined : action.expected_updated_at;
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    void queryModelDetail(id, {
      signal: controller.signal,
      skipErrorHandler: true
    })
      .then((config) => {
        if (
          config.id === id &&
          config.name === name &&
          (!version || config.updated_at === version) &&
          !controller.signal.aborted &&
          modelTenantKey() === tenant
        ) {
          setModel({ tenant, id, config });
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [active, id, name, tenant, version]);

  const current =
    model?.id === id && model.tenant === tenant ? model.config : undefined;
  const config = deleting
    ? current
    : { ...current, ...action.before, ...action.after };
  if (!config) return null;
  return (
    <>
      <ActionPlacement config={config} source={modelSource(config)} />
      {deleting && (
        <ActionMetadata
          items={[
            [
              intl.formatMessage({ id: 'models.form.replicas' }),
              config.replicas
            ].join(' '),
            [
              intl.formatMessage({ id: 'assistant.action.ready' }),
              config.ready_replicas
            ].join(' ')
          ]}
        />
      )}
    </>
  );
}

export function modelSource(config: Record<string, unknown>) {
  return [
    config.huggingface_repo_id,
    config.model_scope_model_id,
    config.ollama_library_model_name,
    config.local_path
  ].find(
    (value): value is string => typeof value === 'string' && Boolean(value)
  );
}
