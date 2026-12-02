import useUserSettings from '@/hooks/use-user-settings';
import { YamlEditor } from '@gpustack/core-ui/yaml-editor';
import { useIntl } from '@umijs/max';
import { Modal, Typography, message } from 'antd';
import React, { useEffect, useState } from 'react';
import { importCustomRecipes } from '../../apis/recipes';

/**
 * A recipe document, from a file or pasted, its configurations added to the
 * custom recipes of their models; the server checks every one before it
 * writes any, and says what it refused in the editor.
 */
const ImportRecipesModal: React.FC<{
  open: boolean;
  onCancel: () => void;
  onImported: () => void;
}> = ({ open, onCancel, onImported }) => {
  const intl = useIntl();
  const { isDarkTheme } = useUserSettings();
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setContent('');
      setError('');
    }
  }, [open]);

  const handleOk = async () => {
    if (!content.trim()) {
      setError(intl.formatMessage({ id: 'models.recipe.manage.import.empty' }));
      return;
    }
    setSubmitting(true);
    try {
      const result = await importCustomRecipes({ content });
      message.success(
        intl.formatMessage(
          { id: 'models.recipe.manage.import.done' },
          { count: result.variants }
        )
      );
      onImported();
    } catch (e: any) {
      setError(e?.response?.data?.message || e?.message || String(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      width={800}
      destroyOnHidden
      title={intl.formatMessage({ id: 'models.button.importYaml' })}
      okText={intl.formatMessage({ id: 'common.button.import' })}
      confirmLoading={submitting}
      onOk={handleOk}
      onCancel={onCancel}
    >
      <Typography.Paragraph type="secondary">
        {intl.formatMessage({ id: 'models.recipe.manage.import.tips' })}
      </Typography.Paragraph>
      <YamlEditor
        value={content}
        height={420}
        validateMessage={error}
        isDarkTheme={isDarkTheme}
        onUpload={(text) => {
          setError('');
          setContent(text);
        }}
        onChange={(value) => {
          setError('');
          setContent(value || '');
        }}
      />
    </Modal>
  );
};

export default ImportRecipesModal;
