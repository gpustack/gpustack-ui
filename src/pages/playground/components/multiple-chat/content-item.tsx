import { StopOutlined, ToolOutlined } from '@ant-design/icons';
import { IconFont } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button } from 'antd';
import React, { useMemo } from 'react';
import { Roles } from '../../config';
import { MessageItem, MessageItemAction } from '../../config/types';
import { ToolOutputSubmission } from '../../hooks/use-chat-completion';
import '../../style/content-item.less';
import MessageActions from './message-actions';
import MessageBody from './message-body';
import ThinkParser from './think-parser';

interface MessageItemProps {
  data: MessageItem;
  editable?: boolean;
  loading?: boolean;
  showTitle?: boolean;
  isLastMessage?: boolean;
  actions?: MessageItemAction[];
  toolResultsByCallId?: Map<string, MessageItem>;
  isPendingToolTurn?: boolean;
  onSubmitToolOutputs?: (outputs: ToolOutputSubmission[]) => void;
  updateMessage?: (message: MessageItem) => void;
  onDelete?: () => void;
}

interface SaveActionsProps {
  handleSave: () => void;
  handleCancel: () => void;
}

interface ThoughtStatusProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  isThinking: boolean;
}

const SaveActions: React.FC<SaveActionsProps> = ({
  handleSave,
  handleCancel
}) => {
  const intl = useIntl();
  return (
    <div className="save-actions">
      <div className="actions-wrap gap-8">
        <Button
          size="small"
          icon={<StopOutlined />}
          onClick={handleCancel}
          style={{ borderRadius: 'var(--border-radius-base)' }}
        >
          {intl.formatMessage({ id: 'common.button.cancel' })}
        </Button>
        <Button
          size="small"
          type="primary"
          icon={<IconFont type="icon-save3" />}
          onClick={handleSave}
          style={{ borderRadius: 'var(--border-radius-base)' }}
        >
          {intl.formatMessage({ id: 'common.button.save' })}
        </Button>
      </div>
    </div>
  );
};

const ThoughtStatus: React.FC<ThoughtStatusProps> = ({
  collapsed,
  setCollapsed,
  isThinking
}) => {
  const intl = useIntl();
  return (
    <div
      className="flex-center"
      style={{
        marginLeft: 10,
        borderRadius: 'var(--border-radius-base)',
        width: 'max-content',
        overflow: 'hidden'
      }}
    >
      <Button
        size="small"
        type="text"
        className="flex-center"
        variant="filled"
        color="default"
        onClick={() => setCollapsed(!collapsed)}
      >
        <span>
          {isThinking
            ? intl.formatMessage({ id: 'playground.chat.thinking' })
            : intl.formatMessage({ id: 'playground.chat.aithought' })}
        </span>
        <IconFont type="icon-down" rotate={collapsed ? 0 : 180} />
      </Button>
    </div>
  );
};

const ContentItem: React.FC<MessageItemProps> = ({
  updateMessage,
  onDelete,
  loading,
  data,
  editable,
  showTitle = true,
  isLastMessage = false,
  toolResultsByCallId,
  isPendingToolTurn,
  onSubmitToolOutputs,
  actions = ['upload', 'delete', 'copy', 'edit']
}) => {
  const intl = useIntl();
  const [showMarkdown, setShowMarkdown] = React.useState(true);
  const messageRef = React.useRef<any>(null);
  const thinkerRef = React.useRef<any>(null);
  const [collapsed, setCollapsed] = React.useState(false);

  const handleOnEdit = () => {
    setShowMarkdown(false);
    messageRef.current?.setEditContent(data.content);
  };

  const handleSave = () => {
    messageRef.current?.handleSaveEdit();
    setShowMarkdown(true);
  };

  const handleCancel = () => {
    messageRef.current?.handleCancelEdit();
    setShowMarkdown(true);
  };

  const handleUpdateMessage = (message: MessageItem) => {
    updateMessage?.(message);
    if (data.role === Roles.Assistant) {
      thinkerRef.current?.reset();
    }
  };

  const reasoningContent = useMemo(() => {
    if (data.role === Roles.User) {
      return {
        thought: '',
        isThinking: false,
        result: ''
      };
    }
    if (!showMarkdown) {
      return {
        thought: '',
        isThinking: false,
        result: data.content
      };
    }

    const structuredThought = (data.reasoning_content || '').trim();
    const contentText = data.content || '';
    const hasInlineThink =
      contentText.includes('<think>') || contentText.includes('</think>');

    if (structuredThought && !hasInlineThink) {
      return {
        thought: structuredThought,
        isThinking: Boolean(
          isLastMessage && !contentText && !data.tool_calls?.length
        ),
        result: contentText
      };
    }

    if (!thinkerRef.current) {
      thinkerRef.current = new ThinkParser();
    }
    const parsed = thinkerRef.current.parse(contentText);
    if (!structuredThought) {
      return {
        ...parsed,
        isThinking: Boolean(isLastMessage && parsed.isThinking)
      };
    }
    return {
      thought: parsed.thought
        ? `${structuredThought}\n\n${parsed.thought}`
        : structuredThought,
      isThinking: Boolean(
        isLastMessage &&
        (parsed.isThinking || (!parsed.result && !data.tool_calls?.length))
      ),
      result: parsed.result
    };
  }, [
    data.content,
    data.reasoning_content,
    data.tool_calls?.length,
    showMarkdown,
    data.role,
    isLastMessage
  ]);

  const renderTitle = useMemo(() => {
    if (!showTitle) {
      return null;
    }
    if (data.role === Roles.User && !data.title) {
      return null;
    }
    let roleTitle: React.ReactNode = intl.formatMessage({
      id: `playground.${data.role}`
    });
    let avatar = (
      <IconFont
        type="icon-user-filled"
        className="font-size-16 m-r-5 text-tertiary"
      />
    );

    if (data.role === Roles.Assistant) {
      avatar = (
        <IconFont
          type="icon-assistant-filled"
          className="font-size-16 m-r-5"
          style={{ color: 'var(--ant-blue-6)' }}
        />
      );
    } else if (data.role === Roles.Tool) {
      avatar = (
        <ToolOutlined
          className="font-size-14 m-r-5"
          style={{ color: 'var(--ant-color-primary)' }}
        />
      );
    }

    if (data.title) {
      roleTitle = data.title;
    }
    return (
      <div className="role flex-center">
        {avatar}
        <span>{roleTitle}</span>
        {data.role === Roles.Assistant && reasoningContent.thought && (
          <ThoughtStatus
            isThinking={loading && reasoningContent.isThinking}
            collapsed={collapsed}
            setCollapsed={setCollapsed}
          ></ThoughtStatus>
        )}
      </div>
    );
  }, [
    data.role,
    data.title,
    intl,
    showTitle,
    loading,
    reasoningContent.thought,
    reasoningContent.isThinking,
    collapsed
  ]);

  const isUser = data.role === Roles.User;
  const isEditing = !showMarkdown;

  return (
    <div
      className={`content-item ${
        isUser ? 'content-item-user' : 'content-item-assistant'
      }${isEditing ? ' content-item-editing' : ''}`}
    >
      {showTitle && renderTitle && (
        <div className="content-item-title">{renderTitle}</div>
      )}
      <MessageBody
        ref={messageRef}
        editable={editable}
        showMarkdown={showMarkdown}
        data={data}
        loading={loading}
        actions={actions}
        collapsed={collapsed}
        reasoningContent={reasoningContent}
        toolResultsByCallId={toolResultsByCallId}
        isPendingToolTurn={isPendingToolTurn}
        onSubmitToolOutputs={onSubmitToolOutputs}
        onStartEdit={
          editable && !loading && actions.includes('edit')
            ? handleOnEdit
            : undefined
        }
        onSaveEdit={handleSave}
        onCancelEdit={handleCancel}
        updateMessage={handleUpdateMessage}
      ></MessageBody>
      {actions.length > 0 && (
        <div className="content-item-footer">
          {showMarkdown ? (
            <MessageActions
              data={data}
              actions={actions}
              editable={editable}
              loading={loading}
              onDelete={onDelete}
              onEdit={handleOnEdit}
              updateMessage={updateMessage}
            ></MessageActions>
          ) : (
            <SaveActions
              handleSave={handleSave}
              handleCancel={handleCancel}
            ></SaveActions>
          )}
        </div>
      )}
    </div>
  );
};

export default ContentItem;
