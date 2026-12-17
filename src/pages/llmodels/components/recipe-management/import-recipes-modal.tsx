import useUserSettings from '@/hooks/use-user-settings';
import { readResponseError } from '@/utils/download-stream';
import { useSubmitLock } from '@gpustack/core-ui';
import { YamlEditor } from '@gpustack/core-ui/yaml-editor';
import { useIntl } from '@umijs/max';
import { Modal, Typography, message } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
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
  const { guard, run, loading } = useSubmitLock();
  const active = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  const handleOk = async () => {
    if (!content.trim()) {
      setError(intl.formatMessage({ id: 'models.recipe.manage.import.empty' }));
      return;
    }
    guard(() => {
      run(async () => {
        try {
          const result = await importCustomRecipes({ content });
          if (!active.current) return;
          message.success(
            intl.formatMessage(
              { id: 'models.recipe.manage.import.done' },
              { count: result.variants }
            )
          );
          onImported();
        } catch (error: any) {
          const detail = await readResponseError(error);
          if (active.current)
            setError(
              detail ||
                error?.message ||
                intl.formatMessage({ id: 'common.message.fail' })
            );
        }
      });
    });
  };

  return (
    <Modal
      open={open}
      width={800}
      destroyOnHidden
      title={intl.formatMessage({ id: 'models.button.importYaml' })}
      okText={intl.formatMessage({ id: 'common.button.import' })}
      confirmLoading={loading}
      onOk={handleOk}
      onCancel={() => {
        active.current = false;
        onCancel();
      }}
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

// Each opening owns its editor and submit lock, even when a previous upload is pending.
export default function ImportRecipes(
  props: React.ComponentProps<typeof ImportRecipesModal>
) {
  return props.open ? <ImportRecipesModal {...props} /> : null;
}
