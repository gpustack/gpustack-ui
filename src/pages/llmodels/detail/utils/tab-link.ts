import type { DetailTab } from '../config/types';

/** What a link carries beside its tab: a section of it, or a search. */
const TAB_DETAILS = ['section', 'q'];

// Request ids and trace ids, and nothing that could be a phrase.
const REQUEST_ID = /^[A-Za-z0-9][\w.:-]{7,127}$/;

/** The tabs a link can open for this user. The others open the overview. */
export const linkableTabs = ({
  scaling,
  benchmark,
  traces
}: {
  /** Whether a plugin fills the scaling tab. */
  scaling: boolean;
  /** Whether a plugin fills the benchmark tab. */
  benchmark: boolean;
  /** Whether the user sees the traces of requests. */
  traces: boolean;
}): DetailTab[] => [
  'configuration',
  ...(scaling ? (['scaling'] as const) : []),
  ...(benchmark ? (['benchmark'] as const) : []),
  // Only the scaling tab of a plugin links to the traces.
  ...(scaling && traces ? (['request-traces'] as const) : [])
];

/** The tab that `?tab=` opens. */
export const tabOfLink = (
  params: URLSearchParams,
  linkable: DetailTab[]
): DetailTab => linkable.find((tab) => tab === params.get('tab')) ?? 'overview';

/** The request a link to the traces looks for, if it names one. */
export const requestOfLink = (params: URLSearchParams): string | undefined => {
  const id = params.get('q')?.trim();
  return id && REQUEST_ID.test(id) ? id : undefined;
};

/**
 * The parameters after the user opened a tab, or `null` when they stay as they
 * are. Only the tabs that are linked to by name are kept in the address.
 */
export const paramsOfTab = (
  params: URLSearchParams,
  tab: DetailTab,
  linkable: DetailTab[]
): URLSearchParams | null => {
  const kept = tab !== 'request-traces' && linkable.includes(tab);
  if (kept ? params.get('tab') === tab : !params.has('tab')) return null;
  const next = new URLSearchParams(params);
  if (kept) next.set('tab', tab);
  else next.delete('tab');
  TAB_DETAILS.forEach((key) => next.delete(key));
  return next;
};

/** The parameters after the user switched to another deployment. */
export const paramsOfDeployment = (
  params: URLSearchParams,
  id: number,
  linkable: DetailTab[]
): URLSearchParams => {
  const next = new URLSearchParams(params);
  next.set('id', String(id));
  const tab = tabOfLink(params, linkable);
  if (tab === 'overview' || tab === 'request-traces') next.delete('tab');
  TAB_DETAILS.forEach((key) => next.delete(key));
  return next;
};
