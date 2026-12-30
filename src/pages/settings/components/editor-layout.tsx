import {
  IconFont,
  ScrollSpyTabs,
  SectionHeader,
  StatusDot
} from '@gpustack/core-ui';
import { Button, Collapse, Flex, Typography } from 'antd';
import { createStyles } from 'antd-style';
import type { ReactNode, Ref } from 'react';
import { useSettingText } from './fields';

export const settingsScrollbar = `
  scrollbar-width: thin;
  scrollbar-color: var(--color-scrollbar-thumb) transparent;
  &::-webkit-scrollbar {
    width: var(--scrollbar-size);
  }
  &::-webkit-scrollbar-thumb {
    background-color: var(--color-scrollbar-thumb);
    border-radius: 4px;
  }
  &::-webkit-scrollbar-track {
    background-color: transparent;
  }
`;

export const useEditorStyles = createStyles(({ css }) => ({
  editor: css`
    height: 100%;
    min-width: 0;
    overflow-wrap: anywhere;
  `,
  header: css`
    & > button.ant-btn {
      height: 36px;
    }
  `,
  priorityDivider: css`
    &.ant-divider {
      margin: var(--ant-margin) 0 var(--ant-margin-lg);
    }
  `,
  logDivider: css`
    &.ant-divider {
      margin: 0;
    }
  `,
  heading: css`
    margin: 0;
    font-size: 18px;
    font-weight: var(--font-weight-medium);
    line-height: 26px;
  `,
  body: css`
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    scrollbar-gutter: stable;
    padding-inline-end: var(--ant-padding-xs);
    ${settingsScrollbar}
  `,
  panels: css`
    & > .ant-collapse-item + .ant-collapse-item {
      margin-top: var(--ant-margin-lg);
    }
  `,
  panelBody: css`
    border-top: 1px solid var(--ant-color-border-secondary);
    padding-top: 20px;
    font-size: var(--ant-font-size);
    line-height: var(--ant-line-height);

    label,
    .ant-typography-secondary {
      font-size: 13px;
      line-height: 20px;
    }
    label .ant-typography {
      line-height: inherit;
    }
    .ant-typography-secondary {
      color: var(--ant-color-text-secondary);
    }
    .ant-typography strong {
      font-weight: var(--font-weight-medium);
    }
  `,
  footer: css`
    padding-top: var(--ant-padding-xxs);
    & button {
      min-width: 120px;
    }
  `,
  footerActions: css`
    margin-inline-start: auto;
  `,
  // The global confirm style hides titles, including the action and group.
  confirm: css`
    & .ant-modal-confirm-title {
      display: block;
    }
  `
}));

export function EditorHeader({
  title,
  description,
  dirty = false,
  children
}: {
  title: string;
  description: string;
  dirty?: boolean;
  children?: ReactNode;
}) {
  const { styles } = useEditorStyles();
  const t = useSettingText();
  return (
    <Flex
      className={styles.header}
      align="flex-start"
      justify="space-between"
      gap="middle"
      wrap
    >
      <Flex vertical gap="small">
        <Flex align="center" gap="middle" wrap>
          <h3 className={styles.heading}>{title}</h3>
          {dirty && (
            <StatusDot
              statusValue={{ status: 'warning', text: t('unsaved') }}
            />
          )}
        </Flex>
        <Typography.Text type="secondary">{description}</Typography.Text>
      </Flex>
      {children}
    </Flex>
  );
}

type Panel = {
  key: string;
  icon: string;
  label: string;
  description?: string;
  badge?: ReactNode;
  summary?: ReactNode;
  children: ReactNode;
};

export type PanelNavigation = { handleTargetChange: (key: string) => void };

export function EditorPanels({
  panels,
  open,
  setOpen,
  navigation
}: {
  panels: Panel[];
  open: string[];
  setOpen: (keys: string[]) => void;
  navigation?: Ref<PanelNavigation>;
}) {
  const { styles } = useEditorStyles();
  return (
    <ScrollSpyTabs
      ref={navigation}
      segmentedTop={{ top: 0, offsetTop: 0 }}
      scrollOffset={16}
      activeKey={open}
      setActiveKey={setOpen}
      segmentOptions={panels.map(({ key, label }) => ({
        label,
        value: key,
        field: key
      }))}
    >
      <Collapse
        ghost
        className={styles.panels}
        expandIconPlacement="end"
        styles={{
          header: {
            alignItems: 'center',
            padding: 'var(--ant-padding) var(--ant-padding-lg)'
          },
          title: { minWidth: 0 },
          body: { padding: '0 var(--ant-padding-lg) var(--ant-padding-lg)' }
        }}
        activeKey={open}
        onChange={setOpen}
        items={panels.map(
          ({ key, label, icon, description, badge, summary, children }) => ({
            key,
            style: {
              border: '1px solid var(--ant-color-border)',
              borderRadius: 'var(--ant-border-radius-lg)'
            },
            children: <div className={styles.panelBody}>{children}</div>,
            label: (
              <SectionHeader
                data-field={key}
                icon={<IconFont type={icon} />}
                title={
                  <Flex component="span" gap="small" align="center" wrap>
                    {label}
                    {badge}
                  </Flex>
                }
                description={
                  !open.includes(key) && summary ? summary : description
                }
                style={{
                  alignItems: 'center',
                  paddingBottom: 0,
                  borderBottom: 0,
                  margin: 0
                }}
              />
            )
          })
        )}
      />
    </ScrollSpyTabs>
  );
}

export function EditorFooter({
  readOnly,
  cancelDisabled,
  saveDisabled,
  saving,
  onCancel,
  onSave,
  children
}: {
  readOnly: boolean;
  cancelDisabled: boolean;
  saveDisabled: boolean;
  saving: boolean;
  onCancel: () => void;
  onSave: () => void;
  children?: ReactNode;
}) {
  const { styles } = useEditorStyles();
  const t = useSettingText();
  return (
    <Flex
      align="center"
      justify="space-between"
      gap="small"
      wrap
      className={styles.footer}
    >
      <div>
        {readOnly ? (
          <Typography.Text type="secondary">{t('readOnly')}</Typography.Text>
        ) : (
          children
        )}
      </div>
      {!readOnly && (
        <Flex gap="middle" wrap className={styles.footerActions}>
          <Button disabled={cancelDisabled} onClick={onCancel}>
            {t('common.button.discardChange')}
          </Button>
          <Button
            type="primary"
            disabled={saveDisabled}
            loading={saving}
            onClick={onSave}
          >
            {t('common.button.save')}
          </Button>
        </Flex>
      )}
    </Flex>
  );
}
