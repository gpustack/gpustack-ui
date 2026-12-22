import useUserSettings from '@/hooks/use-user-settings';
import { BaseSelect, IconFont, ModalFooter } from '@gpustack/core-ui';
import { JsonEditor } from '@gpustack/core-ui/json-editor';
import { useIntl } from '@umijs/max';
import { Alert, Button, Flex, Modal, Typography } from 'antd';
import { createStyles } from 'antd-style';
import React, { useEffect, useState } from 'react';
import {
  CUSTOM_TOOL_JSON_SCHEMA,
  EXAMPLE_TOOL_TEMPLATES,
  NEW_TOOL_TEMPLATE,
  formatJsonStrict,
  isBuiltinToolSchemaCompatible,
  parseCustomToolJson
} from '../../config/tools';
import { ChatToolDefinition, PlaygroundToolItem } from '../../config/types';

const CUSTOM_TOOL_EDITOR_PATH = 'playground-chat-custom-tool.json';

const useStyles = createStyles(({ token, css }) => ({
  hint: css`
    color: ${token.colorTextSecondary};
    font-size: 14px;
    line-height: 22px;
  `,
  editorPanel: css`
    border: 1px solid ${token.colorBorder};
    border-radius: 6px;
    overflow: hidden;
  `,
  editorHeader: css`
    min-height: 44px;
    padding: 6px ${token.paddingSM}px;
    border-bottom: 1px solid ${token.colorBorderSecondary};
    background-color: ${token.colorFillQuaternary};

    .ant-btn .ant-btn-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 1;
    }
  `,
  editorTitle: css`
    margin: 0;
    font-size: 14px;
    line-height: 24px;
    font-weight: 500;
    color: ${token.colorText};
    white-space: nowrap;
  `,
  editorBody: css`
    height: 360px;
    min-height: 0;
    overflow: hidden;
  `,
  exampleSelect: css`
    width: 180px;
  `
}));

interface CustomToolModalProps {
  open: boolean;
  editingTool?: PlaygroundToolItem | null;
  existingNames: Set<string>;
  onCancel: () => void;
  onSave: (
    definition: ChatToolDefinition,
    options: { editingId?: string; isBuiltin: boolean }
  ) => void;
}

const CustomToolModal: React.FC<CustomToolModalProps> = ({
  open,
  editingTool,
  existingNames,
  onCancel,
  onSave
}) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const { isDarkTheme } = useUserSettings();
  const [rawJson, setRawJson] = useState('');
  const [selectedExample, setSelectedExample] = useState<string | undefined>(
    undefined
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingTool) {
      setRawJson(JSON.stringify(editingTool.definition.function, null, 2));
      const matched = editingTool.isBuiltin
        ? EXAMPLE_TOOL_TEMPLATES.find((item) => item.name === editingTool.name)
        : undefined;
      setSelectedExample(matched?.key);
    } else {
      setRawJson(JSON.stringify(NEW_TOOL_TEMPLATE, null, 2));
      setSelectedExample(undefined);
    }
    setErrorMessage(null);
  }, [open, editingTool]);

  const handleSelectExample = (key: string) => {
    const example = EXAMPLE_TOOL_TEMPLATES.find((item) => item.key === key);
    if (!example) return;
    setSelectedExample(key);
    setRawJson(JSON.stringify(example.schema, null, 2));
    setErrorMessage(null);
  };

  const handleFormat = () => {
    try {
      const formatted = formatJsonStrict(rawJson, 2);
      setRawJson(formatted);
      setErrorMessage(null);
    } catch (err: any) {
      setErrorMessage(
        intl.formatMessage(
          { id: 'playground.tools.error.invalidJson' },
          { message: err?.message || 'Invalid JSON' }
        )
      );
    }
  };

  const handleOk = () => {
    const otherNames = new Set(existingNames);
    if (editingTool?.name) {
      otherNames.delete(editingTool.name);
    }

    const parsed = parseCustomToolJson(rawJson, otherNames);
    if (!parsed.ok) {
      setErrorMessage(
        intl.formatMessage({ id: parsed.errorKey }, parsed.errorParams)
      );
      return;
    }

    const isBuiltin = isBuiltinToolSchemaCompatible(
      selectedExample,
      parsed.definition
    );

    setErrorMessage(null);
    onSave(parsed.definition, { editingId: editingTool?.id, isBuiltin });
  };

  const exampleOptions = EXAMPLE_TOOL_TEMPLATES.map((item) => ({
    label: item.name,
    value: item.key
  }));

  const modalTitle = editingTool
    ? intl.formatMessage({ id: 'playground.tools.modal.editTitle' })
    : intl.formatMessage({ id: 'playground.tools.modal.addTitle' });

  return (
    <Modal
      title={modalTitle}
      open={open}
      onCancel={onCancel}
      width={660}
      maskClosable={false}
      destroyOnHidden
      styles={{ header: { marginBottom: 16 } }}
      footer={
        <ModalFooter
          okText={intl.formatMessage({
            id: editingTool ? 'common.button.save' : 'common.button.add'
          })}
          onOk={handleOk}
          onCancel={onCancel}
          style={{
            padding: '8px 0 0',
            display: 'flex',
            justifyContent: 'flex-end'
          }}
        />
      }
    >
      <Flex vertical gap={12}>
        <Typography.Text className={styles.hint}>
          {intl.formatMessage({ id: 'playground.tools.modal.customHint' })}
        </Typography.Text>

        {errorMessage && <Alert type="error" showIcon message={errorMessage} />}

        <Flex vertical className={styles.editorPanel}>
          <Flex
            justify="space-between"
            align="center"
            gap={8}
            className={styles.editorHeader}
          >
            <h3 className={styles.editorTitle}>
              {intl.formatMessage({ id: 'playground.tools.definition' })}
            </h3>
            <Flex align="center" gap={8}>
              <BaseSelect
                size="middle"
                className={styles.exampleSelect}
                placeholder={intl.formatMessage({
                  id: 'playground.tools.examples'
                })}
                value={selectedExample}
                options={exampleOptions}
                onChange={(val) => handleSelectExample(val as string)}
              />
              <Button
                size="middle"
                icon={<IconFont type="icon-object" />}
                onClick={handleFormat}
              >
                {intl.formatMessage({
                  id: 'playground.decision.questions.format'
                })}
              </Button>
            </Flex>
          </Flex>
          <div className={styles.editorBody}>
            <JsonEditor
              isDarkTheme={isDarkTheme}
              path={CUSTOM_TOOL_EDITOR_PATH}
              schema={CUSTOM_TOOL_JSON_SCHEMA}
              value={rawJson}
              onChange={(value) => {
                setRawJson(value ?? '');
                if (errorMessage) {
                  setErrorMessage(null);
                }
              }}
              height="100%"
            />
          </div>
        </Flex>
      </Flex>
    </Modal>
  );
};

export default CustomToolModal;
