import omit from 'lodash/omit';
import type { LoraListItem } from '../config/types';

const fileFieldBySource = {
  local_path: 'local_path',
  huggingface: 'huggingface_filename',
  model_scope: 'model_scope_file_path'
} as const;

export const getLoraSource = (source?: string) =>
  (source || 'huggingface').toLowerCase();

export const getLoraFileField = (source: string) =>
  Object.hasOwn(fileFieldBySource, source)
    ? fileFieldBySource[source as keyof typeof fileFieldBySource]
    : undefined;

export function normalizeLoraAdapter(
  entry: LoraListItem,
  basePath?: string
): LoraListItem {
  const source = getLoraSource(entry.source);
  const fileField = getLoraFileField(source);
  if (!fileField) return entry;

  const staleFields = Object.values(fileFieldBySource).filter(
    (field) => field !== fileField && entry[field] != null
  );
  const adapter: LoraListItem = staleFields.length
    ? omit(entry, staleFields)
    : entry;
  if (source !== 'local_path') return adapter;

  // The legacy UI copied the base path but kept the selected adapter path in lora_repo_name.
  const copiedBasePath =
    basePath &&
    adapter.local_path === basePath &&
    adapter.lora_repo_name?.startsWith('/');
  const path = copiedBasePath
    ? adapter.lora_repo_name
    : adapter.local_path || adapter.lora_repo_name;
  if (!path || (path === adapter.local_path && adapter.lora_repo_name)) {
    return adapter;
  }
  return {
    ...adapter,
    local_path: path,
    lora_repo_name: adapter.lora_repo_name || path
  };
}

export function normalizeLoraAdapterForCompare(
  entry: LoraListItem,
  basePath?: string
) {
  const adapter = normalizeLoraAdapter(entry, basePath);
  const source = getLoraSource(adapter.source);
  return {
    source,
    lora_name: adapter.lora_name,
    lora_repo_name:
      source === 'local_path' ? null : adapter.lora_repo_name || null,
    local_path: adapter.local_path || null,
    huggingface_filename: adapter.huggingface_filename || null,
    model_scope_file_path: adapter.model_scope_file_path || null
  };
}
