import { kvConductorBackend } from '@/pages/backends/config/backend-kind';
import { Input as CoreInput, Select } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Form, Input, Typography } from 'antd';
import React from 'react';
import type { PDResolvedRole } from '../../apis/pd-deployments';
import { OverrideGroupMap } from '../../config';
import { useFormContext } from '../../config/form-context';
import type { RoleFormItem } from '../../config/types';
import BackendParametersList from '../backend-parameters-list';
import OverrideSection from './override-section';
import RoleEnvironment from './role-environment';
import RouterScheduling, { RouterResources } from './router-scheduling';
import SystemManaged from './system-managed';

const auto = '__conductor_auto__';
const custom = '__conductor_image__';

const KVConductorForm = ({
  index,
  resolved
}: {
  index: number;
  resolved?: PDResolvedRole;
}) => {
  const intl = useIntl();
  const form = Form.useFormInstance();
  const { flatBackendOptions = [] } = useFormContext();
  const prefix = ['roles', index];
  const path = (name: string) => [...prefix, name];
  const role: RoleFormItem | undefined =
    Form.useWatch(prefix, { form, preserve: true }) ??
    form.getFieldValue(prefix);
  const [editImage, setEditImage] = React.useState(false);
  const imageSelected = editImage || !!role?.image_name;
  const ownedBackend = role?.backend;
  const backends = flatBackendOptions.filter(
    (item) => item.backend_kind === 'kv-conductor' && item.enabled !== false
  );
  const selected = backends.find(
    (item) => item.value === (ownedBackend ?? kvConductorBackend)
  );
  const version = selected?.versions.find(
    (option) =>
      option.value ===
      (role?.backend_version ??
        (resolved?.backend === selected.value
          ? resolved.backend_version
          : selected.default_version))
  );
  const platform = imageSelected
    ? resolved?.artifact?.platform
    : (version?.kv_conductor?.platform ?? resolved?.artifact?.platform);
  const label = (id: string) => intl.formatMessage({ id });
  const autoLabel = label('common.options.auto');
  const automaticVersion = version?.label ?? resolved?.backend_version;
  const resolvedImage = version?.image_name ?? resolved?.image_name;

  const handleBackendChange = (value: string) => {
    setEditImage(value === custom);
    form.setFieldValue(path('backend_version'), undefined);
    form.setFieldValue(path('image_name'), undefined);
    form.setFieldValue(path('run_command'), undefined);
    form.setFieldValue(path('default_suppressions'), undefined);
  };

  return (
    <>
      <Form.Item name={path('name')} hidden preserve>
        <Input />
      </Form.Item>
      <Form.Item
        name={path('backend')}
        preserve
        getValueProps={() => ({
          value: imageSelected ? custom : (ownedBackend ?? auto)
        })}
        getValueFromEvent={(value) =>
          value === auto || value === custom ? undefined : value
        }
      >
        <Select
          label={label('models.form.backend')}
          description={label('models.form.roles.conductor.description')}
          options={[
            { value: auto, label: `${autoLabel} · ${kvConductorBackend}` },
            ...backends.map(({ value, label }) => ({ value, label })),
            { value: custom, label: label('models.form.customImage.entry') }
          ]}
          onChange={handleBackendChange}
        />
      </Form.Item>
      <Form.Item
        name={path('image_name')}
        hidden={!imageSelected}
        preserve
        rules={imageSelected ? [{ required: true, whitespace: true }] : []}
      >
        <CoreInput.Input trim required label={label('backend.imageName')} />
      </Form.Item>
      <Form.Item
        name={path('backend_version')}
        hidden={imageSelected}
        preserve
        getValueProps={(value) => ({ value: value || auto })}
        getValueFromEvent={(value) => (value === auto ? undefined : value)}
      >
        <Select
          label={label('backend.version')}
          options={[
            {
              value: auto,
              label: automaticVersion
                ? `${autoLabel} · ${automaticVersion}`
                : autoLabel
            },
            ...(selected?.versions ?? []).map(({ value, label }) => ({
              value,
              label
            }))
          ]}
          onChange={(value: string) =>
            value !== auto &&
            !ownedBackend &&
            form.setFieldValue(path('backend'), kvConductorBackend)
          }
        />
      </Form.Item>
      {(platform || (!imageSelected && resolvedImage)) && (
        <Typography.Paragraph
          type="secondary"
          style={{ overflowWrap: 'anywhere' }}
        >
          {platform && (
            <div>
              {platform} · {label('models.form.roles.cpuonly')}
            </div>
          )}
          {!imageSelected && resolvedImage}
        </Typography.Paragraph>
      )}
      <OverrideSection
        group={OverrideGroupMap.Parameters}
        index={index}
        alwaysOpen
        seedFromModel={false}
      >
        <SystemManaged
          groups={[
            {
              title: label('models.form.backend_parameters'),
              footer: (
                <BackendParametersList
                  namePrefix={prefix}
                  preserve
                  router={null}
                  optionalDefaults={
                    version?.default_backend_param ??
                    selected?.default_backend_param ??
                    []
                  }
                  routerHints={
                    version?.common_parameters ??
                    selected?.common_parameters ??
                    []
                  }
                />
              )
            },
            {
              title: label('models.form.env'),
              footer: (
                <RoleEnvironment
                  index={index}
                  preserve
                  optionalDefaults={{
                    ...selected?.default_env,
                    ...version?.env
                  }}
                />
              )
            }
          ]}
        />
      </OverrideSection>
      <OverrideSection
        group={OverrideGroupMap.Scheduling}
        index={index}
        alwaysOpen
        seedFromModel={false}
        prefix={<RouterResources index={index} conductor />}
      >
        <RouterScheduling index={index} conductor />
      </OverrideSection>
    </>
  );
};

export default KVConductorForm;
