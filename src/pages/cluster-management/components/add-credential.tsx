import PluginExtraFields from '@/components/plugin-extra-fields';
import { PageAction } from '@/config';
import { PageActionType } from '@/config/types';
import {
  Input as CInput,
  ModalFooter,
  useAppUtils,
  useSubmitLock
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Form, Modal } from 'antd';
import React, { useEffect } from 'react';
import { isCloudProvider, ProviderType } from '../config';
import { getCloudProviderAdapter } from '../config/cloud-providers';
import {
  CredentialFormData as FormData,
  CredentialListItem as ListItem
} from '../config/types';

const MODAL_FOOTER_STYLE = {
  padding: '8px 0 8px',
  display: 'flex',
  justifyContent: 'flex-end'
};

type AddCredentialProps = {
  title: string;
  action: PageActionType;
  open: boolean;
  onOk: (values: FormData) => Promise<void> | void;
  currentData?: ListItem;
  onCancel: () => void;
  provider: ProviderType;
  /**
   * Show the enterprise organization picker when creating from "All" view.
   * Turn off for inline creation inside the cluster form so it inherits the
   * parent form's organization and never clears its create-scope override on
   * close.
   */
  showOrgScope?: boolean;
  width?: number | string;
};

const AddCredential: React.FC<AddCredentialProps> = ({
  title,
  action,
  open,
  onOk,
  currentData,
  provider,
  onCancel,
  showOrgScope = true,
  width = 520
}) => {
  const [form] = Form.useForm();
  const intl = useIntl();
  const { getRuleMessage } = useAppUtils();
  const { loading, guard, run, release } = useSubmitLock();
  // Shuihua calls its secret an API key, DigitalOcean an access token, and
  // they hand it out on different kinds of page — so both the field label and
  // the hint below it come from the adapter.
  const { tokenDocUrl, secretLabelId } = getCloudProviderAdapter(provider);

  const handleSubmit = () => {
    guard(() => form.submit());
  };

  const handleOk = async (data: FormData) => {
    try {
      await run(() => onOk(data));
    } catch {
      // Keep the modal open on server validation errors so the user can fix
      // their input; the global request handler already toasts the message.
    }
  };

  const handleCancel = () => {
    form.resetFields();
    onCancel();
  };

  useEffect(() => {
    if (!open) {
      form.resetFields();
      return;
    }
    if (currentData) {
      form.setFieldsValue({
        name: currentData.name,
        description: currentData.description
      });
    } else {
      form.resetFields();
    }
  }, [open, currentData, form]);

  return (
    <Modal
      title={title}
      open={open}
      onCancel={handleCancel}
      width={width}
      maskClosable={false}
      keyboard={false}
      destroyOnHidden
      styles={{ header: { marginBottom: 20 } }}
      footer={
        <ModalFooter
          onOk={handleSubmit}
          onCancel={handleCancel}
          loading={loading}
          style={MODAL_FOOTER_STYLE}
        />
      }
    >
      <Form
        form={form}
        onFinish={handleOk}
        onFinishFailed={release}
        preserve={false}
      >
        <Form.Item<FormData>
          name="name"
          rules={[
            {
              required: true,
              message: intl.formatMessage(
                { id: 'common.form.rule.input' },
                {
                  name: intl.formatMessage({ id: 'common.table.name' })
                }
              )
            }
          ]}
        >
          <CInput.Input
            label={intl.formatMessage({ id: 'common.table.name' })}
            required
          />
        </Form.Item>
        {showOrgScope && (
          <PluginExtraFields name="CreateOrgScopeField" context={{ action }} />
        )}
        {isCloudProvider(provider) && (
          <Form.Item<FormData>
            name="secret"
            rules={[
              {
                required: action === PageAction.CREATE,
                message: getRuleMessage('input', secretLabelId)
              }
            ]}
            // Where to get the secret, visible rather than behind the label's
            // `?` tooltip: for a first-time user this link is the first step,
            // and a hint that has to be discovered by hovering an icon is not
            // one. A provider with no documented page shows nothing rather
            // than linking nowhere.
            extra={
              tokenDocUrl ? (
                <span
                  className="font-size-12"
                  dangerouslySetInnerHTML={{
                    __html: intl.formatMessage(
                      { id: 'clusters.credential.signinToCreate' },
                      {
                        link: tokenDocUrl,
                        name: intl.formatMessage({ id: secretLabelId })
                      }
                    )
                  }}
                />
              ) : undefined
            }
          >
            <CInput.Password
              label={intl.formatMessage({
                id: secretLabelId
              })}
              required={action === PageAction.CREATE}
            />
          </Form.Item>
        )}
        <Form.Item<FormData> name="description" rules={[{ required: false }]}>
          <CInput.TextArea
            label={intl.formatMessage({ id: 'common.table.description' })}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default AddCredential;
