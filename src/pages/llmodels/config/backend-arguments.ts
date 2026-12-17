// extract the key of a backend parameter.
// supported formats: '--key', '--key=value', '--key value'
export const getBackendParameterKey = (param: string): string => {
  const trimmed = String(param).trim();
  const matched = trimmed.match(/^([^=\s]+)/);
  return matched ? matched[1] : trimmed;
};

// A backend accepts both one-line options and separate flag/value tokens.
// Keep tokens intact, including JSON values whose quotes must survive.
export const argumentGroups = (params: string[]) => {
  const groups: string[][] = [];
  for (let i = 0; i < params.length; i++) {
    const value = params[i + 1];
    if (
      /^--?[\w.-]+$/.test(params[i].trim()) &&
      value != null &&
      !/^--?[a-zA-Z_]/.test(value.trim())
    ) {
      groups.push([params[i], value]);
      i++;
    } else {
      groups.push([params[i]]);
    }
  }
  return groups;
};

// Recipe options override defaults by flag, without deduplicating their values.
export const mergeBackendParameters = (
  baseParams: string[] = [],
  priorityParams: string[] = []
): string[] => {
  const safeBase = baseParams || [];
  const safePriority = priorityParams || [];

  const priorityKeys = new Set(
    argumentGroups(safePriority).map(([flag]) => getBackendParameterKey(flag))
  );
  const filteredBase = argumentGroups(safeBase)
    .filter(([flag]) => !priorityKeys.has(getBackendParameterKey(flag)))
    .flat();
  return [...filteredBase, ...safePriority];
};
