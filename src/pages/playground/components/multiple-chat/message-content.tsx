import React from 'react';
import 'simplebar-react/dist/simplebar.min.css';
import { Roles } from '../../config';
import {
  getPendingToolCalls,
  removeMessageWithToolIntegrity
} from '../../config/tools';
import { MessageItem, MessageItemAction } from '../../config/types';
import { ToolOutputSubmission } from '../../hooks/use-chat-completion';
import ContentItem from './content-item';

interface MessageContentProps {
  loading?: boolean;
  actions?: MessageItemAction[];
  editable?: boolean;
  showTitle?: boolean;
  messageList: MessageItem[];
  setMessageList?: (list: any) => void;
  onSubmitToolOutputs?: (outputs: ToolOutputSubmission[]) => void;
}

const MessageContent: React.FC<MessageContentProps> = ({
  setMessageList,
  messageList,
  editable,
  showTitle = true,
  loading,
  actions = ['upload', 'delete', 'copy'],
  onSubmitToolOutputs
}) => {
  const updateMessage = (index: number, message: MessageItem) => {
    const newMessageList = [...messageList];
    newMessageList[index] = message;
    setMessageList?.(newMessageList);
  };

  const handleDelete = (index: number) => {
    const nextList = removeMessageWithToolIntegrity(messageList, index);
    setMessageList?.(nextList);
  };

  // Pair role:"tool" messages with their originating assistant tool_calls so
  // each call and its result render together inside one collapsible card.
  const assistantCallIds = new Set<string>();
  const toolResultsByCallId = new Map<string, MessageItem>();
  const pairedToolUids = new Set<number>();

  messageList.forEach((item) => {
    if (item.role === Roles.Assistant && item.tool_calls?.length) {
      item.tool_calls.forEach((call) => {
        if (call.id) assistantCallIds.add(call.id);
      });
    }
  });

  messageList.forEach((item) => {
    if (
      item.role === Roles.Tool &&
      item.tool_call_id &&
      assistantCallIds.has(item.tool_call_id)
    ) {
      toolResultsByCallId.set(item.tool_call_id, item);
      pairedToolUids.add(item.uid);
    }
  });

  const pendingTurn = getPendingToolCalls(messageList);

  return (
    <>
      {!!messageList.length && (
        <div className="message-content-list">
          {messageList.map((item, index) => {
            if (pairedToolUids.has(item.uid)) {
              return null;
            }
            return (
              <ContentItem
                loading={loading}
                key={item.uid}
                data={item}
                editable={editable}
                actions={actions}
                showTitle={showTitle}
                isLastMessage={index === messageList.length - 1}
                toolResultsByCallId={toolResultsByCallId}
                isPendingToolTurn={pendingTurn?.assistantUid === item.uid}
                onSubmitToolOutputs={onSubmitToolOutputs}
                onDelete={() => handleDelete(index)}
                updateMessage={(data) => updateMessage(index, data)}
              />
            );
          })}
        </div>
      )}
    </>
  );
};

export default MessageContent;
