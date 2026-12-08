import { backendDisplayName } from '@/pages/backends/config/backend-kind';
import {
  CheckCircleFilled,
  CloseCircleFilled,
  CloseOutlined,
  ExclamationCircleFilled
} from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Button, Flex, Modal, Typography } from 'antd';
import type { ReactNode } from 'react';
import type {
  PDDeploymentResolution,
  PDResolutionReason,
  PDResolvedPlan,
  PDResolvedRole
} from '../apis/pd-deployments';
import { RoleLabelMap, RoleOrder } from '../config';
import {
  formatPDReasonSetting,
  formatPDResolutionReason,
  getPDAdvisoryMessageKey,
  isInlinePDAdvisory,
  isLowNoisePDMetadata
} from '../utils/pd-resolution-reason';
import LaunchCommandPreview from './roles/launch-command-preview';

export {
  formatPDReasonSetting,
  formatPDResolutionReason,
  getPDAdvisoryMessageKey,
  isInlinePDAdvisory,
  isLowNoisePDMetadata
};

const summaryLimit = 3;
const wrapText = { minWidth: 0, overflowWrap: 'anywhere' } as const;

const commandSources = new Set([
  'role',
  'backend_version',
  'backend_default',
  'recipe',
  'image_entrypoint'
]);

export function getStartupDetails(plan: PDResolvedPlan) {
  const mode = plan.mode_spec;
  const source = plan.roles.router?.command_source;
  const membership = mode?.router?.membership_update;
  const connectors = Object.values(mode?.roles ?? {}).flatMap(
    ({ connector }) =>
      typeof connector?.kv_connector === 'string'
        ? [connector.kv_connector]
        : []
  );
  return {
    connectors: connectors.length
      ? [...new Set(connectors)].join(' · ')
      : mode?.kv_lease?.connector,
    commandSource: source && commandSources.has(source) ? source : undefined,
    membership:
      membership && ['dynamic', 'restart', 'manual'].includes(membership)
        ? membership
        : undefined
  };
}

type GroupedReason = {
  message: string;
  setting: string;
  roles: Set<string | null>;
};

export function groupReasons(reasons: PDResolutionReason[]) {
  const groups = new Map<string, GroupedReason>();
  for (const { message, setting = '', role } of reasons) {
    const key = JSON.stringify([message, setting || '']);
    const group = groups.get(key);
    if (group) {
      group.roles.add(role || null);
    } else {
      groups.set(key, {
        message,
        setting: setting || '',
        roles: new Set([role || null])
      });
    }
  }
  return groups;
}

const normalizedRole = (name: string) =>
  name === 'kv_conductor' ? 'kv-conductor' : name;

function roleRuntimes(roles: Record<string, PDResolvedRole>) {
  const order = (role: string) => {
    const index = RoleOrder.indexOf(normalizedRole(role));
    return index < 0 ? RoleOrder.length : index;
  };
  return Object.entries(roles)
    .sort(([a], [b]) => order(a) - order(b))
    .map(([name, role]) => {
      const backend = backendDisplayName(
        role.backend || '',
        name === 'router' ? 'router' : 'engine'
      );
      const version = role.backend_version;
      return {
        name,
        image: role.image_name || role.artifact?.image_name,
        bundled: ['engine', 'runner'].includes(role.image_source ?? ''),
        program: [backend, version].filter(Boolean).join(' '),
        launchPreview: role.launch_preview,
        summaryKey: JSON.stringify(
          role.backend && version ? [role.backend, version, backend] : [name]
        )
      };
    });
}

function PlanRows({
  label,
  rows
}: {
  label: string;
  rows: { key: string; label: string; value: ReactNode }[];
}) {
  return (
    <Flex
      component="dl"
      aria-label={label}
      vertical
      style={{
        margin: 0,
        border: '1px solid var(--ant-color-border-secondary)',
        borderRadius: 'var(--ant-border-radius)',
        background: 'var(--ant-color-fill-quaternary)'
      }}
    >
      {rows.map((row, index) => (
        <Flex
          key={row.key}
          gap="small"
          align="start"
          style={{
            padding: 'var(--ant-padding-xxs) var(--ant-padding-xs)',
            borderTop:
              index > 0
                ? '1px solid var(--ant-color-border-secondary)'
                : undefined
          }}
        >
          <dt style={{ ...wrapText, flex: '0 1 38%' }}>
            <Typography.Text strong>{row.label}</Typography.Text>
          </dt>
          <dd style={{ ...wrapText, flex: '1 1 0', margin: 0 }}>{row.value}</dd>
        </Flex>
      ))}
    </Flex>
  );
}

function CheckList({
  reasons,
  roleLabel,
  settingLabel
}: {
  reasons: Map<string, GroupedReason>;
  roleLabel: (name: string) => string;
  settingLabel: (setting: string) => string;
}) {
  if (reasons.size === 0) return null;
  return (
    <Flex
      component="ul"
      vertical
      gap="small"
      style={{
        ...wrapText,
        margin: 0,
        paddingInlineStart: 'var(--ant-padding)'
      }}
    >
      {Array.from(reasons, ([key, { message, setting, roles }]) => {
        const formattedSetting = setting ? settingLabel(setting) : '';
        const scope = [
          !roles.has(null) &&
            Array.from(roles, (name) => roleLabel(name!)).join(', '),
          formattedSetting &&
            !message.includes(formattedSetting) &&
            formattedSetting
        ].filter(Boolean);
        return (
          <li key={key}>
            <Flex vertical>
              {scope.length > 0 && (
                <Typography.Text type="secondary">
                  {scope.join(' · ')}
                </Typography.Text>
              )}
              <Typography.Text>{message}</Typography.Text>
            </Flex>
          </li>
        );
      })}
    </Flex>
  );
}

export function getPDPreviewSeverity(
  resolution: PDDeploymentResolution
): 'error' | 'warning' | 'success' {
  const { plan, candidates, status } = resolution;
  const committable =
    !!plan &&
    (resolution.can_commit === true ||
      (status === 'satisfied' && resolution.can_commit !== false));
  const blockedConfirmation = status === 'needs_confirmation' && !committable;
  const blockedMismatch = status === 'mismatch' && !committable;
  const chosen = plan
    ? candidates.find(({ router }) => router === plan.router)
    : (candidates.find((candidate) => candidate.status === status) ??
      candidates[0]);
  const reasons = resolution.reasons.length
    ? resolution.reasons
    : (chosen?.reasons ?? []);
  const nonLowNoiseReasons = reasons.filter(
    (reason) => !isLowNoisePDMetadata(reason)
  );
  const hasInlineChecks =
    status === 'mismatch' || blockedConfirmation
      ? nonLowNoiseReasons.length > 0 || (!committable && reasons.length > 0)
      : reasons.some(isInlinePDAdvisory);

  if (
    status === 'satisfied' ||
    (status === 'needs_confirmation' && committable && !hasInlineChecks)
  ) {
    return 'success';
  }
  return blockedMismatch ? 'error' : 'warning';
}

interface SummaryProps {
  resolution: PDDeploymentResolution;
  onOpenDetails: () => void;
  onClose?: () => void;
  embedded?: boolean;
}

export function PDPreviewSummary({
  resolution,
  onOpenDetails,
  onClose,
  embedded = false
}: SummaryProps) {
  const intl = useIntl();
  const label = (key: string) =>
    intl.formatMessage({ id: `models.form.pd.preview.${key}` });
  const roleLabel = (name: string) => {
    const id = RoleLabelMap[normalizedRole(name) as keyof typeof RoleLabelMap];
    return id ? intl.formatMessage({ id }) : name;
  };
  const routerLabel = (name?: string | null) =>
    name ? backendDisplayName(name, 'router') : undefined;
  const displayChecks = (reasons: PDResolutionReason[]) =>
    groupReasons(
      reasons.map((reason) =>
        formatPDResolutionReason(reason, intl.formatMessage)
      )
    );
  const settingLabel = (setting: string) =>
    formatPDReasonSetting(setting, intl.formatMessage);

  const { plan, candidates, status } = resolution;
  const committable =
    !!plan &&
    (resolution.can_commit === true ||
      (status === 'satisfied' && resolution.can_commit !== false));
  const blockedConfirmation = status === 'needs_confirmation' && !committable;
  const chosen = plan
    ? candidates.find(({ router }) => router === plan.router)
    : (candidates.find((candidate) => candidate.status === status) ??
      candidates[0]);
  const reasons = resolution.reasons.length
    ? resolution.reasons
    : (chosen?.reasons ?? []);
  const checks = displayChecks(reasons);
  const nonLowNoiseReasons = reasons.filter(
    (reason) => !isLowNoisePDMetadata(reason)
  );
  const inlineChecks =
    status === 'mismatch' || blockedConfirmation
      ? nonLowNoiseReasons.length > 0
        ? displayChecks(nonLowNoiseReasons)
        : !committable
          ? checks
          : new Map<string, GroupedReason>()
      : displayChecks(reasons.filter(isInlinePDAdvisory));
  const statusType = getPDPreviewSeverity(resolution);
  const statusIcon =
    statusType === 'error' ? (
      <CloseCircleFilled
        style={{
          color: 'var(--ant-color-error)',
          fontSize: 16,
          lineHeight: '22px',
          flexShrink: 0
        }}
      />
    ) : statusType === 'warning' ? (
      <ExclamationCircleFilled
        style={{
          color: 'var(--ant-color-warning)',
          fontSize: 16,
          lineHeight: '22px',
          flexShrink: 0
        }}
      />
    ) : (
      <CheckCircleFilled
        style={{
          color: 'var(--ant-color-success)',
          fontSize: 16,
          lineHeight: '22px',
          flexShrink: 0
        }}
      />
    );
  const cardColors =
    statusType === 'error'
      ? {
          border: '1px solid var(--ant-color-error-border)',
          background: 'var(--ant-color-error-bg)'
        }
      : statusType === 'warning'
        ? {
            border: '1px solid var(--ant-color-warning-border)',
            background: 'var(--ant-color-warning-bg)'
          }
        : {
            border: '1px solid var(--ant-color-success-border)',
            background: 'var(--ant-color-success-bg)'
          };
  const runtimes = roleRuntimes(plan?.roles ?? {});
  const runtimeSummary = new Map<
    string,
    { names: string[]; program: string }
  >();
  for (const { summaryKey, name, program } of runtimes) {
    const group = runtimeSummary.get(summaryKey);
    if (group) group.names.push(name);
    else runtimeSummary.set(summaryKey, { names: [name], program });
  }
  const hasDetails = !!plan || checks.size > 0;
  const unknown = intl.formatMessage({ id: 'common.action.none' });

  return (
    <Flex
      gap={10}
      align="start"
      role="status"
      data-status={statusType}
      style={
        embedded
          ? undefined
          : {
              ...cardColors,
              borderRadius: 'var(--ant-border-radius-lg)',
              padding: '8px 12px'
            }
      }
    >
      <div style={{ paddingTop: 2 }}>{statusIcon}</div>
      <Flex vertical gap={4} style={{ flex: '1 1 0', minWidth: 0 }}>
        <Flex gap={8} align="center" justify="space-between" wrap>
          <Flex gap="small" align="center" wrap style={wrapText}>
            <Typography.Text strong>{label('title')}</Typography.Text>
            {!plan && chosen?.router && (
              <Typography.Text type="secondary" style={wrapText}>
                {routerLabel(chosen.router)}
              </Typography.Text>
            )}
          </Flex>
          <Flex gap={4} align="center" style={{ flexShrink: 0 }}>
            {hasDetails && (
              <Button
                type="link"
                size="small"
                style={{ paddingInline: 4, height: 22 }}
                onClick={onOpenDetails}
              >
                {intl.formatMessage({ id: 'common.button.detail' })}
              </Button>
            )}
            {onClose && (
              <Button
                type="text"
                size="small"
                icon={<CloseOutlined />}
                aria-label={intl.formatMessage({ id: 'common.button.close' })}
                style={{ width: 22, height: 22, minWidth: 22 }}
                onClick={onClose}
              />
            )}
          </Flex>
        </Flex>
        {runtimeSummary.size > 0 && (
          <Flex
            component="dl"
            aria-label={label('runtime')}
            gap="2px 12px"
            wrap
            style={{
              margin: 0,
              fontSize: 'var(--font-size-small, 12px)'
            }}
          >
            {Array.from(runtimeSummary, ([key, { names, program }]) => (
              <Flex key={key} gap={4} align="baseline" wrap style={wrapText}>
                <dt
                  style={{
                    ...wrapText,
                    color: 'var(--ant-color-text-secondary)'
                  }}
                >
                  {names.map(roleLabel).join(' / ')}
                </dt>
                <dd style={{ ...wrapText, margin: 0 }}>{program || unknown}</dd>
              </Flex>
            ))}
          </Flex>
        )}
        {inlineChecks.size > 0 && (
          <Flex
            vertical
            gap={2}
            style={{ fontSize: 'var(--font-size-small, 12px)' }}
          >
            {Array.from(inlineChecks)
              .slice(0, summaryLimit)
              .map(([key, { message, setting, roles }]) => {
                const formattedSetting = setting ? settingLabel(setting) : '';
                const scope = [
                  !roles.has(null) &&
                    Array.from(roles, (name) => roleLabel(name!)).join(', '),
                  formattedSetting &&
                    !message.includes(formattedSetting) &&
                    formattedSetting
                ]
                  .filter(Boolean)
                  .join(' · ');
                return (
                  <Typography.Text key={key} style={wrapText}>
                    {scope ? `${scope}: ${message}` : message}
                  </Typography.Text>
                );
              })}
          </Flex>
        )}
      </Flex>
    </Flex>
  );
}

interface Props {
  resolution: PDDeploymentResolution;
  detailsOpen: boolean;
  onDetailsOpenChange: (open: boolean) => void;
  onClose?: () => void;
  modalOnly?: boolean;
}

export default function PDPreviewResult({
  resolution,
  detailsOpen,
  onDetailsOpenChange,
  onClose,
  modalOnly = false
}: Props) {
  const intl = useIntl();
  const label = (key: string) =>
    intl.formatMessage({ id: `models.form.pd.preview.${key}` });
  const roleLabel = (name: string) => {
    const id = RoleLabelMap[normalizedRole(name) as keyof typeof RoleLabelMap];
    return id ? intl.formatMessage({ id }) : name;
  };
  const displayChecks = (reasons: PDResolutionReason[]) =>
    groupReasons(
      reasons.map((reason) =>
        formatPDResolutionReason(reason, intl.formatMessage)
      )
    );
  const settingLabel = (setting: string) =>
    formatPDReasonSetting(setting, intl.formatMessage);

  const { plan, candidates, status } = resolution;
  const chosen = plan
    ? candidates.find(({ router }) => router === plan.router)
    : (candidates.find((candidate) => candidate.status === status) ??
      candidates[0]);
  const reasons = resolution.reasons.length
    ? resolution.reasons
    : (chosen?.reasons ?? []);
  const checks = displayChecks(reasons);
  const runtimes = roleRuntimes(plan?.roles ?? {});
  const startup = plan && getStartupDetails(plan);
  const unknown = intl.formatMessage({ id: 'common.action.none' });

  return (
    <>
      {!modalOnly && (
        <PDPreviewSummary
          resolution={resolution}
          onOpenDetails={() => onDetailsOpenChange(true)}
          onClose={onClose}
        />
      )}

      <Modal
        title={label('detailsTitle')}
        width={640}
        centered
        open={detailsOpen}
        styles={{ body: { maxHeight: 'min(68vh, 680px)', overflowY: 'auto' } }}
        destroyOnHidden
        onCancel={() => onDetailsOpenChange(false)}
        footer={
          <Button onClick={() => onDetailsOpenChange(false)}>
            {intl.formatMessage({ id: 'common.button.close' })}
          </Button>
        }
      >
        <Flex vertical gap={16}>
          {plan && (
            <PlanRows
              label={label('detailsTitle')}
              rows={[
                {
                  key: 'transport',
                  label: intl.formatMessage({ id: 'models.form.pd.mode' }),
                  value: plan.mode
                },
                {
                  key: 'topology',
                  label: label('topology'),
                  value: plan.topology === 'epd' ? 'E/P/D' : 'P/D'
                }
              ]}
            />
          )}
          {checks.size > 0 && (
            <Flex vertical gap={4}>
              <Typography.Text strong>{label('checks')}</Typography.Text>
              <CheckList
                reasons={checks}
                roleLabel={roleLabel}
                settingLabel={settingLabel}
              />
            </Flex>
          )}
          {runtimes.length > 0 && (
            <Flex vertical gap="small">
              <Typography.Text strong>{label('runtime')}</Typography.Text>
              <PlanRows
                label={label('runtime')}
                rows={runtimes.map(
                  ({ name, image, bundled, program, launchPreview }) => ({
                    key: name,
                    label: roleLabel(name),
                    value: (
                      <Flex vertical gap={4}>
                        <Typography.Text>{program || unknown}</Typography.Text>
                        {image && (
                          <Typography.Text
                            copyable={{ text: image }}
                            type="secondary"
                            style={wrapText}
                          >
                            {image}
                          </Typography.Text>
                        )}
                        {bundled && (
                          <Typography.Text type="secondary">
                            {intl.formatMessage({
                              id: 'models.form.pd.runnerImage'
                            })}
                          </Typography.Text>
                        )}
                        {launchPreview?.length ? (
                          <LaunchCommandPreview
                            tokens={launchPreview}
                            compact
                          />
                        ) : null}
                      </Flex>
                    )
                  })
                )}
              />
            </Flex>
          )}
          {startup && (
            <Flex vertical gap="small">
              <Typography.Text strong>{label('startup')}</Typography.Text>
              <PlanRows
                label={label('startup')}
                rows={[
                  {
                    key: 'connector',
                    label: label('recipeConnector'),
                    value: startup.connectors || unknown
                  },
                  {
                    key: 'command',
                    label: label('routerCommandSource'),
                    value: startup.commandSource
                      ? label(`source.${startup.commandSource}`)
                      : unknown
                  },
                  {
                    key: 'membership',
                    label: label('recipeMembership'),
                    value: startup.membership
                      ? label(`membership.${startup.membership}`)
                      : unknown
                  }
                ]}
              />
            </Flex>
          )}
        </Flex>
      </Modal>
    </>
  );
}
