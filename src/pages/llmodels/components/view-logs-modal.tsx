import AssistantIcon from '@/components/assistant/assistant-icon';
import {
  useAttachAssistantExcerpt,
  usePublishAssistantContext
} from '@/components/assistant/page-context';
import { CloseOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import { BaseSelect, LogsViewer, useChunkRequest } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Checkbox, Flex, Tooltip } from 'antd';
import dayjs from 'dayjs';
import React, {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useState
} from 'react';
import { createPortal } from 'react-dom';
import { MODELS_API } from '../apis';

import { InstanceRealtimeLogStatus, InstanceStatusMap } from '../config';
import useQueryModelInstanceRestartCount, {
  RestartOption
} from '../services/use-query-instance-restart-count';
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
  onCancel: () => void;
};

const ViewLogsModal: React.FC<ViewModalProps> = (props) => {
  const intl = useIntl();
  const titleId = useId();
  const { setChunkRequest } = useChunkRequest();
  const { open, url, onCancel, tail, status } = props || {};
  const [enableScorllLoad, setEnableScorllLoad] = useState(true);
  const [isDownloading, setIsDownloading] = useState<boolean>(
    status === InstanceStatusMap.Downloading
  );
  const [selectedContainer, setSelectedContainer] = useState<string | null>(
    null
  );
  const [params, setParams] = useState<any>({
    follow: true
  });
  const [showPrevious, setShowPrevious] = useState(false);
  const logsViewerRef = React.useRef<any>(null);
  const { countOptions, fetchData, cancelRequest } =
    useQueryModelInstanceRestartCount();
  const requestRef = React.useRef<any>(null);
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
          (params.previous ? 'previous' : 'current')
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
    if (!showPrevious) return countOptions;
    return countOptions?.filter((option) =>
      option.children?.some((child) => child.previous)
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

  const updateHandler = (list: any) => {
    const data = list?.find((item: any) => item.data?.id === props.id);
    // state in InstanceRealtimeLogStatus will not enable scorll load, because it is in the trasisition state

    if (data) {
      setIsDownloading(data?.data?.state === InstanceStatusMap.Downloading);
      setEnableScorllLoad(
        () => !InstanceRealtimeLogStatus.includes(data?.data?.state)
      );
    }
  };

  useLayoutEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    contentRef.current?.focus({ preventScroll: true });
    return () => {
      if (previous instanceof window.HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
    };
  }, [open]);

  const cancelOnClose = () => {
    logsViewerRef.current?.abort();
    requestRef.current?.current?.cancel?.();
    setSelectedContainer(null);
    setShowPrevious(false);
    cancelRequest();
  };

  const handleOnChange = (option?: RestartOption) => {
    if (!option) {
      setParams({
        follow: true
      });
    } else {
      setParams({
        // A previous run gains no more lines, so there is nothing to follow:
        // open it on its last page and let the page controls move it.
        follow: !option.previous,
        watch: !option.previous,
        worker_id: option.worker_id,
        ...(option.source
          ? { source: option.source }
          : { previous: option.previous, container_name: option.container })
      });
    }
    setSelectedContainer(option?.parentValue || null);
    setShowPrevious(option?.previous ?? false);
  };

  const handleContainerChange = (_value: string, option: any) => {
    const runs: RestartOption[] = option?.children || [];
    const run = runs.find((item) => item.previous === showPrevious) ?? runs[0];
    handleOnChange(run);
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

  useEffect(() => {
    let active = true;
    if (open && props.id) {
      setIsDownloading(status === InstanceStatusMap.Downloading);
      setEnableScorllLoad(!InstanceRealtimeLogStatus.includes(status || ''));
      handleOnChange();
      requestRef.current?.current?.cancel?.();
      if (props.modelId) {
        requestRef.current = setChunkRequest({
          url: `${MODELS_API}/${props.modelId}/instances`,
          handler: updateHandler
        });
      }
      fetchData(props.id).then((list) => {
        if (!active) return;
        const lastItem = list.find((item) => item.isMain);
        if (lastItem) {
          handleOnChange(lastItem.children?.find((item) => !item.previous));
        }
      });
    } else {
      cancelOnClose();
    }

    return () => {
      active = false;
      cancelOnClose();
    };
  }, [props.id, props.modelId, open]);

  if (!open) return null;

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
      <div className={styles.viewer} ref={contentRef} tabIndex={0}>
        <LogsViewer
          ref={logsViewerRef}
          url={url}
          tail={tail}
          enableScorllLoad={enableScorllLoad}
          isDownloading={
            isDownloading &&
            !params.previous &&
            !params.source &&
            (!params.container_name || params.container_name === 'default')
          }
          params={params}
        ></LogsViewer>
      </div>
    </Flex>,
    document.body
  );
};

export default ViewLogsModal;
