import { collapsedMenuGroupsAtom } from '@/atoms/settings';
import { CaretDownOutlined } from '@ant-design/icons';
import { IconFont, OverlayScroller } from '@gpustack/core-ui';
import { Link, useAppData, useLocation } from '@umijs/max';
import { useDebounceFn } from 'ahooks';
import { Tooltip } from 'antd';
import { createStyles, type FullToken } from 'antd-style';
import { useAtom } from 'jotai';
import React, { useMemo } from 'react';

interface MenuItem {
  icon?: string;
  selectedIcon?: string;
  defaultIcon?: string;
  children?: MenuItem[];

  [key: string]: any;
}

interface SiderMenuProps {
  menuData: MenuItem[];
  collapsed?: boolean;
  initialState: Global.InitialStateType;
}

const useStyles = createStyles(
  ({ css, token }: { css: any; token: FullToken }) => {
    // @ts-ignore
    const { Menu } = token;

    // Hover feedback only. Nothing about collapsing or expanding the sider is
    // animated from here — the rail's own width transition is the whole effect.
    const motion = `${token.motionDurationMid} ${token.motionEaseInOut}`;

    return {
      siderMenu: css`
        width: 100%;
        &.sider-menu-collapsed {
          .menu-item-title {
            /* Fades out, but has to finish well inside the rail's own 200ms.
               The row clips at overflow:hidden and the clip edge sweeps from
               204px back to 48px, so any label still visible when that edge
               reaches it gets progressively shortened — the "tail". Half the
               rail duration, front-loaded by ease-out (~85% of the drop is
               spent in the first two thirds), leaves the label all but gone
               before the edge arrives.
               opacity rather than display/visibility because the row still has
               to keep its box: the collapsed row clips at x=48 while the label
               starts at x=44, so ~4px of the first glyph would otherwise show
               in the resting collapsed state. */
            opacity: 0;
            transition: opacity ${token.motionDurationFast}
              ${token.motionEaseOut};
          }
        }
        .os-scrollbar-vertical .os-scrollbar-handle {
          min-width: 4px;
          max-width: 4px;
        }
      `,
      groupTitle: css`
        display: flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
        white-space: nowrap;
        padding: var(--ant-padding-xs) var(--ant-padding);
        font-size: 12px;
        padding-bottom: 4px;
        overflow: hidden;
        height: 30px;
        /* Deliberately NOT transitioned. Each group title grows ~41px on
           expand, which pushes every row below it down — rows near the bottom
           travel much further than rows near the top, so animating it shears
           the whole list into a parallelogram and fights the horizontal
           reveal. Snapping the vertical layout in one frame leaves the rail's
           width as the only thing in motion. */
        &:hover {
          .group-title-text {
            color: var(--ant-color-text);
          }
        }
        .anticon {
          transform: scale(0.8);
        }
        /* 500, per the title tier the rest of the product uses (page / drawer /
           section titles are all 500). It also gives the group / item split a
           second channel, so the colour gap no longer has to carry it alone —
           which is what let the items be lightened back to a legible .55
           instead of the 3.30:1 tertiary they needed to stay scannable. */
        .group-title-text {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 12px;
          color: var(--ant-color-text);
          font-weight: var(--font-weight-medium);
        }

        &.menu-item-group-title-collapsed {
          position: relative;
          height: 1px;
          padding-block: 0;
          padding-inline: 0;
          justify-content: center;

          .group-title-text {
            /* overflow:hidden clips to the padding box, so this 1px row still
               paints a 1px band through the middle of the label. Hide it
               outright. No transition, same as the item labels. */
            opacity: 0;
          }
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
        /* Collapsed, the usable rail is 48px wide and this row's content box
           is exactly the icon's 16px — so the icon is already centered at
           this padding. Never re-center it for the collapsed state: the class
           lands before the sider has finished animating its width, so
           centering would fling the icon right and slide it back. */
        padding-inline: var(--sider-menu-item-padding-inline) var(--ant-padding);
        border-radius: inherit;
        overflow: hidden;
        white-space: nowrap;
        height: ${Menu.itemHeight}px;
        line-height: ${Menu.itemHeight}px;
        /* Colours BOTH the icon and the label — neither .anticon nor
           .menu-item-title overrides it. See the token for why it is .55 and
           not one of antd's steps: tertiary (.45) was the original choice and
           gave the rail its hierarchy against the group titles, but 3.30:1
           fails AA for a label; secondary (.65) passes but flattens the list.
           4.67:1 light / 6.15:1 dark. */
        color: var(--color-sider-item-text);
        transition:
          color ${motion},
          background-color ${motion};
        /* Fills come from the antd tokens rather than the hardcoded Menu ones,
           so one declaration serves both themes. The dark values were wrong in
           both directions: itemHoverBg rgb(24 25 27) is DARKER than the dark
           sider, so hovering punched a hole instead of lifting the row, and
           itemHoverColor rgba(0,0,0,1) is literally black text on a dark
           surface — 1.19:1, invisible. Both were copied from the light theme.

           The sider is NOT white: it shows through to the page background,
           measured live at #f4f5f6 (dark: #141414). That sits close enough to
           white that the neutral fills all compress — tertiary 1.094,
           secondary 1.145, fill 1.415 — so there is no room to separate hover
           and selected by fill STRENGTH alone without the selected row turning
           into a slab. The strongest step was tried and read as exactly that.
           So the fill only ever says "the mouse is here", and selected is told
           apart by its ink and its filled glyph instead. */
        &:hover {
          background-color: var(--ant-color-fill-tertiary);
          color: var(--ant-color-text);
        }
        &:focus-visible {
          /* Keep the ring inside the row so its overflow-hidden wrapper cannot clip it. */
          outline: 2px solid var(--ant-color-primary);
          outline-offset: -2px;
        }
        /* Selected is NEUTRAL. It used to paint the row in COLOR_PRIMARY,
           which failed twice over: 3.30:1 against the selected fill, and the
           single most prominent use of brand colour in the app's skeleton
           marking a navigation state rather than a semantic one.
           "You are here" is already carried by the icon swapping to its filled
           variant — every route ships a selectedIcon, so that channel is
           fully populated and costs nothing. Background says where the MOUSE
           is; the filled glyph says where YOU are. Two meanings, two channels.
           The .anticon override that used to sit here is gone with it: the
           icon inherits the row colour, so stating it twice was one channel
           doing one job in two places. */
        &.menu-item-selected {
          background-color: var(--ant-color-fill-secondary);
          color: var(--ant-color-text);
        }
        &:active {
          background-color: var(--ant-color-fill-secondary);
          color: var(--ant-color-text);
        }
        .anticon {
          font-size: var(--sider-menu-icon-size);
          /* The collapsed rail clips this row down to the icon's own width;
             without this flexbox squeezes the icon and it drifts as the
             width animates. */
          flex-shrink: 0;
        }
        .menu-item-title {
          /* Deliberately no transition declared here, so expanding restores the
             label in one frame and the widening rail wipes it into view. Fading
             it in as well would be a second reveal mechanism racing the first.
             This also leaves nothing for the collapsed rule to inherit — that
             rule states its own fade in full, so the two directions can be
             retimed independently. */
          opacity: 1;
        }
      `,
      menuItemGroup: css`
        &.menu-item-group-hidden {
          display: none;
        }
      `,
      line: css`
        height: 1px;
        margin-block: 6px;
        background-color: ${token.colorSplit};
        position: absolute;
        left: -2px;
        right: -2px;
      `
    };
  }
);

const SiderMenu: React.FC<SiderMenuProps> = (props) => {
  const { menuData, collapsed } = props;
  const { styles, cx } = useStyles();
  const location = useLocation();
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

  const { preloadRoute, clientRoutes } = useAppData();

  // Paths of the routes that group named pages. A group whose pages are all
  // filtered out by access or hideInMenu arrives here with no children and
  // would otherwise render as a bare, link-less item, so it is dropped. A
  // group is told by its named children whether or not they are shown:
  // hideInMenu is one of the ways a group ends up empty.
  const groupPaths = useMemo(() => {
    const paths = new Set<string>();
    const walk = (routes: any[] = []) => {
      routes.forEach((route) => {
        const children = route.children || route.routes || [];
        if (route.path && children.some((child: any) => child.name)) {
          paths.add(route.path);
        }
        walk(children);
      });
    };
    walk(clientRoutes as any[]);
    return paths;
  }, [clientRoutes]);

  // Half a second is long for a hover intent, and deliberately so: this is a
  // bet that cannot be called off. Once `preloadRoute` fires the chunks go out
  // through webpack's script injection, which has no abort path, and a request
  // already in flight is never preempted by a later one of the same priority —
  // route chunks are all Low. Over HTTP/1.1, which is how GPUStack is usually
  // reached, a route's several chunks then hold most of the six-connection
  // budget until they land, so guessing wrong delays whichever page the user
  // did pick by however long the wrong one takes. The upside is capped at the
  // pause-to-click interval; the downside is not. Waiting for a real decision
  // is the only hedge available, and it disposes of a pointer sweeping the rail
  // for free.
  //
  // The one published figure nearby is Windows' SPI_GETMOUSEHOVERTIME, 400ms —
  // the OS-level idea of a hover that means something, and what tooltips appear
  // on, so users carry an internalised sense of the interval. We sit above it
  // rather than on it: a tooltip surfacing on a wrong guess costs nothing,
  // where this does. The prefetch libraries all sit far below (instant.page at
  // 65ms, umi's own default at 50ms) and none of their numbers transfer — every
  // one assumes a cheap prefetch, meaning rel=prefetch at Lowest priority or h2
  // with no connection to contend for.
  //
  // One instance for the whole menu, so the trailing call carries whichever row
  // the pointer came to rest on and arriving somewhere new supersedes the last
  // without needing an explicit cancel.
  const { run: schedulePreload, cancel: cancelPreload } = useDebounceFn(
    (path: string) => preloadRoute?.(path),
    { wait: 500 }
  );

  const handleToggleGroup = (e: any, menuGroup: any) => {
    e.stopPropagation();

    setCollapsedGroups(
      collapsedGroups.includes(menuGroup.key)
        ? collapsedGroups.filter((key) => key !== menuGroup.key)
        : [...collapsedGroups, menuGroup.key]
    );
  };

  const menuItemRender = (menuItem: MenuItem, key: string) => {
    const selected =
      location.pathname === menuItem.path ||
      menuItem.subMenu?.includes(location.pathname);
    const to = menuItem.path.replace('/*', '');

    // Keep this subtree identical in both states — the icon and the label
    // always render, and only their styles change. Branching the DOM on
    // `collapsed` would remount every row on each toggle, and would remount
    // the Link on a different parent depending on whether Tooltip wraps it.
    //
    // Preloading is wired by hand instead of through Link's `prefetch` prop.
    // Tooltip clones the Link and assigns its own onMouseEnter, which lands
    // after the one LinkWithPrefetch installs and wins — so the built-in never
    // fires as long as Tooltip is the parent. A handler declared on the
    // element does still run: rc-trigger calls back into the original
    // element's props from fireEvents. `preloadRoute` is the very function the
    // prop would have reached, so the work performed is unchanged.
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
                  ? menuItem.selectedIcon || ''
                  : menuItem.defaultIcon || ''
              }
            ></IconFont>
            <span className="menu-item-title">{menuItem.name}</span>
          </Link>
        </Tooltip>
      </div>
    );
  };

  return (
    <div
      className={cx(styles.siderMenu, 'sider-menu', {
        'sider-menu-collapsed': collapsed
      })}
    >
      <OverlayScroller
        styles={{
          wrapper: {
            paddingInline: 0,
            maxHeight: '100%'
          }
        }}
      >
        <div style={{ paddingRight: 8 }}>
          {menuData
            .filter(
              (item: MenuItem) =>
                item.children?.length || !groupPaths.has(item.path)
            )
            .map((item: MenuItem) => (
              <div key={item.key}>
                {item.children && item.children.length > 0 ? (
                  <>
                    <div
                      className={cx(styles.groupTitle, {
                        'menu-item-group-title-collapsed': collapsed
                      })}
                      onClick={(e) => handleToggleGroup(e, item)}
                    >
                      {/* Mounted in both states and hidden by style, so toggling
                        the sider doesn't remount every group header. The
                        collapsed row is 1px tall, which is why the styles hide
                        this outright rather than relying on the clip. */}
                      <span className="group-title-text">
                        <span>{item.name}</span>
                        <CaretDownOutlined
                          rotate={collapseKeys.has(item.key) ? -90 : 0}
                        ></CaretDownOutlined>
                      </span>
                      {collapsed && <span className={styles.line}></span>}
                    </div>
                    <div
                      className={cx(styles.menuItemGroup, {
                        'menu-item-group-collapsed': collapsed,
                        'menu-item-group-hidden':
                          !collapsed && collapseKeys.has(item.key)
                      })}
                    >
                      {item.children?.map((child: MenuItem) =>
                        menuItemRender(child, child.key)
                      )}
                    </div>
                  </>
                ) : (
                  menuItemRender(item, item.key)
                )}
              </div>
            ))}
        </div>
      </OverlayScroller>
    </div>
  );
};

export default SiderMenu;
