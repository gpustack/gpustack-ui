import { fetchChunkedData, readStreamData } from '@/utils/fetch-chunk-data';
import { useOverlayScroller } from '@gpustack/core-ui';
import _ from 'lodash';
import React, { useEffect, useRef, useState } from 'react';
import { CHAT_API } from '../apis';
import {
  Roles,
  extractErrorMessage,
  generateMessagesByListContent
} from '../config';
import {
  MAX_TOOL_ROUNDS,
  executeBuiltinTool,
  finalizeToolCalls,
  getPendingToolCalls,
  isBuiltinTool,
  mergeToolCallDelta,
  mergeUsageMetrics
} from '../config/tools';
import { MessageItem, ToolCallItem } from '../config/types';

export interface ToolOutputSubmission {
  tool_call_id: string;
  name: string;
  content: string;
}

const mergeTokenResultError = (
  prev: Record<string, any> | null,
  errorMessage: string
) => ({
  ...(prev || {}),
  error: true,
  errorMessage:
    prev?.error && prev.errorMessage ? prev.errorMessage : errorMessage
});

export default function useChatCompletion(
  scroller: React.RefObject<HTMLElement>
) {
  const { initialize, updateScrollerPosition } = useOverlayScroller();
  const [loading, setLoading] = useState(false);
  const [tokenResult, setTokenResult] = useState<any>(null);
  const [messageList, setMessageList] = useState<MessageItem[]>([]);
  const controllerRef = useRef<AbortController | null>(null);
  const messageId = useRef<number>(0);
  const contentRef = useRef<string>('');
  const reasonContentRef = useRef<string>('');
  const toolCallsRef = useRef<ToolCallItem[]>([]);
  const inFlightRef = useRef<boolean>(false);
  const pendingTurnUsageRef = useRef<{
    assistantUid: number;
    model?: string;
    usage: Record<string, any>;
  } | null>(null);
  const messageListLengthCache = useRef<number>(0);

  const setMessageId = () => {
    messageId.current = messageId.current + 1;
    return messageId.current;
  };

  const handleClear = () => {
    controllerRef.current?.abort?.('clear');
    pendingTurnUsageRef.current = null;
    setLoading(false);
    setMessageList([]);
    setTokenResult(null);
  };

  const handleAddNewMessage = (message?: { role: string; content: string }) => {
    setMessageList((preList) => {
      if (getPendingToolCalls(preList)) {
        return preList;
      }
      const newMessage = message || {
        role:
          _.last(preList)?.role === Roles.User ? Roles.Assistant : Roles.User,
        content: ''
      };
      return [
        ...preList,
        {
          ...newMessage,
          uid: setMessageId()
        }
      ];
    });
  };

  const handleStopConversation = () => {
    controllerRef.current?.abort?.('stop');
    if (inFlightRef.current) {
      pendingTurnUsageRef.current = null;
      setTokenResult(null);
    }
    setLoading(false);
  };

  const resetPerRequestCache = () => {
    contentRef.current = '';
    reasonContentRef.current = '';
    toolCallsRef.current = [];
  };

  const runCompletionLoop = async (params: {
    initialMessages: MessageItem[];
    system?: { role: string; content: string };
    parameters: any;
    builtinToolNames?: Set<string>;
    initialUsage?: Record<string, any> | null;
    signal: AbortSignal;
  }): Promise<{ receivedAnyAssistantChunk: boolean; hadError: boolean }> => {
    const { system, parameters, builtinToolNames, signal } = params;
    let workingMessages = [...params.initialMessages];
    let toolRound = 0;
    let accumulatedUsage: Record<string, any> | null = params.initialUsage
      ? { ...params.initialUsage }
      : null;
    let receivedAnyAssistantChunk = false;

    while (!signal.aborted) {
      resetPerRequestCache();
      let streamError = false;
      let streamErrorMessage: string | null = null;
      let hasAssistantChunk = false;
      let latestRoundUsage: Record<string, any> | null = null;

      const messageParams = [...(system ? [system] : []), ...workingMessages];
      const messages = generateMessagesByListContent(messageParams);

      const chatParams = {
        messages,
        ...parameters,
        stream: true,
        stream_options: {
          include_usage: true
        }
      };

      const result: any = await fetchChunkedData({
        data: chatParams,
        url: CHAT_API,
        signal
      });

      if (signal.aborted) {
        return { receivedAnyAssistantChunk, hadError: false };
      }

      if (!result || result.error || !result.reader) {
        setTokenResult({
          ...(accumulatedUsage || {}),
          error: true,
          errorMessage: result
            ? extractErrorMessage(result)
            : 'Failed to fetch data'
        });
        return { receivedAnyAssistantChunk, hadError: true };
      }

      const assistantUid = setMessageId();
      const { reader, decoder } = result;

      await readStreamData(
        reader,
        decoder,
        (chunk: any) => {
          if (signal.aborted) return;

          if (chunk?.usage && !_.isEmpty(chunk.usage)) {
            latestRoundUsage = chunk.usage;
            const mergedUsage = mergeUsageMetrics(
              accumulatedUsage,
              chunk.usage
            );
            setTokenResult(
              streamError
                ? {
                    ...mergedUsage,
                    error: true,
                    errorMessage: streamErrorMessage
                  }
                : mergedUsage
            );
          }

          if (chunk?.error) {
            streamError = true;
            if (!streamErrorMessage) {
              streamErrorMessage = extractErrorMessage(chunk.error);
            }
            const currentUsage = latestRoundUsage
              ? mergeUsageMetrics(accumulatedUsage, latestRoundUsage)
              : accumulatedUsage;
            setTokenResult({
              ...(currentUsage || {}),
              error: true,
              errorMessage: streamErrorMessage
            });
            return;
          }

          if (!chunk || !_.get(chunk, 'choices', []).length) {
            return;
          }

          hasAssistantChunk = true;
          receivedAnyAssistantChunk = true;

          const delta = _.get(chunk, 'choices.0.delta', {});
          const deltaReasoningContent =
            delta?.reasoning_content || delta?.reasoning || '';
          const deltaContent =
            delta?.content === null || delta?.content === undefined
              ? ''
              : delta.content;

          if (Array.isArray(delta?.tool_calls) && delta.tool_calls.length > 0) {
            toolCallsRef.current = mergeToolCallDelta(
              toolCallsRef.current,
              delta.tool_calls
            );
          }

          reasonContentRef.current =
            reasonContentRef.current + deltaReasoningContent;
          contentRef.current = contentRef.current + deltaContent;

          const currentToolCalls = toolCallsRef.current
            .filter(Boolean)
            .map((call) => ({
              ...call,
              isBuiltin: Boolean(
                builtinToolNames?.has(call.function.name) &&
                isBuiltinTool(call.function.name)
              )
            }));
          const assistantMessage: MessageItem = {
            role: Roles.Assistant,
            content: contentRef.current,
            ...(reasonContentRef.current
              ? { reasoning_content: reasonContentRef.current }
              : {}),
            uid: assistantUid,
            ...(currentToolCalls.length ? { tool_calls: currentToolCalls } : {})
          };

          setMessageList([...workingMessages, assistantMessage]);
        },
        200,
        signal
      );

      if (latestRoundUsage) {
        accumulatedUsage = mergeUsageMetrics(
          accumulatedUsage,
          latestRoundUsage
        );
      }

      if (signal.aborted) {
        return { receivedAnyAssistantChunk, hadError: false };
      }

      if (streamError || !hasAssistantChunk) {
        return { receivedAnyAssistantChunk, hadError: streamError };
      }

      const finalizedToolCalls = finalizeToolCalls(
        toolCallsRef.current,
        assistantUid
      ).map((call) => ({
        ...call,
        isBuiltin: Boolean(
          builtinToolNames?.has(call.function.name) &&
          isBuiltinTool(call.function.name)
        )
      }));

      const completedAssistantMessage: MessageItem = {
        role: Roles.Assistant,
        content: contentRef.current,
        ...(reasonContentRef.current
          ? { reasoning_content: reasonContentRef.current }
          : {}),
        uid: assistantUid,
        ...(finalizedToolCalls.length ? { tool_calls: finalizedToolCalls } : {})
      };

      workingMessages = [...workingMessages, completedAssistantMessage];
      setMessageList(workingMessages);

      // No tool calls -> conversation turn is finished.
      if (!finalizedToolCalls.length) {
        pendingTurnUsageRef.current = null;
        return { receivedAnyAssistantChunk, hadError: false };
      }

      // Execute any built-in tools automatically; custom/unknown tools pause
      // for user-provided mock tool outputs.
      const builtinResults: MessageItem[] = [];
      let hasPendingCustomTool = false;

      for (const call of finalizedToolCalls) {
        if (call.isBuiltin && isBuiltinTool(call.function.name)) {
          const execResult = executeBuiltinTool(
            call.function.name,
            call.function.arguments
          );
          builtinResults.push({
            uid: setMessageId(),
            role: Roles.Tool,
            tool_call_id: call.id,
            name: call.function.name,
            content: execResult.output
          });
        } else {
          hasPendingCustomTool = true;
        }
      }

      if (builtinResults.length) {
        workingMessages = [...workingMessages, ...builtinResults];
        setMessageList(workingMessages);
      }

      // Pause here if any tool call requires manual mock output from the user.
      if (hasPendingCustomTool) {
        pendingTurnUsageRef.current = accumulatedUsage
          ? { assistantUid, model: parameters?.model, usage: accumulatedUsage }
          : null;
        return { receivedAnyAssistantChunk, hadError: false };
      }

      // Allow up to MAX_TOOL_ROUNDS tool executions (and a follow-up completion
      // after the 5th tool result); only stop when the model requests a round
      // beyond the cap.
      if (toolRound >= MAX_TOOL_ROUNDS) {
        setTokenResult({
          ...(accumulatedUsage || {}),
          error: true,
          errorMessage: `Reached maximum tool call rounds (${MAX_TOOL_ROUNDS}).`
        });
        return { receivedAnyAssistantChunk, hadError: true };
      }

      toolRound += 1;
    }

    return { receivedAnyAssistantChunk, hadError: false };
  };

  const submitMessage = async (params: {
    current?: Omit<MessageItem, 'uid'>;
    system?: { role: string; content: string };
    parameters: any;
    builtinToolNames?: Set<string>;
  }) => {
    controllerRef.current?.abort?.('cancel');
    controllerRef.current = new AbortController();
    const signal = controllerRef.current.signal;

    try {
      inFlightRef.current = true;
      setLoading(true);
      pendingTurnUsageRef.current = null;
      setTokenResult(null);

      const { current, parameters, system, builtinToolNames } = params;

      const appendedCurrent: MessageItem[] = current
        ? [
            {
              ...current,
              uid: setMessageId()
            }
          ]
        : [];

      const initialMessages = [...messageList, ...appendedCurrent];
      setMessageList(initialMessages);

      await runCompletionLoop({
        initialMessages,
        system,
        parameters,
        builtinToolNames,
        initialUsage: null,
        signal
      });
    } catch (error) {
      console.log('error:', error);
      if (!signal.aborted) {
        setTokenResult((prev: Record<string, any> | null) =>
          mergeTokenResultError(prev, extractErrorMessage(error))
        );
      }
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  };

  const submitToolOutputs = async (params: {
    outputs: ToolOutputSubmission[];
    system?: { role: string; content: string };
    parameters: any;
    builtinToolNames?: Set<string>;
  }) => {
    const { outputs, system, parameters, builtinToolNames } = params;
    if (!outputs.length || outputs.some((item) => !item.content?.trim())) {
      return;
    }

    controllerRef.current?.abort?.('cancel');
    controllerRef.current = new AbortController();
    const signal = controllerRef.current.signal;
    const previousMessages = messageList;
    const pendingTurn = getPendingToolCalls(previousMessages);
    const initialUsage =
      pendingTurn &&
      pendingTurnUsageRef.current?.assistantUid === pendingTurn.assistantUid &&
      pendingTurnUsageRef.current?.model === parameters?.model
        ? pendingTurnUsageRef.current.usage
        : null;

    try {
      inFlightRef.current = true;
      setLoading(true);
      setTokenResult(initialUsage);

      const toolMessages: MessageItem[] = outputs.map((item) => ({
        uid: setMessageId(),
        role: Roles.Tool,
        tool_call_id: item.tool_call_id,
        name: item.name,
        content: item.content
      }));

      const initialMessages = [...previousMessages, ...toolMessages];
      setMessageList(initialMessages);

      const outcome = await runCompletionLoop({
        initialMessages,
        system,
        parameters,
        builtinToolNames,
        initialUsage,
        signal
      });

      // If the continuation failed before any assistant response arrived,
      // restore the pending state so the user can retry submitting mock outputs.
      if (
        !signal.aborted &&
        outcome.hadError &&
        !outcome.receivedAnyAssistantChunk
      ) {
        setMessageList(previousMessages);
      }
    } catch (error) {
      console.log('error:', error);
      if (!signal.aborted) {
        setMessageList(previousMessages);
        setTokenResult((prev: Record<string, any> | null) =>
          mergeTokenResultError(prev, extractErrorMessage(error))
        );
      }
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  };

  const pendingToolCalls = getPendingToolCalls(messageList);

  useEffect(() => {
    if (scroller.current) {
      initialize(scroller.current);
    }
  }, [scroller.current, initialize]);

  useEffect(() => {
    if (loading) {
      updateScrollerPosition();
    }
  }, [messageList, loading]);

  useEffect(() => {
    if (messageList.length > messageListLengthCache.current) {
      updateScrollerPosition();
    }
    messageListLengthCache.current = messageList.length;
  }, [messageList.length]);

  useEffect(() => {
    return () => {
      handleStopConversation();
    };
  }, []);

  return {
    loading,
    tokenResult,
    messageList,
    pendingToolCalls,
    setMessageId,
    setMessageList,
    handleClear,
    handleAddNewMessage,
    handleStopConversation,
    updateScrollerPosition,
    submitMessage,
    submitToolOutputs
  };
}
