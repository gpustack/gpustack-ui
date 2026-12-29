import AssistantIcon from '@/components/assistant/assistant-icon';
import {
  useAttachAssistantExcerpt,
  usePublishAssistantContext
} from '@/components/assistant/page-context';
import { CloseOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import { BaseSelect, LogsViewer } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Alert, Button, Checkbox, Flex, Tooltip } from 'antd';
import dayjs from 'dayjs';
import React, { useEffect, useId, useLayoutEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';

import { InstanceRealtimeLogStatus, InstanceStatusMap } from '../config';
import useInstanceLogSession from '../hooks/use-instance-log-session';
import type { RestartOption } from '../services/use-query-instance-restart-count';
import styles from './view-logs-modal.module.less';

export type ViewModalProps = {
  open: boolean;
  url: string;
  id?: number;
  name?: string;
  modelId?: number | string;
  pausesModelWatch?: boolean;
  tail?: number;
  status?: string;
  restartCount?: number | null;
  workerId?: number | null;
  onCancel: () => void;
};

const ViewLogsModal: React.FC<ViewModalProps> = (props) =>
  props.open ? (
    <LogSession key={`${props.modelId}:${props.id}:${props.url}`} {...props} />
  ) : null;

const LogSession: React.FC<ViewModalProps> = (props) => {
  const intl = useIntl();
  const titleId = useId();
  const { open, url, onCancel, tail } = props;
  const {
    viewerRef: logsViewerRef,
    countOptions,
    option,
    select: handleOnChange,
    status,
    notice,
    retry,
    viewerProps
  } = useInstanceLogSession(props);
  const { params } = viewerProps;
  const showPrevious = !!option?.previous;
  const selectedContainer = option?.parentValue;
  const contentRef = React.useRef<HTMLDivElement>(null);
  const containerOption = countOptions.find(
    (option) => option.value === selectedContainer
  );
  const instanceContext = props.id
    ? {
        resource: 'instance' as const,
        resource_id: props.id,
        name: props.name?.slice(0, 160),
        model_id: Number(props.modelId) || undefined,
        tab: 'logs',
        selected: (containerOption?.label ?? params.container_name)?.slice(
          0,
          160
        ),
        restart:
          params.source?.slice(0, 160) ??
          (showPrevious ? 'previous' : 'current')
      }
    : undefined;
  usePublishAssistantContext(open ? instanceContext : undefined);
  const attachExcerpt = useAttachAssistantExcerpt(
    open ? instanceContext : undefined
  );
  const analyzeLogs = () => {
    if (!instanceContext) return;
    const selection = window.getSelection();
    const container = contentRef.current;
    const excerpt =
      selection &&
      container?.contains(selection.anchorNode) &&
      container.contains(selection.focusNode)
        ? selection.toString().trim().slice(0, 2000)
        : '';
    attachExcerpt(excerpt);
  };

  const currentWorkerCountList = containerOption?.children ?? [];

  const filteredCountOptions = useMemo(() => {
    return countOptions.filter((option) =>
      option.children?.some((child) => child.previous === showPrevious)
    );
  }, [countOptions, showPrevious]);

  const hasPreviousContainer = useMemo(() => {
    return countOptions?.some((option) =>
      option.children?.some((child) => child.previous)
    );
  }, [countOptions]);

  const handleCancel = () => {
    logsViewerRef.current?.abort();
    onCancel();
  };

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !(event.target instanceof window.Element))
        return;
      const { target } = event;
      if (event.key === 'Escape') {
        const ignoreEscape =
          '[aria-expanded="true"], .ant-select-dropdown, .gpustack-assistant-drawer, .ant-modal-wrap, .ant-popover, .ant-dropdown';
        if (
          target.closest(ignoreEscape) ||
          document.activeElement?.closest(ignoreEscape) ||
          Array.from(document.querySelectorAll('.ant-modal-wrap')).some(
            (modal) => window.getComputedStyle(modal).display !== 'none'
          )
        )
          return;
        event.preventDefault();
        logsViewerRef.current?.abort();
        onCancel();
      } else if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === 'a' &&
        contentRef.current?.contains(target) &&
        !target.closest('input, textarea, [contenteditable="true"]')
      ) {
        event.preventDefault();
        const range = document.createRange();
        range.selectNodeContents(contentRef.current);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onCancel]);

  useLayoutEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    contentRef.current?.focus({ preventScroll: true });
    return () => {
      if (previous instanceof window.HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
    };
  }, [open]);

  const handleContainerChange = (_value: string, option: any) => {
    const runs: RestartOption[] = option?.children || [];
    const run = runs.find((item) => item.previous === showPrevious);
    if (run) handleOnChange(run);
  };

  const showCascader =
    countOptions?.some((option) => (option.children?.length ?? 0) >= 2) ||
    countOptions?.length > 1;

  const handleOnChecked = (e: any) => {
    const checked = e.target.checked;
    const run =
      currentWorkerCountList.find((item) => item.previous === checked) ??
      countOptions
        .find(
          (option) =>
            option.isMain &&
            option.children?.some((item) => item.previous === checked)
        )
        ?.children?.find((item) => item.previous === checked) ??
      countOptions
        .flatMap((option) => option.children ?? [])
        .find((item) => item.previous === checked);
    handleOnChange(run);
  };

  const optionRender = (option: any) => {
    const optionData = option?.data || option;
    const { container, name: worker } = optionData;
    const startAt = optionData.start_at
      ? dayjs(optionData.start_at).format('YYYY-MM-DD HH:mm:ss')
      : '';

    return (
      <Flex align="center" justify="space-between">
        <Flex align="center" gap="small" style={{ minWidth: 0 }}>
          <span className={styles.containerLabel} title={optionData.label}>
            {container} <span className="text-tertiary">[{worker}]</span>
          </span>
        </Flex>
        {startAt && <span className="text-tertiary">{startAt}</span>}
      </Flex>
    );
  };

  const renderTitle = () => {
    return (
      <Flex
        align="center"
        gap="small"
        justify="space-between"
        wrap
        className={styles.header}
      >
        <span
          id={titleId}
          style={{ fontWeight: 'var(--font-weight-semibold)' }}
        >
          {intl.formatMessage({ id: 'common.button.viewlog' })}
        </span>
        {(hasPreviousContainer || showCascader) && (
          <Flex
            align="center"
            justify="flex-end"
            gap="small"
            wrap
            style={{ flex: 1, minWidth: 0 }}
          >
            {hasPreviousContainer && (
              <Checkbox onChange={handleOnChecked} checked={showPrevious}>
                <Tooltip
                  title={
                    <span>
                      <span className="font-600 m-r-8">
                        {intl.formatMessage({
                          id: 'models.instance.previousRun'
                        })}
                        :
                      </span>
                      {intl.formatMessage({
                        id: 'models.instance.startHistory.tips'
                      })}
                    </span>
                  }
                >
                  <span style={{ fontWeight: 400 }}>
                    {intl.formatMessage({
                      id: 'models.instance.previousRun'
                    })}
                  </span>
                  <QuestionCircleOutlined style={{ marginLeft: 4 }} />
                </Tooltip>
              </Checkbox>
            )}

            {showCascader && (
              <BaseSelect
                prefix={
                  <span
                    style={{
                      color: 'var(--ant-color-text-tertiary)',
                      fontWeight: 400,
                      borderRight: '1px solid var(--ant-color-split)',
                      paddingRight: 8,
                      marginRight: 8
                    }}
                  >
                    {intl.formatMessage({ id: 'resources.container' })}
                  </span>
                }
                options={filteredCountOptions}
                value={selectedContainer || undefined}
                labelRender={({ value, label }) => {
                  const option = countOptions.find(
                    (item) => item.value === value
                  );
                  return option ? optionRender(option) : label;
                }}
                optionRender={optionRender}
                onChange={handleContainerChange}
                style={{ width: 360, maxWidth: '100%' }}
              ></BaseSelect>
            )}
          </Flex>
        )}
        <Flex align="center" gap="small" style={{ marginInlineStart: 'auto' }}>
          {instanceContext && (
            <Tooltip
              title={intl.formatMessage({ id: 'assistant.analyzeLogs' })}
            >
              <Button
                type="text"
                size="middle"
                icon={<AssistantIcon size={20} />}
                aria-label={intl.formatMessage({ id: 'assistant.analyzeLogs' })}
                onMouseDown={(event) => event.preventDefault()}
                onClick={analyzeLogs}
              />
            </Tooltip>
          )}
          <Button
            type="text"
            color="default"
            icon={<CloseOutlined />}
            aria-label={intl.formatMessage({ id: 'common.button.close' })}
            onClick={handleCancel}
            size="middle"
          ></Button>
        </Flex>
      </Flex>
    );
  };

  return createPortal(
    <Flex
      vertical
      gap="small"
      className={styles.overlay}
      role="dialog"
      aria-labelledby={titleId}
      data-paused-model-watch={props.pausesModelWatch || undefined}
    >
      {renderTitle()}
      {notice && (
        <Alert
          type={notice === 'waiting' ? 'info' : 'warning'}
          showIcon
          title={intl.formatMessage({ id: `models.instance.logs.${notice}` })}
          action={
            retry && (
              <Button size="small" onClick={retry}>
                {intl.formatMessage({ id: 'common.button.retry' })}
              </Button>
            )
          }
        />
      )}
      <div className={styles.viewer} ref={contentRef} tabIndex={0}>
        <LogsViewer
          ref={logsViewerRef}
          url={url}
          tail={tail}
          enableScorllLoad={
            !InstanceRealtimeLogStatus.includes(status || '') &&
            notice !== 'historyChanged'
          }
          isDownloading={
            status === InstanceStatusMap.Downloading &&
            !showPrevious &&
            !params.source &&
            (!params.container_name || params.container_name === 'default')
          }
          {...viewerProps}
        ></LogsViewer>
      </div>
    </Flex>,
    document.body
  );
};

export default ViewLogsModal;
