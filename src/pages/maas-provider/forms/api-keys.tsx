import { MetadataList, Password, useAppUtils } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Form } from 'antd';
import { useFormContext } from '../config/form-context';
import { FormData } from '../config/types';
import { isStoredTokenHash } from './serialize-api-tokens';
const AccessToken = () => {
  const intl = useIntl();
  const { getRuleMessage } = useAppUtils();
  const form = Form.useFormInstance<FormData>();
  const { currentData, destinationChanged } = useFormContext();
  const tokenList = Form.useWatch('api_tokens', form) || [];

  const onAdd = () => {
    const newList = [...tokenList];
    newList.push('');
    form.setFieldValue('api_tokens', newList);
  };

  const onDelete = (index: number) => {
    const newList = [...tokenList];
    newList.splice(index, 1);
    form.setFieldValue('api_tokens', newList);
  };

  const handleInputChange = (
    index: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const newList = [...tokenList];
    newList[index] = e.target.value;
    form.setFieldValue('api_tokens', newList);
  };

  return (
    <>
      <Form.Item
        name="api_tokens"
        style={{
          marginBottom: 8
        }}
        rules={[
          {
            required: false,
            message: getRuleMessage('input', 'providers.form.tokens.title')
          },
          {
            validator: async (_, value: string[] | undefined) => {
              if (
                destinationChanged &&
                (value || []).some((item) =>
                  isStoredTokenHash(item, currentData)
                )
              ) {
                return Promise.reject(
                  new Error(
                    intl.formatMessage({
                      id: 'providers.form.tokens.reenterFallbackRequired'
                    })
                  )
                );
              }
              return Promise.resolve();
            }
          }
        ]}
      >
        <MetadataList
          dataList={tokenList}
          btnText={intl.formatMessage({ id: 'providers.form.tokens.add' })}
          label={intl.formatMessage({ id: 'providers.form.fallback.token' })}
          onAdd={onAdd}
          onDelete={onDelete}
        >
          {(item, index) => (
            <div style={{ width: '100%' }} key={index}>
              <Password
                value={item}
                visibilityToggle={!isStoredTokenHash(item, currentData)}
                onChange={(e) => handleInputChange(index, e)}
              ></Password>
            </div>
          )}
        </MetadataList>
      </Form.Item>
    </>
  );
};

export default AccessToken;
