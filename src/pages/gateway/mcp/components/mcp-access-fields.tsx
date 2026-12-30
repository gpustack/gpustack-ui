import { queryUserDirectory } from '@/pages/users/apis';
import UserOptionContent from '@/pages/users/components/user-option-content';
import {
  formatUserOption,
  matchesUserOption
} from '@/pages/users/utils/format-user-option';
import { QuestionCircleOutlined } from '@ant-design/icons';
import {
  AlertBlockInfo,
  CardRadioGroup,
  Transfer as TransferInner
} from '@gpustack/core-ui';
import { useIntl, useModel } from '@umijs/max';
import { Empty, Form, Modal, Spin, Tooltip } from 'antd';
import { createStyles } from 'antd-style';
import { useEffect, useRef, useState } from 'react';
import type {
  McpAccessPolicy,
  McpFormData,
  McpPrincipalAccess
} from '../config/types';

type TransferKey = string | number | bigint;

// Same value the access control modal uses for its user-only grant policy.
const ALLOWED_PRINCIPALS = 'allowed_principals';

const useStyles = createStyles(({ css }) => ({
  // Same treatment as the access control modal's field label.
  label: css`
    display: flex;
    align-items: center;
    gap: 4px;
    font-weight: 500;
    margin-bottom: 16px;
    font-size: 13px;
    color: var(--ant-color-text-secondary);
  `
}));

// One directory user shaped for antd's Transfer, plus the role and status
// flags the cell renders as annotations.
interface UserRow {
  key: number;
  title: string;
  displayName?: string;
  description?: string;
  is_admin: boolean;
  is_active: boolean;
}

// The transfer's selection -> the create request's grant list.
const toPrincipals = (keys: TransferKey[]): McpPrincipalAccess[] =>
  keys.map((key) => ({
    principal_type: 'user',
    principal_id: Number(key)
  }));

// Create-time authorization, sent in the same POST as the server: the access
// policy as the same radio cards the access control modal uses, and under
// allowed_principals a user transfer with the signed-in creator preselected.
// The server default is allowed_principals, so the form opens on it. On edit
// this block is not rendered: the policy and grants are then edited through
// the access control modal instead.
const McpAccessFields: React.FC = () => {
  const intl = useIntl();
  const { styles } = useStyles();
  const form = Form.useFormInstance<McpFormData>();
  const { initialState } = useModel('@@initialState') || {};
  const creator = initialState?.currentUser;
  const creatorId = creator?.id;
  const accessPolicy = Form.useWatch('access_policy', form);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [targetKeys, setTargetKeys] = useState<TransferKey[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // The directory feeds the transfer's left list; loaded once per open.
    queryUserDirectory({ page: -1 })
      .then((res) => {
        setUsers(
          res.items.map((item) => {
            const { label, displayName, description } = formatUserOption(item);
            return {
              key: item.id,
              title: label,
              displayName,
              description,
              is_admin: !!item.is_admin,
              is_active: !!item.is_active
            };
          })
        );
      })
      .catch(() => {
        // The request layer already showed the error toast.
        setUsers([]);
      })
      .finally(() => setLoading(false));
  }, []);

  // Seeded once on mount: `creatorId` comes from initialState and can
  // transition undefined -> defined after this effect already ran (a drawer
  // opened during bootstrap). Re-running would reset the operator's transfer
  // selections, so the seed is latched; the policy opens on the server default
  // either way, and the creator is preselected when the session is known.
  const seededRef = useRef(false);
  useEffect(() => {
    if (seededRef.current) {
      return;
    }
    seededRef.current = true;
    // Opened for create: the server default policy, with the creator as the
    // first principal granted.
    const initial = creatorId === undefined ? [] : [creatorId];
    setTargetKeys(initial);
    form.setFieldsValue({
      access_policy: ALLOWED_PRINCIPALS,
      principals: toPrincipals(initial)
    });
  }, [creatorId, form]);

  // The selection is seeded before the directory answers, so the right list
  // would otherwise show the creator as a bare id for a moment; the signed-in
  // user already has the display fields the row needs.
  const creatorOption = creator ? formatUserOption(creator) : null;
  const creatorRow: UserRow | null =
    creator && creatorOption
      ? {
          key: creator.id,
          title: creatorOption.label,
          displayName: creatorOption.displayName,
          description: creator.username,
          is_admin: !!creator.is_admin,
          is_active: true
        }
      : null;
  const dataSource =
    creatorRow && !users.some((user) => user.key === creatorRow.key)
      ? [creatorRow, ...users]
      : users;

  const handlePolicyChange = async (policy: McpAccessPolicy) => {
    if (policy !== 'public') {
      return;
    }
    // The form store already holds `public` by the time this onChange runs,
    // so the previous policy is the watched value from the last render.
    const previous = accessPolicy;
    const confirmed = await new Promise<boolean>((resolve) => {
      Modal.confirm({
        title: intl.formatMessage({ id: 'mcp.access.public.confirm.title' }),
        content: intl.formatMessage({
          id: 'mcp.access.public.confirm.content'
        }),
        okText: intl.formatMessage({ id: 'common.button.confirm' }),
        cancelText: intl.formatMessage({ id: 'common.button.cancel' }),
        okButtonProps: { danger: true },
        onOk: () => resolve(true),
        onCancel: () => resolve(false)
      });
    });
    if (!confirmed) {
      form.setFieldsValue({
        access_policy: previous ?? ALLOWED_PRINCIPALS
      });
    }
  };

  const handleTransferChange = (nextKeys: TransferKey[]) => {
    setTargetKeys(nextKeys);
    form.setFieldsValue({ principals: toPrincipals(nextKeys) });
  };

  return (
    <>
      <Form.Item name="access_policy" style={{ marginBottom: 16 }}>
        <CardRadioGroup
          ghost
          onChange={handlePolicyChange}
          options={[
            // The safe, server-default policy goes first so the pre-selected
            // recommended option is unambiguous, and it reads 指定主体 to match
            // the list and detail (the same allowed_principals policy).
            {
              label: intl.formatMessage({
                id: 'mcp.policy.allowedPrincipals'
              }),
              description: intl.formatMessage({
                id: 'models.accessSettings.allowedUsers.tips'
              }),
              value: ALLOWED_PRINCIPALS
            },
            {
              label: intl.formatMessage({
                id: 'models.accessSettings.authed'
              }),
              description: intl.formatMessage({
                id: 'models.accessSettings.authed.tips'
              }),
              value: 'authed'
            },
            {
              label: intl.formatMessage({
                id: 'models.accessSettings.public'
              }),
              description: intl.formatMessage({
                id: 'models.accessSettings.public.desc'
              }),
              value: 'public'
            }
          ]}
        />
      </Form.Item>
      {accessPolicy === 'public' && (
        <AlertBlockInfo
          type="danger"
          style={{ marginBlock: '0 12px' }}
          message={intl.formatMessage({
            id: 'models.accessSettings.public.tips'
          })}
        />
      )}
      {accessPolicy === ALLOWED_PRINCIPALS && (
        <>
          <div className={styles.label}>
            {intl.formatMessage({ id: 'models.table.userSelection' })}
            <Tooltip
              title={intl.formatMessage({
                id: 'models.table.userSelection.tips'
              })}
            >
              <QuestionCircleOutlined />
            </Tooltip>
          </div>
          <Spin spinning={loading}>
            <TransferInner
              dataSource={dataSource}
              targetKeys={targetKeys}
              pagination={false}
              titles={[
                null,
                intl.formatMessage({ id: 'models.table.users.selected' })
              ]}
              locale={{
                notFoundContent: [
                  <Empty
                    key="all"
                    description={intl.formatMessage({
                      id: 'models.table.nouserFound'
                    })}
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                  />,
                  <Empty
                    key="selected"
                    description={intl.formatMessage({
                      id: 'models.table.noselected'
                    })}
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                  />
                ]
              }}
              showSearch={{
                placeholder: intl.formatMessage({ id: 'common.filter.name' })
              }}
              filterOption={(inputValue, item) =>
                matchesUserOption(inputValue, {
                  label: item.title,
                  description: item.description
                })
              }
              render={(item) => (
                <div className="flex-center gap-4">
                  <UserOptionContent
                    label={item.title}
                    displayName={item.displayName}
                    description={item.description}
                  />
                  <span className="text-tertiary">
                    {!item.is_active
                      ? `[${intl.formatMessage({ id: 'users.status.inactive' })}]`
                      : item.is_admin
                        ? `[${intl.formatMessage({ id: 'models.table.admin' })}]`
                        : ''}
                  </span>
                </div>
              )}
              onChange={handleTransferChange}
            />
          </Spin>
        </>
      )}
    </>
  );
};

export default McpAccessFields;
