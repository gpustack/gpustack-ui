import { PageActionType } from '@/config/types';
import { FormDrawer, ModalFooter, useSubmitLock } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Alert } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
import { MaasProviderItem as ListItem } from '../config/types';
import { ProviderSubmitPayload } from '../forms/serialize-api-tokens';

import ProviderForm, { CredentialsClearedNotice } from '../forms';

const MODAL_FOOTER_STYLE = {
  padding: '16px 24px 8px',
  display: 'flex',
  justifyContent: 'flex-end'
};

const EMPTY_NOTICE: CredentialsClearedNotice = {
  primary: false,
  fallback: false,
  fallbackCount: 0
};

type AddModalProps = {
  title: string;
  action: PageActionType;
  open: boolean;
  currentData?: ListItem; // Used when action is EDIT
  onOk: (values: ProviderSubmitPayload) => void;
  onCancel: () => void;
};
const AddProvider: React.FC<AddModalProps> = ({
  title,
  action,
  open,
  currentData,
  onOk,
  onCancel
}) => {
  const intl = useIntl();
  const form = useRef<any>(null);
  const { loading, guard, run, release } = useSubmitLock();
  const [credentialsNotice, setCredentialsNotice] =
    useState<CredentialsClearedNotice>(EMPTY_NOTICE);
  const [fallbackAcknowledged, setFallbackAcknowledged] = useState(false);

  useEffect(() => {
    if (!open) {
      setCredentialsNotice(EMPTY_NOTICE);
      setFallbackAcknowledged(false);
    }
  }, [open]);

  // Reset acknowledgement if fallback keys become cleared again after a revert.
  useEffect(() => {
    if (!credentialsNotice.fallback) {
      setFallbackAcknowledged(false);
    }
  }, [credentialsNotice.fallback]);

  const handleSubmit = () => {
    guard(() => form.current?.submit());
  };

  const handleOnFinish = async (data: ProviderSubmitPayload) => {
    console.log('handleOnFinish', data);
    await run(() =>
      onOk({
        ...data
      })
    );
  };

  const handleCancel = () => {
    form.current?.resetFields();
    setCredentialsNotice(EMPTY_NOTICE);
    setFallbackAcknowledged(false);
    onCancel();
  };

  const showFallbackNotice =
    credentialsNotice.fallback && !fallbackAcknowledged;
  const noticeTitle =
    credentialsNotice.primary && showFallbackNotice
      ? intl.formatMessage(
          { id: 'providers.form.tokens.reenterPrimaryAndFallback' },
          { count: credentialsNotice.fallbackCount }
        )
      : credentialsNotice.primary
        ? intl.formatMessage({ id: 'providers.form.tokens.reenterRequired' })
        : showFallbackNotice
          ? intl.formatMessage(
              { id: 'providers.form.tokens.fallbackWillBeRemoved' },
              { count: credentialsNotice.fallbackCount }
            )
          : null;
  const fallbackOnlyClosable =
    !credentialsNotice.primary && showFallbackNotice
      ? {
          onClose: () => setFallbackAcknowledged(true)
        }
      : false;

  return (
    <FormDrawer
      title={title}
      open={open}
      onCancel={handleCancel}
      onSubmit={handleSubmit}
      width={600}
      loading={loading}
      footer={
        <>
          {noticeTitle && (
            <div style={{ paddingInline: 24, paddingTop: 8 }}>
              <Alert
                type="info"
                showIcon
                closable={fallbackOnlyClosable}
                title={noticeTitle}
              />
            </div>
          )}
          <ModalFooter
            onCancel={handleCancel}
            onOk={handleSubmit}
            loading={loading}
            style={MODAL_FOOTER_STYLE}
          />
        </>
      }
    >
      <ProviderForm
        ref={form}
        action={action}
        currentData={currentData}
        onFinish={handleOnFinish}
        onFinishFailed={release}
        onCredentialsClearedNoticeChange={setCredentialsNotice}
      />
    </FormDrawer>
  );
};

export default AddProvider;
