import omit from 'lodash/omit';
import type { LoraListItem } from '../config/types';

const fileFieldBySource = {
  local_path: 'local_path',
  huggingface: 'huggingface_filename',
  model_scope: 'model_scope_file_path'
} as const;

export function normalizeLoraAdapter(
  entry: LoraListItem,
  basePath?: string
): LoraListItem {
  const staleFields = Object.values(fileFieldBySource).filter(
    (field) => field !== fileFieldBySource[entry.source] && field in entry
  );
  const adapter: LoraListItem = staleFields.length
    ? omit(entry, staleFields)
    : entry;
  if (adapter.source !== 'local_path') return adapter;

  // The legacy UI copied the base path but kept the selected adapter path in lora_repo_name.
  const copiedBasePath =
    adapter.local_path === basePath && adapter.lora_repo_name?.startsWith('/');
  const path = copiedBasePath
    ? adapter.lora_repo_name
    : adapter.local_path || adapter.lora_repo_name;
  if (path === adapter.local_path && adapter.lora_repo_name) return adapter;
  return {
    ...adapter,
    local_path: path,
    lora_repo_name: adapter.lora_repo_name || path
  };
}
