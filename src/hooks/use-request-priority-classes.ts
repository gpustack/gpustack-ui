import { useQueryDataList } from '@gpustack/core-ui';
import { request } from '@umijs/max';
import { useMemoizedFn } from 'ahooks';
import { useEffect, useMemo } from 'react';

export const REQUEST_PRIORITY_CLASS_API = '/request-priority-classes';

export interface RequestPriorityClassItem {
  id: number;
  name: string;
  value: number;
  builtin: boolean;
  // The class a new user is given; exactly one of the list has it.
  is_default?: boolean;
  description?: string | null;
}

export async function queryRequestPriorityClasses(params: Global.SearchParams) {
  return request<Global.PageResponse<RequestPriorityClassItem>>(
    REQUEST_PRIORITY_CLASS_API,
    { method: 'GET', params }
  );
}

// How much of the queue a user's own API keys may choose for themselves,
// within the class the administrator granted them. Mirrors the server's
// ``RequestPriorityPolicyEnum``; the wire carries the value.
export const RequestPriorityPolicy = {
  DECREASE_ONLY: 'DECREASE_ONLY',
  CEILING: 'CEILING',
  FIXED: 'FIXED'
} as const;
export type RequestPriorityPolicyValue =
  (typeof RequestPriorityPolicy)[keyof typeof RequestPriorityPolicy];

// Label ids are the policy lower-cased, so a row's policy names its own label
// without a lookup.
export const RequestPriorityPolicyOptions: Global.BaseOption<string>[] = [
  {
    label: 'requestPriority.policy.decrease_only',
    value: RequestPriorityPolicy.DECREASE_ONLY
  },
  {
    label: 'requestPriority.policy.ceiling',
    value: RequestPriorityPolicy.CEILING
  },
  { label: 'requestPriority.policy.fixed', value: RequestPriorityPolicy.FIXED }
];

// The classes a key of ``owner`` may run as, decided by the same rule the
// server applies on the write: whoever edits the key, an administrator
// included, names one only under a policy that leaves a choice and only at
// or below the owner's own class -- a key is never where a priority is
// raised.
export { formatPriorityClassName } from '@/pages/settings/priority-classes/config/format';

export const selectableRequestPriorityClasses = (
  classes: RequestPriorityClassItem[],
  owner:
    | {
        request_priority_policy?: string | null;
        request_priority?: number | null;
      }
    | null
    | undefined
): RequestPriorityClassItem[] => {
  if (!owner) return [];
  if (owner.request_priority_policy === RequestPriorityPolicy.FIXED) {
    return [];
  }
  const ceiling = owner.request_priority;
  if (ceiling == null) return [];
  return classes.filter((cls) => cls.value <= ceiling);
};

// The whole table is small and read often -- every user row, every key row
// -- so it is fetched once per page that needs it and sorted the way the
// server lists it: most urgent first.
export const useRequestPriorityClasses = () => {
  // ``useQueryDataList`` folds each item into a select option, and its
  // default option value is the row id -- which would overwrite the class's
  // own ``value``. The class value is kept as the option value instead: the
  // id is read off ``id``, and a select bound to it uses ``option.value``.
  const { dataList, loading, fetchData } = useQueryDataList<
    RequestPriorityClassItem,
    Global.SearchParams
  >({
    key: 'requestPriorityClasses',
    fetchList: queryRequestPriorityClasses,
    getValue: (item) => item.value
  });

  // ``fetchData`` is a fresh closure on every render of the caller, so the
  // mount effect must not depend on it: doing so refetches on each render,
  // and each fetch's ``setDataList`` renders again, without end.
  const fetchClasses = useMemoizedFn(() =>
    fetchData({ page: 1, perPage: 200 })
  );

  useEffect(() => {
    // A failed or cancelled load leaves the list empty, which every reader
    // already takes as "no choice"; the interceptor has shown the error.
    fetchClasses().catch(() => {});
  }, [fetchClasses]);

  const classes = useMemo(
    () => [...(dataList ?? [])].sort((a, b) => b.value - a.value),
    [dataList]
  );
  const byId = useMemo(
    () => new Map(classes.map((cls) => [cls.id, cls])),
    [classes]
  );
  const byName = useMemo(
    () => new Map(classes.map((cls) => [cls.name, cls])),
    [classes]
  );

  return { classes, byId, byName, loading };
};
