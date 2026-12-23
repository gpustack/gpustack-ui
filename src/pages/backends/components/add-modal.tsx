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
  yaml2Json,
  yamlTemplate
} from '../config';
import { FormData, ListItem, VersionConfigs } from '../config/types';
import {
  backendDefaultVersion,
  backendVersionFields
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
  const { action, currentData, onClose, onSubmit, onSubmitYaml, open, title } =
    props;
  const uid = useId();
  const formRef = useRef<any>(null);
  const editorRef = useRef<any>(null);
  const generatedYaml = useRef<string>();
  const intl = useIntl();
  const [activeKey, setActiveKey] = useState<string>('form');
  const [syncedYamlContent, setSyncedYamlContent] = useState<string | null>(
    null
  );
  const [syncedFormData, setSyncedFormData] = useState<FormData | null>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const { loading, guard, run, release } = useSubmitLock();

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
      data.version_configs = Object.entries<VersionConfigs>(
        data.version_configs || {}
      ).reduce((acc, [key, value]) => {
        const version = key.replace(/-custom$/, '');
        acc[version] = { ...value, backend_source: data.backend_source };
        return acc;
      }, {} as any);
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

  const initFormContent = (data: ListItem) => {
    const values: any = genertateCurrentVersionData(data);

    // custom versions
    const versionConfigs = Object.keys(values.version_configs || {}).map(
      (key: string) => ({
        version_no: key,
        is_default: showVersionCustomSuffix
          ? `${key}-custom` === values.default_version
          : key === values.default_version,
        ...backendVersionFields(values.version_configs?.[key])
      })
    );

    // built-in versions
    const builtInVersions = Object.fromEntries(
      Object.keys(values.built_in_version_configs || {}).map((key) => [
        key,
        {
          version_no: key,
          is_default: key === values.default_version,
          built_in_frameworks:
            values.built_in_version_configs?.[key]?.built_in_frameworks || [],
          is_built_in:
            data.is_built_in &&
            data.backend_source === BackendSourceValueMap.BUILTIN,
          ...backendVersionFields(values.built_in_version_configs?.[key])
        }
      ])
    );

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
    const copyValues = structuredClone(values);
    copyValues.version_configs = _.mapValues(
      copyValues.version_configs || {},
      (v: any) => {
        return _.omit(v, ['built_in_frameworks']);
      }
    );

    if (
      currentData?.is_built_in ||
      backendSource === BackendSourceValueMap.BUILTIN
    ) {
      return json2Yaml(_.pick(copyValues, builtInBackendFields));
    }
    return json2Yaml(
      _.pick(copyValues, [...customBackendFields, 'default_version'])
    );
  };

  const initialFormData = useMemo<FormData>(
    () =>
      open && action === PageAction.EDIT && currentData
        ? initFormContent(currentData)
        : ({} as FormData),
    [open, action, currentData]
  );

  const initialYaml = useMemo<string>(
    () =>
      open && action === PageAction.EDIT && currentData
        ? initYamlContent(currentData)
        : '',
    [open, action, currentData]
  );

  const formContent = syncedFormData ?? initialFormData;
  const yamlContent = syncedYamlContent ?? initialYaml;

  const getPreservedBuiltInFields = (draft: FormData) => {
    if (
      action !== PageAction.EDIT ||
      backendSource !== BackendSourceValueMap.BUILTIN
    ) {
      return {};
    }
    const preserved: Partial<FormData> = {};
    for (const key of [
      'default_entrypoint',
      'health_check_path',
      'default_run_command'
    ] as const) {
      if (draft[key] === undefined) {
        const value =
          formContent[key] !== undefined
            ? formContent[key]
            : currentData?.[key];
        if (value !== undefined) {
          preserved[key] = value;
        }
      }
    }
    return preserved;
  };

  const onFinish = async (values: FormData) => {
    const defaultVersion = backendDefaultVersion(
      values.version_configs,
      values.default_version,
      currentData?.built_in_version_configs
    );
    const preservedBuiltInFields = getPreservedBuiltInFields(values);

    await run(() =>
      onSubmit({
        ...values,
        ...preservedBuiltInFields,
        // Community backends have no family selector to submit YAML edits.
        ...(backendSource === BackendSourceValueMap.COMMUNITY &&
          formContent.backend_family !== currentData?.backend_family && {
            backend_family: formContent.backend_family
          }),
        parameter_format: values.parameter_format || null,
        default_version: defaultVersion,
        // @ts-ignore
        version_configs: toVersionMapping(values.version_configs)
      })
    );
  };

  const changeTab = (value: string) => {
    if (value === activeKey) return;
    if (value === 'yaml') {
      const draft: FormData | undefined = formRef.current?.getDraft();
      if (
        draft &&
        (action === PageAction.EDIT ||
          draft.backend_family != null ||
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
                ...getPreservedBuiltInFields(draft),
                version_configs: versions,
                default_version: defaultVersion
              });
        setSyncedYamlContent(yaml);
        editorRef.current?.setContent(yaml);
        generatedYaml.current = yaml;
      } else if (
        draft?.backend_family === null &&
        generatedYaml.current !== undefined
      ) {
        // Clearing the only choice in a new draft also clears its generated
        // YAML. A hand-edited document has no generated snapshot to replace.
        setSyncedYamlContent(null);
        editorRef.current?.setContent(yamlTemplate);
        generatedYaml.current = yamlTemplate;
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
      const clearedOptionalFields = Object.fromEntries(
        [...customBackendFields, 'default_version'].map((field) => [
          field,
          undefined
        ])
      );
      const data = {
        ...clearedOptionalFields,
        ...initFormContent({
          ..._.omit(previous, [...customBackendFields, 'default_version']),
          ...(backendSource === BackendSourceValueMap.BUILTIN
            ? { default_version: currentData?.default_version }
            : {}),
          built_in_version_configs: currentData?.built_in_version_configs,
          // The update API keeps an omitted family and clears an explicit null.
          backend_family: currentData?.backend_family,
          ...yaml,
          backend_name:
            action === PageAction.EDIT
              ? currentData?.backend_name
              : yaml.backend_name,
          backend_source: backendSource
        })
      };
      generatedYaml.current = undefined;
      setSyncedFormData(data);
      formRef.current?.setFieldsValue(data);
    }
    setActiveKey(value);
  };

  useEffect(() => {
    if (!open) {
      generatedYaml.current = undefined;
      setSyncedFormData(null);
      setSyncedYamlContent(null);
      setActiveKey('form');
    }
  }, [open]);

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
    const baseHeight = 276;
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
        wrapper: {
          width: 600
        }
      }}
      footer={false}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          minHeight: 0
        }}
      >
        <SegmentedHeader style={{ flexShrink: 0 }}>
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
          styles={{
            wrapper: {
              flex: 1,
              minHeight: 0,
              height: 'auto'
            },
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
                      backendSource: backendSource
                    }}
                    ref={editorRef}
                    content={yamlContent}
                  />
                )
              }
            ]}
          ></Tabs>
        </ColumnWrapper>
      </div>
    </GSDrawer>
  );
};

export default AddModal;
