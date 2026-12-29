import { PlusOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import { ThemeTag } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Divider, Flex, Switch, Tooltip } from 'antd';
import { createStyles } from 'antd-style';
import React, { useState } from 'react';
import { ChatToolDefinition, PlaygroundToolItem } from '../../config/types';
import CustomToolModal from './custom-tool-modal';

const useStyles = createStyles(({ token, css }) => ({
  sectionTitle: css`
    font-size: ${token.fontSize}px;
    font-weight: 500;
    color: ${token.colorText};
  `,
  helpIcon: css`
    color: ${token.colorTextTertiary};
    font-size: ${token.fontSizeSM}px;
    cursor: help;
  `,
  tagsArea: css`
    transition: opacity 0.2s ease;
  `,
  tagsAreaMuted: css`
    opacity: 0.5;
  `,
  toolTag: css`
    margin-inline-end: 0;
    padding: 3px 8px;
    cursor: pointer;
    font-family: ${token.fontFamilyCode};
    font-size: ${token.fontSizeSM}px;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    max-width: 100%;
    transition:
      border-color 0.2s ease,
      background-color 0.2s ease;

    &:hover {
      border-color: ${token.colorPrimaryBorderHover};
      color: ${token.colorPrimary};
    }
  `,
  toolTagName: css`
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 220px;
  `
}));

export interface ToolsConfigProps {
  tools: PlaygroundToolItem[];
  toolsEnabled: boolean;
  onChange: (next: {
    tools: PlaygroundToolItem[];
    toolsEnabled: boolean;
  }) => void;
}

const ToolsConfig: React.FC<ToolsConfigProps> = ({
  tools,
  toolsEnabled,
  onChange
}) => {
  const intl = useIntl();
  const { styles, cx } = useStyles();
  const [modalState, setModalState] = useState<{
    open: boolean;
    editingTool: PlaygroundToolItem | null;
    enableOnSave: boolean;
  }>({
    open: false,
    editingTool: null,
    enableOnSave: false
  });

  const existingNames = new Set(tools.map((item) => item.name));

  const handleOpenAddModal = (enableOnSave = false) => {
    setModalState({
      open: true,
      editingTool: null,
      enableOnSave
    });
  };

  const handleOpenEditModal = (tool: PlaygroundToolItem) => {
    setModalState({
      open: true,
      editingTool: tool,
      enableOnSave: false
    });
  };

  const handleCloseModal = () => {
    setModalState({
      open: false,
      editingTool: null,
      enableOnSave: false
    });
  };

  const handleToggleMasterSwitch = (checked: boolean) => {
    if (checked && tools.length === 0) {
      handleOpenAddModal(true);
      return;
    }
    onChange({ tools, toolsEnabled: checked });
  };

  const handleDeleteTool = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    const nextTools = tools.filter((item) => item.id !== id);
    onChange({
      tools: nextTools,
      toolsEnabled: nextTools.length === 0 ? false : toolsEnabled
    });
  };

  const handleSaveTool = (
    definition: ChatToolDefinition,
    options: { editingId?: string; isBuiltin: boolean }
  ) => {
    const { editingId, isBuiltin } = options;
    if (editingId) {
      onChange({
        tools: tools.map((item) =>
          item.id === editingId
            ? {
                ...item,
                name: definition.function.name,
                description: definition.function.description,
                definition,
                isBuiltin
              }
            : item
        ),
        toolsEnabled
      });
    } else {
      const newTool: PlaygroundToolItem = {
        id: `tool-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: definition.function.name,
        description: definition.function.description,
        definition,
        isBuiltin
      };
      onChange({
        tools: [...tools, newTool],
        toolsEnabled:
          modalState.enableOnSave || tools.length === 0 ? true : toolsEnabled
      });
    }
    handleCloseModal();
  };

  return (
    <>
      <Divider style={{ marginBlock: 16 }} />
      <Flex vertical gap={10} style={{ marginBottom: 16 }}>
        <Flex justify="space-between" align="center" gap={8}>
          <Flex align="center" gap={6}>
            <span className={styles.sectionTitle}>
              {intl.formatMessage({ id: 'playground.tools.title' })}
            </span>
            <Tooltip
              title={intl.formatMessage({ id: 'playground.tools.tips' })}
            >
              <QuestionCircleOutlined className={styles.helpIcon} />
            </Tooltip>
          </Flex>
          <Flex align="center" gap={6}>
            <Tooltip
              title={intl.formatMessage({
                id: 'playground.tools.modal.addTitle'
              })}
            >
              <Button
                type="text"
                size="small"
                icon={<PlusOutlined />}
                onClick={() => handleOpenAddModal(tools.length === 0)}
              />
            </Tooltip>
            <Switch
              size="small"
              checked={toolsEnabled}
              onChange={handleToggleMasterSwitch}
            />
          </Flex>
        </Flex>

        {tools.length > 0 && (
          <Flex
            wrap="wrap"
            gap={8}
            className={cx(
              styles.tagsArea,
              !toolsEnabled && styles.tagsAreaMuted
            )}
          >
            {tools.map((tool) => (
              <Tooltip
                key={tool.id}
                title={tool.description || tool.name}
                mouseEnterDelay={0.4}
              >
                <ThemeTag
                  closable
                  className={styles.toolTag}
                  onClick={() => handleOpenEditModal(tool)}
                  onClose={(e) => handleDeleteTool(e, tool.id)}
                >
                  <span className={styles.toolTagName}>{tool.name}</span>
                </ThemeTag>
              </Tooltip>
            ))}
          </Flex>
        )}
      </Flex>

      <CustomToolModal
        open={modalState.open}
        editingTool={modalState.editingTool}
        existingNames={existingNames}
        onCancel={handleCloseModal}
        onSave={handleSaveTool}
      />
    </>
  );
};

export default ToolsConfig;
