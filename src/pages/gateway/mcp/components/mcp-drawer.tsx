import { PageAction } from '@/config';
import { PageActionType } from '@/config/types';
import { FormDrawer, ModalFooter, useSubmitLock } from '@gpustack/core-ui';
import React, { useRef } from 'react';
import { McpFormData, McpServerItem } from '../config/types';
import McpForm, { type McpFormHandle } from './mcp-form';

type McpDrawerProps = {
  title: string;
  action: PageActionType;
  open: boolean;
  currentData?: McpServerItem | null;
  onOk: (values: McpFormData) => void;
  onCancel: () => void;
};

const McpDrawer: React.FC<McpDrawerProps> = ({
  title,
  action,
  open,
  currentData,
  onOk,
  onCancel
}) => {
  const form = useRef<McpFormHandle>(null);
  const { loading, guard, run, release } = useSubmitLock();

  const handleSubmit = () => {
    guard(() => form.current?.submit());
  };

  const handleFinish = async (data: McpFormData) => {
    await run(() => onOk(data));
  };

  return (
    <FormDrawer
      title={title}
      open={open}
      onCancel={onCancel}
      onSubmit={handleSubmit}
      // Create carries the access policy cards and the user transfer beside
      // the connection fields, which need the extra room; edit has neither.
      width={action === PageAction.CREATE ? 760 : 600}
      footer={
        <div style={{ paddingInline: 24, paddingBottom: 8 }}>
          <ModalFooter
            onOk={handleSubmit}
            onCancel={onCancel}
            loading={loading}
            styles={{ wrapper: { paddingTop: 16 } }}
          />
        </div>
      }
    >
      <McpForm
        ref={form}
        action={action}
        currentData={currentData}
        onFinish={handleFinish}
        // A failed validation never reaches onFinish, so the lock taken by
        // Save would otherwise stay engaged and block the next click.
        onFinishFailed={release}
      />
    </FormDrawer>
  );
};

export default McpDrawer;
