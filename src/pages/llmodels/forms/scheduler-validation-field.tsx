import { schedulerValidationAtom } from '@/atoms/system';
import { CheckboxField, Select } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Form, Typography } from 'antd';
import { useAtomValue } from 'jotai';
import { useState } from 'react';
import type { FormData } from '../config/types';

export default function SchedulerValidationField({
  roleIndex
}: {
  roleIndex?: number;
}) {
  const intl = useIntl();
  const policy = useAtomValue(schedulerValidationAtom);
  const [retrying, setRetrying] = useState(false);
  if (policy === 'unavailable' && roleIndex === undefined) {
    return (
      <Typography.Paragraph type="secondary">
        {intl.formatMessage({ id: 'models.form.validationPolicyUnavailable' })}
        <Button
          type="link"
          loading={retrying}
          onClick={async () => {
            setRetrying(true);
            try {
              const { fetchSchedulerValidation } =
                await import('@/services/system/query-system-config');
              await fetchSchedulerValidation();
            } finally {
              setRetrying(false);
            }
          }}
        >
          {intl.formatMessage({ id: 'common.button.retry' })}
        </Button>
      </Typography.Paragraph>
    );
  }
  if (policy !== null) return null;

  const label = intl.formatMessage({ id: 'models.form.skipEngineValidation' });
  if (roleIndex !== undefined) {
    return (
      <Form.Item
        name={['roles', roleIndex, 'scheduler_validation']}
        preserve
        getValueProps={(mode) => ({ value: mode ?? 'inherit' })}
        getValueFromEvent={(mode) => (mode === 'inherit' ? null : mode)}
      >
        <Select
          label={label}
          aria-label={label}
          options={[
            {
              value: 'inherit',
              label: 'models.form.roles.inheritModel',
              locale: true
            },
            { value: 'warn', label: 'common.button.enable', locale: true },
            { value: 'strict', label: 'common.button.disable', locale: true }
          ]}
        />
      </Form.Item>
    );
  }

  return (
    <Form.Item<FormData>
      name="scheduler_validation"
      preserve
      getValueProps={(mode) => ({ checked: mode === 'warn' })}
      getValueFromEvent={(event) => (event.target.checked ? 'warn' : null)}
      style={{ marginBottom: 8 }}
    >
      <CheckboxField
        label={label}
        description={intl.formatMessage({
          id: 'models.form.skipEngineValidation.tips'
        })}
      />
    </Form.Item>
  );
}
