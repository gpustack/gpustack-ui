import { getGPUStackPlugin } from '@/plugins';
import { useIntl } from '@umijs/max';
import { Tabs } from 'antd';
import React, { useMemo } from 'react';
import type { BreakdownExtraTab, BreakdownFilters } from '../../config/types';
import type { MediaModality } from '../../utils/media-usage';
import MediaBreakdownTable from './media-breakdown-table';

const MediaBreakdownTabs: React.FC<{
  modality: MediaModality;
  dateRange: {
    start_date: string;
    end_date: string;
  };
  scope: string;
  pageResetKey?: number;
  refreshKey?: number;
  filters: BreakdownFilters;
  extraContent?: React.ReactNode;
}> = ({
  modality,
  filters,
  dateRange,
  scope,
  pageResetKey = 0,
  refreshKey = 0,
  extraContent
}) => {
  const intl = useIntl();

  const extraTabs: BreakdownExtraTab[] =
    getGPUStackPlugin()?.usage?.breakdownExtraTabs ?? [];

  const items = useMemo(() => {
    const extraItems = extraTabs
      .filter((tab) => (tab.isVisible ? tab.isVisible({ scope }) : true))
      .map((tab) => {
        const Component = tab.Component;
        return {
          key: tab.key,
          label: intl.formatMessage({ id: tab.labelId }),
          forceRender: true,
          children: (
            <Component
              key={tab.key}
              filters={filters}
              dateRange={dateRange}
              scope={scope}
              pageResetKey={pageResetKey}
              refreshKey={refreshKey}
            />
          )
        };
      });

    return [
      {
        key: 'models',
        label: intl.formatMessage({ id: 'usage.tabs.models' }),
        forceRender: true,
        children: (
          <MediaBreakdownTable
            dimension="route"
            modality={modality}
            filters={filters}
            dateRange={dateRange}
            scope={scope}
            pageResetKey={pageResetKey}
            refreshKey={refreshKey}
          />
        )
      },
      {
        key: 'users',
        label: intl.formatMessage({ id: 'usage.table.users' }),
        forceRender: true,
        children: (
          <MediaBreakdownTable
            dimension="user"
            modality={modality}
            filters={filters}
            dateRange={dateRange}
            scope={scope}
            pageResetKey={pageResetKey}
            refreshKey={refreshKey}
          />
        )
      },
      {
        key: 'apikeys',
        label: intl.formatMessage({ id: 'usage.tabs.apikeys' }),
        forceRender: true,
        children: (
          <MediaBreakdownTable
            dimension="api_key"
            modality={modality}
            filters={filters}
            dateRange={dateRange}
            scope={scope}
            pageResetKey={pageResetKey}
            refreshKey={refreshKey}
          />
        )
      },
      ...extraItems
    ].filter((item) => {
      if (scope === 'self' && item.key === 'users') {
        return false;
      }
      return true;
    });
  }, [
    dateRange,
    extraTabs,
    filters,
    intl,
    modality,
    pageResetKey,
    refreshKey,
    scope
  ]);

  return (
    <div className="m-t-16">
      <Tabs
        defaultActiveKey="models"
        items={items}
        tabBarExtraContent={extraContent}
      />
    </div>
  );
};

export default MediaBreakdownTabs;
