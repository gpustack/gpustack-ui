import { useIntl } from '@umijs/max';
import { Button, Flex, Form } from 'antd';
import type { RoleSpec } from '../../config/types';
import { updateDefaultSuppressions } from './reseed-injection';

type Field = keyof NonNullable<RoleSpec['default_suppressions']>;

export function useDefaultSuppressions(
  index: number | undefined,
  field: Field
) {
  const form = Form.useFormInstance();
  const path = ['roles', index ?? -1, 'default_suppressions'];
  const suppressions: RoleSpec['default_suppressions'] = Form.useWatch(path, {
    form,
    preserve: true
  });
  const suppressed = suppressions?.[field] || [];
  const store = (keys: string[]) => {
    const current = form.getFieldValue(path) || {
      backend_parameters: [],
      env: []
    };
    if (index === undefined || (keys.length === 0 && !current[field]?.length))
      return;
    const next = {
      backend_parameters: current.backend_parameters || [],
      env: current.env || [],
      [field]: keys
    };
    const isEmpty = !next.backend_parameters.length && !next.env.length;
    form.setFieldValue(path, isEmpty ? undefined : next);
  };
  return {
    suppressed,
    restore: (key: string) => store(suppressed.filter((name) => name !== key)),
    edit: (defaults: string[], previous: string[], next: string[]) => {
      const keys = updateDefaultSuppressions(
        defaults,
        previous,
        next,
        suppressed,
        field === 'backend_parameters'
      );
      if (keys.join('\0') !== suppressed.join('\0')) store(keys);
    }
  };
}

export function RestoreDefaults({
  suppressed,
  restore
}: {
  suppressed: string[];
  restore: (key: string) => void;
}) {
  const intl = useIntl();
  return suppressed.length ? (
    <Flex wrap>
      {suppressed.map((key) => (
        <Button key={key} size="small" type="link" onClick={() => restore(key)}>
          {intl.formatMessage({ id: 'models.form.pd.restoreDefault' }, { key })}
        </Button>
      ))}
    </Flex>
  ) : null;
}
