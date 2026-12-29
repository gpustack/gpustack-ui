import { createContext, useContext } from 'react';
import type { createWorkerLookup } from '../hooks/use-instance-workers';
import type { ClusterOption, ListItem as ModelListItem } from './types';

export type DeploymentResourcesStatus =
  | 'loading'
  | 'ready'
  | 'failed'
  | 'forbidden';

interface DeploymentsContextProps {
  clusterList: ClusterOption[];
  lookupWorker?: ReturnType<typeof createWorkerLookup>;
  deploymentResourcesStatus?: DeploymentResourcesStatus;
  refreshDeploymentResources?: () => Promise<void>;
  generateFormValues: (
    data: ModelListItem,
    gpuOptions: any
  ) => Record<string, any>;
}

export const DeploymentsContext = createContext<DeploymentsContextProps>({
  clusterList: [],
  generateFormValues: () => ({})
});

export const useDeploymentsContext = () => {
  const context = useContext(DeploymentsContext);
  if (!context) {
    throw new Error(
      'useDeploymentsContext must be used within a DeploymentsProvider'
    );
  }
  return context;
};
