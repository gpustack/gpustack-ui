import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons';
import { BaseSelect, MetadataList, ThemeTag } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Flex, Form, Input, Tooltip } from 'antd';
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

const sources = [
  {
    value: SESSION_KEY_SOURCE.header,
    label: 'routes.lb.sessionKeys.source.header'
  },
  {
    value: SESSION_KEY_SOURCE.bodyKey,
    label: 'routes.lb.sessionKeys.source.bodyKey'
  }
];

function SessionKeyErrors() {
  const form = Form.useFormInstance<FormData>();
  return (
    <Form.Item noStyle shouldUpdate>
      {() => <Form.ErrorList errors={form.getFieldError(SESSION_KEYS_PATH)} />}
    </Form.Item>
  );
}

function SessionSummary({ editing }: { editing: boolean }) {
  const intl = useIntl();
  const form = Form.useFormInstance<FormData>();
  const keys: SessionKeyFormItem[] =
    Form.useWatch(SESSION_KEYS_PATH, form) || [];
  const sourceName = (item: SessionKeyFormItem) =>
    intl.formatMessage({
      id:
        item.type === SESSION_KEY_SOURCE.bodyKey
          ? 'routes.lb.sessionKeys.source.bodyKey'
          : 'routes.lb.sessionKeys.source.header'
    });
  const first = keys[0];
  return (
    <>
      {first && (
        <Tooltip
          title={keys
            .map((item) => sourceName(item) + ' ' + item.key)
            .join(' → ')}
        >
          <Flex vertical gap="var(--ant-padding-xxs)">
            <span>
              {intl.formatMessage(
                { id: 'routes.lb.sessionKeys.first' },
                { source: sourceName(first) }
              )}
            </span>
            <Flex align="center" gap="var(--ant-padding-xs)">
              <ThemeTag
                color="blue"
                style={{
                  minWidth: 0,
                  maxWidth: '68%',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  marginInlineEnd: 0
                }}
              >
                {first.key}
              </ThemeTag>
              <span>
                {intl.formatMessage(
                  { id: 'routes.lb.sessionKeys.count' },
                  { count: keys.length }
                )}
              </span>
            </Flex>
          </Flex>
        </Tooltip>
      )}
      {!editing && <SessionKeyErrors />}
    </>
  );
}

function SessionKeyEditor() {
  const intl = useIntl();
  const form = Form.useFormInstance<FormData>();
  const keys: SessionKeyFormItem[] =
    Form.useWatch(SESSION_KEYS_PATH, form) || [];
  const write = (rows: SessionKeyFormItem[]) =>
    form.setFieldValue(SESSION_KEYS_PATH, rows);
  const update = (index: number, change: Partial<SessionKeyFormItem>) =>
    write(keys.map((row, i) => (i === index ? { ...row, ...change } : row)));
  const move = (index: number, by: number) => {
    const rows = [...keys];
    rows.splice(index + by, 0, rows.splice(index, 1)[0]);
    write(rows);
  };
  return (
    <>
      <MetadataList
        label={intl.formatMessage({ id: 'routes.lb.sessionKeys' })}
        dataList={keys}
        btnText={intl.formatMessage({ id: 'routes.lb.sessionKeys.add' })}
        onAdd={() =>
          write([...keys, { type: SESSION_KEY_SOURCE.header, key: '' }])
        }
        onDelete={(index) => write(keys.filter((_, i) => i !== index))}
      >
        {(item: SessionKeyFormItem, index: number) => (
          <Flex style={{ flex: 1, minWidth: 0 }} align="center" gap="small">
            <BaseSelect
              aria-label={intl.formatMessage(
                { id: 'routes.lb.sessionKeys.source' },
                { index: index + 1 }
              )}
              style={{ width: '10em', maxWidth: '40%' }}
              value={item.type}
              options={sources.map(({ value, label }) => ({
                value,
                label: intl.formatMessage({ id: label })
              }))}
              onChange={(type: string) => update(index, { type })}
            />
            <Input
              autoComplete="off"
              style={{ flex: 1, minWidth: 0 }}
              aria-label={intl.formatMessage(
                { id: 'routes.lb.sessionKeys.key' },
                { index: index + 1 }
              )}
              value={item.key}
              placeholder={intl.formatMessage({
                id: 'routes.lb.sessionKeys.keyPlaceholder'
              })}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                update(index, { key: e.target.value })
              }
              onBlur={(e) => {
                const key = e.target.value.trim();
                if (key !== e.target.value) update(index, { key });
              }}
            />
            {[-1, 1].map((by) => {
              const title = intl.formatMessage(
                {
                  id:
                    by === -1
                      ? 'routes.lb.sessionKeys.up'
                      : 'routes.lb.sessionKeys.down'
                },
                { index: index + 1 }
              );
              return (
                <Button
                  size="small"
                  type="text"
                  title={title}
                  aria-label={title}
                  key={by}
                  icon={by === -1 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
                  disabled={index + by < 0 || index + by >= keys.length}
                  onClick={() => move(index, by)}
                />
              );
            })}
          </Flex>
        )}
      </MetadataList>
      <SessionKeyErrors />
    </>
  );
}

const SessionAffinityFields = ({
  showWeight = false
}: {
  showWeight?: boolean;
}) => {
  const [editing, setEditing] = useState(false);
  const form = Form.useFormInstance<FormData>();
  const enabled = !!Form.useWatch(
    ['plugins', 'session-affinity', 'enabled'],
    form
  );
  const handleSwitchChange = (checked: boolean) => {
    if (checked && !form.getFieldValue(SESSION_KEYS_PATH)?.length) {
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
        summary={enabled ? <SessionSummary editing={editing} /> : undefined}
        showWeight={showWeight}
        confirmNames={[SESSION_KEYS_PATH]}
        onOpenChange={setEditing}
      >
        <SessionKeyEditor />
      </PolicyPluginSection>
    </>
  );
};

export default SessionAffinityFields;
