import { PageAction } from '@/config';
import _ from 'lodash';
import { FormData, MaasProviderItem } from '../config/types';

export type ProviderApiToken = { hash: string } | { input: string };

// Request body for POST/PUT /model-providers. `api_tokens` is omitted for
// tokenless create/copy and for already-tokenless updates, whereas editing a
// provider that previously stored tokens and clearing every key sends `[]`
// so the backend clears stored credentials instead of keeping them.
export interface ProviderSubmitPayload {
  name: string;
  description?: string | null;
  proxy_url?: string | null;
  proxy_timeout?: number | null;
  api_tokens?: ProviderApiToken[];
  config: Record<string, any>;
  models: FormData['models'];
  clone_from_id?: number;
  [key: string]: any;
}

const KNOWN_NON_DESTINATION_CONFIG_KEYS = new Set([
  'type',
  'claudeVersion',
  'responseJsonSchema',
  'geminiSafetySetting',
  'apiVersion',
  'geminiThinkingBudget',
  'qwenEnableSearch',
  'qwenFileIds',
  'qwenEnableCompatible',
  'bedrockAdditionalFields',
  'awsAccessKey',
  'awsSecretKey',
  'hunyuanAuthId',
  'hunyuanAuthKey',
  'minimaxApiType',
  'minimaxGroupId',
  'moonshotFileId',
  'botType',
  'inputVariable',
  'outputVariable',
  'targetLang',
  'model',
  'modelVersion'
]);

const DEFAULT_ENDPOINTS: Record<string, string> = {
  openai: 'https://api.openai.com/v1',
  claude: 'https://api.anthropic.com',
  qwen: 'https://dashscope.aliyuncs.com',
  doubao: 'https://ark.cn-beijing.volces.com',
  dify: 'https://api.dify.ai',
  'gpustack-lb-typesafe': 'https://api.typesafe.ai'
};

export const normalizeDestinationUrl = (
  url: string | null | undefined
): string | null => {
  if (url === null || url === undefined) {
    return null;
  }
  if (/[\t\r\n]/.test(url)) {
    return `raw:${url}`;
  }
  const stripped = url.trim();
  if (!stripped) {
    return '';
  }
  const schemeMatch = stripped.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):\/\//);
  if (!schemeMatch) {
    return `raw:${stripped}`;
  }
  const afterScheme = stripped.slice(schemeMatch[0].length);
  const authority = afterScheme.split(/[/?#]/, 1)[0];
  const atIndex = authority.lastIndexOf('@');
  const rawUserinfo = atIndex >= 0 ? authority.slice(0, atIndex) : null;

  let parsed: URL;
  try {
    parsed = new URL(stripped);
  } catch {
    return `raw:${stripped}`;
  }
  const scheme = parsed.protocol.slice(0, -1).toLowerCase();
  if (!scheme || !parsed.hostname) {
    return `raw:${stripped}`;
  }
  let port = parsed.port;
  if (
    (scheme === 'http' && port === '80') ||
    (scheme === 'https' && port === '443')
  ) {
    port = '';
  }
  const normalizedPath = parsed.pathname.replace(/\/+$/, '');
  return JSON.stringify([
    scheme,
    rawUserinfo,
    parsed.hostname.toLowerCase(),
    port,
    normalizedPath,
    parsed.search,
    parsed.hash
  ]);
};

const normalizeDomain = (
  domain: string | null | undefined,
  defaultUrl: string
): string | null => {
  if (domain === null || domain === undefined || domain === '') {
    return normalizeDestinationUrl(defaultUrl);
  }
  const trimmed = String(domain).trim();
  if (!trimmed) {
    return normalizeDestinationUrl(defaultUrl);
  }
  const value = trimmed.includes('://') ? trimmed : `https://${trimmed}`;
  return normalizeDestinationUrl(value);
};

const normalizeProviderDestination = (
  config: Record<string, any> | null | undefined,
  proxyUrl: string | null | undefined
): Record<string, any> => {
  const cfg = config || {};
  const type = cfg.type || '';
  const extraEntries: Record<string, any> = {};
  for (const [key, value] of Object.entries(cfg)) {
    if (
      value !== undefined &&
      value !== null &&
      value !== '' &&
      !KNOWN_NON_DESTINATION_CONFIG_KEYS.has(key) &&
      ![
        'openaiCustomUrl',
        'claudeCustomUrl',
        'qwenDomain',
        'doubaoDomain',
        'difyApiUrl',
        'azureServiceUrl',
        'ollamaServerHost',
        'ollamaServerPort',
        'tritonDomain',
        'awsRegion',
        'cloudflareAccountId',
        'endpoint'
      ].includes(key)
    ) {
      extraEntries[key] = value;
    }
  }

  let endpointKey: string | null = null;
  if (type === 'openai') {
    endpointKey = normalizeDestinationUrl(
      cfg.openaiCustomUrl !== undefined &&
        cfg.openaiCustomUrl !== null &&
        cfg.openaiCustomUrl !== ''
        ? String(cfg.openaiCustomUrl)
        : DEFAULT_ENDPOINTS.openai
    );
  } else if (type === 'claude') {
    endpointKey = normalizeDestinationUrl(
      cfg.claudeCustomUrl !== undefined &&
        cfg.claudeCustomUrl !== null &&
        cfg.claudeCustomUrl !== ''
        ? String(cfg.claudeCustomUrl)
        : DEFAULT_ENDPOINTS.claude
    );
  } else if (type === 'qwen') {
    endpointKey = normalizeDomain(cfg.qwenDomain, DEFAULT_ENDPOINTS.qwen);
  } else if (type === 'doubao') {
    endpointKey = normalizeDomain(cfg.doubaoDomain, DEFAULT_ENDPOINTS.doubao);
  } else if (type === 'dify') {
    endpointKey = normalizeDestinationUrl(
      cfg.difyApiUrl !== undefined &&
        cfg.difyApiUrl !== null &&
        cfg.difyApiUrl !== ''
        ? String(cfg.difyApiUrl)
        : DEFAULT_ENDPOINTS.dify
    );
  } else if (type === 'azure') {
    endpointKey = normalizeDestinationUrl(
      cfg.azureServiceUrl != null ? String(cfg.azureServiceUrl) : null
    );
  } else if (type === 'ollama') {
    const host = cfg.ollamaServerHost
      ? String(cfg.ollamaServerHost).trim()
      : '';
    const port =
      cfg.ollamaServerPort !== undefined &&
      cfg.ollamaServerPort !== null &&
      cfg.ollamaServerPort !== ''
        ? `:${String(cfg.ollamaServerPort).trim()}`
        : '';
    endpointKey = host
      ? normalizeDestinationUrl(`http://${host}${port}`)
      : null;
  } else if (type === 'triton') {
    endpointKey = cfg.tritonDomain
      ? normalizeDestinationUrl(`https://${String(cfg.tritonDomain).trim()}`)
      : null;
  } else if (type === 'bedrock') {
    endpointKey = cfg.awsRegion
      ? normalizeDestinationUrl(
          `https://bedrock-runtime.${String(cfg.awsRegion).trim()}.amazonaws.com`
        )
      : null;
  } else if (type === 'gpustack-lb-typesafe') {
    endpointKey = normalizeDestinationUrl(
      cfg.endpoint !== undefined && cfg.endpoint !== null && cfg.endpoint !== ''
        ? String(cfg.endpoint)
        : DEFAULT_ENDPOINTS['gpustack-lb-typesafe']
    );
  }

  return {
    type,
    endpointKey,
    cloudflareAccountId: cfg.cloudflareAccountId || null,
    proxyUrl: normalizeDestinationUrl(
      proxyUrl !== undefined && proxyUrl !== null && proxyUrl !== ''
        ? String(proxyUrl)
        : null
    ),
    extraEntries
  };
};

export const getStoredTokenHashes = (
  currentData?: MaasProviderItem
): Set<string> =>
  new Set(
    (currentData?.api_tokens || [])
      .map((item: { hash?: string } | null) => item?.hash)
      .filter((hash): hash is string => Boolean(hash))
  );

export const isStoredTokenHash = (
  value: string | null | undefined,
  currentData?: MaasProviderItem
): boolean => Boolean(value) && getStoredTokenHashes(currentData).has(value!);

export const hasRetainedStoredTokens = (
  values: Partial<Pick<FormData, 'api_key' | 'api_tokens'>>,
  currentData?: MaasProviderItem,
  action?: string
): boolean => {
  if (action !== PageAction.EDIT && action !== PageAction.COPY) {
    return false;
  }
  const existingHashes = getStoredTokenHashes(currentData);
  if (existingHashes.size === 0) {
    return false;
  }
  if (values.api_key && existingHashes.has(values.api_key)) {
    return true;
  }
  return (values.api_tokens || []).some(
    (token) => Boolean(token) && existingHashes.has(token)
  );
};

export const hasProviderDestinationChanged = (
  currentData: MaasProviderItem | undefined,
  currentConfig: Record<string, any> | null | undefined,
  currentProxyUrl: string | null | undefined
): boolean => {
  if (!currentData?.config) {
    return false;
  }
  const stored = normalizeProviderDestination(
    currentData.config,
    currentData.proxy_url
  );
  const target = normalizeProviderDestination(currentConfig, currentProxyUrl);
  return !_.isEqual(stored, target);
};

export const serializeApiTokens = (
  values: FormData,
  currentData?: MaasProviderItem,
  action?: string
): ProviderApiToken[] | undefined => {
  const apiTokens = values.api_tokens?.filter?.(
    (item) => item && item.trim() !== ''
  );
  const apiTokenList = _.concat([], values.api_key, apiTokens || []).filter(
    (item: string) => item && item.trim() !== ''
  );
  if (apiTokenList.length === 0) {
    // On EDIT, omitting api_tokens tells the backend to retain stored tokens.
    // Send an explicit empty array when clearing a provider that previously
    // stored tokens so the backend removes them instead of keeping them.
    if (
      action === PageAction.EDIT &&
      (currentData?.api_tokens || []).length > 0
    ) {
      return [];
    }
    return undefined;
  }
  if (action === PageAction.CREATE) {
    return apiTokenList.map((item: string) => ({ input: item }));
  }

  // In edit/copy mode a value matching a stored hash is sent back as a
  // `{ hash }` reference instead of a new `{ input }` token.
  const existingTokens = getStoredTokenHashes(currentData);
  return apiTokenList.map((item: string) =>
    existingTokens.has(item) ? { hash: item } : { input: item }
  );
};

// a cleared optional field means "unset" — the backend treats '' as an
// explicitly configured empty value, so send null instead
export const normalizeConfig = (config: FormData['config']) => {
  return _.mapValues(config || {}, (value: any) =>
    value === '' ? null : value
  );
};

// The final POST/PUT payload: drops the raw `api_key` form field and the
// form-only `api_tokens` (hash strings list), and re-adds `api_tokens` when
// the serializer produced credentials or an explicit clear (`[]`).
export const buildProviderSubmitPayload = (
  values: FormData,
  currentData?: MaasProviderItem,
  action?: string,
  customConfig: Record<string, any> = {}
): ProviderSubmitPayload => {
  const apiTokens = serializeApiTokens(values, currentData, action);
  return {
    ..._.omit(values, ['api_key', 'api_tokens']),
    ...(apiTokens !== undefined ? { api_tokens: apiTokens } : {}),
    config: {
      ...normalizeConfig(values.config),
      ...customConfig
    },
    // For a decision-service provider this list is the decision engine
    // cache (category "decision") — it may legitimately be empty before the
    // first fetch.
    models: _.uniqBy(values.models || [], 'name'),
    ...(action === PageAction.COPY && currentData?.id
      ? { clone_from_id: currentData.id }
      : {})
  };
};

// True while editing/copying a SAVED provider that has no stored tokens and
// no freshly typed key. The saved-provider endpoints (/{id}/get-models,
// /{id}/test-model) reject these server-side until they learn to talk to
// tokenless upstreams, so callers warn instead of firing a doomed request.
export const isSavedTokenless = (
  action: string | undefined,
  currentData: MaasProviderItem | undefined,
  typedApiKey: string | null | undefined
): boolean =>
  (action === PageAction.EDIT || action === PageAction.COPY) &&
  !(currentData?.api_tokens || []).length &&
  !typedApiKey;

export default serializeApiTokens;
