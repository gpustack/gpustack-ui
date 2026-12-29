import HotKeys from '@/config/hotkeys';
import useUserSettings from '@/hooks/use-user-settings';
import { SyncOutlined } from '@ant-design/icons';
import {
  AlertBlockInfo,
  CopyButton,
  IconFont,
  NoResult,
  StatusTag,
  ThemeTag,
  config as coreConfig,
  type StatusType
} from '@gpustack/core-ui';
import { JsonEditor } from '@gpustack/core-ui/json-editor';
import { useIntl } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { Button, Flex, Form, Segmented, Select, Splitter, Tooltip } from 'antd';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useHotkeys } from 'react-hotkeys-hook';
import { HeaderRight } from '../../_components/page-box';
import { callToolViaDataPlane } from '../../gateway/mcp/apis/mcp-data-plane';
import McpClientConfigModal from '../../gateway/mcp/components/mcp-client-config-modal';
import McpToolResultView from '../../gateway/mcp/components/mcp-tool-result-view';
import {
  ServerStatusMap,
  directPathOf
} from '../../gateway/mcp/config/mcp-display';
import {
  defaultAsFieldValue,
  scalarType,
  type SchemaProp
} from '../../gateway/mcp/config/schema';
import type {
  McpServerPublic,
  McpToolCallResult
} from '../../gateway/mcp/config/types';
import ParamsFields from '../components/params-fields';
import RightContainer from '../components/right-container';
import ViewCodeButtons from '../components/view-code-buttons';
import { FormContext } from '../config/form-context';
import type { ParamsSchema } from '../config/types';
import useCollapseLayout from '../hooks/use-collapse-layout';
import '../style/ground-llm.less';
import '../style/mcp.less';
import '../style/play-ground.less';
import type { HubToolEntry, HubToolGroup } from './use-hub-tools';

// Same palette as StatusDot, so the bare dot reads like every other status
// dot in the app; `inactive` has no dot token and reads too dark as a filled
// dot, so it drops to the lighter quaternary text colour.
const stateDotColor = (status: string): string => {
  if (status === 'inactive') {
    return 'var(--ant-color-text-quaternary)';
  }
  const entry = coreConfig.StatusColorMap[status as StatusType];
  return entry?.dot ?? entry?.text ?? 'var(--ant-color-text-quaternary)';
};

// Result region sizes, mirroring the decision playground's answers panel.
// Generous by default: a rendered result is the point of the page.
const DEFAULT_RESULT_HEIGHT = 400;
const MIN_RESULT_HEIGHT = 120;
const COLLAPSED_RESULT_HEIGHT = 40;
const RESULT_EDITOR_PATH = 'mcp-tool-result.json';

// JSON Schema property -> the params panel's field schema. Scalars become
// native fields with the property description as a tooltip; anything
// structured becomes a JSON textarea so no tool is untestable. The scalar
// classification is the shared one (config/schema), so this and the gateway
// test panel agree on which properties are JSON.
const toParamField = (
  name: string,
  prop: SchemaProp,
  required: boolean
): ParamsSchema => {
  const label = { text: name, isLocalized: false };
  const description = prop.description
    ? { text: prop.description, html: false, isLocalized: false }
    : undefined;
  const rules = required ? [{ required: true, message: name }] : [];
  switch (scalarType(prop)) {
    case 'enum':
      return {
        type: 'Select',
        name,
        label,
        description,
        rules,
        options: (prop.enum ?? []).map((option) => ({
          label: String(option),
          value: option as string
        }))
      };
    case 'string':
      return {
        type: 'TextArea',
        name,
        label,
        description,
        rules,
        attrs: { autoSize: { minRows: 1, maxRows: 6 } }
      };
    case 'number':
      return {
        type: 'InputNumber',
        name,
        label,
        description,
        rules,
        style: { width: '100%' }
      };
    case 'boolean':
      return { type: 'Switch', name, label, description, rules };
    default:
      return {
        type: 'TextArea',
        name,
        label,
        description,
        rules,
        // Marked so the runner parses the value; the placeholder is copy,
        // not a contract to compare against.
        jsonObject: true,
        placeholder: '{"key": "value"}',
        attrs: { autoSize: { minRows: 2, maxRows: 8 } }
      };
  }
};

interface ToolWorkbenchProps {
  // Hub aggregates every enabled provider behind /mcp-hub; direct tests one
  // server on its own path. The tool groups, form and result view are shared.
  mode: 'hub' | 'direct';
  groups: HubToolGroup[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
  refresh: () => void;
  // The data-plane path tools/call addresses: the hub or a direct server path.
  callPath: string;
  // Hub only: enabled servers the hub excludes because they need a session.
  sessionRequired?: McpServerPublic[];
  // Direct only: the server under test, for the client-config modal. While
  // absent the tool select stays disabled and the center asks for a pick.
  directServer?: McpServerPublic;
  // Direct only: the provider picker, rendered above the tool select so the
  // cascade reads provider -> tool -> parameters. The tab owns its state.
  providerSelector?: React.ReactNode;
}

const ToolWorkbench: React.FC<ToolWorkbenchProps> = ({
  mode,
  groups,
  loading,
  loaded,
  error: hubError,
  refresh,
  callPath,
  sessionRequired = [],
  directServer,
  providerSelector
}) => {
  const intl = useIntl();
  const [clientConfigOpen, setClientConfigOpen] = useState(false);
  const [collapse, setCollapse] = useState(false);
  const [form] = Form.useForm();
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<McpToolCallResult | null>(null);
  const [resultHeight, setResultHeight] = useState(DEFAULT_RESULT_HEIGHT);
  const [resultCollapsed, setResultCollapsed] = useState(false);
  const [rawView, setRawView] = useState(false);
  const { isDarkTheme } = useUserSettings();

  const entries = useMemo(
    () => groups.flatMap((group) => group.entries),
    [groups]
  );
  const toolKey: string | undefined = Form.useWatch('tool', form);
  const selected: HubToolEntry | null = useMemo(
    () => entries.find((entry) => entry.key === toolKey) ?? null,
    [entries, toolKey]
  );
  const selectedTool = selected?.tool ?? null;
  const selectedServer = selected?.server ?? null;

  // Selection and reset, keyed on the tool's identity (its namespaced key),
  // never on object identity: a refresh rebuilds every tool object, and the
  // same tool surviving it must keep the typed parameters and the result.
  // Runs on a user pick (toolKey changes) and on a list change (entries):
  //  - first populated list with nothing selected: auto-select the first
  //    callable tool, once per mount;
  //  - the selection vanished after a refresh: clear it rather than silently
  //    rebinding the form, the defaults and the result to a different tool;
  //  - the selection changed: drop the previous tool's values and result and
  //    seed the new one's defaults. Reset rather than patch, so stale values
  //    never ride along into the new tool's arguments.
  const lastAppliedKeyRef = useRef<string | undefined>(undefined);
  const hasAutoSelectedRef = useRef(false);
  // Sequence guard for the call in flight: a run started for a previous
  // tool must not land on the current one, and the sequence is rotated on
  // every tool change so the stale response is dropped and the button freed.
  const runIdRef = useRef(0);
  useEffect(() => {
    if (loading) return;
    const current = toolKey;
    const survives = entries.some((entry) => entry.key === current);
    let next: string | undefined;
    if (survives) {
      hasAutoSelectedRef.current = true;
      next = current;
    } else {
      next =
        current || hasAutoSelectedRef.current ? undefined : entries[0]?.key;
      if (next) {
        hasAutoSelectedRef.current = true;
      }
      if (next !== current) {
        form.setFieldsValue({ tool: next });
      }
    }
    if (next === lastAppliedKeyRef.current) return;
    lastAppliedKeyRef.current = next;
    runIdRef.current += 1;
    setRunning(false);
    setResult(null);
    setError(null);
    // Reset on clear too so parameter values and validation errors from a
    // vanished tool are dropped immediately instead of lingering in the form.
    form.resetFields();
    if (!next) return;
    const entry = entries.find((item) => item.key === next);
    const defaults: Record<string, unknown> = { tool: next };
    Object.entries(
      (entry?.tool.inputSchema?.properties ?? {}) as Record<string, SchemaProp>
    ).forEach(([name, prop]) => {
      const value = defaultAsFieldValue(prop);
      if (value !== undefined) {
        defaults[name] = value;
      }
    });
    form.setFieldsValue(defaults);
  }, [entries, loading, form, toolKey]);

  const paramFields = useMemo(() => {
    const schema = selectedTool?.inputSchema ?? {};
    const properties: Record<string, SchemaProp> = schema.properties ?? {};
    const required: string[] = schema.required ?? [];
    return Object.entries(properties).map(([name, prop]) =>
      toParamField(name, prop, required.includes(name))
    );
  }, [selectedTool]);

  // A new outcome always reveals itself: a result landing in a folded
  // panel would read as "nothing happened".
  useEffect(() => {
    if (result || error) {
      setResultCollapsed(false);
    }
  }, [result, error]);

  const run = useMemoizedFn(async () => {
    if (!selected) return;
    // validateFields rejects on a missing required field; the field already
    // shows its message, so bail out instead of surfacing the rejection.
    const values = await form.validateFields().catch(() => null);
    if (!values) return;
    const args: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(values)) {
      // Only absent values are dropped: an intentionally empty string is a
      // value the tool may treat differently from a missing one, and the
      // required rule already guards genuinely empty required inputs.
      if (name === 'tool' || value === undefined || value === null) continue;
      const field = paramFields.find((item) => item.name === name);
      if (field?.jsonObject && typeof value === 'string') {
        // A blank structured field means "not provided": a JSON textarea can
        // only express an intentional empty value as `{}` / `[]`.
        if (value.trim() === '') continue;
        try {
          args[name] = JSON.parse(value);
        } catch {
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
      // Over the data plane with the session cookie, the same path an
      // external client takes: the hub routes the namespaced tool to its
      // provider, a direct path addresses the provider alone. Either way the
      // test reflects ext-auth, tool policy and usage metering, not a
      // control-plane shortcut.
      const outcome = await callToolViaDataPlane(callPath, selected.key, args);
      if (runId !== runIdRef.current) return;
      setResult(outcome);
    } catch (e) {
      if (runId !== runIdRef.current) return;
      setError((e as Error)?.message ?? String(e));
    } finally {
      if (runId === runIdRef.current) {
        setRunning(false);
      }
    }
  });

  useCollapseLayout({
    handler: () => setCollapse((prev) => !prev),
    triggeredRef: { collapse }
  });

  useHotkeys(HotKeys.RIGHT.join(','), () => setCollapse((prev) => !prev), {
    preventDefault: true
  });

  // The badge projects the server's observed status; the hub only ever lists
  // an `enabled` server's tools, so no separate disabled branch is needed.
  const serverState = !selectedServer
    ? null
    : (ServerStatusMap[selectedServer.status] ?? ServerStatusMap.NotSynced);

  const selectOptions = groups
    .filter((group) => group.entries.length > 0)
    .map((group) => ({
      label: `${group.server?.name || group.namespace} (${group.entries.length})`,
      options: group.entries.map((entry) => ({
        value: entry.key,
        // The closed select must say which provider the tool belongs to. The
        // hub namespace carries the owner prefix outside the default Org.
        label:
          mode === 'hub'
            ? `${entry.namespace} / ${entry.tool.name}`
            : entry.tool.name
      }))
    }));

  // The status tooltip of the provider tag: the observed status (and its
  // message when one is set) when the server is known, the bare namespace
  // otherwise (a tool the hub lists for a server the list does not carry).
  const providerTagTitle = serverState
    ? `${intl.formatMessage({ id: serverState.textId })}${
        selectedServer?.status_message
          ? `: ${selectedServer.status_message}`
          : ''
      }`
    : (selected?.namespace ?? '');

  // The center area by state, each branch returning its whole content so
  // the JSX below stays flat instead of a ternary chain across hub/direct.
  const renderCenter = (): React.ReactNode => {
    if (loading) return null;
    if (mode === 'direct' && !directServer) {
      // No provider picked yet: point at the provider select rather than the
      // hub's "no servers" empty state.
      return (
        <NoResult
          minHeight={240}
          loading={loading}
          loadend
          dataSource={[]}
          image={<IconFont type="icon-captive_portal" />}
          title={intl.formatMessage({
            id: 'mcp.playground.direct.selectProvider.title'
          })}
          subTitle={intl.formatMessage({
            id: 'mcp.playground.direct.selectProvider.subTitle'
          })}
        />
      );
    }
    if (groups.length === 0) {
      // Hub: no aggregated provider at all. Direct: a failed load already
      // shows the error alert above, so nothing extra belongs here.
      if (mode !== 'hub') return null;
      return (
        <NoResult
          minHeight={240}
          loading={loading}
          loadend={loaded}
          dataSource={[]}
          image={<IconFont type="icon-captive_portal" />}
          noFoundText={intl.formatMessage({ id: 'noresult.mcp.nofound' })}
          title={intl.formatMessage({ id: 'noresult.mcp.title' })}
          subTitle={intl.formatMessage({ id: 'noresult.mcp.subTitle' })}
        />
      );
    }
    if (entries.length === 0) {
      if (mode === 'direct' && directServer?.status_message) {
        return (
          <AlertBlockInfo
            type={directServer.status === 'Error' ? 'danger' : 'warning'}
            message={directServer.status_message}
          />
        );
      }
      return (
        <div className="mcp-sub-text">
          {intl.formatMessage({ id: 'mcp.detail.tools.empty' })}
        </div>
      );
    }
    if (!selectedTool) {
      // Wait for the one-time initial auto-select effect so the empty state
      // does not flash on first load; once cleared after a refresh, prompt
      // the user to pick a tool instead of leaving the center area blank.
      if (!hasAutoSelectedRef.current) return null;
      return (
        <NoResult
          minHeight={240}
          loading={loading}
          loadend
          dataSource={[]}
          image={<IconFont type="icon-captive_portal" />}
          title={intl.formatMessage({ id: 'mcp.playground.selectTool' })}
        />
      );
    }
    return (
      <div className="mcp-tool-brief">
        <Flex align="center" gap={8} wrap>
          <span className="mcp-tool-name">{selectedTool.name}</span>
          <CopyButton text={selectedTool.name} />
          {selected && (
            <Tooltip title={providerTagTitle}>
              <ThemeTag>
                <Flex align="center" gap={6}>
                  {serverState && (
                    <span
                      aria-label={intl.formatMessage({
                        id: serverState.textId
                      })}
                      className="mcp-state-dot"
                      style={{
                        backgroundColor: stateDotColor(serverState.status)
                      }}
                    />
                  )}
                  {selectedServer?.name || selected.namespace}
                </Flex>
              </ThemeTag>
            </Tooltip>
          )}
        </Flex>
        {selectedTool.description && (
          <div className="mcp-tool-desc">{selectedTool.description}</div>
        )}
      </div>
    );
  };

  // The result body by state: rendered view, raw editor, or the pending
  // hint (never while an error is on screen).
  const renderResult = (): React.ReactNode => {
    if (!result) {
      if (error) return null;
      return (
        <div className="mcp-result-empty">
          {intl.formatMessage({ id: 'mcp.toolTest.resultPending' })}
        </div>
      );
    }
    if (!rawView) return <McpToolResultView result={result} />;
    return (
      <JsonEditor
        isDarkTheme={isDarkTheme}
        path={RESULT_EDITOR_PATH}
        value={JSON.stringify(result.result, null, 2)}
        onChange={() => {}}
        height="100%"
        options={{
          readOnly: true,
          lineNumbers: 'off',
          folding: true,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          wordWrap: 'on'
        }}
      />
    );
  };

  return (
    <>
      <HeaderRight>
        <ViewCodeButtons
          handleViewCode={() => {
            // Direct mode without a provider has no endpoint to configure.
            if (mode === 'direct' && !directServer) return;
            setClientConfigOpen(true);
          }}
          handleToggleCollapse={() => setCollapse((prev) => !prev)}
          activeKey="mcp"
        />
      </HeaderRight>
      <div className="ground-left-wrapper mcp">
        <div className="ground-left">
          <div className="mcp-splitter-wrap">
            <Splitter
              orientation="vertical"
              className="mcp-splitter"
              styles={{ panel: { overflow: 'hidden' } }}
              onResize={(sizes) =>
                setResultHeight(Math.max(MIN_RESULT_HEIGHT, sizes[1]))
              }
            >
              <Splitter.Panel min="25%">
                <div className="center">
                  {hubError && (
                    <AlertBlockInfo
                      type="warning"
                      style={{ marginBottom: 12 }}
                      message={
                        <Flex align="center" justify="space-between" gap={12}>
                          <span>{hubError}</span>
                          <Button type="link" size="small" onClick={refresh}>
                            {intl.formatMessage({
                              id: 'common.button.retry'
                            })}
                          </Button>
                        </Flex>
                      }
                    />
                  )}
                  {sessionRequired.length > 0 && (
                    <AlertBlockInfo
                      type="warning"
                      style={{ marginBottom: 12 }}
                      message={
                        <Flex vertical gap={4}>
                          <span>
                            {intl.formatMessage({
                              id: 'mcp.playground.sessionRequired.hint'
                            })}
                          </span>
                          {sessionRequired.map((server) => (
                            <span key={server.id} className="mcp-code-sub">
                              {server.name}: {directPathOf(server)}
                            </span>
                          ))}
                        </Flex>
                      }
                    />
                  )}
                  {selectedServer?.status_message && (
                    <AlertBlockInfo
                      type={
                        selectedServer.status === 'Error' ? 'danger' : 'warning'
                      }
                      style={{ marginBottom: 12 }}
                      message={selectedServer.status_message}
                    />
                  )}
                  {renderCenter()}
                </div>
              </Splitter.Panel>
              <Splitter.Panel
                size={resultCollapsed ? COLLAPSED_RESULT_HEIGHT : resultHeight}
                min={
                  resultCollapsed ? COLLAPSED_RESULT_HEIGHT : MIN_RESULT_HEIGHT
                }
                max="75%"
              >
                <Flex vertical className="mcp-result-region">
                  <Flex
                    align="center"
                    justify="space-between"
                    className="mcp-result-header"
                  >
                    <h3 className="m-b-0 font-size-14 line-24 font-500">
                      {intl.formatMessage({ id: 'mcp.toolTest.result' })}
                    </h3>
                    <Flex align="center" gap={8}>
                      {result && (
                        <>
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
                          <span className="mcp-sub-text">
                            {result.duration_ms} ms
                          </span>
                        </>
                      )}
                      {result && (
                        <>
                          <Segmented
                            size="small"
                            value={rawView ? 'raw' : 'rendered'}
                            onChange={(value) => setRawView(value === 'raw')}
                            options={[
                              {
                                value: 'rendered',
                                label: intl.formatMessage({
                                  id: 'mcp.toolTest.rendered'
                                })
                              },
                              {
                                value: 'raw',
                                label: intl.formatMessage({
                                  id: 'mcp.toolTest.rawJson'
                                })
                              }
                            ]}
                          />
                          <CopyButton
                            text={JSON.stringify(result.result, null, 2)}
                          />
                        </>
                      )}
                    </Flex>
                    <Button
                      type="text"
                      size="small"
                      icon={
                        <IconFont
                          type="icon-down"
                          rotate={resultCollapsed ? 180 : 0}
                        />
                      }
                      aria-label={intl.formatMessage({
                        id: resultCollapsed
                          ? 'common.button.expand'
                          : 'common.button.collapse'
                      })}
                      aria-expanded={!resultCollapsed}
                      title={intl.formatMessage({
                        id: resultCollapsed
                          ? 'common.button.expand'
                          : 'common.button.collapse'
                      })}
                      onClick={() => setResultCollapsed((prev) => !prev)}
                    />
                  </Flex>
                  <div className="mcp-result-scroll" hidden={resultCollapsed}>
                    {error && (
                      <AlertBlockInfo
                        type="danger"
                        style={{ margin: 12 }}
                        message={error}
                      />
                    )}
                    {renderResult()}
                  </div>
                </Flex>
              </Splitter.Panel>
            </Splitter>
          </div>
          <div className="ground-left-footer">
            <Flex align="center" justify="flex-end">
              <Button
                type="primary"
                loading={running}
                disabled={!selectedTool}
                onClick={run}
              >
                {intl.formatMessage({ id: 'mcp.toolTest.run' })}
              </Button>
            </Flex>
          </div>
        </div>
        <RightContainer collapsed={collapse}>
          <FormContext.Provider value={{ modelList: [] }}>
            <Form form={form} layout="vertical">
              {providerSelector}
              <Form.Item
                name="tool"
                label={
                  <Flex align="center" justify="space-between">
                    <span>
                      {intl.formatMessage({ id: 'mcp.playground.tool' })}
                      <span className="mcp-sub-text"> ({entries.length})</span>
                    </span>
                    <Tooltip
                      title={intl.formatMessage({
                        id: 'common.button.refresh'
                      })}
                    >
                      <Button
                        size="small"
                        type="text"
                        icon={<SyncOutlined />}
                        aria-label={intl.formatMessage({
                          id: 'common.button.refresh'
                        })}
                        loading={loading}
                        disabled={mode === 'direct' && !directServer}
                        onClick={refresh}
                      />
                    </Tooltip>
                  </Flex>
                }
                rules={[
                  {
                    required: true,
                    message: intl.formatMessage({
                      id: 'mcp.playground.selectTool'
                    })
                  }
                ]}
              >
                <Select
                  showSearch
                  loading={loading}
                  disabled={mode === 'direct' && !directServer}
                  placeholder={intl.formatMessage({
                    id: 'mcp.playground.selectTool'
                  })}
                  optionFilterProp="label"
                  options={selectOptions}
                />
              </Form.Item>
              {paramFields.length > 0 && (
                <>
                  <h3 className="m-b-20 font-size-14 line-24 font-500">
                    {intl.formatMessage({ id: 'playground.parameters' })}
                  </h3>
                  <ParamsFields paramsConfig={paramFields} />
                </>
              )}
            </Form>
          </FormContext.Provider>
        </RightContainer>
      </div>
      <McpClientConfigModal
        open={clientConfigOpen}
        hub={mode === 'hub'}
        tool={selectedTool ?? undefined}
        // The hub's verbatim namespaced name, not a slug the modal would
        // reassemble: outside the default Org it carries the owner prefix.
        hubToolName={mode === 'hub' ? selected?.key : undefined}
        server={directServer}
        accessPolicy={directServer?.access_policy}
        onCancel={() => setClientConfigOpen(false)}
      />
    </>
  );
};

export default ToolWorkbench;
