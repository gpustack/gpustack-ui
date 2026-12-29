import { ComponentType } from 'react';

/**
 * routes
 */
export interface RouteConfig {
  path: string;
  component?: ComponentType;
  routes?: RouteConfig[];
  [key: string]: any;
}

export interface MenuItemFilterCandidate {
  key?: string;
  name?: string;
  path?: string;
  children?: MenuItemFilterCandidate[];
  [key: string]: any;
}

export interface MenuItemFilterContext {
  hasGpuServiceCluster: boolean;
}

/**
 * dependency kit passed from host to plugin's custom login component
 */
export interface LoginKit {
  useLocalAuth: (opts: any) => {
    handleLogin: (values: any) => void;
    submitLoading: boolean;
  };
  useSSOAuth: (opts: any) => {
    options: {
      // Active external auth provider (e.g. ``{type: "CAS", login_url:
      // "/auth/cas/login"}``) or ``null`` when only local login is
      // configured. The login UI renders an SSO button only when this
      // is non-null and navigates to ``login_url``.
      external_auth: {
        type: string;
        login_url: string;
        display_name: string;
      } | null;
      first_time_setup: boolean;
      get_initial_password_command: string;
    };
    // Provider label for the SSO button: ``display_name`` if the backend
    // set one, else the provider ``type``, else ``SSO``. Prefer this over
    // reading ``external_auth`` — the fallback chain lives in the hook.
    displayName: string;
    loginWithExternalAuth: () => void;
  };
  userInfo: any;
  setUserInfo: (info: any) => void;
  fetchUserInfo: () => Promise<any>;
  checkDefaultPage: (userInfo: any, replace: boolean) => Promise<void>;
  initialPassword: string;
  setInitialPassword: (val: string) => void;
  decryptInitialPassword: (encrypted: string) => string;
  updatePassword: (data: any) => Promise<any>;
  passwordReg: RegExp;
  onPasswordChanged: () => void;
  resetPasswordUrl: string;
  formLogoUrl: string;
}

/**
 * login module configuration
 */
export interface LoginPlugin {
  shouldUseCustomLogin?: (enterpriseSettings: any) => boolean;
  CustomLoginComponent?: ComponentType<{ kit: LoginKit }>;
  /**
   * Seam for plugins to override the default landing path after login.
   * Returning a path overrides both the admin and non-admin defaults;
   * returning null/undefined falls back to the built-in behavior.
   */
  resolveDefaultPath?: (
    userInfo: any,
    ctx: { request: <T = any>(url: string, options?: any) => Promise<T> }
  ) => Promise<string | null | undefined> | string | null | undefined;
  /**
   * Lifecycle hook fired inside `fetchUserInfo` after the server
   * confirms identity but before any caller (boot path, LoginForm)
   * commits that identity to `initialState`.
   *
   * The host's access function is memoized on `initialState` and
   * runs exactly once per commit. Plugins that maintain
   * identity-scoped caches (e.g. an org context cache the access
   * predicate reads from) MUST seed those caches synchronously
   * here — any work that happens after the caller's
   * `setInitialState` won't influence the access predicate until
   * the next identity change.
   *
   * Errors thrown from the hook are swallowed and logged; they
   * never block fetchUserInfo.
   */
  onUserFetched?: (
    userInfo: any,
    ctx: { request: <T = any>(url: string, options?: any) => Promise<T> }
  ) => Promise<void> | void;
}

/**
 * resolved logo URLs for sidebar and collapsed-state mini icon
 */
export interface LogoSet {
  sidebarLogo?: string;
  miniLogo?: string;
}

/**
 * branding module configuration
 */
export interface BrandingPlugin {
  ConfigPage?: ComponentType;
  resolveLogos?: (userSettings: any, isDarkTheme: boolean) => LogoSet;
}

/**
 * One section of the Settings page: an entry in its rail and the content
 * shown when the entry is selected. The host mounts its own sections and a
 * plugin's side by side on the one page.
 */
export interface SettingsSection {
  /**
   * Stable id, also the `active_tab` query value that selects the section.
   * Unique across the host and every plugin; a plugin section that takes a
   * host section's key is dropped, the host's key being the contract.
   */
  key: string;
  /** Locale key of the rail label, resolved through the host's intl. */
  labelId: string;
  icon?: React.ReactNode;
  /** Locale key of an annotation after the label, e.g. an "experimental" tag. */
  tagId?: string;
  component: ComponentType;
  /**
   * Where the section sits in the rail: ascending, lowest first, 0 when
   * unset. A section of equal order keeps its declared place, the host's
   * before a plugin's. A plugin that leads the rail sets a negative order
   * rather than the host reserving slots for it.
   */
  order?: number;
  /**
   * Whether the section is offered at all, read when the page lists the
   * sections: a feature behind a licence or a flag has no rail entry while
   * it is off, rather than an entry that opens on nothing.
   */
  visible?: () => boolean;
}

/**
 * settings module configuration: sections the host mounts on its Settings
 * page, reached from the gear in the header.
 */
export interface SettingsPlugin {
  sections?: SettingsSection[];
}

/**
 * localization configuration
 */
export interface LocalesConfig {
  [locale: string]: Record<string, any>;
}

/**
 * lazily fetched language packs, one async chunk per entry. A plugin puts the
 * languages that carry the bulk of its usage in `locales` (bundled with the
 * plugin) and the rest here, so a boot in English does not pay for the others.
 */
export interface LocaleLoaders {
  [locale: string]: () => Promise<{ default: Record<string, any> }>;
}

/**
 * runtime context passed to plugin lifecycle hooks
 */
export interface AppPluginContext {
  request: <T = any>(url: string, options?: Record<string, any>) => Promise<T>;
  /** Public pages must initialize without signed-in identity or tenant probes. */
  isPublicPage?: boolean;
  setUserSettings?: (value: Record<string, any>) => void;
  setStorageUserSettings?: (value: Record<string, any>) => void;
  defaultColorPrimary?: string;
}

/**
 * application plugin interface
 */
export interface AppPlugin {
  /** Whether business capability and administrator startup requests may run. */
  canInitializeConsole?: (
    context: Pick<AppPluginContext, 'request'>
  ) => boolean | Promise<boolean>;

  /** Exact router paths that can initialize without a management session. */
  publicRoutes?: string[];

  /**
   * application initialization hook
   * called when the application starts, can return initialization data
   */
  onAppInit?: (
    context: AppPluginContext
  ) => Promise<Record<string, any>> | Record<string, any>;

  /**
   * application ready hook
   * called when the application is fully loaded
   */
  onAppReady?: () => void | Promise<void>;

  /**
   * login module
   */
  login?: LoginPlugin;

  /**
   * branding module
   */
  branding?: BrandingPlugin;

  /**
   * settings page sections
   */
  settings?: SettingsPlugin;

  /**
   * localization configuration
   */
  locales?: LocalesConfig;

  /**
   * localization packs fetched on demand, for the languages kept out of `locales`
   */
  localeLoaders?: LocaleLoaders;

  /**
   * routes extension
   */
  routes?: RouteConfig[];

  /**
   * Optional per-item predicate for filtering sidebar menu entries.
   * Combined with the host's built-in visibility checks via logical AND
   * in a single recursive pass (`hostVisible && pluginVisible`).
   */
  shouldShowMenuItem?: (
    item: MenuItemFilterCandidate,
    context: MenuItemFilterContext
  ) => boolean;

  /**
   * components extension
   */
  components?: Record<string, ComponentType<any>>;

  /**
   * Hooks extension
   */
  hooks?: Record<string, (...args: unknown[]) => unknown>;

  /**
   * other custom fields for future extensions
   */
  [key: string]: any;
}

/**
 * plugin manager interface
 */
export interface IPluginManager {
  register(name: string, plugin: AppPlugin): void;
  get(name: string): AppPlugin | undefined;
  has(name: string): boolean;
  getAll(): Map<string, AppPlugin>;
}
