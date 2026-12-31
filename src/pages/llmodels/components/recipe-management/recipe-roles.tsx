import {
  Input as CInput,
  LabelSelector,
  ListInput,
  Select as SealSelect
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Checkbox, Flex, Form, Typography } from 'antd';
import React from 'react';
import { RoleLabelMap } from '../../config';
import { CONDUCTOR_ROLE, ROUTER_ROLE } from '../../config/recipes';
import { supportsBackendImageOverride } from '../../constants/backend-parameters';
import RoleSegmented from '../../forms/roles/role-segmented';
import { VariantFormValues, usesConductor } from './custom-recipe';
import { PDCatalog, pdChoices } from './pd-options';

const GIB = 1024 ** 3;

const RecipeRoleFields = ({
  name,
  backend,
  localCache
}: {
  name: string;
  backend?: string;
  localCache?: boolean;
}) => {
  const form = Form.useFormInstance();
  const cacheEnabled = Form.useWatch(
    [name, 'extended_kv_cache', 'enabled'],
    form
  );
  const roleImage = Form.useWatch([name, 'image_name'], {
    form,
    preserve: true
  });
  const [imageModePicked, setImageModePicked] = React.useState(false);
  const intl = useIntl();
  const label = (id: string) => intl.formatMessage({ id });
  const service = name === ROUTER_ROLE || name === CONDUCTOR_ROLE;
  const canUseRoleImage =
    name !== CONDUCTOR_ROLE &&
    (supportsBackendImageOverride(backend) || !!roleImage);
  const isImageMode =
    name !== CONDUCTOR_ROLE && (imageModePicked || !!roleImage);

  const prevBackendRef = React.useRef(backend);
  React.useEffect(() => {
    if (prevBackendRef.current !== backend) {
      prevBackendRef.current = backend;
      setImageModePicked(false);
    } else if (!supportsBackendImageOverride(backend) && !roleImage) {
      setImageModePicked(false);
    }
  }, [backend, roleImage]);

  const switchToImage = () => {
    form.setFieldValue([name, 'backend_version'], undefined);
    setImageModePicked(true);
  };

  const switchToVersion = () => {
    setImageModePicked(false);
    form.setFieldValue([name, 'image_name'], undefined);
    form.setFieldValue([name, 'run_command'], undefined);
  };
  return (
    <Flex vertical gap={8}>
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
      {name !== CONDUCTOR_ROLE &&
        (isImageMode ? (
          <>
            <Form.Item
              name={[name, 'image_name']}
              rules={[
                {
                  required: true,
                  whitespace: true,
                  message: intl.formatMessage(
                    { id: 'common.form.rule.input' },
                    { name: label('models.form.customImage') }
                  )
                }
              ]}
            >
              <CInput.Input
                required
                allowClear
                label={label('models.form.customImage')}
                labelExtra={
                  <Button
                    type="link"
                    style={{ padding: 0, height: 'auto', fontSize: 12 }}
                    onClick={switchToVersion}
                  >
                    {label('models.form.customImage.backToVersion')}
                  </Button>
                }
              />
            </Form.Item>
            <Form.Item name={[name, 'run_command']}>
              <CInput.Input allowClear label={label('backend.runCommand')} />
            </Form.Item>
          </>
        ) : (
          <Form.Item name={[name, 'backend_version']}>
            <CInput.Input
              label={label('models.form.backendVersion')}
              placeholder={label('common.options.auto')}
              labelExtra={
                canUseRoleImage && !service ? (
                  <Button
                    type="link"
                    style={{ padding: 0, height: 'auto', fontSize: 12 }}
                    onClick={switchToImage}
                  >
                    {label('models.form.customImage')}
                  </Button>
                ) : undefined
              }
            />
          </Form.Item>
        ))}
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
  const form = Form.useFormInstance();
  const label = (id: string) => intl.formatMessage({ id });
  const choices = pdChoices(catalog, values);
  const epd = values.pd_options?.topology === 'epd';
  const conductor = usesConductor(values);
  const modeLabel = label('models.form.pd.mode');

  const roleNames = [
    ...(epd ? ['encoder'] : []),
    'prefill',
    'decode',
    ROUTER_ROLE,
    ...(conductor ? [CONDUCTOR_ROLE] : [])
  ];
  const [active, setActive] = React.useState(roleNames[0]);
  const activeRole = roleNames.includes(active) ? active : roleNames[0];

  const errorRoles = new Set(
    form
      .getFieldsError()
      .filter((item) => item.errors.length && item.name.length > 0)
      .map((item) => String(item.name[0]))
  );

  const roleItems = roleNames.map((name) => {
    const roleValues = (values as Record<string, any>)[name];
    const isService = name === ROUTER_ROLE || name === CONDUCTOR_ROLE;
    return {
      value: name,
      label: RoleLabelMap[name] ? label(RoleLabelMap[name]) : name,
      replicas: isService ? 1 : (roleValues?.replicas ?? 1),
      hasError: errorRoles.has(name)
    };
  });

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
              label:
                value === 'kv_event_routing'
                  ? label('models.form.pd.preview.kvEvents')
                  : value
            }))}
          />
        </Form.Item>
      )}
      <Form.Item
        name={['pd_options', 'readiness']}
        getValueProps={(value) => ({ checked: value === 'all' })}
        getValueFromEvent={(e) => (e.target.checked ? 'all' : 'any_per_role')}
      >
        <Checkbox>{label('models.recipe.manage.readyAll')}</Checkbox>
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
      <div>
        <RoleSegmented
          items={roleItems}
          value={activeRole}
          onChange={setActive}
        />
        {roleNames.map((name) => (
          <div
            key={name}
            style={{ display: name === activeRole ? undefined : 'none' }}
          >
            <RecipeRoleFields
              name={name}
              backend={values.backend}
              localCache={
                name === 'prefill'
                  ? choices.localCache
                  : name === 'decode'
                    ? choices.localCache && hasDecodeCache
                    : false
              }
            />
          </div>
        ))}
      </div>
    </Flex>
  );
};

export default RecipeRoles;
