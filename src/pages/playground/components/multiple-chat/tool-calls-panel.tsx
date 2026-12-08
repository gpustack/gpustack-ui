import {
  CheckCircleFilled,
  ClockCircleFilled,
  CloseCircleFilled,
  DownOutlined,
  LoadingOutlined,
  SendOutlined,
  ToolOutlined
} from '@ant-design/icons';
import { CopyButton, TextAttribute } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Flex, Input, Typography } from 'antd';
import { createStyles } from 'antd-style';
import React, { useState } from 'react';
import { formatJsonDisplay, isBuiltinTool } from '../../config/tools';
import { MessageItem, ToolCallItem } from '../../config/types';
import { ToolOutputSubmission } from '../../hooks/use-chat-completion';

const DEFAULT_MOCK_OUTPUT = '{\n  "result": "ok"\n}';

const useStyles = createStyles(({ token, css }) => ({
  wrapper: css`
    margin-block: 8px;
  `,
  card: css`
    border: 1px solid ${token.colorBorderSecondary};
    border-radius: ${token.borderRadius}px;
    background-color: ${token.colorFillQuaternary};
    overflow: hidden;
  `,
  cardPending: css`
    border-color: ${token.colorWarningBorder};
  `,
  headerButton: css`
    width: 100%;
    border: 0;
    padding: 8px 12px;
    cursor: pointer;
    user-select: none;
    text-align: left;
    background-color: ${token.colorFillTertiary};

    &:hover {
      background-color: ${token.colorFillSecondary};
    }

    &:focus-visible {
      outline: 2px solid ${token.colorPrimary};
      outline-offset: -2px;
    }
  `,
  toolIcon: css`
    color: ${token.colorPrimary};
    font-size: 13px;
  `,
  toolName: css`
    font-family: ${token.fontFamilyCode};
    font-size: ${token.fontSizeSM}px;
    font-weight: 600;
    color: ${token.colorText};
  `,
  statusText: css`
    font-size: 12px;
    color: ${token.colorTextSecondary};
  `,
  chevron: css`
    font-size: 11px;
    color: ${token.colorTextTertiary};
    transition: transform 0.2s ease;
  `,
  chevronExpanded: css`
    transform: rotate(180deg);
  `,
  body: css`
    padding: 10px 12px;
    border-top: 1px solid ${token.colorBorderSecondary};
  `,
  sectionLabel: css`
    font-size: 12px;
    font-weight: 500;
    color: ${token.colorTextSecondary};
  `,
  codeBlock: css`
    margin: 0;
    padding: 8px 10px;
    border-radius: ${token.borderRadiusSM}px;
    background-color: ${token.colorBgContainer};
    border: 1px solid ${token.colorBorderSecondary};
    font-family: ${token.fontFamilyCode};
    font-size: 12px;
    line-height: 1.5;
    white-space: pre-wrap;
    word-break: break-word;
    max-height: 220px;
    overflow-y: auto;
    color: ${token.colorText};
  `,
  mockInput: css`
    font-family: ${token.fontFamilyCode};
    font-size: 12px;
  `
}));

const isErrorResultContent = (content?: string): boolean => {
  if (!content) return false;
  try {
    const parsed = JSON.parse(content);
    return Boolean(
      parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      parsed.error
    );
  } catch {
    return false;
  }
};

export interface ToolCallsPanelProps {
  toolCalls: ToolCallItem[];
  toolResultsByCallId?: Map<string, MessageItem>;
  loading?: boolean;
  isPendingTurn?: boolean;
  onSubmitToolOutputs?: (outputs: ToolOutputSubmission[]) => void;
}

const ToolCallsPanel: React.FC<ToolCallsPanelProps> = ({
  toolCalls,
  toolResultsByCallId,
  loading = false,
  isPendingTurn = false,
  onSubmitToolOutputs
}) => {
  const intl = useIntl();
  const { styles, cx } = useStyles();
  const [collapsedMap, setCollapsedMap] = useState<Record<string, boolean>>({});
  const [mockDrafts, setMockDrafts] = useState<Record<string, string>>({});

  if (!toolCalls.length) {
    return null;
  }

  const pendingCalls = isPendingTurn
    ? toolCalls.filter((call) => !toolResultsByCallId?.has(call.id))
    : [];

  const toggleCard = (key: string) => {
    setCollapsedMap((prev) => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const getDraftValue = (callId: string) => {
    return mockDrafts[callId] ?? DEFAULT_MOCK_OUTPUT;
  };

  const handleSubmitPending = () => {
    if (!onSubmitToolOutputs || !pendingCalls.length) return;
    const outputs: ToolOutputSubmission[] = pendingCalls.map((call) => ({
      tool_call_id: call.id,
      name: call.function.name,
      content: getDraftValue(call.id)
    }));
    onSubmitToolOutputs(outputs);
  };

  return (
    <Flex
      vertical
      gap={8}
      className={styles.wrapper}
      onClick={(e) => e.stopPropagation()}
    >
      {toolCalls.map((call, idx) => {
        const key = call.id || `tool-call-${idx}`;
        const resultMsg = call.id
          ? toolResultsByCallId?.get(call.id)
          : undefined;
        const hasResult = Boolean(resultMsg);
        const isPending = Boolean(isPendingTurn && !loading && !hasResult);
        const isRunning = Boolean(loading && !hasResult);
        const hasError = hasResult && isErrorResultContent(resultMsg?.content);
        const isCollapsed = isPending ? false : Boolean(collapsedMap[key]);
        const formattedArgs = formatJsonDisplay(call.function.arguments);
        const formattedResult = hasResult
          ? formatJsonDisplay(resultMsg?.content)
          : '';

        let statusNode: React.ReactNode = null;
        if (isRunning) {
          statusNode = (
            <Flex align="center" gap={6}>
              <LoadingOutlined style={{ color: 'var(--ant-color-primary)' }} />
              <span className={styles.statusText}>
                {intl.formatMessage({ id: 'playground.tools.status.calling' })}
              </span>
            </Flex>
          );
        } else if (isPending) {
          statusNode = (
            <Flex align="center" gap={6}>
              <ClockCircleFilled
                style={{ color: 'var(--ant-color-warning)' }}
              />
              <span className={styles.statusText}>
                {intl.formatMessage({ id: 'playground.tools.status.awaiting' })}
              </span>
            </Flex>
          );
        } else if (hasError) {
          statusNode = (
            <Flex align="center" gap={6}>
              <CloseCircleFilled style={{ color: 'var(--ant-color-error)' }} />
              <span className={styles.statusText}>
                {intl.formatMessage({ id: 'playground.tools.status.error' })}
              </span>
            </Flex>
          );
        } else if (hasResult) {
          statusNode = (
            <Flex align="center" gap={6}>
              <CheckCircleFilled
                style={{ color: 'var(--ant-color-success)' }}
              />
              <span className={styles.statusText}>
                {intl.formatMessage({
                  id: 'playground.tools.status.completed'
                })}
              </span>
            </Flex>
          );
        }

        return (
          <div
            key={key}
            className={cx(styles.card, isPending && styles.cardPending)}
          >
            <button
              type="button"
              className={styles.headerButton}
              aria-expanded={!isCollapsed}
              onClick={() => {
                if (!isPending) {
                  toggleCard(key);
                }
              }}
            >
              <Flex justify="space-between" align="center" gap={8}>
                <Flex align="center" gap={6} style={{ minWidth: 0 }}>
                  <ToolOutlined className={styles.toolIcon} />
                  <span className={styles.toolName}>
                    {call.function.name || '...'}
                  </span>
                  {call.function.name && (
                    <TextAttribute>
                      {intl.formatMessage({
                        id: isBuiltinTool(call.function.name)
                          ? 'playground.tools.tag.builtin'
                          : 'playground.tools.tag.custom'
                      })}
                    </TextAttribute>
                  )}
                </Flex>
                <Flex align="center" gap={10}>
                  {statusNode}
                  <DownOutlined
                    className={cx(
                      styles.chevron,
                      !isCollapsed && styles.chevronExpanded
                    )}
                  />
                </Flex>
              </Flex>
            </button>

            {!isCollapsed && (
              <Flex vertical gap={10} className={styles.body}>
                <Flex vertical gap={4}>
                  <Flex justify="space-between" align="center">
                    <span className={styles.sectionLabel}>
                      {intl.formatMessage({ id: 'playground.tools.arguments' })}
                    </span>
                    {formattedArgs && (
                      <CopyButton
                        text={formattedArgs}
                        size="small"
                        shape="default"
                        type="text"
                        fontSize="12px"
                      />
                    )}
                  </Flex>
                  <pre className={styles.codeBlock}>
                    {formattedArgs || '{}'}
                  </pre>
                </Flex>

                {hasResult && (
                  <Flex vertical gap={4}>
                    <Flex justify="space-between" align="center">
                      <span className={styles.sectionLabel}>
                        {intl.formatMessage({ id: 'playground.tools.result' })}
                      </span>
                      {formattedResult && (
                        <CopyButton
                          text={formattedResult}
                          size="small"
                          shape="default"
                          type="text"
                          fontSize="12px"
                        />
                      )}
                    </Flex>
                    <pre className={styles.codeBlock}>{formattedResult}</pre>
                  </Flex>
                )}

                {isPending && onSubmitToolOutputs && (
                  <Flex vertical gap={6}>
                    <Flex justify="space-between" align="center">
                      <span className={styles.sectionLabel}>
                        {intl.formatMessage({
                          id: 'playground.tools.mockOutput'
                        })}
                      </span>
                      <Typography.Text
                        type="secondary"
                        style={{ fontSize: 12 }}
                      >
                        {intl.formatMessage({
                          id: 'playground.tools.mockOutput.hint'
                        })}
                      </Typography.Text>
                    </Flex>
                    <Input.TextArea
                      className={styles.mockInput}
                      value={getDraftValue(call.id)}
                      autoSize={{ minRows: 2, maxRows: 8 }}
                      onChange={(e) =>
                        setMockDrafts((prev) => ({
                          ...prev,
                          [call.id]: e.target.value
                        }))
                      }
                      placeholder={DEFAULT_MOCK_OUTPUT}
                    />
                  </Flex>
                )}
              </Flex>
            )}
          </div>
        );
      })}

      {pendingCalls.length > 0 && !loading && onSubmitToolOutputs && (
        <Flex justify="flex-end">
          <Button
            type="primary"
            size="small"
            icon={<SendOutlined />}
            onClick={handleSubmitPending}
          >
            {intl.formatMessage({ id: 'playground.tools.submitOutput' })}
          </Button>
        </Flex>
      )}
    </Flex>
  );
};

export default ToolCallsPanel;
