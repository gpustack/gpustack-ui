import { icons, StatusDot, TextAttribute, ThemeTag } from '@gpustack/core-ui';
import { Link, useIntl } from '@umijs/max';
import { Button, Flex, Popover, Typography } from 'antd';
import { summaries } from '../../../model-routes/apis/observations';
import {
  TargetStatus,
  TargetStatusValueMap
} from '../../../model-routes/config';
import { useObservation } from '../../../model-routes/hooks/use-observation';
import { observedState } from '../../../model-routes/services/observations';
import {
  formatAccessPolicy,
  normalizeAccessPolicy
} from '../../utils/model-routes';
import type { ModelRouteSummary } from '../services/header-metadata';

const statusDotStyles = {
  root: { lineHeight: 'var(--ant-line-height)' },
  text: { whiteSpace: 'normal', overflowWrap: 'anywhere' }
} as const;

const policyTagStyles = {
  icon: {
    color: 'var(--ant-color-text-secondary)',
    flexShrink: 0
  },
  content: { minWidth: 0 }
} as const;

const policyTagStyle = {
  gap: 'var(--ant-margin-xxs)',
  height: 'auto',
  maxWidth: '100%',
  whiteSpace: 'normal',
  overflowWrap: 'anywhere',
  textAlign: 'end'
} as const;

const PolicyTag = ({ label }: { label: string }) => (
  <ThemeTag
    icon={<span aria-hidden>{icons.Permission}</span>}
    styles={policyTagStyles}
    style={policyTagStyle}
  >
    {label}
  </ThemeTag>
);

function RouteRole({ route }: { route: ModelRouteSummary }) {
  const intl = useIntl();
  return (
    <TextAttribute>
      {[
        route.has_primary_target &&
          intl.formatMessage({ id: 'routes.observe.primary' }),
        route.has_backup_target &&
          intl.formatMessage({ id: 'routes.observe.backup' })
      ]
        .filter(Boolean)
        .join(' / ')}
    </TextAttribute>
  );
}

const RouteListPopoverContent = ({
  routes
}: {
  routes: ModelRouteSummary[];
}) => {
  const intl = useIntl();
  const ids = routes.map((r) => r.route_id);
  const { data, error } = useObservation(
    ids.join(','),
    (signal) => summaries(ids, signal, false),
    0
  );
  const t = (key: string) =>
    intl.formatMessage({ id: `modelMonitoring.${key}` });

  return (
    <Flex vertical gap={8} style={{ minWidth: 260, maxWidth: 380 }}>
      <Flex align="center" justify="space-between" gap={16}>
        <Typography.Text strong>{t('modelRoutes')}</Typography.Text>
        <Link to="/gateway/routes">{t('manageRoutes')}</Link>
      </Flex>
      <Flex vertical gap={6} style={{ maxHeight: 320, overflowY: 'auto' }}>
        {routes.map((route) => {
          const status =
            TargetStatus[route.state] ||
            TargetStatus[TargetStatusValueMap.Unavailable];
          const ob = data?.get(route.route_id);
          const policyLabel = formatAccessPolicy(route.access_policy, intl);
          return (
            <Flex
              key={route.route_id}
              align="center"
              justify="space-between"
              gap={12}
            >
              <Flex
                align="center"
                gap={4}
                wrap
                style={{ minWidth: 0, flex: 1 }}
              >
                <Link
                  to={`/gateway/routes?route_id=${route.route_id}&tab=impact`}
                >
                  <StatusDot
                    statusValue={{ status, text: route.route_name }}
                    styles={statusDotStyles}
                  />
                </Link>
                <RouteRole route={route} />
                {ob && !error && (
                  <Typography.Text type="secondary">
                    {intl.formatMessage({
                      id: 'routes.observe.' + observedState(ob)
                    })}
                  </Typography.Text>
                )}
                {route.is_lora && (
                  <TextAttribute>{t('loraRoute')}</TextAttribute>
                )}
              </Flex>
              <Flex align="center" style={{ flexShrink: 0 }}>
                {policyLabel ? (
                  <PolicyTag label={policyLabel} />
                ) : (
                  <Typography.Text type="secondary">—</Typography.Text>
                )}
              </Flex>
            </Flex>
          );
        })}
      </Flex>
    </Flex>
  );
};

export const ModelRouteField = ({
  routes,
  loaded,
  loading
}: {
  routes: ModelRouteSummary[];
  loaded: boolean;
  loading: boolean;
}) => {
  const intl = useIntl();
  if (routes.length === 0) {
    if (!loaded || loading) return '—';
    return (
      <StatusDot
        statusValue={{
          status: TargetStatus[TargetStatusValueMap.Unavailable],
          text: intl.formatMessage({
            id: 'modelMonitoring.metadataUnavailable'
          })
        }}
        styles={statusDotStyles}
      />
    );
  }
  const primary = routes[0];
  const primaryStatus =
    TargetStatus[primary.state] ||
    TargetStatus[TargetStatusValueMap.Unavailable];
  const primaryDot = (
    <Link to={`/gateway/routes?route_id=${primary.route_id}&tab=impact`}>
      <Flex align="center" gap="small">
        <StatusDot
          statusValue={{ status: primaryStatus, text: primary.route_name }}
          styles={statusDotStyles}
        />
        <RouteRole route={primary} />
      </Flex>
    </Link>
  );
  if (routes.length === 1) return primaryDot;
  return (
    <Flex align="center" justify="flex-end" gap={6} wrap>
      {primaryDot}
      <Popover
        trigger={['hover', 'click']}
        placement="bottomRight"
        destroyOnHidden
        content={<RouteListPopoverContent routes={routes} />}
      >
        <Button
          type="link"
          size="small"
          aria-label={intl.formatMessage(
            { id: 'modelMonitoring.viewAllRoutes' },
            { count: routes.length }
          )}
          style={{ paddingInline: 0, height: 'auto' }}
        >
          +{routes.length - 1}
        </Button>
      </Popover>
    </Flex>
  );
};

export const AccessPolicyField = ({
  routes
}: {
  routes: ModelRouteSummary[];
}) => {
  const intl = useIntl();
  const knownPolicies = routes
    .map((route) => normalizeAccessPolicy(route.access_policy))
    .filter((policy): policy is string => Boolean(policy));

  if (knownPolicies.length === 0) return '—';

  const distinctPolicies = [...new Set(knownPolicies)];
  const primaryPolicy = normalizeAccessPolicy(routes[0]?.access_policy);
  const primaryLabel = primaryPolicy
    ? formatAccessPolicy(primaryPolicy, intl)
    : null;
  const hasUnknown = knownPolicies.length < routes.length;
  const hasMixed = distinctPolicies.length > 1 || hasUnknown;

  if (!hasMixed && primaryLabel) {
    return <PolicyTag label={primaryLabel} />;
  }

  const extraCount = routes.length - 1;

  return (
    <Flex align="center" justify="flex-end" gap={6} wrap>
      {primaryLabel ? (
        <PolicyTag label={primaryLabel} />
      ) : (
        <Typography.Text type="secondary">—</Typography.Text>
      )}
      {extraCount > 0 && (
        <Popover
          trigger={['hover', 'click']}
          placement="bottomRight"
          content={<RouteListPopoverContent routes={routes} />}
        >
          <Button
            type="link"
            size="small"
            aria-label={intl.formatMessage(
              { id: 'modelMonitoring.viewAllRoutes' },
              { count: routes.length }
            )}
            style={{ paddingInline: 0, height: 'auto' }}
          >
            +{extraCount}
          </Button>
        </Popover>
      )}
    </Flex>
  );
};
