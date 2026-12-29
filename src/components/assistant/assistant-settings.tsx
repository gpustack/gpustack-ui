// Edit model preferences and test tool calling before saving settings.

import { BaseSelect } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Alert, Button, Flex, InputNumber, Modal, Typography } from 'antd';
import { useEffect, useId, useRef, useState } from 'react';
import {
  assistantModelKey,
  getAssistantModels,
  getRequestError,
  MAX_CONTEXT_MESSAGES,
  MAX_TOOL_ROUNDS,
  testAssistantModel,
  type AssistantModel,
  type AssistantModels
} from './api';
import styles from './index.module.less';
import { useAssistantModel } from './use-assistant-model';

export default function AssistantSettings({
  onClose,
  onSave,
  sending
}: {
  onClose: () => void;
  onSave: () => void;
  sending: boolean;
}) {
  const intl = useIntl();
  const t = (id: string) =>
    intl.formatMessage({ id: 'assistant.settings.' + id });
  const preferences = useAssistantModel();
  const [selection, setSelection] = useState(preferences.selection);
  const [rounds, setRounds] = useState(String(preferences.rounds));
  const [messages, setMessages] = useState(String(preferences.contextMessages));
  const [models, setModels] = useState<AssistantModels>();
  const [loadError, setLoadError] = useState(false);
  const [test, setTest] = useState<{
    status: 'running' | 'success' | 'error';
    error?: string;
  }>();
  const testRequest = useRef<AbortController>();
  useEffect(() => {
    const controller = new AbortController();
    getAssistantModels(controller.signal).then(
      (result) => {
        if (!controller.signal.aborted) setModels(result);
      },
      () => {
        if (!controller.signal.aborted) setLoadError(true);
      }
    );
    return () => {
      controller.abort();
      testRequest.current?.abort();
    };
  }, []);

  const candidates: Array<{
    label: string;
    options: Array<{ label: string; value: string; model: AssistantModel }>;
  }> = [
    {
      label: t('deployment'),
      options: (models?.deployments ?? []).map((model) => ({
        label: model.model,
        value: assistantModelKey(model),
        model
      }))
    },
    {
      label: t('provider'),
      options: (models?.providers ?? []).flatMap((provider) =>
        provider.models.map((model) => {
          const candidate: AssistantModel = {
            source: 'provider',
            provider_id: provider.id,
            model
          };
          return {
            label: provider.name + ' · ' + model,
            value: assistantModelKey(candidate),
            model: candidate
          };
        })
      )
    }
  ].filter((group) => group.options.length);
  const currentKey = selection && assistantModelKey(selection);
  const options = candidates.flatMap((group) => group.options);
  const selected = options.find((option) => option.value === currentKey);
  const unavailable = !!selection && !!models && !selected;
  const roundLimit = parseLimit(rounds, MAX_TOOL_ROUNDS);
  const messageLimit = parseLimit(messages, MAX_CONTEXT_MESSAGES);
  const disabled = sending || test?.status === 'running';

  const runTest = async () => {
    if (!selected || disabled) return;
    const controller = new AbortController();
    testRequest.current = controller;
    setTest({ status: 'running' });
    try {
      await testAssistantModel(selected.model, controller.signal);
      if (!controller.signal.aborted) setTest({ status: 'success' });
    } catch (error) {
      if (!controller.signal.aborted) {
        setTest({
          status: 'error',
          error: getRequestError(error, t('testFailed'))
        });
      }
    }
  };

  return (
    <Modal
      open
      title={t('title')}
      onCancel={onClose}
      cancelText={intl.formatMessage({ id: 'common.button.cancel' })}
      okText={intl.formatMessage({ id: 'common.button.save' })}
      okButtonProps={{
        disabled:
          disabled ||
          roundLimit === null ||
          messageLimit === null ||
          unavailable ||
          (!!selection && !selected)
      }}
      onOk={() => {
        if (
          disabled ||
          roundLimit === null ||
          messageLimit === null ||
          unavailable
        ) {
          return;
        }
        if (selected) preferences.save(selected.model);
        preferences.saveRounds(roundLimit);
        preferences.saveContextMessages(messageLimit);
        onSave();
      }}
    >
      <Flex vertical gap="small">
        <Typography.Text type="secondary" className={styles.settingsHint}>
          {t('scope')}
        </Typography.Text>
        {sending && <Alert type="info" title={t('busy')} />}
        <Typography.Text strong>{t('model')}</Typography.Text>
        <BaseSelect
          aria-label={t('model')}
          value={currentKey}
          placeholder={t('choose')}
          loading={!models && !loadError}
          disabled={disabled}
          showSearch={{ optionFilterProp: 'label' }}
          options={candidates}
          onChange={(value) => {
            setSelection(
              options.find((option) => option.value === value)?.model
            );
            setTest(undefined);
          }}
          style={{ width: '100%' }}
        />
        {loadError && <Alert type="error" showIcon title={t('loadFailed')} />}
        {unavailable && (
          <Alert type="warning" showIcon title={t('unavailable')} />
        )}
        {!!models && !options.length && (
          <Typography.Text type="secondary" className={styles.settingsHint}>
            {intl.formatMessage({ id: 'assistant.composer.noModels' })}
          </Typography.Text>
        )}
        <Flex align="center" gap="small" wrap>
          <Button
            color="primary"
            variant="outlined"
            disabled={disabled || !selected}
            loading={test?.status === 'running'}
            onClick={() => void runTest()}
          >
            {t('test')}
          </Button>
          <Typography.Text type="secondary" className={styles.settingsHint}>
            {t('providerHint')}
          </Typography.Text>
        </Flex>
        {test?.status === 'success' && (
          <Alert type="success" showIcon title={t('testPassed')} />
        )}
        {test?.status === 'error' && (
          <Alert type="error" showIcon title={test.error} />
        )}
        <div className={styles.settingsDivider} />
        <Flex vertical gap="middle">
          <LimitField
            label={t('rounds')}
            hint={t('roundsHint')}
            max={MAX_TOOL_ROUNDS}
            value={rounds}
            invalid={roundLimit === null}
            disabled={disabled}
            onChange={setRounds}
          />
          <LimitField
            label={t('contextMessages')}
            hint={t('contextMessagesHint')}
            max={MAX_CONTEXT_MESSAGES}
            value={messages}
            invalid={messageLimit === null}
            disabled={disabled}
            onChange={setMessages}
          />
        </Flex>
      </Flex>
    </Modal>
  );
}

function parseLimit(value: string, max: number): number | null {
  const limit = Number(value);
  return /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value) &&
    Number.isSafeInteger(limit) &&
    limit >= 1 &&
    limit <= max
    ? limit
    : null;
}

function LimitField({
  label,
  hint,
  max,
  value,
  invalid,
  disabled,
  onChange
}: {
  label: string;
  hint: string;
  max: number;
  value: string;
  invalid: boolean;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const hintId = useId();
  return (
    <Flex vertical gap={4}>
      <Flex justify="space-between" gap="middle" align="center">
        <Typography.Text strong>{label}</Typography.Text>
        <InputNumber<string>
          aria-label={label}
          aria-describedby={hintId}
          aria-invalid={invalid}
          stringMode
          min="1"
          max={String(max)}
          precision={0}
          changeOnBlur={false}
          status={invalid ? 'error' : undefined}
          value={value}
          disabled={disabled}
          style={{ width: 96, flex: 'none' }}
          // Validate the typed text before InputNumber normalizes it.
          formatter={() => value}
          onInput={onChange}
          onStep={onChange}
        />
      </Flex>
      <Typography.Text
        id={hintId}
        type={invalid ? 'danger' : 'secondary'}
        className={styles.settingsHint}
      >
        {hint}
      </Typography.Text>
    </Flex>
  );
}
