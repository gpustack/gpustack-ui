import { BaseSelect, useAppUtils, useIntl } from '@gpustack/core-ui';
import { Button, Flex, Input, Switch, Typography } from 'antd';
import { useId, type ChangeEvent } from 'react';
import { secretSet, targetChanged } from '../config/draft';
import type { FormProps } from '../config/types';

export function useSettingText() {
  const intl = useIntl();
  return (key: string, values?: Record<string, string | number>) =>
    intl.formatMessage(
      { id: key.startsWith('common.') ? key : 'settings.' + key },
      values
    );
}

export function useFields({
  base,
  fields,
  draft,
  errors,
  disabled,
  change
}: FormProps) {
  const t = useSettingText();
  const { getRuleMessage } = useAppUtils();
  const id = useId();
  const off = disabled || (fields.includes('enabled') && !draft.enabled);
  function fieldLabel(name: string, label: string, required?: boolean) {
    return (
      <label htmlFor={id + name}>
        {label}
        {required && <Typography.Text type="danger"> *</Typography.Text>}
      </label>
    );
  }
  function error(name: string, label: string) {
    const issue = errors[name];
    return (
      issue && (
        <Typography.Text type="danger" role="alert">
          {issue === 'required'
            ? getRuleMessage('input', label, false)
            : t(issue)}
        </Typography.Text>
      )
    );
  }
  function input(
    name: string,
    options: {
      required?: boolean;
      area?: boolean;
      callback?: string;
      placeholder?: string;
      label?: string;
    } = {}
  ) {
    if (!fields.includes(name)) return null;
    const label = t(options.label ?? name);
    const Control = options.area ? Input.TextArea : Input;
    return (
      <Flex vertical gap="small" data-setting={name}>
        {fieldLabel(name, label, options.required)}
        <Control
          id={id + name}
          aria-label={label}
          aria-required={options.required}
          aria-invalid={!!errors[name]}
          disabled={off}
          {...(options.area ? { autoSize: { minRows: 3, maxRows: 6 } } : {})}
          value={String(draft[name] ?? '')}
          status={errors[name] ? 'error' : undefined}
          placeholder={
            options.placeholder ??
            options.callback ??
            (options.required
              ? t('enterValue', { name: label })
              : t('common.form.field.optional'))
          }
          onChange={(
            event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
          ) => change(name, event.target.value || null)}
        />
        {error(name, label)}
        {'callback' in options && !errors[name] && (
          <Typography.Text
            type="secondary"
            copyable={options.callback ? { text: options.callback } : false}
          >
            {options.callback
              ? t(
                  name === 'cas_callback_url'
                    ? 'casCallback'
                    : 'registerCallback'
                )
              : t('callbackRequired')}{' '}
            {options.callback}
          </Typography.Text>
        )}
      </Flex>
    );
  }
  function select(name: string, values: string[], inline = false) {
    if (!fields.includes(name)) return null;
    const label = t(name);
    return (
      <Flex
        vertical={!inline}
        gap="small"
        data-setting={name}
        {...(inline && {
          align: 'center',
          justify: 'space-between',
          wrap: true
        })}
      >
        {fieldLabel(name, label, true)}
        <BaseSelect
          style={{ width: inline ? 180 : '100%', maxWidth: '100%' }}
          id={id + name}
          aria-label={label}
          aria-required
          aria-invalid={!!errors[name]}
          disabled={off}
          value={draft[name] ?? undefined}
          options={values.map((value) => ({
            value,
            label: name === 'provider' ? value.toUpperCase() : value
          }))}
          onChange={(value) => change(name, value)}
        />
        {error(name, label)}
      </Flex>
    );
  }
  function toggle(name: string, hint?: string, title = name) {
    if (!fields.includes(name)) return null;
    const label = t(title);
    return (
      <Flex
        justify="space-between"
        align="center"
        gap="middle"
        data-setting={name}
      >
        <Flex vertical gap={4}>
          <Typography.Text strong>{label}</Typography.Text>
          {hint && (
            <Typography.Text type="secondary">{t(hint)}</Typography.Text>
          )}
          {error(name, label)}
        </Flex>
        <Switch
          aria-label={label}
          disabled={name === 'enabled' ? disabled : off}
          checked={!!draft[name]}
          onChange={(value) => change(name, value)}
        />
      </Flex>
    );
  }
  function secret(name: string, required: boolean) {
    if (!fields.includes(name)) return null;
    const label = t(name);
    const stored = secretSet(base, draft, name);
    const changed = stored && targetChanged(base, draft);
    const keeping = stored && !changed && draft[name] === undefined;
    const cleared = draft[name] === null;
    const key = name === 'saml_sp_private_key';
    const controlProps = {
      id: id + name,
      'aria-label': label,
      'aria-required': required,
      'aria-invalid': !!errors[name],
      autoComplete: 'new-password',
      disabled: off,
      value: String(draft[name] ?? ''),
      status: errors[name] ? ('error' as const) : undefined,
      placeholder: key ? 'PEM' : t('enterValue', { name: label }),
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        change(
          name,
          event.target.value ||
            (!stored && name !== 'authorization' ? undefined : '')
        )
    };
    return (
      <Flex vertical gap="small" data-setting={name}>
        <Flex align="center" gap="small" wrap>
          {fieldLabel(name, label, required)}
          {keeping && (
            <Typography.Text type="secondary">
              {t('configured')}
            </Typography.Text>
          )}
          {cleared && (
            <Typography.Text type="warning">{t('willClear')}</Typography.Text>
          )}
          {(keeping || cleared) && !off && (
            <Button type="link" size="small" onClick={() => change(name, '')}>
              {t('replace')}
            </Button>
          )}
          {stored && (!draft.enabled || !required) && !cleared && !disabled && (
            <Button
              type="link"
              size="small"
              danger
              onClick={() => change(name, null)}
            >
              {t('common.button.clear')}
            </Button>
          )}
          {stored && !keeping && !changed && !disabled && (
            <Button
              type="link"
              size="small"
              onClick={() => change(name, undefined)}
            >
              {t('keep')}
            </Button>
          )}
        </Flex>
        {!keeping &&
          !cleared &&
          (key ? (
            <Input.TextArea
              {...controlProps}
              autoSize={{ minRows: 2, maxRows: 4 }}
              spellCheck={false}
              style={{ WebkitTextSecurity: 'disc' } as React.CSSProperties}
            />
          ) : (
            <Input.Password {...controlProps} />
          ))}
        {changed && !cleared && !errors[name] && (
          <Typography.Text type="secondary">
            {t('newCredential')}
          </Typography.Text>
        )}
        {error(name, label)}
      </Flex>
    );
  }
  return { input, toggle, secret, select };
}
