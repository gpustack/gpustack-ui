import { AlertBlockInfo } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Flex } from 'antd';
import React, { useState } from 'react';

/** Room for the whole text of a notice, also on a narrow screen. */
export const NOTICE_HEIGHT = 240;

/** Says that someone else saved first. What was typed stays until reloaded. */
const EditConflictNotice: React.FC<{
  onReload?: () => void | Promise<void>;
}> = ({ onReload }) => {
  const intl = useIntl();
  const [reloading, setReloading] = useState(false);

  const handleReload = async () => {
    if (reloading) return;
    setReloading(true);
    try {
      await onReload?.();
    } catch {
      // The request handler has told already; the notice stays to try again.
    } finally {
      setReloading(false);
    }
  };

  return (
    <AlertBlockInfo
      type="warning"
      ellipsis={false}
      maxHeight={NOTICE_HEIGHT}
      title={intl.formatMessage({ id: 'models.form.update.conflict.title' })}
      message={
        <Flex vertical gap={8} align="flex-start">
          <span>
            {intl.formatMessage({ id: 'models.form.update.conflict.tips' })}
          </span>
          <Button size="small" loading={reloading} onClick={handleReload}>
            {intl.formatMessage({ id: 'models.form.update.conflict.reload' })}
          </Button>
        </Flex>
      }
      style={{ margin: '0 24px 12px' }}
    />
  );
};

export default EditConflictNotice;
