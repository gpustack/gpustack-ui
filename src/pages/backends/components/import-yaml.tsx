import { PageAction } from '@/config';
import { PageActionType } from '@/config/types';
import useUserSettings from '@/hooks/use-user-settings';
import { YamlEditor } from '@gpustack/core-ui/yaml-editor';
import { useIntl } from '@umijs/max';
import React, {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState
} from 'react';
import { BackendSourceValueMap, yaml2Json, yamlTemplate } from '../config';
import {
  backendYamlSchema,
  communityYamlSchema
} from '../config/schema/backend-yaml';
import createSchema from '../config/schema/create.json';
import updateBuiltinSchema from '../config/schema/update-builtin.json';
import udpateCustomSchema from '../config/schema/update-custom.json';

const builtinSchema = backendYamlSchema(updateBuiltinSchema);
const customSchema = backendYamlSchema(udpateCustomSchema);
const schemas = {
  create: backendYamlSchema(createSchema),
  builtin: builtinSchema,
  community: communityYamlSchema(customSchema, builtinSchema),
  custom: customSchema
};

interface ImportYAMLProps {
  ref?: any;
  actionStatus: {
    action: PageActionType;
    backendSource: string;
  };
  height?: string | number;
  content?: string;
  onSubmit?: (content: string) => void;
}

const ImportYAML: React.FC<ImportYAMLProps> = forwardRef(
  ({ actionStatus, content = '', height }, ref) => {
    const intl = useIntl();
    const { isDarkTheme } = useUserSettings();
    const editorRef = useRef<any>(null);
    const [fileContent, setFileContent] = useState<string>(
      content || (actionStatus.action === PageAction.CREATE ? yamlTemplate : '')
    );
    const [error, setError] = useState<string>('');

    const setContent = (val: string) => {
      setFileContent(val);
      editorRef.current?.setValue?.(val);
    };

    const validate = () => {
      const markers = editorRef.current?.validate();
      if (markers && markers.length > 0) {
        setError(markers[0].message);
      } else if (markers && markers.length === 0) {
        setError('');
      }
      return !!markers && markers.length === 0;
    };

    const getContent = () => {
      try {
        const content = editorRef.current?.getValue();
        if (!validate()) {
          return false;
        }

        const jsonData = yaml2Json(content);
        if (!Object.keys(jsonData).length) {
          return false;
        }
        const exsistingVersions = Object.keys(jsonData.version_configs || {});
        // Check backend version rules
        if (
          (actionStatus.backendSource === BackendSourceValueMap.BUILTIN ||
            actionStatus.backendSource === BackendSourceValueMap.COMMUNITY) &&
          exsistingVersions.some((version) => !version.endsWith('-custom'))
        ) {
          setError(intl.formatMessage({ id: 'backend.version.no.tips' }));
          return false;
        }

        // Check custom backend name rule
        if (
          actionStatus.backendSource === BackendSourceValueMap.CUSTOM &&
          actionStatus.action === PageAction.CREATE &&
          !jsonData.backend_name?.endsWith('-custom')
        ) {
          setError(intl.formatMessage({ id: 'backend.backend.rules.custom' }));
          return false;
        }

        // Check default version exists
        if (
          jsonData.default_version &&
          !exsistingVersions.includes(jsonData.default_version) &&
          actionStatus.backendSource === BackendSourceValueMap.CUSTOM
        ) {
          // the default_version must be in [existingVersions]
          setError(
            intl.formatMessage(
              { id: 'backend.version.default.not.exists' },
              { versions: exsistingVersions.join(', ') }
            )
          );
          return false;
        }

        setError('');

        return content;
      } catch (error) {
        setError((error as Error).message);
        return false;
      }
    };

    useImperativeHandle(ref, () => ({
      getValue: () => editorRef.current?.getValue?.(),
      getContent: () => {
        return getContent();
      },
      setContent: setContent,
      validate() {
        return validate();
      }
    }));

    return (
      <YamlEditor
        ref={editorRef}
        value={fileContent}
        height={height || 'calc(100vh - 260px)'}
        validateMessage={error}
        onUpload={(content) => {
          setError('');
          setContent(content);
        }}
        isDarkTheme={isDarkTheme}
        schema={
          actionStatus.action === PageAction.CREATE
            ? schemas.create
            : actionStatus.backendSource === BackendSourceValueMap.BUILTIN
              ? schemas.builtin
              : actionStatus.backendSource === BackendSourceValueMap.COMMUNITY
                ? schemas.community
                : schemas.custom
        }
      ></YamlEditor>
    );
  }
);

export default ImportYAML;
