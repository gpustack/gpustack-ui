// Filter and select models in the composer. Persist choices through useAssistantModel.

import {
  CheckOutlined,
  DownOutlined,
  ReloadOutlined,
  SearchOutlined
} from '@ant-design/icons';
import { OverlayScroller } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import {
  Alert,
  Button,
  Flex,
  Input,
  Popover,
  Spin,
  Tooltip,
  Typography
} from 'antd';
import { useId, useRef, useState } from 'react';
import {
  assistantModelKey,
  type AssistantModel,
  type AssistantModels
} from './api';
import AssistantLink from './assistant-link';
import styles from './index.module.less';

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
        type="text"
        block
        aria-pressed={selected}
        onClick={() => {
          onSelect(model);
          closeAndFocusTrigger();
        }}
        className={
          selected
            ? `${styles.pickerOption} ${styles.pickerOptionSelected}`
            : styles.pickerOption
        }
      >
        <Typography.Text
          ellipsis={{ tooltip: model.model }}
          style={{ color: 'inherit', minWidth: 0 }}
        >
          {model.model}
        </Typography.Text>
        {selected && <CheckOutlined className={styles.pickerCheckIcon} />}
      </Button>
    );
  };

  const navigate = () => {
    handleOpenChange(false);
  };

  const showSearchBar = list.status !== 'loaded' || hasModels;
  const refreshLabel = intl.formatMessage({ id: 'common.button.refresh' });

  return (
    <Popover
      trigger="click"
      placement="topRight"
      open={open && !disabled}
      onOpenChange={handleOpenChange}
      destroyOnHidden
      arrow={false}
      classNames={{ root: styles.pickerPopover }}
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
            style={{
              width: hasModels
                ? 'min(340px, calc(100vw - 48px))'
                : 'min(280px, calc(100vw - 48px))'
            }}
          >
            {showSearchBar && (
              <div className={styles.pickerSearchBar}>
                <Input
                  autoFocus
                  allowClear
                  variant="borderless"
                  prefix={<SearchOutlined />}
                  value={query}
                  aria-label={t('composer.search')}
                  placeholder={t('composer.search')}
                  onChange={(event) => setQuery(event.target.value)}
                />
                <Tooltip title={refreshLabel}>
                  <Button
                    size="small"
                    type="text"
                    aria-label={refreshLabel}
                    className={styles.pickerRefreshBtn}
                    icon={<ReloadOutlined spin={list.status === 'loading'} />}
                    onClick={onRefresh}
                  />
                </Tooltip>
              </div>
            )}
            <OverlayScroller
              maxHeight="min(280px, 35vh)"
              style={{ padding: 0 }}
            >
              <Flex
                vertical
                gap={4}
                className={
                  models && !hasModels ? styles.popoverEmpty : styles.pickerList
                }
              >
                {list.status === 'loading' && (
                  <Flex justify="center" style={{ paddingBlock: 12 }}>
                    <Spin size="small" />
                  </Flex>
                )}
                {list.status === 'error' && (
                  <Flex
                    vertical
                    align="start"
                    gap="small"
                    style={{ padding: 6 }}
                  >
                    <Alert
                      type="error"
                      showIcon
                      title={t('settings.loadFailed')}
                    />
                    <Button size="small" onClick={onRefresh}>
                      {t('composer.retry')}
                    </Button>
                  </Flex>
                )}
                {models &&
                  !deployments?.length &&
                  !providers?.length &&
                  (hasModels ? (
                    <Typography.Text
                      type="secondary"
                      className={styles.popoverGroupTitle}
                    >
                      {t('composer.noMatches')}
                    </Typography.Text>
                  ) : (
                    <Flex vertical gap="small">
                      <Flex align="center" justify="space-between" gap="small">
                        <Typography.Text type="secondary">
                          {t('composer.noModels')}
                        </Typography.Text>
                        <Tooltip title={refreshLabel}>
                          <Button
                            size="small"
                            type="text"
                            aria-label={refreshLabel}
                            className={styles.pickerRefreshBtn}
                            icon={<ReloadOutlined />}
                            onClick={onRefresh}
                          />
                        </Tooltip>
                      </Flex>
                      {canManageModels && (
                        <Flex gap="middle" wrap>
                          <AssistantLink
                            to="/models/deployments"
                            onClick={navigate}
                          >
                            {t('onboarding.deployModel')}
                          </AssistantLink>
                          <AssistantLink
                            to="/gateway/providers"
                            onClick={navigate}
                          >
                            {t('onboarding.addProvider')}
                          </AssistantLink>
                        </Flex>
                      )}
                    </Flex>
                  ))}
                {!!deployments?.length && (
                  <Flex vertical gap={2}>
                    <Typography.Text
                      type="secondary"
                      className={styles.popoverGroupTitle}
                    >
                      {t('composer.deployments')}
                    </Typography.Text>
                    {deployments.map(renderModel)}
                  </Flex>
                )}
                {!!providers?.length && (
                  <Flex vertical gap={4}>
                    <Typography.Text
                      type="secondary"
                      className={styles.popoverGroupTitle}
                    >
                      {t('composer.providers')}
                    </Typography.Text>
                    {providers.map((provider) => (
                      <Flex vertical gap={2} key={provider.id}>
                        <Typography.Text
                          type="secondary"
                          className={styles.popoverSubgroupTitle}
                        >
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
        size="small"
        type="text"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open && !disabled}
        aria-controls={open && !disabled ? panelId : undefined}
        icon={<DownOutlined style={{ fontSize: 11 }} />}
        iconPlacement="end"
        title={modelLabel}
        className={
          selection
            ? styles.modelTrigger
            : `${styles.modelTrigger} ${styles.modelTriggerUnset}`
        }
      >
        <Typography.Text ellipsis style={{ minWidth: 0, color: 'inherit' }}>
          {modelLabel}
        </Typography.Text>
      </Button>
    </Popover>
  );
}
