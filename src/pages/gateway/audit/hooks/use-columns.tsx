/**
 * Columns for the gateway Audit table — one row per gateway request.
 *
 * Seven columns, in the shape of the model detail page's Request Traces tab:
 * each cell carries its primary value on the first line and whatever
 * qualifies it on a second, description-coloured line. A detail row has about
 * a dozen attributes, and giving each its own column made a 17-column table
 * where the three facts anyone looks for first — which request, did it
 * succeed, what did it cost — were spread across the width. Pairing a value
 * with its qualifier (duration with first-response time, input with output,
 * model with the deployment that served it) keeps every attribute on screen
 * in roughly half the width.
 *
 * Every column carries a `minWidth` floor and the table scrolls with
 * `scroll={{ x: true }}`.
 */
import ProviderLogo, {
  hasProviderLogo
} from '@/pages/maas-provider/components/provider-logo';
import { USAGE_DETAILS_STATUS_OK } from '@/pages/usage/config';
import type {
  UsageDetailsEntity,
  UsageDetailsItem
} from '@/pages/usage/config/types';
import { ArrowRightOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import {
  AutoTooltip,
  CopyButton,
  type TableColumnProps
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex, Tag, Tooltip } from 'antd';
import dayjs from 'dayjs';
import React, { useMemo } from 'react';
import DeletedMark from '../components/deleted-mark';
// The token cell and the clickable tag label take their layout and colours
// from a CSS Module of their own (``cells.module.less``), which travels with
// the primitives rather than with the Audit page: the My requests tab
// imports this module and never loads that page, and a cell rendered
// without the rules has no bar and no colour.
import CellsCss from '../styles/cells.module.less';

export const SECONDARY_COLOR = 'var(--ant-color-text-description)';

// Under a second the millisecond count is the readable form; above it, a
// two-decimal second count stops a 6-digit "123456 ms" from needing parsing.
export const formatMs = (ms: number | null | undefined): string => {
  if (ms == null) return '-';
  return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(2)} s`;
};

// Colour on this page carries meaning and nothing else: a hue marks an
// outcome (status) or a group (the same caller, or the same request method,
// reads the same across rows). Speeds and tags that are only annotations
// stay neutral. All of it is antd preset tag colours, which are low
// saturation in light mode and translucent in dark mode, so no palette of
// our own has to be maintained twice.
const TAG_STYLE: React.CSSProperties = {
  margin: 0,
  fontSize: 12,
  lineHeight: '18px'
};

// One hue per request method, fixed rather than derived: the same method must
// read the same everywhere, and there are few enough to name. Swagger's
// scheme, with two substitutions this page forces — green and red belong to
// the status tag on the same row (success, failure), so POST takes blue and
// DELETE magenta.
const METHOD_COLORS: Record<string, string> = {
  POST: 'blue',
  GET: 'geekblue',
  PUT: 'orange',
  DELETE: 'magenta',
  PATCH: 'cyan',
  HEAD: 'purple',
  OPTIONS: 'gold'
};
const methodColor = (method: string): string =>
  METHOD_COLORS[method.toUpperCase()] ?? 'blue';
// antd's preset tag paints its text with the palette's step 7, which is
// darker than the path above it; step 5 reads like the status tag does.
const methodTextStyle = (method: string): React.CSSProperties => ({
  color: `var(--ant-${methodColor(method)}-5)`
});

// A caller's colour is derived from its name so it is stable across pages
// and refreshes without a registry; which hue a name gets is arbitrary.
const CALLER_COLORS = [
  'blue',
  'purple',
  'cyan',
  'geekblue',
  'magenta',
  'gold',
  'lime',
  'orange'
];
const callerColor = (name: string): string =>
  CALLER_COLORS[
    [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) %
      CALLER_COLORS.length
  ];

// Duration carries no colour. It is the sum of the TTFT and of the answer
// divided by the decode speed, so on its own it mostly measures how long
// the answer was: a thousand-token reply is slow on any model, and a
// request that failed fast would read as the quick one. The two figures
// that do isolate a cause are shown beside it and stay neutral too — their
// thresholds depend on the model and the hardware.

// A token count in the cell, abbreviated from a thousand up so the three
// counts fit on one line: ``1.2k``, ``34k``, ``1.3M``. Two significant
// digits — enough to tell 1.1k from 1.2k at a glance, not enough to stretch
// the line. Below a thousand the exact count, which is most requests.
const formatNumber = (value: number | null | undefined): string => {
  if (value == null) return '-';
  if (value < 1000) return String(value);
  const units: [number, string][] = [
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'k']
  ];
  for (const [size, suffix] of units) {
    if (value >= size) {
      const scaled = value / size;
      // One decimal below a hundred of a unit, none at or above; and a
      // trailing ``.0`` dropped, so 2,000 reads ``2k`` and 12,300 ``12.3k``.
      const digits = scaled < 100 ? 1 : 0;
      return `${scaled.toFixed(digits).replace(/\.0$/, '')}${suffix}`;
    }
  }
  return String(value);
};

// The exact count with separators, for the tooltip: the abbreviation is for
// the line, the precise number is what someone hovers for.
const formatNumberExact = (value: number): string => value.toLocaleString();

// Byte sizes for an MCP call, abbreviated from a kibibyte up so the request
// and response fit on one line: ``512 B``, ``1.2 KB``, ``3.4 MB``. Binary
// units (1024), the way body sizes are usually read.
const BYTE_UNITS: [number, string][] = [
  [1024 ** 3, 'GB'],
  [1024 ** 2, 'MB'],
  [1024, 'KB']
];
const formatBytes = (value: number | null | undefined): string => {
  if (value == null) return '-';
  if (value < 1024) return `${value} B`;
  // A value of 1024 or more always matches at least the smallest unit.
  const [size, suffix] =
    BYTE_UNITS.find(([unit]) => value >= unit) ??
    BYTE_UNITS[BYTE_UNITS.length - 1];
  const scaled = value / size;
  const digits = scaled < 100 ? 1 : 0;
  return `${scaled.toFixed(digits).replace(/\.0$/, '')} ${suffix}`;
};
const formatBytesExact = (value: number | null | undefined): string =>
  value == null ? '-' : `${value.toLocaleString()} B`;

// Decode speed, derived the way the gateway derives the value it hands the
// client: the tokens after the first, over the time after the first token.
// Streaming rows only — a non-streaming row has no first-token stamp — and
// null when the decode window is not positive or there is nothing to divide.
const tokensPerSecond = (record: UsageDetailsItem): number | null => {
  if (record.ttft_ms == null || record.duration_ms == null) return null;
  const decodeMs = record.duration_ms - record.ttft_ms;
  const decoded = record.output_tokens - 1;
  if (decodeMs <= 0 || decoded <= 0) return null;
  return decoded / (decodeMs / 1000);
};

// Tags as stable ``[key, value]`` pairs: keys sorted so two rows with the
// same tags read the same.
const tagEntries = (tags?: Record<string, string> | null): [string, string][] =>
  Object.keys(tags || {})
    .sort()
    .map((key) => [key, tags?.[key] ?? '']);

export const Text: React.FC<{
  value: string | null | undefined;
  maxWidth: number | string;
  secondary?: boolean;
}> = ({ value, maxWidth, secondary }) => (
  <AutoTooltip
    ghost
    style={{
      maxWidth,
      minWidth: 0,
      color: secondary ? SECONDARY_COLOR : undefined
    }}
  >
    <span>{value || '-'}</span>
  </AutoTooltip>
);

// A referenced entity (route / api key / user / organization): the row's own
// name snapshot, dimmed and tagged "Deleted·#id" once the entity is gone —
// the convention every Usage table shares.
export const EntityText: React.FC<{
  entity: UsageDetailsEntity | null;
  maxWidth: number | string;
  secondary?: boolean;
}> = ({ entity, maxWidth, secondary }) => {
  if (!entity) return <span>-</span>;
  return (
    <Flex align="center" gap={4} style={{ minWidth: 0, maxWidth: '100%' }}>
      {entity.deleted && <DeletedMark />}
      <AutoTooltip
        ghost
        style={{
          maxWidth,
          minWidth: 0,
          color: entity.deleted
            ? 'var(--ant-color-text-tertiary)'
            : secondary
              ? SECONDARY_COLOR
              : undefined
        }}
      >
        <span>{entity.name || `#${entity.id}`}</span>
      </AutoTooltip>
    </Flex>
  );
};

type TokenUsage = Pick<
  UsageDetailsItem,
  | 'operation'
  | 'input_tokens'
  | 'input_cached_tokens'
  | 'output_tokens'
  | 'image_count'
  | 'image_pixels'
  | 'call_type'
  | 'input_bytes'
  | 'output_bytes'
>;

// An MCP tool name is namespaced ``provider___tool``. Split it so the list can
// show the function as the primary name and the server it belongs to beneath,
// the way a model row shows the model under its provider. A name without the
// separator (a direct provider call recorded before namespacing) falls back to
// the server name the row already carries.
export const splitMcpToolName = (
  toolName?: string | null,
  fallbackServer?: string | null
): { server: string; tool: string } => {
  if (!toolName) return { server: fallbackServer ?? '', tool: '' };
  const idx = toolName.indexOf('___');
  if (idx < 0) return { server: fallbackServer ?? '', tool: toolName };
  return { server: toolName.slice(0, idx), tool: toolName.slice(idx + 3) };
};

// The one discriminator pair for an MCP row; every cell that switches on it
// goes through here so the two strings cannot drift apart.
export const isMcpToolRow = (record: {
  call_type?: string | null;
  operation?: string | null;
}): boolean =>
  record.call_type === 'mcp_tool' || record.operation === 'mcp_tool_call';

// Token counts with a stacked share bar, both read the same way:
// ``input (cached) / output``, where cached is the part of input that hit
// the cache. The bar splits input into its uncached and
// cached parts (cached is a subset of input, not a fourth kind of token), so
// its segments are the three quantities that actually add up to the request.
// The tooltip spells the shares out, since a 0.4% segment is a sliver and
// nothing more.
export const TokenCell: React.FC<{ record: TokenUsage }> = ({ record }) => {
  const intl = useIntl();
  // An image request is metered in the images it produced and the pixels
  // they cover, so those stand in for the token counts — laid out the same
  // way (a count, a slash, a second quantity) and without the bar: two
  // units have no shares to split. Decided by the operation, so a failed
  // generation that produced nothing reads ``0 / 0`` beside the rows that
  // did, not as a token count with an empty bar.
  if (
    record.operation === 'image_generation' ||
    record.image_count > 0 ||
    record.image_pixels > 0
  ) {
    const title = intl.formatMessage(
      { id: 'gateway.audit.col.images.tip' },
      {
        images: formatNumberExact(record.image_count),
        pixels: formatNumberExact(record.image_pixels)
      }
    );
    return (
      <Tooltip title={title} styles={{ root: { maxWidth: 'none' } }}>
        <div className={CellsCss.tokenCell}>
          <div className={CellsCss.numbers}>
            <span className={CellsCss.in}>
              {formatNumber(record.image_count)}
            </span>
            <span className={CellsCss.separator}>/</span>
            <span className={CellsCss.out}>
              {formatNumber(record.image_pixels)}
            </span>
          </div>
        </div>
      </Tooltip>
    );
  }
  // An MCP tool call is metered in the bytes it moved, not in tokens: the
  // request and response body sizes stand in for input / output, laid out the
  // same way (a count, a slash, a second quantity) and without the bar — two
  // sizes have no shares to split. A row recorded before the sizes were
  // captured falls back to a dash, which reads as "not applicable" rather than
  // a model request that happened to use nothing.
  if (isMcpToolRow(record)) {
    const inBytes = record.input_bytes;
    const outBytes = record.output_bytes;
    if (inBytes == null && outBytes == null) {
      return (
        <Tooltip
          title={intl.formatMessage({ id: 'gateway.audit.col.tokens.mcpTip' })}
        >
          <span style={{ color: SECONDARY_COLOR, cursor: 'help' }}>-</span>
        </Tooltip>
      );
    }
    const title = intl.formatMessage(
      { id: 'gateway.audit.col.tokens.mcpBytesTip' },
      {
        input: formatBytesExact(inBytes),
        output: formatBytesExact(outBytes)
      }
    );
    return (
      <Tooltip title={title} styles={{ root: { maxWidth: 'none' } }}>
        <div className={CellsCss.tokenCell}>
          <div className={CellsCss.numbers}>
            <span className={CellsCss.in}>{formatBytes(inBytes)}</span>
            <span className={CellsCss.separator}>/</span>
            <span className={CellsCss.out}>{formatBytes(outBytes)}</span>
          </div>
        </div>
      </Tooltip>
    );
  }
  const uncached = Math.max(
    record.input_tokens - record.input_cached_tokens,
    0
  );
  const cached = record.input_cached_tokens;
  const output = record.output_tokens;
  const total = uncached + cached + output || 1;
  const share = (n: number) => (total ? (n / total) * 100 : 0);
  const segments: [string, number][] = [
    ['in', uncached],
    ['cached', cached],
    ['out', output]
  ];
  const title = intl.formatMessage(
    { id: 'gateway.audit.col.tokens.shares' },
    {
      input: `${formatNumberExact(uncached)} (${share(uncached).toFixed(1)}%)`,
      cached: `${formatNumberExact(cached)} (${share(cached).toFixed(1)}%)`,
      output: `${formatNumberExact(output)} (${share(output).toFixed(1)}%)`
    }
  );
  return (
    <div className={CellsCss.tokenCell}>
      <div className={CellsCss.numbers}>
        {/* Each count wears its bar segment's colour, so the numbers and the
            bar are read as one thing and no dot is needed to tie them, one
            palette step darker than the bar so they hold up as text. The
            cached count in
            parentheses right after input is the part of input that hit the
            cache. Shown even when 0 — an absent parenthesis would read as
            "unknown". */}
        <span className={CellsCss.in}>{formatNumber(record.input_tokens)}</span>
        <span className={CellsCss.paren}>
          (<span className={CellsCss.cached}>{formatNumber(cached)}</span>)
        </span>
        <span className={CellsCss.separator}>/</span>
        <span className={CellsCss.out}>{formatNumber(output)}</span>
      </div>
      <Tooltip title={title} styles={{ root: { maxWidth: 'none' } }}>
        <div className={CellsCss.bar}>
          {segments.map(
            ([kind, count]) =>
              count > 0 && (
                <div
                  key={kind}
                  className={`${CellsCss.segment} ${CellsCss[kind]}`}
                  style={{ width: `${share(count)}%` }}
                />
              )
          )}
        </div>
      </Tooltip>
    </div>
  );
};

// "Who called": the user, with the API key beneath as a subtitle (keyless
// direct traffic — the UI Playground — has none). The key's whole name is
// one hover away, which is also where a deleted key says so; the dotted
// underline marks the name as the thing to hover.
const CallerCell: React.FC<{ record: UsageDetailsItem }> = ({ record }) => {
  const intl = useIntl();
  const { user, api_key: key } = record;
  if (!user && !key) return <span>-</span>;
  // A deleted caller is dimmed, like every other deleted entity's name.
  const deletedLabelStyle = (deleted?: boolean) =>
    deleted ? { color: 'var(--ant-color-text-tertiary)' } : undefined;
  return (
    <Cell
      primary={
        user ? (
          // The caller's name as a tinted tag, one hue per name, so one
          // caller's rows group together at a glance down a long list. A
          // deleted caller loses its hue: the icon and the grey carry it.
          // The overflow is measured inside the tag (the tooltip wraps the
          // text, not the other way round): a tag that clips its own text
          // never reports an overflow to a tooltip wrapped around it.
          <Tag
            color={
              user.deleted
                ? undefined
                : callerColor(user.name || String(user.id))
            }
            className={user.deleted ? 'text-tertiary' : undefined}
            // Shrink to the name: the subtitle slot stretches its child to
            // the cell's width, which would draw the colour across the column.
            style={{
              ...TAG_STYLE,
              alignSelf: 'flex-start',
              width: 'fit-content'
            }}
          >
            <AutoTooltip
              ghost
              maxWidth={130}
              title={user.name || `#${user.id}`}
              style={deletedLabelStyle(user.deleted)}
            >
              {user.deleted && <DeletedMark style={{ marginRight: 4 }} />}
              {user.name || `#${user.id}`}
            </AutoTooltip>
          </Tag>
        ) : (
          <span>-</span>
        )
      }
      secondary={
        key && (
          <Flex align="center" gap={4} style={{ minWidth: 0 }}>
            <Tooltip
              trigger={['hover', 'focus']}
              styles={{ root: { maxWidth: 'none' } }}
              // The key's own name, so a truncated one can be read whole; a
              // deleted key says so first. Not the access key: it is a
              // credential fragment, and the API Keys page is where it is
              // looked up.
              title={intl.formatMessage(
                {
                  id: key.deleted
                    ? 'gateway.audit.apiKeyDeleted'
                    : 'gateway.audit.apiKey'
                },
                { name: key.name || `#${key.id}` }
              )}
            >
              <span
                tabIndex={0}
                className={key.deleted ? 'text-tertiary' : undefined}
                style={{
                  minWidth: 0,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  color: key.deleted
                    ? 'var(--ant-color-text-tertiary)'
                    : SECONDARY_COLOR,
                  fontSize: 12,
                  cursor: 'help',
                  textDecoration: 'underline dotted',
                  textUnderlineOffset: 3
                }}
              >
                {key.deleted && <DeletedMark style={{ marginRight: 4 }} />}
                {key.name || `#${key.id}`}
              </span>
            </Tooltip>
          </Flex>
        )
      }
    />
  );
};

export const Cell: React.FC<{
  primary: React.ReactNode;
  secondary?: React.ReactNode;
}> = ({ primary, secondary }) => (
  // ``flex: 1`` so the cell fills the table's cell wrapper rather than
  // hugging its content: a column that lays its line out across the full
  // width needs the width to spread into.
  <Flex vertical gap={2} style={{ minWidth: 0, flex: 1 }}>
    {primary}
    {secondary}
  </Flex>
);

// A header that says what the cell holds in one short word and explains the
// arrangement on hover — for cells whose format (``a / b / c``) is compact
// enough to need a legend but not enough to deserve a long title.
export const InfoTitle: React.FC<{ label: string; tip: string }> = ({
  label,
  tip
}) => (
  <Flex align="center" gap={4}>
    <span>{label}</span>
    <Tooltip title={tip} trigger={['hover', 'focus']}>
      <span tabIndex={0} style={{ cursor: 'help', display: 'inline-flex' }}>
        <QuestionCircleOutlined style={{ color: SECONDARY_COLOR }} />
      </span>
    </Tooltip>
  </Flex>
);

const SourceCell: React.FC<{ record: UsageDetailsItem }> = ({ record }) => {
  const intl = useIntl();
  // Two groups across the cell, each centred on the other: the route the
  // caller asked for at the left, and what answered at the right — the
  // model that answered, under a provider or deployment logo, with the
  // provider or cluster it ran on beneath. The subtitle belongs to the
  // target group, so the route and arrow stay level with the middle of both
  // lines rather than with the first one. The arrow is always shown, so a
  // row reads the same whether or not the route is named after its target.
  const isProvider = !!record.provider_name;
  // An MCP row names a function, not a model: the tool is the primary name and
  // the server it belongs to is the subtitle, with no provider logo.
  const isMcp = isMcpToolRow(record);
  const mcp = isMcp
    ? splitMcpToolName(record.tool_name, record.model_name)
    : null;
  const targetName = mcp ? mcp.tool || record.model_name : record.model_name;
  // What the subtitle names, spelled out as branches for the same reason as
  // the title below.
  let subtitleName: string | null;
  if (mcp) {
    subtitleName = mcp.server;
  } else if (isProvider) {
    subtitleName = record.provider_name;
  } else {
    subtitleName = record.cluster_name;
  }
  // The logo of what served the request. A provider type with no logo on
  // file (none recorded, or one this build does not ship) renders nothing:
  // an ``img`` with an empty source would show as a broken image.
  const logoType = isProvider ? record.provider_type || '' : 'deployments';
  const hasLogo = !isMcp && hasProviderLogo(logoType);
  // What the subtitle names: the MCP server, the provider or the cluster.
  // The three cases are mutually exclusive, spelled out as branches rather
  // than a nested conditional so each reads on its own line.
  let subtitleTitle: string;
  if (isMcp) {
    subtitleTitle = intl.formatMessage(
      { id: 'gateway.audit.mcpServer' },
      { name: subtitleName }
    );
  } else if (isProvider) {
    subtitleTitle = intl.formatMessage(
      { id: 'gateway.audit.provider' },
      { name: record.provider_name }
    );
  } else {
    subtitleTitle = intl.formatMessage(
      { id: 'gateway.audit.cluster' },
      { name: record.cluster_name }
    );
  }
  return (
    // The cell is split into two equal halves with the arrow fixed between
    // them: the arrow is in the middle of the cell whatever the two names
    // weigh, and a long name gives up its own half (ellipsised, the full
    // text on hover) rather than pushing the arrow aside.
    <Flex align="center" gap={8} style={{ minWidth: 0, width: '100%' }}>
      {/* Nothing on the left for a direct call: the arrow then leads from
          the caller to what answered. A route deleted before the row was
          written keeps its id, so it is named ``#id`` and marked like every
          other deleted entity — not left blank, which would read as a call
          that was never routed. */}
      <Flex style={{ flex: '1 1 0', minWidth: 0, overflow: 'hidden' }}>
        {record.route && <EntityText entity={record.route} maxWidth="100%" />}
      </Flex>
      {/* The route leads to what answered: the brand colour on the arrow
          is the one accent the cell gets. */}
      <ArrowRightOutlined
        style={{
          color: 'var(--ant-color-primary)',
          fontSize: 11,
          flexShrink: 0
        }}
      />
      <Flex
        vertical
        align="flex-end"
        gap={2}
        style={{ flex: '1 1 0', minWidth: 0, overflow: 'hidden' }}
      >
        <Flex align="center" gap={6} style={{ maxWidth: '100%', minWidth: 0 }}>
          {hasLogo && (
            <span style={{ display: 'inline-flex', flexShrink: 0 }}>
              <ProviderLogo provider={logoType} />
            </span>
          )}
          {/* Both kinds of target name their line the same way: the model
              that answered, under the logo of what served it. An MCP row
              names the tool function here instead. */}
          <Text value={targetName} maxWidth="100%" />
        </Flex>
        {/* The subtitle says where it ran: the provider's own name for an
            external provider, the cluster for a deployment. Both are
            identified by hover rather than by a prefix on every row; the
            tooltip names which of the two it is. */}
        {subtitleName && (
          <Tooltip
            trigger={['hover', 'focus']}
            styles={{ root: { maxWidth: 'none' } }}
            title={subtitleTitle}
          >
            <span
              tabIndex={0}
              className="text-tertiary"
              style={{
                maxWidth: '100%',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                cursor: 'help',
                textDecoration: 'underline dotted',
                textUnderlineOffset: 3
              }}
            >
              {subtitleName}
            </span>
          </Tooltip>
        )}
      </Flex>
    </Flex>
  );
};

// ``onTagFilter``: clicking a tag in the Tags column applies the tag filter
// to that key/value pair, the way a worker's label does. Optional so the
// hook stays usable on its own.
const useColumns = (
  onTagFilter?: (key: string, value: string) => void
): TableColumnProps[] => {
  const intl = useIntl();

  return useMemo(() => {
    const columns: TableColumnProps[] = [
      {
        title: intl.formatMessage({ id: 'gateway.audit.col.request' }),
        dataIndex: 'request_id',
        key: 'request_id',
        // The row's identity: the one column the settings cannot hide, or
        // every column could be switched off and the table left empty.
        hideable: false,
        // The id is what gets quoted, but the copy button copies the whole
        // of it and the tooltip shows it, so the column need not hold all 36
        // characters at once.
        minWidth: 350,
        maxWidth: 380,
        render: (_: unknown, record: UsageDetailsItem) => (
          <Cell
            primary={
              record.request_id ? (
                <Flex align="center" gap={4}>
                  <Text value={record.request_id} maxWidth={330} />
                  {/* The id a user quotes to ask about one request, so it is
                      the one cell here meant to be copied rather than read. */}
                  <CopyButton
                    text={record.request_id}
                    type="link"
                    btnStyle={{ flexShrink: 0 }}
                  />
                </Flex>
              ) : (
                <span>-</span>
              )
            }
            // Date, then outcome as a badge: ``<date> <code>``. The list is
            // in time order, so the stamp is a reference point; the badge
            // after it says how that request ended without a column of its own.
            secondary={
              <Flex align="center" gap={8} style={{ minWidth: 0 }}>
                {record.time && (
                  <Text
                    value={dayjs(record.time).format('YYYY-MM-DD HH:mm:ss')}
                    maxWidth={180}
                    secondary
                  />
                )}
                {/* The outcome as a coloured badge rather than a dot: it is
                    the one thing an admin scans a long list for, and a filled
                    shape is found faster than a small circle. */}
                <Tag
                  color={
                    record.status_code === USAGE_DETAILS_STATUS_OK
                      ? 'success'
                      : 'error'
                  }
                  style={TAG_STYLE}
                >
                  {record.status_code}
                </Tag>
                {/* Past the hot-table retention window; tells the reader
                    why this row is slower to query and cannot be
                    re-aggregated. */}
                {record.archived && (
                  <Tag style={TAG_STYLE}>
                    {intl.formatMessage({ id: 'gateway.audit.archived' })}
                  </Tag>
                )}
              </Flex>
            }
          />
        )
      }
    ];

    columns.push(
      {
        title: intl.formatMessage({ id: 'gateway.audit.col.caller' }),
        dataIndex: 'user',
        key: 'user',
        minWidth: 130,
        render: (_: unknown, record: UsageDetailsItem) => (
          <CallerCell record={record} />
        )
      },
      {
        title: intl.formatMessage({ id: 'gateway.audit.col.uri' }),
        dataIndex: 'request_path',
        key: 'request_path',
        minWidth: 270,
        maxWidth: 370,
        render: (_: unknown, record: UsageDetailsItem) => (
          <Cell
            // The method sits beneath the path, which keeps the whole width
            // of the column for the path. A tinted tag in the status tag's
            // style, sized a step smaller than it so the subtitle stays the
            // lighter of the two lines; absent on rows recorded before the
            // method was captured.
            secondary={
              record.request_method && (
                // Shrink to the text: the subtitle slot stretches its child
                // to the cell's width, which would draw a bar under the path.
                <Tag
                  color={methodColor(record.request_method)}
                  style={{
                    ...TAG_STYLE,
                    ...methodTextStyle(record.request_method),
                    alignSelf: 'flex-start',
                    width: 'fit-content',
                    fontSize: 11,
                    lineHeight: '16px',
                    marginTop: 2
                  }}
                >
                  {record.request_method}
                </Tag>
              )
            }
            primary={
              <Flex align="center" gap={4} style={{ minWidth: 0 }}>
                <Text value={record.request_path} maxWidth={330} />
                {/* The model's own id for the response is an occasional
                      troubleshooting lookup, not something read per row: one
                      icon, the id and a copy button one hover away. */}
                {record.upstream_response_id && (
                  <Tooltip
                    trigger={['hover', 'focus']}
                    styles={{ root: { maxWidth: 'none' } }}
                    title={
                      <Flex align="center" gap={8}>
                        <span>
                          {intl.formatMessage(
                            { id: 'gateway.audit.upstreamResponseId' },
                            { id: record.upstream_response_id }
                          )}
                        </span>
                        <CopyButton
                          text={record.upstream_response_id}
                          type="link"
                          size="small"
                        />
                      </Flex>
                    }
                  >
                    <span
                      tabIndex={0}
                      style={{ flexShrink: 0, cursor: 'help' }}
                    >
                      <QuestionCircleOutlined
                        style={{ color: SECONDARY_COLOR }}
                      />
                    </span>
                  </Tooltip>
                )}
              </Flex>
            }
          />
        )
      },
      {
        // Two labels at the two ends of the header, matching the cell
        // beneath: the route the caller asked for on the left, what
        // answered on the right.
        title: (
          <Flex
            className={CellsCss.sourceTitle}
            justify="space-between"
            style={{ flex: 1, minWidth: 0 }}
          >
            <span>{intl.formatMessage({ id: 'gateway.audit.col.route' })}</span>
            <span>
              {intl.formatMessage({ id: 'gateway.audit.col.modelProvider' })}
            </span>
          </Flex>
        ),
        dataIndex: 'model_name',
        key: 'model_name',
        // The header is laid out as two labels at the two ends; the column
        // settings list wants the column's name, not both of them run
        // together.
        settingTitle: intl.formatMessage({
          id: 'gateway.audit.col.modelProvider'
        }),
        minWidth: 340,
        render: (_: unknown, record: UsageDetailsItem) => (
          <SourceCell record={record} />
        )
      },
      {
        title: (
          <InfoTitle
            label={intl.formatMessage({ id: 'gateway.audit.col.tokens' })}
            tip={intl.formatMessage({ id: 'gateway.audit.col.tokens.tip' })}
          />
        ),
        dataIndex: 'input_tokens',
        key: 'input_tokens',
        minWidth: 140,
        maxWidth: 240,
        // Centred like the chart it is: the counts sit over the middle of
        // their bar, and the two read as one figure rather than as a number
        // with a decoration under it.
        align: 'center',
        // Three counts in a fixed order — input / cached / output — each
        // in its bar segment's colour, and a stacked bar of their shares beneath.
        // The cached count is shown even when 0: a missing middle segment
        // would be read as a missing value, not as "nothing cached".
        render: (_: unknown, record: UsageDetailsItem) => (
          <TokenCell record={record} />
        )
      },
      {
        title: (
          <InfoTitle
            label={intl.formatMessage({ id: 'gateway.audit.col.duration' })}
            tip={intl.formatMessage(
              { id: 'gateway.audit.col.duration.tip' },
              {
                ttft: intl.formatMessage({ id: 'gateway.audit.col.ttft' }),
                tps: intl.formatMessage({ id: 'gateway.audit.col.tps' })
              }
            )}
          />
        ),
        dataIndex: 'duration_ms',
        key: 'duration_ms',
        minWidth: 130,
        maxWidth: 150,
        // ``duration / TTFT`` on the first line, the decode speed beneath.
        // The TTFT is underlined and explains itself on hover: it is the one
        // abbreviation on the row a new reader cannot unpack alone. Both
        // streaming figures are absent on the non-streaming path.
        render: (_: unknown, record: UsageDetailsItem) => {
          const tps = tokensPerSecond(record);
          const ttftTip = intl.formatMessage(
            { id: 'gateway.audit.col.ttft.tip' },
            { ttft: intl.formatMessage({ id: 'gateway.audit.col.ttft' }) }
          );
          return (
            <Cell
              primary={
                <Flex align="center" gap={4} style={{ minWidth: 0 }}>
                  <span>{formatMs(record.duration_ms)}</span>
                  {record.ttft_ms != null && (
                    <>
                      <span
                        style={{ color: 'var(--ant-color-text-quaternary)' }}
                      >
                        /
                      </span>
                      <Tooltip
                        trigger={['hover', 'focus']}
                        styles={{ root: { maxWidth: 'none' } }}
                        title={ttftTip}
                      >
                        <span
                          tabIndex={0}
                          className="text-tertiary"
                          style={{
                            cursor: 'help',
                            textDecoration: 'underline dotted',
                            textUnderlineOffset: 3
                          }}
                        >
                          {formatMs(record.ttft_ms)}
                        </span>
                      </Tooltip>
                    </>
                  )}
                </Flex>
              }
              secondary={
                tps != null && (
                  <Text
                    value={`${tps.toFixed(1)} ${intl.formatMessage({ id: 'gateway.audit.col.tps' })}`}
                    maxWidth={120}
                    secondary
                  />
                )
              }
            />
          );
        }
      },
      {
        // Always present, empty or not: which tags exist is a configuration
        // decision whose effect the reader should be able to see, and a
        // column that appears only once data exists reads as a missing
        // feature before that.
        title: intl.formatMessage({ id: 'gateway.audit.col.tags' }),
        dataIndex: 'tags',
        key: 'tags',
        minWidth: 300,
        render: (_: unknown, record: UsageDetailsItem) => {
          const entries = tagEntries(record.tags);
          if (!entries.length) return <span>-</span>;
          // Plain ``key: value`` text in the worker table's label style — no
          // pill: a tag is an annotation, and the pill competed with the
          // coloured numbers and status on the row. Clicking one applies the
          // tag filter to it, as a worker label does.
          return (
            <Flex wrap gap={6} style={{ minWidth: 0 }}>
              {entries.map(([key, value]) => {
                const text = `${key}: ${value}`;
                const clickable = !!onTagFilter;
                return (
                  // Not ``ghost``: that mode drops the className and role
                  // from the root, and the click-to-filter lives on them.
                  <AutoTooltip
                    key={key}
                    maxWidth={240}
                    title={text}
                    className={clickable ? CellsCss.tagLabel : undefined}
                    role={clickable ? 'button' : undefined}
                    tabIndex={clickable ? 0 : undefined}
                    onClick={
                      clickable
                        ? (event) => {
                            event.stopPropagation();
                            onTagFilter(key, value);
                          }
                        : undefined
                    }
                    onKeyDown={
                      clickable
                        ? (event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              event.stopPropagation();
                              onTagFilter(key, value);
                            }
                          }
                        : undefined
                    }
                  >
                    {text}
                  </AutoTooltip>
                );
              })}
            </Flex>
          );
        }
      }
    );

    return columns;
  }, [intl, onTagFilter]);
};

export default useColumns;
