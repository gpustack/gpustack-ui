import { hasGpuServiceClusterAtom } from '@/atoms/clusters';
import { routeCacheAtom, setRouteCache } from '@/atoms/route-cache';
import { userAtom } from '@/atoms/user';
import Assistant from '@/components/assistant';
import { getCoreUIProviderProps } from '@/components/core-ui-provider-props';
import DarkMask from '@/components/dark-mask';
import '@/components/iconfont/iconfont.js';
import PluginExtraFields from '@/components/plugin-extra-fields';
import routeCachekey from '@/config/route-cachekey';
import { DEFAULT_ENTER_PAGE } from '@/config/settings';
import useCurrentUser from '@/hooks/use-current-user';
import useTableFetch from '@/hooks/use-table-fetch';
import useUserSettings from '@/hooks/use-user-settings';
import useAddResource from '@/pages/dashboard/hooks/use-add-resource';
import { logout } from '@/pages/login/apis';
import { canInitializeConsole, getGPUStackPlugin } from '@/plugins';
import type { AppPlugin } from '@/plugins/types';
import { didInitialStateProbe, probeAccessFlags } from '@/utils/access-probes';
import {
  readColumnSettings,
  readState,
  writeColumnSettings,
  writeState
} from '@/utils/localstore';
import { useAccessMarkedRoutes } from '@@/plugin-access';
import { useModel } from '@@/plugin-model';
import { ProLayout } from '@ant-design/pro-components';
import { CoreUIProvider, IconFont } from '@gpustack/core-ui';
import {
  Access,
  Outlet,
  dropByCacheKey,
  history,
  matchRoutes,
  request,
  useAccess,
  useAppData,
  useIntl,
  useLocation,
  useNavigate,
  type IRoute
} from '@umijs/max';
import { App, Button, ConfigProvider, Flex, Modal } from 'antd';
import { useAtom } from 'jotai';
import 'overlayscrollbars/overlayscrollbars.css';
import { Fragment, memo, useEffect, useMemo, useRef, useState } from 'react';
import { matchPath } from 'react-router-dom';
import { PageContainerInner } from '../pages/_components/page-box';
import AccessLayout from './access-layout';
import ErrorBoundary from './error-boundary';
import Exception from './Exception';
import { ExtraContent } from './extraRender';
import { hideEmptyMenuGroups } from './hide-empty-menu-groups';
import './Layout.css';
import { LogoIcon, SLogoIcon } from './Logo';
import SiderMenu from './sider-menu';

const CHECK_RESOURCE_PATH = [
  '/resources/workers',
  '/resources/clusters/list',
  '/resources/clusters/create'
];

type NewRoute = IRoute & {
  children?: IRoute[];
  routes?: IRoute[];
};

const loginPath = DEFAULT_ENTER_PAGE.login;

const GPU_SERVICE_MENU_KEY = 'gpuService';
const GPU_SERVICE_MENU_PATH = '/gpu-service';

const MODAL_CONFIG = { mask: { blur: false } };
const DRAWER_CONFIG = { mask: { blur: false } };
const PRO_LAYOUT_CONTENT_STYLE = { paddingBlock: 0, paddingInline: 0 };
const USER_CONFIG = { title: '', locale: true };
const NOT_FOUND_FALLBACK = <span>404 not found</span>;

interface MainContentShellProps {
  matchedRoute: any;
  notFound: React.ReactNode;
  noFound?: React.ReactNode;
  unAccessible?: React.ReactNode;
  noAccessible?: React.ReactNode;
  showAssistant: boolean;
  standaloneAssistant: boolean;
  renderOutlet: boolean;
  assistantActionContainer: HTMLSpanElement | null;
  setAssistantActionContainer: React.Dispatch<
    React.SetStateAction<HTMLSpanElement | null>
  >;
}

const MainContentShell = memo(
  ({
    matchedRoute,
    notFound,
    noFound,
    unAccessible,
    noAccessible,
    showAssistant,
    standaloneAssistant,
    renderOutlet,
    assistantActionContainer,
    setAssistantActionContainer
  }: MainContentShellProps) => (
    <Flex vertical style={{ height: '100vh', overflow: 'hidden' }}>
      <PluginExtraFields name="GlobalBanner" />
      <Flex style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
        <Flex vertical style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
          <Exception
            route={matchedRoute}
            notFound={notFound}
            noFound={noFound}
            unAccessible={unAccessible}
            noAccessible={noAccessible}
          >
            <PageContainerInner
              assistantActionRef={
                showAssistant ? setAssistantActionContainer : undefined
              }
            >
              <div style={standaloneAssistant ? { height: '100%' } : undefined}>
                {renderOutlet && <Outlet />}
              </div>
            </PageContainerInner>
          </Exception>
        </Flex>
        {showAssistant && (
          <Assistant actionContainer={assistantActionContainer} />
        )}
      </Flex>
    </Flex>
  )
);

const normalizeMenuPath = (path?: string): string =>
  typeof path === 'string' ? path.replace(/\/\*$/, '') : '';

const isMenuItemVisibleByGpuService = (
  item: { key?: string; path?: string },
  hasGpuServiceCluster: boolean
): boolean => {
  if (hasGpuServiceCluster) {
    return true;
  }
  return (
    item?.key !== GPU_SERVICE_MENU_KEY &&
    normalizeMenuPath(item?.path) !== GPU_SERVICE_MENU_PATH
  );
};

export const filterMenuData = <
  T extends { key?: string; path?: string; children?: T[] }
>(
  menuData: T[] | undefined,
  hasGpuServiceCluster: boolean,
  pluginShouldShowMenuItem?: AppPlugin['shouldShowMenuItem']
): T[] | undefined => {
  if (!Array.isArray(menuData)) {
    return menuData;
  }
  if (hasGpuServiceCluster && !pluginShouldShowMenuItem) {
    return menuData;
  }

  const context = { hasGpuServiceCluster };
  const filterItems = (items: T[]): T[] => {
    let changed = false;
    const nextItems = items.flatMap((item) => {
      if (
        !isMenuItemVisibleByGpuService(item, hasGpuServiceCluster) ||
        (pluginShouldShowMenuItem && !pluginShouldShowMenuItem(item, context))
      ) {
        changed = true;
        return [];
      }

      // Only prune groups that started with children and had every child
      // filtered out; ProLayout leaf pages (and `hideChildrenInMenu` routes)
      // can carry `children: []` and must stay visible.
      if (Array.isArray(item?.children) && item.children.length > 0) {
        const nextChildren = filterItems(item.children);
        if (nextChildren.length === 0) {
          changed = true;
          return [];
        }
        if (nextChildren !== item.children) {
          changed = true;
          return [{ ...item, children: nextChildren }];
        }
      }

      return [item];
    });
    return changed ? nextItems : items;
  };

  return filterItems(menuData);
};

// Filter out the routes that need to be displayed, where filterFn indicates the levels that should not be shown
const filterRoutes = (
  routes: IRoute[],
  filterFn: (route: IRoute) => boolean
): any[] => {
  if (routes.length === 0) {
    return [];
  }

  const newRoutes: NewRoute[] = [];
  for (const route of routes) {
    const newRoute = { ...route };
    if (filterFn(route)) {
      if (Array.isArray(newRoute.routes)) {
        newRoutes.push(...filterRoutes(newRoute.routes, filterFn));
      }
    } else {
      if (Array.isArray(newRoute.children)) {
        newRoute.children = filterRoutes(newRoute.children, filterFn);
        newRoute.routes = newRoute.children;
      }
      newRoutes.push(newRoute);
    }
  }

  return newRoutes;
};

const mapRoutes = (routes: IRoute[], role: string) => {
  if (routes.length === 0) {
    return [];
  }
  return routes.map((route) => {
    const newRoute: NewRoute = { ...route, role };
    if (route.originPath) {
      newRoute.path = route.originPath;
    }

    if (Array.isArray(route.routes)) {
      newRoute.routes = mapRoutes(route.routes, role);
    }

    if (Array.isArray(route.children)) {
      newRoute.children = mapRoutes(route.children, role);
    }

    return newRoute;
  });
};

export default (props: any) => {
  const [, contextHolder] = Modal.useModal();
  const { themeData, setUserSettings, userSettings } = useUserSettings();
  const [userInfo] = useAtom(userAtom);
  const [routeCache] = useAtom(routeCacheAtom);
  const [hasGpuServiceCluster] = useAtom(hasGpuServiceClusterAtom);
  const location = useLocation();
  const navigate = useNavigate();
  const intl = useIntl();
  const coreUIProviderProps = useMemo(
    () =>
      getCoreUIProviderProps(
        {
          theme: userSettings.theme,
          isDarkTheme: userSettings.isDarkTheme
        },
        intl
      ),
    [userSettings.theme, userSettings.isDarkTheme, intl]
  );
  const coreUIHooks = useMemo(
    () => ({
      ...coreUIProviderProps.hooks,
      useCurrentUser,
      useTableFetch
    }),
    [coreUIProviderProps.hooks]
  );
  const coreUIServices = useMemo(
    () => ({
      request: request,
      router: {
        push: (path: string) => navigate(path),
        replace: (path: string) => navigate(path, { replace: true }),
        goBack: () => navigate(-1)
      }
    }),
    [navigate]
  );
  const coreUILocalStore = useMemo(
    () => ({
      readColumnSettings,
      writeColumnSettings,
      readState,
      writeState
    }),
    []
  );
  const coreUIAccess = useMemo(() => ({ Access, useAccess }), []);
  const menuConfig = useMemo(
    () => ({
      locale: true,
      type: 'group' as const,
      collapsedWidth: 56
    }),
    []
  );
  const { clientRoutes } = useAppData();
  const requestResourceRef = useRef<boolean>(false);

  const { fetchResourceData, NoResourceModal, canAddResource } = useAddResource(
    {
      onCreated() {
        requestResourceRef.current = false;
      }
    }
  );

  const initialInfo = (useModel && useModel('@@initialState')) || {
    initialState: undefined,
    loading: false,
    setInitialState: null
  };

  const { initialState, loading, setInitialState } = initialInfo;
  const access = useAccess();
  const probedForUserRef = useRef<string | null>(null);

  // Capability probes are business requests. A setup/recovery shell must
  // resolve startup permission before issuing them on a SPA login.
  const currentUser = initialState?.currentUser;
  const username = currentUser?.username;
  const standaloneAssistant = Boolean(
    matchPath('/assistant', location.pathname)
  );
  const requiresPasswordChange =
    currentUser?.require_password_change || userInfo?.require_password_change;
  const showAssistant =
    !!username &&
    location.pathname !== loginPath &&
    !standaloneAssistant &&
    !requiresPasswordChange;
  const [assistantActionContainer, setAssistantActionContainer] =
    useState<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!username || !setInitialState || probedForUserRef.current === username)
      return;
    let current = true;
    const initialize = async () => {
      if (!(await canInitializeConsole(request)) || !current) return;
      probedForUserRef.current = username;
      if (didInitialStateProbe()) return;
      const accessFlags = await probeAccessFlags();
      if (current) {
        setInitialState((previous: any) => ({ ...previous, ...accessFlags }));
      }
    };
    initialize();
    return () => {
      current = false;
    };
  }, [username, setInitialState]);

  const formatMessage = (args: { id: string }) => {
    return intl.formatMessage({ id: args.id });
  };

  const initRouteCacheValue = (pathname: string) => {
    if (routeCache.get(pathname) === undefined && routeCachekey[pathname]) {
      setRouteCache(pathname, false);
    }
  };

  const dropRouteCache = (pathname: string) => {
    for (const key of routeCache.keys()) {
      if (key !== pathname && !routeCache.get(key) && routeCachekey[key]) {
        dropByCacheKey(key);
        routeCache.delete(key);
      }
    }
  };

  const runtimeConfig = {
    ...initialInfo,
    logout: async () => {
      await logout();
      navigate(loginPath);
    },
    showVersion: () => {},
    showShortcuts: () => {},
    notFound: NOT_FOUND_FALLBACK
  };

  const ConsoleGuard = getGPUStackPlugin()?.components?.ConsoleGuard;
  const Guard = ConsoleGuard || Fragment;
  const guardProps = ConsoleGuard
    ? { onLogout: runtimeConfig.logout, AccessLayout }
    : {};

  const coreUISlots = useMemo(() => ({ ExtraContent }), []);

  const handleToggleCollapse = (e: any) => {
    e.stopPropagation();
    setUserSettings({
      ...userSettings,
      collapsed: !userSettings.collapsed
    });
  };
  const role = initialState?.currentUser?.is_admin ? 'admin' : 'user';
  const mappedRoutes = useMemo(() => {
    const newRoutes = filterRoutes(
      // @ts-ignore
      clientRoutes.filter((route) => route.id === 'max-tabs'),
      (route) => {
        return (
          (!!route.isLayout && route.id !== '@@/global-layout') ||
          !!route.isWrapper
        );
      }
    );
    return mapRoutes(newRoutes, role);
  }, [clientRoutes, role]);
  const [route] = useAccessMarkedRoutes(mappedRoutes);

  // `route` MUST stay in the deps. `useAccessMarkedRoutes` re-marks
  // `unaccessible` whenever the access instance changes, and access is
  // recomputed on every `initialState` commit — which happens twice on
  // the SPA-login path (currentUser, then the probe backfill below).
  // Keying only on `location.pathname` froze `matchedRoute` on the
  // FIRST marking, so a route that later resolves to unaccessible kept
  // its stale `unaccessible: false` and `Exception`'s 403 auto-redirect
  // never fired — leaving the user parked on a page they can't see
  // (e.g. `/dashboard` in a Personal Org) with no way out but a manual
  // refresh. The memoized array is referentially stable between access
  // changes, so this does not recompute per render.
  const matchedRoute = useMemo(
    () => matchRoutes(route?.children || [], location.pathname)?.pop?.()?.route,
    [route, location.pathname]
  );

  // For ProLayout's menu only: `matchedRoute` keeps reading the original
  // `route` so `<Exception>` 403/404 handling stays decoupled from menu
  // visibility, while page titles keep working because `hideEmptyMenuGroups`
  // only marks empty groups `hideInMenu` rather than removing nodes from
  // ProLayout's `breadcrumbMap`. Memoized to avoid re-deriving `menuRoute` on
  // unrelated layout re-renders while `route` is unchanged.
  const menuRoute = useMemo(() => {
    if (!route?.children) {
      return route;
    }
    const children = hideEmptyMenuGroups(route.children);
    return { ...route, children, routes: children };
  }, [route]);

  const collapsed = useMemo(() => {
    return userSettings.collapsed || false;
  }, [userSettings.collapsed]);

  const renderMenuHeader = (logo: React.ReactNode, title: React.ReactNode) => {
    return <>{logo}</>;
  };

  const menuContentRender = (menuProps: any, defaultDom: React.ReactNode) => {
    const menuData = filterMenuData(
      menuProps?.menuData,
      hasGpuServiceCluster,
      getGPUStackPlugin()?.shouldShowMenuItem
    );
    return <SiderMenu {...menuProps} menuData={menuData}></SiderMenu>;
  };

  const onPageChange = async (route: any) => {
    const { location } = history;
    const { pathname } = location;

    // `canAddResource` is the hook's own access predicate, not
    // `currentUser.is_admin` — the raw field disagrees with the
    // routes the prompt sends you to (see use-add-resource).
    if (
      !CHECK_RESOURCE_PATH.includes(pathname) &&
      canAddResource &&
      !requestResourceRef.current &&
      !userSettings.hideAddResourceModal
    ) {
      requestResourceRef.current = true;
      await fetchResourceData();
    }

    initRouteCacheValue(pathname);
    dropRouteCache(pathname);

    // if user is not change password, redirect to change password page
    if (location.pathname !== loginPath && requiresPasswordChange) {
      history.push(loginPath);
      return;
    }

    // if user is not logged in, redirect to login page
    if (!initialState?.currentUser && location.pathname !== loginPath) {
      history.push(loginPath);
    } else if (location.pathname === '/') {
      // Pick a landing route the caller can actually see. Access
      // extensions can narrow ``canSeeAdmin`` to ``false`` even when
      // ``currentUser.is_admin`` is ``true``; pushing an admin to
      // ``/dashboard`` (gated by ``canSeeAdmin``) in that case
      // dead-ends in ``Exception`` 403 → redirect-to-``/`` →
      // re-push, looping into a blank screen. Honoring the resolved
      // predicate keeps the user on a route they can render.
      const pathname = access?.canSeeAdmin
        ? DEFAULT_ENTER_PAGE.adminForNormal
        : DEFAULT_ENTER_PAGE.user;
      history.push(pathname);
    }
  };

  const onMenuHeaderClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const pagepath = access?.canSeeAdmin
      ? DEFAULT_ENTER_PAGE.adminForNormal
      : DEFAULT_ENTER_PAGE.user;

    navigate(pagepath);
  };

  const onCollapse = (value: boolean) => {
    // only trigger by window resize
    if (!value) {
      return;
    }
    setUserSettings({
      ...userSettings,
      collapsed: value
    });
  };

  return (
    <ConfigProvider
      componentSize="large"
      theme={themeData}
      modal={MODAL_CONFIG}
      drawer={DRAWER_CONFIG}
    >
      {/* Supplies ConfigProvider-aware ``modal`` / ``message`` /
          ``notification`` to any component that asks for them with
          ``App.useApp()``. Without one, those render with the default algorithm
          and locale -- a light dialog with an untranslated "Cancel" while the
          app is in dark mode. ``component={false}`` keeps it from adding a DOM
          node that would change the layout.

          Module-level statics still render in antd's detached root.
          ``global.tsx`` supplies that root with ``AppThemeProvider``, which
          reads the same settings and theme configuration as this layout.
          This shares theme tokens, but not the page's locale or other React
          contexts. New component code should use ``App.useApp()``.

          antd 6 turns cssVar on by default, and App warns whenever cssVar meets
          ``component={false}``: with no DOM node, its cssVar class has nothing to
          attach to. Known and harmless here -- the class would only have carried
          App's own base style (color / fontSize / lineHeight / fontFamily, all of
          which body already provides), while message / modal / notification each
          attach their own. The warning is dev-only; devUseWarning is a noop in
          production builds. Left as is deliberately: switching to the default
          "div" would reintroduce the layout-changing node this prop exists to
          avoid, and would need the height chain rebuilt for ProLayout. */}
      <App component={false}>
        <CoreUIProvider
          {...coreUIProviderProps}
          hooks={coreUIHooks}
          services={coreUIServices}
          localStore={coreUILocalStore}
          access={coreUIAccess}
          slots={coreUISlots}
        >
          <Guard key={currentUser?.id} {...guardProps}>
            <DarkMask></DarkMask>
            <ProLayout
              fixSiderbar
              fixedHeader={false}
              headerRender={false}
              breadcrumbRender={false}
              route={menuRoute}
              location={location}
              title={USER_CONFIG.title}
              navTheme={userSettings.theme}
              layout="side"
              contentStyle={PRO_LAYOUT_CONTENT_STYLE}
              openKeys={false}
              disableMobile={true}
              siderWidth={220}
              menuFooterRender={() => (
                <Button
                  style={{
                    color: 'var(--ant-color-text-secondary)',
                    width: 32,
                    height: 32,
                    borderRadius: 'var(--border-radius-lg)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                  size="middle"
                  type={'text'}
                  onClick={handleToggleCollapse}
                >
                  <IconFont
                    type={collapsed ? 'icon-expand-left' : 'icon-expand-right'}
                    className="font-size-16"
                  />
                </Button>
              )}
              onCollapse={onCollapse}
              onMenuHeaderClick={onMenuHeaderClick}
              collapsed={userSettings.collapsed}
              onPageChange={onPageChange}
              formatMessage={formatMessage}
              menu={menuConfig}
              splitMenus={true}
              logo={
                <span
                  className={
                    collapsed
                      ? 'sider-brand-logo-stage sider-brand-logo-stage-collapsed'
                      : 'sider-brand-logo-stage'
                  }
                >
                  <LogoIcon />
                  <SLogoIcon />
                </span>
              }
              menuContentRender={menuContentRender}
              {...runtimeConfig}
              ErrorBoundary={ErrorBoundary}
            >
              <MainContentShell
                matchedRoute={matchedRoute}
                notFound={runtimeConfig?.notFound}
                noFound={runtimeConfig?.noFound}
                unAccessible={runtimeConfig?.unAccessible}
                noAccessible={runtimeConfig?.noAccessible}
                showAssistant={showAssistant}
                standaloneAssistant={standaloneAssistant}
                renderOutlet={Boolean(
                  !standaloneAssistant || (username && !requiresPasswordChange)
                )}
                assistantActionContainer={assistantActionContainer}
                setAssistantActionContainer={setAssistantActionContainer}
              />
              {NoResourceModal}
              {contextHolder}
            </ProLayout>
          </Guard>
        </CoreUIProvider>
      </App>
    </ConfigProvider>
  );
};
