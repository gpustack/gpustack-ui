import { atom, createStore, Provider } from 'jotai';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';
import {
  act,
  createElement,
  forwardRef,
  Fragment,
  useEffect,
  useImperativeHandle
} from 'react';
import { createRoot } from 'react-dom/client';

const dom = new JSDOM('<html><body></body></html>');
Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  IS_REACT_ACT_ENVIRONMENT: true
});
const calls: Array<[string, any]> = [];
const notifications: any[] = [];
const errors: any[] = [];
const downloads: any[] = [];
const viewerMounts: any[] = [];
const abortViewer = mock.fn();
const cancelWatch = mock.fn();
let viewer: any;
let watch: any;
let getInstance = async (): Promise<any> => ({ id: 42, restart_count: 3 });
let optionsResponse: any;
let getOptions = async (_options: any) => optionsResponse;
let readLogs = async (_options: any): Promise<any> => '';
let downloadLogs = async (_options: any): Promise<any> => ({
  data: new Blob(['log']),
  headers: { 'content-disposition': 'attachment; filename="server.log"' }
});
const request = async (url: string, options: any) => {
  calls.push([url, options]);
  if (url.endsWith('/log-options')) return getOptions(options);
  if (url.endsWith('/logs/download')) return downloadLogs(options);
  if (url.endsWith('/logs')) return readLogs(options);
  if (url === '/model-instances/42') return getInstance();
  throw new Error(`Unexpected request: ${url}`);
};
mock.module('../../../../atoms/user.ts', {
  namedExports: { currentOrganizationIdAtom: atom(null) }
});
mock.module('@umijs/max', {
  namedExports: {
    useModel: () => ({ initialState: { currentUser: { id: 1 } } }),
    request,
    useLocation: () => ({
      pathname: '/models/deployments/detail',
      search: '?id=7',
      key: 'fixture'
    }),
    useIntl: () => ({
      formatMessage: ({ id }: any, values: any = {}) =>
        `${id}${Object.values(values).length ? ` ${Object.values(values).join(' ')}` : ''}`
    })
  }
});
const pass = ({ children }: any) => createElement(Fragment, null, children);
mock.module('@ant-design/icons', {
  namedExports: {
    CloseOutlined: () => null,
    QuestionCircleOutlined: () => null
  }
});
mock.module('antd', {
  namedExports: {
    Alert: ({ title, message, description, action }: any) =>
      createElement(
        'div',
        { role: 'alert' },
        title || message,
        description,
        action
      ),
    Flex: ({ children, role, onKeyDown }: any) =>
      createElement('div', { role, onKeyDown }, children),
    Tooltip: pass,
    Button: ({
      children,
      onClick,
      onMouseDown,
      disabled,
      title,
      'aria-label': label
    }: any) =>
      createElement(
        'button',
        { onClick, onMouseDown, disabled, title, 'aria-label': label },
        children
      ),
    Checkbox: ({ children, onChange, checked }: any) =>
      createElement(
        'label',
        null,
        createElement('input', { type: 'checkbox', onChange, checked }),
        children
      ),
    App: {
      useApp: () => ({
        notification: {
          open: (notice: any) => notifications.push(notice),
          destroy: (key: string) =>
            notifications.findLast((notice) => notice.key === key)?.onClose(),
          error: (notice: any) => errors.push(notice)
        }
      })
    },
    message: { error: (error: any) => errors.push(error) }
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    IconFont: () => null,
    BaseSelect: ({
      value,
      options,
      onChange,
      placeholder,
      labelRender
    }: any) => {
      const selected = options.find((option: any) => option.value === value);
      return createElement(
        Fragment,
        null,
        selected &&
          labelRender &&
          createElement(
            'div',
            { 'data-selected-label': true },
            labelRender({
              value,
              label: selected.label,
              key: value,
              disabled: selected.disabled,
              title: selected.title
            })
          ),
        createElement(
          'select',
          {
            value: value || '',
            onChange: (event: any) =>
              onChange(
                event.target.value,
                options.find(
                  (option: any) => option.value === event.target.value
                )
              )
          },
          createElement('option', { value: '' }, placeholder),
          ...options.map((option: any) =>
            createElement(
              'option',
              { key: option.value, value: option.value },
              option.label
            )
          )
        )
      );
    },
    LogsViewer: forwardRef((props: any, ref) => {
      useImperativeHandle(ref, () => ({ abort: abortViewer }));
      useEffect(() => {
        viewer = props;
      }, [props]);
      useEffect(() => {
        viewerMounts.push(props);
        return () => {
          viewer = undefined;
          abortViewer();
        };
      }, []);
      return createElement(
        'div',
        { 'data-viewer': true },
        createElement('button', { 'data-log-pagination': true }, 'Next page')
      );
    }),
    useChunkRequest: () => ({
      setChunkRequest: (config: any) => {
        watch = config;
        return { current: { cancel: cancelWatch } };
      }
    })
  }
});
mock.module(new URL('../../../../utils/index.ts', import.meta.url).href, {
  namedExports: { convertFileSize: (value: number) => `${value} bytes` }
});
mock.module('file-saver', {
  namedExports: { saveAs: (...args: any[]) => downloads.push(args) }
});
mock.module(new URL('../../config/index.ts', import.meta.url).href, {
  namedExports: {
    InstanceRealtimeLogStatus: ['starting', 'initializing', 'downloading'],
    InstanceStatusMap: {
      Downloading: 'downloading',
      Scheduled: 'scheduled',
      Running: 'running',
      Error: 'error',
      Unreachable: 'unreachable'
    }
  }
});
mock.module(new URL('../view-logs-modal.module.less', import.meta.url).href, {
  defaultExport: {}
});

const { default: ViewLogsModal } = await import('../view-logs-modal.tsx');
const { default: useDownloadInstanceLogs } =
  await import('../../hooks/use-download-instance-logs.tsx');
const api = await import('../../apis/index.ts');
const { useAssistantPageContext } =
  await import('../../../../components/assistant/page-context.ts');
const source = (overrides: any = {}) => ({
  id: 'opaque /+?identity',
  worker_id: 7,
  restart_count: 3,
  previous: false,
  kind: 'rank',
  label: 'DP 2 · main node 0',
  component_kind: null,
  workload_name: 'engine',
  container_name: 'default',
  dp_rank: 2,
  node_rank: 0,
  main: true,
  attribution: 'supervisor_rank',
  available: true,
  active_workload_name: null,
  active_attempt: null,
  ...overrides
});
const response = (sources: any[] | undefined = [source()]) => ({
  main_worker_id: 7,
  workers: [
    {
      worker_id: 7,
      name: 'worker:seven',
      restarts: [
        {
          previous: false,
          started_at: '2026-10-28T00:00:00Z',
          containers: ['default'],
          ...(sources === undefined ? {} : { sources })
        }
      ]
    }
  ]
});
const defer = () => {
  let resolve!: (value?: any) => void;
  let reject!: (error: any) => void;
  const promise = new Promise<any>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
};
let root: ReturnType<typeof createRoot> | undefined;
const container = document.body;
const mount = async (element: any) => {
  const mountPoint = document.createElement('div');
  container.append(mountPoint);
  root = createRoot(mountPoint);
  await act(async () => {
    root!.render(element);
  });
};
const modal = (props: any = {}) =>
  createElement(ViewLogsModal, {
    open: true,
    id: 42,
    modelId: 8,
    url: '/model-instances/42/logs',
    status: 'running',
    onCancel() {},
    ...props
  });
const select = async (value: string) => {
  await act(async () => {
    const input = container.querySelector('select')!;
    input.value = value;
    input.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  });
};
afterEach(async () => {
  await act(async () => {
    root?.unmount();
  });
  root = undefined;
  document.body.innerHTML = '';
  viewer = undefined;
  calls.length = notifications.length = errors.length = downloads.length = 0;
  viewerMounts.length = 0;
  abortViewer.mock.resetCalls();
  cancelWatch.mock.resetCalls();
  getInstance = async () => ({
    id: 42,
    restart_count: optionsResponse?.workers?.[0]?.current_restart_count ?? 3
  });
  getOptions = async () => optionsResponse;
  readLogs = async () => '';
  downloadLogs = async () => ({ data: new Blob(['log']), headers: {} });
});

const streamData = async () => act(async () => viewer.onStreamData());

test('a single container opens combined logs without exposing source categories', async () => {
  optionsResponse = response([
    source(),
    source({ id: 'prep', kind: 'preparation', label: 'Preparation' })
  ]);
  const close = mock.fn();
  await mount(modal({ onCancel: close }));
  const overlay = container.querySelector('[role="dialog"]')!;
  const buttons = [
    ...overlay.querySelectorAll('button:not([data-log-pagination])')
  ];
  assert.equal(buttons.length, 2);
  const [analyzeLog, closeLog] = buttons;
  assert.equal(analyzeLog.getAttribute('aria-label'), 'assistant.analyzeLogs');
  assert.equal(analyzeLog.textContent, '');
  assert.ok(closeLog);
  assert.equal(overlay.querySelector('input[type="checkbox"]'), null);
  assert.equal(overlay.querySelector('select'), null);
  assert.deepEqual(viewer.params, { follow: true });
  assert.equal(calls.filter(([url]) => url.endsWith('/logs')).length, 0);
  await streamData();
  assert.equal(container.querySelector('[role="alert"]'), null);
  await act(async () => {
    closeLog.click();
  });
  assert.equal(close.mock.callCount(), 1);
});

test('container selection preserves Worker identity without Preparation or rank options', async () => {
  optionsResponse = response();
  optionsResponse.workers.push({
    worker_id: 9,
    name: 'headless',
    restarts: [
      {
        previous: false,
        started_at: null,
        containers: ['ray-worker'],
        sources: [source({ id: 'other', worker_id: 9 })]
      }
    ]
  });
  await mount(modal({ status: 'downloading' }));
  assert.equal(container.querySelectorAll('select option').length, 3);
  await select('9:ray-worker');
  assert.equal(viewer.isDownloading, true);
  assert.deepEqual(viewer.params, {
    follow: true,
    watch: true,
    previous: false,
    worker_id: 9,
    container_name: 'default'
  });
  await streamData();
  assert.doesNotMatch(
    container.textContent!,
    /Preparation|DP 2|models.instance.logs/
  );
});

test('previous run automatically selects the matching container and toggles back to live logs', async () => {
  optionsResponse = response();
  optionsResponse.workers[0].restarts.push({
    previous: true,
    started_at: null,
    containers: ['default'],
    sources: []
  });
  await mount(modal());
  await act(async () => {
    container.querySelector('input[type="checkbox"]')!.click();
  });
  assert.deepEqual(viewer.params, {
    follow: false,
    watch: false,
    previous: true,
    worker_id: 7,
    container_name: 'default'
  });
  await act(async () => {
    container.querySelector('input[type="checkbox"]')!.click();
  });
  assert.equal(viewer.params.previous, false);
  assert.equal(viewer.params.follow, true);
});

for (const withSelection of [false, true]) {
  test(
    'assistant handoff preserves the previous log run ' +
      (withSelection ? 'and selected text' : 'without forcing an excerpt'),
    async () => {
      optionsResponse = response();
      optionsResponse.workers[0].restarts.push({
        previous: true,
        started_at: null,
        containers: ['default'],
        sources: []
      });
      let assistantContext:
        | ReturnType<typeof useAssistantPageContext>
        | undefined;
      const ReadContext = () => {
        const context = useAssistantPageContext();
        useEffect(() => {
          assistantContext = context;
        }, [context]);
        return null;
      };
      const close = mock.fn();
      await mount(
        createElement(
          Provider,
          { store: createStore() },
          modal({ onCancel: close }),
          createElement(ReadContext)
        )
      );
      await act(async () =>
        container
          .querySelector('input[type="checkbox"]')!
          .dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }))
      );
      if (withSelection) {
        const viewerElement = container.querySelector('[data-viewer]')!;
        viewerElement.textContent = 'Selected error excerpt';
        const range = document.createRange();
        range.selectNodeContents(viewerElement);
        window.getSelection()!.removeAllRanges();
        window.getSelection()!.addRange(range);
      }
      const button = [...container.querySelectorAll('button')].find(
        (button) =>
          button.getAttribute('aria-label') === 'assistant.analyzeLogs'
      )!;
      await act(async () => {
        assert.equal(
          button.dispatchEvent(
            new dom.window.MouseEvent('mousedown', {
              bubbles: true,
              cancelable: true
            })
          ),
          false
        );
        button.click();
      });
      assert.equal(close.mock.callCount(), 0);
      assert.equal(viewerMounts.length, 1);
      assert.equal(abortViewer.mock.callCount(), 0);
      assert.equal(viewer.params.previous, true);
      assert.ok(assistantContext?.openRequest);
      assert.equal(assistantContext.context.resource, 'instance');
      assert.equal(assistantContext.context.resource_id, 42);
      assert.equal(assistantContext.context.selected, 'default:worker:seven');
      assert.equal(assistantContext.context.restart, 'previous');
      assert.equal(
        assistantContext.context.excerpt,
        withSelection ? 'Selected error excerpt' : undefined
      );
      assert.equal(
        Boolean(assistantContext.context.captured_at),
        withSelection
      );
      window.getSelection()?.removeAllRanges();
    }
  );
}
test('SMG has a distinct source option when Engine uses the same default container', async () => {
  optionsResponse = response([
    source({ kind: 'workload', component_kind: 'sglang_engine', id: 'engine' }),
    source({
      kind: 'workload',
      component_kind: 'sglang_smg',
      id: 'smg-current'
    })
  ]);
  optionsResponse.workers[0].restarts.push({
    previous: true,
    started_at: null,
    containers: ['default'],
    sources: [
      source({
        kind: 'workload',
        component_kind: 'sglang_smg',
        id: 'smg-previous',
        previous: true,
        restart_count: 2
      })
    ]
  });
  await mount(modal({ status: 'downloading' }));
  assert.equal(container.querySelectorAll('select option').length, 3);
  assert.equal(viewer.params.container_name ?? 'default', 'default');
  assert.equal(viewer.params.source, undefined);
  assert.equal(viewer.isDownloading, true);
  await select('7:source:sglang_smg');
  assert.equal(viewer.isDownloading, false);
  assert.deepEqual(viewer.params, {
    follow: true,
    watch: true,
    worker_id: 7,
    source: 'smg-current'
  });
  await act(async () => {
    container.querySelector('input[type="checkbox"]')!.click();
  });
  assert.deepEqual(viewer.params, {
    follow: false,
    watch: false,
    worker_id: 7,
    source: 'smg-previous'
  });
  await act(async () => {
    container.querySelector('input[type="checkbox"]')!.click();
  });
  assert.equal(viewer.params.source, 'smg-current');
  assert.equal(viewer.isDownloading, false);
  await select('7:default');
  assert.equal(viewer.isDownloading, true);
});

test('unavailable SMG sources do not create selectable log options', async () => {
  optionsResponse = response([
    source({ kind: 'workload', component_kind: 'sglang_smg', available: false })
  ]);
  await mount(modal());
  assert.equal(Boolean(container.querySelector('select')), false);
});

test('history falls back to the main container when the selected Worker has no previous run', async () => {
  optionsResponse = response();
  optionsResponse.workers[0].restarts.push({
    previous: true,
    started_at: null,
    containers: ['default'],
    sources: []
  });
  optionsResponse.workers.push({
    worker_id: 9,
    name: 'peer',
    restarts: [
      { previous: false, started_at: null, containers: ['ray-worker'] }
    ]
  });
  await mount(modal());
  await select('9:ray-worker');
  await act(async () => {
    container.querySelector('input[type="checkbox"]')!.click();
  });
  assert.equal(viewer.params.worker_id, 7);
  assert.equal(viewer.params.previous, true);
});

test('history remains opt-in and preserves the previous selector when no current run is discovered', async () => {
  optionsResponse = response();
  optionsResponse.workers[0].restarts[0].previous = true;
  await mount(modal());
  const checkbox = container.querySelector(
    'input[type="checkbox"]'
  ) as HTMLInputElement;
  assert.equal(checkbox.checked, false);
  assert.equal(checkbox.disabled, false);
  assert.deepEqual(viewer.params, { follow: true });
  await act(async () => {
    checkbox.click();
  });
  assert.equal(checkbox.checked, true);
  assert.deepEqual(viewer.params, {
    follow: false,
    watch: false,
    previous: true,
    worker_id: 7,
    container_name: 'default'
  });
});

test('opening does not wait for source validation and closing cancels option discovery', async () => {
  const pending = defer();
  getOptions = () => pending.promise;
  await mount(modal());
  assert.ok(viewer);
  assert.deepEqual(viewer.params, { follow: true });
  const signal = calls.find(([url]) => url.endsWith('/log-options'))![1].signal;
  await act(async () => {
    root!.render(modal({ open: false }));
  });
  assert.equal(signal.aborted, true);
  assert.ok(cancelWatch.mock.callCount());
  await act(async () => {
    pending.resolve(response());
  });
  assert.equal(viewer, undefined);
});

test('partial Worker discovery retains the normal viewer without extra warning banners', async () => {
  optionsResponse = response();
  optionsResponse.workers.push({
    worker_id: 9,
    name: 'offline',
    restarts: [],
    error: 'Worker unavailable'
  });
  await mount(modal());
  assert.ok(viewer);
  await streamData();
  assert.equal(container.querySelector('[role="alert"]'), null);
});

for (const failure of [
  { response: { data: { detail: 'Worker unavailable' }, status: 502 } },
  new Error('Network Error')
]) {
  test(`active log discovery failure clears stale options and suppresses ${failure instanceof Error ? 'network' : 'HTTP'} errors`, async () => {
    optionsResponse = response();
    optionsResponse.workers[0].restarts[0].containers.push('peer');
    await mount(modal());
    assert.ok(container.querySelector('select'));
    getOptions = async () => {
      throw failure;
    };
    await act(async () => {
      root!.render(modal({ id: 43, url: '/model-instances/43/logs' }));
    });
    assert.equal(Boolean(container.querySelector('select')), false);
    assert.deepEqual(viewer.params, { follow: true });
    assert.deepEqual(errors, []);
    assert.equal(calls.at(-1)![1].skipErrorHandler, true);
  });
}

test('switching instances clears options while discovery is pending and ignores stale failures', async () => {
  const oldRequest = defer();
  getOptions = () => oldRequest.promise;
  await mount(modal());
  optionsResponse = response();
  optionsResponse.workers[0].restarts[0].containers.push('peer');
  getOptions = async () => optionsResponse;
  await act(async () => {
    root!.render(modal({ id: 43, url: '/model-instances/43/logs' }));
  });
  assert.ok(container.querySelector('select'));
  await act(async () => {
    oldRequest.reject(new Error('stale failure'));
  });
  assert.ok(container.querySelector('select'));
  assert.deepEqual(errors, []);

  const nextRequest = defer();
  getOptions = () => nextRequest.promise;
  await act(async () => {
    root!.render(modal({ id: 44, url: '/model-instances/44/logs' }));
  });
  assert.equal(Boolean(container.querySelector('select')), false);
  await act(async () => {
    root!.render(modal({ open: false }));
    nextRequest.reject(new Error('cancelled failure'));
  });
  assert.deepEqual(errors, []);
});

test('default download has no selector and selected source download sends only source and Worker', async () => {
  await mount(createElement(DownloadHarness));
  const record = { id: 42, name: 'instance' };
  await hookDownload(record);
  const selected = source();
  await hookDownload(record, {
    worker_id: selected.worker_id,
    source: selected.id
  });
  const downloadCalls = calls.filter(([url]) => url.endsWith('/logs/download'));
  assert.equal(downloadCalls[0][1].params, undefined);
  assert.deepEqual(downloadCalls[1][1].params, {
    worker_id: 7,
    source: 'opaque /+?identity'
  });
  assert.equal(downloadCalls[1][1].responseType, 'blob');
  assert.equal(downloadCalls[1][1].getResponse, true);
  assert.equal(downloadCalls[1][1].skipErrorHandler, true);
});

let hookDownload: any;
function DownloadHarness() {
  const { downloadLogs } = useDownloadInstanceLogs();
  useEffect(() => {
    hookDownload = downloadLogs;
  }, [downloadLogs]);
  return null;
}
test('download guard survives row remount; progress, cancellation and cleanup retain their semantics', async (t) => {
  const pending = defer();
  downloadLogs = () => pending.promise;
  await mount(createElement(DownloadHarness));
  const operation = hookDownload({ id: 42, name: 'instance' });
  const options = calls[0][1];
  await act(async () => {
    root!.unmount();
  });
  root = undefined;
  await mount(createElement(DownloadHarness));
  await hookDownload({ id: 42, name: 'instance' });
  assert.equal(calls.length, 1);
  assert.match(notifications[0].description, /downloading.*0 bytes/);
  let tick = 0;
  const clock = mock.method(Date, 'now', () => (tick += 301));
  t.after(() => clock.mock.restore());
  options.onDownloadProgress({ loaded: 15, lengthComputable: false });
  assert.match(notifications.at(-1).description, /downloading.*15 bytes/);
  options.onDownloadProgress({
    loaded: 25,
    total: 100,
    lengthComputable: true
  });
  assert.match(notifications.at(-1).description, /downloadingPercent.*25/);
  notifications.at(-1).onClose();
  assert.equal(options.signal.aborted, true);
  pending.reject(new Error('cancelled'));
  await operation;
  assert.equal(errors.length, 0);
  downloadLogs = async () => ({
    data: new Blob(['zip'], { type: 'application/zip' }),
    headers: {}
  });
  await hookDownload({ id: 42, name: 'instance' });
  assert.equal(downloads[0][1], 'instance.logs.zip');
});

test('Blob failures remain errors when destroying a notice aborts its controller', async () => {
  downloadLogs = async () => {
    throw { response: { data: new Blob(['{"detail":"source expired"}']) } };
  };
  await mount(createElement(DownloadHarness));
  await hookDownload(
    { id: 42, name: 'instance' },
    { worker_id: 7, source: 'expired' }
  );
  assert.equal(errors[0].description, 'source expired');
  assert.equal(downloads.length, 0);
  downloadLogs = async () => ({
    data: new Blob(['ok']),
    headers: {
      'content-disposition': "attachment; filename*=UTF-8''source%20rank.log"
    }
  });
  await hookDownload({ id: 42, name: 'instance' });
  assert.equal(downloads[0][1], 'source rank.log');
});

test('read and options API wrappers forward action cancellation and local errors', async () => {
  const controller = new AbortController();
  await api.queryModelInstanceRestartCount(42, {
    signal: controller.signal,
    skipErrorHandler: true
  });
  await api.queryModelInstanceLogs(
    42,
    { worker_id: 7, source: 'opaque', offset: 0, limit: 1, follow: false },
    { signal: controller.signal, skipErrorHandler: true }
  );
  for (const [, options] of calls) {
    assert.equal(options.signal, controller.signal);
    assert.equal(options.skipErrorHandler, true);
  }
});

test('opening a mounted modal initializes download mode from the selected instance', async () => {
  optionsResponse = response();
  await mount(modal({ open: false, status: '' }));
  await act(async () => {
    root!.render(modal({ status: 'downloading' }));
  });
  assert.equal(viewer.isDownloading, true);
  assert.equal(viewer.enableScorllLoad, false);

  await act(async () => {
    root!.render(modal({ open: false, status: '' }));
  });
  await act(async () => {
    root!.render(modal({ status: 'running' }));
  });
  assert.equal(viewer.isDownloading, false);
  assert.equal(viewer.enableScorllLoad, true);
});

for (const mainContainer of ['default', 'MindIE', 'vLLM', 'engine:custom']) {
  for (const withSources of [true, false]) {
    test(`download mode scopes combined logs for ${mainContainer}, sources=${withSources}`, async () => {
      optionsResponse = response(
        withSources
          ? [source({ id: 'sidecar', container_name: 'sidecar' }), source()]
          : []
      );
      optionsResponse.workers[0].restarts[0].containers = [
        mainContainer,
        'sidecar'
      ];
      optionsResponse.workers[0].restarts.push({
        previous: true,
        started_at: null,
        containers: [mainContainer],
        sources: []
      });
      const selectedLabel = () =>
        container.querySelector('[data-selected-label] span[title]')
          ?.textContent;
      await mount(modal({ status: 'downloading' }));
      assert.equal(selectedLabel(), `${mainContainer} [worker:seven]`);
      assert.equal(viewer.isDownloading, true);
      assert.equal(viewer.params.container_name ?? 'default', 'default');
      assert.equal(
        container.querySelector('select')!.selectedOptions[0].textContent,
        `${mainContainer}:worker:seven`
      );
      await act(async () => {
        container.querySelector('input[type="checkbox"]')!.click();
      });
      assert.equal(viewer.isDownloading, false);
      assert.equal(selectedLabel(), `${mainContainer} [worker:seven]`);
      await act(async () => {
        container.querySelector('input[type="checkbox"]')!.click();
      });
      assert.equal(viewer.isDownloading, true);
      await select('7:sidecar');
      assert.equal(viewer.isDownloading, false);
      assert.equal(viewer.params.container_name, 'sidecar');
      assert.equal(selectedLabel(), 'sidecar [worker:seven]');
      await select(`7:${mainContainer}`);
      assert.equal(selectedLabel(), `${mainContainer} [worker:seven]`);
      assert.equal(viewer.isDownloading, true);
      assert.equal(viewer.params.container_name, 'default');
    });
  }
}

const pressEscape = (target: Element) =>
  act(async () => {
    target.dispatchEvent(
      new window.KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true
      })
    );
  });

test('handles Escape outside the log body and restores the focus that opened it', async () => {
  optionsResponse = response();
  const trigger = document.createElement('button');
  const drawer = document.createElement('div');
  drawer.className = 'gpustack-assistant-drawer';
  const assistantInput = document.createElement('input');
  drawer.append(assistantInput);
  document.body.append(trigger, drawer);
  trigger.focus();
  const close = mock.fn();
  await mount(modal({ onCancel: close }));
  const overlay = container.querySelector('[role="dialog"]')!;
  assert.equal(overlay.hasAttribute('aria-modal'), false);
  assert.equal(document.activeElement, overlay.querySelector('[tabindex="0"]'));
  assistantInput.focus();
  await pressEscape(assistantInput);
  assert.equal(close.mock.callCount(), 0);
  const header = overlay.querySelector<HTMLButtonElement>(
    '[aria-label="common.button.close"]'
  )!;
  header.focus();
  header.setAttribute('aria-expanded', 'true');
  await pressEscape(header);
  assert.equal(close.mock.callCount(), 0);
  header.removeAttribute('aria-expanded');
  await pressEscape(header);
  assert.equal(close.mock.callCount(), 1);
  await act(async () => root!.render(modal({ open: false })));
  assert.equal(document.activeElement, trigger);
});

for (const className of ['ant-modal-wrap', 'ant-popover', 'ant-dropdown']) {
  test(`Escape from inside a portal .${className} keeps the log viewer open`, async () => {
    optionsResponse = response();
    const close = mock.fn();
    await mount(modal({ onCancel: close }));

    const portal = document.createElement('div');
    portal.className = className;
    const button = document.createElement('button');
    portal.append(button);
    document.body.append(portal);
    button.focus();
    await pressEscape(button);

    assert.equal(close.mock.callCount(), 0);
  });
}

for (const hidden of [false, true]) {
  test(`Escape on the body with a ${hidden ? 'hidden' : 'visible'} Ant modal`, async () => {
    optionsResponse = response();
    const close = mock.fn();
    await mount(modal({ onCancel: close }));

    const portal = document.createElement('div');
    portal.className = 'ant-modal-wrap';
    if (hidden) portal.style.display = 'none';
    document.body.append(portal);
    (document.activeElement as HTMLElement).blur();
    assert.equal(document.activeElement, document.body);
    await pressEscape(document.body);

    assert.equal(close.mock.callCount(), hidden ? 1 : 0);
  });
}

test('selects only log viewer contents when Ctrl+A starts in pagination', async () => {
  optionsResponse = response();
  await mount(modal());
  const pagination = document.querySelector<HTMLButtonElement>(
    '[data-log-pagination]'
  )!;
  pagination.focus();
  const event = new window.KeyboardEvent('keydown', {
    key: 'A',
    ctrlKey: true,
    bubbles: true,
    cancelable: true
  });
  pagination.dispatchEvent(event);
  assert.ok(event.defaultPrevented);
  const selection = window.getSelection()!;
  assert.equal(
    selection.getRangeAt(0).commonAncestorContainer,
    pagination.closest('[tabindex="0"]')
  );
});

const withRounds = (round = 3) => {
  const data: any = response([]);
  const worker = data.workers[0];
  worker.current_restart_count = round;
  worker.restarts[0].restart_count = round;
  worker.restarts.push({
    previous: true,
    restart_count: round - 1,
    containers: ['default'],
    started_at: null
  });
  return data;
};

const pushWatch = async (...rows: any[]) => {
  watch.response =
    (watch.response || '') +
    rows.map((data) => JSON.stringify({ type: 2, data }) + '\n').join('');
  await act(async () => watch.handler(watch.response));
};
const toggleHistory = async () =>
  act(async () =>
    container.querySelector<HTMLInputElement>('input[type=checkbox]')!.click()
  );
const failRequest = async (error: any) =>
  act(async () => viewer.onRequestError(error));
const retryButton = () =>
  [...container.querySelectorAll('button')].find(
    (button) => button.textContent === 'common.button.retry'
  );
const notReady = { status: 404, code: 'logs_not_ready', message: 'Pending' };

test('current round follows the newest watch event, preserving the viewport and rejecting stale callbacks', async () => {
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3 }));
  const initial = viewer;
  assert.deepEqual(viewer.params, {
    worker_id: 7,
    container_name: 'default',
    restart_count: 3,
    follow: true,
    watch: true
  });
  optionsResponse = withRounds(5);
  await pushWatch(
    { id: 42, restart_count: 4 },
    { id: 9, restart_count: 30 },
    { id: 42, restart_count: 5 }
  );
  assert.equal(viewer.params.restart_count, 5);
  assert.equal(viewer.resetKey, initial.resetKey);
  assert.equal(viewer.reloadKey, initial.reloadKey + 1);
  const latest = viewer.reloadKey;
  await streamData();
  await act(async () => {
    initial.onRequestError(notReady);
    initial.onStreamEnd();
  });
  await pushWatch({ id: 42, restart_count: 4 }, { id: 42, restart_count: 5 });
  assert.equal(viewer.reloadKey, latest);
  assert.equal(container.querySelector('[role=alert]'), null);
  assert.equal(viewerMounts.length, 1);
});

test('EOF and watch heartbeat reconcile once, without reconnecting unchanged streams', async () => {
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3 }));
  const initial = viewer.reloadKey;
  await act(async () => viewer.onStreamEnd());
  assert.equal(viewer.reloadKey, initial);
  assert.equal(
    calls.filter(([url]) => url === '/model-instances/42').length,
    1
  );
  getInstance = async () => ({ id: 42, restart_count: 4 });
  optionsResponse = withRounds(4);
  await act(async () => {
    watch.beforeReconnect();
    watch.handler('\n\n');
  });
  assert.equal(viewer.params.restart_count, 4);
  optionsResponse = withRounds(5);
  getInstance = async () => ({ id: 42, restart_count: 5 });
  await act(async () => viewer.onStreamEnd());
  assert.equal(viewer.params.restart_count, 5);
});

test('not-ready retry backs off, times out, and supports explicit retry', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  optionsResponse = withRounds();
  await mount(modal());
  const initial = viewer;
  await failRequest(notReady);
  assert.match(container.textContent!, /logs.waiting/);
  await act(async () => t.mock.timers.tick(999));
  assert.equal(viewer.reloadKey, initial.reloadKey);
  await act(async () => t.mock.timers.tick(1));
  assert.notEqual(viewer.reloadKey, initial.reloadKey);
  assert.equal(viewer.resetKey, initial.resetKey);
  assert.equal(viewer.params.restart_count, 3);
  await failRequest(notReady);
  const second = viewer.reloadKey;
  await act(async () => t.mock.timers.tick(1000));
  assert.equal(viewer.reloadKey, second);
  await act(async () => t.mock.timers.tick(59000));
  assert.match(container.textContent!, /logs.waitTimeout/);
  const timedOut = viewer.reloadKey;
  await act(async () => retryButton()!.click());
  assert.notEqual(viewer.reloadKey, timedOut);
  assert.match(container.textContent!, /logs.waiting/);
  await streamData();
  assert.equal(container.querySelector('[role=alert]'), null);
});

test('historical round stays absolute on restart and retries only on demand', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  optionsResponse = withRounds(1);
  await mount(modal());
  const live = viewer;
  await toggleHistory();
  const pinned = viewer;
  assert.notEqual(viewer.resetKey, live.resetKey);
  assert.deepEqual(viewer.params, {
    worker_id: 7,
    container_name: 'default',
    follow: false,
    watch: false,
    restart_count: 0
  });
  await failRequest({ status: 404, code: 'historical_logs_unavailable' });
  await pushWatch({ id: 42, restart_count: 2, state: 'downloading' });
  await act(async () => t.mock.timers.tick(60000));
  assert.equal(viewer.reloadKey, pinned.reloadKey);
  assert.equal(viewer.params, pinned.params);
  assert.match(container.textContent!, /logs.historyUnavailable/);
  await act(async () => retryButton()!.click());
  assert.equal(viewer.params.restart_count, 0);
  assert.notEqual(viewer.reloadKey, pinned.reloadKey);
  await toggleHistory();
  assert.equal(viewer.params.restart_count, 2);
});

test('legacy previous freezes on restart and never silently moves to another run', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  optionsResponse = withRounds();
  delete optionsResponse.workers[0].current_restart_count;
  await mount(modal({ restartCount: 3 }));
  assert.equal(viewer.params.restart_count, undefined);
  await toggleHistory();
  const pinned = viewer;
  assert.equal(viewer.params.previous, true);
  await pushWatch({ id: 42, restart_count: 4 });
  await act(async () => pinned.onRequestError(notReady));
  await act(async () => t.mock.timers.tick(60000));
  assert.ok(abortViewer.mock.callCount());
  assert.equal(viewer.params, pinned.params);
  assert.equal(viewer.reloadKey, pinned.reloadKey);
  assert.equal(retryButton(), undefined);
  assert.match(container.textContent!, /logs.historyChanged/);
});

for (const [error, key] of [
  [{ status: 502, code: 'worker_unreachable' }, 'workerUnreachable'],
  [{ status: 504, code: 'worker_timeout' }, 'workerTimeout'],
  [
    { status: 404, message: 'Worker 9 not found for model instance 7' },
    'requestFailed'
  ],
  [
    { status: 502, message: 'Worker did not confirm the requested log round' },
    'requestFailed'
  ],
  [
    {
      status: 404,
      code: 'other',
      message: 'Requested round logs are unavailable'
    },
    'requestFailed'
  ]
] as const) {
  test('does not automatically retry ' + JSON.stringify(error), async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    optionsResponse = response([]);
    await mount(modal({ status: 'starting' }));
    const initial = viewer.reloadKey;
    await failRequest(error);
    assert.ok(container.textContent!.includes('logs.' + key));
    await act(async () => t.mock.timers.tick(60000));
    assert.equal(viewer.reloadKey, initial);
    assert.ok(retryButton());
  });
}

test('legacy startup 404 is transient only for the exact round error and retries are cancelled on selection', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  optionsResponse = response([]);
  optionsResponse.workers[0].restarts[0].containers.push('sidecar');
  await mount(modal({ status: 'starting' }));
  await failRequest({
    status: 404,
    message: 'Requested round logs are unavailable'
  });
  assert.match(container.textContent!, /logs.waiting/);
  const old = viewer;
  await select('7:sidecar');
  const selected = viewer.reloadKey;
  await streamData();
  await act(async () => old.onRequestError(notReady));
  await act(async () => t.mock.timers.tick(10000));
  assert.equal(viewer.reloadKey, selected);
  assert.notEqual(viewer.resetKey, old.resetKey);
  assert.equal(container.querySelector('[role=alert]'), null);
});

test('absolute reads require capability on the selected worker, even when legacy sources advertise a round', async () => {
  optionsResponse = withRounds(0);
  optionsResponse.workers[0].restarts.length = 1;
  optionsResponse.workers.push({
    worker_id: 9,
    name: 'peer',
    current_restart_count: null,
    restarts: [
      {
        previous: false,
        containers: ['ray-worker'],
        sources: [source({ worker_id: 9, restart_count: 0 })]
      }
    ]
  });
  await mount(modal({ restartCount: 0 }));
  assert.equal(viewer.params.restart_count, 0);
  await select('9:ray-worker');
  const peer = viewer;
  assert.equal(viewer.params.worker_id, 9);
  assert.equal(viewer.params.restart_count, undefined);
  optionsResponse.workers[0].current_restart_count = 1;
  await pushWatch({ id: 42, restart_count: 1 });
  assert.equal(viewer.params.worker_id, 9);
  assert.equal(viewer.params.restart_count, undefined);
  assert.equal(viewer.resetKey, peer.resetKey);
  assert.equal(viewer.reloadKey, peer.reloadKey + 1);
  await select('7:default');
  assert.equal(viewer.params.restart_count, 1);
});

test('a single matching historical workload prefers a stable source without exposing rank views', async () => {
  optionsResponse = withRounds();
  optionsResponse.workers[0].restarts[1].sources = [
    source({
      kind: 'workload',
      id: 'old-engine',
      restart_count: 2,
      previous: true
    }),
    source({ id: 'filtered', restart_count: 2, previous: true })
  ];
  await mount(modal());
  await toggleHistory();
  const pinned = viewer;
  assert.deepEqual(pinned.params, {
    worker_id: 7,
    source: 'old-engine',
    follow: false,
    watch: false
  });
  await pushWatch({ id: 42, restart_count: 4 });
  assert.equal(viewer.params, pinned.params);
  await failRequest({ status: 404, message: 'Log source is unavailable' });
  assert.match(container.textContent!, /logs.requestFailed/);
  await act(async () => retryButton()!.click());
  assert.deepEqual(viewer.params, pinned.params);
});

const withSMG = (round: number) => {
  const data = withRounds(round);
  data.workers[0].restarts[0].sources = [
    source({
      id: 'smg-' + round,
      kind: 'workload',
      component_kind: 'sglang_smg',
      restart_count: round
    })
  ];
  return data;
};

test('consecutive restarts cancel stale discovery and never replay the old current source', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  optionsResponse = withSMG(3);
  await mount(modal({ restartCount: 3 }));
  await select('7:source:sglang_smg');
  const initial = viewer;
  const pending = defer();
  getOptions = () => pending.promise;
  await pushWatch({ id: 42, restart_count: 4 });
  const firstSignal = calls.at(-1)![1].signal;
  assert.ok(abortViewer.mock.callCount());
  assert.equal(viewer.reloadKey, initial.reloadKey);
  getOptions = async () => withRounds(5);
  await pushWatch({ id: 42, restart_count: 5 });
  assert.equal(firstSignal.aborted, true);
  await act(async () => pending.resolve(withSMG(4)));
  assert.equal(viewer.reloadKey, initial.reloadKey);
  assert.match(container.textContent!, /logs.waiting/);
  getOptions = async () => withSMG(5);
  await act(async () => t.mock.timers.tick(1000));
  assert.equal(viewer.resetKey, initial.resetKey);
  assert.equal(viewer.reloadKey, initial.reloadKey + 1);
  assert.deepEqual(viewer.params, {
    source: 'smg-5',
    worker_id: 7,
    follow: true,
    watch: true
  });
});

test('close aborts round checks and clears retries, ignoring stale stream and watch callbacks on reopen', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3 }));
  const initial = viewer;
  const priorWatch = watch;
  const pending = defer();
  getInstance = () => pending.promise;
  await act(async () => initial.onStreamEnd());
  const check = calls.at(-1)![1];
  await failRequest(notReady);
  await act(async () => root!.render(modal({ open: false })));
  assert.equal(check.signal.aborted, true);
  await act(async () => root!.render(modal({ restartCount: 3 })));
  const reopened = viewer;
  await streamData();
  const count = calls.length;
  await act(async () => {
    initial.onStreamEnd();
    initial.onRequestError(notReady);
    priorWatch.handler(
      JSON.stringify({ data: { id: 42, restart_count: 5 } }) + '\n'
    );
    pending.resolve({ id: 42, restart_count: 4 });
    t.mock.timers.tick(60000);
  });
  assert.equal(calls.length, count);
  assert.equal(viewer.params, reopened.params);
  assert.equal(container.querySelector('[role=alert]'), null);
});

test('an empty capable Worker binds round zero before the first log file appears', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  optionsResponse = withRounds(0);
  optionsResponse.workers[0].restarts = [];
  await mount(modal({ restartCount: 0 }));
  const expected = {
    follow: true,
    watch: true,
    worker_id: 7,
    container_name: 'default',
    restart_count: 0
  };
  assert.deepEqual(viewer.params, expected);
  const initial = viewer;
  await failRequest(notReady);
  optionsResponse = withRounds(0);
  optionsResponse.workers[0].restarts.length = 1;
  await act(async () => t.mock.timers.tick(1000));
  assert.deepEqual(viewer.params, expected);
  assert.equal(viewer.reloadKey, initial.reloadKey + 1);
  assert.equal(viewer.resetKey, initial.resetKey);
});
test('the exact legacy round error is terminal outside startup and on historical reads', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  optionsResponse = withRounds();
  optionsResponse.workers[0].current_restart_count = null;
  await mount(modal({ restartCount: 3, status: 'running' }));
  const legacy = {
    status: 404,
    message: 'Requested round logs are unavailable'
  };
  await failRequest(legacy);
  assert.match(container.textContent!, /logs.requestFailed/);
  await pushWatch({ id: 42, restart_count: 3, state: 'starting' });
  await toggleHistory();
  const pinned = viewer;
  await failRequest(legacy);
  assert.match(container.textContent!, /logs.historyUnavailable/);
  await act(async () => t.mock.timers.tick(61000));
  assert.equal(viewer.reloadKey, pinned.reloadKey);
  assert.equal(retryButton(), undefined);
});

test('background discovery failure does not duplicate the selected Worker error', async () => {
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3 }));
  getOptions = async () => {
    throw {
      response: { data: { detail: 'Internal proxy details' }, status: 502 }
    };
  };
  await pushWatch({ id: 42, restart_count: 4 });
  await failRequest({ status: 502, code: 'worker_unreachable' });
  assert.deepEqual(errors, []);
  assert.match(container.textContent!, /logs.workerUnreachable/);
  assert.equal(viewer.params.restart_count, 4);
});

test('empty current follow expires at 60s even with a late successful discovery and no error', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const pending = defer();
  getOptions = () => pending.promise;
  await mount(modal({ restartCount: 3 }));
  assert.match(container.textContent!, /logs.waiting/);
  await act(async () => t.mock.timers.tick(30000));
  await act(async () => pending.resolve(withRounds()));
  const empty = viewer;
  await act(async () => t.mock.timers.tick(29999));
  assert.match(container.textContent!, /logs.waiting/);
  await act(async () => t.mock.timers.tick(1));
  assert.equal(viewer.reloadKey, empty.reloadKey);
  assert.ok(abortViewer.mock.callCount());
  assert.match(container.textContent!, /logs.waitTimeout/);
  await act(async () => empty.onStreamData());
  assert.ok(retryButton());
  await act(async () => retryButton()!.click());
  assert.match(container.textContent!, /logs.waiting/);
  await streamData();
  await act(async () => t.mock.timers.tick(61000));
  assert.equal(container.querySelector('[role=alert]'), null);
});

test('retained rows and stale callbacks do not satisfy the new round, empty EOF never loops', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3 }));
  const previous = viewer;
  await streamData();
  await act(async () => t.mock.timers.tick(55000));
  optionsResponse = withRounds(4);
  await pushWatch({ id: 42, restart_count: 4 });
  const current = viewer;
  await act(async () => previous.onStreamData());
  await act(async () => current.onStreamEnd());
  await act(async () => t.mock.timers.tick(59999));
  assert.equal(current.resetKey, previous.resetKey);
  assert.match(container.textContent!, /logs.waiting/);
  await act(async () => t.mock.timers.tick(1));
  assert.match(container.textContent!, /logs.waitTimeout/);
  assert.equal(viewer.reloadKey, current.reloadKey);
  assert.equal(viewerMounts.length, 1);
});

test('historical empty page cancels the current deadline and a missing subsequent page stays pinned', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  optionsResponse = withRounds(3);
  await mount(modal());
  await toggleHistory();
  const pinned = viewer;
  await act(async () => t.mock.timers.tick(61000));
  assert.equal(container.querySelector('[role=alert]'), null);
  await streamData();
  await pushWatch({ id: 42, restart_count: 4 });
  await failRequest({ status: 404, code: 'historical_logs_unavailable' });
  await act(async () => t.mock.timers.tick(61000));
  assert.match(container.textContent!, /logs.historyUnavailable/);
  assert.equal(viewer.params, pinned.params);
  assert.equal(viewer.params.restart_count, 2);
  assert.equal(viewer.params.previous, undefined);
  assert.equal(viewer.reloadKey, pinned.reloadKey);
  await act(async () => retryButton()!.click());
  assert.deepEqual(viewer.params, pinned.params);
  await failRequest({ status: 404, message: 'Not found' });
  assert.match(container.textContent!, /logs.requestFailed/);
  await failRequest({ isNetworkError: true, message: 'Request failed' });
  assert.match(container.textContent!, /logs.workerUnreachable/);
});

test('reported body read failure after output remains actionable while a normal EOF only checks the round', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3 }));
  const live = viewer;
  await streamData();
  await failRequest({ isNetworkError: true, message: 'Request failed' });
  await act(async () => t.mock.timers.tick(61000));
  assert.match(container.textContent!, /logs.workerUnreachable/);
  assert.equal(viewer.reloadKey, live.reloadKey);
  assert.equal(calls.filter(([url]) => url.endsWith('/42')).length, 0);
  await act(async () => retryButton()!.click());
  assert.equal(viewer.resetKey, live.resetKey);
  assert.equal(viewer.reloadKey, live.reloadKey + 1);
  await streamData();
  await act(async () => viewer.onStreamEnd());
  await act(async () => t.mock.timers.tick(61000));
  assert.equal(calls.filter(([url]) => url.endsWith('/42')).length, 1);
  assert.equal(viewer.reloadKey, live.reloadKey + 1);
  assert.equal(container.querySelector('[role=alert]'), null);
});

test('manual retry refreshes failed options once and recovers the previous run selector', async () => {
  getOptions = async () => {
    throw new Error('offline');
  };
  await mount(modal({ restartCount: 3, status: 'starting' }));
  await failRequest({ status: 502, code: 'worker_unreachable' });
  assert.equal(container.querySelector('input[type=checkbox]'), null);
  getOptions = async () => withRounds();
  await act(async () => retryButton()!.click());
  await streamData();
  assert.equal(viewer.params.restart_count, 3);
  assert.equal(calls.filter(([url]) => url.endsWith('/log-options')).length, 2);
  await toggleHistory();
  assert.equal(viewer.params.restart_count, 2);
  assert.equal(viewer.params.follow, false);
});

test('a delayed retry discovery cannot replace a user selection', async () => {
  optionsResponse = withRounds();
  optionsResponse.workers[0].restarts[0].containers.push('peer');
  await mount(modal({ restartCount: 3 }));
  getOptions = async () => {
    throw new Error('offline');
  };
  await pushWatch({ id: 42, restart_count: 4 });
  await failRequest({ status: 502, code: 'worker_unreachable' });
  const pending = defer();
  getOptions = () => pending.promise;
  await act(async () => retryButton()!.click());
  const signal = calls.at(-1)![1].signal;
  assert.equal(signal.aborted, false);
  await select('7:peer');
  assert.equal(signal.aborted, true);
  await act(async () => pending.resolve(withRounds(4)));
  assert.equal(viewer.params.container_name, 'peer');
  assert.equal(viewer.params.restart_count, 4);
});

test('a download transition and a not-ready retry still share the first-output deadline', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3, status: 'downloading' }));
  await act(async () => t.mock.timers.tick(45000));
  await pushWatch({ id: 42, restart_count: 3, state: 'starting' });
  assert.equal(viewer.isDownloading, false);
  await failRequest(notReady);
  await act(async () => t.mock.timers.tick(1000));
  assert.match(container.textContent!, /logs.waiting/);
  await act(async () => t.mock.timers.tick(14000));
  assert.match(container.textContent!, /logs.waitTimeout/);
});

const missingSource = { status: 404, message: 'Log source is unavailable' };
const historicalSourceOptions = () => {
  const data = withRounds(1);
  data.workers[0].restarts[1].sources = [
    source({
      id: 'archived',
      kind: 'workload',
      previous: true,
      restart_count: 0
    })
  ];
  return data;
};

for (const paging of [false, true]) {
  test(
    'confirms a removed pinned source on ' +
      (paging ? 'later pagination' : 'the initial history probe') +
      ' without replacing the options',
    async (t) => {
      t.mock.timers.enable({ apis: ['setTimeout'] });
      optionsResponse = historicalSourceOptions();
      await mount(modal({ restartCount: 1 }));
      if (!paging) optionsResponse = withRounds(1);
      await toggleHistory();
      const pinned = viewer;
      assert.equal(viewer.params.source, 'archived');
      if (paging) {
        await streamData();
        optionsResponse = withRounds(2);
        await pushWatch({ id: 42, restart_count: 2 });
      }
      await failRequest(missingSource);
      await act(async () => t.mock.timers.tick(61000));
      assert.match(container.textContent!, /logs.historyUnavailable/);
      assert.equal(viewer.params, pinned.params);
      assert.equal(viewer.reloadKey, pinned.reloadKey);
      assert.ok(
        container.querySelector<HTMLInputElement>('input[type=checkbox]')
          ?.checked
      );
      assert.equal(
        calls.filter(([url]) => url.endsWith('/log-options')).length,
        2
      );
      await act(async () => retryButton()!.click());
      assert.deepEqual(viewer.params, pinned.params);
    }
  );
}

test('an unrelated 404 or unverified Worker cannot prove historical source removal', async () => {
  optionsResponse = historicalSourceOptions();
  await mount(modal({ restartCount: 1 }));
  await toggleHistory();
  await failRequest({
    status: 404,
    message: 'Worker 7 not found for model instance 42'
  });
  assert.match(container.textContent!, /logs.requestFailed/);
  assert.equal(calls.filter(([url]) => url.endsWith('/log-options')).length, 1);
  for (const result of [
    { workers: [{ worker_id: 9, restarts: [] }] },
    { workers: [{ worker_id: 7, error: 'Worker unavailable', restarts: [] }] },
    historicalSourceOptions(),
    null
  ]) {
    getOptions = async () => {
      if (!result) throw new Error('forbidden');
      return result;
    };
    await failRequest(missingSource);
    assert.match(container.textContent!, /logs.requestFailed/);
    assert.equal(viewer.params.source, 'archived');
    assert.deepEqual(errors, []);
  }
});

test('a late history check cannot override the next view and current source 404 stays generic', async () => {
  optionsResponse = withSMG(1);
  optionsResponse.workers[0].restarts[1].sources =
    historicalSourceOptions().workers[0].restarts[1].sources;
  await mount(modal({ restartCount: 1 }));
  await toggleHistory();
  const pending = defer();
  getOptions = () => pending.promise;
  await failRequest(missingSource);
  const signal = calls.at(-1)![1].signal;
  await toggleHistory();
  assert.equal(signal.aborted, true);
  await select('7:source:sglang_smg');
  await streamData();
  await act(async () => pending.resolve(withRounds(1)));
  assert.equal(container.querySelector('[role=alert]'), null);
  await failRequest(missingSource);
  assert.match(container.textContent!, /logs.requestFailed/);
  assert.equal(calls.filter(([url]) => url.endsWith('/log-options')).length, 2);
});

const optionsOn = (workerId: number, n = 3) => {
  const data = withRounds(n);
  data.main_worker_id = workerId;
  data.workers[0].worker_id = workerId;
  data.workers[0].name = 'worker-' + workerId;
  return data;
};
const optionCalls = () => calls.filter(([url]) => url.endsWith('/log-options'));
const clickRetry = async () => act(async () => retryButton()!.click());
const endStream = async () => act(async () => viewer.onStreamEnd());
const pageFailure = async (error: any) =>
  act(async () => viewer.onRequestError(error, { phase: 'page' }));
const pageLoaded = async () => act(async () => viewer.onPageLoaded());

test('legacy scheduled waiting works at open and across a new watch round', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  optionsResponse = response([]);
  await mount(modal({ restartCount: 3, status: 'scheduled' }));
  const legacy = {
    status: 404,
    message: 'Requested round logs are unavailable'
  };
  const opened = viewer.reloadKey;
  await failRequest(legacy);
  assert.match(container.textContent!, /logs.waiting/);
  await act(async () => t.mock.timers.tick(1000));
  assert.equal(viewer.reloadKey, opened + 1);
  await streamData();
  await pushWatch({ id: 42, state: 'scheduled', restart_count: 4 });
  await failRequest({ status: 404, message: 'Not found' });
  assert.match(container.textContent!, /logs.requestFailed/);
  await clickRetry();
  for (const [state, delay] of [
    ['scheduled', 1000],
    ['initializing', 2000],
    ['starting', 4000]
  ] as const) {
    await pushWatch({ id: 42, state, restart_count: 4 });
    await failRequest(legacy);
    assert.match(container.textContent!, /logs.waiting/);
    const key = viewer.reloadKey;
    await act(async () => t.mock.timers.tick(delay));
    assert.equal(viewer.reloadKey, key + 1);
  }
  await streamData();
  assert.equal(container.querySelector('[role=alert]'), null);
});

test('delayed equivalent legacy discovery updates selectors without restarting a healthy stream', async () => {
  const pending = defer();
  getOptions = () => pending.promise;
  await mount(modal({ restartCount: 3, workerId: 7 }));
  const first = viewer;
  await streamData();
  const data = response([]);
  data.workers[0].restarts[0].containers.push('peer');
  await act(async () => pending.resolve(data));
  assert.equal(viewer.params, first.params);
  assert.equal(viewer.reloadKey, first.reloadKey);
  assert.equal(viewer.resetKey, first.resetKey);
  assert.ok(container.querySelector('select'));
  assert.equal(container.querySelector('[role=alert]'), null);
  assert.equal(optionCalls().length, 1);
  await select('7:peer');
  assert.equal(viewer.params.container_name, 'peer');
});

test('same-round main migration drops departed Worker and ignores delayed options and detail', async () => {
  optionsResponse = withRounds();
  await mount(modal({ workerId: 7, restartCount: 3 }));
  const original = viewer;
  const detail = defer();
  getInstance = () => detail.promise;
  await endStream();
  const pending = defer();
  getOptions = () => pending.promise;
  await pushWatch({ id: 42, worker_id: 8, restart_count: 3 });
  assert.notEqual(viewer.params.worker_id, 7);
  const signal = optionCalls().at(-1)![1].signal;
  getOptions = async () => optionsOn(9);
  await pushWatch({ id: 42, worker_id: 9, restart_count: 3 });
  assert.equal(signal.aborted, true);
  await act(async () => {
    detail.resolve({ id: 42, worker_id: 7, restart_count: 3 });
    pending.resolve(optionsOn(8));
  });
  assert.equal(viewer.params.worker_id, 9);
  assert.equal(viewer.params.restart_count, 3);
  assert.equal(viewer.resetKey, original.resetKey);
  await failRequest({ status: 502, code: 'worker_unreachable' });
  getOptions = async () => optionsOn(10);
  await clickRetry();
  assert.equal(viewer.params.worker_id, 10);
});

test('explicit secondary selection and history survive main migration and a late retry discovery', async () => {
  optionsResponse = withRounds();
  optionsResponse.workers.push(optionsOn(9).workers[0]);
  await mount(modal({ restartCount: 3 }));
  await failRequest({ status: 502, code: 'worker_unreachable' });
  const pending = defer();
  getOptions = () => pending.promise;
  await clickRetry();
  await select('9:default');
  const selected = viewer;
  await act(async () => pending.resolve(optionsOn(10)));
  getOptions = async () => optionsOn(10);
  await pushWatch({ id: 42, worker_id: 10, restart_count: 3 });
  assert.equal(viewer.params, selected.params);
  assert.equal(viewer.params.worker_id, 9);
  await toggleHistory();
  const pinned = viewer;
  await pushWatch({ id: 42, worker_id: 11, restart_count: 4 });
  assert.equal(viewer.params, pinned.params);
  assert.equal(viewer.params.worker_id, 9);
  assert.equal(viewer.params.restart_count, 2);
});

for (const state of ['unreachable', 'error']) {
  test(
    'empty ' +
      state +
      ' snapshot offers immediate recovery without an EOF loop',
    async (t) => {
      t.mock.timers.enable({ apis: ['setTimeout'] });
      optionsResponse = withRounds();
      await mount(modal({ restartCount: 3, status: state }));
      const key = viewer.reloadKey;
      await endStream();
      assert.ok(retryButton());
      assert.doesNotMatch(container.textContent!, /logs.wait/);
      await act(async () => t.mock.timers.tick(61000));
      assert.equal(viewer.reloadKey, key);
      if (state === 'unreachable') {
        await pushWatch({ id: 42, state: 'running', restart_count: 3 });
        assert.equal(viewer.reloadKey, key + 1);
        await streamData();
        await endStream();
        await pushWatch({ id: 42, state: 'running', restart_count: 3 });
        assert.equal(viewer.reloadKey, key + 1);
      }
    }
  );
}

test('unreachable recovery respects live streams, failed follow and pinned history', async () => {
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3 }));
  await streamData();
  const live = viewer.reloadKey;
  const status = (state: string) =>
    pushWatch({ id: 42, restart_count: 3, state });
  await status('unreachable');
  await status('running');
  assert.equal(viewer.reloadKey, live);
  await status('unreachable');
  await failRequest({ isNetworkError: true, message: 'Network failure' });
  await status('running');
  assert.equal(viewer.reloadKey, live + 1);
  await toggleHistory();
  const pinned = viewer;
  await status('unreachable');
  await status('running');
  assert.equal(viewer.params, pinned.params);
});

test('restart refreshes late sidecar and SMG options on output and running only once each', async () => {
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3 }));
  await streamData();
  optionsResponse = withRounds(4);
  await pushWatch({ id: 42, restart_count: 4, state: 'starting' });
  const key = viewer.reloadKey;
  const before = optionCalls().length;
  optionsResponse = withRounds(4);
  optionsResponse.workers[0].restarts[0].containers.push('peer');
  await streamData();
  assert.ok(container.querySelector('option[value="7:peer"]'));
  await streamData();
  optionsResponse = withSMG(4);
  await pushWatch({ id: 42, restart_count: 4, state: 'running' });
  await pushWatch({ id: 42, restart_count: 4, state: 'running' });
  assert.ok(container.querySelector('option[value="7:source:sglang_smg"]'));
  assert.equal(optionCalls().length, before + 2);
  assert.equal(viewer.reloadKey, key);
});

test('page success clears its own error only, and never turns a page failure into follow retries', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3 }));
  await streamData();
  const key = viewer.reloadKey;
  await pageFailure(notReady);
  assert.ok(retryButton());
  await act(async () => t.mock.timers.tick(61000));
  assert.equal(viewer.reloadKey, key);
  await pageLoaded();
  assert.equal(container.querySelector('[role=alert]'), null);
  await failRequest({ isNetworkError: true, message: 'Network error' });
  await pageLoaded();
  assert.match(container.textContent!, /logs.workerUnreachable/);
});

test('a pinned source check survives a restart and never overwrites a later successful page', async () => {
  optionsResponse = historicalSourceOptions();
  await mount(modal({ restartCount: 1 }));
  await toggleHistory();
  const pinned = viewer;
  const pending = defer();
  getOptions = () => pending.promise;
  await pageFailure(missingSource);
  const signal = optionCalls().at(-1)![1].signal;
  await pushWatch({ id: 42, restart_count: 2 });
  assert.equal(signal.aborted, false);
  await act(async () => pending.resolve(withRounds(2)));
  assert.match(container.textContent!, /logs.historyUnavailable/);
  assert.equal(viewer.params, pinned.params);
  const other = defer();
  getOptions = () => other.promise;
  await pageFailure(missingSource);
  await pageLoaded();
  await act(async () => other.resolve(withRounds(2)));
  assert.equal(container.querySelector('[role=alert]'), null);
});

test('a delayed last chunk after snapshot EOF replaces the empty message, not a network error', async () => {
  optionsResponse = withRounds();
  await mount(modal({ status: 'unreachable', restartCount: 3 }));
  await endStream();
  assert.match(container.textContent!, /logs.workerUnreachable/);
  await streamData();
  assert.equal(container.querySelector('[role=alert]')?.textContent, undefined);
  await failRequest({ isNetworkError: true, message: 'network' });
  await streamData();
  assert.match(container.textContent!, /logs.workerUnreachable/);
});

test('same round worker change from the EOF detail uses the new binding, including after returning from history', async () => {
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3, workerId: 7 }));
  getInstance = async () => ({ id: 42, restart_count: 3, worker_id: 10 });
  optionsResponse = optionsOn(10);
  await endStream();
  assert.equal(viewer.params.worker_id, 10);
  await toggleHistory();
  const pinned = viewer;
  optionsResponse = optionsOn(11);
  await pushWatch({ id: 42, worker_id: 11, restart_count: 3 });
  assert.equal(viewer.params, pinned.params);
  const pending = defer();
  getOptions = () => pending.promise;
  await toggleHistory();
  assert.notEqual(viewer.params.worker_id, 10);
  await act(async () => pending.resolve(optionsResponse));
  assert.equal(viewer.params.worker_id, 11);
});

test('terminal EOF after returning to the follow page recovers on running', async () => {
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3 }));
  await streamData();
  await pageLoaded();
  const key = viewer.reloadKey;
  await pushWatch({ id: 42, restart_count: 3, state: 'unreachable' });
  await act(async () => viewer.onFollowResume());
  await endStream();
  await streamData();
  await pushWatch({ id: 42, restart_count: 3, state: 'running' });
  assert.equal(viewer.reloadKey, key + 1);
});

test('a legacy discovery may not silently select a previous-only sidecar', async () => {
  optionsResponse = withRounds();
  optionsResponse.workers[0].restarts[1].containers.push('sidecar');
  await mount(modal({ restartCount: 3 }));
  assert.equal(
    container.querySelector('option[value="7:sidecar"]')?.textContent,
    undefined
  );
  await toggleHistory();
  assert.ok(container.querySelector('option[value="7:sidecar"]'));
});

test('a healthy main stream stays on the confirmed Worker when a background lineup is stale', async () => {
  optionsResponse = withRounds();
  await mount(modal({ workerId: 7, restartCount: 3 }));
  optionsResponse = optionsOn(9);
  await pushWatch({
    id: 42,
    worker_id: 9,
    restart_count: 3,
    state: 'starting'
  });
  assert.equal(viewer.params.worker_id, 9);
  const key = viewer.reloadKey;
  optionsResponse = optionsOn(7);
  await streamData();
  assert.equal(viewer.params.worker_id, 9);
  assert.equal(viewer.reloadKey, key);
});

test('a watch restart does not overwrite a selected sidecar with an incomplete list or a prior run', async () => {
  optionsResponse = withRounds();
  optionsResponse.workers[0].restarts[0].containers.push('sidecar');
  await mount(modal({ restartCount: 3 }));
  await select('7:sidecar');
  optionsResponse = withRounds(4);
  optionsResponse.workers[0].restarts[1].containers.push('sidecar');
  await pushWatch({ id: 42, restart_count: 4, state: 'starting' });
  assert.equal(viewer.params.container_name, 'sidecar');
  assert.equal(viewer.params.follow, true);
  assert.equal(viewer.params.restart_count, 4);
  assert.equal(container.querySelector('select')?.value, '7:sidecar');
  optionsResponse.workers[0].restarts[0].containers.push('sidecar');
  const key = viewer.reloadKey;
  await streamData();
  assert.equal(viewer.reloadKey, key);
  assert.equal(container.querySelector('select')?.value, '7:sidecar');
});

const offline = { status: 502, code: 'worker_unreachable', message: 'offline' };

test('Retry dispatches immediately even when RUNNING supersedes slow Worker discovery', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3, workerId: 7, status: 'starting' }));
  await failRequest(offline);
  const failed = viewer;
  const slow = defer();
  getOptions = () => slow.promise;
  await clickRetry();
  const firstSignal = optionCalls().at(-1)![1].signal;
  assert.equal(viewer.reloadKey, failed.reloadKey + 1);
  assert.deepEqual(viewer.params, failed.params);
  await act(async () => t.mock.timers.tick(32000));
  const refresh = defer();
  getOptions = () => refresh.promise;
  await pushWatch({ id: 42, state: 'running', worker_id: 7, restart_count: 3 });
  assert.equal(firstSignal.aborted, true);
  await act(async () => {
    slow.resolve(optionsOn(10));
    refresh.resolve(withRounds());
  });
  assert.equal(viewer.reloadKey, failed.reloadKey + 1);
  assert.equal(viewer.params.worker_id, 7);
  await act(async () => t.mock.timers.tick(28000));
  assert.match(container.textContent!, /logs.waitTimeout/);
});

test('repeated manual retries reject older failures, delayed options and callbacks after close', async () => {
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3, status: 'starting' }));
  const initial = viewer;
  const pending = defer();
  getOptions = () => pending.promise;
  await failRequest(offline);
  await clickRetry();
  const one = viewer;
  const firstSignal = optionCalls().at(-1)![1].signal;
  await failRequest(offline);
  const next = defer();
  getOptions = () => next.promise;
  await clickRetry();
  assert.equal(viewer.reloadKey, initial.reloadKey + 2);
  assert.equal(firstSignal.aborted, true);
  const secondSignal = optionCalls().at(-1)![1].signal;
  await act(async () => {
    pending.resolve(optionsOn(8));
    one.onRequestError(offline);
  });
  assert.equal(viewer.params.worker_id, 7);
  assert.match(container.textContent!, /logs.waiting/);
  await act(async () => root!.render(modal({ open: false })));
  assert.equal(secondSignal.aborted, true);
  await act(async () => next.resolve(optionsOn(9)));
  assert.equal(viewer, undefined);
});

test('missing initial options do not block retry and a late response pins only the recovered target', async () => {
  getOptions = async () => {
    throw Error('unavailable');
  };
  await mount(modal({ status: 'starting', restartCount: 3, workerId: 7 }));
  const initial = viewer;
  await failRequest(offline);
  const pending = defer();
  getOptions = () => pending.promise;
  await clickRetry();
  assert.equal(viewer.reloadKey, initial.reloadKey + 1);
  assert.deepEqual(viewer.params, { follow: true });
  await streamData();
  assert.equal(optionCalls().length, 2);
  await act(async () => pending.resolve(optionsOn(8)));
  assert.equal(viewer.params.worker_id, 8);
  assert.equal(viewer.params.restart_count, 3);
  assert.equal(optionCalls().length, 2);
  await toggleHistory();
  assert.equal(viewer.params.worker_id, 8);
  assert.equal(viewer.params.restart_count, 2);
});

test('background discovery noticing R4 before watch freezes R3 SMG until the new source exists', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  optionsResponse = withSMG(3);
  await mount(modal({ status: 'starting', restartCount: 3 }));
  await select('7:source:sglang_smg');
  const old = viewer;
  optionsResponse = withRounds(4);
  await pushWatch({ id: 42, state: 'running', restart_count: 3 });
  assert.equal(abortViewer.mock.callCount(), 1);
  assert.match(container.textContent!, /logs.waiting/);
  assert.equal(viewer.reloadKey, old.reloadKey);
  const count = optionCalls().length;
  await pushWatch({ id: 42, state: 'starting', restart_count: 4 });
  await act(async () => {
    old.onStreamData();
    old.onRequestError(offline);
  });
  assert.match(container.textContent!, /logs.waiting/);
  assert.equal(optionCalls().length, count);
  optionsResponse = withSMG(3);
  await act(async () => t.mock.timers.tick(1000));
  assert.equal(viewer.reloadKey, old.reloadKey);
  optionsResponse = withSMG(4);
  await act(async () => t.mock.timers.tick(2000));
  assert.equal(viewer.params.source, 'smg-4');
  assert.equal(viewer.reloadKey, old.reloadKey + 1);
  assert.equal(viewer.resetKey, old.resetKey);
});

test('switching away from a discovered missing SMG cancels its lookup without losing the new round', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  optionsResponse = withSMG(3);
  await mount(modal({ status: 'starting', restartCount: 3 }));
  await select('7:source:sglang_smg');
  optionsResponse = withRounds(4);
  await pushWatch({ id: 42, state: 'running', restart_count: 3 });
  const stale = defer();
  getOptions = () => stale.promise;
  await act(async () => t.mock.timers.tick(1000));
  const signal = optionCalls().at(-1)![1].signal;
  getOptions = async () => withRounds(4);
  await select('7:default');
  assert.equal(signal.aborted, true);
  const current = viewer;
  await act(async () => stale.resolve(withSMG(4)));
  assert.equal(viewer.params.source, undefined);
  assert.equal(viewer.params.restart_count, 4);
  assert.equal(viewer.reloadKey, current.reloadKey);
});

test('a discovered round with no SMG has bounded waits; manual retry does not replay the departed ID', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  optionsResponse = withSMG(3);
  await mount(modal({ status: 'starting', restartCount: 3 }));
  await select('7:source:sglang_smg');
  await streamData();
  const old = viewer;
  optionsResponse = withRounds(4);
  await pushWatch({ id: 42, state: 'running', restart_count: 3 });
  await act(async () => t.mock.timers.tick(60000));
  assert.match(container.textContent!, /logs.waitTimeout/);
  assert.equal(viewer.reloadKey, old.reloadKey);
  optionsResponse = withSMG(4);
  await clickRetry();
  assert.equal(viewer.params.source, 'smg-4');
});

test('returning to follow only clears a stream failure once visible rows arrive', async () => {
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3 }));
  await streamData();
  await failRequest(offline);
  await streamData();
  await pageLoaded();
  assert.match(container.textContent!, /logs.workerUnreachable/);
  await act(async () => viewer.onFollowResume());
  assert.match(container.textContent!, /logs.workerUnreachable/);
  await streamData();
  assert.equal(container.querySelector('[role=alert]')?.textContent, undefined);
  await endStream();
  await streamData();
  await pushWatch({ id: 42, restart_count: 3, state: 'unreachable' });
  const before = viewer.reloadKey;
  await pushWatch({ id: 42, restart_count: 3, state: 'running' });
  assert.equal(viewer.reloadKey, before + 1);
});

test('failed follow resume does not erase the newer error when stale data arrives', async () => {
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3 }));
  await streamData();
  await pageLoaded();
  await act(async () => viewer.onFollowResume());
  await failRequest(offline);
  await streamData();
  assert.match(container.textContent!, /logs.workerUnreachable/);
  const old = viewer;
  await toggleHistory();
  await act(async () => old.onFollowResume());
  await pushWatch({ id: 42, restart_count: 3, state: 'unreachable' });
  await pushWatch({ id: 42, restart_count: 3, state: 'running' });
  assert.equal(viewer.params.follow, false);
  assert.equal(viewer.params.restart_count, 2);
});

test('a true page remains paged on recovery, while an empty resumed snapshot reconnects', async () => {
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3 }));
  await streamData();
  const before = viewer.reloadKey;
  await failRequest(offline);
  await pageLoaded();
  await pushWatch({ id: 42, restart_count: 3, state: 'unreachable' });
  await pushWatch({ id: 42, restart_count: 3, state: 'running' });
  assert.equal(viewer.reloadKey, before);
  await pushWatch({ id: 42, restart_count: 3, state: 'unreachable' });
  await act(async () => viewer.onFollowResume());
  await endStream();
  await pushWatch({ id: 42, restart_count: 3, state: 'running' });
  assert.equal(viewer.reloadKey, before + 1);
});

test('closing during a missing source wait cancels the retry and late SMG callbacks', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  optionsResponse = withSMG(3);
  await mount(modal({ status: 'starting', restartCount: 3 }));
  await select('7:source:sglang_smg');
  const old = viewer;
  optionsResponse = withRounds(4);
  await pushWatch({ id: 42, state: 'running', restart_count: 3 });
  assert.match(container.textContent!, /logs.waiting/);
  const count = optionCalls().length;
  await act(async () => root!.render(modal({ open: false })));
  await act(async () => {
    old.onStreamEnd();
    old.onStreamData();
    old.onRequestError(offline);
    t.mock.timers.tick(61000);
  });
  assert.equal(optionCalls().length, count);
  assert.equal(viewer, undefined);
});

test('partial discovery on Retry does not downgrade a confirmed primary when only its peer responds', async () => {
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3, workerId: 7, status: 'starting' }));
  const before = viewer;
  await failRequest(offline);
  optionsResponse = {
    main_worker_id: 7,
    workers: [
      {
        worker_id: 7,
        name: 'main',
        restarts: [],
        error: 'offline',
        current_restart_count: null
      },
      optionsOn(9).workers[0]
    ]
  };
  await clickRetry();
  assert.equal(viewer.reloadKey, before.reloadKey + 1);
  assert.deepEqual(viewer.params, before.params);
  await pushWatch({ id: 42, state: 'running', worker_id: 7, restart_count: 3 });
  assert.equal(viewer.reloadKey, before.reloadKey + 1);
  assert.deepEqual(viewer.params, before.params);
});

const terminalWatch = (restart_count = 4) =>
  pushWatch({ id: 42, worker_id: 7, state: 'error', restart_count });

for (const legacy of [false, true]) {
  test(
    'ERROR immediately reads the new round once before the ' +
      (legacy ? 'legacy' : 'structured') +
      ' missing-log backoff fires',
    async (t) => {
      t.mock.timers.enable({ apis: ['setTimeout'] });
      optionsResponse = legacy ? response([]) : withRounds(3);
      await mount(modal({ restartCount: 3, workerId: 7 }));
      await streamData();
      const first = viewer;
      if (!legacy) optionsResponse = withRounds(4);
      await pushWatch({
        id: 42,
        worker_id: 7,
        restart_count: 4,
        state: 'starting'
      });
      const missing = viewer;
      await failRequest(
        legacy
          ? { status: 404, message: 'Requested round logs are unavailable' }
          : notReady
      );
      assert.match(container.textContent!, /logs.waiting/);
      await act(async () => t.mock.timers.tick(250));
      await terminalWatch();
      const finalRead = viewer;
      assert.equal(finalRead.reloadKey, missing.reloadKey + 1);
      assert.equal(finalRead.resetKey, first.resetKey);
      assert.deepEqual(finalRead.params, missing.params);
      assert.equal(finalRead.params.restart_count, legacy ? undefined : 4);
      assert.equal(viewerMounts.length, 1);
      assert.doesNotMatch(container.textContent!, /logs.emptySnapshot/);
      await act(async () => {
        missing.onStreamEnd();
        missing.onRequestError(notReady);
        missing.onStreamData();
      });
      await terminalWatch();
      await act(async () => t.mock.timers.tick(1000));
      assert.equal(viewer.reloadKey, finalRead.reloadKey);
      assert.match(container.textContent!, /logs.waiting/);
      await streamData();
      await endStream();
      await terminalWatch();
      await act(async () => t.mock.timers.tick(61000));
      assert.equal(viewer.reloadKey, finalRead.reloadKey);
      assert.equal(
        container.querySelector('[role=alert]')?.textContent,
        undefined
      );
    }
  );
}

test('an unresponsive request gets one final read without an intermediate STARTING event, empty only after EOF', async () => {
  optionsResponse = withRounds(4);
  await mount(modal({ restartCount: 4, status: 'running' }));
  const pending = viewer;
  await terminalWatch();
  const finalRead = viewer;
  assert.equal(finalRead.reloadKey, pending.reloadKey + 1);
  await act(async () => pending.onStreamEnd());
  await terminalWatch();
  assert.match(container.textContent!, /logs.waiting/);
  await endStream();
  assert.match(container.textContent!, /logs.emptySnapshot/);
  await terminalWatch();
  assert.equal(viewer.reloadKey, finalRead.reloadKey);
});

test('a successful empty EOF followed by a terminal detail or watch is not another failed request', async () => {
  optionsResponse = withRounds(4);
  await mount(modal({ restartCount: 4, status: 'starting' }));
  const empty = viewer;
  getInstance = async () => ({
    id: 42,
    worker_id: 7,
    restart_count: 4,
    state: 'error'
  });
  await endStream();
  await terminalWatch();
  assert.match(container.textContent!, /logs.emptySnapshot/);
  assert.equal(viewer.reloadKey, empty.reloadKey);
});

for (const [error, notice] of [
  [notReady, 'requestFailed'],
  [offline, 'workerUnreachable']
] as const) {
  test(
    'an unsuccessful final read reports ' + notice + ' until manual Retry',
    async (t) => {
      t.mock.timers.enable({ apis: ['setTimeout'] });
      optionsResponse = withRounds(4);
      await mount(modal({ restartCount: 4, status: 'running' }));
      await failRequest(notReady);
      await terminalWatch();
      const key = viewer.reloadKey;
      await failRequest(error);
      await terminalWatch();
      await act(async () => t.mock.timers.tick(61000));
      assert.equal(viewer.reloadKey, key);
      assert.ok(container.textContent?.includes('logs.' + notice));
      await clickRetry();
      assert.equal(viewer.reloadKey, key + 1);
      await streamData();
      await endStream();
      assert.equal(
        container.querySelector('[role=alert]')?.textContent,
        undefined
      );
    }
  );
}

test('a direct restart into ERROR preserves an explicit Worker, and switching to history cancels final-read callbacks', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  optionsResponse = withRounds(3);
  optionsResponse.workers.push(optionsOn(9, 3).workers[0]);
  await mount(modal({ restartCount: 3 }));
  await select('9:default');
  const peer = viewer;
  optionsResponse = withRounds(4);
  optionsResponse.workers.push(optionsOn(9, 4).workers[0]);
  await terminalWatch();
  await terminalWatch();
  assert.equal(viewer.reloadKey, peer.reloadKey + 1);
  assert.equal(viewer.params.worker_id, 9);
  assert.equal(viewer.params.restart_count, 4);
  const finalRead = viewer;
  await toggleHistory();
  const pinned = viewer;
  await act(async () => {
    finalRead.onStreamData();
    finalRead.onStreamEnd();
    finalRead.onRequestError(offline);
  });
  await terminalWatch(5);
  assert.equal(viewer.reloadKey, pinned.reloadKey);
  assert.equal(viewer.params.restart_count, 3);
  assert.equal(viewer.params.worker_id, 9);
  await act(async () => root!.render(modal({ open: false })));
  const count = calls.length;
  await act(async () => {
    pinned.onStreamEnd();
    finalRead.onStreamEnd();
    t.mock.timers.tick(61000);
  });
  assert.equal(calls.length, count);
});

test('a failed return to the live page clears its page and stream errors only after valid replacement rows', async () => {
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3 }));
  await streamData();
  await failRequest({ status: 504, code: 'worker_timeout' });
  await pageLoaded();
  assert.match(container.textContent!, /logs.workerTimeout/);
  await act(async () => viewer.onFollowResume());
  await pageFailure(offline);
  assert.match(container.textContent!, /logs.workerUnreachable/);
  await streamData();
  assert.match(container.textContent!, /logs.workerUnreachable/);
  await act(async () => viewer.onFollowResume());
  assert.match(container.textContent!, /logs.workerUnreachable/);
  await endStream();
  assert.match(container.textContent!, /logs.workerUnreachable/);
  await streamData();
  assert.match(container.textContent!, /logs.workerUnreachable/);
  await act(async () => viewer.onFollowResume());
  await streamData();
  assert.equal(container.querySelector('[role=alert]')?.textContent, undefined);
});

test('ordinary page failure is not cleared by unrelated output, stale resume or a new click', async () => {
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3 }));
  const stale = viewer;
  await streamData();
  optionsResponse = withRounds(4);
  await pushWatch({ id: 42, state: 'running', restart_count: 4 });
  await streamData();
  await pageFailure(offline);
  await streamData();
  await act(async () => {
    stale.onFollowResume();
    stale.onStreamData();
  });
  assert.match(container.textContent!, /logs.workerUnreachable/);
  await pageLoaded();
  assert.equal(container.querySelector('[role=alert]')?.textContent, undefined);
});

test('a selected sidecar waiting on startup reads its own final snapshot, not the primary default', async () => {
  optionsResponse = withRounds(4);
  optionsResponse.workers[0].restarts[0].containers.push('sidecar');
  await mount(modal({ restartCount: 4, status: 'starting', workerId: 7 }));
  await select('7:sidecar');
  await failRequest(notReady);
  const target = viewer;
  await terminalWatch();
  assert.equal(viewer.reloadKey, target.reloadKey + 1);
  assert.equal(viewer.params.container_name, 'sidecar');
  assert.deepEqual(viewer.params, target.params);
  await streamData();
  await terminalWatch();
  assert.equal(viewer.reloadKey, target.reloadKey + 1);
});

test('a confirmed empty historical snapshot replaces a page warning and does not affect a later follow', async () => {
  optionsResponse = withRounds(4);
  await mount(modal({ restartCount: 4 }));
  await streamData();
  await toggleHistory();
  const history = viewer;
  await pageFailure(offline);
  await act(async () => history.onEmptySnapshot());
  assert.match(container.textContent!, /logs.emptySnapshot/);
  assert.doesNotMatch(container.textContent!, /logs.workerUnreachable/);
  assert.equal(viewer.params, history.params);
  await toggleHistory();
  await streamData();
  await act(async () => history.onEmptySnapshot());
  assert.equal(container.querySelector('[role=alert]')?.textContent, undefined);
});

test('a failed page can recover its live tail without clearing the error before data', async () => {
  optionsResponse = withRounds();
  await mount(modal({ restartCount: 3 }));
  await streamData();
  const live = viewer;
  await act(async () => {
    live.onRequestError(offline, { phase: 'page' });
    live.onFollowResume();
  });
  assert.match(container.textContent!, /logs.workerUnreachable/);
  await streamData();
  assert.equal(container.querySelector('[role=alert]')?.textContent, undefined);
  assert.equal(viewer.reloadKey, live.reloadKey);
});
