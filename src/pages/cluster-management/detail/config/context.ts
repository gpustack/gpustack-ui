import { createContext, useContext } from 'react';
import type { ClusterDetailData } from '../hooks/use-cluster-detail-data';
import type { ClusterTab } from './types';

export interface ClusterDetailContextValue extends ClusterDetailData {
  tab: string;
  setTab: (tab: ClusterTab | string) => void;
}

export const ClusterDetailContext =
  createContext<ClusterDetailContextValue | null>(null);

export const useClusterDetailContext = () => {
  const value = useContext(ClusterDetailContext);
  if (!value) throw new Error('ClusterDetailContext is not mounted');
  return value;
};
