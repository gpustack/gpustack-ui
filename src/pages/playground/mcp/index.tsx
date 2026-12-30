import { ClusterOutlined, LinkOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Segmented } from 'antd';
import { useState } from 'react';
import { HeaderLeft, usePageContentStyle } from '../../_components/page-box';
import '../style/play-ground.less';
import DirectServices from './direct-services';
import ToolWorkbench from './tool-workbench';
import useHubTools, { HUB_PATH } from './use-hub-tools';

const McpPlayground: React.FC = () => {
  usePageContentStyle({ padding: 0 });

  const intl = useIntl();
  const [activeTab, setActiveTab] = useState<'hub' | 'direct'>('hub');
  // Each tab loads on first activation: the hub discovery is not paid for by
  // a user who only ever opens the direct tab (and vice versa, by unmount).
  const hub = useHubTools({ enabled: activeTab === 'hub' });

  const options = [
    {
      label: intl.formatMessage({ id: 'mcp.playground.tab.hub' }),
      value: 'hub',
      icon: <ClusterOutlined />
    },
    {
      label: intl.formatMessage({ id: 'mcp.playground.tab.direct' }),
      value: 'direct',
      icon: <LinkOutlined />
    }
  ];

  return (
    <>
      <HeaderLeft>
        <div className="flex items-center">
          <span className="flex-center">
            {intl.formatMessage({ id: 'menu.playground.mcp' })}
          </span>
          <Segmented
            shape="round"
            style={{
              backgroundColor: 'var(--ant-color-fill-secondary)',
              fontSize: 13
            }}
            size="middle"
            className="m-l-24 font-400"
            options={options}
            value={activeTab}
            onChange={(key) => setActiveTab(key as 'hub' | 'direct')}
          />
        </div>
      </HeaderLeft>
      <div className="play-ground">
        <div className="chat">
          {activeTab === 'hub' ? (
            <ToolWorkbench
              mode="hub"
              groups={hub.groups}
              loading={hub.loading}
              loaded={hub.loaded}
              error={hub.error}
              refresh={hub.refresh}
              sessionRequired={hub.sessionRequired}
              callPath={HUB_PATH}
            />
          ) : (
            <DirectServices />
          )}
        </div>
      </div>
    </>
  );
};

export default McpPlayground;
