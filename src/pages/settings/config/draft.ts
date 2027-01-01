import {
  bindings,
  callbacks,
  commonFields,
  groupFields,
  groupKeys,
  isGeneralKey,
  providerFields,
  providers,
  secrets
} from './index';
import type {
  Capability,
  FieldErrors,
  Provider,
  Setting,
  SettingUpdate,
  Values
} from './types';

export function supportedSettings(items: Capability[]) {
  return groupKeys.flatMap<Capability>((key) => {
    const found = items.find((item) => item.key === key);
    if (!found?.fields) return [];
    const fields = groupFields[key].filter((name) =>
      found.fields.includes(name)
    );
    if (isGeneralKey(key))
      return fields.length ? [{ key, fields, supports_test: false }] : [];
    if (!fields.includes('enabled')) return [];
    if (
      key === 'authentication' &&
      (!fields.includes('provider') || !availableProviders(fields).length)
    )
      return [];
    if (
      key !== 'authentication' &&
      !fields.includes(key === 'log_query' ? 'url' : 'endpoint')
    )
      return [];
    return [{ key, fields, supports_test: found.supports_test }];
  });
}

export function availableProviders(fields: string[]) {
  return providers.filter((provider) => fields.includes(bindings[provider][0]));
}

function branch(provider?: Provider | null) {
  return [
    ...commonFields,
    ...(provider ? (providerFields[provider] ?? []) : [])
  ];
}

export function editable(base: Setting) {
  return base.editable && base.source !== 'deployment';
}

export function initialDraft(base: Setting, fields: string[]): Values {
  const active =
    base.key === 'authentication'
      ? branch(base.value.provider)
      : groupFields[base.key];
  return Object.fromEntries(
    fields
      .filter((name) => active.includes(name) && !secrets.includes(name))
      .map((name) => [name, base.value[name]])
  );
}

function bindingChanged(
  name: string,
  previous: Values[string],
  next: Values[string]
) {
  // OIDC discovery accepts either spelling. The Server stores the published issuer.
  if (
    name === 'oidc_issuer' &&
    typeof previous === 'string' &&
    typeof next === 'string'
  ) {
    return previous.replace(/\/$/, '') !== next.replace(/\/$/, '');
  }
  return previous !== next;
}

export function targetChanged(base: Setting, draft: Values) {
  if (isGeneralKey(base.key)) return false;
  if (base.key === 'authentication' && draft.provider !== base.value.provider)
    return true;
  const target = base.key === 'authentication' ? draft.provider : base.key;
  return (
    !!target &&
    bindings[target].some(
      (name) =>
        name in draft && bindingChanged(name, base.value[name], draft[name])
    )
  );
}

export function secretSet(base: Setting, draft: Values, name: string) {
  return (
    base.secrets_set.includes(name) &&
    (base.key !== 'authentication' || draft.provider === base.value.provider)
  );
}

export function emptySecret(name: string, stored: boolean) {
  // An empty string keeps a replacement or the authorization toggle active.
  return stored || name === 'authorization' ? '' : undefined;
}

function usableCallback(value: string) {
  if (!isHttpUrl(value)) return false;
  const url = new URL(value);
  const host = url.hostname.replace(/\.$/, '');
  return (
    url.protocol === 'https:' &&
    url.port !== '0' &&
    !/(^|\.)localhost$/.test(host) &&
    !/^127\./.test(host) &&
    host !== '[::1]' &&
    !/^\[::ffff:7f[\da-f]{2}:/.test(host)
  );
}

function callbackFor(provider: Provider, base?: string | null) {
  return base && usableCallback(base)
    ? base.replace(/\/+$/, '') + '/auth/' + provider + '/callback'
    : undefined;
}

export function callbackUrl(
  provider: Provider,
  draft: Values,
  origin: string,
  externalUrl?: string | null
) {
  const current = draft[callbacks[provider]];
  if (typeof current === 'string' && current)
    return usableCallback(current) ? current : undefined;
  // CAS login only trusts configured URLs. The browser origin may suggest
  // an explicit draft value, but it cannot supply a missing saved callback.
  const configured = callbackFor(provider, externalUrl);
  return provider === 'cas'
    ? configured
    : (configured ?? callbackFor(provider, origin));
}

export function editDraft(
  base: Setting,
  fields: string[],
  draft: Values,
  name: string,
  value: Values[string],
  origin: string,
  externalUrl?: string | null
): Values {
  if (name === 'enabled' && !value)
    return { ...initialDraft(base, fields), enabled: false };
  let next = { ...draft, [name]: value };
  if (isGeneralKey(base.key)) return next;
  if (base.key === 'authentication') {
    if (name === 'provider') {
      const provider = value as Provider;
      next =
        provider === base.value.provider
          ? initialDraft(base, fields)
          : { provider };
      for (const key of commonFields)
        if (key !== 'provider') next[key] = draft[key];
      if (provider !== base.value.provider) {
        if (provider === 'oidc') next.oidc_pkce = true;
        if (provider === 'cas')
          next.cas_validate_endpoint = '/p3/serviceValidate';
      }
    }
    if (name === 'enabled' && value && !draft.provider) {
      const first = availableProviders(fields)[0];
      if (first)
        return editDraft(
          base,
          fields,
          next,
          'provider',
          first,
          origin,
          externalUrl
        );
    }
    if (
      (name === 'enabled' || name === 'provider') &&
      next.provider &&
      !next[callbacks[next.provider]] &&
      fields.includes(callbacks[next.provider]) &&
      (next.provider !== 'cas' || !callbackFor('cas', externalUrl))
    ) {
      const suggestion =
        next.provider === 'cas'
          ? callbackFor('cas', origin)
          : callbackUrl(next.provider, next, origin, externalUrl);
      if (suggestion) next[callbacks[next.provider]] = suggestion;
    }
  }
  const target = base.key === 'authentication' ? draft.provider : base.key;
  if (
    target &&
    bindings[target].includes(name) &&
    bindingChanged(name, draft[name], value)
  ) {
    // Never forward even an unsaved replacement to a different target.
    for (const key of secrets) {
      if (next[key] != null)
        next[key] = emptySecret(key, secretSet(base, next, key));
    }
  }
  return next;
}

export function hasProviderEdits(
  base: Setting,
  fields: string[],
  draft: Values,
  origin: string,
  externalUrl?: string | null
) {
  if (!draft.provider) return false;
  // A new provider starts with its own defaults, including a suggested callback.
  const initial = editDraft(
    base,
    fields,
    draft,
    'provider',
    draft.provider,
    origin,
    externalUrl
  );
  return providerFields[draft.provider].some((key) =>
    secrets.includes(key)
      ? draft[key] !== undefined
      : (draft[key] ?? null) !== (initial[key] ?? null)
  );
}

function valuesEqual(previous: Values[string], next: Values[string]) {
  if (Array.isArray(previous) && Array.isArray(next)) {
    return (
      previous.length === next.length &&
      previous.every((item, index) => item === next[index])
    );
  }
  return (previous ?? null) === (next ?? null);
}

export function buildUpdate(
  base: Setting,
  fields: string[],
  draft: Values
): SettingUpdate {
  const changes: Values = {};
  const auth = base.key === 'authentication';
  const switching = auth && draft.provider !== base.value.provider;
  const allowed = auth ? branch(draft.provider) : groupFields[base.key];
  for (const name of allowed) {
    if (!fields.includes(name)) continue;
    const value = draft[name];
    if (secrets.includes(name)) {
      if (typeof value === 'string' && value.trim()) changes[name] = value;
      else if (value === null && secretSet(base, draft, name))
        changes[name] = null;
    } else if (switching || !valuesEqual(base.value[name], value)) {
      changes[name] =
        value ??
        (name === 'provider_test_egress_allowlist'
          ? []
          : [
                'external_auth_default_inactive',
                'oidc_pkce',
                'oidc_skip_userinfo',
                'strict'
              ].includes(name)
            ? false
            : null);
    }
  }
  return { expected_revision: base.revision, changes };
}

function isHttpUrl(value: string) {
  if (!/^https?:\/\//i.test(value) || /[\s?#\\]/.test(value)) return false;
  try {
    const url = new URL(value);
    return !url.username && !url.password;
  } catch {
    return false;
  }
}

function validExternalUrl(value: string) {
  if (!usableCallback(value)) return false;
  // Check the original spelling before URL normalizes ports and dot segments.
  const [authority, ...path] = value.slice('https://'.length).split('/');
  return (
    !!authority &&
    !/:(?:0\d*)?$/.test(authority) &&
    !/[%@;]/.test(authority) &&
    path.every(
      (part) =>
        part !== '.' &&
        part !== '..' &&
        /^[a-zA-Z0-9._~!$&'()*+,=:@-]*$/.test(part)
    )
  );
}

function validEgressAllowlistEntry(raw: string) {
  const entry = raw.trim();
  if (!entry || entry.length > 253) return false;
  if (
    /[\s%*]/.test(entry) ||
    [...entry].some((ch) => ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127)
  )
    return false;
  if (/:\/\/|[?#@\\;]/.test(entry)) return false;

  // IPv4 literal or CIDR
  const ipv4Match =
    /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\/(\d{1,2}))?$/.exec(entry);
  if (ipv4Match) {
    const octets = ipv4Match.slice(1, 5).map(Number);
    if (octets.some((n) => n > 255)) return false;
    const prefix = ipv4Match[5] !== undefined ? Number(ipv4Match[5]) : 32;
    if (prefix <= 0 || prefix > 32) return false;
    const [a, b, c, d] = octets;
    // Block unspecified 0.0.0.0/8, link-local 169.254.0.0/16, multicast 224.0.0.0/4,
    // and single-host cloud metadata endpoints.
    if (a === 0 || (a === 169 && b === 254) || a >= 224) return false;
    if (a === 169 && prefix <= 8) return false;
    if (
      prefix === 32 &&
      ((a === 100 && b === 100 && c === 100 && d === 200) ||
        (a === 192 && b === 0 && c === 0 && d === 192))
    )
      return false;
    return true;
  }

  // IPv6 literal or CIDR (must contain colon and valid hex/dot/slash chars)
  if (entry.includes(':')) {
    const parts = entry.split('/');
    if (parts.length > 2) return false;
    const [addr, prefixRaw] = parts;
    if (!/^[0-9a-fA-F:.]+$/.test(addr) || !addr.includes(':')) return false;
    const prefix = prefixRaw !== undefined ? Number(prefixRaw) : 128;
    if (
      prefixRaw !== undefined &&
      (!/^\d{1,3}$/.test(prefixRaw) || prefix <= 0 || prefix > 128)
    )
      return false;
    const lower = addr.toLowerCase();
    if (
      lower === '::' ||
      lower.startsWith('fe80:') ||
      lower.startsWith('fe9') ||
      lower.startsWith('fea') ||
      lower.startsWith('feb') ||
      lower.startsWith('ff') ||
      lower === 'fd00:ec2::254' ||
      lower.startsWith('::ffff:169.254.') ||
      lower.startsWith('64:ff9b::169.254.') ||
      lower.startsWith('2002:a9fe:')
    )
      return false;
    return true;
  }

  // Bare DNS hostname (no port, no path)
  if (entry.includes('/')) return false;
  const host = entry.replace(/\.$/, '').toLowerCase();
  if (!host || host.length > 253) return false;
  const labels = host.split('.');
  if (labels.some((label) => !label || label.length > 63)) return false;
  if (/^\d+$/.test(labels[labels.length - 1])) return false;
  if (
    labels.every((label) => /^0x[0-9a-f]+$/i.test(label) || /^\d+$/.test(label))
  )
    return false;
  return true;
}

export function validateDraft(
  base: Setting,
  fields: string[],
  draft: Values,
  externalUrl?: string | null
) {
  const errors: FieldErrors = {};
  if (base.key === 'server_external_url' && draft.server_external_url) {
    const address = String(draft.server_external_url);
    if (!validExternalUrl(address))
      errors.server_external_url = 'invalidExternalUrl';
  }
  if (
    base.key === 'system_default_container_registry' &&
    draft.system_default_container_registry
  ) {
    const registry = String(draft.system_default_container_registry);
    const host = registry.split('/')[0];
    if (
      !host ||
      (!/[.:]/.test(host) && host.toLowerCase() !== 'localhost') ||
      /:\/\/|@/.test(registry) ||
      !isHttpUrl('https://' + registry)
    )
      errors.system_default_container_registry = 'invalidRegistry';
  }
  if (base.key === 'provider_test_egress_allowlist') {
    const entries = Array.isArray(draft.provider_test_egress_allowlist)
      ? draft.provider_test_egress_allowlist
      : [];
    if (
      entries.length > 256 ||
      entries.some((entry) => !validEgressAllowlistEntry(String(entry)))
    )
      errors.provider_test_egress_allowlist = 'invalidEgressAllowlist';
  }
  if (!draft.enabled) return errors;
  function required(name: string) {
    if (fields.includes(name) && !String(draft[name] ?? '').trim())
      errors[name] = 'required';
  }
  function url(name: string, optional = false) {
    if (!optional) required(name);
    if (draft[name] && !isHttpUrl(String(draft[name])))
      errors[name] = 'invalidUrl';
    else if (
      base.key === 'authentication' &&
      draft[name] &&
      !/^https:\/\//i.test(String(draft[name]))
    )
      errors[name] = 'requiresHttps';
    else if (
      draft.provider &&
      name === callbacks[draft.provider] &&
      draft[name] &&
      !usableCallback(String(draft[name]))
    )
      errors[name] = 'callbackRequired';
  }
  function credential(name: string, needed: boolean) {
    if (!fields.includes(name)) return;
    const stored = secretSet(base, draft, name);
    if (draft[name] === undefined && stored) {
      if (targetChanged(base, draft)) errors[name] = 'newCredential';
    } else if (needed || typeof draft[name] === 'string') required(name);
  }
  if (base.key === 'authentication') {
    required('provider');
    if (draft.provider === 'oidc') {
      url('oidc_issuer');
      required('oidc_client_id');
      url('oidc_redirect_uri');
      credential('oidc_client_secret', true);
    } else if (draft.provider === 'saml') {
      url('saml_idp_server_url');
      required('saml_idp_entity_id');
      required('saml_sp_entity_id');
      required('saml_idp_x509_cert');
      url('saml_sp_acs_url');
      url('saml_idp_logout_url', true);
      url('saml_sp_slo_url', true);
      for (const name of ['saml_idp_x509_cert', 'saml_sp_x509_cert']) {
        if (
          draft[name] &&
          !String(draft[name]).includes('-----BEGIN CERTIFICATE-----')
        )
          errors[name] = 'pem';
      }
      credential('saml_sp_private_key', !!draft.saml_sp_x509_cert);
      if (
        draft.saml_sp_private_key ||
        (draft.saml_sp_private_key === undefined &&
          secretSet(base, draft, 'saml_sp_private_key'))
      )
        required('saml_sp_x509_cert');
    } else if (draft.provider === 'cas') {
      url('cas_server_url');
      url('cas_callback_url', true);
      if (
        fields.includes('cas_callback_url') &&
        !draft.cas_callback_url &&
        !callbackFor('cas', externalUrl)
      )
        errors.cas_callback_url = 'callbackRequired';
      required('cas_validate_endpoint');
    }
  } else {
    credential('authorization', false);
    const auth =
      draft.authorization === undefined
        ? secretSet(base, draft, 'authorization')
        : !!draft.authorization;
    const address = base.key === 'log_query' ? 'url' : 'endpoint';
    const endpoint = String(draft[address] ?? '');
    if (base.key === 'trace_export') {
      const port = /^(?:[\w.-]+|\[[\da-f:.]+\]):(\d+)$/i.exec(endpoint)?.[1];
      if (!port || Number(port) < 1 || Number(port) > 65535)
        errors.endpoint = 'hostPort';
      if (auth && !draft.tls)
        errors[fields.includes('tls') ? 'tls' : 'authorization'] =
          'requiresTls';
    } else {
      url(address);
      if (
        base.key === 'log_export' &&
        !errors.endpoint &&
        !new URL(endpoint).pathname.replaceAll('/', '')
      )
        errors.endpoint = 'logPath';
      if (!errors[address] && auth && !/^https:\/\//i.test(endpoint))
        errors[address] = 'requiresTls';
    }
  }
  return errors;
}
