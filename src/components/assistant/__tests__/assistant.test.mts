import { createStore, Provider } from 'jotai';
import { createJSONStorage } from 'jotai/utils';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test, type TestContext } from 'node:test';
import {
  act,
  cloneElement,
  forwardRef,
  Fragment,
  createElement as h,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode
} from 'react';
import assistantMessages from '../../../locales/en-US/assistant';
import benchmarkMessages from '../../../locales/en-US/benchmark';
import type {
  AssistantModel,
  AssistantModels,
  AssistantReply,
  AssistantStreamEvent,
  BenchmarkAction,
  ModelAction
} from '../api';

const noop = () => null;
const container = ({ children }: { children: ReactNode }) =>
  h('div', null, children);
const drawer = ({
  open,
  title,
  children,
  footer,
  mask,
  size,
  zIndex,
  keyboard
}: any) =>
  open
    ? h(
        'aside',
        {
          'data-mask': String(mask),
          'data-drawer-size': String(size),
          'data-z-index': zIndex,
          'data-keyboard': String(keyboard)
        },
        title,
        children,
        footer
      )
    : null;
const button = ({
  onClick,
  disabled,
  size,
  type,
  id,
  role,
  onMouseDown,
  'aria-selected': selected,
  children,
  'aria-label': label,
  'aria-pressed': pressed,
  'aria-haspopup': popup,
  'aria-expanded': expanded,
  'aria-controls': controls,
  'aria-describedby': description
}: any) =>
  h(
    'button',
    {
      onClick,
      onMouseDown,
      disabled,
      id,
      role,
      'aria-selected': selected,
      'data-button-size': size,
      'data-button-type': type,
      'aria-label': label,
      'aria-pressed': pressed,
      'aria-haspopup': popup,
      'aria-expanded': expanded,
      'aria-controls': controls,
      'aria-describedby': description
    },
    children ?? label
  );
let observedModel: any;
let observedInstances: any[];
let deletionStatus = 200;
let modelMissing = false;
let modelReplicas = 1;
let modelVersion: string | undefined;
let savedFingerprint: string | undefined;
let failSave = false;
let saveFailure: unknown;
let failResume = false;
let restartNoop = false;
let currentPD: Record<string, unknown> | undefined;
let pdCommittable = true;
const createContext = {
  expected_saved_revision: null,
  expected_running_revision: null,
  expected_target_revision: null
};
const rollbackContext = {
  expected_saved_revision: 2,
  expected_running_revision: 1,
  expected_target_revision: null
};
let canSeeOrgAdmin = true;
let canSeeAdmin = true;
let assistantUserId: number | undefined = 1;
let requestSignal: AbortSignal | undefined;
const modelFetch = mock.fn(
  async (
    id: number,
    options: {
      signal?: AbortSignal;
      skipErrorHandler?: boolean;
      timeout?: number;
    }
  ) => {
    requestSignal = options.signal;
    if (modelMissing) throw { isAxiosError: true, response: { status: 404 } };
    if (id === 7 && !options.timeout) {
      return {
        ...observedModel,
        ...modelDetail(),
        configuration_fingerprint:
          savedFingerprint ?? observedModel.configuration_fingerprint
      };
    }
    return observedModel;
  }
);
const modelDetail = () => ({
  id: 7,
  name: 'confirmed-model',
  replicas: modelReplicas,
  ready_replicas: modelReplicas,
  updated_at: modelVersion,
  source: 'huggingface',
  huggingface_repo_id: 'Qwen/Qwen3-0.6B',
  description: 'old',
  configuration_fingerprint: savedFingerprint,
  ...currentPD
});
const instanceFetch = mock.fn(async () => ({ items: observedInstances }));
mock.module('../../../pages/cluster-management/apis/index.ts', {
  namedExports: { CLUSTERS_API: '/clusters' }
});
mock.module('../../../pages/llmodels/components/view-logs-modal.tsx', {
  defaultExport: ({ url, onCancel }: any) =>
    h('button', { onClick: onCancel }, url)
});
const savedModel: AssistantModel = {
  source: 'deployment',
  model_id: 7,
  model: 'Qwen3-0.6B'
};
let assistantModels: AssistantModels;
let pendingModelList: Promise<AssistantModels> | undefined;
let failModelList: boolean;
const mentionResults = {
  deployments: [
    {
      id: 7,
      name: 'Deployed Qwen',
      state: 'running',
      ready_replicas: 1,
      replicas: 1
    }
  ],
  workers: [
    { id: 3, name: 'node-3', gpu_summary: '1x RTX 4090 · 21.4 GiB free' }
  ],
  catalog: [
    {
      id: 10,
      name: 'PaddleOCR',
      size: 3,
      categories: ['image'],
      capabilities: ['ocr'],
      fits_cluster: true
    },
    { id: 11, name: 'Qwen3', size: 8, categories: ['llm'], capabilities: [] }
  ]
};
const request = mock.fn(
  async (url: string, _options?: unknown): Promise<unknown> => {
    if (url === '/assistant/models') {
      if (failModelList) throw new Error('Model list unavailable');
      return pendingModelList ?? assistantModels;
    }
    if (url === '/assistant/mentions') {
      const { q } = (_options as { params: { q: string } }).params;
      return {
        deployments: mentionResults.deployments.filter(({ name }) =>
          name.toLowerCase().includes(q)
        ),
        workers: mentionResults.workers.filter(({ name }) => name.includes(q)),
        catalog: mentionResults.catalog.filter(({ name }) =>
          name.toLowerCase().includes(q)
        )
      };
    }
    if (url === '/assistant/test') return;
    if (url === '/model-evaluations')
      return { results: [{ compatible: true }] };
    if (url.startsWith('/clusters/')) return { name: 'Production' };
    if (url === '/models') return createResponse;
    if (url === '/benchmarks') return benchmarkResponse;
    if (url === '/models/7' && (_options as any)?.method === 'DELETE')
      return { status: deletionStatus };
    if (url === '/pd-deployments/resolve')
      return {
        status: pdCommittable ? 'satisfied' : 'mismatch',
        can_commit: pdCommittable,
        candidates: [],
        reasons: [],
        plan: {
          router: 'reviewed-router',
          mode: 'vllm-nixl',
          topology: 'epd',
          roles: {
            router: {
              backend: 'reviewed-router',
              launch_preview: ['--api-key', 'private-key']
            }
          }
        },
        preview_token: 'reviewed-token',
        commit_context: (_options as any).data.model_id
          ? rollbackContext
          : createContext
      };
    if (url === '/models/7/restart')
      return {
        spec_digest: 'restart-acknowledgement',
        phase: 'restarting',
        restarted: !restartNoop,
        deleted_instances: []
      };
    const write = _options as any;
    if (url === '/models/7' && write?.method === 'PUT') {
      if (Object.hasOwn(write.data, 'replicas')) {
        if (failResume) throw new Error('Resume rejected');
        modelReplicas = write.data.replicas;
      } else {
        if (failSave) throw saveFailure ?? new Error('Save rejected');
        if (modelVersion) modelVersion = 'after-save';
      }
    }
    if (write?.method === 'GET' && /^\/models\/\d+\/instances$/.test(url))
      return instanceFetch();
    if (write?.method === 'GET' && /^\/models\/\d+$/.test(url))
      return modelFetch(Number(url.split('/')[2]), write);
    if (url === '/models/7' || url.startsWith('/models/7/'))
      return modelDetail();
    throw new Error(`Unexpected URL: ${url}`);
  }
);

let openRequest: object | undefined;
const publishContext = mock.fn();
let currentPath = '/models/deployments/detail';
let context: ReturnType<
  typeof import('../page-context').useAssistantPageContext
>['context'] = {
  path: '/models/deployments/detail',
  model_id: 7
};
const image = 'data:image/png;base64,QQ==';
mock.module('../../full-markdown/index.tsx', {
  defaultExport: ({ content }: any) =>
    h('div', { 'data-markdown': true }, content)
});
mock.module('../../../pages/playground/components/upload-img.tsx', {
  defaultExport: ({ handleUpdateImgList }: any) => {
    const onClick = () => handleUpdateImgList([{ dataUrl: image }]);
    return h(
      Fragment,
      null,
      h('button', { onClick }, 'upload'),
      h('input', { type: 'file', onClick })
    );
  }
});
mock.module('@gpustack/core-ui/json-editor', {
  namedExports: {
    JsonEditor: ({ value, onChange }: any) =>
      h('textarea', {
        value,
        onInput: (event: any) => onChange(event.target.value),
        onChange: noop
      })
  }
});
const preloadYamlEditor = mock.fn();
mock.module('@gpustack/core-ui/yaml-editor', {
  namedExports: { preloadYamlEditor }
});
mock.module(new URL('../tool-activity.module.less', import.meta.url).href, {
  defaultExport: {}
});
mock.module(new URL('../action-card.module.less', import.meta.url).href, {
  defaultExport: {}
});
mock.module(new URL('../index.module.less', import.meta.url).href, {
  defaultExport: {}
});
mock.module(new URL('../welcome.module.less', import.meta.url).href, {
  defaultExport: {}
});
mock.module('@ant-design/icons', {
  namedExports: {
    CheckCircleFilled: noop,
    CloseCircleFilled: noop,
    ExclamationCircleFilled: noop,
    CheckCircleOutlined: (props: object) => h('span', props),
    CheckOutlined: () => h('span', { 'data-testid': 'selected-model-check' }),
    CloseCircleOutlined: (props: object) => h('span', props),
    ArrowRightOutlined: noop,
    BarChartOutlined: noop,
    BulbOutlined: noop,
    CloseOutlined: noop,
    ExclamationCircleOutlined: noop,
    ExportOutlined: noop,
    FileTextOutlined: noop,
    LinkOutlined: noop,
    PaperClipOutlined: noop,
    PictureOutlined: noop,
    MinusCircleOutlined: noop,
    PlusOutlined: noop,
    ReloadOutlined: noop,
    RightOutlined: noop,
    DownOutlined: noop,
    RobotOutlined: noop,
    RocketOutlined: noop,
    SearchOutlined: noop,
    SendOutlined: noop,
    SettingOutlined: noop,
    StopOutlined: noop,
    ThunderboltOutlined: noop
  }
});
type WatchConfig = {
  url: string;
  params?: { id: number };
  handler: (events: { type: number; data: any }[]) => void;
  beforeReconnect: () => Promise<void>;
};
const watches: (WatchConfig & { cancel: ReturnType<typeof mock.fn> })[] = [];
const initializeScroller = mock.fn();

mock.module('@gpustack/core-ui', {
  namedExports: {
    BaseSelect: ({ value, options, onChange, 'aria-label': label }: any) =>
      h(
        'select',
        {
          value: value ?? '',
          'aria-label': label,
          onChange: (event: any) => onChange(event.target.value)
        },
        h('option', { value: '' }),
        options
          .flatMap((option: any) => option.options ?? [option])
          .map(({ label, value }: any) =>
            h('option', { key: value, value }, label)
          )
      ),
    CollapsePanel: ({ items, activeKey, onChange }: any) =>
      h(
        Fragment,
        null,
        items.map((item: any) => {
          const open = activeKey?.includes(item.key) ?? false;
          return h(
            'details',
            { key: item.key, open },
            h(
              'summary',
              {
                onClick: (event: any) => {
                  event.preventDefault();
                  onChange?.(open ? [] : [item.key]);
                }
              },
              item.label
            ),
            open && item.children
          );
        })
      ),
    CopyButton: noop,
    IconFont: noop,
    PageSize: 100,
    OverlayScroller: container,
    HeaderLeft: container,
    StatusDot: ({ statusValue }: any) => h('span', null, statusValue?.text),
    TextAttribute: container,
    TemplateCard: ({ header, children, footer, onClick }: any) =>
      h(
        'div',
        { role: 'button', tabIndex: 0, onClick },
        header,
        children,
        footer
      ),
    useOverlayScroller: () => ({ initialize: initializeScroller }),
    useChunkRequest: () => ({
      setChunkRequest: (config: WatchConfig) => {
        const cancel = mock.fn();
        watches.push({ ...config, cancel });
        return { current: { cancel } };
      }
    }),
    useBodyScroll: () => ({
      saveScrollHeight: noop,
      restoreScrollHeight: noop
    }),
    GSDrawer: drawer
  }
});
mock.module('../../../pages/profile/components/setting-row.tsx', {
  namedExports: {
    SettingRow: ({ children, extra }: any) =>
      h('section', null, children, extra),
    SettingDivider: noop
  }
});
const interactionMessages = Object.fromEntries(
  Object.entries({
    ...((assistantMessages as any).default ?? assistantMessages),
    ...((benchmarkMessages as any).default ?? benchmarkMessages)
  }).filter(
    ([id]) =>
      id.startsWith('assistant.tools.') ||
      id.startsWith('assistant.activity.') ||
      id.startsWith('assistant.questions.') ||
      id.startsWith('assistant.notice.') ||
      id === 'assistant.emptyReply' ||
      id.startsWith('assistant.benchmark.') ||
      id.startsWith('benchmark.form.') ||
      id === 'benchmark.table.best.unit.concurrency' ||
      id.startsWith('assistant.mention.prompt.') ||
      id === 'assistant.progress.readyCount' ||
      id === 'assistant.logSource'
  )
);
let locale = 'zh-CN';
let messages = interactionMessages;
const navigate = mock.fn();
mock.module('@umijs/max', {
  namedExports: {
    request,
    useModel: () => ({
      initialState: { currentUser: { id: assistantUserId } }
    }),
    useIntl: () => ({
      locale,
      formatNumber: (value: number) => String(value),
      formatList: (values: string[]) => values.join('、'),
      messages,
      formatMessage: (
        { id }: { id: string },
        values?: Record<string, number>
      ) =>
        (messages[id] ?? id)
          .replace(
            /\{count, plural, one \{([^{}]+)\} other \{([^{}]+)\}\}/g,
            (_, one, other) =>
              (values?.count === 1 ? one : other).replace(
                '#',
                String(values?.count)
              )
          )
          .replace(/\{(\w+)\}/g, (match, key) =>
            values?.[key] == null ? match : String(values[key])
          )
    }),
    useLocation: () => ({
      pathname: currentPath,
      key: currentPath,
      search:
        currentPath === '/assistant'
          ? window.location.hash.slice('#/assistant'.length)
          : '?id=7'
    }),
    useAccess: () => ({ canSeeOrgAdmin, canSeeAdmin }),
    useNavigate: () => navigate,
    Link: ({ to, onClick, children }: any) =>
      h('a', { href: to, onClick }, children)
  }
});
mock.module('antd', {
  namedExports: {
    Button: button,
    Drawer: (props: any) => drawer(props),
    theme: { useToken: () => ({ token: { marginXS: 8 } }) },
    Tooltip: ({ children }: any) => children,
    Image: ({ src }: any) => h('img', { src }),
    Tag: ({ children, closable, onClose }: any) =>
      h(
        'span',
        null,
        children,
        closable &&
          h('button', { 'aria-label': 'remove tag', onClick: onClose })
      ),
    Card: ({ title, extra, children }: any) =>
      h('article', null, h('header', null, title, extra), children),
    Row: ({ children }: any) => h('div', { 'data-grid': true }, children),
    Col: ({ children }: any) => h('div', { 'data-grid-cell': true }, children),
    Descriptions: Object.assign(container, {
      Item: ({ label, children }: any) => h('div', null, label, children)
    }),
    Flex: forwardRef<HTMLDivElement, { children?: ReactNode; role?: string }>(
      (
        {
          component = 'div',
          children,
          id,
          role,
          onScroll,
          'aria-label': label,
          'data-status': status
        }: any,
        ref
      ) =>
        h(
          component,
          {
            ref,
            'data-status': status,
            id,
            role,
            'aria-label': label,
            onScroll,
            'data-chat-scroll': onScroll ? true : undefined
          },
          children
        )
    ),
    Input: Object.assign(
      ({ type, value, onChange, 'aria-label': label }: any) =>
        h('input', {
          type,
          value,
          'aria-label': label,
          onInput: onChange,
          onChange: noop
        }),
      {
        TextArea: forwardRef(
          (
            {
              value,
              disabled,
              onChange,
              onPressEnter,
              onKeyDown,
              onFocus,
              onBlur,
              onPaste,
              'aria-label': label,
              'aria-activedescendant': active,
              'aria-controls': controls
            }: any,
            ref
          ) => {
            const area = useRef<HTMLTextAreaElement>(null);
            useImperativeHandle(
              ref,
              () => ({
                focus: (options?: { cursor?: string }) => {
                  const input = area.current;
                  input?.focus();
                  if (input && options?.cursor === 'end') {
                    const end = input.value.length;
                    input.setSelectionRange(end, end);
                  }
                },
                resizableTextArea: { textArea: area.current }
              }),
              []
            );
            return h('textarea', {
              ref: area,
              value,
              disabled,
              onFocus,
              onBlur,
              onPaste,
              'aria-label': label,
              'aria-activedescendant': active,
              'aria-controls': controls,
              onInput: onChange,
              onChange: noop,
              onKeyDown: (event) => {
                if (event.key === 'Enter') onPressEnter?.(event);
                onKeyDown?.(event);
              }
            });
          }
        )
      }
    ),
    InputNumber: ({
      value,
      onInput,
      disabled,
      'aria-label': label,
      'aria-invalid': invalid
    }: any) =>
      h('input', {
        value: value ?? '',
        disabled,
        'aria-label': label,
        'aria-invalid': invalid,
        onInput: (event: any) => onInput(event.target.value),
        onChange: noop
      }),
    Popover: ({ open, onOpenChange, content, children }: any) =>
      h(
        Fragment,
        null,
        onOpenChange
          ? cloneElement(children, {
              onClick: () => {
                if (content) onOpenChange(!open);
              }
            })
          : children,
        open && content
      ),
    Dropdown: ({ menu, children }: any) => {
      const [open, setOpen] = useState(false);
      return h(
        Fragment,
        null,
        h(children.type, { ...children.props, onClick: () => setOpen(!open) }),
        open &&
          h(
            'div',
            { role: 'menu' },
            menu.items.map((item: any) =>
              h(
                'button',
                {
                  key: item.key,
                  'data-menu-key': item.key,
                  disabled: item.disabled,
                  'aria-pressed': menu.selectedKeys?.includes(item.key),
                  onClick: () => {
                    menu.onClick({ key: item.key });
                    setOpen(false);
                  }
                },
                item.label
              )
            )
          )
      );
    },
    Modal: ({
      open,
      title,
      children,
      onOk,
      onCancel,
      okText,
      cancelText,
      okButtonProps
    }: any) =>
      open
        ? h(
            'section',
            { role: 'dialog' },
            title,
            children,
            h(button, { onClick: onCancel }, cancelText || 'Cancel'),
            h(
              button,
              { onClick: onOk, disabled: okButtonProps?.disabled },
              okText || 'OK'
            )
          )
        : null,
    Spin: () => h('span', { 'data-spin': true }),
    Typography: {
      Text: ({ id, children, role, code }: any) =>
        h(code ? 'code' : 'span', { id, role }, children)
    },
    Alert: ({ type, title, description, action }: any) =>
      h(
        'div',
        { role: type === 'error' ? 'alert' : 'status', 'data-type': type },
        title,
        description,
        action
      )
  }
});

const dockObservers = new Map<Element, () => void>();
class TestResizeObserver {
  private element?: Element;

  constructor(private callback: () => void) {}

  observe(element: Element) {
    this.element = element;
    dockObservers.set(element, this.callback);
  }

  disconnect() {
    if (this.element) dockObservers.delete(this.element);
  }
}

const dom = new JSDOM('<div id="root"></div>', {
  url: 'http://localhost/',
  pretendToBeVisual: true
});
Object.defineProperties(dom.window, {
  innerWidth: { configurable: true, value: 1440 },
  ResizeObserver: { configurable: true, value: TestResizeObserver }
});
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
mock.module('@gpustack/core-ui/utils', {
  namedExports: {
    nsKey: (key: string) => `gpustack:${key}`,
    nsLocal: {
      get: (key: string) => window.localStorage.getItem(key),
      set: (key: string, value: string) =>
        window.localStorage.setItem(key, value)
    },
    nsLocalJSONStorage: createJSONStorage(() => window.localStorage),
    nsSession: { get: (key: string) => window.sessionStorage.getItem(key) }
  }
});
const { createRoot } = await import('react-dom/client');
const { default: AssistantShell } = await import('../assistant-shell');
const chatRequests: { data: any; signal?: AbortSignal }[] = [];
const encode = (type: string, data: unknown) =>
  new TextEncoder().encode(`data: ${JSON.stringify({ type, data })}\n\n`);
let startStream:
  | ((controller: ReadableStreamDefaultController<Uint8Array>) => void)
  | undefined;
const streamFetch = mock.method(globalThis, 'fetch', async (url, init) => {
  assert.equal(url, '/v2/assistant/chat/stream');
  chatRequests.push({
    data: JSON.parse(init?.body as string),
    signal: init?.signal ?? undefined
  });
  const response = chatResponse;
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      startStream?.(controller);
      init?.signal?.addEventListener(
        'abort',
        () => {
          cancelled = true;
          controller.error(new Error('Aborted'));
        },
        { once: true }
      );
      response.then(
        (reply) => {
          if (cancelled) return;
          controller.enqueue(encode('done', reply));
          controller.close();
        },
        (error) => {
          if (cancelled) return;
          controller.enqueue(
            encode('error', error.response?.data?.message ?? error.message)
          );
          controller.close();
        }
      );
    },
    cancel() {
      cancelled = true;
    }
  });
  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream' }
  });
});
after(() => streamFetch.mock.restore());
after(() => dom.window.close());

const { useAssistantScope } = await import('../page-context.ts');
mock.module('../page-context.ts', {
  namedExports: {
    useAssistantScope,
    usePublishAssistantContext: publishContext,
    useAssistantPageContext: () => ({
      context,
      openRequest,
      clearExcerpt: noop
    })
  }
});
mock.module('../../../request.extensions.ts', {
  namedExports: {
    getTenantHeaders: () => {
      const org = window.localStorage.getItem('currentOrganizationId');
      return org ? { 'X-GPUStack-Organization': org } : {};
    }
  }
});
const { default: Assistant } = await import('../index.tsx');
const { consumeHandoff, openAssistantTab, newConversationId } =
  await import('../handoff.ts');

const { completeTimeline, updateTimeline } = await import('../timeline');
const {
  DEFAULT_TOOL_ROUNDS,
  MAX_TOOL_ROUNDS,
  createAssistantBenchmark,
  isToolRounds,
  pickDefaultAssistantModel,
  sendAssistantChat
} = await import('../api.ts');
const { describeDeployment, operationChanged } =
  await import('../deployment-observation.ts');
const { restartSavedModel } = await import('../model-action.ts');
const { default: ModelActionCard } = await import('../model-action-card.tsx');
const { nsLocal } = await import('@gpustack/core-ui/utils');
const scope = JSON.stringify([1, null]);
const { subscribeModelChanges } =
  await import('../../../pages/llmodels/model-changes.ts');

const question = '帮我部署 Qwen 模型';
const payload = {
  name: 'qwen',
  cluster_id: 3,
  source: 'huggingface',
  huggingface_repo_id: 'Qwen/Qwen3-0.6B',
  backend: 'vLLM',
  backend_parameters: ['--max-model-len=2048']
};
const reply: AssistantReply = {
  message: '建议用 vLLM 部署。<script>unsafe()</script>',
  actions: [
    {
      type: 'deploy_model',
      title: '部署 Qwen',
      description: '使用现有集群',
      payload
    },
    { type: 'other_action', title: '未知操作', description: '', payload } as any
  ],
  sources: [{ name: 'GPU 资源', summary: '1 张可用 GPU' }]
};
let chatResponse: Promise<AssistantReply>;
let createResponse: Promise<{ id: number }>;
const benchmarkAction: BenchmarkAction = {
  type: 'create_benchmark',
  title: 'Proposed benchmark',
  description: 'Run a small benchmark.',
  model_id: 7,
  model_name: 'qwen',
  payload: {
    name: 'qwen-test',
    cluster_id: 3,
    model_id: 7,
    model_instance_name: null,
    target_mode: 'route',
    profile: 'Custom',
    dataset_name: 'Random',
    dataset_input_tokens: 512,
    dataset_output_tokens: 128,
    request_rate: 4,
    total_requests: 20,
    description: 'Baseline run',
    route_name: 'qwen'
  }
};
const benchmarkReply: AssistantReply = {
  message: 'Review this benchmark proposal.',
  actions: [benchmarkAction],
  sources: []
};
const createdBenchmark = { id: 51, name: 'Qwen / baseline & smoke' };
let benchmarkResponse: Promise<typeof createdBenchmark>;

const mount = async (
  t: TestContext,
  storedRounds?: number | null,
  model: AssistantModel | null = savedModel,
  openOnMount = true
) => {
  dom.window.localStorage.clear();
  if (model) nsLocal.set('assistantModels', JSON.stringify({ [scope]: model }));
  if (storedRounds !== undefined) {
    nsLocal.set(
      'assistantToolRounds',
      JSON.stringify({ [scope]: storedRounds })
    );
  }
  context = { path: '/models/deployments/detail', model_id: 7 };
  request.mock.resetCalls();
  preloadYamlEditor.mock.resetCalls();
  initializeScroller.mock.resetCalls();
  navigate.mock.resetCalls();
  chatRequests.length = 0;
  startStream = undefined;
  modelFetch.mock.resetCalls();
  instanceFetch.mock.resetCalls();
  observedModel = { replicas: 1, ready_replicas: 0 };
  observedInstances = [];
  deletionStatus = 200;
  modelMissing = false;
  modelReplicas = 1;
  modelVersion = undefined;
  savedFingerprint = 'a'.repeat(64);
  failSave = false;
  saveFailure = undefined;
  failResume = false;
  restartNoop = false;
  currentPD = undefined;
  pdCommittable = true;
  failModelList = false;
  pendingModelList = undefined;
  assistantModels = {
    deployments: [savedModel],
    providers: [
      {
        id: 2,
        name: 'Example Cloud',
        models: ['External-Qwen', 'External-GPT']
      },
      { id: 3, name: 'Another Cloud', models: ['External-GPT'] }
    ]
  };
  canSeeOrgAdmin = true;
  canSeeAdmin = true;
  assistantUserId = 1;
  chatResponse = Promise.resolve(reply);
  createResponse = Promise.resolve({ id: 42 });
  benchmarkResponse = Promise.resolve(createdBenchmark);
  const root = createRoot(document.getElementById('root')!);
  const actionContainer = document.createElement('span');
  document.body.appendChild(actionContainer);
  const store = createStore();
  const render = (children: ReactNode) =>
    root.render(h(Provider, { store }, children));
  const renderAssistant = (target: HTMLElement | null = actionContainer) =>
    render(h(Assistant, { actionContainer: target }));
  t.after(async () => {
    await act(async () => root.unmount());
    actionContainer.remove();
  });
  await act(async () => renderAssistant());
  if (openOnMount) await act(async () => findButton('assistant.title').click());
  return { render, renderAssistant, actionContainer };
};

const findButton = (text: string) => {
  const button = Array.from(document.querySelectorAll('button')).find(
    (button) =>
      button.textContent === text || button.getAttribute('aria-label') === text
  );
  assert.ok(button, `Button ${text} should be visible`);
  return button;
};
const enterText = async (
  input: HTMLInputElement | HTMLTextAreaElement,
  text: string
) =>
  act(async () => {
    input.value = text;
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  });
const composer = () =>
  document.querySelector<HTMLTextAreaElement>(
    'textarea[aria-label="assistant.prompt"]'
  )!;
const submitQuestion = async () => {
  await enterText(composer(), question);
  await act(async () => findButton('assistant.send').click());
};
const expandInstanceDetails = async () => {
  const summary = [
    ...document.querySelectorAll('article details > summary')
  ].find((node) => node.textContent === 'assistant.progress.instances');
  assert.ok(summary);
  await act(async () => (summary as HTMLElement).click());
};
const callsTo = (url: string) =>
  url === '/assistant/chat'
    ? chatRequests
    : request.mock.calls
        .filter((call) => call.arguments[0] === url)
        .map((call) => call.arguments[1]);

test('shows the assistant model, submits Chinese text with page context, and renders the reply and sources', async (t) => {
  await mount(t);
  const pendingReply = Promise.withResolvers<AssistantReply>();
  chatResponse = pendingReply.promise;
  assert.match(document.body.textContent!, /Qwen3-0\.6B/);
  await submitQuestion();
  assert.equal(
    document.querySelector('[role="status"]')?.textContent,
    'assistant.waiting'
  );
  const [chat] = callsTo('/assistant/chat') as any[];
  assert.match(
    chat.data.conversation_id,
    /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
  );
  assert.deepEqual(chat.data, {
    conversation_id: chat.data.conversation_id,
    messages: [{ role: 'user', content: question }],
    context: { path: '/models/deployments/detail', model_id: 7 },
    max_tool_rounds: 30,
    context_messages: 10,
    selection: savedModel,
    mode: 'auto',
    locale: 'zh-CN'
  });

  await act(async () => pendingReply.resolve(reply));
  assert.ok(document.body.textContent!.includes(reply.message));
  assert.equal(document.querySelector('script'), null);
  assert.match(document.body.textContent!, /GPU 资源 · 1 张可用 GPU/);
  assert.doesNotMatch(document.body.textContent!, /未知操作/);
  assert.match(
    document.body.textContent!,
    /Production · #3 · vLLM.*assistant\.action\.rawConfig/
  );
  assert.equal(callsTo('/models').length, 0);
});

test('keeps only the active Playground tab and selected model names in page context', async () => {
  const { default: usePlaygroundAssistantContext } =
    await import('../../../pages/playground/hooks/use-assistant-context');
  currentPath = '/playground/text-to-image';
  try {
    const name = 'Long model ' + 'x'.repeat(160);
    usePlaygroundAssistantContext('text-to-image', 'compare', [
      '',
      name,
      name,
      'other'
    ]);
    const joined = (name + ', other').slice(0, 160);
    assert.deepEqual(publishContext.mock.calls.at(-1)?.arguments[0], {
      resource: 'playground',
      name: joined,
      tab: 'compare',
      selected: joined
    });
    usePlaygroundAssistantContext('text-to-image', 'images', [
      'model',
      'model'
    ]);
    assert.deepEqual(publishContext.mock.calls.at(-1)?.arguments[0], {
      resource: 'playground',
      name: 'model',
      tab: 'images'
    });
    usePlaygroundAssistantContext('text-to-image', 'images', []);
    assert.equal(publishContext.mock.calls.at(-1)?.arguments[0], undefined);
    usePlaygroundAssistantContext(
      'text-to-image',
      'images',
      'hidden tab',
      false
    );
    assert.equal(publishContext.mock.calls.at(-1)?.arguments[0], undefined);
    currentPath = '/playground/speech';
    usePlaygroundAssistantContext('text-to-image', 'images', 'cached route');
    assert.equal(publishContext.mock.calls.at(-1)?.arguments[0], undefined);
  } finally {
    currentPath = '/models/deployments/detail';
  }
});

for (const page of [
  {
    path: '/models/benchmark/detail',
    resource: 'benchmark',
    resource_id: 51,
    name: 'Baseline throughput',
    tab: 'summary'
  },
  {
    path: '/playground/chat',
    resource: 'playground',
    name: 'Qwen, Mistral',
    selected: 'Qwen, Mistral',
    tab: 'compare'
  }
] as const) {
  test(`shows and dismisses the ${page.resource} context pill`, async (t) => {
    const { renderAssistant } = await mount(t);
    context = page;
    await act(async () => renderAssistant());
    const close = findButton('remove tag');
    assert.equal(
      close.parentElement?.textContent,
      `${page.name} · ${page.tab}`
    );
    await act(async () => close.click());
    assert.equal(document.querySelector('[aria-label="remove tag"]'), null);
    await submitQuestion();
    assert.deepEqual(chatRequests.at(-1)?.data.context, { path: page.path });
  });
}

test('shows the full proposal once and preserves unrelated card descriptions', async (t) => {
  await mount(t);
  const message =
    '选型依据：支持长上下文。\n\n显存预计 12 GiB。\n\n注意：模型尚未下载。';
  chatResponse = Promise.resolve({
    ...reply,
    message,
    actions: [
      {
        type: 'deploy_model',
        title: '部署 Qwen',
        description: `使用现有集群\n\n${message}`,
        payload
      },
      {
        type: 'deploy_model',
        title: '其他部署',
        description: '使用其他集群\n保留原有配置',
        payload
      }
    ]
  });
  await submitQuestion();
  assert.equal(document.body.textContent!.split(message).length - 1, 1);
  const [matchingCard, otherCard] = document.querySelectorAll('article');
  assert.match(matchingCard.textContent!, /使用现有集群/);
  assert.ok(!matchingCard.textContent!.includes(message));
  assert.ok(otherCard.textContent!.includes('使用其他集群\n保留原有配置'));
});

test('keeps a failed chat prompt available for retry and shows the error', async (t) => {
  await mount(t);
  const pendingReply = Promise.withResolvers<AssistantReply>();
  chatResponse = pendingReply.promise;
  await submitQuestion();
  await act(async () =>
    pendingReply.reject({
      isAxiosError: true,
      response: { data: { message: '助手暂不可用' } }
    })
  );
  assert.equal(
    document.querySelector('[role="alert"]')?.textContent,
    '助手暂不可用assistant.composer.retry'
  );
  assert.ok(!chatBody().textContent!.includes(emptyHint));
  assert.equal(composer().value, question);
  assert.equal(callsTo('/assistant/chat').length, 1);
  assert.equal(callsTo('/models').length, 0);
});

test('creates one deployment after confirmation and links to its real detail route', async (t) => {
  await mount(t);
  const versionedPayload = { ...payload, backend_version: '0.33.0' };
  chatResponse = Promise.resolve({
    ...reply,
    actions: [
      {
        ...reply.actions[0],
        payload: versionedPayload,
        placement_preview: {
          requested_replicas: 1,
          placeable_replicas: 1,
          instances: [
            {
              workers: [
                {
                  worker_name: 'node-a',
                  gpu_indexes: [0, 2],
                  gpu_type: 'cuda'
                },
                { worker_name: 'node-b', gpu_indexes: [1, 3], gpu_type: 'cuda' }
              ],
              vram: 60 * 1024 ** 3,
              parallelism: { tp: 2, pp: 2, dp: 1 }
            }
          ]
        }
      }
    ]
  });
  await submitQuestion();
  assert.equal(callsTo('/models').length, 0);
  assert.match(
    document.body.textContent!,
    /Qwen\/Qwen3-0\.6B.*#3.*vLLM 0\.33\.0[\s\S]*--max-model-len=2048/
  );
  assert.match(
    document.querySelector('article header')?.textContent ?? '',
    /assistant.action.pending/
  );
  assert.doesNotMatch(
    document.querySelector('article')?.textContent ?? '',
    /models\.form\.roles\./
  );
  assert.match(
    document.body.textContent!,
    /node-a.*0, 2.*node-b.*1, 3.*TP 2.*PP 2.*DP 1.*60 GiB/
  );
  const pendingCreate = Promise.withResolvers<{ id: number }>();
  createResponse = pendingCreate.promise;
  await act(async () => {
    const confirm = findButton('assistant.deploy.confirm');
    confirm.click();
    confirm.click();
  });
  assert.deepEqual(callsTo('/models'), [
    {
      method: 'POST',
      data: versionedPayload,
      skipErrorHandler: true,
      headers: { 'X-GPUStack-Source': 'assistant' }
    }
  ]);
  await act(async () => pendingCreate.resolve({ id: 42 }));
  assert.equal(
    document.querySelector('a[href*="id=42"]')?.getAttribute('href'),
    '/models/deployments/detail?id=42'
  );
  assert.equal(
    document.querySelector('a[href*="id=42"]')?.textContent,
    'assistant.deploy.view'
  );
  assert.ok(
    ![...document.querySelectorAll('button')].some(
      (button) => button.textContent === 'assistant.deploy.confirm'
    )
  );
  assert.equal(callsTo('/models').length, 1);
});

test('keeps the PD deployment summary, parameters, impact, raw configuration and confirmation in order', async (t) => {
  await mount(t);
  chatResponse = Promise.resolve({
    ...reply,
    actions: [
      {
        ...reply.actions[0],
        payload: {
          ...payload,
          disaggregation: { mode: 'custom' },
          gpu_type_selector: { type: 'inherited-pool' },
          roles: [
            {
              name: 'decode',
              replicas: 2,
              gpu_type_selector: { type: 'a100-pool' }
            },
            {
              name: 'prefill',
              replicas: 1,
              gpu_selector: {
                label_selector: { pool: 'fast' },
                gpus_per_replica: 2
              }
            },
            {
              name: 'router',
              replicas: 1,
              resources: { cpu: 1 },
              env: { ROUTER_TOKEN: 'masked-fixture' }
            },
            {
              name: 'kv-conductor',
              resources: { cpu: 3, memory: 2 * 1024 ** 3 }
            }
          ]
        }
      }
    ]
  });
  await submitQuestion();
  const card = document.querySelector('article')!;
  const cells = card.querySelectorAll('[data-grid-cell]');
  assert.equal(cells.length, 4);
  assert.match(
    cells[0].textContent!,
    /models.form.roles.router.*models.form.roles.resources.cpu 1/
  );
  assert.match(
    cells[1].textContent!,
    /models.form.roles.prefill.*models.form.gpuCount 2.*pool=fast/
  );
  assert.match(
    cells[2].textContent!,
    /models.form.roles.decode.*models.form.replicas 2.*a100-pool/
  );
  const conductor = [...cells].find((cell) =>
    cell.textContent?.includes('models.form.roles.resources.cpu 3')
  );
  assert.match(
    conductor?.textContent ?? '',
    /models.form.roles.resources.memory 2/
  );
  assert.doesNotMatch(conductor!.textContent!, /inherited-pool/);
  const impact = card.querySelector('[data-type="info"]')!;
  const parameter = [...card.querySelectorAll('code')].find(
    (code) => code.textContent === '--max-model-len=2048'
  )!;
  const raw = card.querySelector('details')!;
  assert.ok(
    impact.compareDocumentPosition(parameter) &
      dom.window.Node.DOCUMENT_POSITION_FOLLOWING
  );
  assert.ok(
    parameter.compareDocumentPosition(raw) &
      dom.window.Node.DOCUMENT_POSITION_FOLLOWING
  );
  assert.equal(raw.open, false);
  assert.equal(raw.querySelector('details'), null);
  await act(async () => raw.querySelector('summary')!.click());
  assert.equal(raw.open, true);
  assert.match(raw.querySelector('textarea')!.value, /ROUTER_TOKEN.*••••••/);
  assert.doesNotMatch(card.textContent!, /masked-fixture/);
  const buttons = card.querySelectorAll('footer button');
  assert.equal(buttons.length, 3);
  assert.ok(
    [...buttons].every(
      (button) => button.getAttribute('data-button-size') !== 'large'
    )
  );
  assert.equal(buttons[2].getAttribute('data-button-type'), 'primary');
  assert.equal(callsTo('/models').length, 0);
});

test('shows a deployment error and only retries after another confirmation', async (t) => {
  await mount(t);
  await submitQuestion();
  const pendingCreate = Promise.withResolvers<{ id: number }>();
  createResponse = pendingCreate.promise;
  await act(async () => findButton('assistant.deploy.confirm').click());
  await act(async () =>
    pendingCreate.reject({
      isAxiosError: true,
      response: { data: { detail: [{ msg: '集群资源不足' }] } }
    })
  );
  assert.equal(
    document.querySelector('[role="alert"]')?.textContent,
    '集群资源不足'
  );
  assert.equal(callsTo('/models').length, 1);
  createResponse = Promise.resolve({ id: 42 });
  await act(async () => findButton('assistant.deploy.confirm').click());
  assert.equal(callsTo('/models').length, 2);
  assert.equal(document.querySelector('[role="alert"]'), null);
});

test('preserves a benchmark proposal from SSE and posts its full payload', async (t) => {
  await mount(t);
  chatResponse = Promise.resolve(benchmarkReply);
  const result = await sendAssistantChat(
    [{ role: 'user', content: 'Benchmark qwen' }],
    context,
    savedModel,
    20,
    10,
    new AbortController().signal,
    noop
  );
  assert.deepEqual(result.actions, [benchmarkAction]);
  const [action] = result.actions;
  assert.equal(action.type, 'create_benchmark');
  assert.deepEqual(
    await createAssistantBenchmark(action.payload),
    createdBenchmark
  );
  assert.deepEqual(callsTo('/benchmarks'), [
    {
      method: 'POST',
      data: benchmarkAction.payload,
      skipErrorHandler: true,
      headers: { 'X-GPUStack-Source': 'assistant' }
    }
  ]);
});

test('shows the auto-tune search, budget and SLO before benchmark confirmation', async (t) => {
  await mount(t);
  const payload = {
    name: 'qwen-latency',
    target_mode: 'model_instance',
    model_instance_name: 'qwen-router',
    profile: 'Meet Latency SLO',
    auto_tune: true,
    load_type: 'concurrency',
    lower_bound: 2,
    upper_bound: 256,
    max_points: 11,
    max_total_seconds: 1200,
    slo_avg_ttft_ms: 450,
    slo_avg_tpot_ms: 42,
    dataset_name: 'Random',
    dataset_input_tokens: 128,
    dataset_output_tokens: 96
  };
  chatResponse = Promise.resolve({
    ...benchmarkReply,
    actions: [{ ...benchmarkAction, payload }]
  });
  await submitQuestion();
  const proposal = document.querySelector('article')?.textContent ?? '';
  assert.match(proposal, /Meet Latency SLO.*Instance \(engine\).*qwen-router/);
  assert.match(proposal, /Auto-tune.*Search Range · Concurrency.*2–256/);
  assert.match(proposal, /Max Test Points11.*Max Total Duration \(s\)1200/);
  assert.match(proposal, /Avg TTFT ≤ \(ms\)450.*Avg TPOT ≤ \(ms\)42/);
  assert.match(proposal, /Random \(128 in \/ 96 out\)/);
  assert.doesNotMatch(proposal, /req\/s/);
  assert.equal(callsTo('/benchmarks').length, 0);
  await act(async () => findButton('Create benchmark').click());
  assert.deepEqual(callsTo('/benchmarks'), [
    {
      method: 'POST',
      data: payload,
      skipErrorHandler: true,
      headers: { 'X-GPUStack-Source': 'assistant' }
    }
  ]);
});

test('shows the rate axis and ShareGPT output cap for an automatic benchmark', async (t) => {
  await mount(t);
  chatResponse = Promise.resolve({
    ...benchmarkReply,
    actions: [
      {
        ...benchmarkAction,
        payload: {
          name: 'qwen-peak',
          profile: 'Max Throughput',
          auto_tune: true,
          load_type: 'fixed_rate',
          lower_bound: 4,
          upper_bound: 512,
          dataset_name: 'ShareGPT',
          dataset_output_tokens: 96
        }
      }
    ]
  });
  await submitQuestion();
  const proposal = document.querySelector('article')?.textContent ?? '';
  assert.match(proposal, /Search Range · Request Rate \(req\/s\)4–512/);
  assert.match(proposal, /ShareGPT \(≤ 96 out\)/);
  assert.doesNotMatch(proposal, /Avg TTFT|Avg TPOT/);
});

test('shows the fixed concurrency and its unit before benchmark confirmation', async (t) => {
  await mount(t);
  chatResponse = Promise.resolve({
    ...benchmarkReply,
    actions: [
      {
        ...benchmarkAction,
        payload: {
          ...benchmarkAction.payload,
          auto_tune: false,
          load_type: 'concurrency',
          request_rate: 4
        }
      }
    ]
  });
  await submitQuestion();
  const proposal = document.querySelector('article')?.textContent ?? '';
  assert.match(proposal, /Concurrency4 conc\./);
  assert.doesNotMatch(proposal, /Request rate|req\/s/);
});

test('confirms a benchmark only once, shows its detail link and includes the submitted receipt', async (t) => {
  await mount(t);
  chatResponse = Promise.resolve(benchmarkReply);
  await submitQuestion();
  const proposal = document.querySelector('article')?.textContent ?? '';
  assert.match(
    proposal,
    /qwen#7.*qwen-test.*Custom.*Route \(deployment\).*qwen/
  );
  assert.match(
    proposal,
    /Request rate4 req\/s.*20 requests.*Random \(512 in \/ 128 out\).*Baseline run/
  );
  assert.equal(callsTo('/benchmarks').length, 0);

  const pendingBenchmark = Promise.withResolvers<typeof createdBenchmark>();
  benchmarkResponse = pendingBenchmark.promise;
  await act(async () => {
    const confirm = findButton('Create benchmark');
    confirm.click();
    confirm.click();
    findButton('assistant.action.cancel').click();
  });
  assert.equal(callsTo('/benchmarks').length, 1);
  assert.ok(findButton('assistant.action.cancel').disabled);
  assert.equal(document.querySelector('[data-type="success"]'), null);

  await act(async () => pendingBenchmark.resolve(createdBenchmark));
  assert.match(document.body.textContent!, /Benchmark created/);
  assert.match(document.body.textContent!, /check progress and results/);
  const link = document.querySelector('a[href^="/models/benchmark/detail"]');
  assert.equal(link?.textContent, 'View benchmark');
  assert.equal(
    link.getAttribute('href'),
    '/models/benchmark/detail?id=51&name=Qwen%20%2F%20baseline%20%26%20smoke'
  );
  assert.ok(
    ![...document.querySelectorAll('button')].some(
      (button) => button.textContent === 'Create benchmark'
    )
  );
  await submitQuestion();
  assert.deepEqual(
    chatRequests
      .at(-1)
      ?.data.messages.flatMap(({ receipt }: { receipt?: unknown }) =>
        receipt ? [receipt] : []
      ),
    [{ model_id: 7, operation: 'create_benchmark', state: 'submitted' }]
  );
});

test('cancels a benchmark without posting and includes the cancelled receipt', async (t) => {
  await mount(t);
  chatResponse = Promise.resolve(benchmarkReply);
  await submitQuestion();
  await act(async () => findButton('assistant.action.cancel').click());
  assert.equal(callsTo('/benchmarks').length, 0);
  assert.equal(
    document.querySelector('article header [role="status"]')?.textContent,
    'assistant.action.cancelled'
  );
  assert.ok(
    ![...document.querySelectorAll('button')].some(
      (button) => button.textContent === 'Create benchmark'
    )
  );
  await submitQuestion();
  assert.deepEqual(chatRequests.at(-1)?.data.messages[2].receipt, {
    model_id: 7,
    operation: 'create_benchmark',
    state: 'cancelled'
  });
});

test('shows a benchmark request error and retries on confirmation', async (t) => {
  await mount(t);
  chatResponse = Promise.resolve(benchmarkReply);
  await submitQuestion();
  const pendingBenchmark = Promise.withResolvers<typeof createdBenchmark>();
  benchmarkResponse = pendingBenchmark.promise;
  await act(async () => findButton('Create benchmark').click());
  await act(async () =>
    pendingBenchmark.reject({
      isAxiosError: true,
      response: { data: { message: 'Target is unavailable' } }
    })
  );
  assert.equal(
    document.querySelector('[role="alert"]')?.textContent,
    'Target is unavailable'
  );
  assert.equal(callsTo('/benchmarks').length, 1);
  benchmarkResponse = Promise.resolve(createdBenchmark);
  await act(async () => findButton('Create benchmark').click());
  assert.equal(callsTo('/benchmarks').length, 2);
  assert.equal(document.querySelector('[role="alert"]'), null);
});

test('shows the benchmark proposal without write actions to non-admin users', async (t) => {
  await mount(t);
  canSeeOrgAdmin = false;
  chatResponse = Promise.resolve(benchmarkReply);
  await submitQuestion();
  assert.match(
    document.querySelector('article')?.textContent ?? '',
    /qwen-test/
  );
  assert.ok(
    ![...document.querySelectorAll('button')].some((button) =>
      ['Create benchmark', 'assistant.action.cancel'].includes(
        button.textContent ?? ''
      )
    )
  );
  assert.equal(callsTo('/benchmarks').length, 0);
});

const openComposerPicker = async () => {
  const trigger = document.querySelector<HTMLButtonElement>(
    'button[aria-haspopup="dialog"]'
  );
  assert.ok(trigger);
  await act(async () => trigger.click());
  return trigger;
};

const welcomeScenes = ['deploy', 'troubleshoot', 'optimize', 'resources'];
const welcomeText = (scene: string, kind: string) =>
  `assistant.welcome.${scene}.${kind}`;
const welcomeCard = (scene: string) => {
  const card = [
    ...document.querySelectorAll<HTMLElement>('[role="button"]')
  ].find((item) => item.textContent?.includes(welcomeText(scene, 'title')));
  assert.ok(card, `Welcome scene ${scene} should be visible`);
  return card;
};
const chatBody = () => document.querySelector('[data-chat-scroll]')!;
const modelPickerTrigger = () =>
  document.querySelector('button[aria-haspopup="dialog"]');
const storedSelection = () =>
  JSON.parse(dom.window.localStorage.getItem('assistantModels') ?? '{}')[scope];

test('chooses the first deployment, then the first model from the first non-empty provider', () => {
  const providers = [
    { id: 1, name: 'Empty', models: [] },
    { id: 2, name: 'Example Cloud', models: ['External-Qwen', 'External-GPT'] },
    { id: 3, name: 'Another Cloud', models: ['External-GPT'] }
  ];
  const deployments = [savedModel, { ...savedModel, model_id: 8 }];
  assert.deepEqual(
    pickDefaultAssistantModel({ deployments, providers }),
    savedModel
  );
  assert.deepEqual(pickDefaultAssistantModel({ deployments: [], providers }), {
    source: 'provider',
    provider_id: 2,
    model: 'External-Qwen'
  });
  assert.equal(
    pickDefaultAssistantModel({ deployments: [], providers: [] }),
    undefined
  );
});

test('loads a default only on open and persists it for the composer and welcome screen', async (t) => {
  await mount(t, undefined, null, false);
  assert.equal(callsTo('/assistant/models').length, 0);
  const pending = Promise.withResolvers<AssistantModels>();
  pendingModelList = pending.promise;
  await act(async () => findButton('assistant.title').click());
  assert.equal(callsTo('/assistant/models').length, 1);
  assert.ok(chatBody().querySelector('[data-spin]'));
  assert.doesNotMatch(chatBody().textContent!, /assistant.onboarding.title/);
  assert.doesNotMatch(chatBody().textContent!, /assistant\.welcome\.title/);
  await submitQuestion();
  const input = composer();
  await act(async () => {
    const enter = new dom.window.KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true
    });
    assert.equal(input.dispatchEvent(enter), false);
    findButton('upload').click();
  });
  assert.equal(findButton('assistant.send').disabled, true);
  assert.equal(chatRequests.length, 0);
  assert.equal(callsTo('/assistant/config').length, 0);

  await act(async () => pending.resolve(assistantModels));
  assert.deepEqual(storedSelection(), savedModel);
  assert.equal(modelPickerTrigger()?.textContent, savedModel.model);
  assert.equal(chatBody().querySelector('[data-spin]'), null);
  assert.doesNotMatch(chatBody().textContent!, /assistant.onboarding.title/);
  for (const scene of welcomeScenes)
    assert.equal(welcomeCard(scene).tabIndex, 0);
  await act(async () => findButton('assistant.send').click());
  assert.deepEqual(chatRequests[0].data.selection, savedModel);
});

test('validates a saved selection on open and keeps it when available', async (t) => {
  const model = {
    source: 'provider',
    provider_id: 3,
    model: 'External-GPT'
  } as const;
  await mount(t, undefined, model);
  assert.equal(callsTo('/assistant/models').length, 1);
  assert.equal(modelPickerTrigger()?.textContent, model.model);
  assert.equal(chatBody().querySelector('[data-spin]'), null);
  assert.deepEqual(storedSelection(), model);
});

test('blocks a deleted saved deployment and preserves the draft until reselected', async (t) => {
  await mount(t, undefined, savedModel, false);
  assistantModels = { deployments: [], providers: assistantModels.providers };
  const pending = Promise.withResolvers<AssistantModels>();
  pendingModelList = pending.promise;
  await act(async () => findButton('assistant.title').click());
  await submitQuestion();
  assert.equal(chatRequests.length, 0);

  await act(async () => pending.resolve(assistantModels));
  assert.equal(modelPickerTrigger()?.textContent, 'assistant.settings.choose');
  assert.match(document.body.textContent!, /assistant.settings.unavailable/);
  assert.deepEqual(storedSelection(), savedModel);
  await act(async () => findButton('assistant.send').click());
  assert.equal(chatRequests.length, 0);
  assert.equal(composer().value, question);

  pendingModelList = undefined;
  await openComposerPicker();
  await act(async () => findButton('External-Qwen').click());
  const replacement = {
    source: 'provider',
    provider_id: 2,
    model: 'External-Qwen'
  };
  assert.deepEqual(storedSelection(), replacement);
  assert.equal(composer().value, question);
  await act(async () => findButton('assistant.send').click());
  assert.deepEqual(chatRequests[0].data.selection, replacement);
});

test('invalidates a provider model on picker refresh even when another provider offers the same name', async (t) => {
  const model = {
    source: 'provider',
    provider_id: 3,
    model: 'External-GPT'
  } as const;
  await mount(t, undefined, model);
  assert.equal(modelPickerTrigger()?.textContent, model.model);
  assistantModels = {
    ...assistantModels,
    providers: assistantModels.providers.filter((provider) => provider.id !== 3)
  };
  await openComposerPicker();
  assert.equal(modelPickerTrigger()?.textContent, 'assistant.settings.choose');
  assert.equal(findButton(model.model).getAttribute('aria-pressed'), 'false');
  assert.deepEqual(storedSelection(), model);
  await submitQuestion();
  assert.equal(chatRequests.length, 0);
});

test('keeps a manual choice when an older model list resolves after a refresh', async (t) => {
  await mount(t, undefined, null, false);
  const pending = Promise.withResolvers<AssistantModels>();
  pendingModelList = pending.promise;
  await act(async () => findButton('assistant.title').click());
  const [firstRequest] = callsTo('/assistant/models') as {
    signal: AbortSignal;
  }[];
  pendingModelList = undefined;
  const trigger = await openComposerPicker();
  assert.ok(firstRequest.signal.aborted);
  await act(async () => {
    findButton('External-Qwen').click();
    pending.resolve(assistantModels);
  });
  assert.equal(trigger.textContent, 'External-Qwen');
  assert.deepEqual(storedSelection(), {
    source: 'provider',
    provider_id: 2,
    model: 'External-Qwen'
  });
});

test('preloads the configuration editor on open before models or cards arrive', async (t) => {
  const root = await mount(t, undefined, null, false);
  assert.equal(preloadYamlEditor.mock.callCount(), 0);
  const pending = Promise.withResolvers<AssistantModels>();
  pendingModelList = pending.promise;
  await act(async () => findButton('assistant.title').click());
  assert.equal(preloadYamlEditor.mock.callCount(), 1);
  await act(async () => pending.resolve(assistantModels));
  await act(async () => root.renderAssistant());
  await submitQuestion();
  assert.equal(preloadYamlEditor.mock.callCount(), 1);
});

test('skips the configuration editor for read-only assistants', async (t) => {
  const root = await mount(t, undefined, null, false);
  canSeeOrgAdmin = false;
  await act(async () => root.renderAssistant());
  await act(async () => findButton('assistant.title').click());
  assert.equal(preloadYamlEditor.mock.callCount(), 0);
});

test('aborts a stale default request on close and rechecks on open', async (t) => {
  await mount(t, undefined, null, false);
  const pending = Promise.withResolvers<AssistantModels>();
  pendingModelList = pending.promise;
  await act(async () => findButton('assistant.title').click());
  const [request] = callsTo('/assistant/models') as { signal: AbortSignal }[];
  await act(async () => findButton('assistant.close').click());
  assert.ok(request.signal.aborted);
  await act(async () => pending.resolve(assistantModels));
  assert.equal(storedSelection(), undefined);
  assert.equal(callsTo('/assistant/models').length, 1);
  pendingModelList = undefined;
  assistantModels = { deployments: [], providers: assistantModels.providers };
  await act(async () => findButton('assistant.title').click());
  assert.equal(callsTo('/assistant/models').length, 2);
  assert.equal(modelPickerTrigger()?.textContent, 'External-Qwen');
});

test('aborts the default request on scope change', async (t) => {
  const { renderAssistant } = await mount(t, undefined, null, false);
  const pending = Promise.withResolvers<AssistantModels>();
  pendingModelList = pending.promise;
  await act(async () => findButton('assistant.title').click());
  const [request] = callsTo('/assistant/models') as { signal: AbortSignal }[];
  assistantUserId = 2;
  await act(async () => renderAssistant());
  assert.equal(document.querySelector('aside'), null);
  assert.equal(callsTo('/assistant/models').length, 1);
  assert.ok(request.signal.aborted);
  await act(async () => pending.resolve(assistantModels));
  assert.equal(storedSelection(), undefined);
});

test('guides admins to model management when the list is empty and rechecks on return', async (t) => {
  await mount(t, undefined, null, false);
  assistantModels = { deployments: [], providers: [] };
  for (const [cta, path] of [
    ['deployModel', '/models/deployments'],
    ['addProvider', '/gateway/providers']
  ]) {
    await act(async () => findButton('assistant.title').click());
    assert.match(chatBody().textContent!, /assistant.onboarding.title/);
    assert.match(chatBody().textContent!, /assistant.onboarding.manage/);
    assert.doesNotMatch(chatBody().textContent!, /assistant\.welcome\.title/);
    assert.equal(
      findButton('assistant.onboarding.deployModel').dataset.buttonType,
      'primary'
    );
    await act(async () => findButton(`assistant.onboarding.${cta}`).click());
    assert.deepEqual(navigate.mock.calls.at(-1)?.arguments, [path]);
    assert.equal(document.querySelector('aside'), null);
  }
  assistantModels = { deployments: [savedModel], providers: [] };
  await act(async () => findButton('assistant.title').click());
  assert.equal(callsTo('/assistant/models').length, 3);
  assert.equal(modelPickerTrigger()?.textContent, savedModel.model);
});

test('asks non-admins to contact an administrator when the list is empty', async (t) => {
  const { renderAssistant } = await mount(t, undefined, null, false);
  canSeeOrgAdmin = false;
  assistantModels = { deployments: [], providers: [] };
  await act(async () => renderAssistant());
  await act(async () => findButton('assistant.title').click());
  assert.match(chatBody().textContent!, /assistant.onboarding.contactAdmin/);
  assert.doesNotMatch(
    chatBody().textContent!,
    /onboarding\.(deployModel|addProvider)/
  );
  assert.equal(chatBody().querySelector('a'), null);
});

test('shows a retryable load failure until an empty response is confirmed', async (t) => {
  await mount(t, undefined, null, false);
  failModelList = true;
  await act(async () => findButton('assistant.title').click());
  assert.match(
    chatBody().querySelector('[role="alert"]')!.textContent!,
    /assistant.settings.loadFailed/
  );
  assert.doesNotMatch(chatBody().textContent!, /assistant.onboarding.title/);
  failModelList = false;
  assistantModels = { deployments: [], providers: [] };
  await act(async () => findButton('assistant.composer.retry').click());
  assert.equal(callsTo('/assistant/models').length, 2);
  assert.equal(chatBody().querySelector('[role="alert"]'), null);
  assert.match(chatBody().textContent!, /assistant.onboarding.title/);
});

test('links the send button to the model requirement when a conversation already exists', async (t) => {
  await mount(t);
  await submitQuestion();
  assert.equal(chatRequests.length, 1);
  assistantModels = { deployments: [], providers: [] };
  await act(async () => {
    dom.window.localStorage.removeItem('assistantModels');
    dom.window.dispatchEvent(
      new dom.window.StorageEvent('storage', {
        key: 'assistantModels',
        storageArea: dom.window.localStorage
      })
    );
  });

  const send = findButton('assistant.send');
  assert.equal(send.disabled, true);
  const description = document.getElementById(
    send.getAttribute('aria-describedby') ?? ''
  );
  assert.equal(description?.textContent, 'assistant.composer.required');
  assert.doesNotMatch(document.body.textContent!, /assistant.onboarding.title/);
});

test('searches grouped models and keeps the draft and assistant settings in sync', async (t) => {
  await mount(t);
  const selection: AssistantModel = {
    source: 'provider',
    provider_id: 2,
    model: 'External-Qwen'
  };
  const draft = composer();
  await enterText(draft, question);
  const trigger = await openComposerPicker();
  const panel = document.querySelector('[role="dialog"]')!;
  assert.match(panel.textContent!, /assistant.composer.deployments/);
  assert.match(panel.textContent!, /assistant.composer.providers/);
  const selectedButton = panel.querySelector('button[aria-pressed=true]');
  assert.equal(selectedButton?.textContent, savedModel.model);
  assert.ok(
    selectedButton?.querySelector('[data-testid="selected-model-check"]')
  );

  const search = panel.querySelector('input')!;
  await enterText(search, '  eXamPle CLOUD  ');
  assert.match(
    panel.textContent!,
    /Example Cloud.*External-Qwen.*External-GPT/
  );
  assert.doesNotMatch(panel.textContent!, /Another Cloud|Qwen3-0.6B/);
  await enterText(search, 'external-qwen');
  assert.match(panel.textContent!, /Example Cloud.*External-Qwen/);
  assert.doesNotMatch(panel.textContent!, /External-GPT/);
  await enterText(search, 'unknown');
  assert.match(panel.textContent!, /assistant.composer.noMatches/);
  assert.equal(panel.querySelector('a'), null);
  await enterText(search, 'external-qwen');
  await act(async () => findButton('External-Qwen').click());

  assert.equal(document.querySelector('[role="dialog"]'), null);
  assert.match(trigger.textContent!, /External-Qwen/);
  assert.equal(draft.value, question);
  assert.deepEqual(
    JSON.parse(dom.window.localStorage.getItem('assistantModels')!)[scope],
    selection
  );
  await act(async () => findButton('assistant.settings.title').click());
  const model = document.querySelector<HTMLSelectElement>(
    'select[aria-label="assistant.settings.model"]'
  )!;
  assert.equal(model.value, JSON.stringify(['provider', 2, 'External-Qwen']));
  await act(async () => findButton('assistant.settings.test').click());
  assert.deepEqual(callsTo('/assistant/test'), [
    {
      method: 'POST',
      data: selection,
      signal: (callsTo('/assistant/test')[0] as any).signal,
      skipErrorHandler: true
    }
  ]);
  const rounds = document.querySelector<HTMLInputElement>(
    'input[aria-label="assistant.settings.rounds"]'
  )!;
  const messages = document.querySelector<HTMLInputElement>(
    'input[aria-label="assistant.settings.contextMessages"]'
  )!;
  assert.equal(rounds.value, '30');
  assert.equal(messages.value, '10');
  for (const invalid of ['', '0', '1.5']) {
    await enterText(rounds, invalid);
    assert.equal(findButton('common.button.save').disabled, true);
  }
  await enterText(rounds, '40');
  await enterText(messages, '101');
  assert.equal(findButton('common.button.save').disabled, true);
  await enterText(messages, '12');
  await act(async () => findButton('common.button.cancel').click());
  await act(async () => findButton('assistant.send').click());
  assert.deepEqual(chatRequests[0].data.selection, selection);
  assert.equal(chatRequests[0].data.max_tool_rounds, 30);
  assert.equal(chatRequests[0].data.context_messages, 10);

  const newModel: AssistantModel = {
    source: 'provider',
    provider_id: 4,
    model: 'New Model'
  };
  assistantModels = {
    ...assistantModels,
    providers: [
      ...assistantModels.providers,
      {
        id: newModel.provider_id,
        name: 'New Provider',
        models: [newModel.model]
      }
    ]
  };
  await act(async () => findButton('assistant.settings.title').click());
  const modelEdit = document.querySelector<HTMLSelectElement>(
    'select[aria-label="assistant.settings.model"]'
  )!;
  await act(async () => {
    modelEdit.value = JSON.stringify(['provider', 4, newModel.model]);
    modelEdit.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  });
  const roundEdit = document.querySelector<HTMLInputElement>(
    'input[aria-label="assistant.settings.rounds"]'
  )!;
  await enterText(roundEdit, '40');
  await act(async () => findButton('common.button.save').click());
  assert.equal(trigger.textContent, newModel.model);
  await submitQuestion();
  assert.deepEqual(chatRequests[1].data.selection, newModel);
  assert.equal(chatRequests[1].data.max_tool_rounds, 40);
  assert.ok(document.querySelector('aside'));
});

test('retries a failed model list and links to model management when the tenant has no models', async (t) => {
  await mount(t, undefined, savedModel, false);
  failModelList = true;
  await act(async () => findButton('assistant.title').click());
  await openComposerPicker();
  const panel = document.querySelector('[role="dialog"]')!;
  assert.match(
    panel.querySelector('[role="alert"]')?.textContent ?? '',
    /assistant.settings.loadFailed/
  );
  assert.equal(callsTo('/assistant/models').length, 2);
  assert.deepEqual(storedSelection(), savedModel);
  assert.doesNotMatch(
    document.body.textContent!,
    /assistant.settings.unavailable/
  );

  failModelList = false;
  assistantModels = { deployments: [], providers: [] };
  await act(async () => findButton('assistant.composer.retry').click());
  assert.equal(callsTo('/assistant/models').length, 3);
  assert.match(panel.textContent!, /assistant.composer.noModels/);
  assert.deepEqual(
    Array.from(panel.querySelectorAll('a'), (link) =>
      link.getAttribute('href')
    ),
    ['/models/deployments', '/gateway/providers']
  );
});

const focusComposer = async () => {
  await act(async () =>
    composer().dispatchEvent(
      new dom.window.FocusEvent('focusin', { bubbles: true })
    )
  );
};
const composerKey = (key: string, options: KeyboardEventInit = {}) =>
  act(async () =>
    composer().dispatchEvent(
      new dom.window.KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
        ...options
      })
    )
  );
const chooseCommand = async (value: string) => {
  await focusComposer();
  await enterText(composer(), value);
  await composerKey('Enter');
};

const assertNoModeTag = () =>
  assert.doesNotMatch(document.body.textContent!, /assistant.composer.mode ·/);

test('opens slash mentions at the caret and ignores paths, URLs and division', async (t) => {
  await mount(t);
  await focusComposer();
  for (const literal of ['Qwen/Qwen3', '10/2', 'GB/s', 'https://', '/var/']) {
    await enterText(composer(), literal);
    assert.equal(document.querySelector('[role="listbox"]'), null, literal);
  }
  const draft = '帮我部署 /ocr 并检查显存';
  await act(async () => {
    const input = composer();
    input.value = draft;
    input.setSelectionRange(draft.indexOf(' 并'), draft.indexOf(' 并'));
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  });
  assert.ok(document.querySelector('[role="listbox"]'));
  await act(async () => new Promise((resolve) => setTimeout(resolve, 170)));
  assert.equal(
    (callsTo('/assistant/mentions').at(-1) as { params: { q: string } }).params
      .q,
    'ocr'
  );
  await composerKey('Enter');
  assert.equal(composer().value, '帮我部署  并检查显存');
  assert.equal(composer().selectionStart, '帮我部署 '.length);
  assert.ok(draftMention('catalog', 'PaddleOCR'));
  await act(async () => findButton('assistant.send').click());
  assert.equal(
    chatRequests[0].data.messages.at(-1).content,
    '帮我部署  并检查显存'
  );

  await enterText(composer(), '/var');
  assert.ok(document.querySelector('[role="listbox"]'));
  await enterText(composer(), '/var/');
  assert.equal(document.querySelector('[role="listbox"]'), null);
});

const slashMenu = () => document.querySelector('[role="listbox"]');
const menuOption = (key: string) =>
  slashMenu()!.querySelector<HTMLButtonElement>('[id$="-' + key + '"]')!;

for (const [lang, image, file, link] of [
  ['en-US', 'screenshot', 'documents', 'address'],
  ['zh-CN', '截图', '文档', '网址'],
  ['ja-JP', 'スクリーンショット', '文書', 'アドレス'],
  ['ru-RU', 'скриншот', 'документ', 'адрес'],
  ['tr-TR', 'resim', 'belge', 'BAĞLANTI']
]) {
  test(`filters slash commands with ${lang} keywords and technical terms`, async (t) => {
    const { default: translations } = await import(
      `../../../locales/${lang}/assistant.ts`
    );
    const dictionary = translations.default ?? translations;
    locale = lang;
    messages = Object.fromEntries(
      Object.entries(dictionary).filter(([id]) =>
        id.startsWith('assistant.command.')
      )
    );
    t.after(() => {
      locale = 'zh-CN';
      messages = interactionMessages;
    });
    await mount(t);
    await focusComposer();
    for (const [command, ...terms] of [
      ['image', image, 'PNG', 'gif'],
      ['file', file, 'logs', 'JSON', 'yaml', 'csv', 'txt'],
      ['link', link, 'URL']
    ]) {
      for (const term of [command, ...terms]) {
        await enterText(composer(), '/' + term);
        assert.ok(menuOption(command), term);
      }
    }
    await enterText(
      composer(),
      lang === 'zh-CN' ? '/スクリーンショット' : '/截图'
    );
    assert.ok(!menuOption('image'));
  });
}

const draftMention = (kind: string, name: string) =>
  [...document.querySelectorAll('button[aria-label="remove tag"]')].find(
    (button) =>
      button.parentElement?.textContent ===
      'assistant.mention.kind.' + kind + ' · ' + name
  );
const pickMention = async (key: string) => {
  await focusComposer();
  await enterText(composer(), '/');
  await act(async () => menuOption(key).click());
};

test('groups resources and attachments and supports arrows, Escape and IME', async (t) => {
  await mount(t);
  await focusComposer();
  await enterText(composer(), '/');
  assert.deepEqual(
    [...slashMenu()!.querySelectorAll('[role="group"]')].map((group) =>
      group.getAttribute('aria-label')
    ),
    [
      'assistant.mention.deployments',
      'assistant.mention.workers',
      'assistant.mention.catalog',
      'assistant.command.attachments'
    ]
  );
  assert.equal(slashMenu()!.querySelectorAll('[role="option"]').length, 7);
  assert.match(slashMenu()!.textContent!, /running · 1\/1/);
  assert.match(slashMenu()!.textContent!, /21\.4 GiB free/);
  assert.match(slashMenu()!.textContent!, /assistant.mention.fits/);
  assert.doesNotMatch(
    slashMenu()!.textContent!,
    /assistant.mode\.|assistant.composer.mode/
  );
  await composerKey('ArrowDown');
  assert.match(composer().getAttribute('aria-activedescendant')!, /-worker-3$/);
  await composerKey('Enter', { isComposing: true });
  assert.equal(composer().value, '/');
  await composerKey('ArrowUp');
  assert.match(
    composer().getAttribute('aria-activedescendant')!,
    /-deployment-7$/
  );
  await composerKey('Escape');
  assert.equal(slashMenu(), null);
  await composerKey('Enter', { shiftKey: true });
  assert.equal(chatRequests.length, 0);
  await composerKey('Enter');
  assert.equal(chatRequests[0].data.messages.at(-1).content, '/');
});

test('sends catalog and worker mentions alone, clears them for the turn and restores a failed draft', async (t) => {
  await mount(t);
  await pickMention('catalog-10');
  await pickMention('worker-3');
  await enterText(composer(), '/');
  assert.equal(menuOption('catalog-10'), null);
  await composerKey('Escape');
  await enterText(composer(), '');
  const pending = Promise.withResolvers<AssistantReply>();
  chatResponse = pending.promise;
  assert.equal(findButton('assistant.send').disabled, false);
  await act(async () => findButton('assistant.send').click());
  const [sent] = chatRequests;
  assert.deepEqual(sent.data.mentions, [
    { kind: 'catalog', id: 10, name: 'PaddleOCR' },
    { kind: 'worker', id: 3, name: 'node-3' }
  ]);
  assert.equal(sent.data.mode, 'auto');
  assert.equal(sent.data.messages.at(-1).content, 'Deploy PaddleOCR on node-3');
  assert.equal(draftMention('catalog', 'PaddleOCR'), undefined);
  assert.match(
    document.body.textContent!,
    /assistant.mention.kind.catalog · PaddleOCR/
  );
  await act(async () => pending.reject(new Error('disconnected')));
  assert.equal(composer().value, '');
  assert.ok(draftMention('catalog', 'PaddleOCR'));
  assert.ok(draftMention('worker', 'node-3'));

  chatResponse = Promise.resolve(reply);
  await act(async () => findButton('assistant.composer.retry').click());
  assert.deepEqual(chatRequests[1].data.mentions, sent.data.mentions);
  assert.equal(draftMention('worker', 'node-3'), undefined);
  await submitQuestion();
  assert.equal(chatRequests[2].data.mentions, undefined);
});

test('uses the explicit mention for matching page context and caps the draft at three', async (t) => {
  await mount(t);
  context = {
    path: '/models/deployments/detail',
    resource: 'model',
    resource_id: 7,
    name: 'Page Qwen'
  };
  await enterText(composer(), 'draft');
  assert.match(document.body.textContent!, /Page Qwen/);
  await pickMention('deployment-7');
  assert.doesNotMatch(document.body.textContent!, /Page Qwen/);
  assert.ok(draftMention('deployment', 'Deployed Qwen'));
  await pickMention('worker-3');
  await pickMention('catalog-10');
  await enterText(composer(), '/');
  assert.equal(menuOption('catalog-11'), null);
  assert.match(slashMenu()!.textContent!, /assistant.mention.limit/);
  await composerKey('Escape');
  await enterText(composer(), '  检查  ');
  await act(async () => findButton('assistant.send').click());
  assert.deepEqual(chatRequests[0].data.context, {
    path: '/models/deployments/detail'
  });
  assert.equal(chatRequests[0].data.mentions.length, 3);
  assert.equal(chatRequests[0].data.messages.at(-1).content, '  检查  ');
});

test('keeps next-turn mentions when a pending request finishes', async (t) => {
  await mount(t);
  const pending = Promise.withResolvers<AssistantReply>();
  chatResponse = pending.promise;
  await submitQuestion();
  await pickMention('deployment-7');
  assert.equal(chatRequests.length, 1);
  assert.equal(chatRequests[0].data.mentions, undefined);
  await act(async () => pending.resolve(reply));
  await act(async () => findButton('assistant.send').click());
  assert.equal(chatRequests[1].data.mentions[0].id, 7);
});

const pickTextFile = async (name: string, bytes: Uint8Array) => {
  const input = document.querySelector<HTMLInputElement>(
    'input[aria-label="assistant.command.file"]'
  )!;
  Object.defineProperty(input, 'files', {
    configurable: true,
    value: [{ name, size: bytes.length, arrayBuffer: async () => bytes.buffer }]
  });
  await act(async () =>
    input.dispatchEvent(new dom.window.Event('change', { bubbles: true }))
  );
};

test('attaches files and images through slash commands using the existing message schema', async (t) => {
  await mount(t);
  const picker = document.querySelector<HTMLInputElement>(
    'input[aria-label="assistant.command.file"]'
  )!;
  const open = mock.method(picker, 'click', noop);
  await chooseCommand('/file');
  await enterText(composer(), question);
  assert.equal(open.mock.callCount(), 1);
  assert.equal(composer().value, question);
  await pickTextFile(
    'diagnostics.log',
    new TextEncoder().encode('Decode worker failed')
  );
  await chooseCommand('/image');
  await enterText(composer(), question);
  const draft = composer();
  await act(async () => findButton('assistant.send').click());
  assert.equal(draft.value, '');
  const message = chatRequests[0].data.messages.at(-1);
  assert.deepEqual(Object.keys(message).sort(), ['content', 'images', 'role']);
  assert.deepEqual(message.images, [image]);
  assert.match(message.content, /diagnostics\.log\nDecode worker failed/);
});

test('waits for attachment reads before sending the message', async (t) => {
  await mount(t);
  await enterText(composer(), question);
  const input = document.querySelector<HTMLInputElement>(
    'input[aria-label="assistant.command.file"]'
  )!;
  const bytes = new TextEncoder().encode('late log line');
  const read = Promise.withResolvers<ArrayBuffer>();
  Object.defineProperty(input, 'files', {
    value: [
      { name: 'late.log', size: bytes.length, arrayBuffer: () => read.promise }
    ]
  });
  await act(async () =>
    input.dispatchEvent(new dom.window.Event('change', { bubbles: true }))
  );
  assert.equal(findButton('assistant.send').disabled, true);
  await composerKey('Enter');
  assert.equal(chatRequests.length, 0);
  await act(async () => read.resolve(bytes.buffer));
  assert.equal(findButton('assistant.send').disabled, false);
  await composerKey('Enter');
  assert.match(chatRequests[0].data.messages.at(-1).content, /late log line/);
});

test('rejects invalid and oversized text attachments while preserving the draft', async (t) => {
  await mount(t);
  await enterText(composer(), question);
  await pickTextFile('invalid.txt', Uint8Array.of(0xff, 0xfe));
  assert.match(
    document.querySelector('[role="alert"]')?.textContent ?? '',
    /assistant.attachment.invalidFile/
  );
  await pickTextFile('fake.pdf', new TextEncoder().encode('invalid'));
  assert.match(
    document.querySelector('[role="alert"]')?.textContent ?? '',
    /assistant.attachment.invalidFile/
  );
  await pickTextFile('large.log', new TextEncoder().encode('a'.repeat(12001)));
  assert.match(
    document.querySelector('[role="alert"]')?.textContent ?? '',
    /assistant.attachment.messageTooLong/
  );
  assert.equal(composer().value, question);
  assert.equal(chatRequests.length, 0);
});

test('validates web references and sends the link without fetching its contents', async (t) => {
  await mount(t);
  await chooseCommand('/link');
  await enterText(composer(), question);
  const url = document.querySelector<HTMLInputElement>(
    'input[aria-label="assistant.attachment.url"]'
  )!;
  for (const unsafe of [
    'javascript:alert(1)',
    'data:text/plain,hi',
    'file:///tmp/log'
  ]) {
    await enterText(url, unsafe);
    assert.equal(findButton('OK').disabled, true);
  }
  await enterText(url, 'https://example.test/log-guide');
  await act(async () => findButton('OK').click());
  assert.equal(composer().value, question);
  await act(async () => findButton('assistant.send').click());
  const [message] = chatRequests[0].data.messages;
  assert.match(
    message.content,
    /assistant.attachment.linkNotice\nhttps:\/\/example\.test\/log-guide/
  );
  assert.deepEqual(Object.keys(message).sort(), ['content', 'role']);
});

test('validates the new tool-round limits', () => {
  assert.equal(DEFAULT_TOOL_ROUNDS, 30);
  assert.equal(MAX_TOOL_ROUNDS, 50);
  for (const value of [0, 51, 1.5, '30'])
    assert.equal(isToolRounds(value), false);
  for (const value of [1, 30, 50]) assert.equal(isToolRounds(value), true);
});

for (const [storedRounds, expected] of [
  [null, 30],
  [51, 30],
  [8, 8],
  [12, 12],
  [30, 30],
  [50, 50]
] as const) {
  test(`sends ${expected} tool rounds when browser storage contains ${storedRounds}`, async (t) => {
    await mount(t, storedRounds);
    await submitQuestion();
    assert.equal(chatRequests[0].data.max_tool_rounds, expected);
  });
}

const choices: NonNullable<AssistantReply['choices']> = [
  {
    title: 'Choose a deployment layout',
    options: [
      {
        label: 'Use PD',
        description: 'One Prefill and one Decode',
        prompt: 'Plan a 1P1D deployment'
      },
      { label: 'Use standalone', prompt: 'Plan a standalone deployment' }
    ]
  }
];

const questions: NonNullable<AssistantReply['questions']> = [
  {
    id: 'layout',
    question: 'Which deployment layout?',
    options: [
      { label: 'Standalone', description: 'One deployment', recommended: true },
      { label: 'PD', description: null, recommended: true },
      { label: 'Hybrid' }
    ]
  },
  {
    id: 'cluster',
    question: 'Which cluster?',
    allow_other: false,
    options: [{ label: 'Local' }, { label: 'Remote' }]
  },
  {
    id: 'checks',
    question: 'Which checks?',
    multi_select: true,
    options: [
      { label: 'Health', recommended: true },
      { label: 'Capacity', recommended: true },
      { label: 'Latency' }
    ]
  }
];

const emptyReply: AssistantReply = {
  message: '',
  actions: [],
  questions: [],
  choices: [],
  sources: []
};

const emptyHint = interactionMessages['assistant.emptyReply'];
const truncatedNotice = interactionMessages['assistant.notice.truncated'];
for (const [kind, fields, expected] of [
  ['notice', { notice: 'truncated' }, truncatedNotice],
  [
    'notice with actions',
    { notice: 'truncated', actions: reply.actions },
    truncatedNotice
  ],
  [
    'actions',
    { actions: reply.actions, message: '  ' },
    'assistant.confirmationRequired'
  ],
  ['questions', { questions }, questions[0].question],
  ['choices', { choices }, choices[0].title],
  ['empty reply hint', { message: '  ' }, emptyHint]
] as const) {
  test(`renders ${kind} without empty markdown or blank assistant history`, async (t) => {
    await mount(t);
    const pending = Promise.withResolvers<AssistantReply>();
    chatResponse = pending.promise;
    await submitQuestion();
    assert.ok(!chatBody().textContent!.includes(emptyHint));
    await act(async () => pending.resolve({ ...emptyReply, ...fields }));
    const text = chatBody().textContent!;
    assert.ok(text.includes(expected));
    assert.ok(!chatBody().querySelector('[data-markdown]'));
    assert.equal(text.includes(emptyHint), expected === emptyHint);
    assert.equal(
      text.includes('assistant.confirmationRequired'),
      kind === 'actions'
    );
    chatResponse = Promise.resolve(reply);
    await submitQuestion();
    assert.deepEqual(chatRequests[1].data.messages, [
      { role: 'user', content: question },
      { role: 'user', content: question }
    ]);
  });
}

test('forwards a mode and returns questions and choices from the done event', async (t) => {
  await mount(t);
  chatResponse = Promise.resolve({ ...reply, choices, questions });
  const result = await sendAssistantChat(
    [{ role: 'user', content: question }],
    context,
    savedModel,
    20,
    10,
    new AbortController().signal,
    noop,
    'optimize'
  );
  assert.equal(chatRequests[0].data.mode, 'optimize');
  assert.deepEqual(result.choices, choices);
  assert.deepEqual(result.questions, questions);
});

test('forwards string thinking deltas and successful and failed tool results from SSE', async (t) => {
  await mount(t);
  const events: AssistantStreamEvent[] = [
    { type: 'thinking', data: 'Reviewing constraints.' },
    { type: 'text_commit', data: 'Checking placement.' },
    { type: 'tool', data: { name: 'plan_deployment', call_id: '1:0' } },
    {
      type: 'tool_result',
      data: { name: 'plan_deployment', call_id: '1:0', ok: true }
    },
    { type: 'tool', data: 'inspect_cluster_context' },
    {
      type: 'tool_result',
      data: {
        name: 'inspect_cluster_context',
        ok: false,
        error: 'Cluster unavailable'
      }
    }
  ];
  startStream = (controller) => {
    controller.enqueue(encode('thinking', { text: 'invalid' }));
    for (const { type, data } of events) controller.enqueue(encode(type, data));
  };
  const received: AssistantStreamEvent[] = [];
  await sendAssistantChat(
    [{ role: 'user', content: question }],
    context,
    savedModel,
    DEFAULT_TOOL_ROUNDS,
    10,
    new AbortController().signal,
    (event) => received.push(event)
  );
  assert.deepEqual(received, events);
});

test('merges adjacent thinking deltas and preserves their positions around tools and text', () => {
  const events: AssistantStreamEvent[] = [
    { type: 'thinking', data: 'Check' },
    { type: 'thinking', data: ' ' },
    { type: 'thinking', data: 'memory' },
    { type: 'tool', data: { name: 'plan_deployment', call_id: '1:0' } },
    { type: 'thinking', data: 'Compare options' },
    { type: 'text', data: 'Draft' }
  ];
  const parts = events.reduce(
    (parts, event) => updateTimeline(parts, event),
    [] as ReturnType<typeof updateTimeline>
  );
  assert.deepEqual(parts, [
    { type: 'thinking', content: 'Check memory' },
    {
      type: 'tools',
      steps: [{ name: 'plan_deployment', id: '1:0', call_id: '1:0' }]
    },
    { type: 'thinking', content: 'Compare options' },
    { type: 'text', content: 'Draft', committed: false }
  ]);
  assert.deepEqual(completeTimeline(parts), parts.slice(0, 3));
  assert.deepEqual(
    updateTimeline(parts, { type: 'thinking', data: '' }),
    parts
  );
  assert.deepEqual(
    completeTimeline(updateTimeline(parts, { type: 'thinking', data: ' \n' })),
    parts.slice(0, 3)
  );
});

test('uses ID for parallel results and safely falls back to a pending name for legacy events', () => {
  const tool = 'plan_deployment';
  const events: AssistantStreamEvent[] = [
    { type: 'tool', data: { name: tool, call_id: '1:0' } },
    { type: 'tool', data: { name: tool, call_id: '1:1' } },
    { type: 'text', data: 'Considering alternatives.' },
    { type: 'text_commit', data: 'Considering alternatives.' },
    { type: 'tool', data: tool },
    { type: 'tool_result', data: { name: tool, call_id: '1:1', ok: true } },
    {
      type: 'tool_result',
      data: { name: tool, call_id: '1:0', ok: false, warning: true }
    },
    { type: 'tool_result', data: { name: tool, ok: true } },
    { type: 'tool_result', data: { name: 'unmatched', ok: false } }
  ];
  const parts = events.reduce(
    (parts, event) => updateTimeline(parts, event),
    [] as ReturnType<typeof updateTimeline>
  );
  assert.deepEqual(
    parts.map((part) => part.type),
    ['tools', 'text', 'tools']
  );
  const [parallel, , legacy] = parts;
  assert.equal(parallel.type, 'tools');
  assert.equal(legacy.type, 'tools');
  assert.deepEqual(
    parallel.steps.map(({ call_id, ok }) => [call_id, ok]),
    [
      ['1:0', false],
      ['1:1', true]
    ]
  );
  assert.deepEqual(
    legacy.steps.map(({ name, ok }) => [name, ok]),
    [
      [tool, true],
      ['unmatched', false]
    ]
  );
});

test('does not commit legacy text or merge an explicit retry across accepted process text', () => {
  const events: AssistantStreamEvent[] = [
    { type: 'text', data: 'legacy provisional text' },
    { type: 'tool', data: 'unknown_tool' },
    { type: 'tool', data: { name: 'search_catalog', call_id: '1:0' } },
    {
      type: 'tool_result',
      data: {
        name: 'search_catalog',
        call_id: '1:0',
        ok: false,
        retryable: true,
        error: 'Invalid page'
      }
    },
    { type: 'text_commit', data: 'I will correct the page.' },
    {
      type: 'tool',
      data: { name: 'search_catalog', call_id: '2:0', retry_of: '1:0' }
    }
  ];
  const parts = events.reduce(
    (parts, event) => updateTimeline(parts, event),
    [] as ReturnType<typeof updateTimeline>
  );
  assert.equal(parts[0].type, 'text');
  const complete = completeTimeline(parts);
  assert.deepEqual(
    complete.map((part) => part.type),
    ['tools', 'text', 'tools']
  );
  const [original, , retry] = complete;
  assert.equal(original.type, 'tools');
  assert.equal(retry.type, 'tools');
  assert.equal(original.steps[1].ok, false);
  assert.equal(original.steps[1].retried, true);
  assert.deepEqual(retry.steps[0].previousErrors, ['Invalid page']);
});

const fillOther = async (value: string) => {
  const input = document.querySelector<HTMLInputElement>(
    'input[aria-label="Other"]'
  );
  assert.ok(input);
  await act(async () => {
    input.value = value;
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  });
};

test('selects a single option and confirms it before sending; a failure keeps that option selected', async (t) => {
  await mount(t);
  const singleReply = {
    ...reply,
    actions: [],
    questions: questions.slice(0, 1)
  };
  chatResponse = Promise.resolve(singleReply);
  await submitQuestion();
  const pending = Promise.withResolvers<AssistantReply>();
  chatResponse = pending.promise;
  assert.notEqual(findButton('Continue').dataset.buttonSize, 'large');
  assert.notEqual(findButton('Use recommended').dataset.buttonSize, 'large');
  const option = findButton('StandaloneRecommendedOne deployment');
  await act(async () => option.click());
  assert.equal(chatRequests.length, 1);
  assert.equal(option.getAttribute('aria-pressed'), 'true');
  await act(async () => findButton('Continue').click());
  assert.equal(chatRequests.length, 2);
  assert.equal(
    chatRequests[1].data.messages.at(-1).content,
    'Which deployment layout?: Standalone'
  );
  assert.equal(findButton('Continue').disabled, true);
  await act(async () => pending.reject(new Error('disconnected')));
  assert.equal(findButton('Continue').disabled, false);
  assert.equal(
    findButton('StandaloneRecommendedOne deployment').getAttribute(
      'aria-pressed'
    ),
    'true'
  );
  chatResponse = Promise.resolve(reply);
  await act(async () => findButton('assistant.composer.retry').click());
  assert.equal(chatRequests.length, 3);
  assert.deepEqual(
    chatRequests[2].data.messages,
    chatRequests[1].data.messages
  );
  assert.match(
    document.querySelector('article')!.textContent!,
    /Answers submitted/
  );
});

test('submits a trimmed custom answer for a single question and supersedes it on a later composer send', async (t) => {
  await mount(t);
  chatResponse = Promise.resolve({
    ...reply,
    questions: questions.slice(0, 1)
  });
  await submitQuestion();
  await fillOther('   ');
  assert.equal(findButton('Continue').disabled, true);
  await fillOther('  On premises  ');
  await act(async () => findButton('Continue').click());
  assert.equal(
    chatRequests[1].data.messages.at(-1).content,
    'Which deployment layout?: On premises'
  );
  chatResponse = Promise.resolve(reply);
  await submitQuestion();
  assert.match(document.body.textContent!, /Questions closed/);
  assert.equal(document.querySelector('input[aria-label="Other"]'), null);
});

test('requires an answer to each batch question and uses custom text for a single-select question', async (t) => {
  await mount(t);
  chatResponse = Promise.resolve({
    ...reply,
    questions: questions.slice(0, 2)
  });
  await submitQuestion();
  assert.equal(
    document.querySelectorAll('input[aria-label="Other"]').length,
    1
  );
  assert.equal(findButton('Continue').disabled, true);
  await act(async () => findButton('PDRecommended').click());
  assert.equal(
    findButton('PDRecommended').getAttribute('aria-pressed'),
    'true'
  );
  await fillOther('  Hybrid layout  ');
  assert.equal(
    findButton('PDRecommended').getAttribute('aria-pressed'),
    'false'
  );
  assert.equal(findButton('Continue').disabled, true);
  await act(async () => findButton('Remote').click());
  chatResponse = Promise.resolve(reply);
  await act(async () => findButton('Continue').click());
  assert.equal(
    chatRequests[1].data.messages.at(-1).content,
    '1. Which deployment layout?: Hybrid layout\n2. Which cluster?: Remote'
  );
});

test('appends custom text to multi-select answers and removes deselected options', async (t) => {
  await mount(t);
  chatResponse = Promise.resolve({ ...reply, questions: questions.slice(2) });
  await submitQuestion();
  for (const option of [
    'HealthRecommended',
    'CapacityRecommended',
    'Latency',
    'HealthRecommended'
  ]) {
    await act(async () => findButton(option).click());
  }
  assert.equal(chatRequests.length, 1);
  await fillOther(' GPU memory ');
  chatResponse = Promise.resolve(reply);
  await act(async () => findButton('Continue').click());
  assert.equal(
    chatRequests[1].data.messages.at(-1).content,
    'Which checks?: Capacity, Latency, GPU memory'
  );
});

test('never fills an unrecommended question silently', async (t) => {
  await mount(t);
  chatResponse = Promise.resolve({ ...reply, questions });
  await submitQuestion();
  assert.doesNotMatch(document.body.textContent!, /Use recommended/);
  await act(async () =>
    findButton('StandaloneRecommendedOne deployment').click()
  );
  await act(async () => findButton('Remote').click());
  await act(async () => findButton('HealthRecommended').click());
  chatResponse = Promise.resolve(reply);
  await act(async () => findButton('Continue').click());
  assert.equal(
    chatRequests[1].data.messages.at(-1).content,
    '1. Which deployment layout?: Standalone\n2. Which cluster?: Remote\n3. Which checks?: Health'
  );
});

test('prefills welcome examples and sends only on explicit composer submission', async (t) => {
  await mount(t);
  assert.ok(findButton('assistant.send').disabled);
  for (const scene of welcomeScenes) {
    await act(async () => welcomeCard(scene).click());
    assert.equal(composer().value, welcomeText(scene, 'example'));
    assert.equal(composer().selectionStart, composer().value.length);
    assert.equal(document.activeElement, composer());
  }
  assert.equal(chatRequests.length, 0);
  assert.equal(callsTo('/assistant/mentions').length, 0);
  await act(async () => findButton('assistant.send').click());
  assert.deepEqual(chatRequests[0].data.messages, [
    { role: 'user', content: welcomeText('resources', 'example') }
  ]);
  assert.equal(chatRequests[0].data.mode, 'auto');
  assert.doesNotMatch(chatBody().textContent!, /assistant\.welcome\.title/);
  assertNoModeTag();
  await act(async () => findButton('assistant.newConversation').click());
  assert.equal(composer().value, '');
  assert.ok(welcomeCard('deploy'));
});

test('keeps an edited welcome example and attached images until the user chooses to replace the text', async (t) => {
  await mount(t);
  await act(async () => welcomeCard('deploy').click());
  const draft = composer().value + ' and compare costs';
  await enterText(composer(), draft);
  await act(async () => findButton('upload').click());
  await act(async () => welcomeCard('troubleshoot').click());
  assert.equal(composer().value, draft);
  assert.ok(findButton('assistant.send').disabled);
  await composerKey('Enter');
  assert.equal(chatRequests.length, 0);
  await act(async () => findButton('assistant.welcome.keepDraft').click());
  assert.equal(composer().value, draft);
  assert.equal(document.activeElement, composer());
  await act(async () => welcomeCard('troubleshoot').click());
  await act(async () => findButton('assistant.welcome.replaceDraft').click());
  assert.equal(composer().value, welcomeText('troubleshoot', 'example'));
  assert.equal(chatRequests.length, 0);
  chatResponse = Promise.reject(new Error('send failed'));
  await act(async () => findButton('assistant.send').click());
  assert.deepEqual(chatRequests[0].data.messages, [
    {
      role: 'user',
      content: welcomeText('troubleshoot', 'example'),
      images: [image]
    }
  ]);
  assert.equal(composer().value, welcomeText('troubleshoot', 'example'));
});

test('expands welcome capabilities in place and gates them by role', async (t) => {
  const { renderAssistant } = await mount(t);
  const more = () => findButton('assistant.welcome.more');
  assert.equal(more().getAttribute('aria-expanded'), 'false');
  await act(async () => more().click());
  assert.equal(more().getAttribute('aria-expanded'), 'true');
  assert.ok(welcomeCard('resources'));
  for (const feature of ['benchmark', 'trace', 'docs', 'platform'])
    assert.ok(findButton(welcomeText(feature, 'title')));
  await act(async () => findButton(welcomeText('trace', 'title')).click());
  assert.equal(composer().value, welcomeText('trace', 'example'));
  assert.equal(chatRequests.length, 0);
  await act(async () => more().click());
  assert.equal(more().getAttribute('aria-expanded'), 'false');
  assert.doesNotMatch(
    chatBody().textContent!,
    /assistant\.welcome\.trace\.title/
  );
  await act(async () => more().click());

  canSeeAdmin = false;
  await act(async () => renderAssistant());
  assert.ok(findButton(welcomeText('trace', 'title')));
  assert.doesNotMatch(
    chatBody().textContent!,
    /assistant\.welcome\.platform\.title/
  );

  canSeeOrgAdmin = false;
  await act(async () => renderAssistant());
  assert.ok(welcomeCard('troubleshoot'));
  assert.ok(welcomeCard('resources'));
  assert.ok(findButton(welcomeText('docs', 'title')));
  assert.doesNotMatch(
    chatBody().textContent!,
    /assistant\.welcome\.(deploy|optimize|benchmark|trace|platform)\.title/
  );
});

test('keeps welcome scenes fixed across page changes and cancels the stale replace choice', async (t) => {
  const { renderAssistant } = await mount(t);
  const previousPath = currentPath;
  t.after(() => {
    currentPath = previousPath;
  });
  await enterText(composer(), question);
  await act(async () => welcomeCard('optimize').click());
  assert.ok(findButton('assistant.welcome.keepDraft'));
  currentPath = '/resources/workers/detail';
  context = {
    path: currentPath,
    resource: 'worker',
    resource_id: 4,
    name: 'test-worker'
  };
  await act(async () => renderAssistant());
  const cards = [...chatBody().querySelectorAll('[role="button"]')];
  assert.deepEqual(cards, welcomeScenes.map(welcomeCard));
  assert.doesNotMatch(chatBody().textContent!, /test-worker/);
  assert.match(document.body.textContent!, /test-worker/);
  assert.equal(composer().value, question);
  assert.ok(
    ![...document.querySelectorAll('button')].some(
      (button) => button.textContent === 'assistant.welcome.replaceDraft'
    )
  );
});

test('renders reply choices, sends the option prompt and removes superseded choices', async (t) => {
  await mount(t);
  chatResponse = Promise.resolve({ ...reply, choices });
  await submitQuestion();
  assert.match(document.body.textContent!, /Choose a deployment layout/);
  const pending = Promise.withResolvers<AssistantReply>();
  chatResponse = pending.promise;
  await act(async () => findButton('Use PDOne Prefill and one Decode').click());
  assert.deepEqual(chatRequests[1].data.messages.at(-1), {
    role: 'user',
    content: choices[0].options[0].prompt
  });
  assert.equal(chatRequests[1].data.mode, 'auto');
  assert.doesNotMatch(document.body.textContent!, /Choose a deployment layout/);
  await act(async () => pending.resolve(reply));
  assert.doesNotMatch(document.body.textContent!, /Choose a deployment layout/);
});

test('sends image-only turns and aborts without rendering a late reply', async (t) => {
  await mount(t);
  const pending = Promise.withResolvers<AssistantReply>();
  chatResponse = pending.promise;
  await act(async () => findButton('upload').click());
  await act(async () => findButton('assistant.send').click());
  const [options] = callsTo('/assistant/chat') as any[];
  assert.deepEqual(options.data.messages, [
    { role: 'user', content: '', images: [image] }
  ]);
  await act(async () => findButton('assistant.stop').click());
  assert.equal(options.signal.aborted, true);
  await act(async () => pending.resolve(reply));
  assert.doesNotMatch(document.body.textContent!, /建议用 vLLM/);
  assert.ok(!chatBody().textContent!.includes(emptyHint));
});

const dockSlot = () =>
  document.querySelector<HTMLDivElement>('.gpustack-assistant-dock');
const dockHandle = () =>
  document.querySelector<HTMLDivElement>(
    '.gpustack-assistant-dock-resize-handle'
  );

async function mountDock(t: TestContext, visibleOpen = true) {
  const root = createRoot(document.getElementById('root')!);
  const setPanelWidth = t.mock.fn();
  const render = (props: Partial<ComponentProps<typeof AssistantShell>> = {}) =>
    act(async () =>
      root.render(
        h(AssistantShell, {
          standalone: false,
          docked: true,
          dockWidth: 600,
          maxPanelWidth: 652,
          setPanelWidth,
          otherDrawerOpen: false,
          visibleOpen,
          restoreFocus: false,
          afterOpenChange: noop,
          onClose: noop,
          title: null,
          footer: null,
          children: null,
          ...props
        })
      )
    );
  t.after(() => act(async () => root.unmount()));
  await render();
  return { render, setPanelWidth };
}

function mockAnimationFrames(t: TestContext) {
  const frames = new Map<number, FrameRequestCallback>();
  let nextId = 0;
  const request = t.mock.method(window, 'requestAnimationFrame', (callback) => {
    const id = nextId++;
    frames.set(id, callback);
    return id;
  });
  t.mock.method(window, 'cancelAnimationFrame', (id) => frames.delete(id));
  const runFrame = () => {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach((callback) => callback(0));
  };
  return { request, frames, runFrame };
}

test('batches dock resize moves, clamps the width and commits once on pointerup', async (t) => {
  const { frames, request, runFrame } = mockAnimationFrames(t);
  const { render, setPanelWidth } = await mountDock(t);
  const slot = dockSlot()!;
  const handle = dockHandle()!;
  Object.defineProperty(slot, 'offsetWidth', {
    get: () => Number.parseFloat(slot.style.width)
  });
  let captured: number | undefined;
  const release = t.mock.fn(() => {
    captured = undefined;
  });
  Object.assign(handle, {
    setPointerCapture: (id: number) => {
      captured = id;
    },
    hasPointerCapture: (id: number) => captured === id,
    releasePointerCapture: release
  });
  const pointer = (type: string, clientX: number, button = 0) => {
    const event = new dom.window.MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      button,
      clientX
    });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    handle.dispatchEvent(event);
    return event;
  };
  const writes = t.mock.setter(slot.style, 'width');

  pointer('pointerdown', 600, 2);
  pointer('pointermove', 550);
  assert.equal(captured, undefined);
  assert.equal(request.mock.callCount(), 0);

  assert.equal(pointer('pointerdown', 600).defaultPrevented, true);
  assert.equal(captured, 1);
  pointer('pointermove', 550);
  pointer('pointermove', 500);
  assert.equal(request.mock.callCount(), 1);
  assert.equal(slot.style.width, '600px');
  assert.equal(writes.mock.callCount(), 0);
  runFrame();
  assert.equal(slot.style.width, '652px');
  assert.equal(writes.mock.callCount(), 1);
  assert.equal(setPanelWidth.mock.callCount(), 0);

  pointer('pointermove', 700);
  pointer('pointermove', 900);
  assert.equal(request.mock.callCount(), 2);
  pointer('pointerup', 900);
  pointer('lostpointercapture', 900);
  assert.equal(frames.size, 0);
  assert.equal(slot.style.width, '360px');
  assert.deepEqual(
    setPanelWidth.mock.calls.map((call) => call.arguments),
    [[360]]
  );
  assert.equal(release.mock.callCount(), 1);

  await render({ dockWidth: 360 });
  pointer('pointerdown', 600);
  pointer('pointermove', 500);
  runFrame();
  pointer('pointermove', 450);
  pointer('pointercancel', 450);
  assert.equal(slot.style.width, '360px');
  assert.equal(frames.size, 0);
  assert.equal(release.mock.callCount(), 2);
  assert.equal(setPanelWidth.mock.callCount(), 1);

  pointer('pointerdown', 600);
  pointer('pointermove', 500);
  runFrame();
  pointer('pointermove', 450);
  await render({ dockWidth: 360, maxPanelWidth: 400 });
  assert.equal(slot.style.width, '360px');
  assert.equal(frames.size, 0);
  assert.equal(release.mock.callCount(), 3);
  assert.equal(setPanelWidth.mock.callCount(), 1);
});

test('syncs the logs inset on dock activation and coalesces and deduplicates later measurements', async (t) => {
  const { frames, request, runFrame } = mockAnimationFrames(t);
  const { render } = await mountDock(t, false);
  const slot = dockSlot()!;
  const rootStyle = document.documentElement.style;
  const inset = '--assistant-dock-inset';
  const gutter = 24;
  const measure = t.mock.method(slot, 'getBoundingClientRect', () => ({
    left: window.innerWidth - Number.parseFloat(slot.style.width) - gutter
  }));
  const write = t.mock.method(rootStyle, 'setProperty');

  await render({ visibleOpen: true });
  assert.equal(rootStyle.getPropertyValue(inset), '624px');
  assert.equal(measure.mock.callCount(), 1);
  assert.equal(request.mock.callCount(), 0);
  const notifyResize = dockObservers.get(slot)!;
  notifyResize();
  notifyResize();
  window.dispatchEvent(new dom.window.Event('resize'));
  assert.equal(request.mock.callCount(), 1);
  assert.equal(measure.mock.callCount(), 1);
  runFrame();
  assert.equal(measure.mock.callCount(), 2);
  assert.equal(write.mock.callCount(), 1);

  await render({ visibleOpen: true, dockWidth: 420 });
  notifyResize();
  notifyResize();
  assert.equal(request.mock.callCount(), 2);
  runFrame();
  assert.deepEqual(
    write.mock.calls.map((call) => call.arguments),
    [
      [inset, '624px'],
      [inset, '444px']
    ]
  );

  notifyResize();
  await render({ visibleOpen: true, docked: false });
  assert.equal(dockObservers.has(slot), false);
  assert.equal(frames.size, 0);
  assert.equal(rootStyle.getPropertyValue(inset), '');
  window.dispatchEvent(new dom.window.Event('resize'));
  assert.equal(frames.size, 0);

  await render({ visibleOpen: true });
  assert.equal(rootStyle.getPropertyValue(inset), '624px');
  dockObservers.get(slot)!();
  await render({ standalone: true });
  assert.equal(dockObservers.has(slot), false);
  assert.equal(frames.size, 0);
  assert.equal(rootStyle.getPropertyValue(inset), '');
});

test('keeps the draft when the viewport switches between docked and floating layouts', async (t) => {
  await mount(t);
  const defaultWidth = window.innerWidth;
  t.after(() => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: defaultWidth
    });
  });
  const draft = composer();
  await enterText(draft, question);
  assert.ok(dockHandle());
  assert.equal(
    document.querySelector('aside')?.getAttribute('data-mask'),
    'false'
  );
  const drawerLayer = () =>
    document.querySelector('aside')?.getAttribute('data-z-index');
  assert.equal(drawerLayer(), '600');
  assert.equal(dockHandle()?.style.zIndex, '601');
  await act(async () => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: 700
    });
    window.dispatchEvent(new dom.window.Event('resize'));
  });
  assert.equal(dockHandle(), null);
  assert.equal(
    document.querySelector('aside')?.getAttribute('data-mask'),
    'true'
  );
  assert.equal(drawerLayer(), '1000');
  await act(async () => findButton('assistant.close').click());
  assert.equal(document.querySelector('aside'), null);
  await act(async () => findButton('assistant.title').click());
  assert.equal(composer().value, question);
});

test('hides the dock behind page drawers and restores the same chat and draft', async (t) => {
  await mount(t);
  await submitQuestion();
  await enterText(composer(), 'draft');
  const pageDrawer = document.createElement('div');
  pageDrawer.className = 'ant-drawer ant-drawer-open';
  t.after(() => pageDrawer.remove());

  await act(async () => document.body.append(pageDrawer));
  assert.equal(document.querySelector('aside'), null);
  const slot = dockSlot()!;
  assert.equal(dockHandle(), null);
  assert.equal(slot.style.width, '0px');
  assert.equal(slot.style.display, 'none');

  await act(async () => pageDrawer.classList.remove('ant-drawer-open'));
  assert.ok(dockHandle());
  assert.equal(slot.style.display, '');
  assert.equal(composer().value, 'draft');
  assert.ok(chatBody().textContent!.includes(reply.message));
});

test('keeps send and stop actions named and usable in a compact composer', async (t) => {
  const model = {
    ...savedModel,
    model: 'example/long-namespaced-model-with-multiple-suffixes'
  };
  await mount(t, undefined, model, false);
  assistantModels = { deployments: [model], providers: [] };
  await act(async () => findButton('assistant.title').click());
  const defaultWidth = window.innerWidth;
  t.after(() => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: defaultWidth
    });
  });
  await act(async () => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: 360
    });
    window.dispatchEvent(new dom.window.Event('resize'));
  });
  const pending = Promise.withResolvers<AssistantReply>();
  chatResponse = pending.promise;
  await enterText(composer(), question);
  const send = findButton('assistant.send');
  assert.equal(send.getAttribute('aria-label'), 'assistant.send');
  await act(async () => send.click());
  const stop = findButton('assistant.stop');
  assert.equal(stop.getAttribute('aria-label'), 'assistant.stop');
  await act(async () => stop.click());
  assert.equal(chatRequests[0].signal?.aborted, true);
  await act(async () => pending.resolve(reply));
  await act(async () => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: 700
    });
    window.dispatchEvent(new dom.window.Event('resize'));
  });
  assert.equal(
    findButton('assistant.send').getAttribute('aria-label'),
    'assistant.send'
  );
});

test('keeps the same open conversation when the header action slot is replaced', async (t) => {
  const root = await mount(t);
  await submitQuestion();
  await enterText(composer(), 'Next draft');
  const replacement = document.createElement('span');
  document.body.append(replacement);
  t.after(() => replacement.remove());
  assert.equal(
    root.actionContainer.querySelector('button')?.getAttribute('aria-pressed'),
    'true'
  );
  await act(async () => root.renderAssistant(null));
  assert.equal(root.actionContainer.childElementCount, 0);
  assert.equal(composer().value, 'Next draft');
  await act(async () => root.renderAssistant(replacement));
  const entry = replacement.querySelector('button')!;
  assert.equal(entry.getAttribute('aria-pressed'), 'true');
  await act(async () => entry.click());
  assert.equal(entry.getAttribute('aria-pressed'), 'false');
  assert.equal(document.querySelector('aside'), null);
  await act(async () => entry.click());
  assert.equal(entry.getAttribute('aria-pressed'), 'true');
  assert.equal(composer().value, 'Next draft');
  assert.match(document.body.textContent!, /建议用 vLLM/);
  assert.equal(chatRequests.length, 1);
});

test('hides the header action when the assistant session has no scope', async (t) => {
  const root = await mount(t);
  assistantUserId = undefined;
  await act(async () => root.renderAssistant());
  assert.equal(root.actionContainer.childElementCount, 0);
  assert.equal(document.querySelector('aside'), null);
});

test('preserves history position and a next draft while new tool activity arrives', async (t) => {
  await mount(t);
  const pending = Promise.withResolvers<AssistantReply>();
  chatResponse = pending.promise;
  let stream: ReadableStreamDefaultController<Uint8Array> | undefined;
  startStream = (controller) => {
    stream = controller;
  };
  await submitQuestion();
  const timeline =
    document.querySelector<HTMLDivElement>('[data-chat-scroll]')!;
  assert.deepEqual(initializeScroller.mock.calls[0].arguments, [
    { target: timeline, elements: { viewport: timeline } }
  ]);
  Object.defineProperties(timeline, {
    scrollHeight: { value: 1000 },
    clientHeight: { value: 300 }
  });
  await act(async () => {
    timeline.scrollTop = 200;
    timeline.dispatchEvent(new dom.window.Event('scroll', { bubbles: true }));
  });
  const draft = composer();
  await enterText(draft, '下一条草稿');
  await act(async () =>
    stream!.enqueue(encode('tool', 'get_model_instance_logs'))
  );
  assert.equal(timeline.scrollTop, 200);
  assert.equal(draft.value, '下一条草稿');
  await act(async () => findButton('assistant.newContent').click());
  assert.equal(timeline.scrollTop, 1000);
  await act(async () => pending.resolve(reply));
  assert.equal(draft.value, '下一条草稿');
});

test('sends attached evidence with a non-empty message when the legacy attachment has no restart metadata', async (t) => {
  const root = await mount(t);
  context = {
    path: '/models/deployments/detail',
    resource: 'instance',
    resource_id: 42,
    tab: 'logs',
    selected: 'engine',
    excerpt: 'worker failed',
    captured_at: '2026-12-08T09:00:00Z'
  };
  await act(async () => root.renderAssistant());
  await act(async () => findButton('assistant.send').click());
  assert.deepEqual(chatRequests[0].data.messages, [
    {
      role: 'user',
      content: 'assistant.historicalLog',
      evidence: {
        instance_id: 42,
        excerpt: 'worker failed',
        captured_at: '2026-12-08T09:00:00Z',
        container: 'engine'
      }
    }
  ]);
});

test('selects a model when Analyze Logs opens a fresh drawer and passes the previous log source', async (t) => {
  const root = await mount(t, undefined, null, false);
  context = {
    path: '/models/deployments/detail',
    resource: 'instance',
    resource_id: 42,
    tab: 'logs',
    selected: 'engine',
    restart: 'previous'
  };
  openRequest = {};
  t.after(() => {
    openRequest = undefined;
  });
  await act(async () => root.renderAssistant());
  assert.equal(callsTo('/assistant/models').length, 1);
  assert.equal(preloadYamlEditor.mock.callCount(), 1);
  assertNoModeTag();
  await act(async () => findButton('assistant.send').click());
  assert.deepEqual(chatRequests[0].data.selection, savedModel);
  assert.equal(chatRequests[0].data.mode, 'auto');
  assertNoModeTag();
  assert.match(
    chatRequests[0].data.messages[0].content,
    /Selected log source: run .*previous, container engine/
  );
  assert.equal(chatRequests[0].data.messages[0].evidence, undefined);
  assert.equal(chatRequests[0].data.context.restart, undefined);
});

test('navigation changes context for new turns only', async (t) => {
  const root = await mount(t);
  await submitQuestion();
  context = { path: '/resources/workers/detail', model_id: 8 };
  await act(async () => root.renderAssistant());
  await submitQuestion();
  assert.deepEqual(
    (callsTo('/assistant/chat') as any[]).map(({ data }) => data.context),
    [{ path: '/models/deployments/detail', model_id: 7 }, context]
  );
  assert.equal(callsTo('/models').length, 0);
});

const mutations = () =>
  request.mock.calls.filter(({ arguments: args }) => {
    const options = args[1] as any;
    return (
      args[0].startsWith('/models') &&
      ['POST', 'PUT', 'DELETE'].includes(options?.method)
    );
  });

for (const [type, endpoint, method, after] of [
  ['update_model', '/models/7', 'PUT', { description: 'new' }],
  ['scale_model', '/models/7', 'PUT', { replicas: 2 }],
  ['restart_model', '/models/7/restart', 'POST', {}],
  ['delete_model', '/models/7', 'DELETE', {}],
  ['rollback_model', '/models/7/rollback', 'POST', {}]
] as const) {
  test(`confirms ${type} through the existing API exactly once`, async (t) => {
    await mount(t);
    const action: ModelAction = {
      type,
      model_id: 7,
      model_name: 'confirmed-model',
      configuration_fingerprint: savedFingerprint,
      before: { replicas: 1, description: 'old' },
      after,
      revision: 1,
      current_revision: 2,
      rollback_context: rollbackContext,
      changed_fields: []
    };
    chatResponse = Promise.resolve({ ...reply, actions: [action] });
    await submitQuestion();
    assert.equal(mutations().length, 0);
    const confirm = findButton(
      type === 'update_model'
        ? 'assistant.action.saveConfiguration'
        : 'assistant.action.' + type
    );
    await act(async () => {
      confirm.click();
      confirm.click();
    });
    const [mutation] = mutations();
    assert.equal(mutations().length, 1);
    assert.equal(mutation.arguments[0], endpoint);
    assert.equal((mutation.arguments[1] as any).method, method);
    const headers = (mutation.arguments[1] as any).headers;
    assert.equal(headers['X-GPUStack-Source'], 'assistant');
    assert.equal(headers['X-GPUStack-Correlation-Id'], undefined);
    if (type === 'restart_model' || type === 'scale_model')
      assert.equal(
        headers['X-GPUStack-Expected-Configuration-Fingerprint'],
        savedFingerprint
      );
    if (type === 'rollback_model') {
      assert.deepEqual((mutation.arguments[1] as any).data, {
        target_revision: 1,
        ...rollbackContext
      });
      assert.equal(callsTo('/models/7/revisions').length, 0);
    }
    if (method === 'PUT') {
      const { source, huggingface_repo_id, ...patch } = (
        mutation.arguments[1] as any
      ).data;
      assert.equal(source, 'huggingface');
      assert.equal(huggingface_repo_id, 'Qwen/Qwen3-0.6B');
      assert.deepEqual(
        Object.fromEntries(
          Object.entries(patch).filter(([, value]) => value !== undefined)
        ),
        { name: 'confirmed-model', ...after }
      );
    }
    assert.match(
      document.body.textContent!,
      type === 'delete_model'
        ? /confirmed-model.*assistant.action.removed/
        : type === 'update_model'
          ? /confirmed-model.*assistant.action.savedConfiguration/
          : /confirmed-model.*assistant.action.submitted/
    );
  });
}

for (const type of ['scale_model', 'restart_model'] as const) {
  test(`rejects a stale ${type} after a launch configuration change`, async (t) => {
    await mount(t);
    chatResponse = Promise.resolve({
      ...reply,
      actions: [
        {
          type,
          model_id: 7,
          model_name: 'confirmed-model',
          configuration_fingerprint: savedFingerprint,
          before: { replicas: 1 },
          after: type === 'scale_model' ? { replicas: 2 } : {},
          changed_fields: []
        }
      ]
    });
    await submitQuestion();
    savedFingerprint = 'b'.repeat(64);
    await act(async () => findButton('assistant.action.' + type).click());
    assert.equal(mutations().length, 0);
    assert.match(document.body.textContent!, /assistant.action.outdated/);
  });
}

test('an unbound rollback proposal cannot act on a newly fetched revision', async (t) => {
  await mount(t);
  chatResponse = Promise.resolve({
    ...reply,
    actions: [
      {
        type: 'rollback_model',
        model_id: 7,
        model_name: 'confirmed-model',
        revision: 1,
        current_revision: 2,
        before: {},
        after: {},
        changed_fields: []
      }
    ]
  });
  await submitQuestion();
  await act(async () => findButton('assistant.action.rollback_model').click());
  assert.equal(mutations().length, 0);
  assert.match(document.body.textContent!, /assistant.action.outdated/);
});

for (const type of ['restart_model', 'update_model'] as const) {
  test(`${type} reports a no-op without observing a restart`, async (t) => {
    const root = await mount(t);
    restartNoop = true;
    const onReceipt = mock.fn();
    const update = type === 'update_model';
    await act(async () =>
      root.render(
        h(ModelActionCard, {
          action: {
            type,
            model_id: 7,
            model_name: 'confirmed-model',
            configuration_fingerprint: savedFingerprint,
            before: { description: 'old' },
            after: update ? { description: 'new' } : {},
            can_restart: update,
            changed_fields: update ? ['description'] : []
          },
          canDeploy: true,
          onReceipt
        })
      )
    );
    await act(async () =>
      findButton(
        update
          ? 'assistant.action.saveAndRestart'
          : 'assistant.action.restart_model'
      ).click()
    );
    assert.deepEqual(
      onReceipt.mock.calls.map(({ arguments: [, receipt] }) => receipt.state),
      update ? ['savedConfiguration', 'restartNoop'] : ['restartNoop']
    );
    assert.match(document.body.textContent!, /assistant.action.restartNoop/);
    assert.equal(modelFetch.mock.callCount(), 2);
    assert.equal(instanceFetch.mock.callCount(), 0);
  });
}

const pdConflict = {
  isAxiosError: true,
  response: {
    status: 409,
    data: {
      message:
        'The PD preview expired or the deployment inputs changed. Refresh the preview.'
    }
  }
};

for (const create of [true, false]) {
  test(`versioned PD ${create ? 'creation' : 'update'} waits for plan review and rechecks a conflict`, async (t) => {
    await mount(t);
    const patch = { backend_parameters: ['--max-model-len=4096'] };
    const pd = { disaggregation: { mode: 'vllm-nixl', topology: 'epd' } };
    currentPD = {
      ...pd,
      cluster_id: 3,
      pd_revision_status: { saved_revision: 2 }
    };
    modelVersion = 'reviewed';
    chatResponse = Promise.resolve({
      ...reply,
      actions: [
        create
          ? {
              type: 'deploy_model',
              title: 'PD',
              description: 'Create',
              payload: { ...payload, ...pd }
            }
          : {
              type: 'update_model',
              model_id: 7,
              model_name: 'confirmed-model',
              before: {},
              after: patch,
              patch,
              expected_updated_at: modelVersion,
              changed_fields: Object.keys(patch),
              can_restart: true
            }
      ]
    });
    await submitQuestion();
    const confirm = () =>
      act(async () =>
        findButton(
          create ? 'assistant.deploy.confirm' : 'assistant.action.saveOnly'
        ).click()
      );
    await confirm();
    assert.equal(mutations().length, 0);
    assert.match(
      document.body.textContent!,
      /assistant.action.pdReview.*reviewed-router/
    );
    await act(async () => findButton('common.button.detail').click());
    assert.match(document.body.textContent!, /vllm-nixl/);
    assert.doesNotMatch(
      document.body.textContent!,
      /reviewed-token|private-key/
    );
    await act(async () => findButton('Cancel').click());
    const conflict = pdConflict;
    if (create) {
      createResponse = Promise.reject(conflict);
      void createResponse.catch(() => {});
    } else {
      failSave = true;
      saveFailure = conflict;
    }
    await confirm();
    assert.equal(mutations().length, 1);
    assert.match(document.body.textContent!, /assistant.action.pdRecheck/);
    failSave = false;
    createResponse = Promise.resolve({ id: 42 });
    await confirm();
    assert.equal(mutations().length, 1);
    assert.equal(callsTo('/pd-deployments/resolve').length, 2);
    await confirm();
    assert.equal(mutations().length, 2);
    const options = mutations().at(-1)!.arguments[1] as any;
    assert.deepEqual(options.data.pd_plan_commit, {
      ...(create ? createContext : rollbackContext),
      preview_token: 'reviewed-token'
    });
    assert.equal(options.skipErrorHandler, true);
    assert.equal(callsTo('/models/7/restart').length, 0);
    if (!create) {
      assert.equal(
        options.headers['X-GPUStack-Expected-Updated-At'],
        'reviewed'
      );
      assert.equal(Object.hasOwn(options.data, 'replicas'), false);
      assert.equal(Object.hasOwn(options.data, 'disaggregation'), false);
    }
  });
}

test('checks the latest PD edit and restarts only after saving its reviewed plan', async (t) => {
  await mount(t);
  modelVersion = 'expected';
  const role = {
    name: 'prefill',
    replicas: 1,
    backend_parameters: ['--max-model-len=4096']
  };
  currentPD = {
    cluster_id: 3,
    pd_revision_status: { saved_revision: 2 },
    roles: [role]
  };
  const patch = { roles: [{ ...role, replicas: 2 }] };
  chatResponse = Promise.resolve({
    ...reply,
    actions: [
      {
        type: 'update_model',
        model_id: 7,
        model_name: 'confirmed-model',
        before: { roles: [role] },
        after: patch,
        patch,
        expected_updated_at: modelVersion,
        execution_changed: false,
        changed_fields: ['roles'],
        can_restart: true
      }
    ]
  });
  await submitQuestion();
  await act(async () => findButton('assistant.action.adjust').click());
  const editor =
    document.querySelector<HTMLTextAreaElement>('article textarea')!;
  for (const limit of [8192, 16384]) {
    pdCommittable = limit === 16384;
    await enterText(
      editor,
      JSON.stringify(patch).replace('4096', String(limit))
    );
    assert.ok(findButton('assistant.action.saveAndRestart').disabled);
    assert.doesNotMatch(document.body.textContent!, /reviewed-router/);
    await act(async () => findButton('assistant.action.checkEdited').click());
    assert.match(document.body.textContent!, /reviewed-router/);
    assert.equal(
      findButton('assistant.action.saveAndRestart').disabled,
      !pdCommittable
    );
    assert.equal(mutations().length, 0);
  }
  const confirm = () =>
    act(async () => findButton('assistant.action.saveAndRestart').click());
  failSave = true;
  saveFailure = pdConflict;
  await confirm();
  assert.match(document.body.textContent!, /assistant.action.pdRecheck/);
  assert.ok(findButton('assistant.action.saveAndRestart').disabled);
  assert.equal(findButton('assistant.action.checkEdited').disabled, false);
  failSave = false;
  await act(async () => findButton('assistant.action.checkEdited').click());
  await confirm();
  assert.equal(callsTo('/model-evaluations').length, 3);
  assert.equal(callsTo('/pd-deployments/resolve').length, 3);
  assert.deepEqual(
    mutations().map(({ arguments: [url] }) => url),
    ['/models/7', '/models/7', '/models/7/restart']
  );
  const { data } = mutations()[0].arguments[1] as any;
  assert.deepEqual(data.roles[0].backend_parameters, ['--max-model-len=16384']);
  assert.equal(data.pd_plan_commit.preview_token, 'reviewed-token');
});

test('cancelled model card issues no write', async (t) => {
  await mount(t);
  chatResponse = Promise.resolve({
    ...reply,
    actions: [
      {
        type: 'delete_model',
        model_id: 7,
        model_name: 'confirmed-model',
        before: { replicas: 1 },
        after: {},
        changed_fields: []
      }
    ]
  });
  await submitQuestion();
  await act(async () => findButton('assistant.action.cancel').click());
  assert.equal(mutations().length, 0);
  assert.match(document.body.textContent!, /assistant.action.cancelled/);
});

test('created deployment publishes invalidation, shows failure then readiness, and anchors follow-up', async (t) => {
  await mount(t);
  const deploymentScope = {
    configuration_fingerprint: 'a'.repeat(64),
    restarting_since: null
  };
  const legacyReply = {
    ...reply,
    deployment_intent: { repo_id: 'Qwen/Qwen3-0.6B' }
  };
  chatResponse = Promise.resolve(legacyReply);
  createResponse = Promise.resolve({ id: 42, ...deploymentScope });
  observedModel = { ...observedModel, ...deploymentScope };
  const changes: number[] = [];
  t.after(subscribeModelChanges(({ id }) => changes.push(id)));
  const error =
    "Failed to find candidate: couldn't connect to Hugging Face or locate cached files";
  observedInstances = [
    { id: 56, name: 'qwen-fixture', state: 'pending', state_message: error }
  ];
  await submitQuestion();
  assert.deepEqual(changes, []);
  await act(async () => findButton('assistant.deploy.confirm').click());
  assert.deepEqual(changes, [42]);
  assert.match(document.body.textContent!, /assistant.progress.blocked/);
  assert.ok(document.body.textContent?.includes(error));
  assert.doesNotMatch(
    document.body.textContent!,
    /assistant.progress.ready(?!Count)/
  );
  observedModel = { ...observedModel, ready_replicas: 1 };
  observedInstances = [{ id: 56, name: 'qwen-fixture', state: 'running' }];
  await act(async () => findButton('assistant.progress.checkAgain').click());
  assert.match(
    document.body.textContent!,
    /assistant.progress.inferenceUnverified/
  );
  assert.ok(
    document.body.textContent?.includes(error),
    'the earlier observation remains in chat'
  );
  await submitQuestion();
  const { data } = chatRequests.at(-1)!;
  assert.equal(Object.hasOwn(data, 'deployment_intent'), false);
  assert.deepEqual(data.context, {
    path: '/models/deployments/detail',
    model_id: 7,
    deployment_id: 42
  });
  assert.deepEqual(
    data.messages.find((message: any) => message.receipt?.state === 'submitted')
      ?.receipt,
    { model_id: 42, operation: 'deploy_model', state: 'submitted' }
  );
  assert.ok(modelFetch.mock.calls.every(({ arguments: [id] }) => id === 42));
});

test('202 deletion refreshes on acceptance and removal and stops observation on close', async (t) => {
  const root = await mount(t);
  const changes: number[] = [];
  t.after(subscribeModelChanges(({ id }) => changes.push(id)));
  deletionStatus = 202;
  modelReplicas = 3;
  chatResponse = Promise.resolve({
    ...reply,
    actions: [
      {
        type: 'delete_model',
        model_id: 7,
        model_name: 'confirmed-model',
        before: { replicas: 1 },
        after: {},
        changed_fields: []
      }
    ]
  });
  await submitQuestion();
  const summary = document.querySelector('article')!.textContent!;
  assert.match(summary, /models.form.replicas 3/);
  assert.match(summary, /assistant.action.ready 3/);
  await act(async () => findButton('assistant.action.delete_model').click());
  assert.deepEqual(changes, [7]);
  assert.match(document.body.textContent!, /assistant.action.deleting/);
  assert.doesNotMatch(document.body.textContent!, /assistant.action.removed/);
  modelMissing = true;
  await act(async () => findButton('assistant.action.refreshOutcome').click());
  assert.deepEqual(changes, [7, 7]);
  assert.match(document.body.textContent!, /assistant.action.removed/);
  assert.equal(mutations().length, 1);
  const lastSignal = requestSignal;
  await act(async () => root.render(null));
  assert.equal(lastSignal?.aborted, true);
});

test('streams thinking as plain text and collapses each part when tools or text follow', async (t) => {
  await mount(t);
  const pending = Promise.withResolvers<AssistantReply>();
  chatResponse = pending.promise;
  let stream: ReadableStreamDefaultController<Uint8Array>;
  startStream = (controller) => {
    stream = controller;
    stream.enqueue(encode('thinking', '\n'));
  };
  await submitQuestion();
  const first = findButton('Thinking...');
  const panel = document.getElementById(first.getAttribute('aria-controls')!)!;
  assert.equal(first.getAttribute('aria-expanded'), 'true');
  assert.equal(panel.textContent, '\n');
  await act(async () =>
    stream.enqueue(encode('thinking', 'Check <b>memory</b>'))
  );
  assert.equal(panel.textContent, '\nCheck <b>memory</b>');
  assert.equal(panel.querySelector('b'), null);
  await act(async () =>
    stream.enqueue(encode('tool', { name: 'plan_deployment', call_id: '1:0' }))
  );
  assert.equal(first.textContent, 'Thought process');
  assert.equal(first.getAttribute('aria-expanded'), 'false');
  assert.ok(panel.hidden);
  await act(async () => stream.enqueue(encode('thinking', 'Compare options')));
  const second = findButton('Thinking...');
  assert.equal(second.getAttribute('aria-expanded'), 'true');
  assert.match(
    document.body.textContent!,
    /Thought process.*Plan deployment.*Thinking\.\.\.Compare options/
  );
  await act(async () => stream.enqueue(encode('text', 'Draft')));
  assert.equal(second.getAttribute('aria-expanded'), 'false');
  await act(async () => pending.resolve(reply));
  await act(async () => second.click());
  assert.equal(second.getAttribute('aria-expanded'), 'true');
  assert.match(document.body.textContent!, /Compare options/);
  assert.equal(first.getAttribute('aria-expanded'), 'false');
  await act(async () => second.click());
  assert.equal(second.getAttribute('aria-expanded'), 'false');
});

test('collapses active thinking on done but respects explicit toggles across updates', async (t) => {
  await mount(t);
  const pending = Promise.withResolvers<AssistantReply>();
  chatResponse = pending.promise;
  let stream: ReadableStreamDefaultController<Uint8Array>;
  startStream = (controller) => {
    stream = controller;
    stream.enqueue(encode('text', 'Draft prefix'));
    stream.enqueue(encode('thinking', 'Initial plan'));
  };
  await submitQuestion();
  const first = findButton('Thinking...');
  await act(async () => first.click());
  await act(async () => stream.enqueue(encode('thinking', ' updated')));
  assert.equal(first.getAttribute('aria-expanded'), 'false');
  await act(async () => first.click());
  await act(async () => {
    stream.enqueue(encode('tool', 'inspect_cluster_context'));
    stream.enqueue(encode('thinking', 'Final check'));
  });
  const last = findButton('Thinking...');
  assert.equal(first.getAttribute('aria-expanded'), 'true');
  await act(async () => pending.resolve(reply));
  assert.doesNotMatch(document.body.textContent!, /Draft prefix/);
  assert.ok(first.isConnected);
  assert.equal(first.getAttribute('aria-expanded'), 'true');
  assert.equal(last.textContent, 'Thought process');
  assert.equal(last.getAttribute('aria-expanded'), 'false');
  await act(async () => last.click());
  assert.match(document.body.textContent!, /Initial plan updated.*Final check/);
});

test('renders split stream text before done and retains it on failure', async (t) => {
  await mount(t);
  const pending = Promise.withResolvers<AssistantReply>();
  chatResponse = pending.promise;
  startStream = (controller) => {
    const packet = encode('text', 'partial answer');
    controller.enqueue(packet.slice(0, 13));
    controller.enqueue(packet.slice(13));
    controller.enqueue(encode('tool', 'plan_deployment'));
  };
  await submitQuestion();
  assert.match(document.body.textContent!, /partial answer/);
  assert.match(execution().textContent!, /Running · Plan deployment/);
  await act(async () => pending.reject(new Error('Upstream failed')));
  assert.match(document.body.textContent!, /partial answer.*Upstream failed/);
  assert.equal(mutations().length, 0);
});

test('reports cluster context inspection as the running tool task', async (t) => {
  await mount(t);
  const pending = Promise.withResolvers<AssistantReply>();
  chatResponse = pending.promise;
  startStream = (controller) =>
    controller.enqueue(encode('tool', 'inspect_cluster_context'));
  await submitQuestion();
  assert.match(execution().textContent!, /Running · Inspect cluster context/);
  await act(async () => pending.resolve(reply));
});

test('keeps the sent image and original log evidence after navigation', async (t) => {
  const root = await mount(t);
  context = {
    path: '/models/deployments/detail',
    model_id: 7,
    resource: 'instance',
    resource_id: 23,
    selected: 'engine',
    excerpt: 'old diagnostic',
    captured_at: '2026-12-03T00:00:00Z',
    restart: 'previous'
  };
  await act(async () => root.renderAssistant());
  await act(async () => findButton('upload').click());
  await submitQuestion();
  context = { path: '/resources/workers/detail', model_id: 8 };
  await act(async () => root.renderAssistant());
  await submitQuestion();
  const chat = chatRequests.at(-1)?.data;
  assert.equal(chat.context.model_id, 8);
  assert.equal(chat.messages[0].images[0], image);
  assert.deepEqual(chat.messages[0].evidence, {
    instance_id: 23,
    excerpt: 'old diagnostic',
    captured_at: '2026-12-03T00:00:00Z',
    container: 'engine',
    restart: 'previous'
  });
});

test('saves the evaluated configuration then restarts with one confirmation', async (t) => {
  await mount(t);
  const patch = {
    backend_parameters: ['--max-model-len', '8192'],
    env: { INFERENCE_TUNING: 'protected-field-value' },
    roles: [{ name: 'decode', replicas: 2 }]
  };
  chatResponse = Promise.resolve({
    ...reply,
    actions: [
      {
        type: 'update_model',
        model_id: 7,
        model_name: 'confirmed-model',
        before: {
          replicas: 1,
          backend_parameters: ['--max-model-len', '4096']
        },
        after: { ...patch, env: { INFERENCE_TUNING: '••••••' } },
        patch,
        can_restart: true,
        changed_fields: Object.keys(patch)
      }
    ]
  });
  await submitQuestion();
  assert.equal(mutations().length, 0);
  assert.doesNotMatch(document.body.textContent!, /protected-field-value/);
  const confirm = findButton('assistant.action.saveAndRestart');
  await act(async () => {
    confirm.click();
    confirm.click();
  });
  const writes = mutations();
  assert.deepEqual(
    writes.map((call) => call.arguments[0]),
    ['/models/7', '/models/7/restart']
  );
  const submittedConfig = (writes[0].arguments[1] as any).data;
  for (const key of Object.keys(patch)) {
    assert.deepEqual(submittedConfig[key], patch[key as keyof typeof patch]);
  }
  await submitQuestion();
  const receipts = chatRequests
    .at(-1)
    ?.data.messages.flatMap((message: any) =>
      message.receipt ? [message.receipt] : []
    );
  assert.deepEqual(receipts, [
    { model_id: 7, operation: 'update_model', state: 'savedConfiguration' },
    { model_id: 7, operation: 'restart_model', state: 'submitted' }
  ]);
});

for (const type of ['restart_model', 'update_model'] as const) {
  test(`observes the restart submitted by ${type} until ready`, async (t) => {
    const root = await mount(t);
    const fingerprint = 'a'.repeat(64);
    const restartingSince = new Date().toISOString();
    const base = {
      id: 7,
      replicas: 1,
      ready_replicas: 0,
      restarting_since: restartingSince
    };
    observedModel = { ...base, configuration_fingerprint: fingerprint };
    const instance = { id: 53, name: 'engine', state: 'starting' };
    observedInstances = [instance];

    const saveAndRestart = type === 'update_model';
    if (saveAndRestart) {
      savedFingerprint = fingerprint;
      modelFetch.mock.mockImplementationOnce(async () => base, 2);
    }
    const onReceipt = mock.fn();
    await act(async () =>
      root.render(
        h(ModelActionCard, {
          action: {
            type,
            model_id: 7,
            model_name: 'confirmed-model',
            configuration_fingerprint: savedFingerprint,
            before: { replicas: 1, description: 'old' },
            after: saveAndRestart ? { description: 'new' } : {},
            can_restart: saveAndRestart,
            changed_fields: saveAndRestart ? ['description'] : []
          },
          canDeploy: true,
          onReceipt
        })
      )
    );
    await act(async () =>
      findButton(
        saveAndRestart
          ? 'assistant.action.saveAndRestart'
          : 'assistant.action.restart_model'
      ).click()
    );
    assert.equal(modelFetch.mock.calls.length, 4);
    assert.deepEqual(modelFetch.mock.calls[2].arguments, [
      7,
      { method: 'GET', skipErrorHandler: true }
    ]);
    assert.match(document.body.textContent!, /assistant.progress.starting/);
    assert.doesNotMatch(
      document.body.textContent!,
      /assistant.progress.superseded/
    );

    const [modelStream, instanceStream] = watches.slice(-2);
    await act(async () =>
      instanceStream.handler([
        { type: 2, data: { ...instance, state: 'running' } }
      ])
    );
    await act(async () =>
      modelStream.handler([
        {
          type: 2,
          data: { ...observedModel, ready_replicas: 1, restarting_since: null }
        }
      ])
    );
    assert.match(
      document.body.textContent!,
      /assistant.progress.ready(?!Count)/
    );
    const receipts = onReceipt.mock.calls.map(
      ({ arguments: [, receipt] }) => receipt
    );
    assert.deepEqual(receipts.slice(-2), [
      {
        model_id: 7,
        operation: 'restart_model',
        state: 'submitted',
        configuration_fingerprint: fingerprint,
        restarting_since: restartingSince
      },
      {
        model_id: 7,
        operation: 'observe',
        state: 'ready',
        configuration_fingerprint: fingerprint,
        restarting_since: restartingSince
      }
    ]);
  });
}

test('keeps an accepted restart when the scope request fails', async (t) => {
  await mount(t);
  modelFetch.mock.mockImplementationOnce(async () => {
    throw new Error('Model detail unavailable');
  });
  assert.deepEqual(await restartSavedModel(7, 'saved-fingerprint'), {
    configuration_fingerprint: 'saved-fingerprint',
    restarting_since: undefined
  });
  assert.equal(mutations().length, 1);
});

test('attributes a new restart only when the previous restart timestamp is known', () => {
  const model = {
    id: 7,
    replicas: 1,
    ready_replicas: 0,
    restarting_since: '2026-12-04T01:00:00Z'
  };
  assert.equal(operationChanged({}, model), false);
  assert.equal(operationChanged({ restarting_since: null }, model), true);
  assert.equal(
    operationChanged({ restarting_since: '2026-12-03T01:00:00Z' }, model),
    true
  );
  assert.equal(
    operationChanged({ restarting_since: model.restarting_since }, model),
    false
  );
});

for (const outcome of [
  'save',
  'resume',
  'cancel',
  'save-fails',
  'resume-fails',
  'stale'
] as const) {
  test(`parameter card for a paused deployment: ${outcome}`, async (t) => {
    await mount(t);
    modelReplicas = 0;
    modelVersion = 'before-save';
    failSave = outcome === 'save-fails';
    failResume = outcome === 'resume-fails';
    const shouldResume = outcome !== 'save';
    const patch = {
      backend_parameters: [
        '--max-model-len=2048',
        '--gpu-memory-utilization=0.85'
      ]
    };
    const action: ModelAction = {
      type: 'update_model',
      model_id: 7,
      model_name: 'confirmed-model',
      before: {
        replicas: 0,
        ready_replicas: 0,
        backend_parameters: [
          '--max-model-len=2048',
          '--gpu-memory-utilization=0.7'
        ],
        image_name: null
      },
      after: {
        ...patch,
        image_name: null,
        ...(shouldResume && { replicas: 2 })
      },
      patch,
      changed_fields: [
        'backend_parameters',
        'image_name',
        ...(shouldResume ? ['replicas'] : [])
      ],
      expected_updated_at: 'before-save',
      parameter_changes: [
        {
          flag: '--gpu-memory-utilization',
          before: ['--gpu-memory-utilization=0.7'],
          after: ['--gpu-memory-utilization=0.85']
        }
      ],
      resume_replicas: shouldResume ? 2 : undefined
    };
    chatResponse = Promise.resolve({ ...reply, actions: [action] });
    await submitQuestion();
    const changes = Array.from(
      document.querySelectorAll<HTMLTableRowElement>('article table tbody tr'),
      (row) => Array.from(row.cells, ({ textContent }) => textContent)
    );
    assert.deepEqual(changes.at(-1), [
      'models.form.backend_parameters',
      '--gpu-memory-utilization=0.7',
      '--gpu-memory-utilization=0.85'
    ]);
    assert.doesNotMatch(
      document.body.textContent!,
      /--max-model-len|image_name|models\.form\.backend_version/
    );
    if (shouldResume)
      assert.deepEqual(changes[0], ['models.form.replicas', '0', '2']);
    assert.equal(mutations().length, 0);
    const key =
      outcome === 'cancel'
        ? 'cancel'
        : shouldResume
          ? 'saveAndResume'
          : 'saveConfiguration';
    if (outcome === 'stale') modelVersion = 'changed-elsewhere';
    await act(async () => {
      const button = findButton(`assistant.action.${key}`);
      button.click();
      button.click();
    });
    const writes = mutations();
    if (outcome === 'stale') {
      assert.equal(writes.length, 0);
      assert.equal(
        document.querySelector('article [data-type="warning"]')?.textContent,
        'assistant.action.changed'
      );
    }
    if (outcome === 'stale' || failResume) {
      const buttons = Array.from(document.querySelectorAll('article button'));
      assert.ok(
        !buttons.some((button) =>
          [`assistant.action.${key}`, 'assistant.action.adjust'].includes(
            button.textContent ?? ''
          )
        )
      );
    }
    if (outcome === 'stale') return;
    if (outcome === 'cancel') {
      assert.equal(writes.length, 0);
      return;
    }
    assert.equal(writes.length, shouldResume && !failSave ? 2 : 1);
    assert.equal((writes[0].arguments[1] as any).data.replicas, undefined);
    if (writes.length === 2) {
      const scale = writes[1].arguments[1] as any;
      assert.equal(scale.data.replicas, 2);
      assert.equal(
        scale.headers['X-GPUStack-Expected-Updated-At'],
        'after-save'
      );
    }
    assert.equal(modelReplicas, outcome === 'resume' ? 2 : 0);
    if (failSave) {
      const notice = () =>
        document.querySelector('article [data-type="error"]');
      assert.match(
        notice()?.textContent ?? '',
        /assistant.action.failed.*Save rejected/
      );
      assert.equal(
        document.querySelector('article header [role="status"]')?.textContent,
        'assistant.action.pending'
      );
      assert.equal(findButton(`assistant.action.${key}`).disabled, false);
      await act(async () => findButton('assistant.action.adjust').click());
      const editor = document.querySelector('article textarea');
      assert.ok(editor && !editor.disabled && !editor.readOnly);

      failSave = false;
      await act(async () => findButton(`assistant.action.${key}`).click());
      assert.equal(notice(), null);
      assert.equal(mutations().length, 3);
      assert.equal(modelReplicas, 2);
      await submitQuestion();
      const states = chatRequests
        .at(-1)
        ?.data.messages.flatMap(
          ({ receipt }: { receipt?: { state: string } }) =>
            receipt ? [receipt.state] : []
        );
      assert.ok(states.includes('resumeAccepted'));
      assert.ok(!states.includes('failed'));
    }
    if (failResume) {
      assert.match(
        document.body.textContent!,
        /assistant.action.resumeFailedAfterSave.*Resume rejected/
      );
      assert.doesNotMatch(
        document.body.textContent!,
        /assistant.action.resumeAccepted/
      );
    }
  });
}

test('labels a version clear and displays role parameters individually', async (t) => {
  await mount(t);
  const role = { name: 'decode', replicas: 3, backend: 'vLLM' };
  chatResponse = Promise.resolve({
    ...reply,
    actions: [
      {
        type: 'update_model',
        model_id: 7,
        model_name: 'confirmed-model',
        before: {
          backend_version: '0.34.0',
          roles: [
            { ...role, backend_parameters: ['--limit=4', '--unchanged=6'] }
          ]
        },
        after: {
          backend_version: null,
          roles: [
            { ...role, backend_parameters: ['--limit=8', '--unchanged=6'] }
          ]
        },
        changed_fields: ['backend_version', 'roles'],
        parameter_changes: [
          {
            role: 'decode',
            flag: '--limit',
            before: ['--limit=4'],
            after: ['--limit=8']
          }
        ]
      }
    ]
  });
  await submitQuestion();
  const changes = Array.from(
    document.querySelectorAll<HTMLTableRowElement>('article table tbody tr'),
    (row) => Array.from(row.cells, ({ textContent }) => textContent)
  );
  assert.deepEqual(changes, [
    ['models.form.backendVersion', '0.34.0', '–'],
    [
      'models.form.roles.decode · models.form.backend_parameters',
      '--limit=4',
      '--limit=8'
    ]
  ]);
  assert.doesNotMatch(
    document.body.textContent!,
    /backend_version|--unchanged|\{"name":"decode"/
  );
  assert.equal(mutations().length, 0);
});

const groups = () => [
  ...document.querySelectorAll<HTMLElement>(
    '[role="group"][aria-label="assistant.executionSteps"]'
  )
];
const execution = () => groups()[0];
const toggleSteps = async (group = execution()) =>
  act(async () => group.querySelector('button')!.click());

test('preserves accepted process text, groups adjacent calls and keeps the canonical answer in history', async (t) => {
  await mount(t);
  const pending = Promise.withResolvers<AssistantReply>();
  chatResponse = pending.promise;
  startStream = (controller) => {
    controller.enqueue(encode('text', 'Rejected model prefix'));
    controller.enqueue(encode('text_commit', ''));
    controller.enqueue(encode('text', 'Placement analysis'));
    controller.enqueue(encode('text_commit', 'Placement analysis'));
    controller.enqueue(
      encode('tool', { name: 'plan_deployment', call_id: '1:0' })
    );
    controller.enqueue(
      encode('tool_result', {
        name: 'plan_deployment',
        call_id: '1:0',
        ok: true
      })
    );
    controller.enqueue(encode('tool', { name: 'new_tool', call_id: '1:1' }));
    controller.enqueue(
      encode('tool_result', { name: 'new_tool', call_id: '1:1', ok: true })
    );
    controller.enqueue(encode('text_commit', 'Checking the catalog.'));
    controller.enqueue(
      encode('tool', { name: 'search_catalog', call_id: '2:0' })
    );
    controller.enqueue(
      encode('tool_result', {
        name: 'search_catalog',
        call_id: '2:0',
        ok: true,
        summary: {
          kind: 'catalog',
          total: 12,
          page: 2,
          shown: 4,
          truncated: true,
          entries: ['Qwen3']
        }
      })
    );
    controller.enqueue(encode('text', reply.message));
  };

  await submitQuestion();
  assert.equal(groups().length, 2);
  assert.match(
    document.body.textContent!,
    /Placement analysis.*Completed 2 actions.*Checking the catalog.*Completed 1 action/
  );
  assert.doesNotMatch(
    document.body.textContent!,
    /Rejected model prefix|plan_deployment|new_tool/
  );
  const row = execution().querySelector('button')!;
  assert.equal(row.getAttribute('aria-expanded'), 'false');
  assert.equal(
    row.getAttribute('aria-controls'),
    execution().querySelector('ol')!.id
  );
  await toggleSteps();
  await toggleSteps(groups()[1]);
  assert.deepEqual(
    groups().map((group) => group.querySelectorAll('li').length),
    [2, 1]
  );
  assert.match(
    document.body.textContent!,
    /Placement analysis.*Plan deploymentCompletedplan_deployment.*Run a toolCompletednew_tool.*Checking the catalog.*12 catalog matches.*Page 2 · 4 shown.*search_catalog.*Qwen3/
  );
  assert.equal(execution().querySelectorAll('button').length, 1);
  assert.doesNotMatch(
    document.body.textContent!,
    /Parallel checks|No additional result|Technical details/
  );
  await act(async () => pending.resolve(reply));
  assert.equal(row.getAttribute('aria-expanded'), 'true');
  assert.deepEqual(
    [...execution().querySelectorAll('code')].map((node) => node.textContent),
    ['plan_deployment', 'new_tool']
  );
  assert.equal(document.body.textContent!.split(reply.message).length - 1, 1);
  startStream = () => {};
  await submitQuestion();
  const prior = chatRequests.at(-1)?.data.messages[1];
  assert.equal(prior.content, reply.message);
  assert.doesNotMatch(
    JSON.stringify(prior),
    /Placement analysis|Checking the catalog|plan_deployment|new_tool/
  );
});

test('merges only explicitly linked attempts and keeps recovery details open across results', async (t) => {
  await mount(t);
  const pending = Promise.withResolvers<AssistantReply>();
  chatResponse = pending.promise;
  let stream: ReadableStreamDefaultController<Uint8Array>;
  const name = 'plan_deployment';
  startStream = (controller) => {
    stream = controller;
    stream.enqueue(encode('tool', { name, call_id: '1:0' }));
    stream.enqueue(
      encode('tool_result', {
        name,
        call_id: '1:0',
        ok: false,
        error: 'Invalid cluster',
        retryable: true
      })
    );
  };
  await submitQuestion();
  const markers = () =>
    [...execution().querySelectorAll('[data-status]')].map((marker) =>
      marker.getAttribute('data-status')
    );
  assert.equal(execution().dataset.status, 'retrying');
  assert.doesNotMatch(execution().textContent!, /Invalid cluster/);
  const row = execution().querySelector('button')!;
  await act(async () => row.click());
  assert.match(execution().textContent!, /Invalid cluster/);
  await act(async () =>
    stream.enqueue(encode('tool', { name, call_id: '2:0', retry_of: '1:0' }))
  );
  assert.deepEqual(markers(), ['retrying']);
  assert.equal(row.getAttribute('aria-expanded'), 'true');
  await act(async () => {
    stream.enqueue(
      encode('tool_result', {
        name,
        call_id: '2:0',
        ok: false,
        error: 'Invalid version',
        retryable: true
      })
    );
    stream.enqueue(encode('tool', { name, call_id: '3:0', retry_of: '2:0' }));
    stream.enqueue(encode('tool_result', { name, call_id: '3:0', ok: true }));
  });
  assert.match(row.textContent!, /Completed 1 action/);
  assert.match(
    execution().textContent!,
    /Retried 2 times.*First error · Invalid cluster/
  );
  assert.doesNotMatch(row.textContent!, /Invalid cluster|Invalid version/);
  await act(async () => {
    stream.enqueue(encode('tool', { name, call_id: '4:0' }));
    stream.enqueue(
      encode('tool_result', {
        name,
        call_id: '4:0',
        ok: false,
        error: 'Unrelated error'
      })
    );
    stream.enqueue(encode('tool', { name, call_id: '5:0' }));
    stream.enqueue(encode('tool_result', { name, call_id: '5:0', ok: true }));
    pending.resolve(reply);
  });
  assert.deepEqual(markers(), ['succeeded', 'failed', 'succeeded']);
  assert.equal(execution().querySelectorAll('li').length, 3);
  assert.match(row.textContent!, /Plan deployment · Unrelated error/);
  assert.match(execution().textContent!, /Unrelated error/);
  assert.doesNotMatch(row.textContent!, /Invalid cluster|Invalid version/);
});

test('preserves a business warning without treating unrecovered work as successful', async (t) => {
  await mount(t);
  const pending = Promise.withResolvers<AssistantReply>();
  chatResponse = pending.promise;
  startStream = (stream) => {
    stream.enqueue(encode('tool', 'plan_deployment'));
    stream.enqueue(
      encode('tool_result', {
        name: 'plan_deployment',
        ok: false,
        warning: true,
        summary: {
          kind: 'placement',
          total: 1,
          entries: ['Prod · AWQ'],
          reasons: ['AWQ preflight check did not pass']
        }
      })
    );
    stream.enqueue(encode('tool', 'search_catalog'));
    stream.enqueue(
      encode('tool_result', {
        name: 'search_catalog',
        ok: false,
        retryable: true,
        error: 'Invalid page'
      })
    );
  };
  await submitQuestion();
  await act(async () => pending.resolve(reply));
  assert.match(
    execution().textContent!,
    /AWQ preflight check did not pass.*1 unfinished/
  );
  await toggleSteps();
  const rows = [...execution().querySelectorAll('li')];
  assert.equal(rows[0].dataset.status, 'warning');
  assert.match(
    rows[0].textContent!,
    /AWQ preflight check did not pass.*Prod · AWQ/
  );
  assert.equal(rows[1].dataset.status, 'unfinished');
  assert.match(rows[1].textContent!, /Invalid page/);
});

test('updates the single live summary and keeps independent log scopes in call order', async (t) => {
  await mount(t);
  const pending = Promise.withResolvers<AssistantReply>();
  chatResponse = pending.promise;
  const name = 'get_model_instance_logs';
  let stream: ReadableStreamDefaultController<Uint8Array>;
  startStream = (controller) => {
    stream = controller;
    stream.enqueue(
      encode('tool', {
        name,
        call_id: '1:0',
        scope: { instance_id: 42, log_round: 'current' }
      })
    );
    stream.enqueue(
      encode('tool', {
        name,
        call_id: '1:1',
        scope: { instance_id: 42, log_round: 'previous' }
      })
    );
    stream.enqueue(
      encode('tool', {
        name: 'get_model_metrics',
        call_id: '1:2',
        scope: { model_id: 7 }
      })
    );
  };
  await submitQuestion();
  const header = execution().querySelector('button')!;
  assert.match(
    header.textContent!,
    /Running · Read instance logs \(3 running\)/
  );
  await toggleSteps();
  assert.match(
    execution().textContent!,
    /Instance #42 · Current run · Running.*Instance #42 · Previous run · Running/
  );
  await act(async () =>
    stream.enqueue(
      encode('tool_result', {
        name,
        call_id: '1:1',
        ok: true,
        summary: {
          kind: 'logs',
          instance_id: 42,
          log_round: 'previous',
          kept_lines: 80,
          truncated: true
        }
      })
    )
  );
  assert.match(header.textContent!, /2 running/);
  await act(async () =>
    stream.enqueue(
      encode('tool_result', {
        name,
        call_id: '1:0',
        ok: false,
        error: 'Log fetch timed out.',
        error_kind: 'timeout'
      })
    )
  );
  assert.match(
    header.textContent!,
    /Read instance logs · Read timed out.*Running · Read model metrics/
  );
  await act(async () => {
    stream.enqueue(
      encode('tool_result', {
        name: 'get_model_metrics',
        call_id: '1:2',
        ok: false,
        error_kind: 'forbidden',
        error: 'HTTP 403'
      })
    );
    pending.resolve(reply);
  });
  assert.equal(header.getAttribute('aria-expanded'), 'true');
  assert.match(
    header.textContent!,
    /Read instance logs · Read timed out, 1 more issue/
  );
  const rows = execution().querySelectorAll('li');
  assert.equal(rows.length, 3);
  assert.match(
    rows[0].textContent!,
    /Instance #42 · Current run · Read timed outget_model_instance_logs/
  );
  assert.match(
    rows[1].textContent!,
    /Instance #42 · Previous run · 80 lines extracted · Partial resultsget_model_instance_logs/
  );
  assert.match(
    rows[2].textContent!,
    /Model #7 · Permission deniedget_model_metrics.*HTTP 403/
  );
  await toggleSteps();
  assert.equal(header.getAttribute('aria-expanded'), 'false');
  assert.doesNotMatch(
    execution().textContent!,
    /get_model_metrics|Instance #42/
  );
});

test('keeps a partial log error next to the affected run when one call reads both runs', async (t) => {
  await mount(t);
  startStream = (stream) =>
    stream.enqueue(
      encode('tool_result', {
        name: 'get_model_instance_logs',
        ok: false,
        error_kind: 'timeout',
        error: 'Log fetch timed out.',
        summary: {
          kind: 'logs',
          instance_id: 42,
          log_round: 'current',
          kept_lines: 7,
          previous_error: 'Log fetch timed out.'
        }
      })
    );
  await submitQuestion();
  assert.match(execution().textContent!, /Read instance logs · Read timed out/);
  await toggleSteps();
  assert.match(
    execution().querySelector('li')!.textContent!,
    /Instance #42 · Current run · 7 lines extracted · Previous run · Read timed out/
  );
});

test('distinguishes an empty result, a count and a legacy response without details', async (t) => {
  await mount(t);
  startStream = (stream) => {
    for (const [i, total] of [0, 2, undefined].entries()) {
      if (i) stream.enqueue(encode('text_commit', 'Next.'));
      stream.enqueue(
        encode('tool_result', {
          name: 'get_deployments',
          call_id: String(i),
          ok: true,
          summary:
            total === undefined
              ? undefined
              : { kind: 'deployments', total, instances: 3 }
        })
      );
    }
  };
  await submitQuestion();
  const [empty, found, legacy] = groups();
  assert.match(empty.textContent!, /No matching deployments/);
  assert.match(legacy.textContent!, /Completed 1 action/);
  await toggleSteps(found);
  await toggleSteps(legacy);
  assert.match(found.textContent!, /Found 2 deployments · 3 instances/);
  assert.match(legacy.textContent!, /List deploymentsCompletedget_deployments/);
  assert.doesNotMatch(legacy.textContent!, /No matching deployments/);
});

test('does not retain uncommitted text when a legacy server supplies a canonical answer', async (t) => {
  await mount(t);
  const pending = Promise.withResolvers<AssistantReply>();
  chatResponse = pending.promise;
  startStream = (controller) => {
    controller.enqueue(encode('text', 'provisional narrative'));
    controller.enqueue(encode('tool', 'plan_deployment'));
    controller.enqueue(encode('text', 'unverified generated confirmation'));
  };
  await submitQuestion();
  assert.match(
    document.body.textContent!,
    /provisional narrative.*Plan deployment.*unverified generated confirmation/
  );
  await act(async () => pending.resolve(reply));
  assert.doesNotMatch(
    document.body.textContent!,
    /provisional narrative|unverified generated confirmation/
  );
  assert.ok(document.body.textContent!.includes(reply.message));
});

test('localizes tool labels while streaming and distinguishes missing results when stopped', async (t) => {
  await mount(t);
  const pending = Promise.withResolvers<AssistantReply>();
  chatResponse = pending.promise;
  const tools = [
    ['ask_user_questions', 'Ask clarifying questions'],
    ['inspect_model_instance', 'Inspect model instance'],
    ['get_model_instance_logs', 'Read instance logs'],
    ['get_resource_metrics', 'Read resource metrics'],
    ['get_benchmarks', 'Read benchmark results'],
    ['propose_benchmark', 'Prepare benchmark proposal']
  ];
  startStream = (controller) => {
    for (const [tool] of tools) controller.enqueue(encode('tool', tool));
  };
  await submitQuestion();
  assert.match(
    execution().textContent!,
    /Ask clarifying questions \(6 running\)/
  );
  await toggleSteps();
  for (const [, label] of tools)
    assert.ok(execution().textContent!.includes(label + 'Running'));
  await act(async () => findButton('assistant.stop').click());
  assert.match(execution().textContent!, /Generation stopped · 6 unfinished/);
  assert.equal(
    document.body.textContent!.split('Generation stopped').length,
    2
  );
  assert.equal(execution().querySelectorAll('li').length, tools.length);
  for (const [, label] of tools)
    assert.ok(execution().textContent!.includes(label + 'Unfinished'));
});

test('hides execution steps for a text-only stream', async (t) => {
  await mount(t);
  const pending = Promise.withResolvers<AssistantReply>();
  chatResponse = pending.promise;
  startStream = (controller) =>
    controller.enqueue(encode('text', 'Let me check that'));

  await submitQuestion();
  assert.match(document.body.textContent!, /Let me check that/);
  assert.ok(!execution());

  await act(async () =>
    pending.resolve({ ...reply, message: 'Answer', actions: [] })
  );
  assert.match(document.body.textContent!, /Answer/);
  assert.ok(!execution());
});

for (const changed of [
  { configuration_fingerprint: 'changed' },
  { restarting_since: '2026-12-04T01:00:00Z' }
]) {
  test(`stops attribution on later ${Object.keys(changed)[0]}`, async (t) => {
    await mount(t);
    const fingerprint = 'a'.repeat(64);
    const base = {
      id: 42,
      replicas: 1,
      ready_replicas: 0,
      configuration_fingerprint: fingerprint,
      restarting_since: null
    };
    createResponse = Promise.resolve(base);
    observedModel = base;
    observedInstances = [
      { id: 53, name: 'engine', state: 'downloading', download_progress: 2 }
    ];
    await submitQuestion();
    await act(async () => findButton('assistant.deploy.confirm').click());
    const [modelStream, instanceStream] = watches.slice(-2);
    await act(async () =>
      instanceStream.handler([
        { type: 2, data: { ...observedInstances[0], download_progress: 20 } }
      ])
    );
    await expandInstanceDetails();
    assert.match(document.body.textContent!, /20%/);
    assert.equal(modelFetch.mock.calls.length, 1);
    await act(async () =>
      modelStream.handler([{ type: 2, data: { ...base, ...changed } }])
    );
    assert.match(document.body.textContent!, /assistant.progress.superseded/);
    assert.doesNotMatch(
      document.body.textContent!,
      /assistant.progress.ready(?!Count)/
    );
    assert.equal(modelStream.cancel.mock.calls.length, 1);
    assert.equal(instanceStream.cancel.mock.calls.length, 1);
    await submitQuestion();
    const { messages } = chatRequests.at(-1)!.data;
    assert.ok(
      messages.some((item: any) => item.receipt?.state === 'superseded')
    );
    assert.ok(!messages.some((item: any) => item.receipt?.state === 'ready'));
  });
}

const pdInstances = ['prefill', 'decode', 'router'].map((role, i) => ({
  id: i + 6,
  name: `engine-${i + 6}`,
  role,
  state: role === 'router' ? 'starting' : 'running',
  state_message: '',
  download_progress: 100
}));
const pdModel = {
  id: 42,
  replicas: 1,
  ready_replicas: 2,
  state: 'partial',
  role_status: {
    router: { desired: 1, ready: 0 },
    decode: { desired: 1, ready: 1 },
    prefill: { desired: 1, ready: 1 }
  }
};
const runningPDInstances = pdInstances.map((instance) => ({
  ...instance,
  state: 'running'
}));
const runningPDModel = {
  ...pdModel,
  ready_replicas: 3,
  state: 'running',
  role_status: { ...pdModel.role_status, router: { desired: 1, ready: 1 } }
};

test('requires every PD role and backend router registration for readiness', () => {
  assert.equal(describeDeployment(pdModel, pdInstances).kind, 'partial');
  assert.equal(
    describeDeployment(
      {
        ...runningPDModel,
        state: 'partial',
        state_message: 'waiting for upstream registration'
      },
      runningPDInstances
    ).kind,
    'partial'
  );
  assert.equal(
    describeDeployment(runningPDModel, runningPDInstances).kind,
    'ready'
  );
  assert.equal(
    describeDeployment({ ...runningPDModel, stale: true }, runningPDInstances)
      .kind,
    'stale'
  );
});

test('honors the PD readiness policy and derives per-role counts when status is absent', () => {
  const model = {
    ...runningPDModel,
    role_status: {
      ...runningPDModel.role_status,
      prefill: { desired: 2, ready: 1 }
    }
  };
  const roles = Object.entries(model.role_status).map(([name, status]) => ({
    name,
    replicas: status.desired
  }));
  for (const source of [model, { ...model, role_status: {}, roles }]) {
    const full = describeDeployment(
      { ...source, disaggregation: { readiness: 'all' } },
      runningPDInstances
    );
    assert.equal(full.kind, 'partial');
    assert.deepEqual(full.roleStatus, model.role_status);
    const any = describeDeployment(
      { ...source, state: null, disaggregation: { readiness: 'any_per_role' } },
      runningPDInstances
    );
    assert.equal(any.kind, 'partial');
  }
});

test('prioritizes blocked, paused, restart and download states for PD deployments', () => {
  const withRouterState = (state: string, state_message = '') => [
    ...pdInstances.slice(0, 2),
    { ...pdInstances[2], state, state_message }
  ];
  assert.equal(
    describeDeployment(pdModel, withRouterState('error')).kind,
    'blocked'
  );
  assert.equal(
    describeDeployment(pdModel, withRouterState('unreachable')).kind,
    'blocked'
  );
  assert.equal(
    describeDeployment(pdModel, withRouterState('pending', 'No GPU')).kind,
    'blocked'
  );
  assert.equal(
    describeDeployment({ ...pdModel, state: 'error', replicas: 0 }, []).kind,
    'blocked'
  );
  assert.equal(
    describeDeployment({ ...pdModel, replicas: 0 }, pdInstances).kind,
    'pausing'
  );
  assert.equal(
    describeDeployment({ ...pdModel, replicas: 0 }, []).kind,
    'paused'
  );
  assert.equal(
    describeDeployment(
      { ...runningPDModel, restarting_since: new Date().toISOString() },
      runningPDInstances
    ).kind,
    'starting'
  );
  assert.equal(
    describeDeployment(pdModel, withRouterState('downloading')).kind,
    'downloading'
  );
});

test('distinguishes servability from a completed scale operation', () => {
  const instance = { ...runningPDInstances[0], role: null };
  const model = { state: 'running', replicas: 2, ready_replicas: 1 };
  assert.equal(describeDeployment(model, [instance]).kind, 'serving');
  assert.equal(
    describeDeployment({ ...model, state: 'pending', replicas: 1 }, [instance])
      .kind,
    'waiting'
  );
  const scaling = {
    ...runningPDModel,
    role_status: {
      ...runningPDModel.role_status,
      decode: { desired: 1, ready: 1, draining: 1 }
    }
  };
  assert.equal(describeDeployment(scaling, runningPDInstances).kind, 'serving');
});

test('keeps standalone replica and running-instance readiness checks', () => {
  const model = { replicas: 1, ready_replicas: 1 };
  const instance = { ...pdInstances[0], role: null };
  assert.equal(describeDeployment(model, [instance]).kind, 'ready');
  assert.equal(
    describeDeployment({ ...model, stale: true }, [instance]).kind,
    'stale'
  );
  assert.equal(
    describeDeployment({ ...model, state: 'partial' }, [instance]).kind,
    'waiting'
  );
  assert.equal(
    describeDeployment(model, [{ ...instance, state: 'starting' }]).kind,
    'starting'
  );
  assert.equal(
    describeDeployment({ ...model, ready_replicas: 0 }, [instance]).kind,
    'waiting'
  );
});

test('shows PD role progress and keeps watching until ready before emitting a receipt', async (t) => {
  await mount(t);
  observedModel = pdModel;
  observedInstances = pdInstances;
  await submitQuestion();
  await act(async () => findButton('assistant.deploy.confirm').click());
  const [modelStream, instanceStream] = watches.slice(-2);
  const progress = document.querySelector('[data-type="info"]')!;
  assert.match(progress.textContent!, /assistant.progress.partial/);
  assert.match(
    progress.textContent!,
    /models.form.roles.prefill1 \/ 1 readymodels.form.roles.decode1 \/ 1 readymodels.form.roles.router0 \/ 1 ready/
  );
  await expandInstanceDetails();
  assert.match(
    document.querySelector('article details')?.textContent ?? '',
    /engine-8 · #8models.form.roles.router/
  );
  assert.doesNotMatch(
    progress.textContent!,
    /2\/1|assistant.progress.ready(?!Count)/
  );
  assert.equal(modelStream.cancel.mock.calls.length, 0);
  await submitQuestion();
  assert.ok(
    !chatRequests
      .at(-1)!
      .data.messages.some(
        (entry: any) => entry.receipt?.operation === 'observe'
      )
  );
  await act(async () =>
    instanceStream.handler([{ type: 2, data: runningPDInstances[2] }])
  );
  assert.match(progress.textContent!, /assistant.progress.partial/);
  await act(async () =>
    modelStream.handler([
      { type: 2, data: { ...runningPDModel, degradations: ['ratio_unmet'] } }
    ])
  );
  const ready = document.querySelector('[data-type="success"]')!;
  assert.match(ready.textContent!, /assistant.progress.ready(?!Count)/);
  assert.match(ready.textContent!, /models.pd.degraded.ratio/);
  assert.equal(modelStream.cancel.mock.calls.length, 1);
  await submitQuestion();
  assert.ok(
    chatRequests
      .at(-1)!
      .data.messages.some(
        (entry: any) =>
          entry.receipt?.operation === 'observe' &&
          entry.receipt.state === 'ready'
      )
  );
});

test('shows the hybrid fallback and ratio warnings while an engine role is unreachable', async (t) => {
  await mount(t);
  observedModel = {
    ...runningPDModel,
    ready_replicas: 2,
    role_status: {
      ...runningPDModel.role_status,
      prefill: { desired: 1, ready: 0 },
      decode: { desired: 2, ready: 1 }
    },
    degradations: ['ratio_unmet', 'hybrid_fallback']
  };
  observedInstances = [
    ...runningPDInstances.map((instance) =>
      instance.role === 'prefill'
        ? { ...instance, state: 'unreachable' }
        : instance
    ),
    { ...runningPDInstances[1], id: 9, state: 'error' }
  ];

  await submitQuestion();
  await act(async () => findButton('assistant.deploy.confirm').click());

  const progress = document.querySelector('[data-type="info"]')!;
  assert.match(progress.textContent!, /assistant\.progress\.serving/);
  assert.match(progress.textContent!, /models\.pd\.degraded\.ratio/);
  assert.match(progress.textContent!, /models\.pd\.degraded\.hybridFallback/);
  assert.doesNotMatch(progress.textContent!, /hybrid_fallback/);

  const failedRouter = observedInstances.map((instance) =>
    instance.role === 'router' ? { ...instance, state: 'error' } : instance
  );
  assert.equal(describeDeployment(observedModel, failedRouter).kind, 'blocked');
});

test('distinguishes a scheduled idle deployment from a requested pause', () => {
  const model = { replicas: 0, ready_replicas: 0 };
  const scaling_schedule = { enabled: true, rules: [] };
  assert.equal(
    describeDeployment({ ...model, scaling_schedule }, []).kind,
    'waitingForSchedule'
  );
  assert.equal(
    describeDeployment(
      { ...model, scaling_schedule: { ...scaling_schedule, paused: true } },
      []
    ).kind,
    'paused'
  );
});

test('reports a pause only after the last instance exits, including on reconnect', async (t) => {
  await mount(t);
  observedModel = { id: 42, replicas: 0, ready_replicas: 1 };
  const instance = { id: 53, name: 'stopping', state: 'running' };
  observedInstances = [instance];
  await submitQuestion();
  await act(async () => findButton('assistant.deploy.confirm').click());
  const [modelStream, instanceStream] = watches.slice(-2);
  assert.match(document.body.textContent!, /assistant.progress.pausing/);
  await act(async () => instanceStream.beforeReconnect());
  assert.equal(modelStream.cancel.mock.callCount(), 0);
  assert.doesNotMatch(document.body.textContent!, /assistant.progress.paused/);
  await act(async () => instanceStream.handler([{ type: 3, data: instance }]));
  assert.match(document.body.textContent!, /assistant.progress.paused/);
  assert.equal(instanceStream.cancel.mock.callCount(), 1);
  await submitQuestion();
  assert.deepEqual(
    chatRequests
      .at(-1)!
      .data.messages.flatMap((entry: any) =>
        entry.receipt?.operation === 'observe' ? [entry.receipt.state] : []
      ),
    ['paused']
  );
});

test('reconnect rebuilds the instance snapshot, and same-config automatic retry can become ready', async (t) => {
  await mount(t);
  const model = {
    id: 42,
    replicas: 1,
    ready_replicas: 0,
    configuration_fingerprint: 'a'.repeat(64)
  };
  createResponse = Promise.resolve(model);
  observedModel = model;
  const retry = { id: 54, name: 'retained-engine', state: 'starting' };
  observedInstances = [
    retry,
    { id: 53, name: 'removed-engine', state: 'downloading' }
  ];
  await submitQuestion();
  await act(async () => findButton('assistant.deploy.confirm').click());
  const [modelStream, instanceStream] = watches.slice(-2);
  await expandInstanceDetails();
  assert.match(document.body.textContent!, /removed-engine/);
  observedInstances = [retry];
  await act(async () => instanceStream.beforeReconnect());
  await act(async () => instanceStream.handler([{ type: 1, data: retry }]));
  assert.doesNotMatch(document.body.textContent!, /removed-engine/);
  await act(async () => {
    instanceStream.handler([
      { type: 2, data: { ...retry, state: 'running', restart_count: 1 } }
    ]);
    modelStream.handler([{ type: 2, data: { ...model, ready_replicas: 1 } }]);
  });
  assert.match(document.body.textContent!, /assistant.progress.ready(?!Count)/);
  assert.equal(modelStream.cancel.mock.calls.length, 1);
});

test('new conversations isolate late deployment receipts, targets and busy counts', async (t) => {
  await mount(t);
  const old = Promise.withResolvers<{ id: number }>();
  createResponse = old.promise;
  await submitQuestion();
  await act(async () => findButton('assistant.deploy.confirm').click());
  assert.ok(findButton('assistant.openInNewTab').disabled);
  await act(async () => findButton('assistant.newConversation').click());
  assert.equal(findButton('assistant.openInNewTab').disabled, false);
  const current = Promise.withResolvers<{ id: number }>();
  createResponse = current.promise;
  await submitQuestion();
  assert.notEqual(
    chatRequests[0].data.conversation_id,
    chatRequests[1].data.conversation_id
  );
  await act(async () => findButton('assistant.deploy.confirm').click());
  await act(async () => old.resolve({ id: 42 }));
  assert.ok(findButton('assistant.openInNewTab').disabled);
  assert.doesNotMatch(chatBody().textContent!, /#42/);
  await submitQuestion();
  const { data } = chatRequests[2];
  assert.equal(data.conversation_id, chatRequests[1].data.conversation_id);
  assert.equal(data.context.deployment_id, undefined);
  assert.deepEqual(
    data.messages.map((message: any) => message.content),
    [question, reply.message, question]
  );
  await act(async () => current.resolve({ id: 53 }));
  assert.equal(findButton('assistant.openInNewTab').disabled, false);
  assert.equal(callsTo('/models').length, 2);
  assert.match(chatBody().textContent!, /#53/);
});

test('bounds assistant replies and receipts only in request history and rejects oversized user input', async (t) => {
  await mount(t);
  const long = '🥑'.repeat(12001);
  chatResponse = Promise.resolve({
    ...benchmarkReply,
    message: long + 'full reply',
    actions: [
      {
        ...benchmarkAction,
        payload: { ...benchmarkAction.payload, name: long + 'full receipt' }
      }
    ]
  });
  await submitQuestion();
  await act(async () => findButton('Create benchmark').click());
  await enterText(composer(), long);
  await act(async () => findButton('assistant.send').click());
  assert.equal(chatRequests.length, 1);
  assert.equal(composer().value, long);
  assert.match(chatBody().textContent!, /assistant.attachment.messageTooLong/);
  chatResponse = Promise.resolve(benchmarkReply);
  await submitQuestion();
  const [, answer, receipt, current] = chatRequests[1].data.messages;
  assert.equal(answer.content, '🥑'.repeat(11999) + '…');
  assert.equal(Array.from(receipt.content).length, 12000);
  assert.equal(receipt.receipt.operation, 'create_benchmark');
  assert.equal(current.content, question);
  assert.ok(chatBody().textContent!.includes(long + 'full reply'));
  assert.ok(chatBody().textContent!.includes(long + 'full receipt'));
});

const renderStandalone = async (
  t: TestContext,
  root: Awaited<ReturnType<typeof mount>>,
  url = 'http://localhost/#/assistant'
) => {
  currentPath = '/assistant';
  dom.reconfigure({ url });
  t.after(() => {
    currentPath = '/models/deployments/detail';
    dom.reconfigure({ url: 'http://localhost/' });
  });
  await act(async () =>
    root.render(
      h(Assistant, {
        mode: 'standalone',
        actionContainer: root.actionContainer
      })
    )
  );
};

const flushHandoff = async () => {
  // Each BroadcastChannel hop is delivered as a task.
  await act(async () => {
    for (let i = 0; i < 6; i++)
      await new Promise<void>((resolve) => setImmediate(resolve));
  });
};

const receivePopOut = async (
  t: TestContext,
  root: Awaited<ReturnType<typeof mount>>,
  url: string
) => {
  const target = document.createElement('div');
  const tab = createRoot(target);
  const store = createStore();
  t.after(async () => {
    await act(async () => tab.unmount());
    target.remove();
  });
  await renderStandalone(
    t,
    {
      ...root,
      render: (children) => tab.render(h(Provider, { store }, children))
    },
    url
  );
  await flushHandoff();
  assert.ok(!document.querySelector('aside'));
  await act(async () => root.render(null));
  document.body.appendChild(target);
};

test('pops out only after streaming and hands off entries, draft attachments and context once', async (t) => {
  const root = await mount(t);
  const opened = { opener: window };
  const open = t.mock.method(window, 'open', () => opened as Window);
  const pending = Promise.withResolvers<AssistantReply>();
  chatResponse = pending.promise;
  await submitQuestion();
  const popOut = findButton('assistant.openInNewTab');
  assert.ok(popOut.disabled);
  await act(async () => popOut.click());
  assert.equal(open.mock.callCount(), 0);
  await act(async () => pending.resolve(reply));
  context = {
    path: '/resources/workers/detail',
    resource: 'worker',
    resource_id: 9,
    name: 'Training worker'
  };
  await pickMention('catalog-10');
  await pickTextFile('trace.txt', new TextEncoder().encode('debug details'));
  await act(async () => findButton('upload').click());
  await enterText(composer(), 'inspect this');
  await act(async () => popOut.click());
  assert.equal(opened.opener, null);
  assert.ok(document.querySelector('aside'));
  assert.ok(popOut.disabled);
  assert.ok(findButton('assistant.newConversation').disabled);
  assert.ok(
    !document.querySelector('article button[data-button-type="primary"]')
  );
  assert.equal(composer().value, 'inspect this');
  assert.equal(
    JSON.stringify(window.localStorage).includes('inspect this'),
    false
  );
  const [url, target] = open.mock.calls[0].arguments;
  assert.equal(target, '_blank');
  assert.match(String(url), /^http:\/\/localhost\/#\/assistant\?handoff=.+/);
  await receivePopOut(t, root, String(url));
  assert.deepEqual(navigate.mock.calls[0].arguments, [
    '/assistant',
    { replace: true }
  ]);
  assert.equal(
    document.querySelector(
      'aside, .gpustack-assistant-dock, [aria-label="assistant.title"], [aria-label="assistant.close"], [aria-label="assistant.openInNewTab"]'
    ),
    null
  );
  assert.ok(findButton('assistant.newConversation'));
  assert.ok(findButton('assistant.settings.title'));
  assert.ok(chatBody().textContent!.includes(reply.message));
  assert.equal(composer().value, 'inspect this');
  assert.ok(draftMention('catalog', 'PaddleOCR'));
  assert.match(document.body.textContent!, /Training worker/);
  await act(async () => findButton('upload').click());
  await pickTextFile('more.txt', new TextEncoder().encode('second file'));
  chatResponse = Promise.resolve(benchmarkReply);
  await act(async () => findButton('assistant.send').click());
  const { data } = chatRequests.at(-1)!;
  assert.equal(data.conversation_id, chatRequests[0].data.conversation_id);
  assert.deepEqual(data.context, context);
  assert.deepEqual(
    data.messages.map((message: any) => message.role),
    ['user', 'assistant', 'user']
  );
  assert.deepEqual(data.messages.at(-1).images, [image, image]);
  assert.match(data.messages.at(-1).content, /debug details[\s\S]*second file/);
  assert.equal(data.mentions[0].id, 10);
  await act(async () => findButton('remove tag').click());
  await submitQuestion();
  assert.deepEqual(chatRequests.at(-1)?.data.context, { path: '/assistant' });
});

test('keeps the original conversation on a blocked popup, timeout or draft change', async (t) => {
  await mount(t);
  await submitQuestion();
  await enterText(composer(), 'keep this draft');
  const open = t.mock.method(window, 'open', () => null);
  await act(async () => findButton('assistant.openInNewTab').click());
  assert.match(document.body.textContent!, /assistant.openInNewTabFailed/);
  open.mock.restore();
  t.mock.method(window, 'open', () => ({ opener: window }) as Window);
  const timer = t.mock.method(window, 'setTimeout');
  await act(async () => findButton('assistant.openInNewTab').click());
  const timeout = timer.mock.calls.find(
    ({ arguments: args }) => args[1] === 15000
  )!;
  await act(async () => (timeout.arguments[0] as () => void)());
  assert.ok(chatBody().textContent!.includes(reply.message));
  assert.equal(composer().value, 'keep this draft');
  assert.equal(findButton('assistant.openInNewTab').disabled, false);
  assert.ok(findButton('assistant.deploy.confirm'));
  await act(async () => findButton('assistant.openInNewTab').click());
  await enterText(composer(), 'late edit');
  assert.equal(findButton('assistant.openInNewTab').disabled, false);
  assert.equal(composer().value, 'late edit');
  assert.ok(findButton('assistant.deploy.confirm'));
});

test('skips empty handoffs and excluded contexts and never attaches the standalone page', async (t) => {
  const root = await mount(t);
  context = { path: '/resources', resource: 'worker', name: 'Excluded' };
  await act(async () => root.renderAssistant());
  await act(async () => findButton('remove tag').click());
  const open = t.mock.method(
    window,
    'open',
    () => ({ opener: window }) as Window
  );
  await act(async () => findButton('assistant.openInNewTab').click());
  assert.deepEqual(open.mock.calls[0].arguments, [
    'http://localhost/#/assistant',
    '_blank'
  ]);
  await renderStandalone(t, root);
  assert.equal(document.querySelector('[aria-label="remove tag"]'), null);
  await submitQuestion();
  assert.deepEqual(chatRequests[0].data.context, { path: '/assistant' });
  assert.equal(navigate.mock.callCount(), 0);
});

test('transfers an in-memory snapshot to only one matching scope and never writes it to storage', async (t) => {
  const open = t.mock.method(
    window,
    'open',
    () => ({ opener: window }) as Window
  );
  const storage = t.mock.method(dom.window.Storage.prototype, 'setItem');
  const finished = mock.fn();
  const received = mock.fn();
  const wrongScope = mock.fn();
  const snapshot = {
    conversationId: newConversationId(),
    entries: [
      {
        id: 1,
        role: 'assistant' as const,
        content: 'Change environment',
        actions: [
          {
            type: 'update_model' as const,
            model_id: 7,
            model_name: 'qwen',
            before: {},
            after: {},
            changed_fields: ['env'],
            patch: { env: { TOKEN: 'private patch' } }
          }
        ]
      }
    ],
    draft: { input: 'private draft', mentions: [], references: [], images: [] }
  };
  const cancel = openAssistantTab(scope, snapshot, finished)!;
  t.after(cancel);
  const id = String(open.mock.calls[0].arguments[0]).split('handoff=')[1];
  for (const other of ['[9,null]', '[1,8]']) {
    t.after(consumeHandoff(id, other, wrongScope)!);
  }
  await flushHandoff();
  assert.equal(finished.mock.callCount(), 0);
  const abandoned = consumeHandoff(id, scope, received)!;
  abandoned();
  t.after(consumeHandoff(id, scope, received)!);
  t.after(consumeHandoff(id, scope, received)!);
  await flushHandoff();
  assert.deepEqual(
    finished.mock.calls.map((call) => call.arguments),
    [[true]]
  );
  assert.deepEqual(
    received.mock.calls.map((call) => call.arguments),
    [[snapshot]]
  );
  t.after(consumeHandoff(id, scope, received)!);
  await flushHandoff();
  assert.equal(received.mock.callCount(), 1);
  assert.equal(wrongScope.mock.callCount(), 0);
  assert.equal(storage.mock.callCount(), 0);
});

test('hands off an attached log excerpt as evidence only once', async (t) => {
  const root = await mount(t);
  context = {
    path: '/models/deployments/detail',
    resource: 'instance',
    resource_id: 42,
    tab: 'logs',
    selected: 'engine',
    excerpt: 'GPU failed',
    captured_at: '2026-12-08T09:00:00Z'
  };
  await act(async () => root.renderAssistant());
  const open = t.mock.method(
    window,
    'open',
    () => ({ opener: window }) as Window
  );
  await act(async () => findButton('assistant.openInNewTab').click());
  await receivePopOut(t, root, String(open.mock.calls[0].arguments[0]));
  await act(async () => findButton('assistant.send').click());
  assert.equal(chatRequests[0].data.messages[0].evidence.excerpt, 'GPU failed');
  assert.equal(chatRequests[0].data.context.excerpt, undefined);
  await submitQuestion();
  assert.equal(chatRequests[1].data.messages.at(-1).evidence, undefined);
});

test('keeps the standalone conversation open when following deployment and benchmark links', async (t) => {
  const root = await mount(t);
  await renderStandalone(t, root, 'http://localhost/ui/#/assistant');
  await submitQuestion();
  await act(async () => findButton('assistant.deploy.confirm').click());
  chatResponse = Promise.resolve(benchmarkReply);
  await submitQuestion();
  await act(async () => findButton('Create benchmark').click());
  for (const path of [
    '/models/deployments/detail?id=42',
    '/models/benchmark/detail?id=51&name=Qwen%20%2F%20baseline%20%26%20smoke'
  ]) {
    const link = document.querySelector<HTMLAnchorElement>(
      `a[href="http://localhost/ui/#${path}"]`
    )!;
    assert.ok(link);
    assert.equal(link.target, '_blank');
    assert.equal(link.rel, 'noopener noreferrer');
    await act(async () => link.click());
    assert.ok(composer());
    assert.equal(navigate.mock.callCount(), 0);
  }
});

test('preloads the configuration editor when entering the standalone workspace', async (t) => {
  const root = await mount(t, undefined, null, false);
  await renderStandalone(t, root);
  assert.equal(preloadYamlEditor.mock.callCount(), 1);
  assert.equal(chatRequests.length, 0);
});

test('opens model management in a separate hash tab when standalone has no models', async (t) => {
  const root = await mount(t, undefined, null, false);
  assistantModels = { deployments: [], providers: [] };
  const open = t.mock.method(window, 'open', () => null);
  await renderStandalone(t, root);
  await act(async () => findButton('assistant.onboarding.deployModel').click());
  assert.deepEqual(open.mock.calls[0].arguments, [
    'http://localhost/#/models/deployments',
    '_blank',
    'noopener,noreferrer'
  ]);
  assert.equal(navigate.mock.callCount(), 0);
  assert.ok(composer());
});

test('waits for action writes and never reactivates submitted or cancelled cards in a new tab', async (t) => {
  const root = await mount(t);
  const open = t.mock.method(
    window,
    'open',
    () => ({ opener: window }) as Window
  );
  const creating = Promise.withResolvers<{ id: number }>();
  createResponse = creating.promise;
  await submitQuestion();
  await act(async () => findButton('assistant.deploy.confirm').click());
  assert.ok(findButton('assistant.openInNewTab').disabled);
  await act(async () => creating.resolve({ id: 42 }));
  chatResponse = Promise.resolve(benchmarkReply);
  await submitQuestion();
  await act(async () => findButton('Create benchmark').click());
  await submitQuestion();
  await act(async () => findButton('assistant.action.cancel').click());
  await act(async () => findButton('assistant.openInNewTab').click());
  await receivePopOut(t, root, String(open.mock.calls[0].arguments[0]));
  assert.ok(
    document.querySelector('a[href*="/models/deployments/detail?id=42"]')
  );
  assert.ok(
    document.querySelector('a[href*="/models/benchmark/detail?id=51"]')
  );
  assert.match(
    document.querySelectorAll('article')[2].textContent!,
    /assistant.action.cancelled/
  );
  assert.equal(
    document.querySelector('article button[data-button-type="primary"]'),
    null
  );
  await submitQuestion();
  assert.equal(chatRequests.at(-1)?.data.context.deployment_id, 42);
  assert.equal(callsTo('/models').length, 1);
  assert.equal(callsTo('/benchmarks').length, 1);
});

test('restores edited proposal text and requires a fresh check before confirmation', async (t) => {
  const root = await mount(t);
  const open = t.mock.method(
    window,
    'open',
    () => ({ opener: window }) as Window
  );
  await submitQuestion();
  await act(async () => findButton('assistant.action.adjust').click());
  const editor = () =>
    document.querySelector<HTMLTextAreaElement>('article textarea')!;
  const text = editor().value.replace('2048', '4096');
  assert.match(text, /4096/);
  await enterText(editor(), text);
  await act(async () => findButton('assistant.openInNewTab').click());
  await receivePopOut(t, root, String(open.mock.calls[0].arguments[0]));
  assert.equal(editor().value, text);
  assert.ok(findButton('assistant.deploy.confirm').disabled);
  assert.equal(findButton('assistant.action.checkEdited').disabled, false);
  assert.equal(callsTo('/models').length, 0);
});

test('opens logs in place and keeps the excerpt after the standalone viewer closes', async (t) => {
  const root = await mount(t);
  await renderStandalone(t, root);
  const configuration_fingerprint = 'a'.repeat(64);
  createResponse = Promise.resolve({ id: 42, configuration_fingerprint });
  observedModel = { ...observedModel, configuration_fingerprint };
  observedInstances = [
    {
      id: 56,
      name: 'failed-engine',
      state: 'pending',
      state_message: 'unavailable'
    }
  ];
  await submitQuestion();
  await act(async () => findButton('assistant.deploy.confirm').click());
  await act(async () => findButton('models.list.more.logs').click());
  await act(async () => {
    await import('@/pages/llmodels/components/view-logs-modal');
  });
  assert.ok(findButton('/model-instances/56/logs'));
  assert.ok(composer());
  openRequest = {};
  t.after(() => {
    openRequest = undefined;
  });
  context = {
    path: '/assistant',
    resource: 'instance',
    resource_id: 56,
    name: 'failed-engine',
    excerpt: 'unavailable'
  };
  await act(async () => root.render(h(Assistant, { mode: 'standalone' })));
  openRequest = undefined;
  context = { path: '/assistant' };
  await act(async () => root.render(h(Assistant, { mode: 'standalone' })));
  assert.ok(!document.body.textContent!.includes('/model-instances/56/logs'));
  await act(async () => findButton('assistant.send').click());
  assert.equal(
    chatRequests.at(-1)?.data.messages.at(-1).evidence.excerpt,
    'unavailable'
  );
});

test('waits for the persisted organization before consuming a handoff in a fresh tab', async (t) => {
  const root = await mount(t, undefined, null, false);
  nsLocal.set('currentOrganizationId', '8');
  const open = t.mock.method(
    window,
    'open',
    () => ({ opener: window }) as Window
  );
  const cancel = openAssistantTab(
    '[1,8]',
    {
      conversationId: newConversationId(),
      entries: [],
      draft: { input: 'org draft', mentions: [], references: [], images: [] },
      context: { path: '/resources', resource: 'worker', name: 'org worker' }
    },
    noop
  )!;
  t.after(cancel);
  const freshTab = {
    ...root,
    render: (children: ReactNode) =>
      root.render(h(Provider, { store: createStore() }, children))
  };
  await renderStandalone(t, freshTab, String(open.mock.calls[0].arguments[0]));
  await flushHandoff();
  assert.equal(composer().value, 'org draft');
  assert.equal(navigate.mock.callCount(), 1);
  await act(async () => findButton('assistant.newConversation').click());
  assert.equal(composer().value, '');
  assert.equal(document.querySelector('[aria-label="remove tag"]'), null);
});

for (const type of ['update_model', 'rollback_model'] as const) {
  test(`displays only changed environment keys in a masked ${type} card`, async (t) => {
    await mount(t);
    const rollback = type === 'rollback_model';
    const config = {
      ...(rollback && { env: { TOKEN: '••••••', STATIC: '••••••' } }),
      roles: [
        { name: 'prefill', env: { PREFILL: '••••••' } },
        { name: 'decode', env: { KEY: '••••••', UNCHANGED: '••••••' } }
      ]
    };
    const action: ModelAction = {
      type,
      model_id: 7,
      model_name: 'confirmed-model',
      before: config,
      after: config,
      changed_fields: Object.keys(config),
      parameter_changes: rollback ? null : [],
      env_changes: [
        ...(rollback ? [{ role: null, keys: ['TOKEN'] }] : []),
        { role: 'decode', keys: ['KEY'] }
      ],
      plan_changed: rollback
    };
    chatResponse = Promise.resolve({ ...reply, actions: [action] });
    await submitQuestion();
    const changes = Array.from(
      document.querySelectorAll<HTMLTableRowElement>('article table tbody tr'),
      (row) => Array.from(row.cells, ({ textContent }) => textContent)
    );
    assert.deepEqual(changes, [
      ...(rollback
        ? [['models.form.env', 'assistant.action.envValuesChanged · TOKEN']]
        : []),
      [
        'models.form.roles.decode · models.form.env',
        'assistant.action.envValuesChanged · KEY'
      ],
      ...(rollback
        ? [
            [
              'models.revisions.pd.targetPlan',
              'models.revisions.pd.planChanged'
            ]
          ]
        : [])
    ]);
    assert.equal(mutations().length, 0);
  });
}

test('shows affected roles even when only the inherited environment changes', async (t) => {
  await mount(t);
  const env = { NCCL_DEBUG: '••••••' };
  chatResponse = Promise.resolve({
    ...reply,
    actions: [
      {
        type: 'update_model',
        model_id: 7,
        model_name: 'confirmed-model',
        before: { env },
        after: { env },
        changed_fields: ['env'],
        env_changes: [
          { role: null, keys: ['NCCL_DEBUG'] },
          { role: 'decode', keys: ['NCCL_DEBUG'] }
        ]
      }
    ]
  });
  await submitQuestion();
  const table = document.querySelector('article table')!.textContent!;
  assert.match(table, /models.form.roles.decode · models.form.env/);
  assert.equal(table.match(/NCCL_DEBUG/g)?.length, 2);
  assert.equal(mutations().length, 0);
});

test('avoids guessing a parameter change on old masked role cards', async (t) => {
  await mount(t);
  const roles = [{ name: 'decode', env: { KEY: '••••••' } }];
  chatResponse = Promise.resolve({
    ...reply,
    actions: [
      {
        type: 'update_model',
        model_id: 7,
        model_name: 'confirmed-model',
        before: { roles },
        after: { roles },
        changed_fields: ['roles'],
        parameter_changes: []
      }
    ]
  });
  await submitQuestion();
  assert.match(
    document.body.textContent!,
    /assistant.action.roleConfigChanged/
  );
  assert.doesNotMatch(document.body.textContent!, /parameterFormatUpdated/);
});

test('keeps masked role keys after editing a separate configuration field', async (t) => {
  await mount(t);
  const { editedModelAction } = await import('../action-edit.ts');
  const roles = [{ name: 'decode', env: { KEY: '••••••' } }];
  const patch = {
    description: 'proposed',
    roles: [{ name: 'decode', env: { KEY: 'private-role-value' } }]
  };
  const action = editedModelAction(
    {
      type: 'update_model',
      model_id: 7,
      model_name: 'confirmed-model',
      before: { roles, description: 'before' },
      after: { roles, description: 'proposed' },
      patch,
      changed_fields: ['roles', 'description'],
      parameter_changes: [],
      env_changes: [{ role: 'decode', keys: ['KEY'] }]
    },
    { ...patch, description: 'adjusted' }
  );
  chatResponse = Promise.resolve({ ...reply, actions: [action] });
  await submitQuestion();
  const table = document.querySelector('article table')!.textContent!;
  assert.match(table, /assistant.action.envValuesChanged · KEY/);
  assert.match(table, /adjusted/);
  assert.doesNotMatch(document.body.textContent!, /private-role-value/);
});

test('does not submit an uncommittable deployment preview or swallow a duplicate name', async (t) => {
  await mount(t);
  chatResponse = Promise.resolve({
    ...reply,
    actions: [
      {
        ...reply.actions![0],
        payload: {
          ...payload,
          disaggregation: { mode: 'vllm-nixl', topology: 'epd' }
        }
      }
    ] as AssistantReply['actions']
  });
  await submitQuestion();
  const confirm = () => findButton('assistant.deploy.confirm');
  await act(async () => confirm().click());
  const duplicate = {
    isAxiosError: true,
    response: {
      status: 409,
      data: { message: 'A model with this name already exists' }
    }
  };
  createResponse = Promise.reject(duplicate);
  void createResponse.catch(() => {});
  await act(async () => confirm().click());
  assert.match(
    document.body.textContent!,
    /A model with this name already exists/
  );
  assert.doesNotMatch(document.body.textContent!, /assistant.action.pdRecheck/);

  await act(async () => findButton('assistant.newConversation').click());
  pdCommittable = false;
  await submitQuestion();
  await act(async () => confirm().click());
  assert.ok(confirm().disabled);
  assert.equal(callsTo('/models').length, 1);
});

test('keeps masked command changes visible and redacts scalar credentials in model diffs', async (t) => {
  await mount(t);
  chatResponse = Promise.resolve({
    ...reply,
    actions: [
      {
        type: 'update_model',
        model_id: 7,
        model_name: 'confirmed-model',
        before: { run_command: '••••••', openai_api_key: null },
        after: { run_command: '••••••', openai_api_key: 'raw-credential' },
        changed_fields: ['run_command', 'openai_api_key']
      }
    ] as AssistantReply['actions']
  });
  await submitQuestion();
  const card = document.querySelector('article')!;
  assert.match(card.textContent!, /assistant.action.runCommand|Run command/i);
  assert.match(card.textContent!, /openai_api_key/);
  assert.doesNotMatch(card.textContent!, /raw-credential/);
});

test('blocks benchmark confirmation after the tenant changes', async (t) => {
  const root = await mount(t);
  chatResponse = Promise.resolve(benchmarkReply);
  await submitQuestion();
  const confirm = findButton('Create benchmark');
  nsLocal.set('currentOrganizationId', '8');
  await act(async () => confirm.click());
  assert.equal(callsTo('/benchmarks').length, 0);
  await act(async () => root.renderAssistant());
  assert.ok(
    ![...document.querySelectorAll('button')].some(
      (button) => button.textContent === 'Create benchmark' && !button.disabled
    )
  );
});

test('handles CRLF, multiline SSE data and comments before an EOF-terminated done frame', async (t) => {
  await mount(t);
  const bytes = new TextEncoder();
  const response = new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.encode(': keepalive\r'));
        controller.enqueue(
          bytes.encode(
            '\n\r\ndata: {"type":"text",\r\ndata: "data":"hello"}\r\n\r\n'
          )
        );
        controller.enqueue(
          bytes.encode('data: {"type":"done","data":{"message":"final"}}')
        );
        controller.close();
      }
    })
  );
  const fetch = t.mock.method(globalThis, 'fetch', async () => response);
  t.after(() => fetch.mock.restore());
  const events: AssistantStreamEvent[] = [];
  const result = await sendAssistantChat(
    [],
    { path: '/assistant' },
    savedModel,
    DEFAULT_TOOL_ROUNDS,
    12,
    new AbortController().signal,
    (event) => events.push(event),
    'auto',
    'en-US'
  );
  assert.deepEqual(events, [{ type: 'text', data: 'hello' }]);
  assert.deepEqual(result, { message: 'final' });
});

test('retains the loaded selection and models during a failed model refresh', async (t) => {
  await mount(t);
  await enterText(composer(), question);
  const pending = Promise.withResolvers<AssistantModels>();
  pendingModelList = pending.promise;
  await openComposerPicker();
  const selected = () =>
    [...document.querySelectorAll('button[aria-pressed="true"]')].find(
      (button) => button.textContent === savedModel.model
    );
  assert.ok(selected());
  await act(async () => pending.reject(new Error('Model refresh failed')));
  assert.ok(selected());
  assert.equal(findButton('assistant.send').disabled, false);
});

test('stops failed observation watches and reopens them on manual check', async (t) => {
  await mount(t);
  instanceFetch.mock.mockImplementationOnce(async () => {
    throw new Error('Snapshot failed');
  });
  await submitQuestion();
  await act(async () => findButton('assistant.deploy.confirm').click());
  const streams = watches.slice(-2);
  assert.match(document.body.textContent!, /assistant.progress.unavailable/);
  assert.ok(streams.every(({ cancel }) => cancel.mock.callCount() === 1));
  await act(async () => findButton('assistant.progress.checkAgain').click());
  assert.notDeepEqual(watches.slice(-2), streams);
  assert.doesNotMatch(
    document.body.textContent!,
    /assistant.progress.unavailable/
  );
});

test('tells a receiving tab immediately when its sender cancels handoff', async (t) => {
  const open = t.mock.method(
    window,
    'open',
    () => ({ opener: window }) as Window
  );
  const finish = mock.fn();
  const receive = mock.fn();
  const cancel = openAssistantTab(
    scope,
    {
      conversationId: newConversationId(),
      entries: [],
      draft: { input: 'draft', mentions: [], references: [], images: [] }
    },
    finish
  )!;
  const id = new URLSearchParams(
    new URL(String(open.mock.calls[0].arguments[0])).hash.split('?')[1]
  ).get('handoff')!;
  const stop = consumeHandoff(id, scope, receive);
  t.after(stop!);
  cancel();
  await flushHandoff();
  assert.deepEqual(
    receive.mock.calls.map(({ arguments: args }) => args),
    [[]]
  );
  assert.equal(finish.mock.callCount(), 0);
});
