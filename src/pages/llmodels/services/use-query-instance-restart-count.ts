import { useIntl } from '@umijs/max';
import { useRef } from 'react';
import { queryModelInstanceRestartCount } from '../apis';

export interface RestartOption {
  value: string;
  label: string;
  start_at: string | null;
  previous: boolean;
  worker_id: number;
  // Internal request name; the parent option retains the display name.
  container: string;
  parentValue: string;
  source?: string;
  // Only a worker that advertises current_restart_count accepts absolute reads.
  restartCount?: number;
  sourceRound?: number;
  isDefault: boolean;
}

export interface RestartCountOption {
  label: string;
  value: string;
  worker_id: number;
  name: string;
  container: string;
  start_at: string | null;
  isParent: boolean;
  isMain: boolean;
  children?: RestartOption[];
}

export default function useQueryModelInstanceRestartCount() {
  const requestRef = useRef<AbortController | null>(null);
  const cancelRequest = () => requestRef.current?.abort();
  const intl = useIntl();

  const fetchRestartCount = async (instance_id: number) => {
    cancelRequest();

    const controller = new AbortController();
    requestRef.current = controller;
    const res = await queryModelInstanceRestartCount(instance_id, {
      signal: controller.signal,
      skipErrorHandler: true
    }).catch(() => undefined);
    if (controller.signal.aborted) return;
    if (!res) return null;
    const mainWorker = res.workers?.find(
      (worker) => worker.worker_id === res.main_worker_id
    );
    const mainRound = mainWorker?.current_restart_count ?? undefined;

    const list =
      res.workers?.flatMap((worker) => {
        const containerMap = new Map<string, RestartCountOption>();
        const isMain = res.main_worker_id === worker.worker_id;

        worker.restarts?.forEach((restart, index) => {
          const sourceContainers = new Set(
            restart.sources?.map((source) => source.container_name)
          );
          // Only the main container is renamed for display. Source identities
          // retain internal names; legacy responses list the main container first.
          const defaultContainer = restart.sources?.length
            ? sourceContainers.has('default')
              ? restart.containers?.find(
                  (container) =>
                    container === 'default' || !sourceContainers.has(container)
                )
              : undefined
            : restart.containers?.[0];
          const containers = (restart.containers || []).map((container) => ({
            container,
            key: container,
            source: undefined as string | undefined
          }));
          const smg = restart.sources?.find(
            (source) =>
              source.kind === 'workload' &&
              source.component_kind === 'sglang_smg' &&
              source.worker_id === worker.worker_id &&
              source.previous === restart.previous &&
              source.available
          );
          if (smg)
            containers.push({
              container: 'SMG',
              key: 'source:sglang_smg',
              source: smg.id
            });
          containers.forEach(({ container, key, source }) => {
            const parentValue = `${worker.worker_id}:${key}`;
            const option = containerMap.get(key) || {
              value: parentValue,
              label: `${container}:${worker.name}`,
              worker_id: worker.worker_id,
              name: worker.name,
              container,
              start_at: restart.started_at,
              isMain,
              isParent: true,
              children: []
            };

            if (!restart.previous) {
              option.start_at = restart.started_at;
            }

            const name =
              !source && container === defaultContainer ? 'default' : container;
            // Keep the combined view intact: preparation and rank filters
            // are not equivalent to an entire container's history.
            const historicalStreams =
              restart.previous && !source
                ? restart.sources?.filter(
                    (item) =>
                      item.available &&
                      item.previous &&
                      (restart.restart_count == null ||
                        item.restart_count === restart.restart_count) &&
                      item.kind === 'workload' &&
                      item.component_kind !== 'sglang_smg' &&
                      item.container_name === name &&
                      item.worker_id === worker.worker_id
                  )
                : undefined;
            const historicalSource =
              historicalStreams?.length === 1 &&
              (name !== 'default' ||
                !restart.sources?.some(
                  (item) => item.kind === 'preparation' && item.available
                ))
                ? historicalStreams[0]
                : undefined;
            option.children?.push({
              value: `${parentValue}:${index}`,
              previous: restart.previous,
              label: restart.previous
                ? intl.formatMessage({ id: 'models.instance.previousRun' })
                : intl.formatMessage({ id: 'models.instance.currentRun' }),
              start_at: restart.started_at,
              worker_id: worker.worker_id,
              container: name,
              isDefault: isMain && name === 'default' && !source,
              parentValue,
              restartCount:
                worker.current_restart_count == null
                  ? undefined
                  : restart.previous
                    ? (restart.restart_count ?? undefined)
                    : worker.current_restart_count,
              source: source ?? historicalSource?.id,
              sourceRound: source
                ? smg?.restart_count
                : historicalSource?.restart_count
            });
            containerMap.set(key, option);
          });
        });

        return Array.from(containerMap.values());
      }) || [];

    return {
      list,
      mainRound,
      mainWorkerId: mainWorker?.worker_id,
      workers: res.workers
    };
  };
  return {
    cancelRequest,
    fetchData: fetchRestartCount
  };
}
