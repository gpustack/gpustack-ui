import {
  ClearOutlined,
  DeleteOutlined,
  MoreOutlined,
  SettingOutlined
} from '@ant-design/icons';
import {
  AutoTooltip,
  BaseSelect,
  IconFont,
  OverlayScroller
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Checkbox, Dropdown, Popover, Spin } from 'antd';
import _ from 'lodash';
import React, {
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState
} from 'react';
import 'simplebar-react/dist/simplebar.min.css';
import { CHAT_API } from '../../apis';
import DataForm from '../../chat/forms';
import { ChatParamsConfig } from '../../chat/params-config';
import { Roles, generateMessagesByListContent } from '../../config';
import CompareContext from '../../config/compare-context';
import {
  buildRequestToolsParams,
  getActiveBuiltinToolNames
} from '../../config/tools';
import {
  MessageItem,
  ModelSelectionItem,
  PlaygroundToolItem
} from '../../config/types';
import { LLM_METAKEYS, llmInitialValues } from '../../hooks/config';
import useChatCompletion, {
  ToolOutputSubmission
} from '../../hooks/use-chat-completion';
import { useInitLLmMeta } from '../../hooks/use-init-llm';
import '../../style/model-item.less';
import { generateLLMCode } from '../../view-code/llm';
import ReferenceParams from '../reference-params';
import ToolsConfig from '../tools-config';
import ViewCommonCode from '../view-common-code';
import MessageContent from './message-content';
import SystemMessage from './system-message';
interface ModelItemProps {
  model: string;
  modelList: ModelSelectionItem[];
  instanceId: symbol;
  ref: any;
}

const ModelItem: React.FC<ModelItemProps> = forwardRef((props, ref) => {
  const { modelList, ...restProps } = props;
  const { model, instanceId } = restProps;
  const {
    globalParams,
    setGlobalParams,
    setLoadingStatus,
    setPendingToolsStatus,
    handleDeleteModel,
    handleApplySystemChangeToAll,
    modelFullList,
    refreshing,
    refreshModels,
    invalidatePendingSubmit,
    actions
  } = useContext(CompareContext);
  const {
    handleOnValuesChange,
    handleOnModelChange,
    syncModelMeta,
    setParams,
    formRef,
    paramsConfig,
    parameters,
    modelMeta
  } = useInitLLmMeta(
    {
      ...restProps,
      modelList: modelFullList
    },
    {
      defaultValues: llmInitialValues,
      defaultParamsConfig: ChatParamsConfig,
      metaKeys: LLM_METAKEYS
    }
  );
  const intl = useIntl();
  const isApplyToAllModels = useRef(false);
  const [systemMessage, setSystemMessage] = useState<string>('');
  const [toolsState, setToolsState] = useState<{
    tools: PlaygroundToolItem[];
    toolsEnabled: boolean;
  }>({
    tools: [],
    toolsEnabled: false
  });
  const [show, setShow] = useState(false);
  const scroller = useRef<any>(null);
  const activeToolSubmitEpochRef = useRef<number | null>(null);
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
    handleAddNewMessage,
    handleClear,
    setMessageList,
    handleStopConversation,
    tokenResult,
    messageList,
    pendingToolCalls,
    loading
  } = useChatCompletion(scroller);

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

  const abortFetch = () => {
    submitEpochRef.current += 1;
    activeToolSubmitEpochRef.current = null;
    handleStopConversation();
    setLoadingStatus(instanceId, false);
  };

  const handleClearMessages = () => {
    submitEpochRef.current += 1;
    activeToolSubmitEpochRef.current = null;
    handleClear();
  };

  const handleDelete = () => {
    handleDeleteModel(instanceId);
  };

  const generateValidMessage = (message: Omit<MessageItem, 'uid'>) => {
    if (!message.content && !message.imgs?.length && !message.audio?.length) {
      return undefined;
    }
    return message;
  };

  const handleSubmit = (
    currentMessage: Omit<MessageItem, 'uid'>,
    latestModels?: Global.BaseOption<string>[] | null
  ) => {
    if (pendingToolCalls) {
      return;
    }
    const currentMsg = generateValidMessage(currentMessage);
    const nextParameters = syncModelMeta(latestModels ?? undefined);

    submitMessage({
      system: systemMessage
        ? { role: Roles.System, content: systemMessage }
        : undefined,
      current: currentMsg,
      parameters: {
        ...nextParameters,
        ...buildRequestToolsParams(toolsState.tools, toolsState.toolsEnabled)
      },
      builtinToolNames: getActiveBuiltinToolNames(
        toolsState.tools,
        toolsState.toolsEnabled
      )
    });
  };

  const handleSubmitToolOutputs = async (outputs: ToolOutputSubmission[]) => {
    if (activeToolSubmitEpochRef.current === submitEpochRef.current) {
      return;
    }
    const epoch = submitEpochRef.current;
    activeToolSubmitEpochRef.current = epoch;
    try {
      const latestModels = refreshModels
        ? await refreshModels({ force: true })
        : null;
      if (!mountedRef.current || epoch !== submitEpochRef.current) {
        return;
      }
      const nextParameters = syncModelMeta(latestModels ?? undefined);
      submitToolOutputs({
        outputs,
        system: systemMessage
          ? { role: Roles.System, content: systemMessage }
          : undefined,
        parameters: {
          ...nextParameters,
          ...buildRequestToolsParams(toolsState.tools, toolsState.toolsEnabled)
        },
        builtinToolNames: getActiveBuiltinToolNames(
          toolsState.tools,
          toolsState.toolsEnabled
        )
      });
    } finally {
      if (activeToolSubmitEpochRef.current === epoch) {
        activeToolSubmitEpochRef.current = null;
      }
    }
  };

  const handleApplyToAllModels = (e: any) => {
    isApplyToAllModels.current = e.target.checked;
    if (e.target.checked) {
      setGlobalParams({
        ..._.omit(parameters, 'model'),
        __toolsConfig: toolsState
      });
    }
  };

  const handleToolsStateChange = (nextState: {
    tools: PlaygroundToolItem[];
    toolsEnabled: boolean;
  }) => {
    setToolsState(nextState);
    if (isApplyToAllModels.current) {
      setGlobalParams({
        ..._.omit(parameters, 'model'),
        __toolsConfig: nextState
      });
    }
  };

  const OnValuesChange = useCallback(
    (changeValues: any, allValues: Record<string, any>) => {
      const nextParams = handleOnValuesChange(changeValues, {
        ...allValues,
        model: parameters.model
      });
      if (isApplyToAllModels.current && nextParams) {
        setGlobalParams({
          ..._.omit(nextParams, 'model'),
          __toolsConfig: toolsState
        });
      }
    },
    [parameters, toolsState]
  );

  const handleCloseViewCode = () => {
    setShow(false);
  };

  const onModelChange = (value: string) => {
    if (refreshing) {
      return;
    }
    invalidatePendingSubmit?.();
    handleOnModelChange(value);
    handleClearMessages();
    refreshModels?.();
  };

  const actionItems = useMemo(() => {
    const list: {
      label: string;
      key: string;
      icon: React.ReactNode;
      danger?: boolean;
      disabled?: boolean;
      onClick: () => void;
    }[] = [
      {
        label: intl.formatMessage({ id: 'common.button.clear' }),
        key: 'clear',
        icon: <ClearOutlined />,
        danger: false,
        disabled: Boolean(refreshing),
        onClick: () => {
          if (refreshing) {
            return;
          }
          handleClearMessages();
          setSystemMessage('');
        }
      },
      {
        label: intl.formatMessage({ id: 'playground.viewcode' }),
        key: 'viewcode',
        icon: <IconFont type="icon-code" />,
        onClick: () => {
          setShow(true);
        }
      }
    ];

    if (modelList.length > 2) {
      list.push({
        label: intl.formatMessage({ id: 'common.button.delete' }),
        key: 'delete',
        icon: <DeleteOutlined />,
        danger: true,
        disabled: Boolean(refreshing),
        onClick: () => {
          if (refreshing) {
            return;
          }
          handleDelete();
        }
      });
    }
    return list;
  }, [modelList, intl, refreshing]);

  useEffect(() => {
    const { __toolsConfig, ...restGlobalParams } = globalParams || {};
    setParams((prev: any) => {
      return {
        ...prev,
        ...restGlobalParams
      };
    });
    formRef.current?.setFieldsValue({
      ...restGlobalParams
    });
    if (__toolsConfig) {
      setToolsState({
        tools: __toolsConfig.tools,
        toolsEnabled: __toolsConfig.toolsEnabled
      });
    }
  }, [globalParams]);

  useEffect(() => {
    setLoadingStatus(instanceId, loading);
    return () => {
      setLoadingStatus(instanceId, false);
    };
  }, [loading]);

  useEffect(() => {
    const hasPending = Boolean(pendingToolCalls);
    setPendingToolsStatus?.(instanceId, hasPending);
    return () => {
      setPendingToolsStatus?.(instanceId, false);
    };
  }, [Boolean(pendingToolCalls)]);

  useImperativeHandle(ref, () => {
    return {
      submit: handleSubmit,
      abortFetch,
      addNewMessage: handleAddNewMessage,
      clear: handleClearMessages,
      setSystemMessage,
      loading
    };
  });

  return (
    <div className="model-item">
      <div className="header">
        <span className="title">
          <BaseSelect
            style={{ width: '100%' }}
            variant="borderless"
            disabled={Boolean(refreshing)}
            options={modelFullList}
            onChange={onModelChange}
            value={parameters.model}
            labelRender={(data) => {
              return (
                <AutoTooltip
                  ghost
                  tooltipProps={{
                    placement: 'right'
                  }}
                  minWidth={60}
                  maxWidth={220}
                >
                  {data.label}
                </AutoTooltip>
              );
            }}
            optionRender={(data) => {
              return (
                <AutoTooltip
                  ghost
                  tooltipProps={{
                    placement: 'right'
                  }}
                  minWidth={60}
                  maxWidth={220}
                >
                  {data.label}
                </AutoTooltip>
              );
            }}
          ></BaseSelect>
        </span>
        {tokenResult && !loading && (
          <ReferenceParams usage={tokenResult} scaleable></ReferenceParams>
        )}
        <span className="action">
          <Dropdown
            menu={{
              items: actionItems
            }}
            placement="bottomRight"
          >
            <Button
              type="text"
              icon={<MoreOutlined style={{ fontSize: '14px' }} />}
              size="small"
            ></Button>
          </Dropdown>
          <Popover
            autoAdjustOverflow={true}
            styles={{
              container: {
                width: 375,
                paddingInline: 0
              }
            }}
            content={
              <OverlayScroller
                maxHeight={500}
                style={{ paddingInline: '24px' }}
                oppositeTheme={true}
              >
                <DataForm
                  ref={formRef}
                  meta={modelMeta}
                  onValuesChange={OnValuesChange}
                  paramsConfig={paramsConfig}
                  initialValues={parameters}
                  showModelSelector={false}
                  parametersTitle={
                    <div className="flex-center flex-between">
                      <span>
                        {intl.formatMessage({ id: 'playground.parameters' })}
                      </span>
                      <Checkbox onChange={handleApplyToAllModels}>
                        {intl.formatMessage({
                          id: 'playground.compare.applytoall'
                        })}
                      </Checkbox>
                    </div>
                  }
                  extra={
                    <ToolsConfig
                      tools={toolsState.tools}
                      toolsEnabled={toolsState.toolsEnabled}
                      onChange={handleToolsStateChange}
                    />
                  }
                />
              </OverlayScroller>
            }
            trigger={['click']}
            arrow={false}
            fresh={true}
            title={false}
          >
            <Button
              type="text"
              icon={<SettingOutlined />}
              size="small"
            ></Button>
          </Popover>
        </span>
      </div>
      <SystemMessage
        showApplyToAll={true}
        systemMessage={systemMessage}
        applyToAll={handleApplySystemChangeToAll}
        setSystemMessage={setSystemMessage}
      ></SystemMessage>
      <div className="content" ref={scroller}>
        <div>
          <MessageContent
            messageList={messageList}
            setMessageList={setMessageList}
            onSubmitToolOutputs={handleSubmitToolOutputs}
            loading={loading}
            actions={actions}
            editable={true}
          />
          <Spin spinning={loading} size="small" style={{ width: '100%' }} />
        </div>
      </div>
      <ViewCommonCode
        open={show}
        viewCodeContent={viewCodeContent}
        onCancel={handleCloseViewCode}
      ></ViewCommonCode>
    </div>
  );
});

export default ModelItem;
