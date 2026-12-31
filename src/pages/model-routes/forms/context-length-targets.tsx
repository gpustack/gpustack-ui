import { Cascader, InputNumber, useAppUtils } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Form, Typography } from 'antd';
import _ from 'lodash';
import type { ComponentProps } from 'react';
import type {
  ContextLengthTarget,
  FormData,
  RouteTargetFormItem
} from '../config/types';
import { targetPath } from '../utils/target';

const toBranch = (
  path?: (number | string)[],
  selected?: { data?: RouteTargetFormItem }[]
): ContextLengthTarget | undefined => {
  if (path?.length !== 2) return undefined;
  const [source, model] = path;
  if (typeof source === 'number' && typeof model === 'string') {
    return { provider_id: source, model_name: model };
  }
  if (source !== 'deployments') return undefined;
  if (typeof model === 'number') return { model_id: model };
  const { model_id, overridden_model_name } = selected?.[1]?.data ?? {};
  if (model_id && overridden_model_name) {
    return { model_id, overridden_model_name };
  }
  return undefined;
};

const isValidBranch = (target: ContextLengthTarget) => {
  if ('model_id' in target) {
    return Number.isSafeInteger(target.model_id) && target.model_id > 0;
  }
  return (
    Number.isSafeInteger(target.provider_id) &&
    target.provider_id > 0 &&
    typeof target.model_name === 'string' &&
    target.model_name.trim().length > 0
  );
};

type PickerProps = Pick<
  ComponentProps<typeof Cascader>,
  'options' | 'displayRender' | 'optionNode'
> & { fallbackValue: (number | string)[] };

const ContextLengthTargets = ({
  options,
  fallbackValue,
  ...pickerProps
}: PickerProps) => {
  const intl = useIntl();
  const { getRuleMessage } = useAppUtils();
  const form = Form.useFormInstance<FormData>();
  const sources = options
    ?.map((provider) => {
      if (provider.value !== fallbackValue[0]) return provider;
      return {
        ...provider,
        children: provider.children?.filter(
          (model) => model.value !== fallbackValue[1]
        )
      };
    })
    .filter((provider) => provider.children?.length);
  const thresholdLabel = 'routes.lb.contextLength.threshold';

  return (
    <div data-field="targets">
      <Typography.Paragraph strong>
        {intl.formatMessage({ id: 'routes.form.target.title' })}
      </Typography.Paragraph>
      <Typography.Paragraph type="secondary">
        {intl.formatMessage({ id: 'routes.lb.form.mode.contextLength.tips' })}
      </Typography.Paragraph>
      <Form.Item
        name={['context_length', 'prompt_tokens_threshold']}
        rules={[
          { required: true, message: getRuleMessage('input', thresholdLabel) },
          {
            type: 'integer',
            min: 1,
            max: Number.MAX_SAFE_INTEGER,
            message: intl.formatMessage({
              id: 'routes.lb.contextLength.invalidThreshold'
            })
          }
        ]}
      >
        <InputNumber
          required
          label={intl.formatMessage({ id: thresholdLabel })}
          controls={false}
          style={{ width: '100%' }}
        />
      </Form.Item>
      {(['short_target', 'long_target'] as const).map((branch) => {
        const isLong = branch === 'long_target';
        const label = isLong
          ? 'routes.lb.contextLength.long'
          : 'routes.lb.contextLength.short';
        return (
          <Form.Item
            key={branch}
            name={['context_length', branch]}
            dependencies={
              isLong ? [['context_length', 'short_target']] : undefined
            }
            getValueProps={(target?: ContextLengthTarget) => ({
              value: targetPath(target)
            })}
            getValueFromEvent={toBranch}
            rules={[
              {
                validator(_rule, target?: ContextLengthTarget) {
                  if (!target || !isValidBranch(target)) {
                    return Promise.reject(getRuleMessage('select', label));
                  }
                  const short = form.getFieldValue([
                    'context_length',
                    'short_target'
                  ]);
                  const path = targetPath(target);
                  if (
                    (isLong && _.isEqual(path, targetPath(short))) ||
                    _.isEqual(path, fallbackValue)
                  ) {
                    return Promise.reject(
                      intl.formatMessage({
                        id: 'routes.lb.contextLength.duplicate'
                      })
                    );
                  }
                  return Promise.resolve();
                }
              }
            ]}
          >
            <Cascader
              {...pickerProps}
              required
              showSearch
              alwaysFocus
              multiple={false}
              expandTrigger="hover"
              label={intl.formatMessage({ id: label })}
              placeholder={intl.formatMessage({
                id: 'providers.form.target.placeholder'
              })}
              options={sources}
              getPopupContainer={(triggerNode) => triggerNode.parentElement!}
              classNames={{
                popup: { root: 'cascader-popup-wrapper gpu-selector' }
              }}
            />
          </Form.Item>
        );
      })}
    </div>
  );
};

export default ContextLengthTargets;
