import FullMarkdown from '@/components/full-markdown';
import { SimpleAudio } from '@gpustack/core-ui';
import { Input } from 'antd';
import classNames from 'classnames';
import _ from 'lodash';
import React, {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef
} from 'react';
import styled from 'styled-components';
import { Roles } from '../../config';
import { MessageItem, MessageItemAction } from '../../config/types';
import { ToolOutputSubmission } from '../../hooks/use-chat-completion';
import ThumbImg from '../thumb-img';
import ThinkContent from './think-content';
import ToolCallsPanel from './tool-calls-panel';

const AudioWrapper = styled.div`
  height: max-content;
  width: max-content;
`;

const ThumbImgWrapper = styled.div.attrs({
  className: 'custom-scrollbar-horizontal'
})`
  display: flex;
  justify-content: flex-start;
  overflow-x: auto;
  flex-direction: column;
  padding: 0px;
  gap: 8px;
  &.has-content {
    padding-inline: 8px;
    padding-block: 8px 0;
  }
`;

interface MessageBodyProps {
  ref?: any;
  data: MessageItem;
  editable?: boolean;
  loading?: boolean;
  showTitle?: boolean;
  actions?: MessageItemAction[];
  showMarkdown?: boolean;
  reasoningContent: {
    thought: string;
    isThinking: boolean;
    result: string;
  };
  collapsed?: boolean;
  toolResultsByCallId?: Map<string, MessageItem>;
  isPendingToolTurn?: boolean;
  onSubmitToolOutputs?: (outputs: ToolOutputSubmission[]) => void;
  onStartEdit?: () => void;
  onSaveEdit?: () => void;
  onCancelEdit?: () => void;
  updateMessage?: (message: MessageItem) => void;
  onDelete?: () => void;
}

const MessageBody: React.FC<MessageBodyProps> = forwardRef(
  (
    {
      editable,
      data,
      loading,
      reasoningContent,
      showMarkdown,
      collapsed,
      toolResultsByCallId,
      isPendingToolTurn,
      onSubmitToolOutputs,
      onStartEdit,
      onSaveEdit,
      onCancelEdit,
      updateMessage
    },
    ref
  ) => {
    const inputRef = useRef<any>(null);
    const imgCountRef = useRef(0);
    const [editContent, setEditContent] = React.useState(data.content);

    const getPasteContent = useCallback(
      async (event: any) => {
        // @ts-ignore
        const clipboardData = event.clipboardData || window.clipboardData;
        const items = clipboardData.items;
        const imgPromises: Promise<string>[] = [];

        for (let i = 0; i < items.length; i++) {
          const item = items[i];

          if (item.kind === 'file' && item.type.indexOf('image') !== -1) {
            const file = item.getAsFile();
            const imgPromise = new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = function (event) {
                const base64String = event.target?.result as string;
                if (base64String) {
                  resolve(base64String);
                } else {
                  reject('Failed to convert image to base64');
                }
              };
              reader.readAsDataURL(file);
            });
            imgPromises.push(imgPromise);
          } else if (item.kind === 'string') {
            // string
          }
        }

        try {
          const imgs = await Promise.all(imgPromises);
          if (imgs.length) {
            const list = _.map(imgs, (img: string) => {
              imgCountRef.current += 1;
              return {
                uid: imgCountRef.current,
                dataUrl: img
              };
            });

            updateMessage?.({
              role: data.role,
              content: data.content,
              uid: data.uid,
              audio: data.audio || [],
              imgs: [...(data.imgs || []), ...list]
            });
          }
        } catch (error) {
          console.error('Error processing images:', error);
        }
      },
      [data, updateMessage]
    );

    const handleOnPaste = (e: any) => {
      const text = e.clipboardData.getData('text');
      if (!text) {
        e.preventDefault();
        getPasteContent(e);
      }
    };

    const handleDeleteImg = (uid: number | string) => {
      const list = _.filter(data.imgs, (item: MessageItem) => item.uid !== uid);
      updateMessage?.({
        role: data.role,
        content: data.content,
        uid: data.uid,
        audio: data.audio || [],
        imgs: list
      });
    };

    const handleDeleteAudio = () => {
      updateMessage?.({
        role: data.role,
        content: data.content,
        uid: data.uid,
        audio: [],
        imgs: data.imgs || []
      });
    };

    const handleEdit = (e: any) => {
      setEditContent(e.target.value);
    };

    const handleCancelEdit = () => {
      setEditContent(data.content);
    };

    const handleSaveEdit = () => {
      updateMessage?.({
        ...data,
        content: editContent,
        audio: data.audio || [],
        imgs: data.imgs
      });
    };

    const handleClickWrapper = (e: any) => {
      if (data.role !== Roles.User && showMarkdown) {
        return;
      }
      e.stopPropagation();
      e.preventDefault();
      inputRef.current?.focus();
    };

    const handleEditKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancelEdit?.();
      } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onSaveEdit?.();
      }
    };

    const renderUserBubble = () => {
      const hasMedia = Boolean(
        data.imgs?.length || (data.audio && data.audio?.length > 0)
      );
      return (
        <div
          className={classNames('user-bubble', {
            'user-bubble-editable': Boolean(onStartEdit),
            'has-img': hasMedia
          })}
          onClick={() => {
            if (onStartEdit) {
              onStartEdit();
            }
          }}
        >
          {hasMedia && (
            <ThumbImgWrapper
              className={classNames({
                'has-content': hasMedia
              })}
              onClick={(e) => e.stopPropagation()}
            >
              <ThumbImg
                style={{ paddingBlockEnd: 0 }}
                editable={editable}
                dataList={data.imgs || []}
                onDelete={handleDeleteImg}
              />
              {data.audio && data.audio.length > 0 && (
                <AudioWrapper>
                  <SimpleAudio
                    url={data.audio?.[0]?.data?.url}
                    name={data.audio?.[0]?.data?.name}
                    onDelete={editable ? handleDeleteAudio : undefined}
                    actions={editable ? undefined : []}
                    height={50}
                  ></SimpleAudio>
                </AudioWrapper>
              )}
            </ThumbImgWrapper>
          )}
          {data.content && (
            <div className="user-bubble-text">{data.content}</div>
          )}
        </div>
      );
    };

    const renderReadOnlyMode = () => {
      if (data.role === Roles.User) {
        return renderUserBubble();
      }
      return (
        <div
          className={classNames('content-item-content', {
            'has-img':
              data.imgs?.length || (data.audio && data.audio?.length > 0)
          })}
        >
          <div className="justify-start">
            <ThumbImg
              editable={editable}
              dataList={data.imgs || []}
              onDelete={handleDeleteImg}
            />
            {data.audio && data.audio.length > 0 && (
              <AudioWrapper>
                <SimpleAudio
                  url={data.audio?.[0]?.data?.url}
                  name={data.audio?.[0]?.data?.name}
                  actions={[]}
                  height={50}
                ></SimpleAudio>
              </AudioWrapper>
            )}
          </div>
          {data.tool_calls && data.tool_calls.length > 0 && (
            <div style={{ paddingInline: 8 }}>
              <ToolCallsPanel
                toolCalls={data.tool_calls}
                toolResultsByCallId={toolResultsByCallId}
                loading={loading}
                isPendingTurn={isPendingToolTurn}
                onSubmitToolOutputs={onSubmitToolOutputs}
              />
            </div>
          )}
          {data.content && <div className="text">{data.content}</div>}
        </div>
      );
    };

    const renderEditMode = () => {
      if (data.role === Roles.User && showMarkdown) {
        return renderUserBubble();
      }
      const hasMedia = Boolean(
        data.imgs?.length || (data.audio && data.audio?.length > 0)
      );
      return (
        <div
          className={classNames('message-content-input', {
            'has-img': hasMedia
          })}
          onClick={handleClickWrapper}
        >
          {hasMedia && (
            <ThumbImgWrapper
              className={classNames({
                'has-content': hasMedia
              })}
            >
              <ThumbImg
                style={{ paddingBlockEnd: 0 }}
                editable={editable}
                dataList={data.imgs || []}
                onDelete={handleDeleteImg}
              />
              {data.audio && data.audio.length > 0 && (
                <AudioWrapper>
                  <SimpleAudio
                    url={data.audio?.[0]?.data?.url}
                    name={data.audio?.[0]?.data?.name}
                    onDelete={handleDeleteAudio}
                    height={50}
                  ></SimpleAudio>
                </AudioWrapper>
              )}
            </ThumbImgWrapper>
          )}
          <>
            {data.role === Roles.User ? (
              <Input.TextArea
                ref={inputRef}
                autoFocus
                value={editContent}
                variant="outlined"
                autoSize={{ minRows: 1, maxRows: 10 }}
                className="message-edit-textarea"
                readOnly={loading}
                onChange={handleEdit}
                onKeyDown={handleEditKeyDown}
                onPaste={handleOnPaste}
              />
            ) : (
              <>
                {showMarkdown ? (
                  <>
                    <ThinkContent
                      collapsed={collapsed}
                      content={reasoningContent.thought}
                      isThinking={loading && reasoningContent.isThinking}
                    ></ThinkContent>
                    {data.tool_calls && data.tool_calls.length > 0 && (
                      <ToolCallsPanel
                        toolCalls={data.tool_calls}
                        toolResultsByCallId={toolResultsByCallId}
                        loading={loading}
                        isPendingTurn={isPendingToolTurn}
                        onSubmitToolOutputs={onSubmitToolOutputs}
                      />
                    )}
                    {reasoningContent.result && (
                      <div className="assistant-markdown">
                        <FullMarkdown
                          content={`${reasoningContent.result || ''}`}
                        ></FullMarkdown>
                      </div>
                    )}
                  </>
                ) : (
                  <Input.TextArea
                    ref={inputRef}
                    autoFocus
                    value={editContent}
                    variant="outlined"
                    autoSize={{ minRows: 1, maxRows: 12 }}
                    className="message-edit-textarea"
                    onChange={handleEdit}
                    onKeyDown={handleEditKeyDown}
                    onPaste={handleOnPaste}
                  />
                )}
              </>
            )}
          </>
        </div>
      );
    };

    useImperativeHandle(ref, () => ({
      handleSaveEdit,
      handleCancelEdit,
      setEditContent
    }));

    return <>{editable ? renderEditMode() : renderReadOnlyMode()}</>;
  }
);

export default MessageBody;
