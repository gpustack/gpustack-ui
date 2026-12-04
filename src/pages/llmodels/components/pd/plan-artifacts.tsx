import { useIntl } from '@umijs/max';
import { Flex, Typography } from 'antd';
import type { ReactNode } from 'react';
import type { PDPlanSummary } from '../../config/types';

export default function PDPlanArtifacts({
  title,
  plan
}: {
  title: ReactNode;
  plan?: PDPlanSummary | null;
}) {
  const intl = useIntl();
  return (
    <Flex vertical gap={4} style={{ minWidth: 0 }}>
      <Typography.Text strong>{title}</Typography.Text>
      {plan ? (
        <>
          <Typography.Text>
            {[
              plan.mode,
              plan.topology.toUpperCase(),
              plan.router,
              intl.formatMessage(
                { id: 'models.revisions.pd.recipeRevision' },
                { revision: plan.recipe_revision }
              )
            ]
              .filter(Boolean)
              .join(' · ')}
          </Typography.Text>
          {Array.isArray(plan.features) && (
            <Flex gap={4} wrap>
              <Typography.Text type="secondary">
                {intl.formatMessage({ id: 'models.revisions.pd.features' })}
              </Typography.Text>
              <Typography.Text style={{ overflowWrap: 'anywhere' }}>
                {plan.features.length
                  ? plan.features
                      .map((feature) =>
                        feature === 'kv_event_routing'
                          ? intl.formatMessage({
                              id: 'models.form.pd.preview.kvEvents'
                            })
                          : feature
                      )
                      .join(' · ')
                  : intl.formatMessage({ id: 'common.options.none' })}
              </Typography.Text>
            </Flex>
          )}
          {Object.entries(plan.roles).map(([name, role]) => (
            <Flex
              key={name}
              vertical
              gap={2}
              style={{ overflowWrap: 'anywhere' }}
            >
              <Typography.Text strong>
                {[name, role.backend, role.backend_version]
                  .filter(Boolean)
                  .join(' · ')}
              </Typography.Text>
              <Typography.Text type="secondary">
                {[role.image_name, role.platform].filter(Boolean).join(' · ') ||
                  '—'}
              </Typography.Text>
              {role.image_source && (
                <Typography.Text type="secondary">
                  {intl.formatMessage(
                    { id: 'models.revisions.pd.imageSource' },
                    { source: role.image_source }
                  )}
                </Typography.Text>
              )}
              {role.manifest_digest && (
                <Typography.Text code copyable={{ text: role.manifest_digest }}>
                  {role.manifest_digest}
                </Typography.Text>
              )}
            </Flex>
          ))}
        </>
      ) : (
        <Typography.Text type="secondary">
          {intl.formatMessage({ id: 'models.revisions.pd.noRecordedPlan' })}
        </Typography.Text>
      )}
    </Flex>
  );
}
