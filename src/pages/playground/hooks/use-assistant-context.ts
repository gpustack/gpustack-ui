import { usePublishAssistantContext } from '@/components/assistant/page-context';
import { useLocation } from '@umijs/max';
import { matchPath } from 'react-router-dom';

export default function usePlaygroundAssistantContext(
  page: string,
  tab: string,
  models: string | string[],
  active = true
) {
  const { pathname } = useLocation();
  const names = [
    ...new Set((Array.isArray(models) ? models : [models]).filter(Boolean))
  ];
  const name = names.join(', ').slice(0, 160);
  usePublishAssistantContext(
    active && name && matchPath(`/playground/${page}`, pathname)
      ? {
          resource: 'playground',
          name,
          tab,
          ...(names.length > 1 && { selected: name })
        }
      : undefined
  );
}
