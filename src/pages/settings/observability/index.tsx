import { Alert, Flex, Switch, Typography } from 'antd';
import { useFields, useSettingText } from '../components/fields';
import type { FormProps } from '../config/types';

export default function Observability(props: FormProps) {
  const { base, draft } = props;
  const { toggle, input, secret } = useFields(props);
  const t = useSettingText();
  const stored = base.secrets_set.includes('authorization');
  const useAuth =
    draft.authorization === undefined ? stored : draft.authorization !== null;
  const query = base.key === 'log_query';
  const trace = base.key === 'trace_export';
  const deployed = base.source === 'deployment';
  let description: string | undefined = base.key + '.description';
  if (trace && deployed) {
    description = base.value.enabled ? 'trace_export.direct' : undefined;
  }
  const needsSetup =
    !query &&
    !deployed &&
    base.managed_export_enabled === false &&
    base.hint !== 'setup_required';
  return (
    <Flex vertical gap="large">
      {toggle('enabled', description, query ? 'enableQuery' : 'enableExport')}
      {needsSetup && (
        <Alert
          type="warning"
          showIcon
          title={t(base.key + '.setup_required')}
        />
      )}
      {query ? (
        input('url', {
          required: true,
          placeholder: 'https://loki.example.com:3100'
        })
      ) : (
        <>
          {input('endpoint', {
            required: true,
            label: base.key + '.endpoint',
            placeholder: trace
              ? 'collector.example.com:4317'
              : 'https://collector.example.com/v1/logs'
          })}
          {trace && toggle('tls', 'tlsHint')}
        </>
      )}
      {props.fields.includes('authorization') && (
        <>
          <Flex align="center" justify="space-between">
            <Typography.Text strong>{t('useAuth')}</Typography.Text>
            <Switch
              aria-label={t('useAuth')}
              disabled={props.disabled || !draft.enabled}
              checked={useAuth}
              onChange={(checked) => {
                if (checked) props.change('authorization', '');
                else props.change('authorization', stored ? null : undefined);
              }}
            />
          </Flex>
          {(useAuth || draft.authorization === null) &&
            secret('authorization', false)}
        </>
      )}
      {!query && draft.enabled && (
        <Alert type="warning" showIcon title={t('externalWarning')} />
      )}
    </Flex>
  );
}
