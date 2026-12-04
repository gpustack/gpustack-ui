import { useIntl } from '@umijs/max';
import { Collapse, Flex, Form, Typography } from 'antd';
import type { FormData } from '../config/types';

export default function VersionInheritancePreview({
  index
}: {
  index: number;
}) {
  const intl = useIntl();
  const form = Form.useFormInstance<FormData>();
  const inherited = Form.useWatch(
    (values: FormData): [id: string, value: string | undefined][] => {
      const version = values.version_configs?.[index];
      if (!version) return [];

      // An explicit parameter list replaces the default list, even when empty.
      // Environment variables inherit by key. Only expose inherited key names.
      const envKeys = Object.keys(values.default_env ?? {}).filter(
        (key) => !Object.hasOwn(version.env ?? {}, key)
      );
      const fields: [string, string | undefined][] = [
        [
          'backend.form.defaultEntrypoint',
          version.entrypoint ? undefined : values.default_entrypoint
        ],
        [
          'backend.form.defaultExecuteCommand',
          version.run_command ? undefined : values.default_run_command
        ],
        [
          'backend.form.healthCheckPath',
          version.health_check_path ? undefined : values.health_check_path
        ],
        [
          'backend.form.defaultBackendParameters',
          version.default_backend_param == null
            ? values.default_backend_param?.join('\n')
            : undefined
        ],
        ['backend.form.inheritedEnvKeys', envKeys.join('\n')]
      ];
      return fields.filter(([, value]) => !!value);
    },
    { form, preserve: true }
  );

  if (!inherited?.length) return null;

  return (
    <Collapse
      ghost
      items={[
        {
          key: 'inherited-defaults',
          label: intl.formatMessage({ id: 'backend.form.inheritedDefaults' }),
          children: (
            <Flex vertical gap="small">
              {inherited.map(([id, value]) => (
                <Flex key={id} vertical>
                  <Typography.Text type="secondary">
                    {intl.formatMessage({ id })}
                  </Typography.Text>
                  <Typography.Text
                    style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
                  >
                    {value}
                  </Typography.Text>
                </Flex>
              ))}
            </Flex>
          )
        }
      ]}
    />
  );
}
