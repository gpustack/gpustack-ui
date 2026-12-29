export interface SiderMenuItem {
  key?: string;
  name?: string;
  path?: string;
  icon?: string;
  selectedIcon?: string;
  defaultIcon?: string;
  target?: string;
  subMenu?: string[];
  children?: SiderMenuItem[];
  [key: string]: any;
}

export interface FlatSiderMenuItem {
  key: string;
  name: string;
  path: string;
  groupName?: string;
  defaultIcon?: string;
  selectedIcon?: string;
  target?: string;
  subMenu?: string[];
}

const normalizeMenuPath = (path: string): string => path.replace('/*', '');

/**
 * Flattens pre-translated ProLayout menu groups and leaves into a navigable
 * list with parent group breadcrumb labels for Quick Find.
 */
export const flattenSiderMenuItems = (
  menuData: SiderMenuItem[],
  parentGroupName?: string
): FlatSiderMenuItem[] => {
  const result: FlatSiderMenuItem[] = [];
  for (const item of menuData) {
    const label = typeof item.name === 'string' ? item.name.trim() : '';
    const hasChildren =
      Array.isArray(item.children) && item.children.length > 0;

    if (hasChildren) {
      const nextGroup = parentGroupName
        ? label
          ? `${parentGroupName} / ${label}`
          : parentGroupName
        : label || undefined;
      result.push(...flattenSiderMenuItems(item.children!, nextGroup));
    } else if (typeof item.path === 'string' && item.path.length > 0 && label) {
      const normalizedPath = normalizeMenuPath(item.path);
      result.push({
        key: item.key || normalizedPath,
        name: label,
        path: normalizedPath,
        groupName: parentGroupName,
        defaultIcon: item.defaultIcon,
        selectedIcon: item.selectedIcon,
        target: item.target,
        subMenu: item.subMenu
      });
    }
  }
  return result;
};

/**
 * Matches flattened menu items by title, group name, or path, ranking exact /
 * prefix title matches ahead of substring title and group/path matches.
 */
export const searchFlatSiderMenuItems = (
  items: FlatSiderMenuItem[],
  rawQuery: string
): FlatSiderMenuItem[] => {
  const query = rawQuery.trim().toLowerCase();
  if (!query) {
    return items;
  }

  const scored: { item: FlatSiderMenuItem; rank: number; index: number }[] = [];

  items.forEach((item, index) => {
    const title = item.name.toLowerCase();
    const group = (item.groupName || '').toLowerCase();
    const path = item.path.toLowerCase();

    let rank = -1;
    if (title === query) {
      rank = 0;
    } else if (title.startsWith(query)) {
      rank = 1;
    } else if (title.includes(query)) {
      rank = 2;
    } else if (group.includes(query)) {
      rank = 3;
    } else if (path.includes(query)) {
      rank = 4;
    }

    if (rank !== -1) {
      scored.push({ item, rank, index });
    }
  });

  scored.sort((a, b) => a.rank - b.rank || a.index - b.index);
  return scored.map((entry) => entry.item);
};

/**
 * Orders default (empty-query) Quick Find items so recently visited routes
 * appear at the top while keeping the remaining menu items in sidebar order.
 */
export const orderQuickFindItems = (
  items: FlatSiderMenuItem[],
  recentPaths: string[]
): FlatSiderMenuItem[] => {
  if (!recentPaths.length) {
    return items;
  }
  const byPath = new Map(items.map((item) => [item.path, item]));
  const seen = new Set<string>();
  const recent: FlatSiderMenuItem[] = [];

  for (const path of recentPaths) {
    const found = byPath.get(path);
    if (found && !seen.has(path)) {
      seen.add(path);
      recent.push(found);
    }
  }

  if (!recent.length) {
    return items;
  }

  return [...recent, ...items.filter((item) => !seen.has(item.path))];
};
