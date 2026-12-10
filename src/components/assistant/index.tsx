// Compose the drawer and standalone workspace. Keep turn state in useConversation
// and message rendering in ConversationMessages.

import {
  CloseOutlined,
  ExportOutlined,
  PlusOutlined,
  SettingOutlined
} from '@ant-design/icons';
import { preloadYamlEditor } from '@gpustack/core-ui/yaml-editor';
import { useAccess, useIntl, useLocation, useNavigate } from '@umijs/max';
import { Button, Flex, Spin, Tooltip } from 'antd';
import {
  Suspense,
  lazy,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';
import { createPortal } from 'react-dom';
import {
  DEFAULT_CONTEXT_MESSAGES,
  getAssistantModels,
  isAssistantModelAvailable,
  pickDefaultAssistantModel,
  type AssistantModel,
  type ToolRounds
} from './api';
import AssistantIcon from './assistant-icon';
import { AssistantNavigationContext, hashUrl } from './assistant-link';
import AssistantSettings from './assistant-settings';
import AssistantShell from './assistant-shell';
import Composer from './composer-input';
import ComposerPicker, { type AssistantModelList } from './composer-picker';
import ConversationMessages from './conversation-messages';
import {
  DeploymentLogsContext,
  type DeploymentLogTarget
} from './deployment-progress';
import styles from './index.module.less';
import { useAssistantModel } from './use-assistant-model';
import { useConversation } from './use-conversation';

const ViewLogsModal = lazy(
  () => import('@/pages/llmodels/components/view-logs-modal')
);

export default function Assistant({
  actionContainer,
  mode = 'drawer'
}: {
  mode?: 'drawer' | 'standalone';
  actionContainer?: HTMLElement | null;
}) {
  const { selection, scope, save, rounds, contextMessages } =
    useAssistantModel();
  const standalone = mode === 'standalone';
  // Wait for the organization atom to hydrate before consuming a scoped handoff.
  const [ready, setReady] = useState(!standalone);
  useEffect(() => {
    if (standalone) setReady(true);
  }, [standalone]);
  if (!scope || !ready) return null;
  return (
    <AssistantWorkspace
      key={mode + scope}
      scope={scope}
      standalone={standalone}
      actionContainer={actionContainer}
      savedSelection={selection}
      onSelectModel={save}
      rounds={rounds}
      contextMessages={contextMessages}
    />
  );
}

function AssistantWorkspace({
  scope,
  standalone,
  actionContainer,
  savedSelection,
  onSelectModel,
  rounds,
  contextMessages = DEFAULT_CONTEXT_MESSAGES
}: {
  actionContainer?: HTMLElement | null;
  scope: string;
  standalone: boolean;
  savedSelection?: AssistantModel;
  onSelectModel: (model: AssistantModel, onlyIfUnset?: boolean) => void;
  rounds: ToolRounds;
  contextMessages?: number;
}) {
  const intl = useIntl();
  const { key: routeKey } = useLocation();
  const navigate = useNavigate();
  const t = (id: string) => intl.formatMessage({ id: `assistant.${id}` });
  const { canSeeOrgAdmin } = useAccess();
  const [open, setOpen] = useState(standalone);
  const [modelList, setModelList] = useState<AssistantModelList>({
    status: 'loading'
  });
  const models = modelList.status === 'loaded' ? modelList.models : undefined;
  const selection =
    savedSelection &&
    models &&
    isAssistantModelAvailable(savedSelection, models)
      ? savedSelection
      : undefined;
  const unavailableSelection = !!savedSelection && !!models && !selection;
  const modelRequest = useRef<AbortController>();
  const [logTarget, setLogTarget] = useState<DeploymentLogTarget>();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [viewport, setViewport] = useState(() =>
    typeof window === 'undefined' ? 0 : window.innerWidth
  );
  const [panelWidth, setPanelWidth] = useState(600);
  const [otherDrawerOpen, setOtherDrawerOpen] = useState(false);
  const visibleOpen = open && !otherDrawerOpen;
  // Reserve the expanded console sidebar, page gutters and room for the topbar.
  const maxPanelWidth = Math.min(900, viewport - 220 - 48 - 520);
  const canPin = maxPanelWidth >= 360;
  const docked = !standalone && visibleOpen && canPin;
  const dockWidth = Math.min(panelWidth, maxPanelWidth);
  const drawerWidth = standalone
    ? viewport
    : docked
      ? dockWidth
      : Math.min(720, viewport);

  const {
    draft,
    messages,
    logIndex,
    sending,
    transferring,
    canPopOut,
    handleSend,
    stop,
    reset,
    handlePopOut
  } = useConversation({
    scope,
    standalone,
    selection,
    rounds,
    contextMessages
  });
  const { openRequest, editor } = draft;
  const { inputRef } = editor;
  const { entries } = messages;

  const loadModels = async () => {
    modelRequest.current?.abort();
    const controller = new AbortController();
    modelRequest.current = controller;
    setModelList((previous) =>
      previous.status === 'loaded' ? previous : { status: 'loading' }
    );
    let nextModels;
    try {
      nextModels = await getAssistantModels(controller.signal);
    } catch {
      if (!controller.signal.aborted)
        setModelList((previous) =>
          previous.status === 'loaded' ? previous : { status: 'error' }
        );
      return;
    }
    if (controller.signal.aborted) return;
    setModelList({ status: 'loaded', models: nextModels });
    if (!savedSelection) {
      const model = pickDefaultAssistantModel(nextModels);
      if (model) onSelectModel(model, true);
    }
  };

  const prepareWorkspace = () => {
    void loadModels();
    // JsonEditor uses the same lazy Monaco bundle. Fetch it during the
    // conversation so expanding the first editable card need not wait for it.
    if (canSeeOrgAdmin) void preloadYamlEditor();
  };

  useEffect(() => {
    if (!standalone) return;
    prepareWorkspace();
  }, []);

  const handleOpen = () => {
    if (open) return;
    setOpen(true);
    prepareWorkspace();
  };

  useEffect(() => () => modelRequest.current?.abort(), []);
  useEffect(() => {
    const onResize = () => setViewport(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  useLayoutEffect(() => {
    if (standalone || !open) return;
    const update = () => {
      setOtherDrawerOpen(
        !!document.querySelector(
          '.ant-drawer.ant-drawer-open:not(.gpustack-assistant-drawer)'
        )
      );
    };
    update();
    const selector = '.ant-drawer:not(.gpustack-assistant-drawer)';
    const includesDrawer = (node: Node) =>
      node instanceof window.Element &&
      (node.matches(selector) || !!node.querySelector(selector));
    const observer = new window.MutationObserver((mutations) => {
      if (
        mutations.some((mutation) =>
          mutation.type === 'attributes'
            ? mutation.target instanceof window.Element &&
              mutation.target.matches(selector)
            : [...mutation.addedNodes, ...mutation.removedNodes].some(
                includesDrawer
              )
        )
      )
        update();
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributeFilter: ['class']
    });
    return () => observer.disconnect();
  }, [open, standalone]);
  useEffect(() => {
    if (!openRequest) return;
    if (standalone) setLogTarget(undefined);
    else handleOpen();
    draft.attachLogs();
  }, [openRequest]);
  useEffect(() => {
    if (open && openRequest) inputRef.current?.focus({ preventScroll: true });
  }, [open, openRequest]);
  useEffect(() => {
    setLogTarget(undefined);
    draft.cancelReplacement();
  }, [routeKey]);

  const handleClose = () => {
    modelRequest.current?.abort();
    draft.cancelReplacement();
    setOpen(false);
  };
  const handleModelManagement = (path: string) => {
    if (standalone) {
      window.open(hashUrl(path), '_blank', 'noopener,noreferrer');
      return;
    }
    handleClose();
    navigate(path);
  };
  const handleViewLogs = (target: DeploymentLogTarget) => {
    setLogTarget(target);
    if (!standalone && !docked) handleClose();
  };

  const modelRequired = unavailableSelection
    ? 'settings.unavailable'
    : !selection && models && entries.length
      ? 'composer.required'
      : undefined;
  if (standalone && transferring) return <Spin />;

  return (
    <DeploymentLogsContext.Provider value={handleViewLogs}>
      {logTarget && (
        <Suspense fallback={null}>
          <ViewLogsModal
            key={logTarget.url}
            {...logTarget}
            open
            onCancel={() => setLogTarget(undefined)}
          />
        </Suspense>
      )}
      {!standalone &&
        actionContainer &&
        createPortal(
          <Tooltip
            title={<span style={{ whiteSpace: 'nowrap' }}>{t('title')}</span>}
          >
            <Button
              type="text"
              size="small"
              icon={<AssistantIcon size={24} />}
              className={styles.headerAction}
              style={{ width: 28, height: 28 }}
              aria-label={t('title')}
              aria-pressed={open}
              onClick={open ? handleClose : handleOpen}
            />
          </Tooltip>,
          actionContainer
        )}
      <AssistantNavigationContext.Provider
        value={standalone ? 'standalone' : handleClose}
      >
        <AssistantShell
          standalone={standalone}
          docked={canPin}
          dockWidth={dockWidth}
          maxPanelWidth={maxPanelWidth}
          setPanelWidth={setPanelWidth}
          otherDrawerOpen={otherDrawerOpen}
          visibleOpen={visibleOpen}
          restoreFocus={!logTarget && !otherDrawerOpen}
          afterOpenChange={(visible) => {
            if (visible && openRequest)
              inputRef.current?.focus({ preventScroll: true });
          }}
          title={
            <Flex justify="space-between" align="center" gap="small">
              <span style={{ whiteSpace: 'nowrap' }}>{t('title')}</span>
              <Flex gap="small" align="center">
                <Tooltip title={t('newConversation')}>
                  <Button
                    size="small"
                    type="text"
                    className={styles.drawerAction}
                    icon={<PlusOutlined />}
                    aria-label={t('newConversation')}
                    disabled={transferring}
                    onClick={reset}
                  />
                </Tooltip>
                <Tooltip title={t('settings.title')}>
                  <Button
                    size="small"
                    type="text"
                    className={styles.drawerAction}
                    icon={<SettingOutlined />}
                    aria-label={t('settings.title')}
                    onClick={() => setSettingsOpen(true)}
                  />
                </Tooltip>
                {!standalone && (
                  <>
                    <Tooltip title={t('openInNewTab')}>
                      <Button
                        size="small"
                        type="text"
                        className={styles.drawerAction}
                        icon={<ExportOutlined />}
                        aria-label={t('openInNewTab')}
                        disabled={!canPopOut}
                        onClick={() => handlePopOut(handleClose)}
                      />
                    </Tooltip>
                    <Tooltip title={t('close')}>
                      <Button
                        size="small"
                        type="text"
                        className={styles.drawerAction}
                        icon={<CloseOutlined />}
                        aria-label={t('close')}
                        onClick={handleClose}
                      />
                    </Tooltip>
                  </>
                )}
              </Flex>
            </Flex>
          }
          onClose={handleClose}
          footer={
            <Composer
              draft={editor}
              drawerWidth={drawerWidth}
              sending={sending}
              transferring={transferring}
              logIndex={logIndex}
              showWelcome={!entries.length && !!selection}
              modelRequired={modelRequired}
              hasSelection={!!selection}
              onSend={() => void handleSend()}
              onStop={stop}
              picker={
                open && (
                  <ComposerPicker
                    list={modelList}
                    selection={selection}
                    disabled={sending}
                    canManageModels={canSeeOrgAdmin}
                    onSelect={onSelectModel}
                    onRefresh={loadModels}
                  />
                )
              }
            />
          }
        >
          <ConversationMessages
            messages={messages}
            open={open}
            visibleOpen={visibleOpen}
            drawerWidth={drawerWidth}
            modelList={modelList}
            selection={selection}
            onChooseExample={draft.chooseWelcomeExample}
            onManageModels={handleModelManagement}
            onLoadModels={loadModels}
          />
        </AssistantShell>
      </AssistantNavigationContext.Provider>
      {settingsOpen && (
        <AssistantSettings
          onClose={() => setSettingsOpen(false)}
          onSave={() => {
            setSettingsOpen(false);
            if (open) void loadModels();
          }}
          sending={sending}
        />
      )}
    </DeploymentLogsContext.Provider>
  );
}
