import { canInitializeConsole, getGPUStackPlugin } from '@/plugins';
import type { SettingsSection } from '@/plugins/types';
import { IconFont, ThemeTag, useIntl } from '@gpustack/core-ui';
import { request } from '@umijs/max';
import { Alert, Flex, Spin, Tabs } from 'antd';
import { createStyles } from 'antd-style';
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Editor from './components/editor';
import { settingsScrollbar } from './components/editor-layout';
import { isGeneralKey, observabilityFields } from './config';
import { resolveSettingsSections } from './config/sections';
import type { Capability } from './config/types';
import General from './general';
import PriorityClasses from './priority-classes';
import { loadCatalog } from './services/system-settings';

// What the platform administrator configures once for the whole deployment,
// as opposed to what a page under a group configures for its own objects.
// Reached from the gear in the header, not from the sidebar: a rail of
// sections here would be one more top-level entry for one page. A plugin
// adds its own sections through `AppPlugin.settings`, on this same page.
const HOST_SETTINGS: SettingsSection[] = [
  {
    key: 'priority-classes',
    icon: <IconFont type="icon-rank1" />,
    labelId: 'menu.settings.priorityClasses',
    component: PriorityClasses
  }
];
function systemSections(catalog: Capability[]): SettingsSection[] {
  const general = catalog.filter((group) => isGeneralKey(group.key));
  const authentication = catalog.filter(
    (group) => group.key === 'authentication'
  );
  const observability = catalog.filter(
    (group) => group.key in observabilityFields
  );
  return [
    {
      key: 'general',
      labelId: 'settings.general',
      icon: <IconFont type="icon-settings" />,
      visible: () => !!general.length,
      component: () => <General groups={general} />
    },
    {
      key: 'authentication',
      labelId: 'settings.authentication',
      icon: <IconFont type="icon-shield" />,
      visible: () => !!authentication.length,
      component: () => <Editor groups={authentication} />
    },
    {
      key: 'observability',
      labelId: 'settings.observability',
      icon: <IconFont type="icon-monitor-02" />,
      visible: () => !!observability.length,
      component: () => <Editor groups={observability} />
    }
  ];
}
const SIDER_WIDTH = 200;
const CONTAINER_MAX_WIDTH = 1152;

// The page is a centred card -- the container background with the large
// radius, no border -- so the rail and the section read as one surface inside
// the page's own padding. The rail's heights, radii and hover fill follow the
// host's SiderMenu items, so it reads as the same kind of navigation; the
// selected state is a neutral fill with the default text colour, which the
// menu's blue-on-transparent would not give on a card.
const useStyles = createStyles(({ css, token }) => {
  // @ts-expect-error — Menu comes from theme.components, not the public token type
  const Menu = token.Menu ?? { itemHeight: 40, itemBorderRadius: 6 };
  return {
    layout: css`
      min-height: 100%;
      max-width: ${CONTAINER_MAX_WIDTH}px;
      margin: 0 auto;
      background: ${token.colorBgContainer};
      border-radius: ${token.borderRadiusLG}px;
      overflow: hidden;

      .ant-tabs {
        min-height: 100%;
      }
      .ant-tabs-content-holder {
        margin: 0 auto;
        border-inline-start: none;
        margin-inline-start: 0;
      }
    `,
    inline: css`
      div:has(> &) {
        height: 100%;
      }

      &,
      > .ant-tabs,
      .ant-tabs-content-holder,
      .ant-tabs-content,
      .ant-tabs-tabpane-active {
        height: 100%;
        min-height: 0;
      }
      > .ant-tabs > nav {
        overflow-y: auto;
        ${settingsScrollbar}
      }
    `,
    nav: css`
      width: ${SIDER_WIDTH}px;
      flex-shrink: 0;
      padding: 12px 8px;
      padding-top: 6px;
    `,
    item: css`
      display: flex;
      flex-shrink: 0;
      align-items: center;
      gap: 12px;
      width: 100%;
      margin: 0;
      padding-block: 0;
      padding-inline: 16px;
      // A button of its own: the browser's border, fill and font are reset,
      // and Enter and Space come with it.
      border: none;
      background: transparent;
      font: inherit;
      text-align: start;
      cursor: pointer;
      height: ${Menu.itemHeight}px;
      line-height: ${Menu.itemHeight}px;
      border-radius: ${Menu.itemBorderRadius}px;
      color: var(--ant-color-text-secondary);
      white-space: nowrap;
      span:last-child {
        overflow: hidden;
        text-overflow: ellipsis;
      }
      overflow: hidden;

      /* Hover comes from the neutral fill scale, not from Menu's
         itemHoverBg/itemHoverColor: in dark mode those resolve to black text
         on a near-black fill, and the label vanishes. colorFill* resolves per
         theme on its own, which the selected state below relies on too. */
      &:hover {
        background-color: ${token.colorFillQuaternary};
        color: var(--ant-color-text);
      }
      &.general {
        min-height: ${Menu.itemHeight}px;
        height: auto;
        line-height: ${token.lineHeight};
        white-space: normal;
        padding-block: var(--ant-padding-xxs);
      }
      &.is-selected {
        background-color: ${token.colorFillSecondary};
        color: var(--ant-color-text);
        .anticon {
          color: var(--ant-color-text);
        }
      }
      &:active {
        background-color: ${token.colorFillTertiary};
      }
      .anticon {
        font-size: 16px;
      }
    `
  };
});

const Settings: React.FC = () => {
  const intl = useIntl();
  const { styles, cx } = useStyles();
  const location = useLocation();
  const navigate = useNavigate();
  const [catalog, setCatalog] = useState<Capability[] | null>();
  useEffect(() => {
    let active = true;
    const initialize = async () => {
      const allowed = await canInitializeConsole(request);
      if (!active) return;
      try {
        const items = allowed ? await loadCatalog() : [];
        if (active) setCatalog(items);
      } catch {
        if (active) setCatalog(null);
      }
    };
    initialize();
    return () => {
      active = false;
    };
  }, []);
  const system = useMemo(() => systemSections(catalog ?? []), [catalog]);
  const sections = useMemo(
    () =>
      resolveSettingsSections(
        [...system, ...HOST_SETTINGS],
        getGPUStackPlugin()?.settings
      ),
    [system]
  );
  const defaultKey = sections[0].key;
  // The section lives in the query rather than in child routes, so a link to
  // one is still a link to the one Settings page.
  const requestedTab = new URLSearchParams(location.search).get('active_tab');
  const current =
    sections.find((item) => item.key === requestedTab) ?? sections[0];
  const activeKey = current.key;
  const inline = system.includes(current);

  const handleTabChange = (key: string) => {
    const params = new URLSearchParams(location.search);
    if (key === defaultKey) {
      params.delete('active_tab');
    } else {
      params.set('active_tab', key);
    }
    const search = params.toString();
    navigate(
      {
        pathname: location.pathname,
        search: search ? `?${search}` : '',
        hash: location.hash
      },
      { replace: true }
    );
  };

  const items = useMemo(
    () =>
      sections.map((item) => {
        const Comp = item.component;
        return {
          key: item.key,
          label: intl.formatMessage({ id: item.labelId }),
          children:
            system.includes(item) && item.key !== activeKey ? null : <Comp />
        };
      }),
    [sections, intl, activeKey, system]
  );

  if (catalog === undefined)
    return (
      <Flex align="center" justify="center">
        <Spin />
      </Flex>
    );
  return (
    <div className={cx(styles.layout, inline && styles.inline)}>
      {catalog === null && (
        <Alert
          showIcon
          type="warning"
          title={intl.formatMessage({ id: 'settings.catalogFailed' })}
        />
      )}
      <Tabs
        tabPlacement="start"
        activeKey={activeKey}
        onChange={handleTabChange}
        items={items}
        renderTabBar={(tabBarProps) => (
          <Flex
            className={styles.nav}
            component="nav"
            vertical
            gap={2}
            role="tablist"
          >
            {sections.map((item) => (
              <button
                key={item.key}
                title={intl.formatMessage({ id: item.labelId })}
                type="button"
                className={cx(styles.item, {
                  'is-selected': activeKey === item.key,
                  general: item.key === 'general'
                })}
                onClick={(e) => tabBarProps.onTabClick(item.key, e)}
                role="tab"
                aria-selected={activeKey === item.key}
              >
                {item.icon}
                <span>{intl.formatMessage({ id: item.labelId })}</span>
                {item.tagId && (
                  // Negative start margin trims the row's 12px gap so the
                  // marker reads as an annotation of the label next to it.
                  <ThemeTag
                    color="blue"
                    style={{ marginInlineStart: -6, fontSize: 11, height: 20 }}
                  >
                    {intl.formatMessage({ id: item.tagId })}
                  </ThemeTag>
                )}
              </button>
            ))}
          </Flex>
        )}
      />
    </div>
  );
};

export default Settings;
