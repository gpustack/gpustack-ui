// Handle resource navigation from the drawer and the standalone Assistant tab.

import { Link } from '@umijs/max';
import { createContext, useContext, type ReactNode } from 'react';

export function hashUrl(path: string) {
  return window.location.origin + window.location.pathname + '#' + path;
}

export const AssistantNavigationContext = createContext<
  'standalone' | (() => void) | null
>(null);

export default function AssistantLink({
  to,
  children,
  onClick
}: {
  to: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  const navigation = useContext(AssistantNavigationContext);
  if (navigation === 'standalone') {
    return (
      <a
        href={hashUrl(to)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onClick}
      >
        {children}
      </a>
    );
  }
  return (
    <Link
      to={to}
      onClick={(event) => {
        if (
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        onClick?.();
        navigation?.();
      }}
    >
      {children}
    </Link>
  );
}
