import { InputNumber, useSubmitLock } from '@gpustack/core-ui';
import { useAccess, useIntl } from '@umijs/max';
import {
  Alert,
  Button,
  Descriptions,
  Flex,
  Modal,
  InputNumber as PlainInputNumber,
  Skeleton,
  Switch,
  Typography,
  message
} from 'antd';
import { useEffect, useRef, useState } from 'react';
import {
  queryArtifactStorageCapacity,
  updateArtifactStorageCapacity
} from '../apis';
import type { ArtifactStorageCapacity } from '../config/artifact-storage-types';
import {
  MAX_CAPACITY_GIB,
  MIN_CAPACITY_GIB,
  capacityGiBValue,
  capacityLimitBytes,
  formatCapacityBytes
} from '../utils/artifact-capacity';

function capacityState(data: ArtifactStorageCapacity) {
  return {
    open: true,
    loading: false,
    data,
    error: null,
    unlimited: data.unlimited,
    limit: data.max_bytes ? capacityGiBValue(data.max_bytes) : null,
    invalid: false
  };
}

export function useArchiveStorage({
  saving,
  inline = false,
  onEdit
}: {
  saving: boolean;
  inline?: boolean;
  onEdit?: () => void;
}) {
  const { canSeeAdmin } = useAccess();
  const intl = useIntl();
  const sequence = useRef(0);
  const request = useRef<AbortController>();
  const [state, setState] = useState<{
    open: boolean;
    loading: boolean;
    data: ArtifactStorageCapacity | null;
    error: 'loadFailed' | 'saveFailed' | 'permission' | null;
    unlimited: boolean;
    limit: string | null;
    invalid: boolean;
  }>({
    open: false,
    loading: false,
    data: null,
    error: null,
    unlimited: true,
    limit: null,
    invalid: false
  });
  const t = (key: string, values?: Record<string, number | string>) =>
    intl.formatMessage({ id: `benchmark.storage.${key}` }, values);

  useEffect(() => {
    if (canSeeAdmin && inline) {
      void load();
    } else if (!canSeeAdmin) {
      sequence.current++;
      request.current?.abort();
      setState((current) => ({ ...current, open: false, data: null }));
    }
    return () => {
      sequence.current++;
      request.current?.abort();
    };
  }, [canSeeAdmin, inline]);

  async function load() {
    if (!canSeeAdmin) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const current = ++sequence.current;
    setState((previous) => ({
      ...previous,
      open: true,
      loading: true,
      data: null,
      error: null,
      invalid: false
    }));
    try {
      const data = await queryArtifactStorageCapacity(controller.signal);
      if (current !== sequence.current || controller.signal.aborted) return;
      setState(capacityState(data));
    } catch (error) {
      if (current !== sequence.current || controller.signal.aborted) return;
      const denied = [401, 403].includes((error as any)?.response?.status);
      setState((previous) => ({
        ...previous,
        loading: false,
        data: null,
        error: denied ? 'permission' : 'loadFailed'
      }));
    }
  }

  const close = () => {
    sequence.current++;
    request.current?.abort();
    setState((previous) => ({ ...previous, open: false }));
  };
  const bytes = capacityLimitBytes(state.unlimited, state.limit);
  const invalid =
    state.invalid || (!state.unlimited && state.limit != null && bytes == null);
  const belowUsage =
    !!state.data && bytes != null && bytes > 0 && bytes < state.data.used_bytes;
  const disabled = saving || state.error === 'permission';
  const canSave =
    !!state.data && !state.loading && !invalid && bytes != null && !disabled;

  function edit(change: { unlimited?: boolean; limit?: string | null }) {
    if (disabled) return;
    onEdit?.();
    setState((previous) => ({
      ...previous,
      ...change,
      invalid: false,
      error: null
    }));
  }

  function reset() {
    if (!state.data) return;
    setState({
      ...capacityState(state.data),
      error: state.error === 'permission' ? 'permission' : null
    });
  }

  function validate() {
    if (bytes == null) setState((previous) => ({ ...previous, invalid: true }));
    return canSave;
  }

  async function save() {
    if (!canSeeAdmin || !canSave || bytes == null) return false;
    const current = sequence.current;
    try {
      const data = await updateArtifactStorageCapacity(bytes);
      if (current !== sequence.current) return false;
      if (inline) setState(capacityState(data));
      return true;
    } catch (error) {
      if (current !== sequence.current) return false;
      const denied = [401, 403].includes((error as any)?.response?.status);
      setState((previous) => ({
        ...previous,
        error: denied ? 'permission' : 'saveFailed'
      }));
      return false;
    }
  }

  const LimitInput = inline ? PlainInputNumber : InputNumber;
  const limitLabel = t('limit') + ' (GiB)';
  const fields = (
    <Flex vertical gap="middle">
      {state.loading && <Skeleton active paragraph={{ rows: 3 }} />}
      {!!state.error && (
        <Alert
          type="error"
          title={t(state.error)}
          showIcon
          action={
            state.error === 'loadFailed' ? (
              <Button size="small" onClick={() => void load()}>
                {t('reload')}
              </Button>
            ) : undefined
          }
        />
      )}
      {!!state.data && (
        <>
          <Descriptions
            size="small"
            column={inline ? 2 : 1}
            items={[
              {
                key: 'used',
                label: inline ? (
                  <span title={t('scope')}>{t('used')}</span>
                ) : (
                  t('used')
                ),
                children: formatCapacityBytes(state.data.used_bytes)
              },
              ...(state.data.remaining_bytes == null
                ? []
                : [
                    {
                      key: 'remaining',
                      label: t('remaining'),
                      children: formatCapacityBytes(state.data.remaining_bytes)
                    }
                  ])
            ]}
          />
          {['warning', 'full'].includes(state.data.state) && (
            <Alert
              type={state.data.state === 'full' ? 'error' : 'warning'}
              title={t(state.data.state, {
                threshold: state.data.warning_threshold_percent
              })}
              showIcon
            />
          )}
          <Flex align="center" justify="space-between" gap="small">
            <Flex vertical gap={4}>
              <label
                htmlFor="benchmark-storage-unlimited"
                style={{ fontWeight: 'var(--font-weight-medium)' }}
              >
                {t('unlimited')}
              </label>
              <Typography.Text
                type="secondary"
                id="benchmark-storage-limit-help"
              >
                {t('policy')}
              </Typography.Text>
            </Flex>
            <Switch
              id="benchmark-storage-unlimited"
              checked={state.unlimited}
              disabled={disabled}
              onChange={(unlimited) => edit({ unlimited })}
            />
          </Flex>
          {!state.unlimited && (
            <Flex vertical gap="small">
              {inline && (
                <label htmlFor="benchmark-storage-limit">
                  {limitLabel}
                  <Typography.Text type="danger"> *</Typography.Text>
                </label>
              )}
              <LimitInput
                id="benchmark-storage-limit"
                {...(!inline && {
                  label: limitLabel,
                  alwaysFocus: true,
                  isInFormItems: false
                })}
                required
                aria-label={t('limit')}
                aria-invalid={invalid}
                aria-describedby="benchmark-storage-limit-help"
                stringMode
                changeOnBlur={false}
                value={state.limit}
                min={MIN_CAPACITY_GIB}
                max={MAX_CAPACITY_GIB}
                step="1"
                disabled={disabled}
                status={invalid ? 'error' : undefined}
                style={{ width: '100%' }}
                onChange={(limit) =>
                  edit({ limit: limit == null ? null : String(limit) })
                }
                onInput={(limit) => edit({ limit })}
              />
              {invalid && (
                <Typography.Text type="danger" role="alert">
                  {t('invalid')}
                </Typography.Text>
              )}
            </Flex>
          )}
          {belowUsage && (
            <Alert type="warning" title={t('belowUsage')} showIcon />
          )}
          {!inline && (
            <Typography.Text type="secondary">{t('scope')}</Typography.Text>
          )}
        </>
      )}
    </Flex>
  );
  return {
    visible: canSeeAdmin,
    open: state.open,
    title: t(inline ? 'panel' : 'title'),
    fields,
    loaded: !!state.data,
    denied: state.error === 'permission',
    dirty: canSeeAdmin && !!state.data && bytes !== state.data.max_bytes,
    canSave,
    load,
    close,
    reset,
    validate,
    save
  };
}

export default function ArchiveStorageSettings() {
  const intl = useIntl();
  const { loading: saving, guard, run } = useSubmitLock();
  const archive = useArchiveStorage({ saving });
  if (!archive.visible) return null;
  const save = () => {
    if (!archive.validate()) return;
    guard(() => {
      void run(async () => {
        if (await archive.save()) {
          message.success(intl.formatMessage({ id: 'common.message.success' }));
          archive.close();
        }
      });
    });
  };
  return (
    <>
      <Button onClick={() => void archive.load()}>{archive.title}</Button>
      <Modal
        title={archive.title}
        open={archive.open}
        width={480}
        onCancel={archive.close}
        onOk={save}
        okText={intl.formatMessage({ id: 'common.button.save' })}
        cancelText={intl.formatMessage({ id: 'common.button.cancel' })}
        okButtonProps={{ disabled: !archive.canSave }}
        confirmLoading={saving}
        maskClosable={false}
        destroyOnHidden
      >
        {archive.fields}
      </Modal>
    </>
  );
}
