import { getDeploymentsPlugin } from '@/plugins/deployments';
import type { FormInstance } from 'antd';
import omit from 'lodash/omit';
import type { FormData } from '../../config/types';

export function getCatalogFormValues<T extends Partial<FormData>>(
  form: Partial<Pick<FormInstance, 'getFieldsValue'>> | null | undefined,
  values: T
): Partial<FormData> & T {
  // The store holds catalog source fields. Submitted values own normalized
  // roles and selectors, including an explicit null when PD is disabled.
  const stored = form?.getFieldsValue?.(true) ?? {};
  // The store holds what a plugin's sections show, not what it submits: its
  // fields come from the submitted values only, or not at all.
  const result = {
    ...omit(stored, [
      'scheduleType',
      'manualGpuMode',
      'pdMode',
      'scheduler_validation',
      ...(getDeploymentsPlugin().form?.fields ?? [])
    ]),
    ...values
  };
  if (!result.roles?.length) {
    return result;
  }
  // Keep the registered deployment env and reset the hidden ordinary-model
  // controls, whose unmount can restore initialValues with preserve=false.
  return {
    ...result,
    backend_parameters: [],
    env: values.env ?? {},
    worker_selector: {},
    gpu_selector: null,
    gpu_type_selector: null,
    placement_strategy: undefined,
    extended_kv_cache: { ...result.extended_kv_cache, enabled: false },
    lora_list: []
  };
}
