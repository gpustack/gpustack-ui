import { useIntl } from '@umijs/max';
import { Tooltip } from 'antd';
import { PolicyTextMap } from '../config/mcp-display';
import type { McpAccessPolicy, McpToolAccessPolicy } from '../config/types';

interface McpPolicyTextProps {
  policy?: McpAccessPolicy | string | null;
  // Optional hover hint (e.g. override vs inherited); omitted for the
  // provider row, which has no parent policy to compare against.
  tooltip?: React.ReactNode;
}

// One shared access-policy readout so the provider row, the expanded tool
// rows and the detail catalog all render identically: the plain policy label,
// no dot and no bordered tag. The label alone carries the meaning.
const McpPolicyText: React.FC<McpPolicyTextProps> = ({ policy, tooltip }) => {
  const intl = useIntl();
  // A missing policy reads as a dash rather than as a message id, which
  // formatMessage would render as the raw key (or nothing for null).
  if (policy == null || policy === '') {
    return <span className="text-quaternary">-</span>;
  }
  const label = intl.formatMessage({
    id: PolicyTextMap[policy] ?? policy
  });
  const node = <span>{label}</span>;
  return tooltip ? <Tooltip title={tooltip}>{node}</Tooltip> : node;
};

// The tool-level policy readout. An inherited tool shows just a dash: its
// effective access is the provider's, already visible on the parent row, so
// repeating the provider label adds nothing. The tooltip states which provider
// policy it follows. An override shows the overriding policy instead.
export const McpToolPolicyCell: React.FC<{
  toolPolicy?: McpToolAccessPolicy | null;
  providerPolicy?: McpAccessPolicy | string;
}> = ({ toolPolicy, providerPolicy }) => {
  const intl = useIntl();
  if (!toolPolicy) {
    const providerLabel =
      providerPolicy == null || providerPolicy === ''
        ? ''
        : intl.formatMessage({
            id: PolicyTextMap[providerPolicy] ?? providerPolicy
          });
    return (
      <Tooltip
        title={intl.formatMessage(
          { id: 'mcp.tools.policy.inherit' },
          { policy: providerLabel }
        )}
      >
        <span className="text-quaternary">-</span>
      </Tooltip>
    );
  }
  // `owner` / `admin` are platform-seeded role gates on a delegated
  // server's tools, not an override of the provider policy: the label alone
  // carries the meaning, with no override tooltip.
  if (toolPolicy === 'owner' || toolPolicy === 'admin') {
    return <McpPolicyText policy={toolPolicy} />;
  }
  return (
    <McpPolicyText
      policy={toolPolicy}
      tooltip={intl.formatMessage({ id: 'mcp.tools.policy.override' })}
    />
  );
};

export default McpPolicyText;
