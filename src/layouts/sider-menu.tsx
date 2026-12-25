import { collapsedMenuGroupsAtom } from '@/atoms/settings';
import { RightOutlined } from '@ant-design/icons';
import { IconFont, OverlayScroller } from '@gpustack/core-ui';
import { Link, useAppData, useLocation } from '@umijs/max';
import { useDebounceFn } from 'ahooks';
import { Popover, Tooltip } from 'antd';
import { createStyles, type FullToken } from 'antd-style';
import { useAtom } from 'jotai';
import React, { useMemo, useState } from 'react';
import { type SiderMenuItem } from './sider-menu-filter';
import SiderMenuSearch from './sider-menu-search';

type MenuItem = SiderMenuItem;

interface SiderMenuProps {
  menuData: MenuItem[];
  collapsed?: boolean;
  initialState: Global.InitialStateType;
}

const isRouteSelected = (menuItem: MenuItem, pathname: string): boolean =>
  pathname === menuItem.path || Boolean(menuItem.subMenu?.includes(pathname));

const hasSelectedChild = (menuGroup: MenuItem, pathname: string): boolean =>
  Boolean(
    menuGroup.children?.some((child) => isRouteSelected(child, pathname))
  );

const useStyles = createStyles(
  ({ css, token }: { css: any; token: FullToken }) => {
    // Hover feedback only. Nothing about collapsing or expanding the sider is
    // animated from here — the rail's own width transition is the whole effect.
    const motion = `${token.motionDurationMid} ${token.motionEaseInOut}`;

    return {
      siderMenu: css`
        display: flex;
        flex-direction: column;
        width: 100%;
        height: 100%;
        min-height: 0;
        &:not(.sider-menu-collapsed) {
          .sider-menu-list {
            min-width: calc(
              var(--sider-expanded-width, 220px) - var(
                  --sider-gutter-inline,
                  12px
                ) *
                2
            );
          }
        }
        &.sider-menu-collapsed {
          .menu-item-title,
          .group-chevron {
            opacity: 0;
            pointer-events: none;
            text-overflow: clip;
            transition: none;
          }

          .group-header-icon {
            left: 8px;
            opacity: 1;
            transition: opacity 0.1s ${token.motionEaseOut};
          }

          .menu-group-section {
            margin-top: 4px;
          }

          .menu-group-header,
          .menu-item {
            width: 32px;
            margin-left: calc(var(--sider-menu-item-padding-inline) - 8px);
            padding-inline: 8px;
            border-radius: var(--border-radius-lg);
            color: var(--ant-color-text);
          }
        }
        .os-scrollbar-vertical .os-scrollbar-handle {
          min-width: 4px;
          max-width: 4px;
        }
      `,
      groupSection: css`
        margin-top: 8px;
      `,
      groupHeader: css`
        position: relative;
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: flex-start;
        height: 32px;
        line-height: 32px;
        padding-block: 0;
        padding-inline: var(--sider-menu-item-padding-inline) 28px;
        border: 0;
        border-radius: 4px;
        background: transparent;
        cursor: pointer;
        white-space: nowrap;
        overflow: hidden;
        color: var(--ant-color-text);
        font-size: var(--font-size-small);
        font-weight: var(--font-weight-medium);
        transition:
          color ${motion},
          background-color ${motion};

        &:hover {
          background-color: var(--ant-color-fill-tertiary);
          color: var(--ant-color-text);
        }

        &:focus-visible {
          outline: 2px solid var(--ant-color-primary);
          outline-offset: -2px;
        }

        &.group-header-selected {
          background-color: var(--ant-color-fill-secondary);
          color: var(--ant-color-text);
          font-weight: var(--font-weight-medium);
        }

        .group-header-left {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          width: 100%;
          min-width: 0;
          overflow: hidden;
        }

        .anticon {
          font-size: var(--sider-menu-icon-size);
          flex-shrink: 0;
        }

        .group-header-icon {
          position: absolute;
          left: var(--sider-menu-item-padding-inline);
          top: 50%;
          transform: translateY(-50%);
          opacity: 0;
          pointer-events: none;
          transition: none;
        }

        .menu-item-title {
          opacity: 1;
          overflow: hidden;
          text-overflow: ellipsis;
          transition: none;
        }

        .group-chevron {
          position: absolute;
          right: 12px;
          top: 50%;
          transform: translateY(calc(-50% + 0.5px));
          font-size: 10px;
          color: var(--ant-color-text-secondary);
          transition: color ${motion};
        }

        &:hover .group-chevron {
          color: var(--ant-color-text);
        }
      `,
      menuItemContent: css`
        margin: 2px 0;
        border-radius: 4px;
        overflow: hidden;
      `,
      menuItemWrapper: css`
        display: flex;
        align-items: center;
        justify-content: flex-start;
        gap: 12px;
        cursor: pointer;
        position: relative;
        padding-inline: var(--sider-menu-item-padding-inline) 12px;
        border-radius: inherit;
        overflow: hidden;
        white-space: nowrap;
        height: 32px;
        line-height: 32px;
        font-size: var(--font-size-base);
        font-weight: var(--font-weight-normal);
        color: var(--color-sider-item-text);
        transition:
          color ${motion},
          background-color ${motion};

        &:hover {
          background-color: var(--ant-color-fill-tertiary);
          color: var(--ant-color-text);
        }

        &:focus-visible {
          outline: 2px solid var(--ant-color-primary);
          outline-offset: -2px;
        }

        &.menu-item-selected {
          background-color: var(--ant-color-fill-secondary);
          color: var(--ant-color-text);
          font-weight: var(--font-weight-medium);
        }

        &:active {
          background-color: var(--ant-color-fill-secondary);
          color: var(--ant-color-text);
        }

        .anticon {
          font-size: var(--sider-menu-icon-size);
          flex-shrink: 0;
        }

        .menu-item-title {
          opacity: 1;
          overflow: hidden;
          text-overflow: ellipsis;
          transition: none;
        }
      `,
      treeGroup: css`
        display: grid;
        grid-template-rows: 1fr;
        opacity: 1;
        visibility: visible;
        margin: 1px 0 4px;
        transition:
          grid-template-rows 0.24s cubic-bezier(0.4, 0, 0.2, 1) 0.04s,
          opacity 0.18s ease-out 0.06s,
          margin 0.24s cubic-bezier(0.4, 0, 0.2, 1) 0.04s,
          visibility 0s linear 0s;

        &.menu-item-group-hidden {
          grid-template-rows: 0fr;
          opacity: 0;
          visibility: hidden;
          margin-top: 0;
          margin-bottom: 0;
          pointer-events: none;
          transition:
            grid-template-rows 0.22s cubic-bezier(0.4, 0, 0.2, 1) 0.04s,
            opacity 0.1s ease-out 0s,
            margin 0.22s cubic-bezier(0.4, 0, 0.2, 1) 0.04s,
            visibility 0s linear 0.26s;
        }

        &.menu-item-group-sider-collapsed {
          display: none;
        }
      `,
      treeGroupInner: css`
        position: relative;
        min-height: 0;
        overflow: hidden;
      `,
      childItemContent: css`
        margin: 2px 0;
        border-radius: 4px;
        overflow: hidden;
      `,
      childItemWrapper: css`
        display: flex;
        align-items: center;
        justify-content: flex-start;
        gap: 12px;
        cursor: pointer;
        position: relative;
        padding-inline: var(--sider-menu-item-padding-inline) 12px;
        border-radius: inherit;
        overflow: hidden;
        white-space: nowrap;
        height: 32px;
        line-height: 32px;
        font-size: var(--font-size-base);
        color: var(--color-sider-item-text);
        transition:
          color ${motion},
          background-color ${motion};

        &:hover {
          background-color: var(--ant-color-fill-tertiary);
          color: var(--ant-color-text);
        }

        &:focus-visible {
          outline: 2px solid var(--ant-color-primary);
          outline-offset: -2px;
        }

        &.menu-item-selected {
          background-color: var(--ant-color-fill-secondary);
          color: var(--ant-color-text);
          font-weight: var(--font-weight-medium);
        }

        &:active {
          background-color: var(--ant-color-fill-secondary);
          color: var(--ant-color-text);
        }

        .anticon {
          font-size: var(--sider-menu-icon-size);
          flex-shrink: 0;
        }

        .menu-item-title {
          overflow: hidden;
          text-overflow: ellipsis;
        }
      `,
      flyoutContent: css`
        min-width: 184px;
        display: flex;
        flex-direction: column;
        gap: 2px;
      `,
      flyoutTitle: css`
        padding: 4px 8px 6px;
        margin-bottom: 2px;
        border-bottom: 1px solid ${token.colorSplit};
        font-size: 12px;
        font-weight: var(--font-weight-medium);
        color: ${token.colorTextTertiary};
      `,
      flyoutItem: css`
        display: flex;
        align-items: center;
        gap: 8px;
        height: 32px;
        padding: 0 8px;
        border-radius: 4px;
        font-size: var(--font-size-base);
        color: ${token.colorTextSecondary};
        text-decoration: none;
        transition:
          background-color 0.12s ease,
          color 0.12s ease;

        .anticon {
          font-size: 16px;
          flex-shrink: 0;
        }

        &:hover {
          background-color: ${token.colorFillTertiary};
          color: ${token.colorText};
        }

        &.flyout-item-selected {
          background-color: ${token.colorFillSecondary};
          color: ${token.colorText};
          font-weight: var(--font-weight-medium);
        }
      `,
      scrollArea: css`
        flex: 1;
        min-height: 0;
        overflow: hidden;
        margin-right: var(--sider-gutter-inline, 12px);
      `
    };
  }
);

const SiderMenu: React.FC<SiderMenuProps> = (props) => {
  const { menuData, collapsed } = props;
  const { styles, cx } = useStyles();
  const location = useLocation();
  const [openFlyoutKey, setOpenFlyoutKey] = useState<string | null>(null);
  const [storedCollapsedGroups, setCollapsedGroups] = useAtom(
    collapsedMenuGroupsAtom
  );
  // atomWithStorage falls back to the initial value on JSON parse
  // errors, but not when the stored value is valid JSON of another
  // shape — normalize so array methods below can't throw.
  const collapsedGroups = Array.isArray(storedCollapsedGroups)
    ? storedCollapsedGroups
    : [];
  const collapseKeys = useMemo(
    () => new Set(collapsedGroups),
    [collapsedGroups]
  );

  const { preloadRoute } = useAppData();

  const { run: schedulePreload, cancel: cancelPreload } = useDebounceFn(
    (path: string) => preloadRoute?.(path),
    { wait: 500 }
  );

  const handleToggleGroup = (e: React.MouseEvent, menuGroup: MenuItem) => {
    e.stopPropagation();
    const key = menuGroup.key || menuGroup.path || '';
    if (!key) {
      return;
    }
    if (collapsed) {
      setOpenFlyoutKey((prev) => (prev === key ? null : key));
      return;
    }
    setCollapsedGroups(
      collapsedGroups.includes(key)
        ? collapsedGroups.filter((k) => k !== key)
        : [...collapsedGroups, key]
    );
  };

  const renderTopLevelItem = (menuItem: MenuItem, key: string) => {
    const selected = isRouteSelected(menuItem, location.pathname);
    const to = (menuItem.path || '').replace('/*', '');

    return (
      <div
        className={cx(styles.menuItemContent, 'menu-item-content')}
        key={key}
      >
        <Tooltip title={collapsed ? menuItem.name : ''} placement="right">
          <Link
            to={to}
            target={menuItem.target}
            className={cx(styles.menuItemWrapper, 'menu-item', {
              'menu-item-selected': selected
            })}
            onMouseEnter={() => schedulePreload(to)}
            onMouseLeave={cancelPreload}
          >
            <IconFont
              type={
                selected
                  ? menuItem.selectedIcon || menuItem.defaultIcon || ''
                  : menuItem.defaultIcon || ''
              }
            />
            <span className="menu-item-title">{menuItem.name}</span>
          </Link>
        </Tooltip>
      </div>
    );
  };

  const renderTreeChildItem = (menuItem: MenuItem, key: string) => {
    const selected = isRouteSelected(menuItem, location.pathname);
    const to = (menuItem.path || '').replace('/*', '');

    return (
      <div
        className={cx(styles.childItemContent, 'menu-item-content')}
        key={key}
      >
        <Link
          to={to}
          target={menuItem.target}
          className={cx(styles.childItemWrapper, 'menu-item', {
            'menu-item-selected': selected
          })}
          onMouseEnter={() => schedulePreload(to)}
          onMouseLeave={cancelPreload}
        >
          <IconFont
            type={
              selected
                ? menuItem.selectedIcon || menuItem.defaultIcon || ''
                : menuItem.defaultIcon || ''
            }
          />
          <span className="menu-item-title">{menuItem.name}</span>
        </Link>
      </div>
    );
  };

  const renderFlyoutContent = (group: MenuItem) => (
    <div className={styles.flyoutContent}>
      <div className={styles.flyoutTitle}>{group.name}</div>
      {group.children?.map((child) => {
        const selected = isRouteSelected(child, location.pathname);
        const to = (child.path || '').replace('/*', '');
        return (
          <Link
            key={child.key || to}
            to={to}
            target={child.target}
            className={cx(styles.flyoutItem, {
              'flyout-item-selected': selected
            })}
            onMouseEnter={() => schedulePreload(to)}
            onMouseLeave={cancelPreload}
            onClick={() => setOpenFlyoutKey(null)}
          >
            <IconFont
              type={
                selected
                  ? child.selectedIcon || child.defaultIcon || ''
                  : child.defaultIcon || ''
              }
            />
            <span>{child.name}</span>
          </Link>
        );
      })}
    </div>
  );

  const renderGroup = (item: MenuItem) => {
    const groupKey = item.key || item.path || '';
    const isGroupCollapsed = collapseKeys.has(groupKey);
    const groupActive = hasSelectedChild(item, location.pathname);
    const showGroupSelected =
      groupActive && (Boolean(collapsed) || isGroupCollapsed);
    const fallbackIcon =
      item.children?.[0]?.defaultIcon || item.children?.[0]?.icon || '';
    const groupIconType = showGroupSelected
      ? item.selectedIcon || item.defaultIcon || item.icon || fallbackIcon
      : item.defaultIcon || item.icon || fallbackIcon;

    const headerButton = (
      <button
        type="button"
        className={cx(styles.groupHeader, 'menu-group-header', {
          'group-header-selected': showGroupSelected
        })}
        aria-haspopup={collapsed ? 'menu' : undefined}
        aria-expanded={
          collapsed ? openFlyoutKey === groupKey : !isGroupCollapsed
        }
        onClick={(e) => handleToggleGroup(e, item)}
        onKeyDown={(e) => {
          if (collapsed && e.key === 'Escape' && openFlyoutKey === groupKey) {
            e.preventDefault();
            setOpenFlyoutKey(null);
          }
        }}
      >
        <span className="group-header-left">
          <IconFont className="group-header-icon" type={groupIconType} />
          <span className="menu-item-title">{item.name}</span>
        </span>
        <RightOutlined
          className="group-chevron"
          rotate={isGroupCollapsed ? 0 : 90}
        />
      </button>
    );

    return (
      <div
        key={groupKey}
        className={cx(styles.groupSection, 'menu-group-section')}
      >
        <div className={styles.menuItemContent}>
          <Popover
            placement="rightTop"
            arrow={false}
            trigger={['hover', 'focus', 'click']}
            mouseEnterDelay={0.06}
            mouseLeaveDelay={0.12}
            styles={{ container: { padding: 6 } }}
            open={Boolean(collapsed) && openFlyoutKey === groupKey}
            onOpenChange={(nextOpen) => {
              if (!collapsed) {
                return;
              }
              setOpenFlyoutKey(nextOpen ? groupKey : null);
            }}
            content={collapsed ? renderFlyoutContent(item) : null}
          >
            {headerButton}
          </Popover>
        </div>
        <div
          className={cx(styles.treeGroup, {
            'menu-item-group-hidden': isGroupCollapsed,
            'menu-item-group-sider-collapsed': Boolean(collapsed)
          })}
          aria-hidden={Boolean(collapsed) || isGroupCollapsed}
        >
          <div className={styles.treeGroupInner}>
            {item.children?.map((child: MenuItem) =>
              renderTreeChildItem(child, child.key || child.path || '')
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className={cx(styles.siderMenu, 'sider-menu', {
        'sider-menu-collapsed': collapsed
      })}
    >
      <SiderMenuSearch
        menuData={menuData || []}
        collapsed={Boolean(collapsed)}
        onPreloadRoute={schedulePreload}
      />
      <div className={styles.scrollArea}>
        <OverlayScroller
          styles={{
            wrapper: {
              paddingInline: 0,
              maxHeight: '100%',
              height: '100%'
            }
          }}
        >
          <div className="sider-menu-list" style={{ paddingBottom: 8 }}>
            {(menuData || []).map((item: MenuItem) =>
              item.children && item.children.length > 0
                ? renderGroup(item)
                : renderTopLevelItem(item, item.key || item.path || '')
            )}
          </div>
        </OverlayScroller>
      </div>
    </div>
  );
};

export default SiderMenu;
