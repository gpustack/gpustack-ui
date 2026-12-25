import { PageAction } from '@/config';
import {
  Input as CInput,
  InputNumber,
  Textarea,
  useAppUtils
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Form } from 'antd';
import {
  FormData,
  ListItem,
  PRIORITY_CLASS_NAME_PATTERN,
  PRIORITY_CLASS_VALUE_MAX,
  PRIORITY_CLASS_VALUE_MIN
} from '../config/types';

const Basic = ({
  action,
  currentData
}: {
  action: string;
  currentData?: ListItem | null;
}) => {
  const intl = useIntl();
  const { getRuleMessage } = useAppUtils();

  // A built-in class is what its name says, so the name is not editable;
  // its value is the operator's to set within the range like any class.
  const nameLocked = action === PageAction.EDIT && !!currentData?.builtin;

  return (
    <>
      <Form.Item<FormData>
        name="name"
        rules={[
          {
            required: true,
            message: getRuleMessage(
              'input',
              'gateway.priorityClasses.table.name'
            )
          },
          {
            pattern: PRIORITY_CLASS_NAME_PATTERN,
            message: intl.formatMessage({
              id: 'gateway.priorityClasses.form.rule.name'
            })
          }
        ]}
      >
        <CInput.Input
          disabled={nameLocked}
          label={intl.formatMessage({
            id: 'gateway.priorityClasses.table.name'
          })}
          required
          placeholder={intl.formatMessage({
            id: 'gateway.priorityClasses.form.name.placeholder'
          })}
        />
      </Form.Item>
      <Form.Item<FormData>
        name="value"
        rules={[
          {
            required: true,
            message: getRuleMessage(
              'input',
              'gateway.priorityClasses.table.value'
            )
          }
        ]}
      >
        <InputNumber
          style={{ width: '100%' }}
          min={PRIORITY_CLASS_VALUE_MIN}
          max={PRIORITY_CLASS_VALUE_MAX}
          precision={0}
          required
          label={intl.formatMessage({
            id: 'gateway.priorityClasses.table.value'
          })}
          description={intl.formatMessage({
            id: 'gateway.priorityClasses.form.value.description'
          })}
        />
      </Form.Item>
      <Form.Item<FormData> name="description">
        <Textarea
          trim={false}
          label={intl.formatMessage({ id: 'common.table.description' })}
          autoSize={{ minRows: 2, maxRows: 6 }}
        />
      </Form.Item>
    </>
  );
};

export default Basic;
