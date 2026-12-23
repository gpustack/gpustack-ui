import {
  BackendSourceLabelMap,
  BackendSourceValueMap
} from '@/pages/backends/config';
import { DownOutlined } from '@ant-design/icons';
import {
  Input as CInput,
  CollapsePanel,
  FormDrawer,
  LabelSelector,
  ListInput,
  ModalFooter,
  AutoComplete as SealAutoComplete,
  Select as SealSelect,
  useSubmitLock
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Alert, Button, Checkbox, Form, Radio, Switch, Typography } from 'antd';
import { createStyles } from 'antd-style';
import React, { useEffect, useMemo, useState } from 'react';
import { queryBackendList, queryPDModes } from '../../apis';
import { modelSourceMap } from '../../config';
import {
  RecipeDetail,
  RecipeVariant,
  RecipeVendorLabels,
  TITLE_SEPARATOR,
  backendTitle,
  titleHead
} from '../../config/recipes';
import { PDMode } from '../../config/types';
import { backendOptionsMap } from '../../constants/backend-parameters';
import {
  NEW_MODEL,
  VariantFormValues,
  formToVariant,
  gpuModelOptions
} from './custom-recipe';
import ModelField from './model-field';

const useStyles = createStyles(({ css, token }) => ({
  // A row of radios takes only its own height, not an input's, so it sits
  // as far from the fields around it as they do from each other.
  choice: css`
    &&.ant-form-item .ant-form-item-control-input {
      min-height: 0;
    }
  `,
  // The parts of the name the form below chooses, in the color of text that
  // cannot be edited; long ones are cut short, whole on hover.
  head: css`
    max-width: 380px;
    overflow: hidden;
    color: ${token.colorTextTertiary};
    white-space: nowrap;
    text-overflow: ellipsis;
  `,
  pending: css`
    color: ${token.colorTextQuaternary};
  `
}));

const BUILT_IN_BACKENDS = ['vLLM', 'SGLang', 'MindIE', 'VoxBox'];

interface BackendChoice {
  name: string;
  // Built in, from the community, or the admin's own.
  source: string;
}

// The vendors named as the platform's other pages name them.
const VENDOR_MESSAGES: Record<string, string> = {
  ascend: 'vendor.ascend',
  hygon: 'vendor.hygon',
  mthreads: 'vendor.moorthreads',
  iluvatar: 'vendor.iluvatar',
  cambricon: 'vendor.cambricon',
  metax: 'vendor.metax',
  thead: 'vendor.thead'
};

const emptyRole = {
  gpu_count: 1,
  worker_count: 1,
  backend_parameters: [],
  env: {}
};

export const emptyVariantForm = (): VariantFormValues => ({
  // A new one is for any model until a checkpoint is named.
  scope: 'any',
  repo_id: '',
  model_title: '',
  recipe_id: NEW_MODEL,
  source: modelSourceMap.huggingface_value,
  name: '',
  backend: 'vLLM',
  version_rule: 'any',
  hardware_mode: 'any',
  gpu_count: 1,
  worker_count: 1,
  backend_parameters: [],
  env: {},
  default_features: [],
  pd_enabled: false,
  prefill: { ...emptyRole },
  decode: { ...emptyRole },
  router: { backend_parameters: [], env: {} }
});

interface RecipeVariantDrawerProps {
  open: boolean;
  title: string;
  // The recipe a configuration is added to; none for a new model's recipe.
  recipe?: RecipeDetail;
  initialValues?: VariantFormValues;
  // Names the configuration may not take: the recipe's others.
  takenNames: string[];
  // The configuration it was started from, whose GPU filters its name shows.
  base?: Partial<RecipeVariant>;
  // What it cannot carry of where it was started from.
  notice?: string;
  deployment?: VariantFormValues;
  // Whether it can be made one for any model rather than for its model.
  scopeEditable?: boolean;
  onCancel: () => void;
  onOk: (values: VariantFormValues) => Promise<void>;
}

/**
 * One configuration of a recipe managed in the UI: the checkpoint it deploys,
 * on a backend and version, for some hardware, with its parameters, which of
 * the recipe's features start on, and optionally prefill and decode apart.
 */
const RecipeVariantDrawer: React.FC<RecipeVariantDrawerProps> = ({
  open,
  title,
  recipe,
  initialValues,
  takenNames,
  base,
  notice,
  deployment,
  scopeEditable = true,
  onCancel,
  onOk
}) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const [form] = Form.useForm<VariantFormValues>();
  const { loading, guard, run, release } = useSubmitLock();
  const [backends, setBackends] = useState<BackendChoice[]>(
    BUILT_IN_BACKENDS.map((name) => ({
      name,
      source: BackendSourceValueMap.BUILTIN
    }))
  );
  const [pdModes, setPDModes] = useState<PDMode[]>([]);
  const [gpuSearch, setGpuSearch] = useState('');
  // The recipe chosen for a configuration added to none.
  const [target, setTarget] = useState<RecipeDetail>();
  // The sections unfolded: PD where the configuration has it.
  const [panels, setPanels] = useState<string[]>([]);

  const backend = Form.useWatch('backend', form);
  const hardwareMode = Form.useWatch('hardware_mode', form);
  const vendor = Form.useWatch('vendor', form);
  const versionRule = Form.useWatch('version_rule', form);
  const pdEnabled = Form.useWatch('pd_enabled', form);
  const anyModel = Form.useWatch('scope', form) === 'any';
  // No hub: its path is what names the checkpoint.
  const localOnly =
    Form.useWatch('source', form) === modelSourceMap.local_path_value;
  const values = Form.useWatch([], form) as VariantFormValues | undefined;

  // What the name starts with, as the configuration would be saved; a field
  // it waits on stands in for what it will say.
  const head = useMemo(() => {
    if (!values) {
      return [];
    }
    const draft = { ...emptyVariantForm(), ...values };
    const variant = formToVariant(draft, [], base) as RecipeVariant;
    const waiting = [
      !anyModel && !variant.repo_id && 'models.recipe.manage.model',
      draft.hardware_mode === 'card' &&
        !variant.hardware &&
        'models.recipe.manage.gpuModel',
      !variant.backend && 'models.form.backend'
    ];
    return titleHead(variant, intl.formatMessage).map((text, i) => ({
      text: waiting[i]
        ? intl.formatMessage({ id: waiting[i] as string })
        : text,
      pending: !!waiting[i]
    }));
  }, [values, anyModel, base, intl]);

  useEffect(() => {
    if (!open) {
      return;
    }
    let active = true;
    setGpuSearch('');
    form.resetFields();
    form.setFieldsValue(initialValues || emptyVariantForm());
    setTarget(undefined);
    setPanels(initialValues?.pd_enabled ? ['pd'] : []);
    queryBackendList()
      .then((res) => {
        if (!active) return;
        const listed = (res?.items || [])
          // Custom's image and command are the deployment's own, which a
          // recipe has no fields for.
          .filter(
            (item) =>
              item.enabled && item.backend_name !== backendOptionsMap.custom
          )
          .map((item) => ({
            name: item.backend_name,
            source: item.backend_source || BackendSourceValueMap.CUSTOM
          }));
        const names = new Set(listed.map((item) => item.name));
        setBackends([
          ...BUILT_IN_BACKENDS.filter((name) => !names.has(name)).map(
            (name) => ({ name, source: BackendSourceValueMap.BUILTIN })
          ),
          ...listed
        ]);
      })
      .catch(() => {});
    queryPDModes()
      .then((res) => {
        if (active) setPDModes(res?.items || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, initialValues]);

  // The PD modes GPUStack deploys this backend with, on the chosen vendor's
  // cards. `custom` injects nothing, so a recipe could not say how to wire it.
  const availableModes = (engine: string, cardVendor?: string) =>
    pdModes.filter(
      (mode) =>
        mode.name !== 'custom' &&
        (!mode.backends?.length || mode.backends.includes(engine)) &&
        (!cardVendor ||
          !mode.gpu_filters?.vendor?.length ||
          mode.gpu_filters.vendor.includes(cardVendor))
    );
  const modeOptions = availableModes(
    backend,
    hardwareMode === 'card' ? vendor : undefined
  ).map((mode) => ({ label: mode.display_name, value: mode.name }));
  const vendorLabel = (key: string) =>
    VENDOR_MESSAGES[key]
      ? intl.formatMessage({ id: VENDOR_MESSAGES[key] })
      : RecipeVendorLabels[key];
  const vendorOptions = Object.keys(RecipeVendorLabels).map((value) => ({
    label: vendorLabel(value),
    value
  }));
  const gpuOptions = gpuModelOptions(vendor, gpuSearch).map((option) => ({
    ...option,
    label: vendor
      ? option.value
      : `${vendorLabel(option.vendor)} · ${option.value}`
  }));
  const handleValuesChange = (
    changed: Partial<VariantFormValues>,
    next: VariantFormValues
  ) => {
    if (changed.scope === 'any') setTarget(undefined);
    if ('vendor' in changed && vendor && changed.vendor !== vendor) {
      form.setFieldValue('gpu_label', '');
    }
    if (
      next.pd_mode &&
      ('backend' in changed ||
        'vendor' in changed ||
        'hardware_mode' in changed) &&
      !availableModes(
        next.backend,
        next.hardware_mode === 'card' ? next.vendor : undefined
      ).some((mode) => mode.name === next.pd_mode)
    ) {
      form.setFieldValue('pd_mode', undefined);
    }
  };

  // Named and grouped by where they come from, as the deployment form
  // offers them.
  const backendOptions = useMemo(() => {
    const option = (item: BackendChoice) => ({
      label: backendTitle(item.name),
      value: item.name
    });
    const groups = new Map<string, BackendChoice[]>();
    backends.forEach((item) =>
      groups.set(item.source, [...(groups.get(item.source) || []), item])
    );
    if (groups.size < 2) {
      return backends.map(option);
    }
    return Array.from(groups, ([source, items]) => {
      const id =
        BackendSourceLabelMap[
          source === BackendSourceValueMap.CUSTOM
            ? BackendSourceValueMap.USER_DEFINED
            : source
        ];
      const label = id ? intl.formatMessage({ id }) : source;
      return { label, title: label, options: items.map(option) };
    });
  }, [backends, intl]);

  const featureOptions = useMemo(
    () =>
      (anyModel ? [] : (recipe || target)?.features || [])
        .filter((feature) => feature.backend === backend)
        .map((feature) => ({
          label: feature.description || feature.name,
          value: feature.name
        })),
    [anyModel, recipe, target, backend]
  );

  const checkpointOptions = useMemo(
    () => (recipe?.models || []).map((m) => ({ value: m.repo_id })),
    [recipe]
  );

  const required = (id: string) => ({
    required: true,
    message: intl.formatMessage(
      { id: 'common.form.rule.input' },
      { name: intl.formatMessage({ id }) }
    )
  });

  const hasEnv =
    deployment &&
    [deployment, deployment.prefill, deployment.decode, deployment.router].some(
      (role) => Object.keys(role.env || {}).length > 0
    );
  const includeEnv = () => {
    if (!deployment) return;
    for (const path of ['prefill', 'decode', 'router', 'model'] as const) {
      const env = path === 'model' ? deployment.env : deployment[path].env;
      const field: ['env'] | ['prefill' | 'decode' | 'router', 'env'] =
        path === 'model' ? ['env'] : [path, 'env'];
      form.setFieldValue(field, { ...env, ...form.getFieldValue(field) });
    }
  };

  const handleSubmit = () => {
    guard(() => form.submit());
  };

  const handleFinish = async (values: VariantFormValues) => {
    await run(() => onOk(values));
  };

  // The router takes no cards: GPUStack runs it for the PD mode, with what
  // the configuration adds to it.
  const renderRole = (
    name: 'prefill' | 'decode' | 'router',
    labelId: string
  ) => (
    <div style={{ marginBottom: 16 }}>
      <Typography.Text strong>
        {intl.formatMessage({ id: labelId })}
      </Typography.Text>
      <Form.Item name={[name, 'replicas']} initialValue={1}>
        <CInput.Number
          min={1}
          label={intl.formatMessage({ id: 'models.form.roles.replicas' })}
        />
      </Form.Item>
      {name === 'router' ? (
        <div style={{ marginTop: 8 }} />
      ) : (
        <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
          <Form.Item
            name={[name, 'gpu_count']}
            initialValue={1}
            style={{ flex: 1 }}
          >
            <CInput.Number
              min={1}
              style={{ width: '100%' }}
              label={intl.formatMessage({
                id: 'models.recipe.manage.gpuCount'
              })}
            />
          </Form.Item>
          <Form.Item
            name={[name, 'worker_count']}
            initialValue={1}
            style={{ flex: 1 }}
          >
            <CInput.Number
              min={1}
              style={{ width: '100%' }}
              label={intl.formatMessage({
                id: 'models.recipe.manage.workerCount'
              })}
            />
          </Form.Item>
        </div>
      )}
      <Form.Item name={[name, 'backend_parameters']} initialValue={[]}>
        <ListInput
          trim={false}
          label={intl.formatMessage({ id: 'models.form.backend_parameters' })}
          btnText={intl.formatMessage({ id: 'common.button.addParams' })}
        />
      </Form.Item>
      <Form.Item name={[name, 'env']} initialValue={{}}>
        <LabelSelector
          label={intl.formatMessage({ id: 'models.form.env' })}
          btnText={intl.formatMessage({ id: 'common.button.vars' })}
        />
      </Form.Item>
    </div>
  );

  return (
    <FormDrawer
      title={title}
      open={open}
      onCancel={onCancel}
      onSubmit={handleSubmit}
      width={640}
      footer={
        <ModalFooter
          onOk={handleSubmit}
          onCancel={onCancel}
          loading={loading}
          style={{
            padding: '16px 24px 8px',
            display: 'flex',
            justifyContent: 'flex-end'
          }}
        />
      }
    >
      <Form
        form={form}
        onValuesChange={handleValuesChange}
        onFinish={handleFinish}
        onFinishFailed={release}
        preserve={false}
        scrollToFirstError
      >
        {notice && (
          <Alert
            type="info"
            showIcon
            title={notice}
            description={
              hasEnv && (
                <Button size="small" onClick={includeEnv}>
                  {intl.formatMessage({
                    id: 'models.recipe.manage.includeEnv'
                  })}
                </Button>
              )
            }
            style={{ marginBottom: 16 }}
          />
        )}
        <Form.Item
          name="name"
          rules={[
            required('models.recipe.manage.displayName'),
            {
              validator: (_, value) =>
                [
                  ...(anyModel && scopeEditable ? [] : takenNames),
                  ...(anyModel ? [] : target?.variants || []).map((v) => v.name)
                ].includes((value || '').trim())
                  ? Promise.reject(
                      intl.formatMessage({
                        id: 'models.recipe.manage.nameTaken'
                      })
                    )
                  : Promise.resolve()
            }
          ]}
        >
          <CInput.Input
            required
            trim={false}
            label={intl.formatMessage({
              id: 'models.recipe.manage.displayName'
            })}
            description={intl.formatMessage({
              id: 'models.recipe.manage.nameTips'
            })}
            placeholder={intl.formatMessage({
              id: 'models.recipe.manage.namePlaceholder'
            })}
            prefix={
              <span
                className={styles.head}
                title={head.map((part) => part.text).join(TITLE_SEPARATOR)}
              >
                {head.map((part, i) => (
                  <span
                    key={i}
                    className={part.pending ? styles.pending : undefined}
                  >
                    {part.text}
                    {TITLE_SEPARATOR}
                  </span>
                ))}
              </span>
            }
          />
        </Form.Item>
        <Form.Item
          name="scope"
          hidden={!scopeEditable}
          className={styles.choice}
        >
          <Radio.Group>
            <Radio value="any">
              {intl.formatMessage({ id: 'models.recipe.manage.anyModel' })}
            </Radio>
            <Radio value="model">
              {intl.formatMessage({ id: 'models.recipe.manage.scope.model' })}
            </Radio>
          </Radio.Group>
        </Form.Item>
        <Form.Item name="source" hidden={anyModel}>
          <SealSelect
            label={intl.formatMessage({ id: 'models.form.source' })}
            options={[
              {
                label: 'Hugging Face',
                value: modelSourceMap.huggingface_value
              },
              {
                label: 'ModelScope',
                value: modelSourceMap.modelscope_value
              },
              {
                label: intl.formatMessage({ id: 'models.form.localPath' }),
                value: modelSourceMap.local_path_value
              }
            ]}
          />
        </Form.Item>
        <Form.Item
          name="repo_id"
          hidden={anyModel || localOnly}
          rules={anyModel || localOnly ? [] : [required('models.form.repoid')]}
        >
          <SealAutoComplete
            required
            label={intl.formatMessage({ id: 'models.form.repoid' })}
            placeholder="org/model"
            options={checkpointOptions}
          />
        </Form.Item>
        <Form.Item
          name="local_path"
          hidden={anyModel || !localOnly}
          rules={
            !anyModel && localOnly ? [required('models.form.localPath')] : []
          }
        >
          <CInput.Input
            required
            label={intl.formatMessage({ id: 'models.form.localPath' })}
            description={intl.formatMessage({
              id: 'models.recipe.manage.localPathTips'
            })}
            placeholder="/data/models/Qwen3-8B"
          />
        </Form.Item>
        {!recipe && !anyModel && <ModelField onChange={setTarget} />}
        <Form.Item name="hardware_mode" className={styles.choice}>
          <Radio.Group>
            <Radio value="any">
              {intl.formatMessage({ id: 'models.recipe.anyHardware' })}
            </Radio>
            <Radio value="card">
              {intl.formatMessage({ id: 'models.recipe.manage.card' })}
            </Radio>
          </Radio.Group>
        </Form.Item>
        {hardwareMode === 'card' && (
          <>
            <div style={{ display: 'flex', gap: 16 }}>
              <Form.Item
                name="vendor"
                style={{ flex: 1 }}
                rules={[required('models.recipe.manage.vendor')]}
              >
                <SealSelect
                  required
                  label={intl.formatMessage({
                    id: 'models.recipe.manage.vendor'
                  })}
                  options={vendorOptions}
                />
              </Form.Item>
              <Form.Item
                name="gpu_label"
                style={{ flex: 1 }}
                rules={[
                  {
                    ...required('models.recipe.manage.gpuModel'),
                    whitespace: true
                  }
                ]}
              >
                <SealAutoComplete
                  required
                  allowClear
                  trim={false}
                  suffixIcon={
                    <DownOutlined style={{ pointerEvents: 'none' }} />
                  }
                  options={gpuOptions}
                  showSearch={{ filterOption: false, onSearch: setGpuSearch }}
                  onBlur={() => setGpuSearch('')}
                  onSelect={(_, option) => {
                    setGpuSearch('');
                    if (vendor) return;
                    form.setFieldValue('vendor', option.vendor);
                    handleValuesChange(
                      { vendor: option.vendor },
                      form.getFieldsValue(true)
                    );
                  }}
                  label={intl.formatMessage({
                    id: 'models.recipe.manage.gpuModel'
                  })}
                  description={intl.formatMessage({
                    id: 'models.recipe.manage.gpuModelTips'
                  })}
                  placeholder={intl.formatMessage({
                    id: 'models.recipe.manage.gpuModelPlaceholder'
                  })}
                />
              </Form.Item>
            </div>
            {!pdEnabled && (
              <div style={{ display: 'flex', gap: 16 }}>
                <Form.Item name="gpu_count" style={{ flex: 1 }}>
                  <CInput.Number
                    min={1}
                    style={{ width: '100%' }}
                    label={intl.formatMessage({
                      id: 'models.recipe.manage.gpuCount'
                    })}
                  />
                </Form.Item>
                <Form.Item name="worker_count" style={{ flex: 1 }}>
                  <CInput.Number
                    min={1}
                    style={{ width: '100%' }}
                    label={intl.formatMessage({
                      id: 'models.recipe.manage.workerCount'
                    })}
                  />
                </Form.Item>
              </div>
            )}
          </>
        )}

        <Form.Item name="backend" rules={[required('models.form.backend')]}>
          <SealSelect
            required
            label={intl.formatMessage({ id: 'models.form.backend' })}
            options={backendOptions}
          />
        </Form.Item>
        <div style={{ display: 'flex', gap: 16 }}>
          <Form.Item name="version_rule" style={{ flex: 1 }}>
            <SealSelect
              label={intl.formatMessage({ id: 'models.recipe.manage.version' })}
              options={[
                {
                  label: intl.formatMessage({
                    id: 'models.recipe.manage.version.any'
                  }),
                  value: 'any'
                },
                {
                  label: intl.formatMessage({
                    id: 'models.recipe.manage.version.atLeast'
                  }),
                  value: 'atLeast'
                },
                {
                  label: intl.formatMessage({
                    id: 'models.recipe.manage.version.exactly'
                  }),
                  value: 'exactly'
                },
                { label: '>= …, < …', value: 'range' }
              ]}
            />
          </Form.Item>
          {versionRule && versionRule !== 'any' && (
            <Form.Item
              name="version"
              style={{ flex: 1 }}
              rules={[required('models.form.backendVersion')]}
            >
              <CInput.Input
                required
                label={intl.formatMessage({ id: 'models.form.backendVersion' })}
                placeholder="0.33.0"
              />
            </Form.Item>
          )}
        </div>
        <Form.Item name="backend_parameters">
          <ListInput
            trim={false}
            label={intl.formatMessage({ id: 'models.form.backend_parameters' })}
            btnText={intl.formatMessage({ id: 'common.button.addParams' })}
          />
        </Form.Item>
        <Form.Item name="env">
          <LabelSelector
            label={intl.formatMessage({ id: 'models.form.env' })}
            btnText={intl.formatMessage({ id: 'common.button.vars' })}
          />
        </Form.Item>
        {featureOptions.length > 0 && !anyModel && (
          <Form.Item
            name="default_features"
            label={intl.formatMessage({ id: 'models.recipe.manage.features' })}
            layout="vertical"
          >
            <Checkbox.Group options={featureOptions} />
          </Form.Item>
        )}

        {/* As the deployment form keeps its PD section: folded away until
            wanted, its fields kept registered while it is. */}
        <CollapsePanel
          activeKey={panels}
          accordion={false}
          onChange={(keys) => setPanels(([] as string[]).concat(keys))}
          items={[
            {
              key: 'pd',
              label: intl.formatMessage({ id: 'models.form.tabs.pd' }),
              forceRender: true,
              children: (
                <>
                  <Form.Item
                    name="pd_enabled"
                    valuePropName="checked"
                    label={intl.formatMessage({ id: 'models.form.pd.enable' })}
                  >
                    <Switch size="small" />
                  </Form.Item>
                  {pdEnabled && (
                    <>
                      <Form.Item
                        name="pd_mode"
                        rules={[required('models.recipe.manage.pdMode')]}
                      >
                        <SealSelect
                          required
                          label={intl.formatMessage({
                            id: 'models.recipe.manage.pdMode'
                          })}
                          options={modeOptions}
                        />
                      </Form.Item>
                      <Typography.Paragraph type="secondary">
                        {intl.formatMessage({
                          id: 'models.recipe.manage.pdTips'
                        })}
                      </Typography.Paragraph>
                      {renderRole('prefill', 'models.form.roles.prefill')}
                      {renderRole('decode', 'models.form.roles.decode')}
                      {renderRole('router', 'models.form.roles.router')}
                    </>
                  )}
                </>
              )
            }
          ]}
        />
      </Form>
    </FormDrawer>
  );
};

export default RecipeVariantDrawer;
