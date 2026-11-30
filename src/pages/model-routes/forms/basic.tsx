import PluginExtraFields from '@/components/plugin-extra-fields';
import CategorySelect from '@/pages/_components/category-select';
import DocLink from '@/pages/_components/doc-link';
import { modelCategoriesMap } from '@/pages/llmodels/config';
import { CheckboxField, Input as CInput, useAppUtils } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Col, Form, Row } from 'antd';
import { useContext } from 'react';
import { genericReferLink } from '../config';
import FormContext from '../config/form-context';
import { FormData } from '../config/types';

const Basic = () => {
  const intl = useIntl();
  const form = Form.useFormInstance<FormData>();
  const { getRuleMessage } = useAppUtils();
  const { action, realAction, currentData } = useContext(FormContext);
  // Registering from a decision-service provider (TypeSafe / Jev) seeds a
  // route whose targets are decision engines: the only legitimate category
  // is "decision" (useRegisterRoute pins it), so the select is locked —
  // switching to an inference category would leave a target the targets list
  // hides from the picker and the backend rejects.
  const isDecisionRegister =
    realAction === 'register' &&
    Array.isArray(currentData?.categories) &&
    currentData.categories.includes(modelCategoriesMap.decision);
  return (
    <>
      {/* The two short selectors share a row in the wide drawer; below md
          the columns stack and this is the former single-column layout. */}
      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Form.Item
            name="name"
            data-field="name"
            rules={[
              {
                required: true,
                message: getRuleMessage('input', 'common.table.name')
              }
            ]}
          >
            <CInput.Input
              required
              label={intl.formatMessage({ id: 'common.table.name' })}
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item
            name="categories"
            normalize={(value) => (value ? [value] : [])}
            getValueProps={(value) => ({
              value: Array.isArray(value) ? value[0] || null : value
            })}
            rules={[
              {
                required: false,
                message: getRuleMessage('select', 'models.form.categories')
              }
            ]}
          >
            <CategorySelect
              allowNull
              emptyOption="other"
              disabled={isDecisionRegister}
              label={intl.formatMessage({ id: 'models.form.categories' })}
            ></CategorySelect>
          </Form.Item>
        </Col>
      </Row>
      {/* A plugin-injected field keeps its own full row: its height is not
          known here, so it must not share a column with a core field. */}
      <PluginExtraFields name="CreateOrgScopeField" context={{ action }} />
      <Form.Item name="description" style={{ marginBottom: 8 }}>
        <CInput.TextArea
          scaleSize={true}
          label={intl.formatMessage({
            id: 'common.table.description'
          })}
        ></CInput.TextArea>
      </Form.Item>
      <Form.Item<FormData> name="generic_proxy" valuePropName="checked" noStyle>
        <CheckboxField
          style={{ marginBottom: 16, marginTop: 16 }}
          description={
            <DocLink
              title={intl.formatMessage({
                id: 'models.form.generic_proxy.tips'
              })}
              link={genericReferLink}
            ></DocLink>
          }
          label={intl.formatMessage({
            id: 'models.form.generic_proxy'
          })}
        ></CheckboxField>
      </Form.Item>
    </>
  );
};

export default Basic;
