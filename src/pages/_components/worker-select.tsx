import { queryWorkersList } from '@/pages/resources/apis';
import { BaseSelect, Select as SealSelect } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, type SelectProps } from 'antd';
import React, { useEffect, useMemo, useRef, useState } from 'react';

export interface WorkerSelectProps {
  control?: 'form' | 'filter';
  clusterId?: number;
  state?: string;
  value?: number;
  disabled?: boolean;
  required?: boolean;
  label?: React.ReactNode;
  placeholder?: string;
  allowClear?: boolean;
  size?: 'small' | 'middle' | 'large';
  style?: React.CSSProperties;
  pinnedOption?: Global.BaseOption<number> | null;
  labelRender?: SelectProps['labelRender'];
  optionRender?: SelectProps['optionRender'];
  getPopupContainer?: SelectProps['getPopupContainer'];
  onChange?: (value?: number) => void;
  onSelectOption?: (option?: Global.BaseOption<number>) => void;
}

const PAGE_SIZE = 20;

export default function WorkerSelect({
  control = 'filter',
  clusterId,
  state,
  value,
  disabled,
  required,
  label,
  placeholder,
  allowClear,
  size,
  style,
  pinnedOption,
  labelRender,
  optionRender,
  getPopupContainer,
  onChange,
  onSelectOption
}: WorkerSelectProps) {
  const intl = useIntl();
  const [options, setOptions] = useState<Global.BaseOption<number>[]>([]);
  const [loading, setLoading] = useState(false);
  const [failedSearch, setFailedSearch] = useState<string>();
  const [open, setOpen] = useState(false);
  const isOpen = useRef(false);
  const pendingSearch = useRef('');
  const request = useRef<AbortController>();
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const next = useRef<{ page: number; search: string }>();
  const prevScope = useRef<{ clusterId?: number; state?: string }>({
    clusterId,
    state
  });

  const cancel = () => {
    clearTimeout(timer.current);
    request.current?.abort();
    next.current = undefined;
  };
  useEffect(() => cancel, []);

  useEffect(() => {
    if (
      prevScope.current.clusterId === clusterId &&
      prevScope.current.state === state
    ) {
      return;
    }
    prevScope.current = { clusterId, state };
    cancel();
    pendingSearch.current = '';
    setOptions([]);
    setFailedSearch(undefined);
    if (isOpen.current) {
      void load(1, '');
    } else {
      setLoading(false);
    }
  }, [clusterId, state]);

  const load = async (page: number, search: string) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setFailedSearch(undefined);
    next.current = undefined;
    setLoading(true);
    try {
      const params: Global.SearchParams & {
        sort_by: string;
        cluster_id?: number;
        state?: string;
      } = {
        page,
        perPage: PAGE_SIZE,
        sort_by: 'name',
        cluster_id: clusterId,
        search: search || undefined
      };
      if (state) {
        params.state = state;
      }
      const { items, pagination } = await queryWorkersList(params, {
        signal: controller.signal,
        skipErrorHandler: page === 1
      });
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

  const search = (queryValue: string) => {
    const query = queryValue.trim();
    if (!isOpen.current) {
      pendingSearch.current = query;
      return;
    }
    scheduleSearch(query);
  };

  const displayOptions = useMemo(() => {
    if (
      control === 'form' &&
      !open &&
      pinnedOption &&
      options.length === 0 &&
      (value === undefined || value === pinnedOption.value)
    ) {
      return [pinnedOption];
    }
    return options;
  }, [control, open, pinnedOption, options, value]);

  const handleChange = (nextValue?: number | null) => {
    const normalized = nextValue ?? undefined;
    onChange?.(normalized);
    if (onSelectOption) {
      if (normalized === undefined) {
        onSelectOption(undefined);
      } else {
        const matched =
          options.find((item) => item.value === normalized) ??
          (pinnedOption?.value === normalized ? pinnedOption : undefined);
        onSelectOption(matched);
      }
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    isOpen.current = nextOpen;
    setOpen(nextOpen);
    cancel();
    setOptions([]);
    if (nextOpen) {
      const query = pendingSearch.current;
      pendingSearch.current = '';
      if (query) scheduleSearch(query);
      else void load(1, '');
    } else {
      pendingSearch.current = '';
      setFailedSearch(undefined);
      setLoading(false);
    }
  };

  const handlePopupScroll: NonNullable<SelectProps['onPopupScroll']> = ({
    currentTarget
  }) => {
    const { scrollHeight, scrollTop, clientHeight } = currentTarget;
    if (next.current && scrollHeight - scrollTop - clientHeight < 40) {
      void load(next.current.page, next.current.search);
    }
  };

  const resolvedLabelRender: SelectProps['labelRender'] =
    labelRender ||
    (control === 'form' && pinnedOption
      ? (props) => {
          if (props.label !== undefined && props.label !== null) {
            return props.label;
          }
          if (props.value === pinnedOption.value) {
            return pinnedOption.label;
          }
          return props.value;
        }
      : undefined);

  const notFoundContent =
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
    ) : undefined;

  if (control === 'form') {
    return (
      <SealSelect
        required={required}
        label={label ?? intl.formatMessage({ id: 'resources.worker' })}
        placeholder={placeholder}
        allowClear={allowClear}
        disabled={disabled}
        value={value}
        style={style}
        showSearch={{ filterOption: false, onSearch: search }}
        loading={loading}
        notFoundContent={notFoundContent}
        options={displayOptions}
        labelRender={resolvedLabelRender}
        optionRender={optionRender}
        getPopupContainer={getPopupContainer}
        onChange={handleChange}
        onOpenChange={handleOpenChange}
        onPopupScroll={handlePopupScroll}
      />
    );
  }

  return (
    <BaseSelect
      allowClear={allowClear ?? true}
      placeholder={
        placeholder ?? intl.formatMessage({ id: 'resources.filter.worker' })
      }
      style={style ?? { width: 160 }}
      size={size}
      disabled={disabled}
      value={value}
      showSearch={{ filterOption: false, onSearch: search }}
      loading={loading}
      notFoundContent={notFoundContent}
      options={displayOptions}
      labelRender={resolvedLabelRender}
      optionRender={optionRender}
      getPopupContainer={getPopupContainer}
      onChange={handleChange}
      onOpenChange={handleOpenChange}
      onPopupScroll={handlePopupScroll}
    />
  );
}
