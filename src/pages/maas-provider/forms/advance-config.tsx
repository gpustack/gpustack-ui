import { PageActionType } from '@/config/types';
import useUserSettings from '@/hooks/use-user-settings';
import useYamlMappingEditor from '@/hooks/use-yaml-mapping-editor';
import { Input as CInput, IconFont } from '@gpustack/core-ui';
import { YamlEditor } from '@gpustack/core-ui/yaml-editor';
import { useIntl } from '@umijs/max';
import { Button, Form } from 'antd';
import React, { forwardRef, useImperativeHandle } from 'react';
import { referLinkEn, referLinkZh } from '../config';
import APIKeys from './api-keys';
import ProxyConfig from './proxy-config';

const AdvanceConfig: React.FC<{
  action: PageActionType;
  initialContent?: string;
  ref?: any;
}> = forwardRef(({ action, initialContent = '' }, ref) => {
  const { isDarkTheme } = useUserSettings();
  const form = Form.useFormInstance();
  const intl = useIntl();
  const yamlEditor = useYamlMappingEditor({ seedValue: initialContent });

  const referLink = intl.locale === 'zh-CN' ? referLinkZh : referLinkEn;

  useImperativeHandle(ref, () => ({
    getYamlValue: yamlEditor.getValue,
    setYamlValue: yamlEditor.setValue,
    getCustomConfig: yamlEditor.parse
  }));

  return (
    <>
      <div data-field="advanceConfig"></div>
      <APIKeys></APIKeys>
      <ProxyConfig></ProxyConfig>
      <Form.Item
        hidden
        name="custom_config"
        rules={[
          {
            required: false,
            message: ''
          }
        ]}
      >
        <CInput.TextArea required={false} trim={false}></CInput.TextArea>
      </Form.Item>
      <YamlEditor
        {...yamlEditor.editorProps}
        isDarkTheme={isDarkTheme}
        title={
          <span className="flex-center">
            <span>{`${intl.formatMessage({ id: 'providers.form.customConfig' })} (YAML)`}</span>
            <Button size="small" type="link" target="_blank" href={referLink}>
              {intl.formatMessage({ id: 'playground.audio.enablemic.doc' })}{' '}
              <IconFont
                type="icon-external-link"
                className="font-size-14"
              ></IconFont>
            </Button>
          </span>
        }
        height={300}
      ></YamlEditor>
    </>
  );
});

export default AdvanceConfig;
