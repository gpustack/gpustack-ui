import { PageActionType } from '@/config/types';
import {
  AlertBlockInfo,
  Input as CInput,
  Password,
  Select as SealSelect,
  Switch as SealSwitch,
  useAppUtils
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Form, Space } from 'antd';
import { forwardRef, useEffect, useImperativeHandle, useState } from 'react';
import { probeMcpServer } from '../apis';
import { McpAuth, McpFormData, McpServerItem, McpTool } from '../config/types';

const slugFromName = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 63);

// The form edits headers as a list (one row per header); the API takes an
// object. Converted at both ends so the wire shape stays what the server
// validates.
type AuthHeaderRow = { name: string; value: string };

const headersToRows = (headers?: Record<string, string>): AuthHeaderRow[] =>
  Object.entries(headers || {}).map(([name, value]) => ({ name, value }));

const rowsToHeaders = (
  rows?: AuthHeaderRow[]
): Record<string, string> | undefined => {
  if (!rows?.length) {
    return undefined;
  }
  return Object.fromEntries(
    rows.filter((row) => row.name).map((row) => [row.name, row.value ?? ''])
  );
};

// `type` is required on the wire; every other field is optional and omitted
// when blank so the server keeps a masked stored value untouched.
const toAuthPayload = (values: McpFormData): McpAuth => ({
  type: values.auth?.type ?? 'none',
  token: values.auth?.token,
  username: values.auth?.username,
  password: values.auth?.password,
  headers: rowsToHeaders(values.auth_headers)
});

interface McpFormProps {
  action: PageActionType;
  currentData?: McpServerItem | null;
  onFinish: (values: McpFormData) => void;
}

const McpForm = forwardRef<any, McpFormProps>(
  ({ action, currentData, onFinish }, ref) => {
    const intl = useIntl();
    const { getRuleMessage } = useAppUtils();
    const [form] = Form.useForm<McpFormData>();
    const [probing, setProbing] = useState(false);
    const [probeResult, setProbeResult] = useState<{
      ok: boolean;
      message?: string;
      tools: McpTool[];
    } | null>(null);
    const isCreate = !currentData?.id;

    const transport = Form.useWatch('transport', form);
    const authType = Form.useWatch(['auth', 'type'], form);
    const name = Form.useWatch('name', form);
    const [slugEdited, setSlugEdited] = useState(false);

    useImperativeHandle(ref, () => ({
      submit: () => form.submit(),
      resetFields: () => form.resetFields()
    }));

    useEffect(() => {
      if (isCreate && !slugEdited && name) {
        form.setFieldsValue({ slug: slugFromName(name) });
      }
    }, [name, isCreate, slugEdited, form]);

    useEffect(() => {
      setProbeResult(null);
      if (!currentData) {
        form.setFieldsValue({
          name: '',
          slug: '',
          display_name: '',
          description: '',
          endpoint_url: '',
          transport: 'streamable_http',
          upstream_path: '',
          auth: { type: 'none' },
          auth_headers: [],
          enabled: true
        });
        return;
      }
      form.setFieldsValue({
        name: currentData.name,
        slug: currentData.slug,
        display_name: currentData.display_name,
        description: currentData.description,
        endpoint_url: currentData.endpoint_url,
        transport: currentData.transport,
        upstream_path: currentData.upstream_path,
        auth: currentData.auth ?? { type: 'none' },
        auth_headers: headersToRows(currentData.auth?.headers),
        enabled: currentData.enabled
      });
    }, [currentData, form]);

    const handleProbe = async () => {
      let values: McpFormData;
      try {
        values = await form.validateFields([
          'endpoint_url',
          'transport',
          'upstream_path',
          'auth',
          'auth_headers'
        ]);
      } catch (error) {
        // The fields' own validation messages are already on screen.
        return;
      }
      setProbing(true);
      setProbeResult(null);
      try {
        const res = await probeMcpServer({
          endpoint_url: values.endpoint_url,
          transport: values.transport,
          upstream_path: values.upstream_path || undefined,
          auth: toAuthPayload(values)
        });
        setProbeResult({
          ok: res.reachable,
          tools: res.reachable ? (res.tools ?? []) : [],
          message:
            res.message ||
            (res.reachable
              ? intl.formatMessage(
                  { id: 'mcp.form.probe.success' },
                  { count: res.tools?.length ?? 0 }
                )
              : undefined)
        });
      } catch (error) {
        setProbeResult({
          ok: false,
          tools: [],
          message: intl.formatMessage({ id: 'mcp.form.probe.failed' })
        });
      } finally {
        setProbing(false);
      }
    };

    return (
      <Form
        form={form}
        layout="vertical"
        preserve={false}
        onFinish={(values) =>
          onFinish({
            ...values,
            auth: toAuthPayload(values)
          })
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
            onChange={(e: any) => {
              if (e?.target?.value) {
                setSlugEdited(true);
              }
            }}
          />
        </Form.Item>
        <Form.Item name="display_name">
          <CInput.Input
            label={intl.formatMessage({ id: 'mcp.table.displayName' })}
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
        <Form.Item name="transport">
          <SealSelect
            label={intl.formatMessage({ id: 'mcp.table.transport' })}
            options={[
              {
                value: 'streamable_http',
                label: intl.formatMessage({ id: 'mcp.transport.streamable' })
              },
              {
                value: 'sse',
                label: intl.formatMessage({ id: 'mcp.transport.sse' })
              }
            ]}
          />
        </Form.Item>
        <Form.Item name="upstream_path">
          <CInput.Input
            label={intl.formatMessage({ id: 'mcp.form.upstreamPath' })}
            placeholder={transport === 'sse' ? '/sse' : '/mcp'}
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
                      />
                    </Form.Item>
                    <Button type="text" onClick={() => remove(field.name)}>
                      {intl.formatMessage({ id: 'common.button.delete' })}
                    </Button>
                  </Space>
                ))}
                <Button type="dashed" onClick={() => add()} block>
                  {intl.formatMessage({ id: 'mcp.form.auth.addHeader' })}
                </Button>
              </>
            )}
          </Form.List>
        )}
        <Form.Item name="enabled" valuePropName="checked">
          <SealSwitch
            label={intl.formatMessage({ id: 'common.status.enabled' })}
            description={intl.formatMessage({ id: 'mcp.form.enabled.tips' })}
          />
        </Form.Item>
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
            {probeResult?.ok && !!probeResult.tools.length && (
              <div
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
                      borderBottom: '1px solid var(--ant-color-border-secondary)'
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: 13 }}>
                      {tool.name}
                    </div>
                    {tool.description && (
                      <div
                        title={tool.description}
                        className="text-tertiary"
                        style={{
                          fontSize: 12,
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
