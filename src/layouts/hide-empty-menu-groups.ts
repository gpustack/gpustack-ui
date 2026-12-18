type MenuRoute = {
  name?: string;
  hideInMenu?: boolean;
  hideChildrenInMenu?: boolean;
  unaccessible?: boolean;
  children?: any[];
  routes?: any[];
};

// Hides from the menu the groups none of whose pages can be shown. ProLayout
// strips the children of such a group but keeps the group itself, which then
// renders as a bare item without an icon or a page behind it. Expects routes
// already marked by `useAccessMarkedRoutes`; a route with
// `hideChildrenInMenu` is a page of its own, not a group.
export const hideEmptyMenuGroups = <T extends MenuRoute>(
  routes: T[] = []
): Array<T & { hideInMenu?: boolean }> =>
  routes.map((item) => {
    const children = item.children?.length ? item.children : item.routes;
    if (
      !Array.isArray(children) ||
      item.hideChildrenInMenu ||
      !children.some((child) => child.name)
    ) {
      return item;
    }

    const nextChildren = hideEmptyMenuGroups(children);
    const hasVisibleChild = nextChildren.some(
      (child) => child.name && !child.unaccessible && !child.hideInMenu
    );

    return {
      ...item,
      children: nextChildren,
      routes: nextChildren,
      ...(hasVisibleChild ? {} : { hideInMenu: true })
    };
  });
