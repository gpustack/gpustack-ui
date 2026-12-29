import { createPaginatedWatchStream } from '@/utils/paginated-watch';
import { useChunkRequest } from '@gpustack/core-ui';
import { isEqual } from 'lodash';
import { useEffect, useRef, useState } from 'react';
import { MODELS_API, queryModelInstanceDetail } from '../apis';
import { InstanceRealtimeLogStatus, InstanceStatusMap } from '../config';
import useQueryModelInstanceRestartCount, {
  type RestartCountOption,
  type RestartOption
} from '../services/use-query-instance-restart-count';

interface LogTarget {
  id?: number;
  modelId?: number | string;
  restartCount?: number | null;
  workerId?: number | null;
  status?: string;
}

interface LogParams {
  follow: boolean;
  watch?: boolean;
  worker_id?: number;
  source?: string;
  previous?: boolean;
  restart_count?: number;
  container_name?: string;
}

interface LogError {
  isNetworkError?: boolean;
  status?: number;
  code?: string;
  message: string;
}

type RequestContext = { phase: 'initial' | 'stream' | 'page' };
const isMain = (option?: RestartOption) => !option || option.isDefault;
const newStream = (status?: string, resuming = false) => ({
  resuming,
  hasData: false,
  ended: undefined as 'eof' | 'failed' | undefined,
  paged: false,
  emptySnapshot: false,
  wasUnreachable: status === InstanceStatusMap.Unreachable
});
const waitLimit = 60000;
const legacyMissing = 'Requested round logs are unavailable';

function logParams(
  option?: RestartOption,
  round?: number,
  mainWorkerId?: number
): LogParams {
  // The Worker can confirm support before there is a single log file.
  if (!option)
    return round == null || mainWorkerId == null
      ? { follow: true }
      : {
          follow: true,
          watch: true,
          worker_id: mainWorkerId,
          container_name: 'default',
          restart_count: round
        };
  const common = {
    follow: !option.previous,
    watch: !option.previous,
    worker_id: option.worker_id
  };
  if (option.source) return { ...common, source: option.source };
  return {
    ...common,
    container_name: option.container,
    ...(option.restartCount == null
      ? { previous: option.previous }
      : {
          restart_count: option.previous
            ? option.restartCount
            : (round ?? option.restartCount)
        })
  };
}

// Each mounted dialog owns one instance watch. Its log requests can change
// independently (selection, retry, restart) without remounting LogsViewer.
export default function useInstanceLogSession(target: LogTarget) {
  const { id, modelId } = target;
  const { setChunkRequest } = useChunkRequest();
  const { fetchData, cancelRequest } = useQueryModelInstanceRestartCount();
  const viewerRef = useRef<{ abort(): void }>(null);
  const [countOptions, setCountOptions] = useState<RestartCountOption[]>([]);
  const [status, setStatus] = useState(target.status);
  const [notice, setNotice] = useState<string>();
  const [pageNotice, setPageNotice] = useState<string>();
  const errorGeneration = useRef(0);
  const [request, setRequest] = useState<{
    option?: RestartOption;
    params: LogParams;
    reloadKey: number;
  }>({ params: logParams(), reloadKey: 0 });
  const active = useRef(true);
  const current = useRef(request);
  const round = useRef(target.restartCount ?? undefined);
  const mainWorker = useRef(target.workerId);
  const capableMainWorker = useRef<number>();
  const refreshAfterOutput = useRef(status !== InstanceStatusMap.Running);
  const stream = useRef(newStream(status));
  const optionsStale = useRef(false);
  const state = useRef(status);
  const detail = useRef<AbortController>();
  const retryTimer = useRef<ReturnType<typeof setTimeout>>();
  const waiting = useRef<{
    deadline: ReturnType<typeof setTimeout>;
    delay: number;
  }>();
  const frozen = useRef(false);
  const pendingSource = useRef<RestartOption>();

  const stopWaiting = () => {
    clearTimeout(retryTimer.current);
    clearTimeout(waiting.current?.deadline);
    waiting.current = undefined;
  };

  // A successful probe or an open response body may still have no output.
  // All retries of this target share the deadline until the first visible row.
  const startWaiting = () => {
    if (waiting.current) return waiting.current;
    setNotice('waiting');
    const deadline = setTimeout(() => {
      stopWaiting();
      frozen.current = true;
      cancelRequest();
      viewerRef.current?.abort();
      setNotice('waitTimeout');
    }, waitLimit);
    waiting.current = { deadline, delay: 1000 };
    return waiting.current;
  };

  const clearPending = () => {
    stopWaiting();
    detail.current?.abort();
    setNotice(undefined);
  };

  const load = (option?: RestartOption, keepWaiting = false) => {
    if (!keepWaiting) clearPending();
    else clearTimeout(retryTimer.current);
    frozen.current = false;
    pendingSource.current = undefined;
    errorGeneration.current++;
    setPageNotice(undefined);
    stream.current = newStream(state.current);
    const next = {
      option,
      params: logParams(option, round.current, capableMainWorker.current),
      reloadKey: current.current.reloadKey + 1
    };
    current.current = next;
    setRequest(next);
    if (next.params.follow) startWaiting();
  };

  const wait = (retry: () => void) => {
    const backoff = startWaiting();
    clearTimeout(retryTimer.current);
    retryTimer.current = setTimeout(retry, backoff.delay);
    backoff.delay = Math.min(backoff.delay * 2, 8000);
  };

  const suspendSource = (option: RestartOption) => {
    clearPending();
    pendingSource.current = option;
    frozen.current = true;
    viewerRef.current?.abort();
    startWaiting();
  };

  // Watch, detail and options can each be the first to see a new round.
  // Invalidate an opaque source before any caller publishes the new options.
  const advanceRound = (next?: number | null) => {
    if (next == null || next === round.current) return false;
    const changed = round.current != null;
    round.current = next;
    if (changed) {
      optionsStale.current = true;
      refreshAfterOutput.current = true;
      const selected = pendingSource.current ?? current.current.option;
      if (selected?.source && !selected.previous) suspendSource(selected);
    }
    return changed;
  };

  const discover = async (expectedWorker?: number | null) => {
    if (!id) return;
    const result = await fetchData(id);
    if (!active.current || result === undefined) return;
    const selected = pendingSource.current ?? current.current.option;
    if (selected?.previous) return;
    if (
      !result ||
      (expectedWorker !== undefined &&
        result.mainWorkerId !== expectedWorker) ||
      (result.mainRound != null &&
        round.current != null &&
        result.mainRound < round.current)
    ) {
      optionsStale.current = true;
      if (pendingSource.current) {
        if (result) wait(discover);
        else {
          stopWaiting();
          setNotice('requestFailed');
        }
      }
      return;
    }
    const { list, mainRound, mainWorkerId } = result;
    const moved =
      mainWorker.current !== undefined && mainWorkerId !== mainWorker.current;
    // A partial response is not evidence that the same primary lost its
    // round support. Keep the bound request until it answers successfully.
    if (
      !moved &&
      isMain(selected) &&
      current.current.params.worker_id != null &&
      result.workers?.some(
        (worker) => worker.worker_id === mainWorkerId && worker.error
      )
    ) {
      optionsStale.current = true;
      return;
    }
    const changed = advanceRound(mainRound);
    mainWorker.current = mainWorkerId;
    capableMainWorker.current = mainRound != null ? mainWorkerId : undefined;
    const main = isMain(selected);
    const live = main
      ? list
          .flatMap((item) => item.children ?? [])
          .find((child) => child.isDefault && !child.previous)
      : list
          .find((item) => item.value === selected?.parentValue)
          ?.children?.find((child) => !child.previous);
    if (
      pendingSource.current &&
      (!live?.source || live.sourceRound !== round.current)
    ) {
      wait(discover);
      return;
    }
    optionsStale.current = false;
    // A selected sidecar may not have created its new log yet. Keep its
    // current identity selectable without promoting a previous entry.
    setCountOptions((old) => {
      if (main || live || !selected) return list;
      const before = old.find((item) => item.value === selected.parentValue);
      if (!before) return list;
      const index = list.findIndex(
        (item) => item.value === selected.parentValue
      );
      const parent = list[index] ?? before;
      const retained = {
        ...parent,
        children: [selected, ...(list[index]?.children ?? [])]
      };
      return index < 0
        ? [...list, retained]
        : list.map((item) => (item === parent ? retained : item));
    });
    // Never reinterpret a selected secondary as the default if it became primary.
    const next = main ? live : live ? { ...live, isDefault: false } : selected;
    const params = logParams(next, round.current, capableMainWorker.current);
    const previous = current.current.params;
    // An implicit current request already addresses the default container.
    // Discovery on a legacy worker only supplies the selector label.
    const equivalent =
      main &&
      !moved &&
      previous.worker_id == null &&
      params.restart_count == null &&
      !params.source;
    if (
      changed ||
      pendingSource.current ||
      (main && moved) ||
      (!equivalent && !isEqual(params, previous))
    )
      load(next, !changed || !!pendingSource.current);
    else if (next !== selected) {
      const updated = { ...current.current, option: next };
      current.current = updated;
      setRequest(updated);
    }
  };

  const refreshSource = (option: RestartOption) => {
    suspendSource(option);
    void discover();
  };

  const select = (option?: RestartOption) => {
    if (
      optionsStale.current &&
      option?.previous &&
      !option.source &&
      option.restartCount == null
    )
      return;
    cancelRequest();
    if (
      option?.isDefault &&
      !option.previous &&
      option.worker_id !== mainWorker.current
    ) {
      load();
      void discover(mainWorker.current);
      return;
    }
    if (optionsStale.current && option?.source && !option.previous)
      return refreshSource(option);
    load(option);
    if (optionsStale.current && !option?.previous) void discover();
  };

  const finishSnapshot = () => {
    if (
      stream.current.ended !== 'eof' ||
      stream.current.hasData ||
      !waiting.current
    )
      return;
    const unavailable = state.current === InstanceStatusMap.Unreachable;
    if (!unavailable && state.current !== InstanceStatusMap.Error) return;
    stopWaiting();
    stream.current.emptySnapshot = true;
    setNotice(unavailable ? 'workerUnreachable' : 'emptySnapshot');
  };

  const update = (
    row: {
      id: number;
      restart_count?: number | null;
      worker_id?: number | null;
      state?: string;
    },
    fromWatch = false
  ) => {
    if (!active.current || row.id !== id) return;
    const next = row.restart_count;
    if (next != null && round.current != null && next < round.current) return;
    const changed = advanceRound(next);
    if (fromWatch && row.worker_id !== undefined) detail.current?.abort();
    const moved =
      row.worker_id !== undefined &&
      mainWorker.current !== undefined &&
      row.worker_id !== mainWorker.current;
    if (row.worker_id !== undefined) mainWorker.current = row.worker_id;
    if (moved) capableMainWorker.current = undefined;
    const oldStatus = state.current;
    if (row.state) {
      state.current = row.state;
      setStatus(row.state);
    }
    const option = pendingSource.current ?? current.current.option;
    if (moved) {
      optionsStale.current = true;
      refreshAfterOutput.current = true;
    }
    if (option?.previous) {
      // A verification of a pinned source is still valid after a restart.
      if (changed && !option.source && option.restartCount == null) {
        clearPending();
        frozen.current = true;
        viewerRef.current?.abort();
        setNotice('historyChanged');
      }
      return;
    }
    if (changed || (moved && isMain(option))) {
      if (!option?.source) load(moved && isMain(option) ? undefined : option);
      void discover(row.worker_id);
      return;
    }
    // The Worker snapshots logs in ERROR. A pending follow or a transient
    // 404 has not read that snapshot yet; a successful EOF already has.
    if (
      state.current === InstanceStatusMap.Error &&
      oldStatus !== InstanceStatusMap.Error &&
      waiting.current &&
      !frozen.current &&
      !stream.current.paged &&
      stream.current.ended !== 'eof'
    ) {
      load(option);
      return;
    }
    const running =
      oldStatus !== InstanceStatusMap.Running &&
      state.current === InstanceStatusMap.Running;
    if (
      running &&
      oldStatus === InstanceStatusMap.Unreachable &&
      stream.current.ended &&
      !stream.current.paged
    ) {
      load(option);
    } else if (
      !option?.source &&
      (!option || option.container === 'default') &&
      (oldStatus === InstanceStatusMap.Downloading) !==
        (state.current === InstanceStatusMap.Downloading)
    ) {
      load(option, true);
    } else finishSnapshot();
    if (running && !pendingSource.current) void discover(row.worker_id);
  };

  const reconcile = async () => {
    if (!active.current || !id) return;
    detail.current?.abort();
    const controller = new AbortController();
    detail.current = controller;
    const row = await queryModelInstanceDetail(id, {
      signal: controller.signal,
      skipErrorHandler: true
    }).catch(() => undefined);
    if (!controller.signal.aborted && row) update(row);
  };

  useEffect(() => {
    active.current = true;
    const watch =
      modelId && id
        ? setChunkRequest({
            url: `${MODELS_API}/${modelId}/instances`,
            ...createPaginatedWatchStream((events) => {
              const latest = events.findLast((event) => event.data?.id === id);
              if (latest) update(latest.data, true);
            }, reconcile)
          })
        : undefined;
    startWaiting();
    if (round.current == null) void reconcile();
    void discover();
    return () => {
      active.current = false;
      watch?.current?.cancel?.();
      cancelRequest();
      detail.current?.abort();
      stopWaiting();
    };
  }, []);

  const { option, params, reloadKey } = request;
  const isCurrent = () =>
    active.current &&
    reloadKey === current.current.reloadKey &&
    !frozen.current;
  const onFollowResume = () => {
    if (!isCurrent() || !params.follow) return;
    // The last page opens a new stream. Its finite snapshot can end before
    // the parser posts the final rows. Only this action resets EOF.
    detail.current?.abort();
    stream.current = newStream(state.current, true);
  };
  const onStreamData = () => {
    if (!isCurrent() || !params.follow) return;
    stream.current.hasData = true;
    if (stream.current.resuming) setPageNotice(undefined);
    if (
      waiting.current ||
      stream.current.emptySnapshot ||
      stream.current.resuming
    ) {
      stream.current.resuming = false;
      stream.current.emptySnapshot = false;
      stopWaiting();
      setNotice(undefined);
    }
    if (refreshAfterOutput.current) {
      refreshAfterOutput.current = false;
      void discover(mainWorker.current);
    }
  };
  const onPageLoaded = () => {
    if (!isCurrent()) return;
    stream.current.paged = true;
    stream.current.resuming = false;
    errorGeneration.current++;
    setPageNotice(undefined);
  };
  const onEmptySnapshot = () => {
    if (!isCurrent() || params.follow) return;
    errorGeneration.current++;
    setPageNotice(undefined);
    setNotice('emptySnapshot');
  };
  const checkHistoricalSource = async (
    workerId: number,
    source: string,
    report: (key: string) => void
  ) => {
    if (!id) return;
    // A removed manifest and a hidden selector can return the same plain 404.
    // Verify the original Worker without publishing a new set of options:
    // the user is still viewing the pinned run and may retry that exact ID.
    const generation = errorGeneration.current;
    const result = await fetchData(id);
    if (
      !isCurrent() ||
      result === undefined ||
      generation !== errorGeneration.current
    )
      return;
    const worker = result?.workers?.find((item) => item.worker_id === workerId);
    const removed =
      worker &&
      !worker.error &&
      Array.isArray(worker.restarts) &&
      !worker.restarts.some((run) =>
        run.sources?.some((item) => item.id === source && item.available)
      );
    report(removed ? 'historyUnavailable' : 'requestFailed');
  };
  const onRequestError = (
    { status, code, message, isNetworkError }: LogError,
    context?: RequestContext
  ) => {
    if (!isCurrent()) return;
    const page = context?.phase === 'page';
    const report = page ? setPageNotice : setNotice;
    errorGeneration.current++;
    stream.current.paged = page;
    stream.current.resuming = false;
    stream.current.emptySnapshot = false;
    if (!page) {
      stream.current.ended = 'failed';
      setPageNotice(undefined);
    }
    if (
      !page &&
      state.current !== InstanceStatusMap.Error &&
      !option?.previous &&
      status === 404 &&
      (code === 'logs_not_ready' ||
        (!code &&
          !option?.source &&
          message === legacyMissing &&
          (InstanceRealtimeLogStatus.includes(state.current || '') ||
            state.current === InstanceStatusMap.Scheduled)))
    ) {
      wait(() => {
        load(option, true);
        if (!option) void discover();
      });
      return;
    }
    stopWaiting();
    if (page) setNotice((old) => (old === 'waiting' ? undefined : old));
    if (isNetworkError || code === 'worker_unreachable')
      report('workerUnreachable');
    else if (code === 'worker_timeout') report('workerTimeout');
    else if (
      code === 'historical_logs_unavailable' ||
      (option?.previous &&
        status === 404 &&
        !code &&
        [legacyMissing, 'Previous logs are unavailable'].includes(message))
    )
      report('historyUnavailable');
    else if (
      option?.previous &&
      option.source &&
      status === 404 &&
      !code &&
      message === 'Log source is unavailable'
    )
      void checkHistoricalSource(option.worker_id, option.source, report);
    else report('requestFailed');
  };
  const onStreamEnd = () => {
    if (!isCurrent() || !params.follow || stream.current.paged) return;
    stream.current.ended = 'eof';
    stream.current.resuming = false;
    if (
      stream.current.wasUnreachable &&
      state.current === InstanceStatusMap.Running
    ) {
      load(current.current.option);
      return;
    }
    finishSnapshot();
    void reconcile();
  };
  const retry = () => {
    if (!active.current || request !== current.current) return;
    if (option?.previous && !option.source && option.restartCount == null)
      return;
    if (pendingSource.current) return refreshSource(pendingSource.current);
    if (isMain(option) && !option?.previous && !pageNotice) {
      // Recovery must not depend on discovery: a slow subordinate can hold
      // up /log-options, and a watch refresh may replace that request.
      refreshAfterOutput.current = false;
      load(option?.worker_id === mainWorker.current ? option : undefined);
      void discover();
      return;
    }
    load(option);
    if (optionsStale.current && !option?.previous) void discover();
  };

  const resetKey = JSON.stringify([
    id,
    option?.isDefault ? null : option?.parentValue,
    !!option?.previous
  ]);
  return {
    viewerRef,
    countOptions,
    option,
    select,
    status,
    notice: pageNotice ?? notice,
    retry:
      notice === 'waiting' ||
      (option?.previous && !option.source && option.restartCount == null)
        ? undefined
        : retry,
    viewerProps: {
      params,
      resetKey,
      reloadKey,
      onRequestError,
      onStreamData,
      onFollowResume,
      onPageLoaded,
      onEmptySnapshot,
      onStreamEnd
    }
  };
}
