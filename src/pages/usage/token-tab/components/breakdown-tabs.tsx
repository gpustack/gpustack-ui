import { getGPUStackPlugin } from '@/plugins';
import { useIntl } from '@umijs/max';
import { Tabs } from 'antd';
import React, { useMemo } from 'react';
import type { BreakdownExtraTab, BreakdownFilters } from '../../config/types';
import ApiKeysTable from '../tables/apikeys-table';
import ModelsTable from '../tables/models-table';
import UsersTable from '../tables/users-table';

export type { BreakdownExtraTab };

const BreakdownTabs: React.FC<{
  dateRange: {
    start_date: string;
    end_date: string;
  };
  scope: string;
  pageResetKey?: number;
  refreshKey?: number;
  filters: BreakdownFilters;
  // Rendered at the right end of the tab bar (the link to the audit list).
  extraContent?: React.ReactNode;
}> = ({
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
          <ModelsTable
            key="models"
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
          <UsersTable
            key="users"
            filters={filters}
            dateRange={dateRange}
            scope={scope}
            pageResetKey={pageResetKey}
            refreshKey={refreshKey}
          />
        )
      },
      {
        key: 'api_keys',
        label: intl.formatMessage({ id: 'usage.tabs.apikeys' }),
        forceRender: true,
        children: (
          <ApiKeysTable
            key="api_keys"
            filters={filters}
            dateRange={dateRange}
            scope={scope}
            pageResetKey={pageResetKey}
            refreshKey={refreshKey}
          />
        )
      }
    ]
      .filter((item) => {
        if (item.key === 'users') {
          return scope === 'all';
        }
        return true;
      })
      .concat(extraItems);
  }, [filters, dateRange, pageResetKey, refreshKey, scope, extraTabs, intl]);

  return (
    <div style={{ marginTop: 16 }}>
      <Tabs
        defaultActiveKey="models"
        items={items}
        tabBarExtraContent={extraContent ? { right: extraContent } : undefined}
      />
    </div>
  );
};
export default BreakdownTabs;
