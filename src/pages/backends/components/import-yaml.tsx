import { PageAction } from '@/config';
import { PageActionType } from '@/config/types';
import useUserSettings from '@/hooks/use-user-settings';
import { getYamlParseMessages, parseStrictYamlMapping } from '@/utils/yaml';
import { YamlEditor } from '@gpustack/core-ui/yaml-editor';
import { useIntl } from '@umijs/max';
import _ from 'lodash';
import React, {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState
} from 'react';
import { BackendSourceValueMap, yamlTemplate } from '../config';
import {
  backendYamlSchema,
  communityYamlSchema
} from '../config/schema/backend-yaml';
import createSchema from '../config/schema/create.json';
import updateBuiltinSchema from '../config/schema/update-builtin.json';
import udpateCustomSchema from '../config/schema/update-custom.json';
import { parseBackendYamlForForm } from '../config/version-fields';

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

    const validateBackendRules = (jsonData: Record<string, any>) => {
      const existingVersions = _.isPlainObject(jsonData.version_configs)
        ? Object.keys(jsonData.version_configs)
        : [];
      // Check backend version rules
      if (
        (actionStatus.backendSource === BackendSourceValueMap.BUILTIN ||
          actionStatus.backendSource === BackendSourceValueMap.COMMUNITY) &&
        existingVersions.some((version) => !version.endsWith('-custom'))
      ) {
        setError(intl.formatMessage({ id: 'backend.version.no.tips' }));
        return false;
      }

      // Check custom backend name rule
      if (
        actionStatus.backendSource === BackendSourceValueMap.CUSTOM &&
        actionStatus.action === PageAction.CREATE &&
        (typeof jsonData.backend_name !== 'string' ||
          !jsonData.backend_name.endsWith('-custom'))
      ) {
        setError(intl.formatMessage({ id: 'backend.backend.rules.custom' }));
        return false;
      }

      // Check default version exists
      if (
        typeof jsonData.default_version === 'string' &&
        jsonData.default_version &&
        !existingVersions.includes(jsonData.default_version) &&
        actionStatus.backendSource === BackendSourceValueMap.CUSTOM
      ) {
        // the default_version must be in [existingVersions]
        setError(
          intl.formatMessage(
            { id: 'backend.version.default.not.exists' },
            { versions: existingVersions.join(', ') }
          )
        );
        return false;
      }

      return true;
    };

    const validateAndParse = (
      parseFn: (rawContent: string) => Record<string, any>
    ): { rawContent: string; jsonData: Record<string, any> } | null => {
      try {
        const rawContent = editorRef.current?.getValue() ?? fileContent;
        const jsonData = parseFn(rawContent);

        if (!validate()) {
          return null;
        }

        if (!validateBackendRules(jsonData)) {
          return null;
        }

        setError('');
        return { rawContent, jsonData };
      } catch (err) {
        setError((err as Error).message);
        return null;
      }
    };

    const getContent = () => {
      const result = validateAndParse((rawContent) =>
        parseStrictYamlMapping(rawContent, {
          allowEmpty: false,
          messages: getYamlParseMessages(intl)
        })
      );
      return result ? result.rawContent : false;
    };

    const getFormData = () => {
      const result = validateAndParse((rawContent) =>
        parseBackendYamlForForm(rawContent, {
          ...getYamlParseMessages(intl),
          unquotedDate: intl.formatMessage({
            id: 'backend.yaml.error.unquotedDate'
          }),
          numericVersionName: intl.formatMessage({
            id: 'backend.yaml.error.numericVersionName'
          })
        })
      );
      return result ? result.jsonData : null;
    };

    useImperativeHandle(ref, () => ({
      getValue: () => editorRef.current?.getValue?.(),
      getContent: () => {
        return getContent();
      },
      getFormData: () => {
        return getFormData();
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
        onChange={() => {
          if (error) setError('');
        }}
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
