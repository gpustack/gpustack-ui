import { IconFont } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Tabs, TabsProps } from 'antd';
import React from 'react';
import Configuration from './configuration';
import Environment from './environment';
import Summary from './summary';

const Details: React.FC<{
  activeKey?: string;
  onChange?: (key: string) => void;
  tabBarExtraContent?: {
    right: React.ReactNode;
  };
}> = ({ activeKey, onChange, tabBarExtraContent }) => {
  const intl = useIntl();

  const items: TabsProps['items'] = [
    {
      key: 'summary',
      label: intl.formatMessage({ id: 'benchmark.detail.summary.title' }),
      children: <Summary />,
      icon: <IconFont type="icon-basic" />
    },
    {
      key: 'configuration',
      label: intl.formatMessage({ id: 'benchmark.detail.configure' }),
      children: <Configuration />,
      icon: <IconFont type="icon-settings" />
    },
    {
      key: 'environment',
      label: intl.formatMessage({ id: 'benchmark.detail.environment.title' }),
      children: <Environment />,
      icon: <IconFont type="icon-server02" />
    }
  ];

  return (
    <Tabs
      size="small"
      activeKey={activeKey}
      defaultActiveKey="summary"
      onChange={onChange}
      items={items}
      type="card"
      tabBarExtraContent={tabBarExtraContent}
    />
  );
};

export default Details;
