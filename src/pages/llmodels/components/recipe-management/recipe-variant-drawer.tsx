import {
  Input as CInput,
  FormDrawer,
  LabelSelector,
  ListInput,
  ModalFooter,
  Select as SealSelect,
  useSubmitLock
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Checkbox, Divider, Form, Radio, Switch, Typography } from 'antd';
import React, { useEffect, useMemo, useState } from 'react';
import { queryBackendList, queryPDModes } from '../../apis';
import { modelSourceMap } from '../../config';
import { RecipeDetail, RecipeVendorLabels } from '../../config/recipes';
import { PDMode } from '../../config/types';
import { VariantFormValues } from './custom-recipe';

const BUILT_IN_BACKENDS = ['vLLM', 'SGLang', 'MindIE', 'VoxBox'];

const emptyRole = {
  gpu_count: 1,
  worker_count: 1,
  backend_parameters: [],
  env: {}
};

export const emptyVariantForm = (): VariantFormValues => ({
  scope: 'model',
  repo_id: '',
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
  decode: { ...emptyRole }
});

interface RecipeVariantDrawerProps {
  open: boolean;
  title: string;
  // The recipe a configuration is added to; none for a new model's recipe.
  recipe?: RecipeDetail;
  initialValues?: VariantFormValues;
  // Names the configuration may not take: the recipe's others.
  takenNames: string[];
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
  scopeEditable = true,
  onCancel,
  onOk
}) => {
  const intl = useIntl();
  const [form] = Form.useForm<VariantFormValues>();
  const { loading, guard, run, release } = useSubmitLock();
  const [backends, setBackends] = useState<string[]>(BUILT_IN_BACKENDS);
  const [pdModes, setPDModes] = useState<PDMode[]>([]);

  const backend = Form.useWatch('backend', form);
  const hardwareMode = Form.useWatch('hardware_mode', form);
  const vendor = Form.useWatch('vendor', form);
  const versionRule = Form.useWatch('version_rule', form);
  const pdEnabled = Form.useWatch('pd_enabled', form);
  const anyModel = Form.useWatch('scope', form) === 'any';

  useEffect(() => {
    if (!open) {
      return;
    }
    form.resetFields();
    form.setFieldsValue(initialValues || emptyVariantForm());
    queryBackendList()
      .then((res) =>
        setBackends(
          Array.from(
            new Set([
              ...BUILT_IN_BACKENDS,
              ...(res.items || [])
                .filter((item) => item.enabled)
                .map((item) => item.backend_name)
            ])
          )
        )
      )
      .catch(() => {});
    queryPDModes()
      .then((res) => setPDModes(res.items || []))
      .catch(() => {});
  }, [open]);

  // The PD modes GPUStack deploys this backend with, on the chosen vendor's
  // cards. `custom` injects nothing, so a recipe could not say how to wire it.
  const modeOptions = useMemo(
    () =>
      pdModes
        .filter(
          (mode) =>
            mode.name !== 'custom' &&
            (!mode.backends?.length || mode.backends.includes(backend)) &&
            (!vendor ||
              !mode.gpu_filters?.vendor?.length ||
              mode.gpu_filters.vendor.includes(vendor))
        )
        .map((mode) => ({ label: mode.display_name, value: mode.name })),
    [pdModes, backend, vendor]
  );

  const featureOptions = useMemo(
    () =>
      (recipe?.features || [])
        .filter((feature) => feature.backend === backend)
        .map((feature) => ({
          label: feature.description || feature.name,
          value: feature.name
        })),
    [recipe, backend]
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

  const handleSubmit = () => {
    guard(() => form.submit());
  };

  const handleFinish = async (values: VariantFormValues) => {
    await run(() => onOk(values));
  };

  const renderRole = (name: 'prefill' | 'decode', labelId: string) => (
    <div style={{ marginBottom: 16 }}>
      <Typography.Text strong>
        {intl.formatMessage({ id: labelId })}
      </Typography.Text>
      <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
        <Form.Item name={[name, 'gpu_count']} style={{ flex: 1 }}>
          <CInput.Number
            min={1}
            style={{ width: '100%' }}
            label={intl.formatMessage({ id: 'models.recipe.manage.gpuCount' })}
          />
        </Form.Item>
        <Form.Item name={[name, 'worker_count']} style={{ flex: 1 }}>
          <CInput.Number
            min={1}
            style={{ width: '100%' }}
            label={intl.formatMessage({
              id: 'models.recipe.manage.workerCount'
            })}
          />
        </Form.Item>
      </div>
      <Form.Item name={[name, 'backend_parameters']}>
        <ListInput
          trim={false}
          label={intl.formatMessage({ id: 'models.form.backend_parameters' })}
          btnText={intl.formatMessage({ id: 'common.button.addParams' })}
        />
      </Form.Item>
      <Form.Item name={[name, 'env']}>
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
        onFinish={handleFinish}
        onFinishFailed={release}
        preserve={false}
        scrollToFirstError
      >
        <Divider titlePlacement="start">
          {intl.formatMessage({ id: 'models.recipe.manage.model' })}
        </Divider>
        <Form.Item name="scope" hidden={!scopeEditable}>
          <Radio.Group>
            <Radio value="model">
              {intl.formatMessage({ id: 'models.recipe.manage.scope.model' })}
            </Radio>
            <Radio value="any">
              {intl.formatMessage({ id: 'models.recipe.manage.anyModel' })}
            </Radio>
          </Radio.Group>
        </Form.Item>
        {anyModel && (
          <Typography.Paragraph type="secondary">
            {intl.formatMessage({ id: 'models.recipe.manage.scope.anyTips' })}
          </Typography.Paragraph>
        )}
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
              }
            ]}
          />
        </Form.Item>
        <Form.Item
          name="repo_id"
          hidden={anyModel}
          rules={anyModel ? [] : [required('models.recipe.manage.repo')]}
        >
          {checkpointOptions.length ? (
            <SealSelect
              required
              label={intl.formatMessage({ id: 'models.recipe.manage.repo' })}
              options={checkpointOptions.map((o) => ({
                label: o.value,
                value: o.value
              }))}
            />
          ) : (
            <CInput.Input
              required
              label={intl.formatMessage({ id: 'models.recipe.manage.repo' })}
              placeholder="org/model"
            />
          )}
        </Form.Item>
        {!recipe && !anyModel && (
          <Form.Item name="title" rules={[required('common.table.name')]}>
            <CInput.Input
              required
              label={intl.formatMessage({ id: 'common.table.name' })}
            />
          </Form.Item>
        )}

        <Divider titlePlacement="start">
          {intl.formatMessage({ id: 'models.recipe.manage.configuration' })}
        </Divider>
        <Form.Item
          name="name"
          rules={[
            required('models.recipe.manage.configName'),
            {
              validator: (_, value) =>
                takenNames.includes((value || '').trim())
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
            label={intl.formatMessage({
              id: 'models.recipe.manage.configName'
            })}
          />
        </Form.Item>
        <Form.Item name="label">
          <CInput.Input
            label={intl.formatMessage({ id: 'models.recipe.manage.label' })}
          />
        </Form.Item>
        <Form.Item name="backend" rules={[required('models.form.backend')]}>
          <SealSelect
            required
            label={intl.formatMessage({ id: 'models.form.backend' })}
            options={backends.map((b) => ({ label: b, value: b }))}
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
                }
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

        <Form.Item name="hardware_mode">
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
                  options={Object.entries(RecipeVendorLabels).map(
                    ([value, label]) => ({ label, value })
                  )}
                />
              </Form.Item>
              <Form.Item
                name="gpu_label"
                style={{ flex: 1 }}
                rules={[required('models.recipe.manage.gpuModel')]}
              >
                <CInput.Input
                  required
                  label={intl.formatMessage({
                    id: 'models.recipe.manage.gpuModel'
                  })}
                  placeholder="H200"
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

        <Divider titlePlacement="start">
          {intl.formatMessage({ id: 'models.form.tabs.pd' })}
        </Divider>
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
              {intl.formatMessage({ id: 'models.recipe.manage.pdTips' })}
            </Typography.Paragraph>
            {renderRole('prefill', 'models.form.roles.prefill')}
            {renderRole('decode', 'models.form.roles.decode')}
          </>
        )}
      </Form>
    </FormDrawer>
  );
};

export default RecipeVariantDrawer;
