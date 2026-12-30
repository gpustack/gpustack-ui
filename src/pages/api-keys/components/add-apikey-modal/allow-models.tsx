import { PageAction } from '@/config';
import { PageActionType } from '@/config/types';
import { queryMyModels } from '@/pages/llmodels/apis';
import {
  AlertBlockInfo,
  SelectPanel,
  ThemeTag,
  useAppUtils
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Checkbox, Divider, Flex, Form, Radio, Typography } from 'antd';
import { createStyles } from 'antd-style';
import { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { accessScopeOptions } from '../../config';
import { FormData, ListItem } from '../../config/types';
import {
  applyScopeChange,
  hasManagementScope,
  willDropStoredModelRestrictions
} from './scope-utils';

const Label = styled.div`
  font-weight: 500;
  margin-block: -8px 12px;
  font-size: 14px;
  margin-left: 4px;
`;

const useStyles = createStyles(({ token }) => ({
  tip: {
    marginTop: token.marginXS
  },
  tipText: {
    fontSize: token.fontSizeSM
  },
  readonlyModels: {
    marginTop: token.marginXS
  }
}));

const AllowModelsForm: React.FC<{
  currentData?: Partial<ListItem> | null;
  action: PageActionType;
  onValuesChange?: (changedValues: any, allValues: any) => void;
}> = ({ currentData, action, onValuesChange }) => {
  const intl = useIntl();
  const { getRuleMessage } = useAppUtils();
  const { styles } = useStyles();
  const form = Form.useFormInstance();
  const allowedModelNames = Form.useWatch('allowed_model_names', {
    form,
    preserve: true
  }) as string[];
  const allowedType = Form.useWatch('allowed_type', {
    form,
    preserve: true
  });
  const scope = Form.useWatch('scope', form) as string[];
  const managementSelected = hasManagementScope(scope);
  const storedAllowedModelNames =
    action === PageAction.EDIT ? currentData?.allowed_model_names || [] : [];
  const showDropStoredModelsWarning =
    action === PageAction.EDIT &&
    willDropStoredModelRestrictions(
      currentData?.scope,
      storedAllowedModelNames,
      {
        scope,
        allowed_type: allowedType,
        allowed_model_names: allowedModelNames
      }
    );
  const preservedModelNamesRef = useRef<string[]>([]);
  const [modelList, setModelList] = useState<{ key: string; title: string }[]>(
    []
  );

  const getModelList = async () => {
    try {
      const res = await queryMyModels({
        page: -1
      });
      const options = res.items.map((item) => item.name);
      if (action === PageAction.EDIT && currentData) {
        const list = new Set([
          ...options,
          ...(currentData.allowed_model_names?.map((item) => item) || [])
        ]);
        setModelList(
          Array.from(list).map((item) => ({ key: item, title: item }))
        );
      } else {
        setModelList(options.map((item) => ({ key: item, title: item })));
      }
    } catch (error) {}
  };

  const handleAllowTypeChange = (e: any) => {
    const value = e.target.value;
    const nextModels = value === 'all' ? { allowed_model_names: [] } : {};
    if (value === 'all') {
      preservedModelNamesRef.current = [];
      form.setFieldsValue(nextModels);
    }
    onValuesChange?.(
      { allowed_type: value, ...nextModels },
      { ...form.getFieldsValue(true), allowed_type: value, ...nextModels }
    );
  };

  const handleOnScopeChange = (checkedValues: string[]) => {
    const currentFields = form.getFieldsValue(true);
    const { nextState, nextPreserved } = applyScopeChange(
      checkedValues,
      {
        allowed_type: currentFields.allowed_type || 'all',
        allowed_model_names: currentFields.allowed_model_names || []
      },
      preservedModelNamesRef.current
    );
    preservedModelNamesRef.current = nextPreserved;

    form.setFieldsValue(nextState);
    onValuesChange?.(
      {
        scope: checkedValues,
        ...nextState
      },
      {
        ...currentFields,
        scope: checkedValues,
        ...nextState
      }
    );
  };

  useEffect(() => {
    preservedModelNamesRef.current = [];
    getModelList();
  }, [action, currentData]);

  return (
    <div>
      <Divider></Divider>
      <Label>{intl.formatMessage({ id: 'apikeys.access.permissions' })}</Label>
      <Form.Item<FormData> name="scope" style={{ marginBottom: 8 }}>
        <Checkbox.Group
          options={accessScopeOptions.map((item) => ({
            label: intl.formatMessage({ id: item.label }),
            value: item.value
          }))}
          onChange={handleOnScopeChange}
        ></Checkbox.Group>
      </Form.Item>
      {showDropStoredModelsWarning && (
        <div style={{ marginBottom: 8 }}>
          <AlertBlockInfo
            type="warning"
            contentStyle={{ paddingInline: 0 }}
            message={intl.formatMessage(
              { id: 'apikeys.models.modelRestrictionsDropWarning' },
              { models: storedAllowedModelNames.join(', ') }
            )}
          ></AlertBlockInfo>
        </div>
      )}
      {scope?.includes('inference') && (
        <div
          style={{
            padding: '12px',
            backgroundColor: 'var(--ant-color-fill-quaternary)',
            borderRadius: 4
          }}
        >
          <Form.Item name="allowed_type" noStyle>
            <Radio.Group
              onChange={handleAllowTypeChange}
              options={[
                {
                  label: intl.formatMessage({ id: 'apikeys.models.all' }),
                  value: 'all'
                },
                {
                  label: intl.formatMessage({ id: 'apikeys.models.selected' }),
                  value: 'custom',
                  disabled: managementSelected
                }
              ]}
            ></Radio.Group>
          </Form.Item>
          {managementSelected && (
            <div className={styles.tip}>
              <Typography.Text type="secondary" className={styles.tipText}>
                {intl.formatMessage({
                  id: 'apikeys.models.managementAllModelsTip'
                })}
              </Typography.Text>
            </div>
          )}
          {allowedType === 'custom' &&
            managementSelected &&
            (allowedModelNames?.length ?? 0) > 0 && (
              <Flex wrap gap={4} className={styles.readonlyModels}>
                {allowedModelNames.map((modelName) => (
                  <ThemeTag key={modelName}>{modelName}</ThemeTag>
                ))}
              </Flex>
            )}
          {allowedType === 'custom' && !managementSelected && (
            <Form.Item
              name="allowed_model_names"
              style={{ marginBottom: 0, marginTop: 12 }}
              rules={[
                {
                  required: true,
                  message: getRuleMessage(
                    'select',
                    intl.formatMessage({ id: 'models.table.models' })
                  )
                }
              ]}
            >
              <SelectPanel
                height={300}
                styles={{
                  container: {
                    backgroundColor: 'var(--ant-color-bg-container) !important'
                  },
                  header: {
                    backgroundColor: 'var(--ant-color-bg-container) !important'
                  }
                }}
                searchPlaceholder={intl.formatMessage({
                  id: 'common.filter.name'
                })}
                options={modelList}
                value={allowedModelNames || []}
                notFoundContent={intl.formatMessage({
                  id: 'apikeys.models.noModelsFound'
                })}
                onChange={(selectedKeys) => {
                  form.setFieldsValue({
                    allowed_model_names: selectedKeys || []
                  });
                  onValuesChange?.(
                    { allowed_model_names: selectedKeys || [] },
                    {
                      ...form.getFieldsValue(true),
                      allowed_model_names: selectedKeys || []
                    }
                  );
                }}
              />
            </Form.Item>
          )}
        </div>
      )}
    </div>
  );
};

export default AllowModelsForm;
