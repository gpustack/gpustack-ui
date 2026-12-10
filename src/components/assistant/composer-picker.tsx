// Filter and select models in the composer. Persist choices through useAssistantModel.

import { CheckOutlined, DownOutlined, SearchOutlined } from '@ant-design/icons';
import { OverlayScroller } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Alert, Button, Flex, Input, Popover, Spin, Typography } from 'antd';
import { useId, useRef, useState } from 'react';
import {
  assistantModelKey,
  type AssistantModel,
  type AssistantModels
} from './api';
import AssistantLink from './assistant-link';

export type AssistantModelList =
  | { status: 'loading' | 'error' }
  | { status: 'loaded'; models: AssistantModels };

type ComposerPickerProps = {
  list: AssistantModelList;
  selection?: AssistantModel;
  disabled: boolean;
  canManageModels: boolean;
  onSelect: (model: AssistantModel) => void;
  onRefresh: () => void;
};

export default function ComposerPicker({
  list,
  selection,
  disabled,
  canManageModels,
  onSelect,
  onRefresh
}: ComposerPickerProps) {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id: `assistant.${id}` });
  const modelLabel = selection?.model ?? t('settings.choose');
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setQuery('');
      onRefresh();
    }
  };

  const closeAndFocusTrigger = () => {
    handleOpenChange(false);
    triggerRef.current?.focus();
  };

  const search = query.trim().toLowerCase();
  const matches = (value: string) => value.toLowerCase().includes(search);
  const models = list.status === 'loaded' ? list.models : undefined;
  const hasModels =
    !!models?.deployments.length ||
    models?.providers.some(({ models }) => models.length > 0);
  const deployments = models?.deployments.filter(({ model }) => matches(model));
  const providers = models?.providers
    .map((provider) => ({
      ...provider,
      models: matches(provider.name)
        ? provider.models
        : provider.models.filter(matches)
    }))
    .filter(({ models }) => models.length);
  const selectedKey = selection && assistantModelKey(selection);

  const renderModel = (model: AssistantModel) => {
    const key = assistantModelKey(model);
    const selected = key === selectedKey;
    return (
      <Button
        key={key}
        color={selected ? 'primary' : 'default'}
        variant={selected ? 'filled' : 'text'}
        block
        aria-pressed={selected}
        onClick={() => {
          onSelect(model);
          closeAndFocusTrigger();
        }}
        style={{ justifyContent: 'space-between' }}
      >
        <Typography.Text
          ellipsis={{ tooltip: model.model }}
          style={{ color: 'inherit', minWidth: 0 }}
        >
          {model.model}
        </Typography.Text>
        {selected && <CheckOutlined />}
      </Button>
    );
  };

  const navigate = () => {
    handleOpenChange(false);
  };

  return (
    <Popover
      trigger="click"
      placement="topRight"
      open={open && !disabled}
      onOpenChange={handleOpenChange}
      destroyOnHidden
      content={
        <div
          id={panelId}
          role="dialog"
          aria-label={t('composer.options')}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation();
              closeAndFocusTrigger();
            }
          }}
        >
          <Flex
            vertical
            gap="small"
            style={{ width: 'min(360px, calc(100vw - 48px))' }}
          >
            <Input
              autoFocus
              allowClear
              prefix={<SearchOutlined />}
              value={query}
              aria-label={t('composer.search')}
              placeholder={t('composer.search')}
              onChange={(event) => setQuery(event.target.value)}
            />
            <OverlayScroller
              maxHeight="min(280px, 35vh)"
              style={{ padding: 0 }}
            >
              <Flex vertical gap="small">
                {list.status === 'loading' && <Spin size="small" />}
                {list.status === 'error' && (
                  <Flex vertical align="start" gap="small">
                    <Alert
                      type="error"
                      showIcon
                      title={t('settings.loadFailed')}
                    />
                    <Button size="large" onClick={onRefresh}>
                      {t('composer.retry')}
                    </Button>
                  </Flex>
                )}
                {models &&
                  !deployments?.length &&
                  !providers?.length &&
                  (hasModels ? (
                    <Typography.Text type="secondary">
                      {t('composer.noMatches')}
                    </Typography.Text>
                  ) : (
                    <Flex vertical gap="small">
                      <Typography.Text type="secondary">
                        {t('composer.noModels')}
                      </Typography.Text>
                      {canManageModels && (
                        <Flex gap="small" wrap>
                          <AssistantLink
                            to="/models/deployments"
                            onClick={navigate}
                          >
                            {intl.formatMessage({
                              id: 'menu.models.deployment'
                            })}
                          </AssistantLink>
                          <AssistantLink
                            to="/gateway/providers"
                            onClick={navigate}
                          >
                            {intl.formatMessage({
                              id: 'menu.gateway.providers'
                            })}
                          </AssistantLink>
                        </Flex>
                      )}
                    </Flex>
                  ))}
                {!!deployments?.length && (
                  <Flex vertical>
                    <Typography.Text type="secondary">
                      {t('composer.deployments')}
                    </Typography.Text>
                    {deployments.map(renderModel)}
                  </Flex>
                )}
                {!!providers?.length && (
                  <Flex vertical gap="small">
                    <Typography.Text type="secondary">
                      {t('composer.providers')}
                    </Typography.Text>
                    {providers.map((provider) => (
                      <Flex
                        vertical
                        key={provider.id}
                        style={{ paddingInlineStart: 'var(--ant-padding-xs)' }}
                      >
                        <Typography.Text type="secondary">
                          {provider.name}
                        </Typography.Text>
                        {provider.models.map((model) =>
                          renderModel({
                            source: 'provider',
                            provider_id: provider.id,
                            model
                          })
                        )}
                      </Flex>
                    ))}
                  </Flex>
                )}
              </Flex>
            </OverlayScroller>
          </Flex>
        </div>
      }
    >
      <Button
        ref={triggerRef}
        disabled={disabled}
        color={selection ? 'default' : 'primary'}
        variant="outlined"
        aria-haspopup="dialog"
        aria-expanded={open && !disabled}
        aria-controls={open && !disabled ? panelId : undefined}
        icon={<DownOutlined />}
        iconPlacement="end"
        title={modelLabel}
        style={{
          justifyContent: 'space-between',
          minWidth: 'var(--ant-control-height-lg)',
          maxWidth: '100%',
          paddingInline: 'var(--ant-padding-xs)'
        }}
      >
        <Typography.Text
          ellipsis
          style={{ minWidth: 0, color: selection ? undefined : 'inherit' }}
        >
          {modelLabel}
        </Typography.Text>
      </Button>
    </Popover>
  );
}
