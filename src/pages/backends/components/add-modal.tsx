import { PageAction } from '@/config';
import { PageActionType } from '@/config/types';
import {
  AlertBlockInfo,
  ColumnWrapper,
  GSDrawer,
  IconFont,
  ModalFooter,
  SegmentLine,
  useSubmitLock
} from '@gpustack/core-ui';
import { preloadYamlEditor } from '@gpustack/core-ui/yaml-editor';
import { useIntl } from '@umijs/max';
import { Tabs } from 'antd';
import _ from 'lodash';
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import styled from 'styled-components';
import {
  BackendSourceValueMap,
  builtInBackendFields,
  customBackendFields,
  json2Yaml,
  yaml2Json
} from '../config';
import { isBuiltInRoleBackend } from '../config/backend-kind';
import {
  editableRouterVersions,
  routerBackendYamlConfig
} from '../config/router-management';
import { FormData, ListItem, VersionConfigs } from '../config/types';
import {
  backendDefaultVersion,
  backendVersionFields,
  newBackendVersion
} from '../config/version-fields';
import BackendForm from '../forms';
import ImportYAML from './import-yaml';

const ModalFooterStyle = {
  padding: '16px 24px 8px',
  display: 'flex',
  justifyContent: 'flex-end'
};

const SegmentedHeader = styled.div`
  margin: 16px 24px;
  border-bottom: 1px solid var(--ant-color-split);
`;

interface AddModalProps {
  action: PageActionType;
  currentData?: ListItem; // Used when action is EDIT
  onClose: () => void;
  onSubmit: (values: FormData) => void;
  onSubmitYaml: (values: { content: string }) => void;
  open: boolean;
  startWithNewVersion?: boolean;
  title?: string;
}

const toVersionMapping = (versions: FormData['version_configs']) =>
  Object.fromEntries(
    (versions || []).flatMap((version) =>
      version.version_no
        ? [[version.version_no, backendVersionFields(version)]]
        : []
    )
  );

const AddModal: React.FC<AddModalProps> = (props) => {
  const {
    action,
    currentData,
    onClose,
    onSubmit,
    onSubmitYaml,
    open,
    title,
    startWithNewVersion
  } = props;
  const uid = useId();
  const formRef = useRef<any>(null);
  const editorRef = useRef<any>(null);
  const generatedYaml = useRef<string>();
  const intl = useIntl();
  const [activeKey, setActiveKey] = useState<string>('form');
  const [yamlContent, setYamlContent] = useState<string>('');
  const [formContent, setFormContent] = useState<FormData>({} as FormData);
  const alertRef = useRef<HTMLDivElement>(null);
  const { loading, guard, run, release } = useSubmitLock();

  const builtInRoleBackend = isBuiltInRoleBackend(currentData);
  const showVersionCustomSuffix =
    currentData?.backend_source === BackendSourceValueMap.BUILTIN ||
    currentData?.backend_source === BackendSourceValueMap.COMMUNITY;

  const backendSource = useMemo(
    () => currentData?.backend_source || BackendSourceValueMap.CUSTOM,
    [currentData]
  );

  // remove '-custom' suffix from version_no in currentData, when action is EDIT
  const genertateCurrentVersionData = (values: ListItem): ListItem => {
    const data = { ...values };

    if (showVersionCustomSuffix) {
      const versions = builtInRoleBackend
        ? editableRouterVersions(data.version_configs)
        : data.version_configs || {};
      data.version_configs = Object.entries<VersionConfigs>(versions).reduce(
        (acc, [key, value]) => {
          const version = key.replace(/-custom$/, '');
          acc[version] = { ...value, backend_source: data.backend_source };
          return acc;
        },
        {} as any
      );
    }

    return data;
  };

  const onOk = () => {
    guard(() => {
      if (activeKey === 'yaml') {
        const content = editorRef.current?.getContent();
        if (!content) {
          // nothing to submit — drop the lock so the button stays usable
          release();
          return;
        }
        run(() => onSubmitYaml({ content: content }));
        return;
      }
      formRef.current?.submit();
    });
  };

  const onFinish = async (values: FormData) => {
    const defaultVersion = backendDefaultVersion(
      values.version_configs,
      values.default_version,
      currentData?.built_in_version_configs
    );

    await run(() =>
      onSubmit({
        ...values,
        parameter_format: values.parameter_format || null,
        default_version: defaultVersion,
        // @ts-ignore
        version_configs: toVersionMapping(values.version_configs)
      })
    );
  };

  const initFormContent = (data: ListItem) => {
    const values: any = genertateCurrentVersionData(data);
    const defaultVersion = showVersionCustomSuffix
      ? values.default_version?.replace(/-custom$/, '')
      : values.default_version;

    // custom versions
    const versionConfigs = Object.keys(values.version_configs || {}).map(
      (key: string) => ({
        version_no: key,
        is_default: key === defaultVersion,
        ...backendVersionFields(values.version_configs?.[key])
      })
    );

    // built-in versions
    const builtInVersions = Object.keys(
      values.built_in_version_configs || {}
    ).map((key) => ({
      version_no: key,
      is_default: key === values.default_version,
      built_in_frameworks:
        values.built_in_version_configs?.[key]?.built_in_frameworks || [],
      is_built_in:
        data.is_built_in &&
        data.backend_source === BackendSourceValueMap.BUILTIN,
      ...backendVersionFields(values.built_in_version_configs?.[key])
    }));

    return {
      ...values,
      backend_name: (values.backend_name || '').replace(/-custom$/, ''),
      default_version: values.default_version || undefined,
      version_configs: versionConfigs,
      built_in_version_configs: builtInVersions
    };
  };

  // built-in backend does not allow to edit default_version
  const initYamlContent = (values: any) => {
    if (builtInRoleBackend) {
      return json2Yaml(routerBackendYamlConfig(values));
    }
    const copyValues = structuredClone(values);
    copyValues.version_configs = _.mapValues(
      copyValues.version_configs || {},
      (v: any) => {
        return _.omit(v, ['built_in_frameworks']);
      }
    );

    if (currentData?.is_built_in) {
      return json2Yaml(_.pick(copyValues, builtInBackendFields));
    }
    return json2Yaml(
      _.pick(copyValues, [...customBackendFields, 'default_version'])
    );
  };

  const changeTab = (value: string) => {
    if (value === activeKey) return;
    if (value === 'yaml') {
      const draft: FormData | undefined = formRef.current?.getDraft();
      if (
        draft &&
        (action === PageAction.EDIT ||
          (draft.backend_name && draft.backend_name !== '-custom') ||
          draft.version_configs?.some(
            (version) => version.version_no || version.image_name
          ))
      ) {
        const versions = toVersionMapping(draft.version_configs);
        const defaultVersion = backendDefaultVersion(
          draft.version_configs,
          draft.default_version,
          currentData?.built_in_version_configs
        );
        const yaml =
          action === PageAction.CREATE
            ? json2Yaml(
                _.pick(
                  {
                    ...draft,
                    version_configs: versions,
                    default_version: defaultVersion
                  },
                  ['backend_name', 'default_version', ...customBackendFields]
                )
              )
            : initYamlContent({
                ...draft,
                version_configs: versions,
                default_version: defaultVersion
              });
        setYamlContent(yaml);
        editorRef.current?.setContent(yaml);
        generatedYaml.current = yaml;
      }
    } else {
      if (
        generatedYaml.current !== undefined &&
        editorRef.current?.getValue() === generatedYaml.current
      ) {
        setActiveKey(value);
        return;
      }
      const content = editorRef.current?.getContent();
      if (!content || !editorRef.current?.validate()) return;
      const yaml = yaml2Json(content);
      const previous = formRef.current?.getDraft();
      const data = initFormContent({
        ..._.omit(previous, [...customBackendFields, 'default_version']),
        backend_name: currentData?.backend_name,
        default_version: currentData?.default_version,
        built_in_version_configs: currentData?.built_in_version_configs,
        ...yaml,
        backend_source: backendSource
      });
      formRef.current?.resetFields();
      setFormContent(data);
      formRef.current?.setFieldsValue(data);
    }
    setActiveKey(value);
  };

  useEffect(() => {
    if (action === PageAction.EDIT && open) {
      const yaml = initYamlContent(currentData || {});
      const formData = initFormContent(currentData || ({} as ListItem));
      if (startWithNewVersion) {
        formData.version_configs.push(newBackendVersion());
      }
      setYamlContent(yaml);
      setFormContent(formData);
      formRef.current?.setFieldsValue?.(formData);
      editorRef.current?.setContent?.(yaml);
    }

    if (!open) {
      generatedYaml.current = undefined;
      formRef.current?.resetFields?.();
      editorRef.current?.setContent?.('');
      setFormContent({} as FormData);
      setYamlContent('');
      setActiveKey('form');
    }
  }, [action, currentData, open, startWithNewVersion]);

  // The modal opens on the form tab, so monaco is not needed yet — but the
  // YAML tab is one click away, and that click would otherwise wait out the
  // whole download. Fetching from here spends the wait on reading the form.
  useEffect(() => {
    if (open) {
      preloadYamlEditor();
    }
  }, [open]);

  const yamlHeight = useMemo(() => {
    if (action !== PageAction.CREATE) {
      return undefined;
    }
    const baseHeight = 260;
    const alertHeight = alertRef.current?.offsetHeight || 0;
    return `calc(100vh - ${baseHeight + alertHeight}px)`;
  }, [action, activeKey]);

  return (
    <GSDrawer
      title={title}
      open={open}
      key={uid}
      onClose={onClose}
      destroyOnHidden={true}
      closeIcon={false}
      mask={{
        closable: false
      }}
      keyboard={false}
      styles={{
        body: {
          padding: '0 0 16px',
          overflowX: 'hidden'
        },
        section: {
          borderRadius: '6px 0 0 6px'
        },
        wrapper: {
          width: 600
        }
      }}
      footer={false}
    >
      <SegmentedHeader>
        <SegmentLine
          theme="light"
          value={activeKey}
          onChange={(value) => changeTab(value as string)}
          options={[
            {
              label: intl.formatMessage({ id: 'backend.mode.form' }),
              value: 'form',
              icon: <IconFont type="icon-edit-content" />
            },
            {
              label: intl.formatMessage({ id: 'backend.mode.yaml' }),
              value: 'yaml',
              icon: <IconFont type="icon-code_block" />
            }
          ]}
          size="middle"
          style={{ width: '100%' }}
        />
      </SegmentedHeader>
      <ColumnWrapper
        maxHeight={'calc(100vh - 140px)'}
        styles={{
          container: {
            paddingBlock: 0
          }
        }}
        footer={
          <>
            {action === PageAction.CREATE && open && (
              <div style={{ marginInline: 24, paddingTop: 8 }} ref={alertRef}>
                <AlertBlockInfo
                  type="warning"
                  contentStyle={{ paddingInline: 0 }}
                  message={intl.formatMessage({
                    id: 'backend.form.add.hint'
                  })}
                ></AlertBlockInfo>
              </div>
            )}
            <ModalFooter
              onCancel={onClose}
              onOk={onOk}
              loading={loading}
              style={ModalFooterStyle}
            ></ModalFooter>
          </>
        }
      >
        <Tabs
          renderTabBar={(agrs, tab) => <></>}
          activeKey={activeKey}
          defaultActiveKey={activeKey}
          items={[
            {
              key: 'form',
              label: intl.formatMessage({ id: 'backend.mode.form' }),
              children: (
                <BackendForm
                  onFinish={onFinish}
                  onFinishFailed={release}
                  action={action}
                  currentData={formContent as ListItem}
                  initialVersionIndex={
                    startWithNewVersion
                      ? formContent.version_configs?.findIndex(
                          (version) => !version.version_no
                        )
                      : undefined
                  }
                  ref={formRef}
                />
              )
            },
            {
              key: 'yaml',
              label: intl.formatMessage({ id: 'backend.mode.yaml' }),
              children: (
                <ImportYAML
                  height={yamlHeight}
                  actionStatus={{
                    action: action,
                    backendSource: backendSource,
                    builtInRouter: builtInRoleBackend
                  }}
                  ref={editorRef}
                  content={yamlContent}
                />
              )
            }
          ]}
        ></Tabs>
      </ColumnWrapper>
    </GSDrawer>
  );
};

export default AddModal;
