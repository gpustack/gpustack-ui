import { PageAction } from '@/config';
import { PageActionType } from '@/config/types';
import type { RequestPriorityClassItem } from '@/hooks/use-request-priority-classes';
import {
  AlertBlockInfo,
  Input as CInput,
  ColumnWrapper,
  CopyButton,
  GSDrawer,
  ModalFooter,
  useSubmitLock
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Form, Tag } from 'antd';
import dayjs from 'dayjs';
import _ from 'lodash';
import { useEffect, useRef, useState } from 'react';
import { createApisKey, updateApisKey } from '../../apis';
import { expirationOptions } from '../../config';
import { FormData, ListItem } from '../../config/types';
import APIKeyForm from './form';
import {
  buildPermissionSubmitFields,
  normalizeEditScopeState
} from './scope-utils';

const ModalFooterStyle = {
  padding: '16px 24px 8px',
  display: 'flex',
  justifyContent: 'flex-end'
};

type AddModalProps = {
  title: string;
  action: PageActionType;
  open: boolean;
  currentData?: Partial<ListItem> | null;
  // The request priority classes and the key owner's grant, both read by
  // the page that opens the drawer; see `APIKeyForm`.
  priorityClasses: RequestPriorityClassItem[];
  owner?: {
    request_priority_policy?: string | null;
    request_priority?: number | null;
  } | null;
  onOk: () => void;
  onCancel: () => void;
};

const AddModal: React.FC<AddModalProps> = ({
  title,
  action,
  open,
  currentData,
  priorityClasses,
  owner,
  onOk,
  onCancel
}) => {
  const [form] = Form.useForm();
  const intl = useIntl();
  const [showKey, setShowKey] = useState(false);
  const [apikeyValue, setAPIKeyValue] = useState('');
  const { loading, guard, run, release } = useSubmitLock();
  const [isChanged, setIsChanged] = useState(false);
  const cacheFormRef = useRef<{
    allowed_type: string;
    allowed_model_names: string[];
  }>({} as any);

  const getExpireValue = (val: number | null) => {
    const expires_in = val;
    if (expires_in === -1) {
      return 0;
    }
    const selected = expirationOptions.find(
      (item) => expires_in === item.value
    );

    const d1 = dayjs().add(
      selected?.value as number,
      `${selected?.type}` as never
    );
    const d2 = dayjs();
    const res = d1.diff(d2, 'second');
    return res;
  };

  // 7d, 1m, 6m, -1
  const parseExpireValue = (data: ListItem) => {
    const createdAt = dayjs(data.created_at);
    const expiresAt = dayjs(data.expires_at);

    if (!data.expires_at) {
      return -1;
    }

    const diffInDays = expiresAt.diff(createdAt, 'day');

    if (diffInDays < 10) {
      return 7;
    }

    if (diffInDays < 60) {
      return 1;
    }

    return 6;
  };

  const createAPIKey = async (data: FormData) => {
    const params = {
      ...data,
      expires_in: getExpireValue(data.expires_in)
    };
    const res = await createApisKey({ data: params });
    onOk();
    // if custom value
    if (data.custom) {
      onCancel();
      return;
    }

    setAPIKeyValue(res.value);
    setShowKey(true);
  };

  const updateAPIKey = async (data: Partial<FormData>) => {
    await updateApisKey(currentData?.id as number, { data });
    onOk();
    onCancel();
  };

  const handleOnOk = async (formdata: FormData) => {
    await run(async () => {
      try {
        // The class is written only when it was changed. The server writes
        // only the fields the client set, so an edit that leaves it alone --
        // the selector not even on the form under a fixed policy, or a
        // stored class the owner has since been lowered below -- sends
        // nothing, and the stored class stands. Changed, the new one goes;
        // cleared, ``null`` goes on purpose.
        const classUnchanged =
          action === PageAction.EDIT &&
          (!('request_priority_class_id' in formdata) ||
            (formdata.request_priority_class_id ?? null) ===
              (currentData?.request_priority_class_id ?? null));
        const allFormValues = form.getFieldsValue(true);
        const permissionFields = buildPermissionSubmitFields({
          isEdit: action === PageAction.EDIT,
          storedScope: currentData?.scope,
          storedAllowedModelNames: currentData?.allowed_model_names,
          currentScope: formdata.scope ?? allFormValues.scope,
          currentAllowedType:
            formdata.allowed_type ?? allFormValues.allowed_type,
          currentAllowedModelNames:
            formdata.allowed_model_names ?? allFormValues.allowed_model_names
        });
        const data = _.omit(
          {
            ..._.omit(formdata, [
              'allowed_type',
              'scope',
              'allowed_model_names'
            ]),
            request_priority_class_id:
              formdata.request_priority_class_id ?? null,
            ...permissionFields
          },
          classUnchanged ? ['request_priority_class_id'] : []
        );
        if (action === PageAction.CREATE) {
          await createAPIKey(data as FormData);
        } else if (action === PageAction.EDIT && currentData?.id) {
          await updateAPIKey({
            ..._.omit(data, ['expires_in'])
          });
        }
      } catch (error) {
        // handled in interceptor
      }
    });
  };

  const handleSumit = () => {
    guard(() => form.submit());
  };

  const handleDone = () => {
    onCancel();
  };

  const handleAfterOpenChange = (isOpen: boolean) => {
    setShowKey(false);
  };

  const customEqual = (objValue: any, othValue: any) => {
    if (_.isArray(objValue) && _.isArray(othValue)) {
      return _.isEmpty(_.xor(objValue, othValue));
    }
    return undefined;
  };

  const handleOnValuesChange = async (changedValues: any, allValues: any) => {
    const initialValues = cacheFormRef.current;
    await new Promise((resolve) => {
      setTimeout(resolve, 100);
    });
    if (
      _.isEqualWith(
        initialValues,
        _.pick(allValues, Object.keys(initialValues)),
        customEqual
      )
    ) {
      setIsChanged(false);
    } else {
      setIsChanged(true);
    }
  };

  const initValues = () => {
    if (action === PageAction.CREATE && open) {
      form.setFieldsValue({
        expires_in: 1
      });
    }
    if (action === PageAction.EDIT && currentData && open) {
      parseExpireValue(currentData as ListItem);
      const normalizedScopeState = normalizeEditScopeState(
        currentData.scope,
        currentData.allowed_model_names
      );
      form.setFieldsValue({
        name: currentData.name,
        description: currentData.description,
        scope: normalizedScopeState.scope,
        allowed_type: normalizedScopeState.allowed_type,
        expires_in: parseExpireValue(currentData as ListItem),
        allowed_model_names: normalizedScopeState.allowed_model_names,
        request_priority_class_id: currentData.request_priority_class_id ?? null
      });
      cacheFormRef.current = {
        allowed_type: normalizedScopeState.allowed_type,
        allowed_model_names: normalizedScopeState.allowed_model_names
      };
      setIsChanged(false);
      return;
    }

    cacheFormRef.current = {
      allowed_type: form.getFieldValue('allowed_type'),
      allowed_model_names: form.getFieldValue('allowed_model_names')
    };
  };

  useEffect(() => {
    if (!open) {
      setIsChanged(false);
      cacheFormRef.current = {} as any;
    } else {
      initValues();
    }
  }, [open]);

  return (
    <GSDrawer
      title={
        !showKey ? title : intl.formatMessage({ id: 'apikeys.title.save' })
      }
      open={open}
      onClose={onCancel}
      afterOpenChange={handleAfterOpenChange}
      destroyOnHidden={true}
      closeIcon={false}
      mask={{
        closable: false
      }}
      keyboard={false}
      styles={{
        wrapper: { width: 600 }
      }}
      footer={false}
    >
      <ColumnWrapper
        styles={{
          container: { paddingBlock: 0 }
        }}
        footer={
          !showKey ? (
            <>
              {isChanged && (
                <div style={{ marginInline: 24, paddingTop: 8 }}>
                  <AlertBlockInfo
                    type="warning"
                    contentStyle={{ paddingInline: 0 }}
                    message={intl.formatMessage({
                      id: 'models.button.accessSettings.tips'
                    })}
                  ></AlertBlockInfo>
                </div>
              )}
              <ModalFooter
                onOk={handleSumit}
                onCancel={onCancel}
                loading={loading}
                style={ModalFooterStyle}
              ></ModalFooter>
            </>
          ) : (
            <>
              <ModalFooter
                onOk={handleDone}
                onCancel={onCancel}
                loading={loading}
                okText={intl.formatMessage({ id: 'common.button.done' })}
                showCancelBtn={false}
                style={ModalFooterStyle}
              ></ModalFooter>
            </>
          )
        }
      >
        <Form
          name="addAPIKey"
          form={form}
          onFinish={handleOnOk}
          onFinishFailed={release}
          preserve={false}
          initialValues={{
            allowed_type: 'all',
            scope: ['inference'],
            allowed_model_names: []
          }}
        >
          {!showKey && (
            <APIKeyForm
              action={action}
              currentData={currentData}
              priorityClasses={priorityClasses}
              owner={owner}
              onValuesChange={handleOnValuesChange}
            ></APIKeyForm>
          )}
          {showKey && action === PageAction.CREATE && (
            <Form.Item>
              <div>
                <Tag
                  variant="filled"
                  color="error"
                  style={{
                    padding: '6px 8px',
                    marginBottom: 16,
                    width: '100%'
                  }}
                >
                  {intl.formatMessage({ id: 'apikeys.table.save.tips' })}
                </Tag>
              </div>
              <CInput.Input
                label={intl.formatMessage({ id: 'apikeys.form.apikey' })}
                value={apikeyValue}
                addAfter={
                  <CopyButton
                    text={apikeyValue}
                    shape="default"
                    size="middle"
                    type="text"
                  ></CopyButton>
                }
              ></CInput.Input>
            </Form.Item>
          )}
        </Form>
      </ColumnWrapper>
    </GSDrawer>
  );
};

export default AddModal;
