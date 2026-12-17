import PluginExtraFields from '@/components/plugin-extra-fields';
import { PageAction } from '@/config';
import { PageActionType } from '@/config/types';
import {
  formatPriorityClassName,
  selectableRequestPriorityClasses,
  useRequestPriorityClasses
} from '@/hooks/use-request-priority-classes';
import {
  Input as CInput,
  Password,
  Select as SealSelect
} from '@gpustack/core-ui';
import { useIntl, useModel } from '@umijs/max';
import { Form, Select } from 'antd';
import React, { useMemo } from 'react';
import { expirationOptions } from '../../config';
import { FormData, ListItem } from '../../config/types';
import AllowModelsForm from './allow-models';

const APIKeyForm: React.FC<{
  action: PageActionType;
  currentData?: Partial<ListItem> | null;
  onValuesChange?: (changedValues: any, allValues: any) => void;
}> = ({ action, currentData, onValuesChange }) => {
  const intl = useIntl();
  const keyType = Form.useWatch('key_type') as FormData['key_type'];
  // What the caller may name for their own key; nothing, and no field,
  // under a fixed policy or without a class.
  const { initialState } = useModel('@@initialState') || {};
  const currentUser = initialState?.currentUser as Global.UserInfo | undefined;
  const { classes } = useRequestPriorityClasses();
  const priorityOptions = useMemo(
    () => selectableRequestPriorityClasses(classes, currentUser),
    [classes, currentUser]
  );

  return (
    <>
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
          trim
          disabled={action === PageAction.EDIT}
          label={intl.formatMessage({ id: 'common.table.name' })}
          required
        ></CInput.Input>
      </Form.Item>

      <PluginExtraFields
        name="CreateOrgScopeField"
        context={{
          action,
          allowPersonal: true,
          allowGlobal: true,
          globalLabelId: 'scope.global'
        }}
      />

      <Form.Item<FormData>
        name="expires_in"
        rules={[
          {
            required: true,
            message: intl.formatMessage(
              { id: 'common.form.rule.select' },
              {
                name: intl.formatMessage({
                  id: 'apikeys.form.expiretime'
                })
              }
            )
          }
        ]}
      >
        <SealSelect
          disabled={action === PageAction.EDIT}
          options={expirationOptions}
          label={intl.formatMessage({ id: 'apikeys.form.expiretime' })}
          required
        ></SealSelect>
      </Form.Item>
      {/* The class the key runs as, within what the caller's own policy
          allows; the server decides, and an empty choice inherits. */}
      {priorityOptions.length > 0 && (
        <Form.Item<FormData> name="request_priority_class_id">
          <SealSelect
            allowClear
            optionLabelProp="label"
            label={intl.formatMessage({
              id: 'apikeys.form.requestPriorityClass'
            })}
            description={intl.formatMessage({
              id: 'apikeys.form.requestPriorityClass.description'
            })}
          >
            {priorityOptions.map((cls) => (
              <Select.Option
                value={cls.id}
                key={cls.id}
                label={`${formatPriorityClassName(cls.name)} (${cls.value})`}
              >
                {formatPriorityClassName(cls.name)} ({cls.value})
              </Select.Option>
            ))}
          </SealSelect>
        </Form.Item>
      )}
      <Form.Item<FormData> name="description" rules={[{ required: false }]}>
        <CInput.TextArea
          scaleSize={true}
          label={intl.formatMessage({ id: 'common.table.description' })}
        ></CInput.TextArea>
      </Form.Item>
      {action === PageAction.CREATE && (
        <>
          <Form.Item<FormData> name="key_type" initialValue="auto">
            <SealSelect
              options={[
                {
                  label: intl.formatMessage({ id: 'apikeys.type.auto' }),
                  value: 'auto'
                },
                {
                  label: intl.formatMessage({ id: 'apikeys.type.custom' }),
                  value: 'custom'
                }
              ]}
              label={intl.formatMessage({ id: 'common.table.type' })}
            ></SealSelect>
          </Form.Item>
          {keyType === 'custom' && (
            <Form.Item<FormData>
              name="custom"
              rules={[
                {
                  required: true,
                  message: intl.formatMessage(
                    { id: 'common.form.rule.input' },
                    {
                      name: intl.formatMessage({
                        id: 'apikeys.table.key'
                      })
                    }
                  )
                }
              ]}
            >
              <Password
                trim
                required
                autoComplete="new-password"
                label={intl.formatMessage({ id: 'apikeys.table.key' })}
              ></Password>
            </Form.Item>
          )}
        </>
      )}

      <AllowModelsForm
        currentData={currentData}
        action={action}
        onValuesChange={onValuesChange}
      ></AllowModelsForm>
    </>
  );
};

export default APIKeyForm;
