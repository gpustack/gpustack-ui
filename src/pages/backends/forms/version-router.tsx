import { Input as CoreInput, ListInput, MetadataList } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Collapse, Flex, Form, Input, Select, Switch, Typography } from 'antd';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { backendDisplayName, mindieMotorBackend } from '../config/backend-kind';
import type { BackendVersionDefinition } from '../config/types';
import CommonParameters from './common-parameters';

const routerFamilies = [
  'vLLM Router',
  'sgl-router',
  'SGLang Model Gateway',
  mindieMotorBackend
];
type Port = Exclude<
  NonNullable<BackendVersionDefinition['ports']>[number],
  string
>;
const portObject = (port: string | Port): Port =>
  typeof port === 'string' ? { name: port } : port;

function Ports({
  value,
  onChange
}: {
  value?: BackendVersionDefinition['ports'];
  onChange?: (value: NonNullable<BackendVersionDefinition['ports']>) => void;
}) {
  const intl = useIntl();
  const ports = value || [];
  const update = (index: number, change: Partial<Port>) =>
    onChange?.(
      ports.map((port, i) =>
        i === index ? { ...portObject(port), ...change } : port
      )
    );
  return (
    <MetadataList
      label={intl.formatMessage({ id: 'backend.router.ports' })}
      btnText={intl.formatMessage({ id: 'gpuservice.template.ports.add' })}
      dataList={ports.map(portObject)}
      onAdd={() => onChange?.([...ports, { name: '', count: 1 }])}
      onDelete={(index) => onChange?.(ports.filter((_, i) => i !== index))}
    >
      {(port, index) => (
        <Flex gap="small">
          <Input
            aria-label="name"
            placeholder="prometheus"
            value={port.name}
            onChange={(event) => update(index, { name: event.target.value })}
          />
          <Input
            aria-label="count"
            value={port.count ?? 1}
            onChange={(event) => {
              const value = event.target.value;
              update(index, {
                count: /^\d+$/.test(value) ? Number(value) : value
              });
            }}
          />
        </Flex>
      )}
    </MetadataList>
  );
}

export default function VersionRouter({
  index,
  builtInRouter
}: {
  index: number;
  builtInRouter?: boolean;
}) {
  const intl = useIntl();
  const label = (id: string) =>
    intl.formatMessage({ id: `backend.router.${id}` });
  const form = Form.useFormInstance();
  const version: BackendVersionDefinition =
    Form.useWatch(['version_configs', index], { form, preserve: true }) || {};
  const declaration = version.pd_router;
  const usesCatalogCapabilities = !!(
    builtInRouter || declaration?.compatible_with
  );
  const [activePanels, setActivePanels] = useState<string[]>([]);
  const routerFields = useRef<HTMLDivElement>(null);
  const upstreamScrollTimer = useRef<number>();
  useEffect(() => () => window.clearTimeout(upstreamScrollTimer.current), []);
  const path = (field: string) => [index, field];
  const wholePath = (field: string) => ['version_configs', ...path(field)];
  const setRouter = (value?: BackendVersionDefinition['pd_router']) =>
    form.setFieldValue(wholePath('pd_router'), value);
  return (
    <Collapse
      ghost
      activeKey={activePanels}
      onChange={setActivePanels}
      items={[
        {
          key: 'settings',
          label: label('versionSettings'),
          forceRender: true,
          children: (
            <>
              <Form.Item name={path('health_check_path')}>
                <CoreInput.Input
                  label={intl.formatMessage({
                    id: 'backend.form.healthCheckPath'
                  })}
                />
              </Form.Item>
              <Form.Item name={path('default_backend_param')}>
                <ListInput
                  btnText={intl.formatMessage({
                    id: 'backend.form.addParameter'
                  })}
                  label={intl.formatMessage({
                    id: 'backend.form.defaultBackendParameters'
                  })}
                />
              </Form.Item>
              <Form.Item
                name={path('common_parameters')}
                rules={[
                  {
                    validator: async (_, items) => {
                      if (
                        items?.some((item: string | { flag: string }) =>
                          typeof item === 'string'
                            ? !item.trim()
                            : !item.flag?.trim()
                        )
                      )
                        throw new Error(label('flagRequired'));
                    }
                  }
                ]}
              >
                <CommonParameters />
              </Form.Item>
              <Form.Item
                name={path('ports')}
                rules={[
                  {
                    validator: async (_, items) => {
                      const ports: Port[] = items?.map(portObject) || [];
                      const names = ports.map((port) => port.name.trim());
                      if (
                        names.some((name: string) => !name) ||
                        new Set(names).size !== names.length
                      )
                        throw new Error(label('portNames'));
                      if (
                        ports.some(
                          ({ count }) =>
                            count != null &&
                            (typeof count === 'number'
                              ? !Number.isInteger(count) || count < 1
                              : !/^\{\{[^{}]+\}\}$/.test(count))
                        )
                      )
                        throw new Error(label('portCount'));
                    }
                  }
                ]}
              >
                <Ports />
              </Form.Item>
              <Form.Item
                name={path('capabilities')}
                label={label('capabilities')}
                hidden={usesCatalogCapabilities}
              >
                <Select mode="tags" />
              </Form.Item>
              {usesCatalogCapabilities && (
                <Typography.Text type="secondary">
                  {label('catalogCapabilities')}
                </Typography.Text>
              )}
            </>
          )
        },
        ...(!version.kv_conductor
          ? [
              {
                key: 'router',
                label: label('title'),
                forceRender: true,
                children: (
                  <>
                    <Flex ref={routerFields} vertical gap="small">
                      <Flex align="center" gap="small">
                        <Switch
                          aria-label={label('title')}
                          checked={!!declaration}
                          onChange={(enabled) =>
                            setRouter(
                              enabled ? { compatible_with: null } : undefined
                            )
                          }
                        />
                        <Typography.Text>{label('title')}</Typography.Text>
                      </Flex>
                      {declaration && (
                        <Select
                          aria-label={label('compatibility')}
                          value={declaration.compatible_with ?? ''}
                          options={[
                            { value: '', label: label('custom') },
                            ...[
                              ...new Set([
                                ...routerFamilies,
                                ...(declaration.compatible_with
                                  ? [declaration.compatible_with]
                                  : [])
                              ])
                            ].map((value) => ({
                              value,
                              label: backendDisplayName(value, 'router')
                            }))
                          ]}
                          onChange={(compatible_with) =>
                            setRouter({
                              compatible_with: compatible_with || null
                            })
                          }
                        />
                      )}
                      <Form.Item
                        name={path('pd_router')}
                        hidden={!declaration?.compatible_with}
                        getValueProps={(
                          value: BackendVersionDefinition['pd_router']
                        ) => ({
                          value: value?.upstream_version ?? ''
                        })}
                        getValueFromEvent={(
                          event: ChangeEvent<HTMLInputElement>
                        ) => ({
                          ...declaration,
                          upstream_version: event.target.value
                        })}
                        rules={[
                          {
                            validator: async (
                              _,
                              value: BackendVersionDefinition['pd_router']
                            ) => {
                              if (
                                !value?.compatible_with ||
                                value.upstream_version?.trim()
                              )
                                return;
                              setActivePanels((panels) =>
                                panels.includes('router')
                                  ? panels
                                  : [...panels, 'router']
                              );
                              // Reveal the message after the panels finish opening.
                              window.clearTimeout(upstreamScrollTimer.current);
                              upstreamScrollTimer.current = window.setTimeout(
                                () => {
                                  const input =
                                    routerFields.current?.querySelector<HTMLInputElement>(
                                      'input[aria-invalid="true"]'
                                    );
                                  if (
                                    !input ||
                                    input
                                      .closest('form')
                                      ?.querySelector(
                                        '[aria-invalid="true"]'
                                      ) !== input
                                  )
                                    return;
                                  const helpId = input
                                    .getAttribute('aria-describedby')
                                    ?.split(' ')[0];
                                  const help =
                                    helpId && document.getElementById(helpId);
                                  if (help)
                                    help.scrollIntoView({ block: 'center' });
                                  input.focus({ preventScroll: true });
                                },
                                350
                              );
                              throw new Error(
                                intl.formatMessage(
                                  { id: 'common.validate.value' },
                                  { name: label('upstream') }
                                )
                              );
                            }
                          }
                        ]}
                      >
                        <CoreInput.Input
                          required
                          aria-label={label('upstream')}
                          label={label('upstream')}
                        />
                      </Form.Item>
                      {declaration?.compatible_with && (
                        <Typography.Text type="secondary">
                          {label('declared')}
                        </Typography.Text>
                      )}
                    </Flex>
                  </>
                )
              }
            ]
          : [])
      ]}
    />
  );
}
