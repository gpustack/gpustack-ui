import { LabelSelector } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Form, Input, Segmented } from 'antd';
import { RestoreDefaults, useDefaultSuppressions } from './optional-defaults';

export const RoleEnvironmentMode = ({ index }: { index: number }) => {
  const intl = useIntl();
  const form = Form.useFormInstance();
  const deploymentEnv =
    Form.useWatch('env', { form, preserve: true }) ?? form.getFieldValue('env');
  const hasDeploymentEnv = Object.keys(deploymentEnv ?? {}).length > 0;
  const modeLabel = intl.formatMessage({ id: 'models.form.roles.env.mode' });

  return (
    // Keep the mode field registered while the selector is hidden.
    <Form.Item name={['roles', index, 'env_mode']} noStyle>
      {hasDeploymentEnv ? (
        <Segmented
          aria-label={modeLabel}
          size="small"
          shape="round"
          style={{ fontSize: 12, maxWidth: '100%' }}
          styles={{
            item: { minWidth: 0, alignContent: 'center' },
            label: { whiteSpace: 'normal', overflowWrap: 'anywhere' }
          }}
          options={[
            {
              value: 'merge',
              label: intl.formatMessage({ id: 'models.form.roles.env.merge' })
            },
            {
              value: 'replace',
              label: intl.formatMessage({ id: 'models.form.roles.env.replace' })
            }
          ]}
        />
      ) : (
        <Input type="hidden" />
      )}
    </Form.Item>
  );
};

const RoleEnvironment = ({
  index,
  optionalDefaults,
  preserve
}: {
  index: number;
  optionalDefaults?: Record<string, string>;
  preserve?: boolean;
}) => {
  const intl = useIntl();
  const form = Form.useFormInstance();
  const { suppressed, restore, edit } = useDefaultSuppressions(index, 'env');
  const path = ['roles', index, 'env'];
  const explicit = Form.useWatch(path, { form, preserve: true }) || {};
  const defaultRows = Object.fromEntries(
    Object.entries(optionalDefaults ?? {}).filter(
      ([key]) => !(key in explicit) && !suppressed.includes(key)
    )
  );
  const visible = { ...defaultRows, ...explicit };

  return (
    <>
      <Form.Item
        name={path}
        preserve={preserve}
        {...(optionalDefaults
          ? {
              getValueProps: () => ({ value: visible }),
              getValueFromEvent: (next: Record<string, string>) => {
                edit(
                  Object.keys(optionalDefaults),
                  Object.keys(visible),
                  Object.keys(next)
                );
                return Object.fromEntries(
                  Object.entries(next).filter(
                    ([key, value]) =>
                      !(
                        Object.prototype.hasOwnProperty.call(
                          optionalDefaults,
                          key
                        ) &&
                        value !== undefined &&
                        optionalDefaults[key] === value
                      )
                  )
                );
              }
            }
          : {})}
      >
        <LabelSelector
          label={intl.formatMessage({ id: 'models.form.env' })}
          btnText={intl.formatMessage({ id: 'common.button.vars' })}
        />
      </Form.Item>
      {optionalDefaults && (
        <RestoreDefaults suppressed={suppressed} restore={restore} />
      )}
    </>
  );
};

export default RoleEnvironment;
