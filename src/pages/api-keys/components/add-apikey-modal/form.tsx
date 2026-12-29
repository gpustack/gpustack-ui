import PluginExtraFields from '@/components/plugin-extra-fields';
import { PageAction } from '@/config';
import { PageActionType } from '@/config/types';
import {
  formatPriorityClassName,
  selectableRequestPriorityClasses,
  type RequestPriorityClassItem
} from '@/hooks/use-request-priority-classes';
import {
  Input as CInput,
  Password,
  Select as SealSelect
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Form, Select } from 'antd';
import React, { useMemo } from 'react';
import { expirationOptions } from '../../config';
import { FormData, ListItem } from '../../config/types';
import AllowModelsForm from './allow-models';

const APIKeyForm: React.FC<{
  action: PageActionType;
  currentData?: Partial<ListItem> | null;
  onValuesChange?: (changedValues: any, allValues: any) => void;
  // The classes, fetched once by the page that opens the drawer.
  priorityClasses: RequestPriorityClassItem[];
  // The key's owner, whose class and policy bound the choices -- also when
  // an administrator is the one editing.
  owner?: {
    request_priority_policy?: string | null;
    request_priority?: number | null;
  } | null;
}> = ({ action, currentData, onValuesChange, priorityClasses, owner }) => {
  const intl = useIntl();
  const keyType = Form.useWatch('key_type') as FormData['key_type'];
  // What the owner's grant lets the key run as; nothing, and no field, under
  // a fixed policy or without a class. The class a stored key already
  // carries stays among the choices, named, where the owner has since been
  // lowered below it: the server refuses it until it is moved, and leaving
  // it out would show a bare id and let an unrelated edit fail on it.
  const priorityOptions = useMemo(() => {
    const selectable = selectableRequestPriorityClasses(priorityClasses, owner);
    const storedId =
      action === PageAction.EDIT
        ? currentData?.request_priority_class_id
        : null;
    if (storedId == null || selectable.some((cls) => cls.id === storedId)) {
      return selectable;
    }
    const stored = priorityClasses.find((cls) => cls.id === storedId);
    return stored ? [stored, ...selectable] : selectable;
  }, [priorityClasses, owner, action, currentData?.request_priority_class_id]);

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
      {/* The class the key runs as, within what its owner's policy allows;
          the server decides, and an empty choice inherits. */}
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
