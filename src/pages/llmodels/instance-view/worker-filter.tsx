import { queryWorkersList } from '@/pages/resources/apis';
import { BaseSelect } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button } from 'antd';
import { useEffect, useRef, useState } from 'react';

interface WorkerFilterProps {
  clusterId?: number;
  onChange?: (value?: number) => void;
}

const PAGE_SIZE = 20;

export default function WorkerFilter({
  clusterId,
  onChange
}: WorkerFilterProps) {
  const intl = useIntl();
  const [options, setOptions] = useState<Global.BaseOption<number>[]>([]);
  const [loading, setLoading] = useState(false);
  const [failedSearch, setFailedSearch] = useState<string>();
  const isOpen = useRef(false);
  const pendingSearch = useRef('');
  const request = useRef<AbortController>();
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const next = useRef<{ page: number; search: string }>();

  const cancel = () => {
    clearTimeout(timer.current);
    request.current?.abort();
    next.current = undefined;
  };
  useEffect(() => cancel, []);

  const load = async (page: number, search: string) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setFailedSearch(undefined);
    next.current = undefined;
    setLoading(true);
    try {
      const { items, pagination } = await queryWorkersList(
        {
          page,
          perPage: PAGE_SIZE,
          sort_by: 'name',
          cluster_id: clusterId,
          search: search || undefined
        },
        { signal: controller.signal, skipErrorHandler: page === 1 }
      );
      if (controller.signal.aborted) return;
      setOptions((previous) => {
        // Offset pages can overlap as workers join or change names. Preserve
        // the first position and use the latest label for each worker.
        const byId = new Map<number, Global.BaseOption<number>>();
        if (page > 1) {
          for (const option of previous) byId.set(option.value, option);
        }
        for (const { name, id } of items ?? []) {
          byId.set(id, { label: name, value: id });
        }
        return [...byId.values()];
      });
      if (page < (pagination?.totalPage ?? 0))
        next.current = { page: page + 1, search };
    } catch {
      if (controller.signal.aborted) return;
      // Retry the current query in place. Earlier pages stay selectable
      // and a scroll can retry the next page without clearing them.
      if (page === 1) setFailedSearch(search);
      else next.current = { page, search };
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

  const scheduleSearch = (query: string) => {
    cancel();
    setFailedSearch(undefined);
    setOptions([]);
    setLoading(true);
    timer.current = setTimeout(() => void load(1, query), 300);
  };

  const search = (value: string) => {
    const query = value.trim();
    if (!isOpen.current) {
      pendingSearch.current = query;
      return;
    }
    scheduleSearch(query);
  };

  return (
    <BaseSelect
      allowClear
      placeholder={intl.formatMessage({ id: 'resources.filter.worker' })}
      style={{ width: 160 }}
      size="large"
      showSearch={{ filterOption: false, onSearch: search }}
      loading={loading}
      notFoundContent={
        failedSearch !== undefined ? (
          <div role="alert">
            {intl.formatMessage({ id: 'models.filter.workersLoadFailed' })}
            <Button
              type="link"
              size="small"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => void load(1, failedSearch)}
            >
              {intl.formatMessage({ id: 'common.button.retry' })}
            </Button>
          </div>
        ) : undefined
      }
      options={options}
      onChange={onChange}
      onOpenChange={(open) => {
        isOpen.current = open;
        cancel();
        setOptions([]);
        if (open) {
          const query = pendingSearch.current;
          pendingSearch.current = '';
          if (query) scheduleSearch(query);
          else void load(1, '');
        } else {
          pendingSearch.current = '';
          setFailedSearch(undefined);
          setLoading(false);
        }
      }}
      onPopupScroll={({ currentTarget }) => {
        const { scrollHeight, scrollTop, clientHeight } = currentTarget;
        if (next.current && scrollHeight - scrollTop - clientHeight < 40) {
          void load(next.current.page, next.current.search);
        }
      }}
    />
  );
}
