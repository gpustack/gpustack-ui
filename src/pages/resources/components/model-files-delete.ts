import { ModelFile as ListItem } from '../config/types';

export interface DeleteCheckConfig {
  checkText: string;
  defautlChecked: boolean;
  disabled?: boolean;
  tooltip?: string;
}

const LOCAL_PATH_SOURCE = 'local_path';

export function supportsDiskCleanup(
  record?: Pick<ListItem, 'source' | 'local_dir'> | null
): boolean {
  if (!record) return false;
  if (record.source === LOCAL_PATH_SOURCE) return false;
  if (typeof record.local_dir === 'string' && record.local_dir.trim() !== '') {
    return false;
  }
  return true;
}

export function resolveDeleteCleanup(
  record: Pick<ListItem, 'source' | 'local_dir'> | undefined | null,
  checked: boolean
): boolean {
  return checked && supportsDiskCleanup(record);
}

export function buildSingleDeleteCheckConfig(
  record: Pick<ListItem, 'source' | 'local_dir'>
): DeleteCheckConfig {
  if (!supportsDiskCleanup(record)) {
    return {
      checkText: 'resources.modelfiles.delete.tips',
      defautlChecked: false,
      disabled: true,
      tooltip: 'resources.modelfiles.delete.disabled.tips'
    };
  }
  return {
    checkText: 'resources.modelfiles.delete.tips',
    defautlChecked: true
  };
}

export function buildBatchDeleteCheckConfig(
  selectedRecords: Array<Pick<ListItem, 'source' | 'local_dir'>>
): DeleteCheckConfig {
  const hasManaged = selectedRecords.some((record) =>
    supportsDiskCleanup(record)
  );
  const hasExternal = selectedRecords.some(
    (record) => !supportsDiskCleanup(record)
  );

  if (!hasManaged) {
    return {
      checkText: 'resources.modelfiles.delete.tips',
      defautlChecked: false,
      disabled: true,
      tooltip: 'resources.modelfiles.delete.disabled.tips'
    };
  }

  if (hasExternal) {
    return {
      checkText: 'resources.modelfiles.delete.tips',
      defautlChecked: false,
      tooltip: 'resources.modelfiles.delete.mixed.tips'
    };
  }

  return {
    checkText: 'resources.modelfiles.delete.tips',
    defautlChecked: false
  };
}
