import {
  Input as CoreInput,
  TextAttribute,
  useAppUtils
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex, Form, Input, Segmented, Typography } from 'antd';
import { createStyles } from 'antd-style';
import React from 'react';
import type { PDResolvedRole } from '../../apis/pd-deployments';
import { OverrideGroupMap, RoleValueMap } from '../../config';
import { useFormContext } from '../../config/form-context';
import type { RoleFormItem } from '../../config/types';
import BackendParametersList from '../backend-parameters-list';
import LaunchCommandPreview from './launch-command-preview';
import OverrideSection from './override-section';
import { flagLines } from './reseed-injection';
import RoleEnvironment from './role-environment';
import RouterScheduling, { RouterResources } from './router-scheduling';
import SystemManaged from './system-managed';

type ConductorImageMode = 'auto' | 'custom';

const useStyles = createStyles(({ token, css }) => ({
  imageCard: css`
    border: 1px solid ${token.colorBorderSecondary};
    border-radius: ${token.borderRadiusLG}px;
    background-color: ${token.colorFillQuaternary};
    padding: 10px 12px;
    margin-bottom: 16px;
    overflow-wrap: anywhere;
  `,
  modeSwitcher: css`
    margin-bottom: 12px;
  `
}));

const KVConductorForm = ({
  index,
  resolved
}: {
  index: number;
  resolved?: PDResolvedRole;
}) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const { getRuleMessage } = useAppUtils();
  const form = Form.useFormInstance();
  const { onValuesChange } = useFormContext();
  const prefix = ['roles', index];
  const path = (name: string) => [...prefix, name];
  const roles: RoleFormItem[] | undefined =
    Form.useWatch('roles', { form, preserve: true }) ??
    form.getFieldValue('roles');
  const role: RoleFormItem | undefined =
    roles?.[index] ?? form.getFieldValue(prefix);
  const routerRole = roles?.find((item) => item.name === RoleValueMap.Router);
  const routerCustomImage = routerRole?.image_name?.trim() || undefined;
  const [customImageMode, setCustomImageMode] = React.useState(() =>
    Boolean(role?.image_name || role?.run_command)
  );
  const isCustomImage =
    customImageMode || Boolean(role?.image_name || role?.run_command);
  const resolvedImage = resolved?.image_name || routerCustomImage;
  const label = (id: string) => intl.formatMessage({ id });

  const handleImageModeChange = (mode: ConductorImageMode) => {
    const nextCustom = mode === 'custom';
    setCustomImageMode(nextCustom);
    if (!nextCustom) {
      form.setFieldValue(path('image_name'), undefined);
      form.setFieldValue(path('run_command'), undefined);
      onValuesChange?.({}, form.getFieldsValue());
    }
  };

  return (
    <>
      <Form.Item name={path('name')} hidden preserve>
        <Input />
      </Form.Item>
      <Typography.Paragraph type="secondary" style={{ marginBottom: 12 }}>
        {label('models.form.roles.conductor.description')}
      </Typography.Paragraph>
      <div className={styles.modeSwitcher}>
        <Segmented<ConductorImageMode>
          block
          aria-label={label('models.form.roles.conductor.imageSource')}
          value={isCustomImage ? 'custom' : 'auto'}
          onChange={handleImageModeChange}
          options={[
            {
              value: 'auto',
              label: label('models.form.roles.conductor.imageAuto')
            },
            {
              value: 'custom',
              label: label('models.form.roles.conductor.customImage')
            }
          ]}
        />
      </div>
      {!isCustomImage && (
        <Flex
          vertical
          gap={4}
          className={styles.imageCard}
          data-conductor-image-summary="auto"
        >
          <Typography.Text
            code={Boolean(resolvedImage)}
            type={!resolvedImage ? 'secondary' : undefined}
          >
            {resolvedImage ||
              label('models.form.roles.conductor.imageAutoHint')}
          </Typography.Text>
        </Flex>
      )}
      <Form.Item
        name={path('image_name')}
        hidden={!isCustomImage}
        preserve
        rules={
          isCustomImage
            ? [
                {
                  required: true,
                  whitespace: true,
                  message: getRuleMessage('input', 'backend.imageName')
                }
              ]
            : []
        }
      >
        <CoreInput.Input
          trim
          required
          label={label('backend.imageName')}
          onChange={() => setCustomImageMode(true)}
        />
      </Form.Item>
      <Form.Item name={path('run_command')} hidden={!isCustomImage} preserve>
        <CoreInput.TextArea
          allowClear
          autoSize={{ minRows: 2, maxRows: 4 }}
          label={label('backend.runCommand')}
          labelExtra={
            <TextAttribute className="m-l-4">
              {label('common.form.field.optional')}
            </TextAttribute>
          }
          placeholder={label(
            'models.form.roles.conductor.runCommand.placeholder'
          )}
          description={label('models.form.roles.conductor.runCommand.tips')}
          onChange={() => setCustomImageMode(true)}
          onBlur={() => onValuesChange?.({}, form.getFieldsValue())}
        />
      </Form.Item>
      <OverrideSection
        group={OverrideGroupMap.Parameters}
        index={index}
        alwaysOpen
        seedFromModel={false}
      >
        <SystemManaged
          groups={[
            {
              title: label('models.form.backend_parameters'),
              footer: (
                <BackendParametersList
                  namePrefix={prefix}
                  preserve
                  router={null}
                  optionalDefaults={flagLines(resolved?.required_args ?? [])}
                  routerHints={resolved?.common_parameters ?? []}
                />
              )
            },
            {
              title: label('models.form.env'),
              footer: (
                <RoleEnvironment
                  index={index}
                  preserve
                  optionalDefaults={resolved?.required_env ?? {}}
                />
              )
            }
          ]}
        />
        <LaunchCommandPreview tokens={resolved?.launch_preview} />
      </OverrideSection>
      <OverrideSection
        group={OverrideGroupMap.Scheduling}
        index={index}
        alwaysOpen
        seedFromModel={false}
        prefix={<RouterResources index={index} conductor />}
      >
        <RouterScheduling index={index} conductor />
      </OverrideSection>
    </>
  );
};

export default KVConductorForm;
