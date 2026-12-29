import {
  CheckOutlined,
  CloseCircleFilled,
  SearchOutlined
} from '@ant-design/icons';
import { IconFont, OverlayScroller } from '@gpustack/core-ui';
import { useIntl, useLocation, useNavigate } from '@umijs/max';
import { Tooltip } from 'antd';
import { createStyles } from 'antd-style';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { createPortal } from 'react-dom';
import {
  flattenSiderMenuItems,
  orderQuickFindItems,
  searchFlatSiderMenuItems,
  type FlatSiderMenuItem,
  type SiderMenuItem
} from './sider-menu-filter';

const RECENT_STORAGE_KEY = 'gpustack:sider-quick-find-recent';
const MAX_RECENT_ITEMS = 5;

const isMacPlatform = (): boolean => {
  if (typeof navigator === 'undefined') {
    return false;
  }
  return /mac|iphone|ipad|ipod/i.test(
    navigator.platform || navigator.userAgent || ''
  );
};

const isEditorTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof Element)) {
    return false;
  }
  return Boolean(target.closest('.monaco-editor, .cm-editor'));
};

const readRecentPaths = (): string[] => {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string')
      : [];
  } catch {
    return [];
  }
};

const getNextRecentPaths = (path: string, prev: string[]): string[] =>
  [path, ...prev.filter((p) => p !== path)].slice(0, MAX_RECENT_ITEMS);

const writeRecentPaths = (paths: string[]): void => {
  try {
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(paths));
  } catch {
    // Ignore storage quota or private-mode failures.
  }
};

interface SiderMenuSearchProps {
  menuData: SiderMenuItem[];
  collapsed: boolean;
  onPreloadRoute?: (path: string) => void;
}

const useStyles = createStyles(({ css, token }) => {
  return {
    triggerWrapper: css`
      flex-shrink: 0;
      margin: 0 var(--sider-gutter-inline, 12px) 6px 0;
      overflow: hidden;
    `,
    triggerButton: css`
      position: relative;
      width: 100%;
      min-width: calc(
        var(--sider-expanded-width, 220px) - var(--sider-gutter-inline, 12px) *
          2
      );
      height: 32px;
      padding-inline: calc(var(--sider-menu-item-padding-inline, 12px) - 1px)
        39px;
      display: flex;
      align-items: center;
      justify-content: flex-start;
      border-radius: var(--border-radius-base);
      border: 1px solid transparent;
      background-color: var(--ant-color-fill-tertiary);
      color: var(--color-sider-item-text);
      font-size: var(--font-size-base);
      overflow: hidden;
      white-space: nowrap;
      cursor: pointer;
      transition:
        background-color ${token.motionDurationMid} ${token.motionEaseInOut},
        border-color ${token.motionDurationMid} ${token.motionEaseInOut},
        color ${token.motionDurationMid} ${token.motionEaseInOut};

      &:hover {
        background-color: var(--ant-color-fill-secondary);
        color: var(--ant-color-text);
      }

      &:hover kbd,
      &:focus-visible kbd {
        opacity: 1;
      }

      &:focus-visible {
        outline: 2px solid var(--ant-color-primary);
        outline-offset: -2px;
      }
    `,
    triggerButtonCollapsed: css`
      width: 32px;
      min-width: 0;
      margin-left: calc(var(--sider-menu-item-padding-inline, 12px) - 8px);
      padding-inline: 7px;
      border-radius: var(--border-radius-lg);
      border-color: var(--ant-color-border);
      background-color: var(--ant-color-bg-container);
      color: var(--ant-color-text);

      &:hover {
        border-color: var(--ant-color-primary-hover);
        background-color: var(--ant-color-bg-container);
        color: var(--ant-color-primary-hover);
      }

      .sider-search-text {
        opacity: 0;
        text-overflow: clip;
        transition: none;
      }

      kbd {
        opacity: 0 !important;
        pointer-events: none;
      }
    `,
    triggerLeft: css`
      display: inline-flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      min-width: 0;
      overflow: hidden;

      .anticon {
        font-size: var(--sider-menu-icon-size, 16px);
        flex-shrink: 0;
      }
    `,
    triggerText: css`
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      opacity: 1;
      transition: opacity ${token.motionDurationFast} ${token.motionEaseOut};
    `,
    kbd: css`
      position: absolute;
      right: 8px;
      top: 50%;
      transform: translateY(-50%);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 20px;
      padding: 0 5px;
      border-radius: var(--border-radius-base);
      border: 1px solid var(--ant-color-border);
      background-color: transparent;
      color: var(--ant-color-text-tertiary);
      font-family: var(--ant-font-family);
      font-size: 11px;
      line-height: 1;
      font-weight: var(--font-weight-medium);
      opacity: 0;
      transition: opacity 0.15s ease;
      user-select: none;
    `,
    backdrop: css`
      position: fixed;
      inset: 0;
      z-index: 1059;
      background-color: rgba(0, 0, 0, 0.08);

      html[data-theme='realDark'] & {
        background-color: rgba(0, 0, 0, 0.42);
      }
    `,
    panel: css`
      position: fixed;
      z-index: 1060;
      width: 360px;
      max-width: calc(100vw - 16px);
      display: flex;
      flex-direction: column;
      background-color: ${token.colorBgElevated};
      border-radius: var(--border-radius-modal);
      box-shadow: ${token.boxShadowSecondary};
      overflow: hidden;

      html[data-theme='realDark'] & {
        background-clip: border-box;
        border: 1px solid var(--color-border-overlay);
      }
    `,
    panelHeader: css`
      display: flex;
      align-items: center;
      gap: 10px;
      height: 46px;
      padding: 0 12px 0 14px;
      border-bottom: 1px solid ${token.colorSplit};
      flex-shrink: 0;
    `,
    panelSearchIcon: css`
      font-size: 15px;
      color: ${token.colorTextTertiary};
      flex-shrink: 0;
    `,
    panelInput: css`
      flex: 1;
      min-width: 0;
      height: 100%;
      border: 0;
      outline: 0;
      background: transparent;
      color: ${token.colorText};
      font-size: 14px;
      font-family: ${token.fontFamily};

      &::placeholder {
        color: ${token.colorTextTertiary};
      }
    `,
    clearButton: css`
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: 0;
      padding: 2px;
      background: transparent;
      color: ${token.colorTextQuaternary};
      cursor: pointer;
      font-size: 13px;

      &:hover {
        color: ${token.colorTextSecondary};
      }
    `,
    escButton: css`
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 22px;
      padding: 0 6px;
      border-radius: var(--border-radius-base);
      border: 1px solid ${token.colorBorder};
      background-color: ${token.colorFillQuaternary};
      color: ${token.colorTextSecondary};
      font-family: ${token.fontFamily};
      font-size: 11px;
      line-height: 1;
      font-weight: var(--font-weight-medium);
      cursor: pointer;

      &:hover {
        background-color: ${token.colorFillTertiary};
        color: ${token.colorText};
      }
    `,
    list: css`
      padding: 6px;
    `,
    option: css`
      width: 100%;
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 10px;
      border: 0;
      border-radius: 8px;
      background: transparent;
      text-align: left;
      cursor: pointer;
      color: ${token.colorText};
      transition: background-color 0.1s ease;

      &[data-active='true'] {
        background-color: ${token.colorFillTertiary};
      }
    `,
    optionIcon: css`
      font-size: 16px;
      width: 20px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: ${token.colorTextSecondary};
      flex-shrink: 0;
    `,
    optionText: css`
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 1px;
    `,
    optionTitle: css`
      font-size: 14px;
      line-height: 20px;
      font-weight: var(--font-weight-medium);
      color: ${token.colorText};
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    `,
    optionGroup: css`
      font-size: 12px;
      line-height: 16px;
      color: ${token.colorTextTertiary};
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    `,
    currentMark: css`
      flex-shrink: 0;
      font-size: 12px;
      color: ${token.colorTextTertiary};
    `,
    empty: css`
      padding: 28px 16px;
      text-align: center;
      font-size: 13px;
      color: ${token.colorTextTertiary};
    `
  };
});

const SiderMenuSearch: React.FC<SiderMenuSearchProps> = ({
  menuData,
  collapsed,
  onPreloadRoute
}) => {
  const { styles, cx } = useStyles();
  const intl = useIntl();
  const location = useLocation();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentPaths, setRecentPaths] = useState<string[]>(readRecentPaths);
  const [anchorPos, setAnchorPos] = useState({ top: 56, left: 10 });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const shortcutLabel = useMemo(() => (isMacPlatform() ? '⌘K' : 'Ctrl K'), []);

  const searchPlaceholder = intl.formatMessage({
    id: 'common.menu.search.placeholder'
  });

  const flatItems = useMemo(
    () => flattenSiderMenuItems(menuData || []),
    [menuData]
  );

  const visibleItems = useMemo(() => {
    if (query.trim().length > 0) {
      return searchFlatSiderMenuItems(flatItems, query);
    }
    return orderQuickFindItems(flatItems, recentPaths);
  }, [flatItems, query, recentPaths]);

  const computeAnchorPosition = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) {
      setAnchorPos({ top: 56, left: 10 });
      return;
    }
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - 368));
    const top = Math.max(8, rect.top - 2);
    setAnchorPos({ top, left });
  }, []);

  const openPanel = useCallback(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : triggerRef.current;
    computeAnchorPosition();
    setQuery('');
    setActiveIndex(0);
    setOpen(true);
  }, [computeAnchorPosition]);

  const closePanel = useCallback((restoreFocus = true) => {
    setOpen(false);
    setQuery('');
    if (restoreFocus) {
      const target = previousFocusRef.current || triggerRef.current;
      previousFocusRef.current = null;
      requestAnimationFrame(() => {
        if (target?.isConnected) {
          target.focus();
        } else {
          triggerRef.current?.focus();
        }
      });
    } else {
      previousFocusRef.current = null;
    }
  }, []);

  const handleSelectItem = useCallback(
    (item: FlatSiderMenuItem) => {
      const next = getNextRecentPaths(item.path, recentPaths);
      setRecentPaths(next);
      writeRecentPaths(next);
      closePanel(false);
      if (item.target === '_blank') {
        window.open(item.path, '_blank', 'noopener,noreferrer');
      } else {
        navigate(item.path);
      }
    },
    [closePanel, navigate, recentPaths]
  );

  // Focus input on open and keep anchor aligned on viewport resize.
  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    window.addEventListener('resize', computeAnchorPosition);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', computeAnchorPosition);
    };
  }, [open, computeAnchorPosition]);

  // Global Cmd+K / Ctrl+K shortcut to toggle Quick Find and Escape to close.
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (open && event.key === 'Escape') {
        event.preventDefault();
        closePanel();
        return;
      }
      if (
        !(event.metaKey || event.ctrlKey) ||
        event.altKey ||
        event.shiftKey ||
        event.key.toLowerCase() !== 'k'
      ) {
        return;
      }
      if (!open && isEditorTarget(event.target)) {
        return;
      }
      event.preventDefault();
      if (open) {
        closePanel();
      } else {
        openPanel();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [open, openPanel, closePanel]);

  const handleDialogKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closePanel();
        return;
      }
      if (event.key !== 'Tab' || !panelRef.current) {
        return;
      }
      const focusables = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'input:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (!focusables.length) {
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    },
    [closePanel]
  );

  // Reset active highlight when query or results change.
  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  // Keep active keyboard row scrolled into view.
  useEffect(() => {
    if (!open) {
      return;
    }
    const el = optionRefs.current[activeIndex];
    el?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex, open]);

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closePanel();
      return;
    }
    if (!visibleItems.length) {
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % visibleItems.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex(
        (prev) => (prev - 1 + visibleItems.length) % visibleItems.length
      );
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const chosen = visibleItems[activeIndex];
      if (chosen) {
        handleSelectItem(chosen);
      }
    }
  };

  const isCurrentRoute = (item: FlatSiderMenuItem): boolean =>
    location.pathname === item.path ||
    Boolean(item.subMenu?.includes(location.pathname));

  return (
    <div className={styles.triggerWrapper}>
      <Tooltip
        title={collapsed ? `${searchPlaceholder} (${shortcutLabel})` : ''}
        placement="right"
      >
        <button
          ref={triggerRef}
          type="button"
          className={cx(styles.triggerButton, {
            [styles.triggerButtonCollapsed]: collapsed
          })}
          aria-label={searchPlaceholder}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={openPanel}
        >
          <span className={styles.triggerLeft}>
            <SearchOutlined />
            <span className={cx(styles.triggerText, 'sider-search-text')}>
              {searchPlaceholder}
            </span>
          </span>
          <kbd className={styles.kbd}>{shortcutLabel}</kbd>
        </button>
      </Tooltip>

      {open &&
        createPortal(
          <>
            <div
              className={styles.backdrop}
              onClick={() => closePanel()}
              aria-hidden="true"
            />
            <div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-label={searchPlaceholder}
              className={styles.panel}
              style={{ top: anchorPos.top, left: anchorPos.left }}
              onKeyDown={handleDialogKeyDown}
            >
              <div className={styles.panelHeader}>
                <SearchOutlined className={styles.panelSearchIcon} />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleInputKeyDown}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  aria-controls="sider-quick-find-list"
                  className={styles.panelInput}
                />
                {query ? (
                  <button
                    type="button"
                    className={styles.clearButton}
                    aria-label="Clear"
                    onClick={() => {
                      setQuery('');
                      inputRef.current?.focus();
                    }}
                  >
                    <CloseCircleFilled />
                  </button>
                ) : null}
                <button
                  type="button"
                  className={styles.escButton}
                  onClick={() => closePanel()}
                >
                  Esc
                </button>
              </div>
              <OverlayScroller
                styles={{
                  wrapper: {
                    maxHeight: 'min(400px, calc(100vh - 120px))',
                    paddingInline: 0
                  }
                }}
              >
                <div
                  id="sider-quick-find-list"
                  role="listbox"
                  className={styles.list}
                >
                  {visibleItems.length === 0 ? (
                    <div className={styles.empty}>
                      {intl.formatMessage({ id: 'common.search.empty' })}
                    </div>
                  ) : (
                    visibleItems.map((item, idx) => {
                      const current = isCurrentRoute(item);
                      const active = idx === activeIndex;
                      return (
                        <button
                          key={item.key}
                          ref={(el) => {
                            optionRefs.current[idx] = el;
                          }}
                          type="button"
                          role="option"
                          aria-selected={active}
                          data-active={active ? 'true' : 'false'}
                          className={styles.option}
                          onMouseEnter={() => {
                            setActiveIndex(idx);
                            onPreloadRoute?.(item.path);
                          }}
                          onClick={() => handleSelectItem(item)}
                        >
                          <span className={styles.optionIcon}>
                            <IconFont
                              type={
                                current
                                  ? item.selectedIcon || item.defaultIcon || ''
                                  : item.defaultIcon || ''
                              }
                            />
                          </span>
                          <span className={styles.optionText}>
                            <span className={styles.optionTitle}>
                              {item.name}
                            </span>
                            {item.groupName ? (
                              <span className={styles.optionGroup}>
                                {item.groupName}
                              </span>
                            ) : null}
                          </span>
                          {current ? (
                            <CheckOutlined className={styles.currentMark} />
                          ) : null}
                        </button>
                      );
                    })
                  )}
                </div>
              </OverlayScroller>
            </div>
          </>,
          document.body
        )}
    </div>
  );
};

export default SiderMenuSearch;
