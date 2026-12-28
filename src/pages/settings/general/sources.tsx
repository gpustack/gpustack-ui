import SourceConfigEntry from '@/pages/_components/source-config';
import { SourceTypeValueMap } from '@/pages/_components/source-config/config';
import { querySourceProbe } from '@/pages/_components/source-config/probe';
import type {
  SourceKindStatus,
  SourceProbeStatus
} from '@/pages/_components/source-config/types';
import { backendSourceScope } from '@/pages/backends/components/backend-source-entry';
import { cacheProviderSourceScope } from '@/pages/kv-cache/components/provider-source-entry';
import { scheduleCacheProvidersRefresh } from '@/pages/kv-cache/services/provider-catalog';
import { catalogSourceScope } from '@/pages/llmodels/components/catalog/catalog-source-entry';
import { IconFont, TextAttribute, useIntl } from '@gpustack/core-ui';
import { Flex, Typography } from 'antd';
import { createStyles } from 'antd-style';
import { useEffect, useRef, useState } from 'react';

const useStyles = createStyles(({ css }) => ({
  list: css`
    list-style: none;
    padding: 0;
    margin: 0;
    > li {
      padding-block: var(--ant-padding-sm);
    }
    > li + li {
      border-top: 1px solid var(--ant-color-split);
    }
  `,
  icon: css`
    flex-shrink: 0;
    width: var(--ant-control-height-lg);
    height: var(--ant-control-height-lg);
    border-radius: var(--ant-border-radius-lg);
    background-color: var(--ant-color-fill-tertiary);
    color: var(--ant-color-text-secondary);
    font-size: var(--ant-font-size-heading-4);
  `,
  details: css`
    flex: 1;
    min-width: 0;
    gap: var(--ant-margin-xxs);
  `,
  source: css`
    color: var(--ant-color-text-secondary);
    font-size: var(--ant-font-size-sm);
  `
}));

const sources = [
  {
    scope: catalogSourceScope,
    name: 'menu.models.catalog',
    icon: 'icon-layers'
  },
  { scope: backendSourceScope },
  {
    scope: cacheProviderSourceScope,
    name: 'settings.updates.providers',
    icon: 'icon-kvcache-outlined',
    onSourceSaved: scheduleCacheProvidersRefresh
  }
].flatMap(({ scope, name, icon, onSourceSaved }) =>
  scope.slots.map((slot) => ({
    scope,
    kind: slot.kind,
    title: slot.titleKey || name || scope.titleKey,
    icon: slot.iconType || icon,
    onSourceSaved
  }))
);

function sourceLabel(status: SourceKindStatus) {
  if (!status.remote_enabled) return 'settings.updates.packaged';
  if (status.source_type === SourceTypeValueMap.FILE)
    return 'common.source.type.file';
  if (status.source_type === SourceTypeValueMap.URL)
    return 'settings.updates.customUrl';
  return 'settings.updates.official';
}

export default function Sources() {
  const intl = useIntl();
  const { styles } = useStyles();
  const [kinds, setKinds] = useState<SourceProbeStatus['kinds'] | null>();
  const generation = useRef(0);

  // The drawer already probes on open and after each write. Reuse that read
  // for the overview, without fetching any slot's editable document here.
  const probe = async () => {
    const current = ++generation.current;
    try {
      const data = await querySourceProbe(true);
      if (current === generation.current) setKinds(data.kinds);
      return data;
    } catch (error) {
      if (current === generation.current) setKinds(null);
      throw error;
    }
  };
  useEffect(() => {
    probe().catch(() => {});
  }, []);

  return (
    <Flex vertical gap="small">
      <Flex align="baseline" gap="small" wrap>
        <Typography.Text strong>
          {intl.formatMessage({ id: 'settings.updates.sources' })}
        </Typography.Text>
        <Typography.Text type="secondary">
          {intl.formatMessage({ id: 'settings.updates.sourcesHint' })}
        </Typography.Text>
      </Flex>
      {kinds === null && (
        <Typography.Text type="warning">
          {intl.formatMessage({ id: 'settings.updates.probeFailed' })}
        </Typography.Text>
      )}
      <ul className={styles.list}>
        {sources.map(({ scope, kind, title, icon, onSourceSaved }) => {
          const name = intl.formatMessage({ id: title });
          const status = kinds?.[kind];
          return (
            <li key={kind}>
              <Flex align="center" gap="middle">
                {icon && (
                  <Flex
                    className={styles.icon}
                    align="center"
                    justify="center"
                    aria-hidden
                  >
                    <IconFont type={icon} />
                  </Flex>
                )}
                <Flex vertical className={styles.details}>
                  <Flex align="center" gap="small" wrap>
                    <Typography.Text strong>{name}</Typography.Text>
                    {status && (
                      <TextAttribute className={styles.source} variant="filled">
                        {intl.formatMessage({ id: sourceLabel(status) })}
                      </TextAttribute>
                    )}
                    {status?.error && status.remote_enabled && (
                      <Typography.Text type="warning">
                        {intl.formatMessage({
                          id: 'settings.updates.syncFailed'
                        })}
                      </Typography.Text>
                    )}
                  </Flex>
                  <Typography.Text type="secondary">
                    {intl.formatMessage({
                      id: `settings.updates.${kind}.description`
                    })}
                  </Typography.Text>
                </Flex>
                <SourceConfigEntry
                  config={{ ...scope, probe }}
                  source={{ kind, name }}
                  onSourceSaved={onSourceSaved}
                />
              </Flex>
            </li>
          );
        })}
      </ul>
    </Flex>
  );
}
