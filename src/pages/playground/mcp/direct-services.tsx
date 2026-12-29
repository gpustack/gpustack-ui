import {
  AlertBlockInfo,
  IconFont,
  NoResult,
  StatusDot,
  TextAttribute
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Flex, Form, Select } from 'antd';
import { useState } from 'react';
import {
  ServerStatusMap,
  directPathOf
} from '../../gateway/mcp/config/mcp-display';
import type { McpServerPublic } from '../../gateway/mcp/config/types';
import ToolWorkbench from './tool-workbench';
import useDirectServers from './use-direct-servers';
import useDirectTools from './use-direct-tools';

// One select option: the provider's id and name plus the whole server, so
// the renderer and the filter read the carried payload instead of looking
// the row up again on every keystroke.
type ProviderOption = {
  value: number;
  label: string;
  server: McpServerPublic;
};

// One dropdown option: the provider's name, a badge for its integration mode
// (also aggregated in the hub, or direct-only), its projected status and the
// direct path a client would connect to.
const ProviderOptionRow: React.FC<{ server: McpServerPublic }> = ({
  server
}) => {
  const intl = useIntl();
  const entry = ServerStatusMap[server.status] ?? ServerStatusMap.NotSynced;
  return (
    <Flex align="center" gap={8} style={{ minWidth: 0 }}>
      <span
        style={{
          flex: 'none',
          maxWidth: '45%',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap'
        }}
      >
        {server.name}
      </span>
      {/* Both states serve the same direct path; the badge says whether the
          hub aggregates the server too. */}
      <TextAttribute>
        {intl.formatMessage({
          id:
            server.state === 'enabled'
              ? 'mcp.playground.direct.badge.aggregated'
              : 'mcp.playground.direct.badge.directOnly'
        })}
      </TextAttribute>
      <StatusDot
        statusValue={{
          status: entry.status,
          text: intl.formatMessage({ id: entry.textId })
        }}
      />
      <span className="mcp-provider-path">{directPathOf(server)}</span>
    </Flex>
  );
};

// The select options carry the whole server, so the renderer needs no lookup.
const renderProviderOption = (option: { data: ProviderOption }) => (
  <ProviderOptionRow server={option.data.server} />
);

// The direct-services tab: provider -> tool -> parameters/execute. Providers
// are every callable server — `enabled` (also aggregated in the hub) and
// `direct` (own path only) alike, badged by mode — since both states serve
// the same provider route with the same auth chain. Picking one discovers its
// tools over that path and the shared workbench owns the call form and result.
const DirectServices: React.FC = () => {
  const intl = useIntl();
  const { servers, loading, loaded, error, refresh } = useDirectServers();
  const [providerId, setProviderId] = useState<number | undefined>(undefined);
  const direct = useDirectTools();
  const provider: McpServerPublic | null =
    servers.find((server) => server.id === providerId) ?? null;

  // Selecting a provider is the only trigger for tool discovery; clearing it
  // drops the loaded (or in-flight) tool list with the selection.
  const handleProviderChange = (id?: number) => {
    setProviderId(id);
    const server = servers.find((item) => item.id === id);
    if (server) {
      direct.load(server);
    } else {
      direct.reset();
    }
  };

  // No direct provider at all (or the list failed to load): a full-area
  // empty state instead of a workbench with nothing to pick.
  if (loaded && servers.length === 0) {
    return (
      <div
        style={{
          width: '100%',
          padding: '16px var(--layout-content-inlinepadding)'
        }}
      >
        {error ? (
          <AlertBlockInfo
            type="warning"
            message={
              <Flex align="center" justify="space-between" gap={12}>
                <span>{error}</span>
                <Button type="link" size="small" onClick={refresh}>
                  {intl.formatMessage({ id: 'common.button.retry' })}
                </Button>
              </Flex>
            }
          />
        ) : (
          <NoResult
            minHeight={240}
            loading={loading}
            loadend={loaded}
            dataSource={servers}
            image={<IconFont type="icon-captive_portal" />}
            title={intl.formatMessage({
              id: 'mcp.playground.direct.empty.title'
            })}
            subTitle={intl.formatMessage({
              id: 'mcp.playground.direct.empty.subTitle'
            })}
          />
        )}
      </div>
    );
  }

  // Rendered by the workbench above its tool select, so the cascade reads
  // provider -> tool -> parameters in one panel. Each option carries the
  // projected status and the direct path a client would connect to.
  const providerSelector = (
    <Form.Item
      label={intl.formatMessage({ id: 'mcp.playground.direct.provider' })}
      required
    >
      <Select
        showSearch
        allowClear
        value={providerId}
        loading={loading}
        placeholder={intl.formatMessage({
          id: 'mcp.playground.direct.selectProvider'
        })}
        onChange={handleProviderChange}
        options={servers.map(
          (server): ProviderOption => ({
            value: server.id,
            label: server.name,
            server
          })
        )}
        filterOption={(input, option) => {
          // The option already carries the server; no per-keystroke lookup.
          const server = (option as Partial<ProviderOption> | undefined)
            ?.server;
          const query = input.trim().toLowerCase();
          return (
            !!server &&
            (server.name.toLowerCase().includes(query) ||
              directPathOf(server).toLowerCase().includes(query))
          );
        }}
        optionRender={renderProviderOption}
      />
    </Form.Item>
  );

  // The workbench header's view-code button owns the client-config modal;
  // `directServer` gives it the selected provider's direct path. Keyed on the
  // provider: tool keys are un-prefixed here, so two providers may share a
  // name (`search`, `query`); a remount resets the form, the result and the
  // selection wholesale instead of letting one provider's state ride under
  // the next.
  return (
    <ToolWorkbench
      key={provider?.id ?? 'none'}
      mode="direct"
      groups={direct.groups}
      loading={direct.loading}
      loaded={direct.loaded}
      error={direct.error}
      refresh={direct.refresh}
      callPath={provider ? directPathOf(provider) : ''}
      directServer={provider ?? undefined}
      providerSelector={providerSelector}
    />
  );
};

export default DirectServices;
