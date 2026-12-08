import { PageActionType } from '@/config/types';
import { backendOptionsMap } from '@/pages/llmodels/constants/backend-parameters';
import { MinusOutlined, PlusOutlined } from '@ant-design/icons';
import {
  BaseSelect,
  Input as CInput,
  CollapseContainer,
  LabelSelector,
  Select as SealSelect,
  Textarea as SealTextArea,
  useAppUtils
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Form, Tag } from 'antd';
import React, { useEffect } from 'react';
import styled from 'styled-components';
import { BackendSourceValueMap, frameworks } from '../config';
import { useFormContext } from '../config/form-context';
import { ListItem, VersionConfigs } from '../config/types';
import {
  newBackendVersion,
  shiftCollapseKeysOnRemove
} from '../config/version-fields';
// version must be endwith '-custom'

const Box = styled.div`
  display: grid;
  grid-template-columns: 200px 1fr;
  gap: 16px;
`;

const Label = styled.span`
  display: flex;
  align-items: center;
  gap: 4px;
  color: var(--ant-color-text-secondary);
`;

const DefaultTag = styled(Tag)`
  font-weight: 500;
  margin-left: 8px;
  color: var(--ant-color-text);
`;

const Title = styled.div`
  position: sticky;
  top: -16px;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: var(--ant-color-bg-elevated);
  font-weight: var(--font-weight-medium);
  padding-top: 8px;
  padding-bottom: 8px;
`;

const backendHolder = {
  [backendOptionsMap.SGLang]: {
    defaultEntry: 'sglang serve',
    defaultCommand:
      '--model-path {{model_path}} --host {{worker_ip}} --port {{port}} --served-model-name {{model_name}}'
  },
  [backendOptionsMap.vllm]: {
    defaultEntry: 'vllm serve',
    defaultCommand:
      '{{model_path}} --host {{worker_ip}} --port {{port}} --served-model-name {{model_name}}'
  }
};

type AddModalProps = {
  action: PageActionType;
  currentData?: ListItem;
  activeKey?: Array<string | number>;
};
const VersionsForm: React.FC<AddModalProps> = ({
  action,
  currentData,
  activeKey
}) => {
  const intl = useIntl();
  const { getRuleMessage } = useAppUtils();
  const defaultCollapseKey =
    action === 'edit' ? new Set<number>() : new Set([0]);
  const form = Form.useFormInstance();
  const { backendSource, showCustomSuffix } = useFormContext();
  const version_configs: VersionConfigs[] =
    Form.useWatch('version_configs', form) || [];
  const [collapseKey, setCollapseKey] =
    React.useState<Set<number | string>>(defaultCollapseKey);
  const editableVersionName = (name: string) =>
    showCustomSuffix ? `${name}-custom` : name;

  const validVersions = [
    ...Object.entries(currentData?.built_in_version_configs || {}).map(
      ([key, version]) => version.version_no || key
    ),
    ...version_configs.map(
      (version) => version.version_no && editableVersionName(version.version_no)
    )
  ].flatMap((name) => (name ? [{ label: name, value: name }] : []));

  const onToggle = (open: boolean, key: number) => {
    setCollapseKey(open ? new Set([key]) : new Set());
  };

  const add = () => {
    const versions = form.getFieldValue('version_configs') || [];
    form.setFieldValue('version_configs', [...versions, newBackendVersion()]);
  };

  const handleAdd = async () => {
    try {
      const isValid = await form.validateFields(['version_configs'], {
        recursive: true
      });
      if (isValid) {
        const nextIndex = (form.getFieldValue('version_configs') || []).length;
        add();
        setTimeout(() => {
          setCollapseKey(new Set([nextIndex]));
        }, 100);
      }
    } catch (error) {
      const errorKey = (error as any).errorFields?.[0]?.name?.[1];
      if (typeof errorKey === 'number') {
        setCollapseKey(new Set([errorKey]));
      }
    }
  };

  const handleDefaultChange = (value?: string) => {
    const versions: VersionConfigs[] =
      form.getFieldValue('version_configs') || [];
    form.setFieldValue(
      'version_configs',
      versions.map((version) => ({
        ...version,
        is_default: Boolean(
          version.version_no &&
          editableVersionName(version.version_no) === value
        )
      }))
    );
  };

  const handleVersionNameChange = (index: number, rawValue: string) => {
    if (isBuiltin) return;
    const versions: VersionConfigs[] =
      form.getFieldValue('version_configs') || [];
    const current = versions[index];
    if (!current?.is_default) return;
    const trimmed = rawValue.trim();
    form.setFieldValue(
      'default_version',
      trimmed ? editableVersionName(trimmed) : undefined
    );
  };

  const handleRemoveVersion = (
    index: number,
    remove: (index: number | number[]) => void
  ) => {
    const versions: VersionConfigs[] =
      form.getFieldValue('version_configs') || [];
    const removed = versions[index];
    const currentDefault = form.getFieldValue('default_version');
    if (
      !isBuiltin &&
      (removed?.is_default ||
        (removed?.version_no &&
          editableVersionName(removed.version_no) === currentDefault))
    ) {
      form.setFieldValue('default_version', undefined);
    }
    setCollapseKey((prev) => shiftCollapseKeysOnRemove(prev, index));
    remove(index);
  };

  const getDefaultHolder = (content: string) => {
    if (!content) return '';
    return intl.formatMessage(
      { id: 'common.help.default' },
      {
        content: content
      }
    );
  };

  useEffect(() => {
    const versions = form.getFieldValue('version_configs') || [];

    if (Array.isArray(versions) && versions.length === 0) {
      form.setFieldValue('version_configs', [newBackendVersion()]);
    }
  }, []);

  useEffect(() => {
    if (activeKey && activeKey.length > 0) {
      setCollapseKey(new Set(activeKey));
    }
  }, [activeKey]);

  const optionRender = (option: any) => {
    const { data } = option;
    return (
      <span>
        {option.label}
        {data.tips ? (
          data.tipLocale ? (
            <span className="text-tertiary m-l-4">{` [${intl.formatMessage({ id: data.tips })}]`}</span>
          ) : (
            <span className="text-tertiary m-l-4">{` [${data.tips}]`}</span>
          )
        ) : null}
      </span>
    );
  };

  const isBuiltin = backendSource === BackendSourceValueMap.BUILTIN;
  const isCommunity = backendSource === BackendSourceValueMap.COMMUNITY;
  const backend = currentData?.backend_name;

  return (
    <>
      <Title>
        <span className="flex-center gap-8">
          <span>
            {intl.formatMessage({ id: 'backend.form.versionConfig' })}
          </span>
          <Button onClick={handleAdd} type="link">
            <PlusOutlined /> {intl.formatMessage({ id: 'backend.addVersion' })}
          </Button>
        </span>
        {!isBuiltin && (
          <Form.Item name="default_version" noStyle>
            <BaseSelect
              prefix={
                <span style={{ color: 'var(--ant-color-text-tertiary)' }}>
                  {intl.formatMessage({ id: 'backend.isDefault' })}:
                </span>
              }
              notFoundContent={
                <div
                  className="justify-center"
                  style={{ paddingBlock: '8px 7px' }}
                >
                  {intl.formatMessage({
                    id: 'backend.form.noVersion'
                  })}
                </div>
              }
              placeholder={intl.formatMessage({ id: 'backend.version' })}
              options={validVersions}
              style={{ width: 200, fontWeight: 400 }}
              allowClear
              onChange={handleDefaultChange}
            />
          </Form.Item>
        )}
      </Title>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          marginBottom: '24px'
        }}
      >
        <Form.List name="version_configs">
          {(
            fields: Array<{ key: React.Key; name: number }>,
            { add, remove }
          ) => {
            const versionConfigs = form.getFieldValue('version_configs');
            return (
              <>
                {fields?.map(({ key, name }) => (
                  <div
                    key={key}
                    style={{
                      borderRadius: 'var(--ant-border-radius-lg)'
                    }}
                  >
                    <CollapseContainer
                      collapsible={true}
                      showExpandIcon={true}
                      defaultOpen
                      styles={{
                        body: collapseKey.has(name)
                          ? {
                              paddingInline: 16,
                              paddingBlock: '16px 0',
                              marginTop: 1,
                              backgroundColor: 'var(--ant-color-bg-elevated)'
                            }
                          : { backgroundColor: 'var(--ant-color-bg-elevated)' },
                        content: { paddingTop: 0 },
                        header: {
                          backgroundColor: 'unset'
                        }
                      }}
                      open={collapseKey.has(name)}
                      title={
                        <Label>
                          <span>
                            {intl.formatMessage({ id: 'backend.version' })}:
                          </span>
                          <span>{versionConfigs?.[name]?.version_no}</span>
                          {versionConfigs?.[name]?.is_default && (
                            <DefaultTag>
                              {intl.formatMessage({ id: 'backend.isDefault' })}
                            </DefaultTag>
                          )}
                        </Label>
                      }
                      onToggle={(open: boolean) => onToggle(open, name)}
                      deleteBtn={false}
                      right={
                        <div className="flex-center gap-8">
                          <span
                            className="flex-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {!isBuiltin && (
                              <Form.Item
                                name={[name, 'is_default']}
                                valuePropName="checked"
                                initialValue={false}
                                noStyle
                              ></Form.Item>
                            )}
                          </span>
                          {(fields.length > 1 || isBuiltin || isCommunity) && (
                            <Button
                              size="small"
                              shape="circle"
                              onClick={(e: any) => {
                                e.stopPropagation();
                                handleRemoveVersion(name, remove);
                              }}
                            >
                              <MinusOutlined />
                            </Button>
                          )}
                        </div>
                      }
                    >
                      <Box>
                        <Form.Item
                          name={[name, 'version_no']}
                          rules={[
                            {
                              required: true,
                              message: getRuleMessage(
                                `input`,
                                'backend.version'
                              )
                            }
                          ]}
                        >
                          <CInput.Input
                            trim
                            addAfter={showCustomSuffix ? '-custom' : null}
                            label={intl.formatMessage({
                              id: 'backend.version'
                            })}
                            onChange={(
                              e: React.ChangeEvent<HTMLInputElement>
                            ) => handleVersionNameChange(name, e.target.value)}
                            required
                          ></CInput.Input>
                        </Form.Item>
                        <Form.Item
                          name={[name, 'image_name']}
                          rules={[
                            {
                              required: true,
                              message: getRuleMessage(
                                `input`,
                                'backend.imageName'
                              )
                            }
                          ]}
                        >
                          <CInput.Input
                            trim
                            required
                            placeholder={intl.formatMessage(
                              { id: 'common.help.eg' },
                              { content: 'vllm/vllm-openai:v0.12.0' }
                            )}
                            label={intl.formatMessage({
                              id: 'backend.imageName'
                            })}
                          ></CInput.Input>
                        </Form.Item>
                      </Box>
                      <Form.Item
                        name={[name, 'custom_framework']}
                        rules={[
                          {
                            required: true,
                            message: getRuleMessage(
                              'select',
                              'backend.framework'
                            )
                          }
                        ]}
                      >
                        <SealSelect
                          listHeight={288}
                          label={intl.formatMessage({
                            id: 'backend.framework'
                          })}
                          options={frameworks}
                          optionRender={optionRender}
                          required
                        />
                      </Form.Item>
                      <Form.Item name={[name, 'entrypoint']}>
                        <CInput.TextArea
                          allowClear
                          alwaysFocus={true}
                          description={intl.formatMessage({
                            id: 'backend.entrypoint.tips'
                          })}
                          label={intl.formatMessage({
                            id: 'backend.replaceEntrypoint'
                          })}
                          placeholder={
                            getDefaultHolder(
                              backendHolder[backend as string]?.defaultEntry
                            ) ||
                            intl.formatMessage(
                              { id: 'common.help.eg' },
                              { content: 'vllm serve' }
                            )
                          }
                        ></CInput.TextArea>
                      </Form.Item>
                      <Form.Item name={[name, 'run_command']}>
                        <SealTextArea
                          allowClear
                          alwaysFocus={true}
                          description={intl.formatMessage({
                            id: 'backend.form.defaultExecuteCommand.tips'
                          })}
                          placeholder={
                            getDefaultHolder(
                              backendHolder[backend as string]?.defaultCommand
                            ) ||
                            intl.formatMessage(
                              { id: 'common.help.eg' },
                              {
                                content:
                                  '{{model_path}} --port {{port}} --host {{worker_ip}} --served-model-name {{model_name}}'
                              }
                            )
                          }
                          label={intl.formatMessage({
                            id: 'backend.runCommand'
                          })}
                        ></SealTextArea>
                      </Form.Item>
                      <Form.Item name={[name, 'env']}>
                        <LabelSelector
                          label={intl.formatMessage({
                            id: 'models.form.env'
                          })}
                          btnText={intl.formatMessage({
                            id: 'common.button.vars'
                          })}
                        ></LabelSelector>
                      </Form.Item>
                    </CollapseContainer>
                  </div>
                ))}
              </>
            );
          }}
        </Form.List>
      </div>
    </>
  );
};

export default VersionsForm;
