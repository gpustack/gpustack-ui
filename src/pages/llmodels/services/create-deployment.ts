import { getDeploymentsPlugin } from '@/plugins/deployments';
import { createModel } from '../apis';
import type { FormData } from '../config/types';

/** Creates what a deployment form was submitted with. */
export const createDeployment = (data: FormData) => {
  const { saveCreate } = getDeploymentsPlugin();
  return saveCreate
    ? saveCreate({
        data,
        save: (options) => createModel({ data }, options)
      })
    : createModel({ data });
};
