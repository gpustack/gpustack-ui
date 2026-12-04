import { backendDisplayName } from '@/pages/backends/config/backend-kind';
import { useIntl } from '@umijs/max';
import { Badge, Button, Flex, Modal, Typography } from 'antd';
import type { ReactNode } from 'react';
import type {
  PDDeploymentResolution,
  PDResolutionReason,
  PDResolvedPlan,
  PDResolvedRole
} from '../apis/pd-deployments';
import { RoleLabelMap, RoleOrder } from '../config';

const summaryLimit = 3;
const statusStyle = {
  satisfied: 'success',
  mismatch: 'error'
} as const;
const wrapText = { minWidth: 0, overflowWrap: 'anywhere' } as const;

const inlineAdvisoryCodes = new Set([
  'image_input_unconfirmed',
  'image_input_unsupported',
  'router_declared_version_mismatch',
  'router_compatibility_unverified'
]);

export const isInlinePDAdvisory = ({ code }: PDResolutionReason) =>
  inlineAdvisoryCodes.has(code);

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

export function differingChecks(
  candidate: Map<string, GroupedReason>,
  selected: Map<string, GroupedReason>
) {
  return new Map(
    Array.from(candidate).filter(([key, { roles }]) => {
      const selectedRoles = selected.get(key)?.roles;
      return (
        roles.size !== selectedRoles?.size ||
        Array.from(roles).some((role) => !selectedRoles.has(role))
      );
    })
  );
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
        platform: role.artifact?.platform,
        bundled: ['engine', 'runner'].includes(role.image_source ?? ''),
        program: [backend, version].filter(Boolean).join(' '),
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
  roleLabel
}: {
  reasons: Map<string, GroupedReason>;
  roleLabel: (name: string) => string;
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
        const scope = [
          !roles.has(null) &&
            Array.from(roles, (name) => roleLabel(name!)).join(', '),
          setting && !message.includes(setting) && setting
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

interface Props {
  resolution: PDDeploymentResolution;
  detailsOpen: boolean;
  onDetailsOpenChange: (open: boolean) => void;
}

export default function PDPreviewResult({
  resolution,
  detailsOpen,
  onDetailsOpenChange
}: Props) {
  const intl = useIntl();
  const label = (key: string) =>
    intl.formatMessage({ id: `models.form.pd.preview.${key}` });
  const revisionLabel = (revision: number) =>
    intl.formatMessage(
      { id: 'models.revisions.pd.recipeRevision' },
      { revision }
    );
  const roleLabel = (name: string) => {
    const id = RoleLabelMap[normalizedRole(name) as keyof typeof RoleLabelMap];
    return id ? intl.formatMessage({ id }) : name;
  };
  const routerLabel = (name?: string | null) =>
    name ? backendDisplayName(name, 'router') : undefined;
  const displayChecks = (reasons: PDResolutionReason[]) =>
    groupReasons(
      reasons.map((reason) =>
        reason.code === 'image_input_unsupported'
          ? { ...reason, message: label('epdImageUnsupported') }
          : reason
      )
    );

  const { plan, candidates, status } = resolution;
  const chosen = plan
    ? candidates.find(
        ({ router, recipe_revision }) =>
          router === plan.router && recipe_revision === plan.recipe_revision
      )
    : (candidates.find((candidate) => candidate.status === status) ??
      candidates[0]);
  const reasons = resolution.reasons.length
    ? resolution.reasons
    : (chosen?.reasons ?? []);
  const checks = displayChecks(reasons);
  const inlineChecks =
    status === 'mismatch'
      ? checks
      : displayChecks(reasons.filter(isInlinePDAdvisory));
  const alternatives = candidates
    .filter((candidate) => candidate !== chosen)
    .map((candidate) => {
      const candidateChecks = displayChecks(candidate.reasons);
      const differences = differingChecks(candidateChecks, checks);
      return {
        candidate,
        differences,
        sameChecks:
          checks.size > 0 &&
          candidateChecks.size === checks.size &&
          differences.size === 0
      };
    });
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
  const relatedTests = resolution.related_verifications ?? [];
  const hasDetails =
    !!plan ||
    checks.size > 0 ||
    alternatives.length > 0 ||
    relatedTests.length > 0;
  const revision = plan?.recipe_revision ?? chosen?.recipe_revision;
  const startup = plan && getStartupDetails(plan);
  const unknown = intl.formatMessage({ id: 'common.action.none' });

  return (
    <>
      <Flex
        vertical
        gap={8}
        style={{
          border: '1px solid var(--ant-color-border)',
          borderRadius: 'var(--ant-border-radius-lg)',
          background: 'var(--ant-color-bg-container)',
          padding: 'var(--ant-padding-sm)'
        }}
      >
        <Flex gap={8} align="center" justify="space-between" wrap>
          <Flex gap="small" align="center" wrap role="status" style={wrapText}>
            {status !== 'needs_confirmation' && (
              <Badge
                status={statusStyle[status]}
                text={<Typography.Text strong>{label(status)}</Typography.Text>}
              />
            )}
            {revision != null && (
              <Typography.Text type="secondary">
                {revisionLabel(revision)}
              </Typography.Text>
            )}
            {!plan && chosen?.router && (
              <Typography.Text type="secondary" style={wrapText}>
                {routerLabel(chosen.router)}
              </Typography.Text>
            )}
          </Flex>
          {hasDetails && (
            <Button
              type="link"
              size="small"
              onClick={() => onDetailsOpenChange(true)}
            >
              {intl.formatMessage({ id: 'common.button.detail' })}
            </Button>
          )}
        </Flex>
        {runtimeSummary.size > 0 && (
          <Flex
            component="dl"
            aria-label={label('runtime')}
            gap="4px 12px"
            wrap
            style={{
              margin: 0,
              fontSize: 'var(--ant-font-size-sm)'
            }}
          >
            {Array.from(runtimeSummary, ([key, { names, program }]) => (
              <Flex key={key} gap={6} align="baseline" wrap style={wrapText}>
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
          <Flex vertical gap={4}>
            <Typography.Text strong>{label('checks')}</Typography.Text>
            <CheckList
              reasons={new Map(Array.from(inlineChecks).slice(0, summaryLimit))}
              roleLabel={roleLabel}
            />
          </Flex>
        )}
      </Flex>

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
                },
                {
                  key: 'revision',
                  label: label('revision'),
                  value: revision
                }
              ]}
            />
          )}
          {checks.size > 0 && (
            <Flex vertical gap={4}>
              <Typography.Text strong>{label('checks')}</Typography.Text>
              <CheckList reasons={checks} roleLabel={roleLabel} />
            </Flex>
          )}
          {runtimes.length > 0 && (
            <Flex vertical gap="small">
              <Typography.Text strong>{label('runtime')}</Typography.Text>
              <PlanRows
                label={label('runtime')}
                rows={runtimes.map(
                  ({ name, image, platform, bundled, program }) => ({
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
                        {(platform || bundled) && (
                          <Flex gap="small" wrap>
                            {platform && (
                              <Typography.Text
                                type="secondary"
                                style={wrapText}
                              >
                                {platform}
                              </Typography.Text>
                            )}
                            {bundled && (
                              <Typography.Text type="secondary">
                                {intl.formatMessage({
                                  id: 'models.form.pd.runnerImage'
                                })}
                              </Typography.Text>
                            )}
                          </Flex>
                        )}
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
          {alternatives.length > 0 && (
            <Flex vertical gap={8}>
              <Typography.Text strong>{label('alternatives')}</Typography.Text>
              {alternatives.map(({ candidate, differences, sameChecks }) => (
                <Flex
                  key={`${candidate.router}-${candidate.recipe_revision}`}
                  vertical
                  gap={4}
                >
                  <Typography.Text>
                    {[
                      routerLabel(candidate.router),
                      revisionLabel(candidate.recipe_revision),
                      label(candidate.status)
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Typography.Text>
                  {sameChecks ? (
                    <Typography.Text type="secondary">
                      {label('sameChecks')}
                    </Typography.Text>
                  ) : (
                    <CheckList reasons={differences} roleLabel={roleLabel} />
                  )}
                </Flex>
              ))}
            </Flex>
          )}
          {plan && relatedTests.length === 0 && (
            <Typography.Text type="secondary">
              {label('noRelatedTests')}
            </Typography.Text>
          )}
          {relatedTests.length > 0 && (
            <Flex vertical gap={8}>
              <Typography.Text strong>{label('relatedTests')}</Typography.Text>
              {relatedTests.map((test, index) => (
                <Flex
                  key={`${test.recipe_revision}-${test.platform}-${test.model}-${index}`}
                  vertical
                  gap={4}
                >
                  <Typography.Text
                    type="secondary"
                    style={{ overflowWrap: 'anywhere' }}
                  >
                    {[
                      test.recipe_revision != null &&
                        revisionLabel(test.recipe_revision),
                      test.platform,
                      test.model,
                      test.outcome === 'failed' && label('relatedTestFailed')
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Typography.Text>
                  {test.results.length > 0 && (
                    <ul
                      style={{
                        margin: 0,
                        paddingInlineStart: 18,
                        overflowWrap: 'anywhere'
                      }}
                    >
                      {[...new Set(test.results)].map((result) => (
                        <li key={result}>{result}</li>
                      ))}
                    </ul>
                  )}
                </Flex>
              ))}
            </Flex>
          )}
        </Flex>
      </Modal>
    </>
  );
}
