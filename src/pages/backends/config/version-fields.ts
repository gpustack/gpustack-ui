import {
  parseStrictYamlMapping,
  StrictYamlParseMessages,
  YamlParseError
} from '@/utils/yaml';
import jsYaml from 'js-yaml';
import { mapValues, omit, pick } from 'lodash';
import type { FormData, ListItem, VersionConfigs } from './types';

export function normalizeCommonParameters(parameters: string[]): string[];
export function normalizeCommonParameters(
  parameters?: string[] | null
): string[] | null | undefined;
export function normalizeCommonParameters(
  parameters?: string[] | null
): string[] | null | undefined {
  if (!parameters) return parameters;
  return parameters.map((item) => item.trim());
}

export function normalizeHealthCheckPath(value?: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function shiftCollapseKeysOnRemove(
  keys: Set<number | string>,
  removedIndex: number
): Set<number | string> {
  const next = new Set<number | string>();
  for (const key of keys) {
    if (typeof key === 'number') {
      if (key === removedIndex) continue;
      next.add(key > removedIndex ? key - 1 : key);
    } else {
      next.add(key);
    }
  }
  return next;
}

export const newBackendVersion = (): VersionConfigs => ({
  version_no: '',
  image_name: '',
  run_command: '',
  entrypoint: '',
  is_default: false,
  env: {}
});

export const backendVersionFields = (value?: Partial<VersionConfigs>) =>
  pick(value, [
    'image_name',
    'run_command',
    'custom_framework',
    'entrypoint',
    'env'
  ]);

export const commonParameterHints = (parameters?: string[] | null) =>
  (parameters || []).map((parameter) => ({
    label: parameter,
    value: parameter
  }));

// Editable defaults follow the version row when its name changes. Catalog
// versions only appear in the read-only version map and the default selector.
export const backendDefaultVersion = (
  versions: VersionConfigs[] | undefined,
  selectedVersion: string | undefined,
  catalogVersions: Record<string, VersionConfigs> | undefined
) => {
  const editableDefault = versions?.find((version) => version.is_default);
  if (editableDefault?.version_no) return editableDefault.version_no;
  return selectedVersion &&
    catalogVersions &&
    Object.hasOwn(catalogVersions, selectedVersion)
    ? selectedVersion
    : '';
};

const EXPORT_TOP_LEVEL_FIELDS = [
  'backend_name',
  'backend_family',
  'description',
  'default_version',
  'is_built_in',
  'default_backend_param',
  'parameter_format',
  'common_parameters',
  'default_run_command',
  'default_entrypoint',
  'default_env',
  'health_check_path',
  'version_configs',
  'built_in_version_configs',
  'framework_index_map'
] as const;

const BUILT_IN_VERSION_EXPORT_FIELDS = [
  'image_name',
  'run_command',
  'entrypoint',
  'custom_framework',
  'built_in_frameworks',
  'env'
] as const;

export const buildBackendUpdatePayload = (
  values: FormData,
  currentData?: ListItem
) => {
  const isBuiltIn = currentData?.backend_source === 'built_in';
  const omitFields = isBuiltIn
    ? ['built_in_version_configs', 'default_version']
    : ['built_in_version_configs'];

  const defaultEntrypoint =
    values.default_entrypoint !== undefined
      ? values.default_entrypoint
      : isBuiltIn
        ? currentData?.default_entrypoint
        : undefined;

  const defaultRunCommand =
    values.default_run_command !== undefined
      ? values.default_run_command
      : isBuiltIn
        ? currentData?.default_run_command
        : undefined;

  const healthCheckPath =
    values.health_check_path !== undefined
      ? normalizeHealthCheckPath(values.health_check_path)
      : isBuiltIn
        ? currentData?.health_check_path
        : normalizeHealthCheckPath(values.health_check_path);

  return {
    built_in_version_configs: currentData?.built_in_version_configs,
    ...omit(values, omitFields),
    ...(defaultEntrypoint !== undefined
      ? { default_entrypoint: defaultEntrypoint }
      : {}),
    ...(defaultRunCommand !== undefined
      ? { default_run_command: defaultRunCommand }
      : {}),
    ...(healthCheckPath !== undefined
      ? { health_check_path: healthCheckPath }
      : {})
  };
};

export const buildBackendUpdateYamlObject = (
  jsonData: Record<string, any>,
  currentData?: ListItem
): Record<string, any> => {
  const isBuiltIn = currentData?.backend_source === 'built_in';
  return {
    ...jsonData,
    backend_name: currentData?.backend_name,
    ...(isBuiltIn ? { default_version: currentData?.default_version } : {}),
    built_in_version_configs: currentData?.built_in_version_configs
  };
};

export interface BackendYamlFormMessages extends StrictYamlParseMessages {
  unquotedDate?: string;
  numericVersionName?: string;
}

const DEFAULT_UNQUOTED_DATE_MESSAGE =
  'Unquoted date values are not supported when switching to Form mode. Put dates in quotes if they are meant to be text.';
const DEFAULT_NUMERIC_VERSION_NAME_MESSAGE =
  'Numeric version names must be enclosed in quotes (for example, "24.10").';

/**
 * Parse backend YAML for switching from YAML mode to Form mode.
 *
 * Rejects unquoted YAML dates (valid or invalid, which js-yaml converts into
 * Date objects and rolls over) and unquoted numeric version names (such as
 * `24.10` or `1e3`, which js-yaml normalizes to `24.1` or `1000`), while
 * preserving quoted strings unchanged.
 */
export const parseBackendYamlForForm = (
  input: string | undefined,
  messages: BackendYamlFormMessages = {}
): Record<string, any> => {
  type StackFrame = {
    childCount: number;
    currentKey?: unknown;
    isVersionConfigs: boolean;
  };

  const stack: StackFrame[] = [];
  let hasUnquotedDate = false;
  let hasNumericVersionName = false;

  const parsed = parseStrictYamlMapping(input, {
    allowEmpty: false,
    messages,
    listener: (event, state) => {
      if (event === 'open') {
        const parent = stack[stack.length - 1];
        const isVersionConfigs =
          stack.length === 1 &&
          parent.childCount % 2 === 1 &&
          (parent.currentKey === 'version_configs' ||
            parent.currentKey === 'built_in_version_configs');
        stack.push({ childCount: 0, isVersionConfigs });
        return;
      }

      stack.pop();
      const parent = stack[stack.length - 1];

      if (state.result instanceof Date) {
        hasUnquotedDate = true;
      }

      if (
        parent?.isVersionConfigs &&
        parent.childCount % 2 === 0 &&
        typeof state.result === 'number'
      ) {
        hasNumericVersionName = true;
      }

      if (
        stack.length === 1 &&
        parent.childCount % 2 === 1 &&
        parent.currentKey === 'default_version' &&
        typeof state.result === 'number'
      ) {
        hasNumericVersionName = true;
      }

      if (parent) {
        if (parent.childCount % 2 === 0) {
          parent.currentKey = state.result;
        }
        parent.childCount += 1;
      }
    }
  });

  if (hasUnquotedDate) {
    throw new YamlParseError(
      'unquotedDate',
      messages.unquotedDate ?? DEFAULT_UNQUOTED_DATE_MESSAGE
    );
  }

  if (hasNumericVersionName) {
    throw new YamlParseError(
      'numericVersionName',
      messages.numericVersionName ?? DEFAULT_NUMERIC_VERSION_NAME_MESSAGE
    );
  }

  return parsed;
};

const matchTopLevelKey = (
  line: string,
  baseIndent: number
): string | undefined => {
  const indentMatch = line.match(/^ */);
  const indent = indentMatch ? indentMatch[0].length : 0;
  if (indent !== baseIndent) return undefined;

  const rest = line.slice(baseIndent);
  if (!rest || rest.startsWith('#') || rest === '---' || rest === '...') {
    return undefined;
  }

  const keyMatch = rest.match(
    /^(?:'([^']*)'|"([^"]*)"|([^:#\s][^:]*?))\s*:(?:\s|$)/
  );
  if (!keyMatch) return undefined;
  return (keyMatch[1] ?? keyMatch[2] ?? keyMatch[3])?.trim();
};

const stripTopLevelBlockKeys = (
  lines: string[],
  baseIndent: number,
  keysToStrip: Set<string>
): string[] => {
  const result: string[] = [];
  let skipping = false;

  for (const line of lines) {
    const trimmed = line.trim();
    const indentMatch = line.match(/^ */);
    const indent = indentMatch ? indentMatch[0].length : 0;

    if (skipping) {
      if (!trimmed) {
        continue;
      }
      if (indent > baseIndent) {
        continue;
      }
      const rest = line.slice(baseIndent);
      if (indent === baseIndent && /^-(?:\s|$)/.test(rest)) {
        continue;
      }
      skipping = false;
    }

    const key = matchTopLevelKey(line, baseIndent);
    if (key !== undefined && keysToStrip.has(key)) {
      skipping = true;
      continue;
    }

    result.push(line);
  }

  return result;
};

const findMatchingFlowClosingBrace = (
  text: string,
  openBraceIdx: number
): number => {
  let depth = 0;
  let inSingleQuote = false;
  let inDoubleQuote = false;

  for (let i = openBraceIdx; i < text.length; i++) {
    const ch = text[i];

    if (inSingleQuote) {
      if (ch === "'") {
        if (text[i + 1] === "'") {
          i += 1;
        } else {
          inSingleQuote = false;
        }
      }
      continue;
    }

    if (inDoubleQuote) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === '"') {
        inDoubleQuote = false;
      }
      continue;
    }

    if (ch === '#') {
      const prev = i > 0 ? text[i - 1] : '\n';
      if (i === 0 || /\s/.test(prev)) {
        while (i < text.length && text[i] !== '\n') {
          i += 1;
        }
        continue;
      }
    }

    if (ch === "'") {
      inSingleQuote = true;
    } else if (ch === '"') {
      inDoubleQuote = true;
    } else if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return i;
      }
    }
  }

  return -1;
};

const lastNonCommentTokenBefore = (text: string): string => {
  const lines = text.split('\n');
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i];
    let inSingleQuote = false;
    let inDoubleQuote = false;
    let effectiveEnd = line.length;

    for (let j = 0; j < line.length; j++) {
      const ch = line[j];
      if (inSingleQuote) {
        if (ch === "'") {
          if (line[j + 1] === "'") {
            j += 1;
          } else {
            inSingleQuote = false;
          }
        }
      } else if (inDoubleQuote) {
        if (ch === '\\') {
          j += 1;
        } else if (ch === '"') {
          inDoubleQuote = false;
        }
      } else if (ch === "'") {
        inSingleQuote = true;
      } else if (ch === '"') {
        inDoubleQuote = true;
      } else if (ch === '#' && (j === 0 || /\s/.test(line[j - 1]))) {
        effectiveEnd = j;
        break;
      }
    }

    const trimmed = line.slice(0, effectiveEnd).trimEnd();
    if (trimmed) {
      return trimmed[trimmed.length - 1];
    }
  }
  return '';
};

/**
 * Inject server-required immutable fields (`backend_name`,
 * `built_in_version_configs`, and `default_version` for built-in backends)
 * into edited YAML text without parsing and re-serializing the user's fields.
 *
 * Keeping the user's edited text verbatim ensures the server validates the
 * exact values entered (for example, rejecting unquoted invalid dates or
 * numeric version names instead of silently converting them in the browser).
 */
export const buildBackendUpdateYamlContent = (
  content: string,
  currentData?: ListItem
): string => {
  const isBuiltIn = currentData?.backend_source === 'built_in';
  const injectedFields: Partial<
    Pick<
      ListItem,
      'backend_name' | 'default_version' | 'built_in_version_configs'
    >
  > = {};

  if (currentData?.backend_name !== undefined) {
    injectedFields.backend_name = currentData.backend_name;
  }
  if (isBuiltIn && currentData?.default_version !== undefined) {
    injectedFields.default_version = currentData.default_version;
  }
  if (currentData?.built_in_version_configs !== undefined) {
    injectedFields.built_in_version_configs =
      currentData.built_in_version_configs;
  }

  if (Object.keys(injectedFields).length === 0) {
    return content;
  }

  const normalized = content.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');

  // Preserve any trailing YAML document-end marker (`...`) and comments after it
  // so injected fields stay inside the same YAML document.
  let docEndIndex = lines.length;
  for (let i = lines.length - 1; i >= 0; i--) {
    const trimmed = lines[i].trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }
    if (/^\.\.\.(?:\s+#.*)?$/.test(trimmed)) {
      docEndIndex = i;
    }
    break;
  }

  const bodyLines = lines.slice(0, docEndIndex);
  const trailerLines = lines.slice(docEndIndex);

  // Locate the first content line (after blank lines, comments, directives, `---`)
  let firstContentIdx = -1;
  for (let i = 0; i < bodyLines.length; i++) {
    const trimmed = bodyLines[i].trim();
    if (
      !trimmed ||
      trimmed.startsWith('#') ||
      trimmed.startsWith('%') ||
      /^---(?:\s+#.*)?$/.test(trimmed)
    ) {
      continue;
    }
    firstContentIdx = i;
    break;
  }

  // Handle top-level flow mapping (`{ ... }`)
  if (
    firstContentIdx >= 0 &&
    bodyLines[firstContentIdx].trimStart().startsWith('{')
  ) {
    const bodyText = bodyLines.join('\n');
    const openBraceIdx = bodyText.indexOf('{');
    const closeBraceIdx = findMatchingFlowClosingBrace(bodyText, openBraceIdx);
    if (closeBraceIdx < 0) {
      throw new YamlParseError('syntax', 'Invalid YAML: unclosed flow mapping');
    }
    const flowEntries = JSON.stringify(injectedFields).slice(1, -1);
    const beforeBrace = bodyText.slice(0, closeBraceIdx);
    const lastToken = lastNonCommentTokenBefore(beforeBrace);
    const separator = lastToken === '{' || lastToken === ',' ? '' : ', ';
    const updatedBody = `${beforeBrace}${separator}${flowEntries}${bodyText.slice(closeBraceIdx)}`;
    return trailerLines.length
      ? `${updatedBody}\n${trailerLines.join('\n')}`
      : updatedBody;
  }

  const baseIndent =
    firstContentIdx >= 0
      ? (bodyLines[firstContentIdx].match(/^ */)?.[0].length ?? 0)
      : 0;
  const indentPrefix = ' '.repeat(baseIndent);

  const cleanedBodyLines = stripTopLevelBlockKeys(
    bodyLines,
    baseIndent,
    new Set(Object.keys(injectedFields))
  );

  // Trim trailing empty lines before appending injected fields cleanly
  while (
    cleanedBodyLines.length > 0 &&
    cleanedBodyLines[cleanedBodyLines.length - 1].trim() === ''
  ) {
    cleanedBodyLines.pop();
  }

  const dumpedInjected = (
    jsYaml.dump(JSON.parse(JSON.stringify(injectedFields))) as string
  )
    .trimEnd()
    .split('\n')
    .map((line: string) => (line ? `${indentPrefix}${line}` : line));

  const combined = [...cleanedBodyLines, ...dumpedInjected, ...trailerLines];
  return `${combined.join('\n')}\n`;
};

export const buildBackendExportData = (item: ListItem) => {
  const data = pick(structuredClone(item), EXPORT_TOP_LEVEL_FIELDS) as Record<
    string,
    any
  >;

  if (data.backend_family == null) {
    delete data.backend_family;
  }

  if (data.version_configs && typeof data.version_configs === 'object') {
    data.version_configs = mapValues(data.version_configs, (v: any) =>
      backendVersionFields(v)
    );
  }

  if (
    data.built_in_version_configs &&
    typeof data.built_in_version_configs === 'object'
  ) {
    data.built_in_version_configs = mapValues(
      data.built_in_version_configs,
      (v: any) => pick(v, BUILT_IN_VERSION_EXPORT_FIELDS)
    );
  }

  return data;
};
