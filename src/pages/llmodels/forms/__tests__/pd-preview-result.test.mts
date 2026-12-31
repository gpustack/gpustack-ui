import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import type {
  PDDeploymentResolution,
  PDResolvedPlan,
  PDResolvedRole
} from '../../apis/pd-deployments';

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: { id: string }) => id })
  }
});
const {
  default: PDPreviewResult,
  PDPreviewSummary,
  formatPDReasonSetting,
  formatPDResolutionReason,
  getStartupDetails,
  groupReasons
} = await import('../pd-preview-result.tsx');
const { getPDResolutionReasons } =
  await import('../../utils/pd-resolution-reason.ts');
const { formatLaunchCommand, formatLaunchCommandLine } =
  await import('../roles/reseed-injection.ts');

test('PD summaries tolerate missing candidates with and without a plan', () => {
  const reason = { code: 'invalid_roles', message: 'Invalid roles' };
  for (const plan of [null, { router: 'selected', roles: {} }]) {
    for (const fields of [{}, { candidates: null }]) {
      const resolution = {
        status: 'mismatch',
        plan,
        ...fields
      } as unknown as PDDeploymentResolution;
      assert.deepEqual(getPDResolutionReasons(resolution), []);
      const html = renderToStaticMarkup(
        createElement(PDPreviewSummary, {
          resolution: { ...resolution, reasons: [reason] },
          onOpenDetails: () => {}
        })
      );
      assert.match(html, /data-status="error"/);
    }
  }
});

test('PD reasons prioritize the top level, selected router, matching status and first candidate', () => {
  const top = [{ code: 'top', message: 'Top level' }];
  const first = [{ code: 'first', message: 'First router' }];
  const second = [{ code: 'second', message: 'Second router' }];
  const resolution: PDDeploymentResolution = {
    status: 'mismatch',
    candidates: [
      { router: 'a', status: 'satisfied', reasons: first, role_versions: {} },
      { router: 'b', status: 'mismatch', reasons: second, role_versions: {} }
    ]
  };
  const plan = { router: 'a' } as PDResolvedPlan;
  assert.deepEqual(
    getPDResolutionReasons({ ...resolution, plan, reasons: top }),
    top
  );
  assert.deepEqual(getPDResolutionReasons({ ...resolution, plan }), first);
  assert.deepEqual(getPDResolutionReasons(resolution), second);
  assert.deepEqual(
    getPDResolutionReasons({ ...resolution, status: 'needs_confirmation' }),
    first
  );
});

test('startup details reflect recipe connectors and Router metadata when provided', () => {
  const previewPlan = {
    roles: { router: { command_source: 'backend_version' } },
    mode_spec: {
      kv_lease: { connector: 'nixl' },
      router: { membership_update: 'dynamic' },
      roles: {
        prefill: { connector: { kv_connector: 'NixlConnector' } },
        decode: { connector: { kv_connector: 'NixlConnector' } }
      }
    }
  } as unknown as PDResolvedPlan;
  assert.deepEqual(getStartupDetails(previewPlan), {
    connectors: 'NixlConnector',
    commandSource: 'backend_version',
    membership: 'dynamic'
  });
  assert.deepEqual(getStartupDetails(previewPlan, 'restart'), {
    connectors: 'NixlConnector',
    commandSource: 'backend_version',
    membership: 'restart'
  });
  assert.deepEqual(getStartupDetails({ roles: {} } as PDResolvedPlan), {
    connectors: undefined,
    commandSource: undefined,
    membership: undefined
  });
});

test('compatibility messages group affected roles', () => {
  const fact = {
    code: 'image_identity_unconfirmed',
    message: 'No platform manifest digest is confirmed.'
  };
  const prefill = { ...fact, role: 'prefill' };
  const decode = { ...fact, role: 'decode' };
  const selected = groupReasons([prefill, decode, prefill]);
  assert.equal(selected.size, 1);
  assert.deepEqual(
    [...selected.values()][0].roles,
    new Set(['prefill', 'decode'])
  );
});

test('preview groups identical known runtimes while retaining all role labels', () => {
  const engine = {
    backend: 'vLLM',
    backend_version: '0.34.0',
    image_name: 'gpustack/runner:example',
    image_source: 'engine'
  } as PDResolvedRole;
  const router = {
    ...engine,
    backend: 'sgl-router',
    backend_version: '0.1.0'
  };
  const resolution = {
    status: 'needs_confirmation',
    can_commit: true,
    plan: {
      topology: 'epd',
      roles: {
        router,
        decode: engine,
        observer: { ...engine, backend: 'Observer', backend_version: null },
        'observer-backup': {
          ...engine,
          backend: 'Observer',
          backend_version: null
        },
        'other-version': { ...engine, backend_version: '0.35.0' },
        'other-backend': { ...engine, backend: 'SGLang' },
        kv_conductor: {
          ...engine,
          backend: 'KV Conductor',
          backend_version: '3.3.0'
        },
        prefill: engine,
        encoder: engine
      }
    },
    candidates: [],
    reasons: [
      {
        code: 'image_identity_unconfirmed',
        role: 'prefill',
        message: 'No platform manifest digest is confirmed.'
      },
      {
        code: 'router_bundle_unconfirmed',
        role: 'router',
        message: 'No Router entrypoint and CLI evidence is confirmed.'
      }
    ]
  } as unknown as PDDeploymentResolution;
  const html = renderToStaticMarkup(
    createElement(PDPreviewResult, {
      resolution,
      detailsOpen: false,
      onDetailsOpenChange: () => {},
      onClose: () => {}
    })
  );
  const { window } = new JSDOM(html);
  const summary = window.document.body.textContent!;
  assert.match(summary, /preview\.title/);
  assert.equal(
    window.document
      .querySelector('[role="status"]')
      ?.getAttribute('data-status'),
    'success'
  );
  assert.doesNotMatch(
    summary,
    /preview\.satisfied|preview\.needs_confirmation|preview\.checks|pd\.recipeRevision/
  );
  assert.match(summary, /common\.button\.detail/);
  assert.ok(
    window.document.querySelector('button[aria-label="common.button.close"]')
  );
  assert.doesNotMatch(summary, /manifest digest|entrypoint and CLI evidence/);
  const rows = window.document.querySelectorAll(
    'dl[aria-label="models.form.pd.preview.runtime"] > div'
  );
  assert.deepEqual(
    Array.from(rows, (row) => [
      row.querySelector('dt')?.textContent,
      row.querySelector('dd')?.textContent
    ]),
    [
      [
        'models.form.roles.encoder / models.form.roles.prefill / models.form.roles.decode',
        'vLLM 0.34.0'
      ],
      ['models.form.roles.router', 'SGLang Router 0.1.0'],
      ['models.form.roles.kvConductor', 'KV Conductor 3.3.0'],
      ['observer', 'Observer'],
      ['observer-backup', 'Observer'],
      ['other-version', 'vLLM 0.35.0'],
      ['other-backend', 'SGLang 0.34.0']
    ]
  );
  window.close();
});

test('blocking configuration conflicts show unresolvable status and reasons inline', () => {
  const html = renderToStaticMarkup(
    createElement(PDPreviewResult, {
      resolution: {
        status: 'mismatch',
        can_commit: false,
        plan: null,
        candidates: [],
        reasons: [
          { code: 'invalid_configuration', message: 'Choose another image.' }
        ]
      },
      detailsOpen: false,
      onDetailsOpenChange: () => {}
    })
  );
  const { window } = new JSDOM(html);
  const summary = window.document.body.textContent!;
  assert.match(summary, /preview\.title/);
  assert.doesNotMatch(summary, /preview\.unresolvable|preview\.checks/);
  assert.match(summary, /Choose another image\./);
  assert.equal(
    window.document
      .querySelector('[role="status"]')
      ?.getAttribute('data-status'),
    'error'
  );
  window.close();
});

test('committable mismatch with fallback plan shows warning status, runtimes, and conflicts without extra headings or recipe revision', () => {
  const html = renderToStaticMarkup(
    createElement(PDPreviewResult, {
      resolution: {
        status: 'mismatch',
        can_commit: true,
        plan: {
          mode: 'sglang-mooncake',
          topology: 'pd',
          router: 'sgl-router',
          roles: {
            prefill: { backend: 'SGLang', backend_version: '0.5.23' },
            decode: { backend: 'SGLang', backend_version: '0.5.23' },
            router: { backend: 'sgl-router', backend_version: '0.1.0' }
          }
        },
        candidates: [],
        reasons: [
          {
            code: 'version_mismatch',
            role: 'prefill',
            message: 'SGLang 0.5.23 conflicts with Router 0.1.0.'
          }
        ]
      } as unknown as PDDeploymentResolution,
      detailsOpen: false,
      onDetailsOpenChange: () => {}
    })
  );
  const { window } = new JSDOM(html);
  const summary = window.document.body.textContent!;
  assert.match(summary, /preview\.title/);
  assert.doesNotMatch(
    summary,
    /preview\.reviewWarning|preview\.checks|pd\.recipeRevision/
  );
  assert.match(summary, /SGLang 0\.5\.23/);
  assert.match(summary, /preview\.reason\.versionMismatchGeneric/);
  assert.equal(
    window.document
      .querySelector('[role="status"]')
      ?.getAttribute('data-status'),
    'warning'
  );
  window.close();
});

for (const [code, expectedKey] of [
  ['version_mismatch', 'preview.reason.versionMismatchGeneric'],
  ['version_unconfirmed', 'preview.versionUnconfirmed'],
  ['version_unverified_range', 'preview.versionUnverifiedRange']
] as const) {
  test(`${code} renders localized advisory hint with warning status`, () => {
    const html = renderToStaticMarkup(
      createElement(PDPreviewResult, {
        resolution: {
          status: 'needs_confirmation',
          can_commit: true,
          plan: {
            mode: 'vllm-nixl',
            topology: 'pd',
            roles: {
              prefill: { backend: 'vLLM', backend_version: '0.99.0' },
              decode: { backend: 'vLLM', backend_version: '0.99.0' }
            }
          },
          candidates: [],
          reasons: [
            {
              code,
              role: 'prefill',
              message: 'Raw backend message'
            }
          ]
        } as unknown as PDDeploymentResolution,
        detailsOpen: false,
        onDetailsOpenChange: () => {}
      })
    );
    const { window } = new JSDOM(html);
    const summary = window.document.body.textContent!;
    assert.match(summary, /preview\.title/);
    assert.match(summary, new RegExp(expectedKey.replace('.', '\\.')));
    assert.doesNotMatch(
      summary,
      /preview\.reviewWarning|preview\.checks|pd\.recipeRevision/
    );
    assert.equal(
      window.document
        .querySelector('[role="status"]')
        ?.getAttribute('data-status'),
      'warning'
    );
    window.close();
  });
}

test('blocking needs_confirmation shows warning status and blocking reasons inline', () => {
  const html = renderToStaticMarkup(
    createElement(PDPreviewResult, {
      resolution: {
        status: 'needs_confirmation',
        can_commit: false,
        candidates: [],
        reasons: [
          {
            code: 'router_bundle_unconfirmed',
            role: 'router',
            message: 'No Router entrypoint and CLI evidence is confirmed.'
          }
        ]
      },
      detailsOpen: false,
      onDetailsOpenChange: () => {}
    })
  );
  const { window } = new JSDOM(html);
  const summary = window.document.body.textContent!;
  assert.match(summary, /preview\.title/);
  assert.doesNotMatch(summary, /preview\.needs_confirmation|preview\.checks/);
  assert.match(summary, /preview\.reason\.routerBundleUnconfirmed/);
  assert.equal(
    window.document
      .querySelector('[role="status"]')
      ?.getAttribute('data-status'),
    'warning'
  );
  window.close();
});

test('mismatch filters low-noise manifest digest metadata from inline checks', () => {
  const html = renderToStaticMarkup(
    createElement(PDPreviewResult, {
      resolution: {
        status: 'mismatch',
        can_commit: true,
        plan: {
          mode: 'vllm-ascend-mooncake',
          topology: 'pd',
          router: 'MindIE-Motor',
          roles: {
            prefill: { backend: 'vLLM', backend_version: '0.11.0' },
            decode: { backend: 'vLLM', backend_version: '0.11.0' },
            router: { backend: 'MindIE-Motor', backend_version: '3.3.0' }
          }
        },
        candidates: [],
        reasons: [
          {
            code: 'image_identity_unconfirmed',
            role: 'prefill',
            message:
              'The image reference has no confirmed platform manifest digest.'
          },
          {
            code: 'image_identity_unconfirmed',
            role: 'decode',
            message:
              'The image reference has no confirmed platform manifest digest.'
          },
          {
            code: 'version_mismatch',
            role: 'prefill',
            message: 'Prefill image version conflicts with Router.'
          }
        ]
      } as unknown as PDDeploymentResolution,
      detailsOpen: false,
      onDetailsOpenChange: () => {}
    })
  );
  const { window } = new JSDOM(html);
  const summary = window.document.body.textContent!;
  assert.equal(
    window.document
      .querySelector('[role="status"]')
      ?.getAttribute('data-status'),
    'warning'
  );
  assert.match(summary, /preview\.reason\.versionMismatchGeneric/);
  assert.doesNotMatch(
    summary,
    /confirmed platform manifest digest|preview\.checks/
  );
  window.close();
});

test('all 5 locale files omit the PD prefix from Resource Estimation and define Configuration Evaluation title', async () => {
  for (const locale of ['en-US', 'zh-CN', 'ja-JP', 'ru-RU', 'tr-TR']) {
    const messages = (await import(`../../../../locales/${locale}/models.ts`))
      .default as Record<string, string>;
    assert.ok(messages['models.form.check.pdResourceEstimate']);
    assert.doesNotMatch(
      messages['models.form.check.pdResourceEstimate'],
      /\bPD\b/
    );
    assert.ok(messages['models.form.pd.preview.title']);
    assert.doesNotMatch(messages['models.form.pd.preview.title'], /\bPD\b/);
    assert.ok(messages['models.form.pd.preview.reviewWarning']);
    assert.ok(messages['models.form.pd.preview.unresolvable']);
    assert.ok(messages['models.form.pd.preview.versionUnconfirmed']);
    assert.ok(messages['models.form.pd.preview.versionUnverifiedRange']);
    assert.ok(
      messages['models.form.pd.preview.kvEventsProposalRouterAndConductor']
    );
    assert.ok(messages['models.form.pd.preview.kvEventsProposalRouterSwitch']);
    assert.ok(messages['models.form.pd.preview.kvEventsProposalConductorOnly']);
    assert.ok(messages['models.form.pd.preview.kvEventsProposalRouterVersion']);
    assert.ok(messages['models.form.pd.preview.launchCommand']);
    assert.ok(messages['models.form.pd.preview.launchCommandNote']);
  }
});

test('formatLaunchCommand and formatLaunchCommandLine quote JSON/special tokens and group flags cleanly', () => {
  const tokens = [
    'vllm',
    'serve',
    '--block-size',
    '128',
    '--enable-prefix-caching',
    '--kv-events-config',
    '{"enable_kv_cache_events":true,"publisher":"zmq"}',
    '--extra-arg=hello world'
  ];
  assert.equal(
    formatLaunchCommand(tokens),
    [
      'vllm serve',
      '  --block-size 128',
      '  --enable-prefix-caching',
      `  --kv-events-config '{"enable_kv_cache_events":true,"publisher":"zmq"}'`,
      `  --extra-arg='hello world'`
    ].join(' \\\n')
  );
  assert.equal(
    formatLaunchCommandLine(tokens),
    `vllm serve --block-size 128 --enable-prefix-caching --kv-events-config '{"enable_kv_cache_events":true,"publisher":"zmq"}' --extra-arg='hello world'`
  );
  assert.equal(formatLaunchCommand([]), '');
  assert.equal(formatLaunchCommandLine(undefined), '');
});

test('PDPreviewResult Details modal renders collapsible launch_preview for roles with deterministic args', async () => {
  const dom = new JSDOM('<div id="root"></div>');
  const prevGlobals = {
    window: globalThis.window,
    document: globalThis.document,
    navigator: globalThis.navigator,
    getComputedStyle: globalThis.getComputedStyle,
    HTMLElement: globalThis.HTMLElement,
    Element: globalThis.Element,
    SVGElement: globalThis.SVGElement,
    ShadowRoot: globalThis.ShadowRoot,
    IS_REACT_ACT_ENVIRONMENT: (globalThis as any).IS_REACT_ACT_ENVIRONMENT
  };
  Object.defineProperties(globalThis, {
    window: { configurable: true, value: dom.window },
    document: { configurable: true, value: dom.window.document },
    navigator: { configurable: true, value: dom.window.navigator },
    getComputedStyle: {
      configurable: true,
      value: dom.window.getComputedStyle
    },
    HTMLElement: { configurable: true, value: dom.window.HTMLElement },
    Element: { configurable: true, value: dom.window.Element },
    SVGElement: { configurable: true, value: dom.window.SVGElement },
    ShadowRoot: { configurable: true, value: dom.window.ShadowRoot },
    IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
  });
  dom.window.matchMedia = (media) =>
    ({
      matches: false,
      media,
      onchange: null,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent: () => false
    }) as any;

  const root = createRoot(dom.window.document.getElementById('root')!);
  try {
    await act(async () =>
      root.render(
        createElement(PDPreviewResult, {
          resolution: {
            status: 'satisfied',
            can_commit: true,
            plan: {
              mode: 'vllm-ascend-mooncake',
              topology: 'pd',
              router: 'MindIE-Motor',
              roles: {
                prefill: {
                  backend: 'vLLM',
                  backend_version: '0.11.0',
                  image_name: 'example/vllm-ascend:0.11.0',
                  artifact: {
                    image_name: 'example/vllm-ascend:0.11.0',
                    platform: 'linux/arm64',
                    dependencies: {}
                  },
                  launch_preview: [
                    'vllm',
                    'serve',
                    '--served-model-name',
                    'qwen3',
                    '--block-size',
                    '128',
                    '--enable-prefix-caching',
                    '--kv-events-config',
                    '{"enable_kv_cache_events":true}'
                  ]
                },
                router: {
                  backend: 'MindIE-Motor',
                  backend_version: '3.3.0',
                  image_name: 'example/mindie-motor:3.3.0'
                }
              }
            },
            candidates: [
              {
                router: 'vLLM Router',
                status: 'needs_confirmation',
                role_versions: {},
                reasons: []
              }
            ],
            reasons: []
          } as unknown as PDDeploymentResolution,
          detailsOpen: true,
          onDetailsOpenChange: () => {}
        })
      )
    );

    const dialog = dom.window.document.querySelector('[role="dialog"]')!;
    assert.ok(dialog);
    assert.doesNotMatch(
      dialog.textContent || '',
      /preview\.alternatives|preview\.sameChecks|preview\.revision|linux\/arm64|linux\/amd64/
    );
    const previewBlocks = dialog.querySelectorAll(
      '[data-launch-command-preview]'
    );
    assert.equal(previewBlocks.length, 1);
    const toggle = previewBlocks[0].querySelector<HTMLButtonElement>(
      'button[aria-expanded]'
    )!;
    assert.equal(toggle.getAttribute('aria-expanded'), 'false');
    assert.match(toggle.textContent || '', /preview\.launchCommand/);

    await act(async () => toggle.click());
    assert.equal(toggle.getAttribute('aria-expanded'), 'true');
    const pre = previewBlocks[0].querySelector('pre')!;
    assert.ok(pre);
    assert.match(pre.textContent || '', /vllm serve/);
    assert.match(pre.textContent || '', /--served-model-name qwen3/);
    assert.match(pre.textContent || '', /--block-size 128/);
    assert.match(
      pre.textContent || '',
      /--kv-events-config '\{"enable_kv_cache_events":true\}'/
    );
    assert.match(
      previewBlocks[0].textContent || '',
      /models\.form\.pd\.preview\.launchCommandNote/
    );
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
    for (const [key, value] of Object.entries(prevGlobals)) {
      if (value === undefined) delete (globalThis as any)[key];
      else
        Object.defineProperty(globalThis, key, { configurable: true, value });
    }
  }
});

test('formatPDResolutionReason localizes structured params, setting labels, and falls back for unknown codes', async () => {
  const zh = (await import('../../../../locales/zh-CN/models.ts'))
    .default as Record<string, string>;
  const formatMessage = (
    { id }: { id: string },
    values?: Record<string, string | number>
  ) => {
    const template = zh[id];
    assert.ok(template, `Missing zh-CN locale key: ${id}`);
    return template.replace(/\{(\w+)\}/g, (_, key) =>
      String(values?.[key] ?? '')
    );
  };

  assert.equal(
    formatPDResolutionReason(
      {
        code: 'version_mismatch',
        role: 'prefill',
        setting: 'backend_version',
        message: 'raw english',
        params: { version: '0.28.0', constraint: '>=0.31.0' }
      },
      formatMessage
    ).message,
    '版本 0.28.0 不满足要求（>=0.31.0），可能存在兼容性问题，请核对配置。'
  );
  assert.equal(
    formatPDResolutionReason(
      {
        code: 'connector_dependency_missing',
        role: 'prefill',
        message: 'raw english',
        params: { transport: 'nixl' }
      },
      formatMessage
    ).message,
    '镜像缺少所需的 nixl 依赖包。'
  );
  assert.equal(
    formatPDResolutionReason(
      {
        code: 'motor_events_engine_unverified',
        role: 'prefill',
        message: 'raw english',
        params: {
          variant: 'version',
          requirement: '>=0.11.0',
          version: '0.9.0'
        }
      },
      formatMessage
    ).message,
    'Motor KV 事件选路需要 vLLM-Ascend >=0.11.0（当前版本：0.9.0），请核对配置。'
  );
  assert.equal(
    formatPDReasonSetting('backend_version', formatMessage),
    '后端版本'
  );
  assert.equal(formatPDReasonSetting('volume_mounts', formatMessage), '卷挂载');
  assert.equal(
    formatPDReasonSetting('--kv-transfer-config', formatMessage),
    '--kv-transfer-config'
  );
  assert.equal(
    formatPDResolutionReason(
      { code: 'invalid_configuration', message: 'Custom backend error.' },
      formatMessage
    ).message,
    'Custom backend error.'
  );

  const routerImageReason = formatPDResolutionReason(
    {
      code: 'router_catalog_image_unavailable',
      role: 'router',
      setting: 'backend_version',
      message: 'No compatible published image for vLLM Router.'
    },
    formatMessage
  );
  assert.equal(routerImageReason.message, '没有兼容的 vLLM Router 发布镜像。');
  assert.equal(routerImageReason.setting, '');

  assert.equal(
    formatPDResolutionReason(
      {
        code: 'router_catalog_image_unavailable',
        role: 'router',
        setting: 'backend_version',
        message: 'raw',
        params: { variant: 'no_standalone', router: 'sgl-router' }
      },
      formatMessage
    ).message,
    '没有已发布的 SGLang Router 独立镜像。'
  );
  assert.equal(
    formatPDResolutionReason(
      {
        code: 'router_catalog_image_unavailable',
        role: 'router',
        setting: 'backend_version',
        message: 'raw',
        params: { variant: 'multiple', router: 'vLLM Router' }
      },
      formatMessage
    ).message,
    'vLLM Router 匹配到多个兼容的发布镜像，请缩小 Worker 调度范围或指定版本。'
  );
  assert.equal(
    formatPDResolutionReason(
      {
        code: 'conductor_catalog_image_unavailable',
        role: 'kv-conductor',
        setting: 'backend_version',
        message: 'No compatible published image for KV Conductor.',
        params: { variant: 'no_compatible' }
      },
      formatMessage
    ).message,
    '没有兼容的 KV Conductor 发布镜像。'
  );
  assert.equal(
    formatPDResolutionReason(
      {
        code: 'conductor_version_unsupported',
        role: 'kv-conductor',
        setting: 'backend_version',
        message: 'raw'
      },
      formatMessage
    ).message,
    'KV Conductor 从 MindIE-Motor 继承版本，不能单独设置后端版本。'
  );
  assert.equal(
    formatPDResolutionReason(
      {
        code: 'conductor_backend_unsupported',
        role: 'kv-conductor',
        setting: 'backend',
        message: 'raw'
      },
      formatMessage
    ).message,
    'KV Conductor 从 MindIE-Motor 继承后端，不能单独选择其他后端。'
  );
  assert.equal(
    formatPDResolutionReason(
      {
        code: 'conductor_image_invalid',
        role: 'kv-conductor',
        setting: 'image_name',
        message: 'KV Conductor image_name cannot be blank.',
        params: { variant: 'blank' }
      },
      formatMessage
    ).message,
    'KV Conductor 镜像名称不能为空。'
  );
  assert.equal(
    formatPDResolutionReason(
      {
        code: 'conductor_image_unavailable',
        role: 'kv-conductor',
        setting: 'image_name',
        message: 'raw',
        params: { variant: 'router_image_required' }
      },
      formatMessage
    ).message,
    '启动 KV Conductor 需要有效的 MindIE-Motor Router 镜像。'
  );
  assert.equal(
    formatPDResolutionReason(
      {
        code: 'conductor_command_invalid',
        role: 'kv-conductor',
        setting: 'run_command',
        message: 'No closing quotation',
        params: { variant: 'parse_error', detail: 'No closing quotation' }
      },
      formatMessage
    ).message,
    'KV Conductor 启动命令格式无效：No closing quotation'
  );
  assert.equal(
    formatPDResolutionReason(
      {
        code: 'router_command_invalid',
        role: 'router',
        setting: 'run_command',
        message: 'No closing quotation',
        params: { variant: 'parse_error', detail: 'No closing quotation' }
      },
      formatMessage
    ).message,
    'Router 启动命令格式无效：No closing quotation'
  );
  assert.equal(
    formatPDResolutionReason(
      {
        code: 'invalid_gpu_selector',
        message: 'Invalid GPU id'
      },
      formatMessage
    ).message,
    'GPU 选择器无效：Invalid GPU id'
  );
  assert.equal(
    formatPDResolutionReason(
      {
        code: 'invalid_roles',
        message: 'Encoder requires E/P/D topology.'
      },
      formatMessage
    ).message,
    'Encoder 角色需要选择 E/P/D 分离角色。'
  );
});
