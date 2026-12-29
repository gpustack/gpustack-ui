import type { ComponentType } from 'react';

export interface UsageFilterItem {
  identity: {
    value: {
      cluster_name: string;
      user_name: string;
      api_key_name: string | null;
      access_key: string | null;
      api_key_is_custom: boolean | null;
      provider_type: string | null;
      provider_name: string | null;
      route_name: string | null;
      // Resolved live from principals (platform-wide "All" view only).
      organization_name?: string | null;
      // ``org`` / ``user`` / ``group`` — the consumer may be a person, not an
      // Org, which is what the export's Organization Type column reports. The
      // server sends it; the preview reads it through this field.
      organization_kind?: string | null;
      group_name?: string | null;
    };
    current: {
      user_id: number | null;
      api_key_id: string | null;
      route_id: number | null;
      organization_id?: number | null;
      group_id?: number | null;
    };
  };
  label: string;
  deleted: boolean;
}

export interface UsageOption {
  key: string;
  label: string;
  domain?: 'tokens' | 'media' | string;
}

export interface TimeSeriesSummary {
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  api_requests: number;
  models_called: number;
  image_count?: number;
  image_pixels?: number;
  video_count?: number;
  video_seconds?: number;
  video_unknown_duration_requests?: number;
  audio_characters?: number;
  audio_seconds?: number;
  audio_unknown_duration_requests?: number;
}

export interface TimeLineItem {
  date: string;
  value: number;
}

export type TimeSeriesItem = UsageFilterItem & {
  timeline: TimeLineItem[];
};

export interface TimeSeriesData {
  summary: TimeSeriesSummary;
  metric: 'string';
  group_by: 'string';
  granularity: 'string';
  series: TimeSeriesItem[];
}

export type BreakdownItem = {
  cluster_name: string;
  user_name: string;
  api_key_name: string;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  api_requests: number;
  input_cached_tokens: number;
  avg_tokens_per_request: number;
  models_called: number;
  api_keys_used: number;
  image_count?: number;
  image_pixels?: number;
  video_count?: number;
  video_seconds?: number;
  video_unknown_duration_requests?: number;
  audio_characters?: number;
  audio_seconds?: number;
  audio_unknown_duration_requests?: number;
  last_active: string;
  provider_type: string;
  provider_name: string;
  user: UsageFilterItem;
  model: UsageFilterItem;
  route: UsageFilterItem;
  api_key: UsageFilterItem;
  organization: UsageFilterItem;
  date: {
    value: string;
    label: string;
  };
  operation?: {
    value: string | null;
    label: string;
    deleted?: boolean;
  };
};

export interface UsageBreakdownResponse {
  summary: TimeSeriesSummary;
  group_by: string[];
  granularity: string;
  pagination: {
    page: number;
    perPage: number;
    total: number;
    totalPage: number;
  };
  items: BreakdownItem[];
}

export interface UsageMeta {
  metrics?: UsageOption[];
  operations?: UsageOption[];
  group_bys?: UsageOption[];
  filters: {
    users: UsageFilterItem[];
    api_keys: UsageFilterItem[];
    routes: UsageFilterItem[];
    // Platform-wide "All" view only; empty otherwise (backend-gated).
    organizations?: UsageFilterItem[];
    user_groups?: UsageFilterItem[];
  };
}

export type FilterOptionType = Omit<UsageFilterItem, 'label' | 'deleted'>;

// The full breakdown filter set (route / user / api_key + org / user_group).
// Every breakdown table sends all active dimensions — matching the trend
// chart — so e.g. a user filter narrows the Models table too, not only the
// Users table. ``organizations`` / ``user_groups`` are only ever populated in
// the platform-wide "All" view (their filter options are backend-gated).
export type BreakdownFilters = {
  routes?: FilterOptionType[];
  users?: FilterOptionType[];
  api_keys?: FilterOptionType[];
  organizations?: FilterOptionType[];
  user_groups?: FilterOptionType[];
  operations?: string[];
  exclude_operations?: string[];
};

// A breakdown sub-tab contributed by a plugin (e.g. the enterprise
// Organization tab). ``isVisible`` is a PLAIN function (not a hook) called
// during render to gate the tab on the current context — the plugin reads any
// runtime state it needs non-reactively (e.g. the selected-org from storage),
// so the host never calls a hook in a loop (Rules of Hooks).
export interface BreakdownExtraTab {
  key: string;
  labelId: string;
  isVisible?: (ctx: { scope: string }) => boolean;
  Component: ComponentType<{
    filters: BreakdownFilters;
    dateRange: { start_date: string; end_date: string };
    scope: string;
    pageResetKey?: number;
    refreshKey?: number;
  }>;
}

// One logical table in an export. A sheet is an INDEPENDENT breakdown query,
// not another dimension on a shared one — which is why the number of tables
// can never be read off `group_by`'s length (`group_by` is a compound
// grouping; the chart export is a single table grouped by four dimensions).
export type UsageExportSheet = {
  // Stable machine key: names the CSV member (`by_<key>.csv`) and is what
  // downstream scripts match on. Never the localized display name.
  key: string;
  group_by: string[];
  name?: string;
  sort_by?: string;
};

export type UsageExportRequest = {
  start_date: string;
  end_date: string;
  scope: string;
  filters: BreakdownFilters;
  granularity?: string;
  sort_by?: string;
  format?: 'csv' | 'xlsx';
  // Exactly one of these: `group_by` for a single table, `sheets` for several.
  group_by?: string[];
  sheets?: UsageExportSheet[];
  // ``'auto'`` asks the server to cut an over-large result into row slices
  // inside one archive. Declared because two call sites send it; it type-checked
  // only because those payloads were typed ``any``.
  split?: 'auto';
};

// One exported column: `key` is what the preview reads a value by, `title` is
// the header the file will carry. Both come from the server so the preview
// renders exactly the file's column set without re-deriving it.
export type UsageExportColumn = {
  key: string;
  title: string;
};

export type UsageExportSheetEstimate = {
  key: string;
  name?: string;
  total: number;
  columns?: UsageExportColumn[];
  // False when the caller may not run this sheet (e.g. the Organization
  // breakdown outside the platform-wide view). The server reports it per sheet
  // and refuses the export outright if an unavailable sheet is requested, so
  // nothing in the UI consumes these yet — the multi-sheet entries build their
  // sheet list from the same visibility gate the tab strip uses, so an
  // unavailable one is never asked for. Kept because the alternative to
  // per-sheet reporting is a whole-dialog failure with no way to say which
  // table caused it.
  available: boolean;
  reason?: string;
};

export type UsageExportEstimate = {
  sheets: UsageExportSheetEstimate[];
  total: number;
  // Server-side thresholds, echoed for the messages that quote a number.
  soft_limit: number;
  hard_limit: number;
  // The verdicts themselves. `total` is the SUM over sheets — the row count of
  // the whole file, right for display — but the limits are enforced PER SHEET.
  // Comparing `total` against `hard_limit` refused four 30k-row tables that the
  // export endpoint accepts, so the decision is the server's, not ours.
  exceeds_soft_limit: boolean;
  exceeds_hard_limit: boolean;
  // Only set when over the limit. Computed server-side by the same helper the
  // rejection error uses, so the hint before the click and the message after
  // one can't give conflicting advice.
  suggested_max_days?: number;
  // The same remedies the rejection error carries, offered up front so the
  // dialog can render them as one-click actions.
  suggestions?: UsageExportErrorDetails['suggestions'];
  // Files a split export would produce; absent when the result fits. Parts
  // are slices of the row stream, so this is exact — `ceil(total / limit)` —
  // and every grouping can be split.
  split_parts?: number;
  // The format the export will actually produce — differs from the requested
  // one when the result cannot fit an Excel worksheet.
  effective_format?: 'csv' | 'xlsx';
};

// --- Request details: one row per request (the per-request audit list) ---

// One referenced entity on a detail row. ``id`` is the stable key and
// survives the entity's deletion; ``name`` is the row's display snapshot.
export interface UsageDetailsEntity {
  id: number;
  name: string | null;
  user_id?: number | null;
  user_name?: string | null;
  deleted: boolean;
}

export type UsageDetailsOperation =
  | 'completion'
  | 'chat_completion'
  | 'embedding'
  | 'rerank'
  | 'image_generation'
  | 'video_generation'
  | 'audio_speech'
  | 'audio_transcription';

export interface UsageDetailsItem {
  id: number;
  // When the request finished, or when the row was written.
  time: string;
  started_at: string | null;
  completed_at: string | null;
  // ``completed_at - started_at`` in ms; null when either stamp is missing.
  duration_ms: number | null;
  // Two values only: 200 succeeded, 500 failed / interrupted.
  status_code: number;
  completed: boolean;
  request_id: string | null;
  upstream_response_id: string | null;
  operation: UsageDetailsOperation | null;
  // The endpoint that was called; present even when ``operation`` is not.
  request_path: string | null;
  // The HTTP method (``POST``), upper-cased at the gateway; null on rows
  // recorded before it was captured.
  request_method: string | null;
  // Caller-supplied attribution (the configured attributionHeaders), e.g.
  // ``{ user-agent: 'curl/8.4.0' }``. Empty when the request carried none.
  tags: Record<string, string>;
  model_id: number | null;
  // The deployment that served the request.
  model_name: string;
  route: UsageDetailsEntity | null;
  api_key: UsageDetailsEntity | null;
  user: UsageDetailsEntity | null;
  // The consumer tenant (the API key's owner); null for keyless traffic.
  organization: UsageDetailsEntity | null;
  provider_name: string | null;
  provider_type: string | null;
  cluster_name: string | null;
  input_tokens: number;
  input_cached_tokens: number;
  output_tokens: number;
  total_tokens: number;
  // Media requests carry no tokens: they are metered in native physical units.
  image_count: number;
  image_pixels: number;
  video_count?: number;
  video_seconds?: number | null;
  video_width?: number | null;
  video_height?: number | null;
  audio_characters?: number;
  audio_seconds?: number | null;
  // Streaming only; null on the non-streaming path.
  ttft_ms: number | null;
  // Read from the archive table — past the hot-table retention window.
  archived: boolean;
}

// Totals over the whole filtered set, not the current page.
export interface UsageDetailsSummary {
  requests: number;
  failed_requests: number;
  input_tokens: number;
  input_cached_tokens: number;
  output_tokens: number;
  total_tokens: number;
  image_count: number;
  image_pixels: number;
  video_count?: number;
  video_seconds?: number;
  video_unknown_duration_requests?: number;
  audio_characters?: number;
  audio_seconds?: number;
  audio_unknown_duration_requests?: number;
}

export interface UsageDetailsResponse {
  pagination: {
    page: number;
    perPage: number;
    total: number;
    totalPage: number;
  };
  summary: UsageDetailsSummary;
  items: UsageDetailsItem[];
}

// Filter options derived from the rows the caller can see in the date range.
// ``users`` is empty in self scope (backend-gated).
export interface UsageDetailsMeta {
  routes: UsageDetailsEntity[];
  api_keys: UsageDetailsEntity[];
  users: UsageDetailsEntity[];
  // Deployment names, external providers and clusters seen in the rows.
  models: string[];
  providers: UsageDetailsEntity[];
  clusters: UsageDetailsEntity[];
  // The codes that actually appear, for the status filter's captions.
  status_codes: number[];
  // One entry per distinct ``key: value`` pair in the visible rows.
  tags: UsageDetailsTagOption[];
  // The server bounds the pairs it reads (the values are caller-supplied, so
  // one client can make every pair distinct). True when ``tags`` is a subset:
  // a value that is not offered can still be typed and still matches rows.
  tags_truncated: boolean;
}

export interface UsageDetailsTagOption {
  key: string;
  value: string;
}

// The filters every details endpoint shares. A detail row IS the entity, so
// these are plain single-valued ids — unlike the breakdown's identity
// snapshots. ``scope`` is always sent: the export treats an explicit ``all``
// from a non-manager as a refusal rather than downgrading it.
export type UsageDetailsFilters = {
  start_date: string;
  end_date: string;
  scope: string;
  route_id?: number;
  // The deployment by name: the id is optional on the row, the name is not.
  model_name?: string;
  provider_id?: number;
  cluster_id?: number;
  api_key_id?: number;
  user_id?: number;
  request_id?: string;
  operation?: UsageDetailsOperation | UsageDetailsOperation[] | string[];
  request_path?: string;
  // Exact, folded to upper case server-side.
  request_method?: string;
  // One tag to match; the value may be a glob. Both or neither.
  tag_key?: string;
  tag_value?: string;
  // ``success`` is 2xx, ``failure`` 4xx and up; ``status_code`` is one
  // exact code instead.
  status?: UsageDetailsStatus;
  status_code?: number;
};

export type UsageDetailsStatus = 'success' | 'failure';

export type UsageDetailsListParams = UsageDetailsFilters & {
  page: number;
  perPage: number;
};

// --- My requests: a user's own requests over the usage details rows ---

// The caller's own API key a request was made with: never its access key,
// and not the user it belongs to, who is the caller.
export interface UsageRequestKey {
  id: number;
  name: string | null;
  deleted: boolean;
}

// One of the caller's own requests. What a usage-detail row also carries —
// the deployment, provider and cluster behind the name that was asked for,
// the consumer tenant, the user, the key's access key — is not in this type
// on purpose: the server's own type leaves it out, and this mirrors that.
export interface UsageRequestItem {
  request_id: string | null;
  upstream_response_id: string | null;
  // When the request finished, or when the row was written.
  time: string;
  started_at: string | null;
  completed_at: string | null;
  duration_ms: number | null;
  // Two values only: 200 succeeded, 500 failed / interrupted.
  status_code: number;
  completed: boolean;
  operation: UsageDetailsOperation | null;
  request_path: string | null;
  request_method: string | null;
  // The attribution headers the caller sent. Empty when there were none.
  tags: Record<string, string>;
  // The name the caller addressed: the route's, or the deployment's for a
  // direct call.
  model: string;
  api_key: UsageRequestKey | null;
  input_tokens: number;
  input_cached_tokens: number;
  output_tokens: number;
  total_tokens: number;
  image_count: number;
  image_pixels: number;
  video_count?: number;
  video_seconds?: number | null;
  video_width?: number | null;
  video_height?: number | null;
  audio_characters?: number;
  audio_seconds?: number | null;
  ttft_ms: number | null;
}

export interface UsageRequestsResponse {
  pagination: {
    page: number;
    perPage: number;
    total: number;
    totalPage: number;
  };
  summary: UsageDetailsSummary;
  items: UsageRequestItem[];
}

// Options derived from the caller's own rows in the date range. There is no
// route, provider, cluster or user to pick from.
export interface UsageRequestsMeta {
  api_keys: UsageRequestKey[];
  // The names the list shows, which is what ``model_name`` matches on.
  models: string[];
  status_codes: number[];
  tags: UsageDetailsTagOption[];
  // ``tags`` is a bounded subset; see ``UsageDetailsMeta.tags_truncated``.
  tags_truncated: boolean;
}

// What a user narrows their own requests with. The server refuses the
// audit list's other filters (another user, the route, the provider, the
// cluster) and any unknown parameter, so nothing else may be sent. ``scope``
// is never sent: the rows are the caller's own, always.
export type UsageRequestsFilters = {
  start_date: string;
  end_date: string;
  api_key_id?: number;
  model_name?: string;
  request_id?: string;
  operation?: UsageDetailsOperation | UsageDetailsOperation[] | string[];
  request_path?: string;
  request_method?: string;
  status?: UsageDetailsStatus;
  status_code?: number;
  tag_key?: string;
  tag_value?: string;
};

export type UsageRequestsListParams = UsageRequestsFilters & {
  page: number;
  perPage: number;
};

// Structured payload on an over-limit / unsupported-format error, carried in
// `ErrorResponse.details`. The suggestions are what make the error actionable
// — "narrow the range" alone is true and useless.
export type UsageExportErrorDetails = {
  // The kinds the server actually emits. `string` keeps a future one from
  // failing to typecheck — it falls back to the server's own message rather
  // than being dropped (see describeExportError).
  kind: 'export_too_large' | 'export_split_too_many_parts' | string;
  sheet?: string;
  total: number;
  limit: number;
  suggestions?: {
    action: 'shorten_range' | 'split_export' | string;
    max_days?: number;
    parts?: number;
  }[];
};
