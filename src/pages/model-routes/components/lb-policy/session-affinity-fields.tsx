import { CheckOutlined, DownOutlined, PlusOutlined } from '@ant-design/icons';
import { Input as CoreInput } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Dropdown, Flex, Form, Tag, Tooltip, Typography } from 'antd';
import { useState } from 'react';
import { DEFAULT_SESSION_KEYS, SESSION_KEY_SOURCE } from '../../config';
import type { FormData } from '../../config/types';
import type { SessionKeyFormItem } from '../../utils/lb-plugins';
import PolicyPluginSection from './policy-plugin-section';

const SESSION_KEYS_PATH: ['plugins', 'session-affinity', 'sessionKeys'] = [
  'plugins',
  'session-affinity',
  'sessionKeys'
];

const FieldRegistrar = ({ children }: { children?: React.ReactNode }) => (
  <>{children}</>
);

// The ruled field, registered hidden: a bare setFieldValue writes the store
// without ever mounting a Form.Item, so the rule needs a registration to
// take part in validateFields.
const SessionKeysRegistrar = () => {
  const intl = useIntl();
  const form = Form.useFormInstance<FormData>();
  const enabled = Form.useWatch(
    ['plugins', 'session-affinity', 'enabled'],
    form
  );
  return (
    <Form.Item
      name={SESSION_KEYS_PATH}
      hidden
      noStyle
      rules={[
        {
          validator(rule, value) {
            if (!enabled) {
              return Promise.resolve();
            }
            if (!value?.length) {
              return Promise.reject(
                intl.formatMessage({ id: 'routes.lb.sessionKeys.required' })
              );
            }
            if (value.some((item: SessionKeyFormItem) => !item?.key?.trim())) {
              return Promise.reject(
                intl.formatMessage({
                  id: 'routes.lb.sessionKeys.keyRequired'
                })
              );
            }
            return Promise.resolve();
          }
        }
      ]}
    >
      <FieldRegistrar />
    </Form.Item>
  );
};

// The card body, edited in place (only while the plugin is enabled): the
// configured keys as tags coloured by their source, plus an add row below
// them, shown only while adding: `[key [Header▾]] [✓]` (the source is the
// key input's unit block, a dropdown over its label -- the header-condition
// shape), committed
// by ✓ or Enter, dismissed by Esc. A tag's × removes it; its hover text
// names the source. Changing a key's source is remove-and-add-again.
// Every change writes the store at once, so validation is always looking at
// what the user sees.
const SessionKeysTags = () => {
  const intl = useIntl();
  const form = Form.useFormInstance<FormData>();
  const keys: SessionKeyFormItem[] =
    Form.useWatch(SESSION_KEYS_PATH, form) || [];
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  // Sticks across adds: keys added in a row usually share a source.
  const [source, setSource] = useState<string>(SESSION_KEY_SOURCE.header);

  const updateKeys = (next: SessionKeyFormItem[]) => {
    form.setFieldValue(SESSION_KEYS_PATH, next);
    if (form.getFieldError(SESSION_KEYS_PATH).length) {
      form.validateFields([SESSION_KEYS_PATH]).catch(() => {});
    }
  };

  const isBodyKey = (item: SessionKeyFormItem) =>
    item?.type === SESSION_KEY_SOURCE.bodyKey;
  const sourceLabel = (item: SessionKeyFormItem) =>
    intl.formatMessage({
      id: isBodyKey(item)
        ? 'routes.lb.sessionKeys.source.bodyKey'
        : 'routes.lb.sessionKeys.source.header'
    });
  const sourceId = (type: string) =>
    type === SESSION_KEY_SOURCE.bodyKey
      ? 'routes.lb.sessionKeys.source.bodyKey'
      : 'routes.lb.sessionKeys.source.header';
  const sourceMenu = {
    items: [SESSION_KEY_SOURCE.header, SESSION_KEY_SOURCE.bodyKey].map(
      (value) => ({
        key: value,
        label: intl.formatMessage({ id: sourceId(value) })
      })
    ),
    onClick: ({ key }: { key: string }) => setSource(key)
  };

  const commitAdd = () => {
    const key = draft.trim();
    if (!key) {
      return;
    }
    updateKeys([
      ...keys,
      {
        type: source,
        key
      }
    ]);
    setDraft('');
    setAdding(false);
  };

  const cancelAdd = () => {
    setDraft('');
    setAdding(false);
  };

  return (
    <>
      <Flex align="center" gap={4} wrap>
        <Typography.Text
          type="secondary"
          style={{ fontSize: 'var(--ant-font-size-sm)' }}
        >
          {intl.formatMessage({ id: 'routes.lb.sessionKeys' })}:
        </Typography.Text>
        {keys.map((item: SessionKeyFormItem, index: number) => (
          <Tooltip
            key={index}
            title={`${sourceLabel(item)}: ${item?.key?.trim() ?? ''}`}
          >
            <Tag
              color={isBodyKey(item) ? 'purple' : 'blue'}
              closable
              style={{ marginInlineEnd: 0 }}
              // preventDefault keeps the tag from hiding itself: the list
              // is keyed by index, so with the Tag hidden on its own and the
              // row removed after it, the next tag would reuse this one's
              // instance -- gone from the screen, still in the form.
              onClose={(e) => {
                e.preventDefault();
                updateKeys(keys.filter((_k, i) => i !== index));
              }}
            >
              {item?.key?.trim() ||
                intl.formatMessage({ id: 'common.table.name' })}
            </Tag>
          </Tooltip>
        ))}
      </Flex>
      <Flex align="center" gap={4} style={{ marginTop: 4 }} wrap>
        {adding ? (
          <>
            <CoreInput.Input
              trim={false}
              autoFocus
              value={draft}
              placeholder={intl.formatMessage({
                id: 'routes.lb.sessionKeys.keyPlaceholder'
              })}
              style={{ width: 260 }}
              addAfter={
                <Dropdown trigger={['click']} menu={sourceMenu}>
                  <Flex
                    component="span"
                    align="center"
                    gap={4}
                    style={{ cursor: 'pointer', userSelect: 'none' }}
                  >
                    {intl.formatMessage({ id: sourceId(source) })}
                    <DownOutlined style={{ fontSize: 10 }} />
                  </Flex>
                </Dropdown>
              }
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setDraft(e.target.value)
              }
              onPressEnter={commitAdd}
              onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                if (e.key === 'Escape') {
                  cancelAdd();
                }
              }}
            />
            <Button
              type="text"
              size="small"
              aria-label={intl.formatMessage({ id: 'common.button.confirm' })}
              title={intl.formatMessage({ id: 'common.button.confirm' })}
              icon={<CheckOutlined />}
              disabled={!draft.trim()}
              onClick={commitAdd}
            />
          </>
        ) : (
          // A real button, not a clickable tag: the add entry must be
          // reachable by keyboard and named for screen readers.
          <Button
            type="dashed"
            size="small"
            icon={<PlusOutlined />}
            onClick={() => setAdding(true)}
          >
            {intl.formatMessage({ id: 'common.button.add' })}
          </Button>
        )}
      </Flex>
      {/* The hidden field's error (SessionKeysRegistrar keeps the rules),
          surfaced where it is fixed: the last tag's (x) leaves an enabled
          plugin with no keys, which is refused on submit -- and a failed
          submit only scrolls to the section. Re-rendered on every store
          change so adding a key clears it. */}
      <Form.Item noStyle shouldUpdate={() => true}>
        {() => (
          <Typography.Paragraph type="danger" style={{ marginBottom: 0 }}>
            <Form.ErrorList errors={form.getFieldError(SESSION_KEYS_PATH)} />
          </Typography.Paragraph>
        )}
      </Form.Item>
    </>
  );
};

const SessionAffinityFields = ({
  showWeight = false
}: {
  showWeight?: boolean;
}) => {
  const form = Form.useFormInstance<FormData>();
  const enabled = !!Form.useWatch(
    ['plugins', 'session-affinity', 'enabled'],
    form
  );

  const handleSwitchChange = (checked: boolean) => {
    if (!checked) {
      // Keys belong to an enabled plugin: dropping them on disable keeps the
      // payload free of a stale configuration and the card free of tags the
      // user can no longer edit.
      form.setFieldValue(SESSION_KEYS_PATH, []);
      return;
    }
    const keys = form.getFieldValue(SESSION_KEYS_PATH);
    if (!keys || keys.length === 0) {
      form.setFieldValue(
        SESSION_KEYS_PATH,
        DEFAULT_SESSION_KEYS.map((item) => ({ ...item }))
      );
    }
  };

  return (
    <>
      <SessionKeysRegistrar />
      <PolicyPluginSection
        plugin="session-affinity"
        onSwitchChange={handleSwitchChange}
        summary={enabled ? <SessionKeysTags /> : undefined}
        showWeight={showWeight}
      />
    </>
  );
};

export default SessionAffinityFields;
