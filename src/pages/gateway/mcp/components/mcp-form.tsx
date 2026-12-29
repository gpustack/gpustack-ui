import { PageActionType } from '@/config/types';
import { InfoCircleOutlined } from '@ant-design/icons';
import {
  AlertBlockInfo,
  Input as CInput,
  Password,
  Select as SealSelect,
  SectionTitle,
  useAppUtils
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Button, Form, Space, Tooltip } from 'antd';
import { forwardRef, useEffect, useImperativeHandle, useState } from 'react';
import { probeMcpServer } from '../apis';
import { ServerStateTextMap } from '../config/mcp-display';
import {
  McpAuth,
  McpFormData,
  McpServerItem,
  McpServerState,
  McpTool
} from '../config/types';
import McpAccessFields from './mcp-access-fields';
// The shared thin scrollbar for the probe tool list's overflow region.
import '../style/mcp.less';

// Streamable HTTP is the only supported transport (SSE was removed from the
// MCP spec), so it is fixed rather than offered as a choice.
const TRANSPORT = 'streamable_http';

// The tri-state order offered by the form control: the server default first.
const SERVER_STATES: McpServerState[] = ['enabled', 'direct', 'disabled'];

const slugFromName = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 63);

// The form edits headers as a list (one row per header); the API takes an
// object. Blank values are omitted so untouched write-only secrets stay as
// stored on the server instead of overwriting or round-tripping masks.
type AuthHeaderRow = { name: string; value: string };

const rowsToHeaders = (
  rows?: AuthHeaderRow[]
): Record<string, string> | undefined => {
  const entries = (rows ?? [])
    .filter((row) => row.name && row.value)
    .map((row) => [row.name, row.value] as const);
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
};

// `type` is required on the wire; secret fields left blank are omitted so
// untouched stored values stay intact without round-tripping masked values.
const toAuthPayload = (values: McpFormData): McpAuth => {
  const type = values.auth?.type ?? 'none';
  const auth: McpAuth = { type };
  if (type === 'bearer') {
    if (values.auth?.token) {
      auth.token = values.auth.token;
    }
  } else if (type === 'basic') {
    if (values.auth?.username) {
      auth.username = values.auth.username;
    }
    if (values.auth?.password) {
      auth.password = values.auth.password;
    }
  } else if (type === 'headers') {
    const headers = rowsToHeaders(values.auth_headers);
    if (headers) {
      auth.headers = headers;
    }
  }
  return auth;
};

// The wire payload. Access fields only travel on create: on edit they belong
// to the access control modal, and the grant list is only meaningful under
// allowed_principals. The form-only header rows never leave the form: they
// are already folded into `auth.headers` above.
const toPayload = (values: McpFormData, isCreate: boolean): McpFormData => {
  const payload: McpFormData = {
    ...values,
    transport: TRANSPORT,
    auth: toAuthPayload(values)
  };
  delete payload.auth_headers;
  if (!isCreate) {
    delete payload.access_policy;
    delete payload.principals;
  } else if (payload.access_policy !== 'allowed_principals') {
    delete payload.principals;
  }
  return payload;
};

// The imperative handle the drawer drives the form through.
export interface McpFormHandle {
  submit: () => void;
  resetFields: () => void;
}

interface McpFormProps {
  action: PageActionType;
  currentData?: McpServerItem | null;
  onFinish: (values: McpFormData) => void;
  // Validation failed: the drawer releases its submit lock here, the same
  // way the other form drawers do, so Save can be clicked again.
  onFinishFailed?: () => void;
}

const McpForm = forwardRef<McpFormHandle, McpFormProps>(
  ({ action, currentData, onFinish, onFinishFailed }, ref) => {
    const intl = useIntl();
    const { getRuleMessage } = useAppUtils();
    const [form] = Form.useForm<McpFormData>();
    const [probing, setProbing] = useState(false);
    const [probeResult, setProbeResult] = useState<{
      ok: boolean;
      message?: string;
      tools: McpTool[];
      sessionRequired?: boolean;
    } | null>(null);
    const isCreate = !currentData?.id;

    const authType = Form.useWatch(['auth', 'type'], form);
    const name = Form.useWatch('name', form);
    const slug = Form.useWatch('slug', form);
    const serverState: McpServerState =
      Form.useWatch('state', form) ?? 'enabled';
    const [slugEdited, setSlugEdited] = useState(false);

    useImperativeHandle(ref, () => ({
      submit: () => form.submit(),
      resetFields: () => form.resetFields()
    }));

    // The slug follows the name until the operator types one of their own;
    // clearing the name clears the derived slug with it, so a stale slug
    // never rides under an empty name.
    useEffect(() => {
      if (isCreate && !slugEdited) {
        form.setFieldsValue({ slug: name ? slugFromName(name) : '' });
      }
    }, [name, isCreate, slugEdited, form]);

    useEffect(() => {
      setProbeResult(null);
      if (!currentData) {
        form.setFieldsValue({
          name: '',
          slug: '',
          description: '',
          endpoint_url: '',
          auth: { type: 'none' },
          auth_headers: [],
          // The server default: served and aggregated.
          state: 'enabled'
        });
        return;
      }
      form.setFieldsValue({
        name: currentData.name,
        slug: currentData.slug,
        description: currentData.description,
        endpoint_url: currentData.endpoint_url,
        // Secrets are write-only: seed type, username and header names only
        // so blank secret fields are omitted on save instead of round-tripping
        // masked values.
        auth: {
          type: currentData.auth?.type ?? 'none',
          username: currentData.auth?.username,
          token: undefined,
          password: undefined
        },
        auth_headers: Object.keys(currentData.auth?.headers ?? {}).map(
          (headerName) => ({ name: headerName, value: '' })
        ),
        state: currentData.state ?? 'enabled'
      });
    }, [currentData, form]);

    const handleProbe = async () => {
      let values: McpFormData;
      try {
        values = await form.validateFields([
          'endpoint_url',
          'auth',
          'auth_headers'
        ]);
      } catch {
        // The fields' own validation messages are already on screen.
        return;
      }
      setProbing(true);
      setProbeResult(null);
      try {
        const res = await probeMcpServer({
          endpoint_url: values.endpoint_url,
          transport: TRANSPORT,
          auth: toAuthPayload(values)
        });
        // A failure the server did not explain still needs a line of its own:
        // an alert with an empty message reads as a broken panel.
        const fallback = res.reachable
          ? intl.formatMessage(
              { id: 'mcp.form.probe.success' },
              { count: res.tools?.length ?? 0 }
            )
          : intl.formatMessage({ id: 'mcp.form.probe.failed' });
        setProbeResult({
          ok: res.reachable,
          tools: res.reachable ? (res.tools ?? []) : [],
          sessionRequired: res.session_required,
          message: res.message || fallback
        });
      } catch {
        setProbeResult({
          ok: false,
          tools: [],
          message: intl.formatMessage({ id: 'mcp.form.probe.failed' })
        });
      } finally {
        setProbing(false);
      }
    };

    // A stable reference for antd's optionRender: an inline arrow would be a
    // new function every render and remount every option.
    const renderStateOption = useMemoizedFn(
      (option: {
        data: {
          value?: string | number | null;
          label?: React.ReactNode;
        };
      }) =>
        option.data.value === 'direct' ? (
          <Tooltip
            title={intl.formatMessage(
              { id: 'mcp.form.state.direct.tooltip' },
              { slug: slug || '{slug}' }
            )}
          >
            <Space size={4}>
              <span>{option.data.label}</span>
              <InfoCircleOutlined className="text-tertiary" />
            </Space>
          </Tooltip>
        ) : (
          option.data.label
        )
    );

    return (
      <Form
        form={form}
        layout="vertical"
        preserve={false}
        scrollToFirstError
        onFinishFailed={onFinishFailed}
        // `principals` is written by the access block through setFieldsValue
        // and has no registered Form.Item, so antd's own onFinish `values`
        // would drop it; read the whole store instead.
        onFinish={() =>
          onFinish(toPayload(form.getFieldsValue(true), isCreate))
        }
      >
        <Form.Item
          name="name"
          rules={[
            {
              required: true,
              message: getRuleMessage('input', 'common.table.name')
            }
          ]}
        >
          <CInput.Input
            required
            label={intl.formatMessage({ id: 'common.table.name' })}
          />
        </Form.Item>
        <Form.Item
          name="slug"
          rules={[
            {
              required: true,
              message: getRuleMessage('input', 'mcp.table.slug')
            },
            {
              pattern: /^[a-z][a-z0-9-]{0,62}$/,
              message: intl.formatMessage({ id: 'mcp.form.slug.invalid' })
            }
          ]}
        >
          <CInput.Input
            required
            disabled={!isCreate}
            label={intl.formatMessage({ id: 'mcp.table.slug' })}
            description={
              isCreate
                ? intl.formatMessage({ id: 'mcp.form.slug.tips' })
                : intl.formatMessage({ id: 'mcp.form.slug.immutable' })
            }
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              if (e.target.value) {
                setSlugEdited(true);
              }
            }}
          />
        </Form.Item>
        <Form.Item name="description">
          <CInput.TextArea
            scaleSize
            label={intl.formatMessage({ id: 'common.table.description' })}
          />
        </Form.Item>
        <Form.Item
          name="endpoint_url"
          rules={[
            {
              required: true,
              message: getRuleMessage('input', 'mcp.table.endpoint')
            },
            {
              pattern: /^https?:\/\//,
              message: intl.formatMessage({ id: 'mcp.form.endpoint.invalid' })
            }
          ]}
        >
          <CInput.Input
            required
            label={intl.formatMessage({ id: 'mcp.table.endpoint' })}
            placeholder="https://mcp.example.com/mcp"
          />
        </Form.Item>
        <Form.Item name={['auth', 'type']}>
          <SealSelect
            label={intl.formatMessage({ id: 'mcp.form.authType' })}
            options={[
              {
                value: 'none',
                label: intl.formatMessage({ id: 'mcp.auth.none' })
              },
              {
                value: 'bearer',
                label: intl.formatMessage({ id: 'mcp.auth.bearer' })
              },
              {
                value: 'basic',
                label: intl.formatMessage({ id: 'mcp.auth.basic' })
              },
              {
                value: 'headers',
                label: intl.formatMessage({ id: 'mcp.auth.headers' })
              }
            ]}
          />
        </Form.Item>
        {authType === 'bearer' && (
          <Form.Item name={['auth', 'token']}>
            <Password
              label={intl.formatMessage({ id: 'mcp.form.auth.token' })}
              placeholder={intl.formatMessage({
                id: 'mcp.form.secret.placeholder'
              })}
            />
          </Form.Item>
        )}
        {authType === 'basic' && (
          <>
            <Form.Item name={['auth', 'username']}>
              <CInput.Input
                label={intl.formatMessage({ id: 'mcp.form.auth.username' })}
              />
            </Form.Item>
            <Form.Item name={['auth', 'password']}>
              <Password
                label={intl.formatMessage({ id: 'mcp.form.auth.password' })}
                placeholder={intl.formatMessage({
                  id: 'mcp.form.secret.placeholder'
                })}
              />
            </Form.Item>
          </>
        )}
        {authType === 'headers' && (
          <Form.List name="auth_headers">
            {(fields, { add, remove }) => (
              <>
                {fields.map((field) => (
                  <Space key={field.key} align="baseline">
                    <Form.Item name={[field.name, 'name']}>
                      <CInput.Input
                        label={intl.formatMessage({
                          id: 'mcp.form.auth.headerName'
                        })}
                      />
                    </Form.Item>
                    <Form.Item name={[field.name, 'value']}>
                      <CInput.Input
                        label={intl.formatMessage({
                          id: 'mcp.form.auth.headerValue'
                        })}
                        placeholder={
                          !isCreate
                            ? intl.formatMessage({
                                id: 'mcp.form.secret.placeholder'
                              })
                            : undefined
                        }
                      />
                    </Form.Item>
                    <Button type="text" onClick={() => remove(field.name)}>
                      {intl.formatMessage({ id: 'common.button.delete' })}
                    </Button>
                  </Space>
                ))}
                {/* A neutral filled add row, the form-add pattern the other
                    dynamic lists use; never a dashed block button. */}
                <Button variant="filled" onClick={() => add()} block>
                  {intl.formatMessage({ id: 'mcp.form.auth.addHeader' })}
                </Button>
              </>
            )}
          </Form.List>
        )}
        {/* One tri-state control replaces the two switches: the server
            collapses `enabled` / `hub_enabled` into `spec.state`. The options
            stay a plain label list; Direct carries an explanatory tooltip and
            the selected state's subtitle renders under the dropdown. */}
        <Form.Item
          name="state"
          extra={
            <span>
              {serverState === 'direct'
                ? intl.formatMessage(
                    { id: 'mcp.form.state.direct.tips' },
                    // Until a slug is typed the template placeholder stands.
                    { slug: slug || '{slug}' }
                  )
                : intl.formatMessage({
                    id: `mcp.form.state.${serverState}.tips`
                  })}
            </span>
          }
        >
          <SealSelect
            label={intl.formatMessage({ id: 'mcp.form.state' })}
            options={SERVER_STATES.map((value) => ({
              value,
              label: intl.formatMessage({ id: ServerStateTextMap[value] })
            }))}
            optionRender={renderStateOption}
          />
        </Form.Item>
        {isCreate && (
          <>
            <SectionTitle style={{ marginTop: 24 }}>
              {intl.formatMessage({ id: 'models.table.accessScope' })}
            </SectionTitle>
            <McpAccessFields />
          </>
        )}
        {isCreate && (
          <>
            <Form.Item noStyle>
              <Button loading={probing} onClick={handleProbe}>
                {intl.formatMessage({ id: 'mcp.form.probe' })}
              </Button>
            </Form.Item>
            {probeResult && (
              <AlertBlockInfo
                type={probeResult.ok ? 'success' : 'danger'}
                style={{ marginTop: 12 }}
                message={probeResult.message}
              />
            )}
            {/* The hub is stateless: warn before a session-bound upstream is
                registered so the operator picks Direct instead. */}
            {probeResult?.ok && probeResult.sessionRequired && (
              <AlertBlockInfo
                type="warning"
                style={{ marginTop: 8 }}
                message={intl.formatMessage({
                  id: 'mcp.form.probe.sessionRequired'
                })}
              />
            )}
            {probeResult?.ok && !!probeResult.tools.length && (
              <div
                className="mcp-thin-scroll"
                style={{
                  marginTop: 8,
                  maxHeight: 200,
                  overflow: 'auto',
                  border: '1px solid var(--ant-color-border-secondary)',
                  borderRadius: 6
                }}
              >
                {probeResult.tools.map((tool: McpTool) => (
                  <div
                    key={tool.name}
                    style={{
                      padding: '6px 12px',
                      borderBottom:
                        '1px solid var(--ant-color-border-secondary)'
                    }}
                  >
                    <div style={{ fontWeight: 500, fontSize: 13 }}>
                      {tool.name}
                    </div>
                    {tool.description && (
                      <div
                        title={tool.description}
                        style={{
                          fontSize: 12,
                          color: 'var(--ant-color-text-secondary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {tool.description}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </Form>
    );
  }
);

export default McpForm;
