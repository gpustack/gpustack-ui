import { HEADER_HEIGHT } from '@/config/settings';
import { useOverlayScroller } from '@gpustack/core-ui';
import _ from 'lodash';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import CompareContext from '../../config/compare-context';
import {
  MessageItem,
  MessageItemAction,
  ModelSelectionItem
} from '../../config/types';
import usePlaygroundAssistantContext from '../../hooks/use-assistant-context';
import '../../style/multiple-chat.less';
import EmptyModels from '../empty-models';
import MessageInput from '../message-input';
import ActiveModels from './active-models';

type CurrentMessage = Omit<MessageItem, 'uid'>;

interface MultiCompareProps {
  active: boolean;
  modelList: (Global.BaseOption<string> & { type?: string })[];
  loaded?: boolean;
  refreshModels?: (options?: {
    force?: boolean;
  }) => Promise<Global.BaseOption<string>[] | null>;
}

const MultiCompare: React.FC<MultiCompareProps> = ({
  modelList,
  loaded,
  active,
  refreshModels
}) => {
  const { initialize } = useOverlayScroller();
  const [loadingStatus, setLoadingStatus] = useState<Record<symbol, boolean>>(
    {}
  );
  const [pendingToolsStatus, setPendingToolsStatus] = useState<
    Record<symbol, boolean>
  >({});
  const [modelSelections, setModelSelections] = useState<ModelSelectionItem[]>(
    []
  );
  usePlaygroundAssistantContext(
    'chat',
    'compare',
    modelSelections.map(({ value }) => value),
    active
  );

  const [globalParams, setGlobalParams] = useState<Record<string, any>>({});
  const [spans, setSpans] = useState<{
    span: number;
    count: number;
  }>({
    span: 12,
    count: 2
  });
  const modelsCounterMap = useRef<Record<string, number>>({});
  const modelRefs = useRef<any>({});
  const chatListScrollRef = useRef<any>(null);
  const initializedSelectionsRef = useRef(false);
  const activeSubmitEpochRef = useRef<number | null>(null);
  const submitEpochRef = useRef(0);
  const mountedRef = useRef(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const invalidatePendingSubmit = useCallback(() => {
    submitEpochRef.current += 1;
    activeSubmitEpochRef.current = null;
    setRefreshing(false);
  }, []);
  const boxHeight = `calc(100vh - var(--app-banner-height, 0px) - ${HEADER_HEIGHT}px - 2px - var(--page-header-height) - var(--page-content-padding) - var(--page-content-padding))`;
  const [actions, setActions] = useState<MessageItemAction[]>([
    'upload',
    'delete',
    'copy',
    'edit'
  ]);

  const isLoading = useMemo(() => {
    const modelRefList = Object.getOwnPropertySymbols(loadingStatus);
    return modelRefList.some((instanceId: symbol) => loadingStatus[instanceId]);
  }, [loadingStatus]);

  const hasPendingTools = useMemo(() => {
    const modelRefList = Object.getOwnPropertySymbols(pendingToolsStatus);
    return modelRefList.some(
      (instanceId: symbol) => pendingToolsStatus[instanceId]
    );
  }, [pendingToolsStatus]);

  const setModelCounter = (model: string) => {
    modelsCounterMap.current[model] = _.add(modelsCounterMap.current[model], 1);
    return modelsCounterMap.current[model];
  };

  const pruneInstanceSymbol = (instanceId: symbol) => {
    modelRefs.current[instanceId] = null;
    loadingStatus[instanceId] = false;
    setPendingToolsStatus((prev) => {
      if (!prev[instanceId]) return prev;
      const next = { ...prev };
      delete next[instanceId];
      return next;
    });
  };

  const handleSubmit = (currentMessage: CurrentMessage) => {
    if (
      hasPendingTools ||
      !modelList.length ||
      activeSubmitEpochRef.current === submitEpochRef.current
    ) {
      return false;
    }
    const epoch = submitEpochRef.current;
    activeSubmitEpochRef.current = epoch;
    setRefreshing(true);

    void (async () => {
      try {
        const latestModels = refreshModels
          ? await refreshModels({ force: true })
          : null;
        if (!mountedRef.current || epoch !== submitEpochRef.current) {
          return;
        }
        const modelRefList = Object.getOwnPropertySymbols(modelRefs.current);
        modelRefList.forEach((instanceId: symbol) => {
          const ref = modelRefs.current[instanceId];
          ref?.submit(currentMessage, latestModels);
        });
      } finally {
        if (activeSubmitEpochRef.current === epoch) {
          activeSubmitEpochRef.current = null;
          if (mountedRef.current) {
            setRefreshing(false);
          }
        }
      }
    })();

    return true;
  };

  const handleAddMessage = (message: CurrentMessage) => {
    if (hasPendingTools) {
      return;
    }
    const modelRefList = Object.getOwnPropertySymbols(modelRefs.current);
    modelRefList.forEach((instanceId: symbol) => {
      const ref = modelRefs.current[instanceId];
      ref?.addNewMessage(message);
    });
  };

  const handleAbortFetch = () => {
    invalidatePendingSubmit();
    const modelRefList = Object.getOwnPropertySymbols(modelRefs.current);
    modelRefList.forEach((instanceId: symbol) => {
      const ref = modelRefs.current[instanceId];
      ref?.abortFetch();
    });
  };

  const setModelRefs = useCallback(
    (instanceId: symbol, el: React.MutableRefObject<any>) => {
      modelRefs.current[instanceId] = el;
    },
    []
  );

  const handleSetLoadingStatus = (instanceId: symbol, status: boolean) => {
    setLoadingStatus((preStatus) => {
      const newState = { ...preStatus };
      newState[instanceId] = status;
      return newState;
    });
  };

  const handleSetPendingToolsStatus = (
    instanceId: symbol,
    pending: boolean
  ) => {
    setPendingToolsStatus((preStatus) => {
      if (Boolean(preStatus[instanceId]) === pending) {
        return preStatus;
      }
      const newState = { ...preStatus };
      newState[instanceId] = pending;
      return newState;
    });
  };

  const handleClearAll = () => {
    invalidatePendingSubmit();
    const modelRefList = Object.getOwnPropertySymbols(modelRefs.current);
    modelRefList.forEach((instanceId: symbol) => {
      const ref = modelRefs.current[instanceId];
      ref?.clear();
    });
  };

  const adjustSpan = () => {
    const count = spans.count - 1;
    if (spans.count === 6) {
      setSpans({
        span: 8,
        count: count
      });
    } else if (spans.count === 5) {
      setSpans({
        span: 12,
        count: count
      });
    } else if (spans.count === 4) {
      setSpans({
        span: 8,
        count: count
      });
    } else if (spans.count === 3) {
      setSpans({
        span: 12,
        count: count
      });
    }
  };

  const handleDeleteModel = (instanceId: symbol) => {
    invalidatePendingSubmit();
    const newModelList = modelSelections.filter(
      (model) => model.instanceId !== instanceId
    );
    pruneInstanceSymbol(instanceId);

    adjustSpan();
    setModelSelections(newModelList);
  };

  const handleUpdateModelSelections = (
    list: (Global.BaseOption<string> & { instanceId: symbol })[]
  ) => {
    invalidatePendingSubmit();
    const newList = list.map((item) => {
      return {
        ...item,
        uid: setModelCounter(item.value),
        instanceId: Symbol(item.value)
      };
    });
    const updateList = _.concat(modelSelections, newList);
    const span = Math.floor(24 / updateList.length);
    setSpans({
      span: span < 8 ? 8 : span,
      count: spans.count
    });
    setModelSelections(updateList);
  };

  const handleApplySystemChangeToAll = (message: string) => {
    const modelRefList = Object.getOwnPropertySymbols(modelRefs.current);
    modelRefList.forEach((instanceId: symbol) => {
      const ref = modelRefs.current[instanceId];
      ref?.setSystemMessage(message);
    });
  };

  const handlePresetPrompt = (list: { role: string; content: string }[]) => {
    const sysMsg = list.filter((item) => item.role === 'system');
    const userMsg = list.filter((item) => item.role === 'user');

    const modelRefList = Object.getOwnPropertySymbols(modelRefs.current);
    modelRefList.forEach(async (instanceId: symbol) => {
      const ref = modelRefs.current[instanceId];
      ref?.presetPrompt(userMsg);
      ref?.setSystemMessage(_.get(sysMsg, '0.content', ''));
    });
  };

  const handleUpdateModelList = (spans: { span: number; count: number }) => {
    const list = modelSelections;
    // less than count
    if (list.length < spans.count) {
      const restCount = spans.count - list.length;
      const restList = _.slice(modelList, list.length, list.length + restCount);
      const resultList = Array.from(
        { length: restCount - restList.length },
        (_, index) => {
          return {
            label: '',
            value: '',
            type: 'empty'
          };
        }
      );
      const newResultList = _.concat(restList, resultList).map((item: any) => {
        return {
          ...item,
          uid: setModelCounter(item.value || 'empty'),
          instanceId:
            item.type === 'empty' ? Symbol('empty') : Symbol(item.value)
        };
      });
      setModelSelections(_.concat(list, newResultList));
      return;
    }
    // more than count
    if (list.length > spans.count) {
      const newList = list.slice(0, spans.count);
      setModelSelections(newList);
      return;
    }
  };

  const updateLayout = (value: { span: number; count: number }) => {
    invalidatePendingSubmit();
    setSpans(value);
    handleUpdateModelList(value);
  };

  useEffect(() => {
    if (!modelList.length || initializedSelectionsRef.current) {
      return;
    }

    initializedSelectionsRef.current = true;
    modelRefs.current = {};
    let list = _.take(modelList, spans.count);
    if (list.length < spans.count && list.length > 0) {
      const restCount = spans.count - list.length;
      const restList = Array.from({ length: restCount }, (_, index) => {
        return {
          label: '',
          value: '',
          type: 'empty'
        };
      });
      list = _.concat(list, restList);
    }
    const resultList = list.map((item: any) => {
      return {
        ...item,
        uid: setModelCounter(item.value || 'empty'),
        instanceId: item.type === 'empty' ? Symbol('empty') : Symbol(item.value)
      };
    });
    setModelSelections(resultList);
  }, [modelList]);

  useEffect(() => {
    if (chatListScrollRef.current) {
      initialize(chatListScrollRef.current);
    }
  }, [chatListScrollRef.current, initialize]);

  return (
    <div className="multiple-chat" style={{ height: boxHeight }}>
      <div className="chat-list" ref={chatListScrollRef}>
        {modelList.length > 0 || modelSelections.length > 0 ? (
          <CompareContext.Provider
            value={{
              spans,
              globalParams,
              loadingStatus,
              modelFullList: modelList,
              refreshing,
              refreshModels,
              invalidatePendingSubmit,
              actions,
              handleApplySystemChangeToAll,
              setGlobalParams,
              setLoadingStatus: handleSetLoadingStatus,
              setPendingToolsStatus: handleSetPendingToolsStatus,
              handleDeleteModel: handleDeleteModel
            }}
          >
            <ActiveModels
              spans={spans}
              modelSelections={modelSelections}
              setModelRefs={setModelRefs}
            ></ActiveModels>
          </CompareContext.Provider>
        ) : (
          loaded && (
            <EmptyModels
              style={{
                height: '100%',
                paddingBottom: 60
              }}
            ></EmptyModels>
          )
        )}
      </div>
      <div>
        <MessageInput
          loading={isLoading || refreshing}
          disabled={
            isLoading ||
            refreshing ||
            hasPendingTools ||
            !modelSelections.length ||
            !modelList.length
          }
          addDisabled={hasPendingTools || refreshing}
          handleSubmit={handleSubmit}
          addMessage={handleAddMessage}
          handleAbortFetch={handleAbortFetch}
          clearAll={handleClearAll}
          updateLayout={updateLayout}
          setModelSelections={handleUpdateModelSelections}
          actions={['clear', 'layout', 'role', 'upload', 'add', 'paste']}
          defaultChecked={false}
          variant="card"
          defaultSize={{
            minRows: 2,
            maxRows: 6
          }}
        />
      </div>
    </div>
  );
};

export default MultiCompare;
