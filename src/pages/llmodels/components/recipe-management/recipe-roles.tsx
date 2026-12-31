import {
  Input as CInput,
  LabelSelector,
  ListInput,
  Select as SealSelect
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Checkbox, Flex, Form, Typography } from 'antd';
import { RoleLabelMap } from '../../config';
import { CONDUCTOR_ROLE, ROUTER_ROLE } from '../../config/recipes';
import { formatPDFeatureLabel } from '../../utils/pd-resolution-reason';
import { VariantFormValues, usesConductor } from './custom-recipe';
import { PDCatalog, pdChoices } from './pd-options';

const GIB = 1024 ** 3;
const hybridFallback = 'hybrid_fallback';

const RecipeRoleFields = ({
  name,
  localCache
}: {
  name: string;
  localCache?: boolean;
}) => {
  const form = Form.useFormInstance();
  const cacheEnabled = Form.useWatch(
    [name, 'extended_kv_cache', 'enabled'],
    form
  );
  const intl = useIntl();
  const label = (id: string) => intl.formatMessage({ id });
  const service = name === ROUTER_ROLE || name === CONDUCTOR_ROLE;
  return (
    <Flex vertical gap={8}>
      <Typography.Text strong>
        {RoleLabelMap[name] ? label(RoleLabelMap[name]) : name}
      </Typography.Text>
      {service ? (
        <Flex gap={12}>
          <Form.Item name={[name, 'resources', 'cpu']} style={{ flex: 1 }}>
            <CInput.Number
              min={0.01}
              style={{ width: '100%' }}
              label={label('models.form.roles.resources.cpu')}
            />
          </Form.Item>
          <Form.Item
            name={[name, 'resources', 'memory']}
            style={{ flex: 1 }}
            getValueProps={(value) => ({
              value: Number.isFinite(value) ? value / GIB : undefined
            })}
            normalize={(value) =>
              Number.isFinite(value) && value > 0
                ? Math.round(value * GIB)
                : undefined
            }
          >
            <CInput.Number
              min={0.01}
              style={{ width: '100%' }}
              label={label('models.form.roles.resources.memory')}
            />
          </Form.Item>
        </Flex>
      ) : (
        <Flex gap={12}>
          {[
            ['replicas', 'models.form.roles.replicas'],
            ['gpu_count', 'models.recipe.manage.gpuCount'],
            ['worker_count', 'models.recipe.manage.workerCount']
          ].map(([field, title]) => (
            <Form.Item
              key={field}
              name={[name, field]}
              initialValue={1}
              style={{ flex: 1 }}
            >
              <CInput.Number
                min={1}
                precision={0}
                style={{ width: '100%' }}
                label={label(title)}
              />
            </Form.Item>
          ))}
        </Flex>
      )}
      {name !== CONDUCTOR_ROLE && (
        <Form.Item name={[name, 'backend_version']}>
          <CInput.Input
            label={label('models.form.backendVersion')}
            placeholder={label('common.options.auto')}
          />
        </Form.Item>
      )}
      {localCache && (
        <Form.Item
          name={[name, 'extended_kv_cache', 'enabled']}
          valuePropName="checked"
        >
          <Checkbox>{label('models.form.kvCache.local')}</Checkbox>
        </Form.Item>
      )}
      {localCache && cacheEnabled && (
        <Flex gap={12}>
          {[
            ['ram_size', 'models.form.ramSize'],
            ['ram_ratio', 'models.form.ramRatio'],
            ['chunk_size', 'models.form.chunkSize']
          ].map(([field, title]) => (
            <Form.Item
              key={field}
              name={[name, 'extended_kv_cache', field]}
              preserve
              style={{ flex: 1 }}
            >
              <CInput.Number
                min={field === 'ram_ratio' ? 0.01 : 1}
                precision={field === 'ram_ratio' ? undefined : 0}
                style={{ width: '100%' }}
                label={label(title)}
              />
            </Form.Item>
          ))}
        </Flex>
      )}
      <Form.Item name={[name, 'backend_parameters']} initialValue={[]}>
        <ListInput
          trim={false}
          label={label('models.form.backend_parameters')}
          btnText={label('common.button.addParams')}
        />
      </Form.Item>
      <Form.Item name={[name, 'env']} initialValue={{}}>
        <LabelSelector
          label={label('models.form.env')}
          btnText={label('common.button.vars')}
        />
      </Form.Item>
    </Flex>
  );
};

const RecipeRoles = ({
  catalog,
  values,
  hasDecodeCache
}: {
  catalog: PDCatalog;
  hasDecodeCache?: boolean;
  values: Partial<VariantFormValues>;
}) => {
  const intl = useIntl();
  const label = (id: string) => intl.formatMessage({ id });
  const choices = pdChoices(catalog, values);
  const epd = values.pd_options?.topology === 'epd';
  const readyAll = values.pd_options?.readiness === 'all';
  const hasHybridFallback =
    values.pd_options?.features?.includes(hybridFallback);
  const modeLabel = label('models.recipe.manage.pdMode');
  return (
    <Flex vertical gap={12}>
      <Flex gap={12}>
        <Form.Item
          name="pd_mode"
          style={{ flex: 1 }}
          rules={[
            {
              required: true,
              message: intl.formatMessage(
                { id: 'common.form.rule.select' },
                { name: modeLabel }
              )
            }
          ]}
        >
          <SealSelect required label={modeLabel} options={choices.modes} />
        </Form.Item>
        <Form.Item
          name={['pd_options', 'topology']}
          initialValue="pd"
          style={{ flex: 1 }}
        >
          <SealSelect
            label={label('models.form.pd.preview.topology')}
            options={[
              { label: 'P/D', value: 'pd' },
              { label: 'E/P/D', value: 'epd', disabled: !choices.epd }
            ]}
          />
        </Form.Item>
      </Flex>
      {epd && (
        <Typography.Text type="secondary">
          {label('models.form.pd.preview.epdRequirements')}
        </Typography.Text>
      )}
      <Form.Item name={['router', 'backend']}>
        <SealSelect
          allowClear
          label={label('models.form.roles.router')}
          placeholder={choices.defaultRouter || label('common.options.auto')}
          options={choices.routers}
        />
      </Form.Item>
      {choices.features.length > 0 && (
        <Form.Item name={['pd_options', 'features']}>
          <Checkbox.Group
            options={choices.features.map((value) => ({
              value,
              label: formatPDFeatureLabel(value, intl.formatMessage),
              disabled:
                value === hybridFallback && readyAll && !hasHybridFallback
            }))}
          />
        </Form.Item>
      )}
      <Form.Item
        name={['pd_options', 'readiness']}
        dependencies={[['pd_options', 'features']]}
        getValueProps={(value) => ({ checked: value === 'all' })}
        getValueFromEvent={(e) => (e.target.checked ? 'all' : 'any_per_role')}
        rules={[
          ({ getFieldValue }) => ({
            validator: (_, value) => {
              if (
                value === 'all' &&
                getFieldValue(['pd_options', 'features'])?.includes(
                  hybridFallback
                )
              ) {
                return Promise.reject(
                  new Error(
                    label(
                      'models.form.pd.preview.hybridFallbackRequiresAnyReady'
                    )
                  )
                );
              }
              return Promise.resolve();
            }
          })
        ]}
      >
        <Checkbox disabled={hasHybridFallback && !readyAll}>
          {label('models.recipe.manage.readyAll')}
        </Checkbox>
      </Form.Item>
      {choices.recompute && (
        <Form.Item
          name={['pd_options', 'kv_load_failure_policy']}
          getValueProps={(value) => ({ checked: value === 'recompute' })}
          getValueFromEvent={(e) => (e.target.checked ? 'recompute' : 'fail')}
        >
          <Checkbox>{label('models.recipe.manage.recompute')}</Checkbox>
        </Form.Item>
      )}
      <Typography.Text type="secondary">
        {label('models.recipe.manage.pdTips')}
      </Typography.Text>
      {epd && <RecipeRoleFields name="encoder" />}
      <RecipeRoleFields name="prefill" localCache={choices.localCache} />
      {/* An existing Decode cache can be removed and restored in this draft. */}
      <RecipeRoleFields
        name="decode"
        localCache={choices.localCache && hasDecodeCache}
      />
      <RecipeRoleFields name={ROUTER_ROLE} />
      {usesConductor(values) && <RecipeRoleFields name={CONDUCTOR_ROLE} />}
    </Flex>
  );
};

export default RecipeRoles;
