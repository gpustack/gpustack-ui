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
  mergeToolCallDelta
} from '../config/tools';
import { MessageItem, ToolCallItem } from '../config/types';

export interface ToolOutputSubmission {
  tool_call_id: string;
  name: string;
  content: string;
}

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
  const messageListLengthCache = useRef<number>(0);

  const setMessageId = () => {
    messageId.current = messageId.current + 1;
    return messageId.current;
  };

  const formatContent = (data: {
    content: string;
    reasoningContent: string;
  }) => {
    if (data.reasoningContent && !data.content) {
      return `<think>${data.reasoningContent}`;
    }
    if (data.reasoningContent && data.content) {
      return `<think>${data.reasoningContent}</think>${data.content}`;
    }
    return data.content;
  };

  const handleClear = () => {
    controllerRef.current?.abort?.('clear');
    setLoading(false);
    setMessageList([]);
    setTokenResult(null);
  };

  const handleAddNewMessage = (message?: { role: string; content: string }) => {
    const newMessage = message || {
      role:
        _.last(messageList)?.role === Roles.User ? Roles.Assistant : Roles.User,
      content: ''
    };
    setMessageList((preList) => [
      ...preList,
      {
        ...newMessage,
        uid: setMessageId()
      }
    ]);
  };

  const handleStopConversation = () => {
    controllerRef.current?.abort?.('stop');
    setLoading(false);
    setTokenResult(null);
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
    signal: AbortSignal;
  }) => {
    const { system, parameters, signal } = params;
    let workingMessages = [...params.initialMessages];
    let toolRound = 0;

    while (!signal.aborted) {
      resetPerRequestCache();
      let streamError = false;
      let hasAssistantChunk = false;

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
        return;
      }

      if (result?.error) {
        setTokenResult({
          error: true,
          errorMessage: extractErrorMessage(result)
        });
        return;
      }

      const assistantUid = setMessageId();
      const { reader, decoder } = result;

      await readStreamData(reader, decoder, (chunk: any) => {
        if (signal.aborted) return;

        if (chunk?.error) {
          streamError = true;
          setTokenResult({
            error: true,
            errorMessage: extractErrorMessage(chunk.error)
          });
          return;
        }

        if (chunk?.usage && !_.isEmpty(chunk.usage)) {
          setTokenResult({
            ...chunk.usage
          });
        }

        if (!chunk || !_.get(chunk, 'choices', []).length) {
          return;
        }

        hasAssistantChunk = true;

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

        const content = formatContent({
          content: contentRef.current,
          reasoningContent: reasonContentRef.current
        });

        const currentToolCalls = toolCallsRef.current.filter(Boolean);
        const assistantMessage: MessageItem = {
          role: Roles.Assistant,
          content,
          uid: assistantUid,
          ...(currentToolCalls.length ? { tool_calls: currentToolCalls } : {})
        };

        setMessageList([...workingMessages, assistantMessage]);
      });

      if (signal.aborted || streamError || !hasAssistantChunk) {
        return;
      }

      const finalizedToolCalls = finalizeToolCalls(
        toolCallsRef.current,
        assistantUid
      );
      const finalContent = formatContent({
        content: contentRef.current,
        reasoningContent: reasonContentRef.current
      });

      const completedAssistantMessage: MessageItem = {
        role: Roles.Assistant,
        content: finalContent,
        uid: assistantUid,
        ...(finalizedToolCalls.length ? { tool_calls: finalizedToolCalls } : {})
      };

      workingMessages = [...workingMessages, completedAssistantMessage];
      setMessageList(workingMessages);

      // No tool calls -> conversation turn is finished.
      if (!finalizedToolCalls.length) {
        return;
      }

      // Execute any built-in tools automatically; custom/unknown tools pause
      // for user-provided mock tool outputs.
      const builtinResults: MessageItem[] = [];
      let hasPendingCustomTool = false;

      for (const call of finalizedToolCalls) {
        if (isBuiltinTool(call.function.name)) {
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
        return;
      }

      if (toolRound >= MAX_TOOL_ROUNDS - 1) {
        setTokenResult({
          error: true,
          errorMessage: `Reached maximum tool call rounds (${MAX_TOOL_ROUNDS}).`
        });
        return;
      }

      toolRound += 1;
    }
  };

  const submitMessage = async (params: {
    current?: Omit<MessageItem, 'uid'>;
    system?: { role: string; content: string };
    parameters: any;
  }) => {
    try {
      setLoading(true);
      setTokenResult(null);

      const { current, parameters, system } = params;

      controllerRef.current?.abort?.('cancel');
      controllerRef.current = new AbortController();
      const signal = controllerRef.current.signal;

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
        signal
      });
    } catch (error) {
      console.log('error:', error);
    } finally {
      setLoading(false);
    }
  };

  const submitToolOutputs = async (params: {
    outputs: ToolOutputSubmission[];
    system?: { role: string; content: string };
    parameters: any;
  }) => {
    const { outputs, system, parameters } = params;
    if (!outputs.length) return;

    try {
      setLoading(true);
      setTokenResult(null);

      controllerRef.current?.abort?.('cancel');
      controllerRef.current = new AbortController();
      const signal = controllerRef.current.signal;

      const toolMessages: MessageItem[] = outputs.map((item) => ({
        uid: setMessageId(),
        role: Roles.Tool,
        tool_call_id: item.tool_call_id,
        name: item.name,
        content: item.content
      }));

      const initialMessages = [...messageList, ...toolMessages];
      setMessageList(initialMessages);

      await runCompletionLoop({
        initialMessages,
        system,
        parameters,
        signal
      });
    } catch (error) {
      console.log('error:', error);
    } finally {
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
