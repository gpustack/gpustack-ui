import { PageAction } from '@/config';
import CategorySelect from '@/pages/_components/category-select';
import DocLink from '@/pages/_components/doc-link';
import { genericReferLink } from '@/pages/model-routes/config';
import { CheckboxField, LabelSelector } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Form } from 'antd';
import _ from 'lodash';
import { useMemo } from 'react';
import { RequestPriorityModeValueMap } from '../config';
import { useFormContext } from '../config/form-context';
import { FormData } from '../config/types';
import { backendOptionsMap } from '../constants/backend-parameters';
import { supportsDistributedInference } from '../utils/backend-engine';
import { requestPriorityFamily } from '../utils/request-priority';
import BackendParametersList from './backend-parameters-list';
import ModelLoraList from './model-lora-list';
import { deploymentEngineBackends } from './roles/transform';
import SchedulerValidationField from './scheduler-validation-field';
import VolumeMountsList from './volume-mounts-list';

const AdvanceConfig = ({
  pdActive,
  getEnvValueFromEvent
}: {
  pdActive?: boolean;
  getEnvValueFromEvent?: (env: FormData['env']) => FormData['env'];
} = {}) => {
  const intl = useIntl();
  const form = Form.useFormInstance();
  const backend = Form.useWatch('backend', form);
  const modelRouteEnable = Form.useWatch('enable_model_route', form);
  const {
    onValuesChange,
    realAction,
    action,
    backendOptions,
    flatBackendOptions,
    isGGUF,
    modelContextData,
    initialValues
  } = useFormContext();

  const currentBackendOptions = useMemo(() => {
    return flatBackendOptions?.find((item) => item.value === backend);
  }, [backend, flatBackendOptions]);

  // Anthropic Messages is a chat surface, so the declaration only means
  // something on a backend that has one. vox-box serves /v1/audio/* and nothing
  // else, which is a fact about what it is rather than about which build is
  // running — the one exclusion that cannot go stale.
  //
  // Everything else stays, llama-box included: upstream llama.cpp serves
  // /v1/messages as of ggml-org/llama.cpp#17570, so whether a given build
  // answers it is a property of the image. That is the whole reason this is
  // declared by whoever deploys instead of derived here.
  const servesChatCompletions = backend !== backendOptionsMap.voxBox;

  // Which engine family the request priority is translated for. Under PD a
  // role's own backend decides, so the roles are watched: a role switching
  // engine changes which modes the deployment can be saved with.
  const roles = Form.useWatch('roles', form);
  const priorityFamily = requestPriorityFamily(
    deploymentEngineBackends(
      { ...form.getFieldsValue(true), backend, roles },
      !!pdActive
    ),
    flatBackendOptions
  );
  // Shown only for an engine the gateway can translate for. Where the
  // engines cannot be saved with the mode, it is not shown: the payload
  // settles on `OFF` there whatever the form holds, so a switch that could
  // be ticked would only be undone on save.
  const showRequestPriorityMode = priorityFamily !== null;

  const onSelectorChange = (field: string, allowEmpty?: boolean) => {
    const workerSelector = form.getFieldValue(field);
    // check if all keys have values
    const hasEmptyValue = _.some(_.keys(workerSelector), (k: string) => {
      return !workerSelector[k];
    });
    if (!hasEmptyValue || allowEmpty) {
      onValuesChange?.({}, form.getFieldsValue());
    }
  };

  const handleEnvSelectorOnBlur = () => {
    onSelectorChange('env', true);
  };

  const handleDeleteEnvSelector = (index: number) => {
    onValuesChange?.({}, form.getFieldsValue());
  };

  const handleContextLengthChange = _.debounce((value: number) => {
    onValuesChange?.({}, form.getFieldsValue());
  }, 300);

  return (
    <>
      <Form.Item<FormData>
        name="categories"
        data-field="categories"
        style={{
          scrollMarginTop: 200
        }}
      >
        <CategorySelect
          allowCombined
          allowNull
          label={intl.formatMessage({
            id: 'models.form.categories'
          })}
          emptyOption="auto"
        />
      </Form.Item>
      {!pdActive && <BackendParametersList />}
      <Form.Item<FormData> name="env" getValueFromEvent={getEnvValueFromEvent}>
        <LabelSelector
          label={intl.formatMessage({ id: 'models.form.env' })}
          btnText={intl.formatMessage({ id: 'common.button.vars' })}
          onBlur={handleEnvSelectorOnBlur}
          onDelete={handleDeleteEnvSelector}
        />
      </Form.Item>
      <VolumeMountsList />
      {!pdActive && <ModelLoraList />}
      {showRequestPriorityMode && (
        // One switch over the two stored values: ticked is ``AUTO``, unticked
        // is ``OFF``. The field keeps the wire spelling so the rest of the
        // form and the payload never see a boolean.
        <Form.Item<FormData>
          name="request_priority_mode"
          valuePropName="checked"
          getValueProps={(mode) => ({
            checked:
              mode !== undefined && mode !== RequestPriorityModeValueMap.OFF
          })}
          normalize={(checked: boolean) =>
            checked
              ? RequestPriorityModeValueMap.AUTO
              : RequestPriorityModeValueMap.OFF
          }
          style={{ marginBottom: 8 }}
        >
          <CheckboxField
            label={intl.formatMessage({
              id: 'models.form.requestPriorityMode'
            })}
            description={intl.formatMessage({
              id: 'models.form.requestPriorityMode.tips'
            })}
          ></CheckboxField>
        </Form.Item>
      )}
      {(backend === backendOptionsMap.custom ||
        !currentBackendOptions?.isBuiltIn) && (
        <Form.Item<FormData>
          name="cpu_offloading"
          valuePropName="checked"
          style={{ marginBottom: 8 }}
        >
          <CheckboxField
            description={intl.formatMessage({
              id: 'models.form.partialoffload.tips'
            })}
            label={intl.formatMessage({
              id: 'resources.form.enablePartialOffload'
            })}
          ></CheckboxField>
        </Form.Item>
      )}
      {supportsDistributedInference(currentBackendOptions) && (
        <Form.Item<FormData>
          name="distributed_inference_across_workers"
          valuePropName="checked"
          style={{ marginBottom: 8 }}
        >
          <CheckboxField
            description={intl.formatMessage({
              id: 'models.form.distribution.tips'
            })}
            label={intl.formatMessage({
              id: 'resources.form.enableDistributedInferenceAcrossWorkers'
            })}
          ></CheckboxField>
        </Form.Item>
      )}
      <SchedulerValidationField />
      <Form.Item<FormData>
        name="restart_on_error"
        valuePropName="checked"
        style={{ marginBottom: 8 }}
      >
        <CheckboxField
          description={intl.formatMessage({
            id: 'models.form.restart.onerror.tips'
          })}
          label={intl.formatMessage({
            id: 'models.form.restart.onerror'
          })}
        ></CheckboxField>
      </Form.Item>
      {servesChatCompletions && (
        <Form.Item<FormData>
          name="native_anthropic_api"
          valuePropName="checked"
          style={{ marginBottom: 8 }}
        >
          <CheckboxField
            description={intl.formatMessage({
              id: 'models.form.nativeAnthropicApi.tips'
            })}
            label={intl.formatMessage({
              id: 'models.form.nativeAnthropicApi'
            })}
          ></CheckboxField>
        </Form.Item>
      )}
      {realAction === PageAction.COPY || action === PageAction.CREATE ? (
        <>
          <Form.Item<FormData>
            name="enable_model_route"
            valuePropName="checked"
            style={{ marginBottom: 8 }}
          >
            <CheckboxField
              description={intl.formatMessage({
                id: 'models.form.enableModelRoute.tips'
              })}
              label={intl.formatMessage({
                id: 'models.form.enableModelRoute'
              })}
            ></CheckboxField>
          </Form.Item>
          {modelRouteEnable && (
            <Form.Item<FormData>
              name="generic_proxy"
              valuePropName="checked"
              style={{ marginBottom: 8 }}
            >
              <CheckboxField
                description={
                  <DocLink
                    title={intl.formatMessage({
                      id: 'models.form.generic_proxy.tips'
                    })}
                    link={genericReferLink}
                  ></DocLink>
                }
                label={intl.formatMessage({
                  id: 'models.form.generic_proxy'
                })}
              ></CheckboxField>
            </Form.Item>
          )}
        </>
      ) : null}
    </>
  );
};

export default AdvanceConfig;
