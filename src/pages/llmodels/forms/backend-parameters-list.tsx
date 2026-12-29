import { commonParameterHints } from '@/pages/backends/config/version-fields';
import { getDocumentationUrl } from '@/utils/documentation';
import { QuestionCircleOutlined } from '@ant-design/icons';
import { AutoComplete, ListInput } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Alert, Flex, Form, Tooltip, Typography } from 'antd';
import _ from 'lodash';
import { useMemo, useState } from 'react';
import { backendParamsHolderTips, getBackendParamsTips } from '../config';
import { useFormContext } from '../config/form-context';
import { FormData, PDMode } from '../config/types';
import BackendParameters, {
  backendOptionsMap
} from '../constants/backend-parameters';
import {
  getRouterParameterConfig,
  isStagePolicyFlag
} from '../constants/backend-parameters/router';
import {
  sglangParameterHints,
  sglangParserReplacement
} from '../constants/backend-parameters/sglang';
import {
  conflictingExternalLBParameters,
  hasConflictingExternalLB
} from '../constants/backend-parameters/vllm';
import { resolveBackendEngine } from '../utils/backend-engine';
import {
  RestoreDefaults,
  useDefaultSuppressions
} from './roles/optional-defaults';
import { parameterFlag, parameterRows } from './roles/reseed-injection';

// The engine flags that turn request-priority scheduling on: both spellings
// of vLLM's policy flag, and SGLang's own switch. With request priority
// enabled, the worker adds the flag itself unless a row here already names a
// policy, which is then the one the engine is started on -- which is why a
// row carrying one gets a hint. They are matched by flag name alone, the way
// the server reads them.
const PRIORITY_SCHEDULING_FLAGS = new Set([
  '--scheduling-policy',
  '--schedule-policy',
  '--enable-priority-scheduling'
]);

// A "?" beside a parameter row, on the pattern of a form label's own.
const ParameterHint: React.FC<{ tip: string }> = ({ tip }) => (
  <Tooltip title={tip} placement="top">
    <QuestionCircleOutlined
      aria-label={tip}
      style={{ color: 'var(--ant-color-text-tertiary)', flexShrink: 0 }}
    />
  </Tooltip>
);

// ListInput owns adding, removing and pasting rows; each input owns its status.
const ParameterInput = ({
  data,
  handlers,
  options,
  placeholder,
  invalid
}: {
  data: { value: string };
  handlers: {
    onChange: (value: string) => void;
    onBlur?: (event: any) => void;
    onPaste?: (event: any) => void;
  };
  options: Global.HintOptions[];
  placeholder: string;
  invalid: boolean;
}) => {
  const [context, setContext] = useState('');
  const match = context.match(/[^=]+=[^=]*$/);
  const [key, value] = match ? match[0].split('=') : [];
  const hints = !context
    ? options
    : match
      ? (options.find((item) => item.label === key)?.opts || []).filter(
          (item) => String(item.label).includes(value)
        )
      : options.filter((item) => item.label.includes(context));
  const updateContext = (event: any) =>
    setContext(event.target.value.slice(0, event.target.selectionStart));
  return (
    <Form.Item noStyle validateStatus={invalid ? 'error' : ''}>
      <AutoComplete
        value={data.value}
        trim={false}
        placeholder={placeholder}
        options={hints}
        defaultActiveFirstOption
        onFocus={updateContext}
        onInput={(event: any) => {
          updateContext(event);
          handlers.onChange(event.target.value);
        }}
        onSelect={(selected: string) =>
          handlers.onChange(match ? `${key}=${selected}` : selected.trim())
        }
        onBlur={handlers.onBlur}
        onPaste={handlers.onPaste}
        style={{ flex: 1, minWidth: 0 }}
      />
    </Form.Item>
  );
};

interface BackendParametersListProps {
  /**
   * Renders the same field at a nested Form path (e.g. `['roles', 0]`).
   * Absent means the model-level path, byte-for-byte what it was.
   */
  namePrefix?: (string | number)[];
  resolvedBackendVersion?: string | null;
  /** Undefined selects engine hints; null identifies a router without a recipe. */
  router?: PDMode['router'];
  routerHints?: string[] | null;
  optionalDefaults?: string[];
  defaultSources?: Record<string, string>;
  globalPolicyOnly?: boolean;
  preserve?: boolean;
}

const BackendParametersList: React.FC<BackendParametersListProps> = ({
  namePrefix,
  resolvedBackendVersion,
  router,
  routerHints,
  optionalDefaults,
  defaultSources,
  globalPolicyOnly,
  preserve
}) => {
  const intl = useIntl();
  const { onValuesChange, flatBackendOptions } = useFormContext();
  const form = Form.useFormInstance();
  const roleIndex =
    typeof namePrefix?.[1] === 'number' ? namePrefix[1] : undefined;
  const { suppressed, restore, edit } = useDefaultSuppressions(
    roleIndex,
    'backend_parameters'
  );
  const path = (...field: (string | number)[]) =>
    namePrefix ? [...namePrefix, ...field] : field;
  // The engine is context here, not this section's own field: it only picks
  // which parameter catalog to offer. A role that overrides its parameters
  // without overriding its engine has no `backend` of its own, and it is the
  // model's engine it will actually run — so fall back to it, otherwise the
  // role's list would offer no suggestions at all. Without a prefix both
  // watches read the same field and the fallback is a no-op.
  const roleBackend = Form.useWatch(path('backend'), { form, preserve: true });
  const modelBackend = Form.useWatch('backend', { form, preserve: true });
  const name = roleBackend?.trim() || modelBackend;
  const selected = flatBackendOptions?.find((item) => item.value === name);
  const backend = resolveBackendEngine(name, selected) ?? '';
  const parameters = Form.useWatch(path('backend_parameters'), form);
  const env = Form.useWatch('env', { form, preserve: true });
  const roles = Form.useWatch('roles', { form, preserve: true });
  const modelVersion = Form.useWatch('backend_version', {
    form,
    preserve: true
  });
  const modelImage = Form.useWatch('image_name', { form, preserve: true });
  const role = roleIndex === undefined ? undefined : roles?.[roleIndex];
  // An explicit role backend owns its version and image, even when set to Auto.
  const inherits = !role?.backend?.trim();
  const version =
    role?.backend_version ??
    (inherits ? modelVersion : null) ??
    resolvedBackendVersion;
  const image = role?.image_name ?? (inherits ? modelImage : null);
  const sglangEngine =
    router === undefined &&
    routerHints == null &&
    name === backendOptionsMap.SGLang &&
    !image;
  const disaggregation = Form.useWatch('disaggregation', {
    form,
    preserve: true
  });
  const manualDP =
    !namePrefix &&
    !disaggregation &&
    !roles?.length &&
    ['1', 'true', 'yes', 'on'].includes(
      String(env?.GPUSTACK_MANUAL_DP ?? '')
        .trim()
        .toLowerCase()
    );
  const validateManagedLB =
    router === undefined && backend === backendOptionsMap.vllm && !manualDP;
  const conflicts = validateManagedLB
    ? conflictingExternalLBParameters(parameters)
    : [];

  const routerConfig = useMemo(
    () => (router === undefined ? undefined : getRouterParameterConfig(router)),
    [router]
  );

  const backendParamsTips = useMemo(() => {
    return routerConfig ?? getBackendParamsTips(backend);
  }, [backend, routerConfig]);
  const backendParamsLink =
    'documentationPath' in backendParamsTips
      ? getDocumentationUrl(backendParamsTips.documentationPath, intl.locale)
      : backendParamsTips.link;
  const holder =
    routerConfig?.holder ?? backendParamsHolderTips[backend]?.holder;

  const paramsConfig = useMemo<Global.HintOptions[]>(() => {
    if (routerHints != null) return commonParameterHints(routerHints);
    if (routerConfig) {
      return routerConfig.options;
    }
    const builtIn = _.get(BackendParameters, backend, []) as Array<{
      label: string;
      value: string;
      opts?: { label: any; value: any }[];
    }>;
    const extra = commonParameterHints(selected?.common_parameters);
    if (sglangEngine) {
      return sglangParameterHints([...extra, ...builtIn], version);
    }
    return _.uniqBy([...extra, ...builtIn], 'value');
  }, [backend, selected, routerConfig, routerHints, sglangEngine, version]);

  const handleBackendParametersOnBlur = () => {
    onValuesChange?.({}, form.getFieldsValue());
  };

  const handleDeleteBackendParameters = (index: number) => {
    onValuesChange?.({}, form.getFieldsValue());
  };

  const explicit: string[] = parameters || [];
  const explicitFlags = new Set(explicit.map(parameterFlag));
  const legacyStagePolicy =
    globalPolicyOnly &&
    explicit.some((line) => isStagePolicyFlag(parameterFlag(line)));
  const parameterOptions = useMemo(() => {
    if (!globalPolicyOnly) return paramsConfig;
    const options = paramsConfig.filter(
      ({ value }) => !isStagePolicyFlag(value)
    );
    const globalPolicyHint = getRouterParameterConfig({
      entrypoint: ['vllm-router']
    }).options.find(({ value }) => value === '--policy');
    return globalPolicyHint &&
      !options.some(({ value }) => value === '--policy')
      ? [
          ...options,
          {
            ...globalPolicyHint,
            opts: globalPolicyHint.opts?.map((option) => ({
              ...option,
              label: String(option.label)
            }))
          }
        ]
      : options;
  }, [globalPolicyOnly, paramsConfig]);
  const defaults = optionalDefaults || [];
  const defaultRows = defaults.filter((line) => {
    const flag = parameterFlag(line);
    return flag && !suppressed.includes(flag) && !explicitFlags.has(flag);
  });

  return (
    <>
      {legacyStagePolicy && (
        <Alert
          type="warning"
          showIcon
          message={intl.formatMessage({ id: 'models.form.pd.igwStagePolicy' })}
        />
      )}
      <Form.Item<FormData>
        name={path('backend_parameters')}
        preserve={preserve}
        {...(optionalDefaults
          ? {
              getValueProps: (value?: string[]) => ({
                value: parameterRows(defaults, value || [], suppressed)
              }),
              getValueFromEvent: (next: string[]) => {
                const previous = form.getFieldValue(path('backend_parameters'));
                edit(
                  defaults,
                  parameterRows(defaults, previous || [], suppressed),
                  next
                );
                return next.filter((line) => !defaults.includes(line));
              }
            }
          : {})}
        dependencies={['backend', 'env', 'roles', 'disaggregation']}
        rules={[
          {
            validator: async (_, value) => {
              if (validateManagedLB && hasConflictingExternalLB(value))
                throw new Error(
                  intl.formatMessage({ id: 'models.form.external.conflict' })
                );
            }
          }
        ]}
      >
        <ListInput
          trim={false}
          placeholder={
            holder
              ? intl.formatMessage({
                  id: holder
                })
              : ''
          }
          btnText={intl.formatMessage({ id: 'common.button.addParams' })}
          label={intl.formatMessage({
            id: 'models.form.backend_parameters'
          })}
          onBlur={handleBackendParametersOnBlur}
          onDelete={handleDeleteBackendParameters}
          options={parameterOptions}
          renderItem={(data, handlers) => {
            const input = (
              <ParameterInput
                data={data}
                handlers={handlers}
                options={parameterOptions}
                placeholder={holder ? intl.formatMessage({ id: holder }) : ''}
                invalid={conflicts.includes(data.value)}
              />
            );
            const replacement =
              sglangEngine && sglangParserReplacement(data.value, version);
            let tip: string | undefined;
            if (replacement) {
              tip = intl.formatMessage(
                {
                  id: 'models.form.backend_parameters.sglang.parserReplacement'
                },
                { replacement }
              );
            } else if (
              PRIORITY_SCHEDULING_FLAGS.has(parameterFlag(data.value) ?? '')
            ) {
              tip = intl.formatMessage({
                id: 'models.form.backend_parameters.priorityScheduling.tips'
              });
            }
            // Keep the same input mounted as a typed parser starts or stops
            // matching a replacement.
            const hintedInput =
              sglangEngine || tip ? (
                <Flex align="center" gap={4} style={{ flex: 1, minWidth: 0 }}>
                  {input}
                  {tip && <ParameterHint tip={tip} />}
                </Flex>
              ) : (
                input
              );
            return optionalDefaults ? (
              <Flex
                align="center"
                gap="small"
                wrap
                style={{ flex: 1, minWidth: 0 }}
              >
                {hintedInput}
                {data.value && (
                  <Typography.Text
                    type="secondary"
                    style={{ fontSize: 'var(--ant-font-size-sm)' }}
                  >
                    {intl.formatMessage({
                      id: defaultRows.includes(data.value)
                        ? (defaultSources?.[data.value] ??
                          'models.form.pd.backendDefault')
                        : 'models.form.pd.userValue'
                    })}
                  </Typography.Text>
                )}
              </Flex>
            ) : (
              hintedInput
            );
          }}
          description={
            backendParamsLink && (
              <span>
                <span
                  style={{
                    marginLeft:
                      backend === backendOptionsMap.ascendMindie ? 4 : 0
                  }}
                  dangerouslySetInnerHTML={{
                    __html: intl.formatMessage(
                      { id: 'models.form.backend_parameters.vllm.tips' },
                      {
                        backend: backendParamsTips.backend || '',
                        link: backendParamsLink
                      }
                    )
                  }}
                />
              </span>
            )
          }
        ></ListInput>
      </Form.Item>
      {optionalDefaults && (
        <RestoreDefaults suppressed={suppressed} restore={restore} />
      )}
    </>
  );
};

export default BackendParametersList;
