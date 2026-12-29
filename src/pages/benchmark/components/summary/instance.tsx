import { roleLabel } from '@/pages/llmodels/components/pd/role-status';
import { AutoTooltip, TextAttribute } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Descriptions, Flex } from 'antd';
import React, { useMemo } from 'react';
import { useDetailContext } from '../../config/detail-context';
import { engineMember } from '../../utils/snapshot';
import DeploymentMembers from './deployment-members';
import LaunchConfig, {
  envEntries,
  renderLaunchEnv,
  renderLaunchParameter
} from './launch-config';

const launchSectionStyles = {
  label: {
    color: 'var(--ant-color-text-heading)',
    fontWeight: 'var(--ant-font-weight-strong)'
  }
};

const monoStyle = { fontFamily: 'var(--ant-font-family-code)' };

const Instance: React.FC = () => {
  const intl = useIntl();
  const { detailData } = useDetailContext();

  const items = useMemo(() => {
    const { snapshot } = detailData;
    const instanceData = engineMember(snapshot);
    // Present only for a run that went through a route, and it is the fact
    // that names what was measured — a route's targets and weights can be
    // edited, so "which route" is part of what the numbers mean.
    const routeName = snapshot?.route_name;
    const specDigest = snapshot?.spec_digest;
    const endpointRole = (
      Object.values(snapshot?.instances || {}) as any[]
    ).find((member) => member?.name === detailData?.model_instance_name)?.role;
    const targetModeLabel =
      detailData.target_mode === 'route'
        ? 'benchmark.form.targetMode.route'
        : endpointRole === 'router'
          ? 'benchmark.detail.targetMode.router'
          : 'benchmark.form.targetMode.instance';
    return [
      {
        key: '1',
        label: intl.formatMessage({ id: 'benchmark.detail.modelName' }),
        children: (
          <AutoTooltip ghost>{detailData?.model_name || '-'}</AutoTooltip>
        )
      },
      {
        key: '2',
        label: intl.formatMessage({ id: 'benchmark.detail.instanceName' }),
        children: (
          <Flex align="center" gap={4}>
            <AutoTooltip ghost>
              {detailData?.model_instance_name || '-'}
            </AutoTooltip>
            {/* Which member the load was actually sent to. For a group that is
                the router, and saying so is what keeps the row from reading as
                "we benchmarked one arbitrary member of three". */}
            {endpointRole && (
              <TextAttribute>{roleLabel(intl, endpointRole)}</TextAttribute>
            )}
          </Flex>
        )
      },

      {
        // What was measured, which decides whether two reports can be
        // compared at all: an engine straight at its port, or the deployment
        // through the route clients call (every replica of a plain model).
        key: '4',
        label: intl.formatMessage({ id: 'benchmark.form.targetMode' }),
        children: (
          <AutoTooltip ghost>
            {routeName
              ? intl.formatMessage(
                  { id: 'benchmark.detail.targetMode.route' },
                  { route: routeName }
                )
              : intl.formatMessage({ id: targetModeLabel })}
          </AutoTooltip>
        )
      },
      {
        key: '5',
        label: intl.formatMessage({ id: 'models.form.backend' }),
        children: `${instanceData?.backend || '-'} ${
          instanceData?.backend_version
            ? `(${instanceData?.backend_version})`
            : ''
        }`
      },
      {
        key: '6',
        label: intl.formatMessage({ id: 'benchmark.detail.modelFile' }),
        children: (
          <AutoTooltip ghost>
            {instanceData?.resolved_path ? (
              <span style={monoStyle}>{instanceData.resolved_path}</span>
            ) : (
              '-'
            )}
          </AutoTooltip>
        )
      },
      {
        // Which generation of the spec produced these numbers. Shown short
        // because nobody reads a hash — what it answers is "are these two
        // reports about the same configuration", and the full value is one
        // hover away for when that answer has to be exact.
        key: '7',
        label: intl.formatMessage({ id: 'benchmark.detail.specDigest' }),
        children: specDigest ? (
          <AutoTooltip ghost title={specDigest}>
            <span style={monoStyle}>{specDigest.slice(0, 12)}</span>
          </AutoTooltip>
        ) : (
          '-'
        )
      }
    ];
  }, [detailData]);

  const paramsItems = useMemo(() => {
    const { snapshot } = detailData;
    const instanceData = engineMember(snapshot);

    const singleMember = Object.keys(snapshot?.instances || {}).length === 1;
    const injectedParameters = singleMember
      ? instanceData?.injected_backend_parameters || []
      : [];
    const injectedEnv = envEntries(
      singleMember ? instanceData?.injected_env : null
    );

    return [
      {
        key: '1',
        label: intl.formatMessage({
          id: 'models.form.backend_parameters'
        }),
        styles: injectedParameters.length ? launchSectionStyles : undefined,
        children: (
          <LaunchConfig
            configured={instanceData?.backend_parameters || []}
            injected={injectedParameters}
            layout="summary"
            listStyle={{
              backgroundColor: 'var(--ant-color-fill-quaternary)',
              padding: '4px 6px',
              borderRadius: '2px'
            }}
            render={renderLaunchParameter}
          />
        )
      },
      {
        key: '3',
        label: intl.formatMessage({ id: 'benchmark.detail.kvCache' }),
        children: (
          <Flex gap={8} wrap="wrap">
            {instanceData?.extended_kv_cache?.enabled ? (
              <>
                {instanceData?.extended_kv_cache?.mode === 'shared' && (
                  <span className="flex-center">
                    <span>
                      {intl.formatMessage({
                        id: 'benchmark.detail.cacheService'
                      })}
                      :
                    </span>
                    <span>
                      {instanceData?.cache_service_name ||
                        `#${instanceData?.extended_kv_cache?.cache_service_id}`}
                    </span>
                  </span>
                )}
                {instanceData?.extended_kv_cache?.ram_ratio && (
                  <span className="flex-center">
                    <span>
                      {intl.formatMessage({ id: 'models.form.ramRatio' })}:
                    </span>
                    <span>{instanceData?.extended_kv_cache?.ram_ratio}</span>
                  </span>
                )}

                {instanceData?.extended_kv_cache?.ram_size && (
                  <span className="flex-center">
                    <span>
                      {intl.formatMessage({ id: 'models.form.ramSize' })}:
                    </span>
                    <span>{instanceData?.extended_kv_cache?.ram_size}</span>
                  </span>
                )}

                {instanceData?.extended_kv_cache?.chunk_size && (
                  <span className="flex-center">
                    <span>
                      {intl.formatMessage({ id: 'models.form.chunkSize' })}:
                    </span>
                    <span>{instanceData?.extended_kv_cache?.chunk_size}</span>
                  </span>
                )}
              </>
            ) : (
              '-'
            )}
          </Flex>
        )
      },
      {
        key: '2',
        label: intl.formatMessage({ id: 'models.form.env' }),
        styles: injectedEnv.length ? launchSectionStyles : undefined,
        children: (
          <LaunchConfig
            configured={envEntries(instanceData?.env)}
            injected={injectedEnv}
            layout="summary"
            render={renderLaunchEnv}
          />
        )
      },
      {
        key: '4',
        label: intl.formatMessage({
          id: 'benchmark.detail.speculativeDecoding'
        }),
        children: (
          <Flex gap={8} wrap="wrap">
            {instanceData?.speculative_config?.enabled ? (
              <>
                <span className="flex-center">
                  <span>
                    {intl.formatMessage({ id: 'models.form.algorithm' })}:
                  </span>
                  <span>{instanceData?.speculative_config?.algorithm}</span>
                </span>
                <span className="flex-center">
                  <span>
                    {intl.formatMessage({ id: 'models.form.draftModel' })}:
                  </span>
                  <span>{instanceData?.speculative_config?.draft_model}</span>
                </span>
                <span className="flex-center">
                  <span>
                    {intl.formatMessage({ id: 'models.form.numDraftTokens' })}:
                  </span>
                  <span>
                    {instanceData?.speculative_config?.num_draft_tokens}
                  </span>
                </span>
              </>
            ) : (
              '-'
            )}
          </Flex>
        )
      }
    ];
  }, [detailData]);

  return (
    <div>
      <Descriptions
        items={items}
        colon={false}
        column={4}
        layout="vertical"
        styles={{
          content: {
            justifyContent: 'flex-start'
          }
        }}
      ></Descriptions>
      <Descriptions
        style={{ marginTop: '12px' }}
        items={paramsItems}
        colon={false}
        column={2}
        layout="vertical"
        styles={{
          content: {
            justifyContent: 'flex-start'
          }
        }}
      ></Descriptions>
      {/* Everything above describes the deployment as a whole, read off one
          representative member. What differs BETWEEN members goes below, and
          only when there is more than one. */}
      <DeploymentMembers />
    </div>
  );
};

export default Instance;
