import { Spin } from 'antd';
import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState
} from 'react';
import { CHAT_API } from '../apis';
import MessageInput from '../components/message-input';
import MessageContent from '../components/multiple-chat/message-content';
import SystemMessage from '../components/multiple-chat/system-message';
import ReferenceParams from '../components/reference-params';
import RightContainer from '../components/right-container';
import ToolsConfig from '../components/tools-config';
import ViewCommonCode from '../components/view-common-code';
import { Roles, generateMessagesByListContent } from '../config';
import { buildRequestToolsParams } from '../config/tools';
import { MessageItem, PlaygroundToolItem } from '../config/types';
import { LLM_METAKEYS, llmInitialValues } from '../hooks/config';
import usePlaygroundAssistantContext from '../hooks/use-assistant-context';
import useChatCompletion, {
  ToolOutputSubmission
} from '../hooks/use-chat-completion';
import { useInitLLmMeta } from '../hooks/use-init-llm';
import '../style/ground-llm.less';
import '../style/system-message-wrap.less';
import { generateLLMCode } from '../view-code/llm';
import DataForm from './forms';
import { ChatParamsConfig } from './params-config';

interface MessageProps {
  active: boolean;
  modelList: Global.BaseOption<string>[];
  loaded?: boolean;
  refreshModels?: (options?: {
    force?: boolean;
  }) => Promise<Global.BaseOption<string>[] | null>;
  ref?: any;
}

const GroundLeft: React.FC<MessageProps> = forwardRef((props, ref) => {
  const { modelList, active, refreshModels } = props;
  const [systemMessage, setSystemMessage] = useState('');
  const [toolsState, setToolsState] = useState<{
    tools: PlaygroundToolItem[];
    toolsEnabled: boolean;
  }>({
    tools: [],
    toolsEnabled: false
  });
  const [show, setShow] = useState(false);
  const [collapse, setCollapse] = useState(false);
  const scroller = useRef<any>(null);
  const submittingRef = useRef(false);
  const submitEpochRef = useRef(0);
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const {
    submitMessage,
    submitToolOutputs,
    handleStopConversation,
    handleAddNewMessage,
    handleClear,
    setMessageList,
    tokenResult,
    messageList,
    pendingToolCalls,
    loading
  } = useChatCompletion(scroller);
  const {
    handleOnValuesChange,
    handleOnModelChange,
    syncModelMeta,
    formRef,
    setParams,
    paramsConfig,
    parameters,
    modelMeta
  } = useInitLLmMeta(
    { modelList, isChat: true },
    {
      defaultValues: llmInitialValues,
      defaultParamsConfig: ChatParamsConfig,
      metaKeys: LLM_METAKEYS
    }
  );
  usePlaygroundAssistantContext('chat', 'chat', parameters.model, active);

  console.log('parameters', parameters);
  useImperativeHandle(ref, () => {
    return {
      viewCode() {
        setShow(true);
      },
      setCollapse() {
        setCollapse(!collapse);
      },
      collapse: collapse
    };
  });

  const requestParameters = useMemo(() => {
    return {
      ...parameters,
      ...buildRequestToolsParams(toolsState.tools, toolsState.toolsEnabled)
    };
  }, [parameters, toolsState]);

  const viewCodeContent = useMemo(() => {
    const resultList = systemMessage
      ? [{ role: Roles.System, content: systemMessage }]
      : [];
    const list = generateMessagesByListContent([...messageList]);
    return generateLLMCode({
      api: CHAT_API,
      parameters: {
        ...requestParameters,
        messages: [...resultList, ...list]
      }
    });
  }, [messageList, systemMessage, requestParameters]);

  const generateValidMessage = (message: Omit<MessageItem, 'uid'>) => {
    if (!message.content && !message.imgs?.length && !message.audio?.length) {
      return undefined;
    }
    return message;
  };

  const handleModelChange = (val: string) => {
    submitEpochRef.current += 1;
    handleOnModelChange(val);
    refreshModels?.();
  };

  const handleStop = () => {
    submitEpochRef.current += 1;
    handleStopConversation();
  };

  const handleClearMessages = () => {
    submitEpochRef.current += 1;
    handleClear();
  };

  const resolveRequestParameters = async () => {
    let nextParameters = parameters;
    if (refreshModels) {
      const latestModels = await refreshModels({ force: true });
      if (latestModels) {
        nextParameters = syncModelMeta(latestModels);
      }
    }
    return {
      ...nextParameters,
      ...buildRequestToolsParams(toolsState.tools, toolsState.toolsEnabled)
    };
  };

  const handleSendMessage = async (message: Omit<MessageItem, 'uid'>) => {
    if (pendingToolCalls || submittingRef.current) {
      return;
    }
    const currentMessage = generateValidMessage(message);
    const epoch = submitEpochRef.current;
    submittingRef.current = true;
    try {
      const latestParameters = await resolveRequestParameters();
      if (!mountedRef.current || epoch !== submitEpochRef.current) {
        return;
      }
      submitMessage({
        system: systemMessage
          ? { role: Roles.System, content: systemMessage }
          : undefined,
        current: currentMessage,
        parameters: latestParameters
      });
    } finally {
      submittingRef.current = false;
    }
  };

  const handleSubmitToolOutputs = async (outputs: ToolOutputSubmission[]) => {
    if (submittingRef.current) {
      return;
    }
    const epoch = submitEpochRef.current;
    submittingRef.current = true;
    try {
      const latestParameters = await resolveRequestParameters();
      if (!mountedRef.current || epoch !== submitEpochRef.current) {
        return;
      }
      submitToolOutputs({
        outputs,
        system: systemMessage
          ? { role: Roles.System, content: systemMessage }
          : undefined,
        parameters: latestParameters
      });
    } finally {
      submittingRef.current = false;
    }
  };

  const handleCloseViewCode = () => {
    setShow(false);
  };

  return (
    <div className="ground-left-wrapper">
      <div className="ground-left">
        <div className="message-list-wrap" ref={scroller}>
          <>
            <div
              style={{
                marginBottom: 20
              }}
            >
              <SystemMessage
                style={{
                  borderRadius: 'var(--border-radius-mini)',
                  overflow: 'hidden'
                }}
                systemMessage={systemMessage}
                setSystemMessage={setSystemMessage}
              ></SystemMessage>
            </div>

            <div className="content">
              <MessageContent
                messageList={messageList}
                setMessageList={setMessageList}
                onSubmitToolOutputs={handleSubmitToolOutputs}
                editable={true}
                loading={loading}
                actions={['upload', 'delete', 'copy', 'edit']}
              />
              {loading && (
                <Spin size="small">
                  <div style={{ height: '46px' }}></div>
                </Spin>
              )}
            </div>
          </>
        </div>
        {tokenResult && !loading && (
          <div style={{ height: 40 }}>
            <ReferenceParams usage={tokenResult}></ReferenceParams>
          </div>
        )}
        <div className="ground-left-footer">
          <MessageInput
            defaultSize={{
              minRows: 5,
              maxRows: 5
            }}
            actions={['clear', 'layout', 'role', 'upload', 'add', 'paste']}
            defaultChecked={false}
            loading={loading}
            disabled={!parameters.model || Boolean(pendingToolCalls)}
            addDisabled={Boolean(pendingToolCalls)}
            isEmpty={!messageList.length}
            handleSubmit={handleSendMessage}
            addMessage={handleAddNewMessage}
            handleAbortFetch={handleStop}
            clearAll={handleClearMessages}
          />
        </div>
      </div>
      <RightContainer collapsed={collapse}>
        <DataForm
          ref={formRef}
          meta={modelMeta}
          onValuesChange={handleOnValuesChange}
          onModelChange={handleModelChange}
          paramsConfig={paramsConfig}
          initialValues={llmInitialValues}
          modelList={modelList}
          extra={
            <ToolsConfig
              tools={toolsState.tools}
              toolsEnabled={toolsState.toolsEnabled}
              onChange={setToolsState}
            />
          }
        />
      </RightContainer>
      <ViewCommonCode
        open={show}
        viewCodeContent={viewCodeContent}
        onCancel={handleCloseViewCode}
      ></ViewCommonCode>
    </div>
  );
});

export default GroundLeft;
