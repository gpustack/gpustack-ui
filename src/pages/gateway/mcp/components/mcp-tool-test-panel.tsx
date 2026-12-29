import { AlertBlockInfo, StatusTag } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import {
  Alert,
  Button,
  Flex,
  Form,
  Input,
  InputNumber,
  Select,
  Switch
} from 'antd';
import { useEffect, useRef, useState } from 'react';
import { callMcpTool } from '../apis';
import {
  defaultAsFieldValue,
  scalarType,
  type SchemaProp
} from '../config/schema';
import type { McpTool, McpToolCallResult } from '../config/types';
import McpCodeBlock from './mcp-code-block';

interface McpToolTestPanelProps {
  serverId: number;
  tool: McpTool | null;
  // Re-run the panel's reset when the caller switches tool inside one mount.
  resetKey?: string;
}

const McpToolTestPanel: React.FC<McpToolTestPanelProps> = ({
  serverId,
  tool,
  resetKey
}) => {
  const intl = useIntl();
  const [form] = Form.useForm();
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<McpToolCallResult | null>(null);

  const schema = tool?.inputSchema ?? {};
  const properties: Record<string, SchemaProp> = schema.properties ?? {};
  const required: string[] = schema.required ?? [];

  // Reset on a tool change only. `properties` is deliberately not a
  // dependency: it is a fresh object whenever a tool has no schema, which
  // would re-run this effect on every render and wipe the user's input
  // mid-typing. The schema is read from `tool` inside instead.
  //
  // The run sequence is rotated here too: a call started for the previous
  // tool must not land on the current one, and the button is freed.
  const runIdRef = useRef(0);
  useEffect(() => {
    runIdRef.current += 1;
    setRunning(false);
    setError(null);
    setResult(null);
    const defaults: Record<string, unknown> = {};
    Object.entries(
      (tool?.inputSchema?.properties ?? {}) as Record<string, SchemaProp>
    ).forEach(([name, prop]) => {
      const value = defaultAsFieldValue(prop);
      if (value !== undefined) {
        defaults[name] = value;
      }
    });
    form.resetFields();
    form.setFieldsValue(defaults);
  }, [tool, resetKey, form]);

  const run = useMemoizedFn(async () => {
    if (!tool) {
      return;
    }
    // validateFields rejects on a missing required field; antd already
    // scrolled to and marked it, so bail out instead of surfacing the
    // rejection as an unhandled error.
    const values = await form.validateFields().catch(() => null);
    if (!values) {
      return;
    }
    const args: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(values)) {
      if (value === undefined || value === '') {
        continue;
      }
      const prop = properties[name] ?? {};
      if (!scalarType(prop) && typeof value === 'string') {
        try {
          args[name] = JSON.parse(value);
        } catch (e) {
          setError(
            intl.formatMessage({ id: 'mcp.toolTest.jsonInvalid' }, { name })
          );
          return;
        }
      } else {
        args[name] = value;
      }
    }
    const runId = ++runIdRef.current;
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const outcome = await callMcpTool(serverId, {
        name: tool.name,
        arguments: args
      });
      if (runId !== runIdRef.current) return;
      setResult(outcome);
    } catch (e) {
      if (runId !== runIdRef.current) return;
      // The request layer already toasted; keep the message inline too so the
      // panel is the single place the user looks.
      const apiMessage = (e as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;
      setError(apiMessage ?? String(e));
    } finally {
      if (runId === runIdRef.current) {
        setRunning(false);
      }
    }
  });

  const renderField = (name: string, prop: SchemaProp) => {
    const label = (
      <Flex align="center" gap={4}>
        <span style={{ fontFamily: 'var(--ant-font-family-code)' }}>
          {name}
        </span>
        {required.includes(name) && (
          <span style={{ color: 'var(--ant-color-error)' }}>*</span>
        )}
      </Flex>
    );
    const common = {
      label,
      name,
      extra: prop.description,
      rules: required.includes(name)
        ? [{ required: true, message: name }]
        : undefined
    };
    switch (scalarType(prop)) {
      case 'enum':
        return (
          <Form.Item key={name} {...common}>
            <Select
              allowClear
              options={(prop.enum ?? []).map((option) => ({
                value: option,
                label: String(option)
              }))}
            />
          </Form.Item>
        );
      case 'number':
        return (
          <Form.Item key={name} {...common}>
            <InputNumber style={{ width: '100%' }} />
          </Form.Item>
        );
      case 'boolean':
        return (
          <Form.Item key={name} {...common} valuePropName="checked">
            <Switch />
          </Form.Item>
        );
      case 'string':
        return (
          <Form.Item key={name} {...common}>
            <Input.TextArea autoSize={{ minRows: 1, maxRows: 6 }} />
          </Form.Item>
        );
      default:
        return (
          <Form.Item
            key={name}
            {...common}
            extra={`${prop.description ? prop.description + ' ' : ''}(JSON)`}
          >
            <Input.TextArea
              autoSize={{ minRows: 2, maxRows: 8 }}
              placeholder='{"key": "value"}'
            />
          </Form.Item>
        );
    }
  };

  return (
    <>
      <Form form={form} layout="vertical">
        {Object.keys(properties).length === 0 ? (
          <div style={{ color: 'var(--ant-color-text-secondary)' }}>
            {intl.formatMessage({ id: 'mcp.toolTest.noArguments' })}
          </div>
        ) : (
          Object.entries(properties).map(([name, prop]) =>
            renderField(name, prop)
          )
        )}
        <Button type="primary" loading={running} onClick={run}>
          {intl.formatMessage({ id: 'mcp.toolTest.run' })}
        </Button>
      </Form>
      {error && (
        <Alert type="error" showIcon title={error} style={{ marginTop: 16 }} />
      )}
      {result && (
        <div style={{ marginTop: 16 }}>
          <Flex align="center" gap={8} style={{ marginBottom: 8 }}>
            <span style={{ fontWeight: 500 }}>
              {intl.formatMessage({ id: 'mcp.toolTest.result' })}
            </span>
            <StatusTag
              statusValue={{
                status: result.is_error ? 'error' : 'success',
                text: intl.formatMessage({
                  id: result.is_error
                    ? 'mcp.toolTest.failed'
                    : 'mcp.toolTest.success'
                })
              }}
            />
            <span style={{ color: 'var(--ant-color-text-secondary)' }}>
              {result.duration_ms} ms
            </span>
          </Flex>
          {result.is_error && (
            <AlertBlockInfo
              type="warning"
              style={{ marginBottom: 8 }}
              message={intl.formatMessage({ id: 'mcp.toolTest.errorReported' })}
            />
          )}
          <McpCodeBlock value={JSON.stringify(result.result, null, 2)} />
        </div>
      )}
    </>
  );
};

export default McpToolTestPanel;
