import { ThemeTag } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex, Typography } from 'antd';
import type { ReactNode } from 'react';
import { RoleLabelMap, RoleOrder } from '../../config';
import type { PDPlanSummary } from '../../config/types';

type IntlLike = {
  formatMessage: (descriptor: { id: string }) => string;
};

const IMAGE_SOURCE_LABEL_KEYS: Record<string, string> = {
  runner: 'models.form.pd.imageSource.runner',
  role_catalog: 'models.form.pd.imageSource.roleCatalog',
  standalone: 'models.form.pd.imageSource.standalone',
  backend_version: 'models.form.pd.imageSource.backendVersion',
  backend_default: 'models.form.pd.imageSource.backendDefault',
  custom: 'models.form.pd.imageSource.custom',
  motor_catalog: 'models.form.pd.imageSource.motorCatalog'
};

const formatRoleName = (intl: IntlLike, name: string) => {
  const key = RoleLabelMap[name.toLowerCase() as keyof typeof RoleLabelMap];
  return key ? intl.formatMessage({ id: key }) : name;
};

const formatImageSource = (intl: IntlLike, source: string) => {
  const key = IMAGE_SOURCE_LABEL_KEYS[source];
  return key ? intl.formatMessage({ id: key }) : source;
};

const sortRoleEntries = (roles: PDPlanSummary['roles']) =>
  Object.entries(roles).sort(([a], [b]) => {
    const idxA = RoleOrder.indexOf(a.toLowerCase());
    const idxB = RoleOrder.indexOf(b.toLowerCase());
    if (idxA === -1 && idxB === -1) return a.localeCompare(b);
    if (idxA === -1) return 1;
    if (idxB === -1) return -1;
    return idxA - idxB;
  });

export default function PDPlanArtifacts({
  title,
  plan,
  layout = 'compact',
  extra
}: {
  title: ReactNode;
  plan?: PDPlanSummary | null;
  layout?: 'grid' | 'compact';
  extra?: ReactNode;
}) {
  const intl = useIntl();
  const isGrid = layout === 'grid';
  const roleEntries = plan ? sortRoleEntries(plan.roles) : [];

  const featureItems = Array.isArray(plan?.features)
    ? plan.features.map((feature) =>
        feature === 'kv_event_routing'
          ? intl.formatMessage({ id: 'models.form.pd.preview.kvEvents' })
          : feature
      )
    : null;

  return (
    <Flex
      vertical
      gap={isGrid ? 12 : 8}
      style={{ minWidth: 0, width: isGrid ? '100%' : undefined }}
    >
      <Flex
        align="center"
        justify="space-between"
        gap={8}
        wrap
        style={
          isGrid
            ? {
                paddingBottom: 10,
                borderBottom: '1px solid var(--ant-color-border-secondary)'
              }
            : undefined
        }
      >
        <Flex align="center" gap={8} wrap style={{ minWidth: 0 }}>
          {isGrid ? (
            <ThemeTag
              color="processing"
              style={{ marginInlineEnd: 0, fontWeight: 500 }}
            >
              {title}
            </ThemeTag>
          ) : (
            <Typography.Text strong>{title}</Typography.Text>
          )}
          {plan && (
            <>
              <ThemeTag style={{ marginInlineEnd: 0 }}>{plan.mode}</ThemeTag>
              <ThemeTag style={{ marginInlineEnd: 0 }}>
                {plan.topology.toUpperCase()}
              </ThemeTag>
              {plan.router && (
                <Typography.Text style={{ fontSize: 13 }}>
                  {plan.router}
                </Typography.Text>
              )}
            </>
          )}
        </Flex>
        {(featureItems !== null || extra) && (
          <Flex align="center" gap={8} wrap>
            {featureItems !== null && (
              <Flex align="center" gap={4} wrap>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {intl.formatMessage({ id: 'models.revisions.pd.features' })}
                </Typography.Text>
                {featureItems.length > 0 ? (
                  featureItems.map((label) => (
                    <ThemeTag key={label} style={{ marginInlineEnd: 0 }}>
                      {label}
                    </ThemeTag>
                  ))
                ) : (
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {intl.formatMessage({ id: 'common.options.none' })}
                  </Typography.Text>
                )}
              </Flex>
            )}
            {extra}
          </Flex>
        )}
      </Flex>

      {plan ? (
        roleEntries.length > 0 && (
          <div
            data-pd-plan-layout={layout}
            style={{
              display: 'grid',
              gridTemplateColumns: isGrid
                ? 'repeat(auto-fit, minmax(260px, 1fr))'
                : 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: isGrid ? 12 : 8,
              width: '100%'
            }}
          >
            {roleEntries.map(([name, role]) => {
              const program = [role.backend, role.backend_version]
                .filter(Boolean)
                .join(' ');
              return (
                <Flex
                  key={name}
                  vertical
                  justify="space-between"
                  gap={8}
                  style={{
                    minWidth: 0,
                    padding: isGrid ? '12px 14px' : '10px 12px',
                    background: 'var(--ant-color-fill-quaternary)',
                    border: '1px solid var(--ant-color-border-secondary)',
                    borderRadius: 'var(--ant-border-radius-lg)'
                  }}
                >
                  <Flex vertical gap={6} style={{ minWidth: 0 }}>
                    <Typography.Text strong style={{ fontSize: 13 }}>
                      {formatRoleName(intl, name)}
                    </Typography.Text>
                    {program && (
                      <Typography.Text style={{ fontSize: 13 }}>
                        {program}
                      </Typography.Text>
                    )}
                    <div
                      style={{
                        borderTop:
                          '1px solid var(--ant-color-border-secondary)',
                        paddingTop: 6,
                        minWidth: 0
                      }}
                    >
                      {role.image_name ? (
                        <Typography.Text
                          type="secondary"
                          copyable
                          style={{
                            display: 'block',
                            fontFamily: 'var(--ant-font-family-code)',
                            fontSize: 12,
                            overflowWrap: 'anywhere'
                          }}
                        >
                          {role.image_name}
                        </Typography.Text>
                      ) : (
                        <Typography.Text
                          type="secondary"
                          style={{ fontSize: 12 }}
                        >
                          —
                        </Typography.Text>
                      )}
                    </div>
                    {role.manifest_digest && (
                      <Flex
                        align="center"
                        gap={4}
                        style={{ minWidth: 0, maxWidth: '100%' }}
                      >
                        <Typography.Text
                          code
                          copyable={{ text: role.manifest_digest }}
                          ellipsis={{ tooltip: role.manifest_digest }}
                          style={{
                            fontSize: 11,
                            maxWidth: '100%',
                            margin: 0
                          }}
                        >
                          {role.manifest_digest}
                        </Typography.Text>
                      </Flex>
                    )}
                  </Flex>
                  {role.image_source && (
                    <Typography.Text
                      type="secondary"
                      style={{ fontSize: 12, lineHeight: '18px' }}
                    >
                      {intl.formatMessage(
                        { id: 'models.revisions.pd.imageSource' },
                        { source: formatImageSource(intl, role.image_source) }
                      )}
                    </Typography.Text>
                  )}
                </Flex>
              );
            })}
          </div>
        )
      ) : (
        <Typography.Text type="secondary">
          {intl.formatMessage({ id: 'models.revisions.pd.noRecordedPlan' })}
        </Typography.Text>
      )}
    </Flex>
  );
}
