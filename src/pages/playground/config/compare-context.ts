import React from 'react';
import { MessageItemAction } from './types';

interface CompareContextProps {
  spans: {
    span: number;
    count: number;
  };
  actions?: MessageItemAction[];
  systemMessage?: string;
  globalParams: Record<string, any>;
  loadingStatus: Record<symbol, boolean>;
  modelFullList: (Global.BaseOption<string> & { type?: string })[];
  refreshing?: boolean;
  refreshModels?: (options?: {
    force?: boolean;
  }) => Promise<Global.BaseOption<string>[] | null>;
  invalidatePendingSubmit?: () => void;
  handleApplySystemChangeToAll: (val: string) => void;
  handleDeleteModel: (instanceId: symbol) => void;
  setSystemMessage?: (message: string) => void;
  setGlobalParams: (value: Record<string, any>) => void;
  setLoadingStatus: (instanceId: symbol, status: boolean) => void;
  setPendingToolsStatus?: (instanceId: symbol, pending: boolean) => void;
}
const CompareContext = React.createContext<CompareContextProps>(
  {} as CompareContextProps
);

export default CompareContext;
