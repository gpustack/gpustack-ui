/**
 * Usage page — top-level tab shell.
 *
 * - Summary: cross-resource overview (Tokens / Media / Compute / Storage)
 * - Tokens: text/multimodal chat token usage (excludes media operations)
 * - Media: Image, Video, and Audio (TTS / STT) physical-unit usage
 * - My requests: caller's own per-request history (non-admins; admins use Gateway > Audit)
 * - GPU Instances: per-instance compute usage
 * - Storage: PV capacity usage
 * - Resource Events: lifecycle event list (created / metered / deleted / ...)
 *
 * Resource Events is kept as a tab (not a separate route) so the page filter
 * set stays consistent across all views.
 *
 * Tab implementations live in their respective ``*-tab/`` directories; this
 * file only hosts the tab panes. Resource tabs are gated on GPU service, and a
 * caller with none of them sees the remaining tabs without a tab bar when only
 * one is left.
 */
import { useAccess, useIntl } from '@umijs/max';
import { Tabs, TabsProps } from 'antd';
import React, { useEffect, useMemo, useState } from 'react';
import ResourceEvents from './events-tab';
import GpuInstancesTab from './instances-tab';
import MediaTab from './media-tab';
import RequestsTab from './requests-tab';
import useQueryUsageMetaData from './services/use-query-meta-data';
import StorageTab from './storage-tab';
import SummaryTab from './summary-tab';
import TokenTab from './token-tab';
import { hasMediaSupport } from './utils/media-usage';

const Usage: React.FC = () => {
  const access = useAccess();
  const intl = useIntl();

  const [activeKey, setActiveKey] = useState<string>('summary');
  const {
    detailData: usageMeta,
    fetchData: fetchUsageMeta,
    cancelRequest: cancelUsageMeta
  } = useQueryUsageMetaData();

  useEffect(() => {
    fetchUsageMeta().catch(() => {
      // Keep the tab visible on transient fetch errors; individual tabs handle errors.
    });
    return () => {
      cancelUsageMeta();
    };
  }, []);

  const showMediaTab = useMemo(() => {
    const hasMeta =
      usageMeta.operations.length > 0 || usageMeta.metrics.length > 0;
    return !hasMeta || hasMediaSupport(usageMeta);
  }, [usageMeta.metrics, usageMeta.operations]);

  const items: TabsProps['items'] = useMemo(() => {
    type AccessTab = NonNullable<TabsProps['items']>[number] & {
      access?: string;
      // Shown to everyone the named access is false for.
      hideFor?: string;
    };
    const tabs: AccessTab[] = [
      {
        key: 'summary',
        label: intl.formatMessage({ id: 'usage.tabs.summary' }),
        access: 'canSeeGpuService',
        children: <SummaryTab usageMeta={usageMeta} />
      },
      {
        key: 'tokens',
        label: intl.formatMessage({ id: 'usage.tabs.tokens' }),
        children: <TokenTab />
      },
      ...(showMediaTab
        ? [
            {
              key: 'media',
              label: intl.formatMessage({ id: 'usage.tabs.media' }),
              children: <MediaTab />
            }
          ]
        : []),
      {
        key: 'requests',
        label: intl.formatMessage({ id: 'usage.tabs.requests' }),
        // Whoever can see an Org's usage has Gateway > Audit for this, with
        // the serving side beside each request. The tab is for everyone
        // else: their own requests, and only those.
        hideFor: 'canSeeOrgAdmin',
        children: <RequestsTab />
      },
      {
        key: 'gpu-instances',
        label: intl.formatMessage({ id: 'usage.tabs.gpuInstances' }),
        access: 'canSeeGpuService',
        children: <GpuInstancesTab />
      },
      {
        key: 'storage',
        label: intl.formatMessage({ id: 'usage.tabs.storage' }),
        access: 'canSeeGpuService',
        children: <StorageTab />
      },
      {
        key: 'resource-events',
        label: intl.formatMessage({ id: 'usage.tabs.resourceEvents' }),
        access: 'canSeeGpuService',
        children: <ResourceEvents />
      }
    ];
    return tabs.filter((item) => {
      if (item.hideFor && (access as Record<string, boolean>)[item.hideFor]) {
        return false;
      }
      if (!item.access) return true;
      return (access as Record<string, boolean>)[item.access];
    });
  }, [
    intl,
    access.canSeeGpuService,
    access.canSeeOrgAdmin,
    showMediaTab,
    usageMeta
  ]);

  // A lone tab is rendered on its own — a single-item tab bar is chrome
  // that says nothing.
  if (items.length === 1) {
    return <>{items[0].children}</>;
  }

  return (
    <Tabs
      activeKey={
        items.some((item) => item.key === activeKey) ? activeKey : items[0].key
      }
      onChange={setActiveKey}
      items={items}
      // The content area adds 24px top padding; on table pages that space is
      // filled immediately, but here it sits empty above the tab bar and reads
      // as too tall. Pull the tab bar up to ~flush with the header divider.
      tabBarStyle={{ marginTop: -20 }}
    />
  );
};

export default Usage;
