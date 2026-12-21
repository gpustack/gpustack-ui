import type { FormInstance } from 'antd';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { Fragment, act, createElement, createRef } from 'react';
import { createRoot } from 'react-dom/client';

const empty = () => null;
mock.module('antd-style', {
  namedExports: {
    createStyles: () => () => ({
      styles: {
        imageCard: 'image-card',
        modeSwitcher: 'mode-switcher',
        singleRouterHint: 'single-router-hint'
      }
    })
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    LabelSelector: empty,
    TextAttribute: ({ children }: any) =>
      createElement('span', { 'data-testid': 'optional-tag' }, children),
    useAppUtils: () => ({ getRuleMessage: (_: string, id: string) => id }),
    Select: ({
      value,
      onChange,
      options,
      label,
      'aria-label': ariaLabel
    }: any) =>
      createElement(
        'select',
        {
          'aria-label': ariaLabel || label,
          value: value ?? '',
          onChange: (event: any) => onChange?.(event.target.value)
        },
        (options || []).map((option: any) =>
          createElement(
            'option',
            {
              key: option.value,
              value: option.value,
              disabled: option.disabled
            },
            option.label
          )
        )
      ),
    Input: {
      Input: ({ label, value, onChange, onBlur, required }: any) =>
        createElement('input', {
          'aria-label': label,
          'data-required': String(!!required),
          value: value ?? '',
          onChange: (event: any) => onChange?.(event),
          onBlur: (event: any) => onBlur?.(event)
        })
    },
    Textarea: ({
      label,
      value,
      onChange,
      onBlur,
      required,
      placeholder,
      description,
      labelExtra
    }: any) =>
      createElement(
        'div',
        null,
        labelExtra,
        createElement('textarea', {
          'aria-label': label,
          'data-required': String(!!required),
          placeholder,
          'data-description': description,
          value: value ?? '',
          onChange: (event: any) => onChange?.(event),
          onBlur: (event: any) => onBlur?.(event)
        })
      )
  }
});
mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
mock.module(new URL('../router-command-help.tsx', import.meta.url).href, {
  defaultExport: ({ mode }: any) =>
    createElement('div', {
      'data-testid': 'router-command-help',
      'data-mode': mode
    })
});
mock.module(new URL('../roles/override-section.tsx', import.meta.url).href, {
  defaultExport: ({ children }: any) => children
});
const parameters = mock.fn(empty);
const groupsView = mock.fn(({ groups }: any) =>
  createElement(Fragment, null, ...groups.map((group: any) => group.footer))
);
mock.module(new URL('../backend-parameters-list.tsx', import.meta.url).href, {
  defaultExport: parameters
});
mock.module(new URL('../roles/router-scheduling.tsx', import.meta.url).href, {
  defaultExport: { __esModule: true, default: empty, RouterResources: empty }
});
mock.module(new URL('../roles/system-managed.tsx', import.meta.url).href, {
  defaultExport: groupsView
});
mock.module(new URL('../volume-mounts-list.tsx', import.meta.url).href, {
  defaultExport: {
    __esModule: true,
    default: empty,
    RoleVolumeMountsMode: ({ index }: any) =>
      createElement('div', {
        'data-testid': `router-volume-mounts-mode-${index}`
      }),
    RoleVolumeMounts: ({ index }: any) =>
      createElement('div', {
        'data-testid': `router-volume-mounts-${index}`
      })
  }
});
const dom = new JSDOM('<div id="root"></div>');
for (const key of [
  'window',
  'document',
  'navigator',
  'HTMLElement',
  'Element',
  'SVGElement',
  'Node',
  'MutationObserver',
  'ShadowRoot',
  'getComputedStyle'
]) {
  Object.defineProperty(globalThis, key, {
    configurable: true,
    value: key === 'window' ? dom.window : (dom.window as any)[key]
  });
}
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
  configurable: true,
  value: true
});
dom.window.matchMedia = () =>
  ({
    matches: false,
    addListener() {},
    removeListener() {}
  }) as any;
after(() => dom.window.close());
const { Form } = await import('antd');
const { default: RouterForm } = await import('../roles/router-form.tsx');
const { rolesFormToPayload } = await import('../roles/transform.ts');
const mode = {
  name: 'vllm-nixl',
  display_name: 'NIXL',
  backends: ['vLLM'],
  router: { connection_args: ['--host {{worker_ip}}'], tunable_args: [] }
};
const template = 'router {% for p in prefill %}--peer {{p.url}} {% endfor %}';

const container = dom.window.document.getElementById('root')!;
const modeRadio = (labelId: string) =>
  [...container.querySelectorAll<HTMLInputElement>('input[type="radio"]')].find(
    (input) => input.closest('label')?.textContent?.includes(labelId)
  );

test('resolved Router command and member templates appear as editable defaults', async () => {
  const root = createRoot(container);
  const peers = [
    '--prefill http://{{peer.ip}}:{{peer.port}}',
    '--decode http://{{peer.ip}}:{{peer.port}}',
    '--epd-config {"encoder_urls":{{encoder_urls_json}}}'
  ];
  const required = ['--vllm-pd-disaggregation', '--kv-connector nixl'];
  try {
    await act(async () =>
      root.render(
        createElement(
          Form,
          { initialValues: { roles: [{ name: 'router' }] } },
          createElement(RouterForm, {
            index: 0,
            mode,
            resolved: {
              backend: 'vLLM Router',
              command_source: 'backend_version',
              run_command:
                'python3 -m router --host {{worker_ip}} --port {{port}} --label "PD --name test"',
              required_args: required,
              peer_defaults: peers,
              parameter_sources: Object.fromEntries(
                ['--prefill', '--decode', '--epd-config'].map((flag) => [
                  flag,
                  'platform'
                ])
              )
            }
          } as any)
        )
      )
    );
    const props = (parameters as any).mock.calls.at(-1).arguments[0];
    assert.deepEqual(
      new Set(props.optionalDefaults),
      new Set([
        ...required,
        ...peers,
        '--host {{worker_ip}}',
        '--port {{port}}',
        '--label "PD --name test"'
      ])
    );
    assert.ok(
      (groupsView as any).mock.calls
        .at(-1)
        .arguments[0].groups.every((group: any) => !group.rows?.length)
    );
  } finally {
    await act(async () => root.unmount());
  }
});

for (const initialCommand of [null, template]) {
  test(`Router catalog parameters follow command ownership from ${initialCommand ? 'custom' : 'automatic'}`, async () => {
    const root = createRoot(container);
    const ref = createRef<FormInstance>();
    const Harness = () => {
      const [form] = Form.useForm();
      return createElement(
        Form,
        {
          form,
          ref,
          initialValues: {
            roles: [
              {
                name: 'router',
                run_command: initialCommand,
                backend_parameters: ['--own-option value']
              }
            ]
          }
        },
        createElement(RouterForm, { index: 0, mode })
      );
    };
    const paramsPath = ['roles', 0, 'backend_parameters'];
    const commandPath = ['roles', 0, 'run_command'];
    try {
      await act(async () => root.render(createElement(Harness)));
      assert.deepEqual(
        ref.current!.getFieldValue(paramsPath),
        initialCommand
          ? ['--own-option value']
          : ['--host {{worker_ip}}', '--own-option value']
      );
      await act(async () => ref.current!.setFieldValue(commandPath, template));
      assert.deepEqual(ref.current!.getFieldValue(paramsPath), [
        '--own-option value'
      ]);
      assert.equal(
        ref.current!.getFieldValue(['roles', 0, '__injected']),
        undefined
      );
      await act(async () => ref.current!.setFieldValue(commandPath, ''));
      assert.deepEqual(ref.current!.getFieldValue(paramsPath), [
        '--host {{worker_ip}}',
        '--own-option value'
      ]);
    } finally {
      await act(async () => root.unmount());
    }
  });
}

for (const backend of ['vLLM', 'router-custom']) {
  test(`${backend} backend commands own flags and stop recipe parameter seeding`, async () => {
    const { FormContext } = await import('../../config/form-context.ts');
    const root = createRoot(container);
    const ref = createRef<FormInstance>();
    const Harness = () => {
      const [form] = Form.useForm();
      return createElement(
        Form,
        {
          form,
          ref,
          initialValues: {
            roles: [
              {
                name: 'router',
                backend,
                backend_parameters: ['--own-option value']
              }
            ]
          }
        },
        createElement(
          FormContext.Provider,
          {
            value: {
              flatBackendOptions: [
                {
                  value: backend,
                  default_run_command: 'router --custom-flags',
                  versions: []
                }
              ]
            } as any
          },
          createElement(RouterForm, { index: 0, mode })
        )
      );
    };
    try {
      await act(async () => root.render(createElement(Harness)));
      assert.deepEqual(
        ref.current!.getFieldValue(['roles', 0, 'backend_parameters']),
        ['--own-option value']
      );
      await act(async () =>
        ref.current!.setFieldValue(['roles', 0, 'backend'], null)
      );
      assert.deepEqual(
        ref.current!.getFieldValue(['roles', 0, 'backend_parameters']),
        ['--host {{worker_ip}}', '--own-option value']
      );
    } finally {
      await act(async () => root.unmount());
    }
  });
}

test('RouterForm renders read-only launch_preview when resolved includes launch_preview', async () => {
  const root = createRoot(container);
  try {
    await act(async () =>
      root.render(
        createElement(
          Form,
          { initialValues: { roles: [{ name: 'router' }] } },
          createElement(RouterForm, {
            index: 0,
            mode,
            resolved: {
              backend: 'vLLM Router',
              command_source: 'recipe',
              required_args: ['--vllm-pd-disaggregation'],
              launch_preview: [
                'vllm-router',
                '--vllm-pd-disaggregation',
                '--policy',
                'cache_aware'
              ]
            }
          } as any)
        )
      )
    );
    const previewBox = container.querySelector(
      '[data-launch-command-preview]'
    )!;
    assert.ok(previewBox);
    const toggle = previewBox.querySelector<HTMLButtonElement>(
      'button[aria-expanded]'
    )!;
    assert.equal(toggle.getAttribute('aria-expanded'), 'false');
    await act(async () => toggle.click());
    const pre = previewBox.querySelector('pre')!;
    assert.match(pre.textContent || '', /vllm-router/);
    assert.match(pre.textContent || '', /--vllm-pd-disaggregation/);
    assert.match(pre.textContent || '', /--policy cache_aware/);
  } finally {
    await act(async () => root.unmount());
  }
});

test('single-router managed mode (vllm-nixl) hides Router Type dropdown and supports Auto / Custom Image with optional run_command', async () => {
  const root = createRoot(container);
  const ref = createRef<FormInstance>();
  try {
    await act(async () =>
      root.render(
        createElement(
          Form,
          {
            ref,
            initialValues: {
              disaggregation: { mode: 'vllm-nixl', topology: 'pd' },
              roles: [
                {
                  name: 'router',
                  replicas: 1,
                  backend_version: '0.1.17',
                  overrides: { backend: false }
                }
              ]
            }
          },
          createElement(RouterForm, {
            index: 0,
            modeName: 'vllm-nixl',
            routerFamilies: ['vLLM Router'],
            resolved: {
              backend: 'vLLM Router',
              backend_version: '0.1.17',
              image_name: 'quay.io/gpustack/vllm-router:0.1.17',
              artifact: {
                image_name: 'quay.io/gpustack/vllm-router:0.1.17',
                platform: 'linux/amd64',
                dependencies: {}
              }
            } as any
          })
        )
      )
    );

    // No cluttered Router Type dropdown when only 1 router type exists.
    assert.equal(
      container.querySelector(
        'select[aria-label="models.form.roles.router.type"]'
      ),
      null
    );
    const summary = container.querySelector(
      '[data-router-image-summary="auto"]'
    );
    assert.ok(summary);
    assert.match(
      summary.textContent || '',
      /quay\.io\/gpustack\/vllm-router:0\.1\.17/
    );
    assert.doesNotMatch(
      summary.textContent || '',
      /vLLM Router|linux\/amd64|models\.form\.roles\.cpuonly|models\.form\.pd\.runnerImage/
    );

    // Switch to Custom Image -> pins concrete 'vLLM Router', clears backend_version, run_command optional.
    const customRadio = modeRadio('models.form.roles.router.customImage')!;
    await act(async () => customRadio.click());
    assert.equal(
      ref.current!.getFieldValue(['roles', 0, 'backend']),
      'vLLM Router'
    );
    assert.equal(
      ref.current!.getFieldValue(['roles', 0, 'backend_version']),
      null
    );
    assert.equal(
      ref.current!.getFieldValue(['roles', 0, 'overrides', 'backend']),
      true
    );
    const imageInput = container.querySelector<HTMLInputElement>(
      'input[aria-label="backend.imageName"]'
    )!;
    const commandInput = container.querySelector<HTMLTextAreaElement>(
      'textarea[aria-label="backend.runCommand"]'
    )!;
    assert.equal(imageInput.closest('.ant-form-item-hidden'), null);
    assert.equal(commandInput.closest('.ant-form-item-hidden'), null);
    assert.equal(commandInput.getAttribute('data-required'), 'false');
    assert.ok(container.querySelector('[data-testid="router-command-help"]'));

    await act(async () => {
      ref.current!.setFieldValue(
        ['roles', 0, 'image_name'],
        'registry.local/vllm-router:dev'
      );
    });
    const [payload] = rolesFormToPayload(ref.current!.getFieldValue('roles'), {
      disaggregation: { mode: 'vllm-nixl', topology: 'pd' }
    })!;
    assert.equal(payload.backend, 'vLLM Router');
    assert.equal(payload.image_name, 'registry.local/vllm-router:dev');
    assert.equal(payload.backend_version, null);
    assert.equal(payload.run_command, null);

    // Switch back to Auto -> clears image_name, run_command, and backend override.
    const autoRadio = modeRadio('models.form.roles.router.imageAuto')!;
    await act(async () => autoRadio.click());
    assert.equal(ref.current!.getFieldValue(['roles', 0, 'image_name']), null);
    assert.equal(ref.current!.getFieldValue(['roles', 0, 'run_command']), null);
    assert.equal(ref.current!.getFieldValue(['roles', 0, 'backend']), null);
    assert.ok(container.querySelector('[data-router-image-summary="auto"]'));
  } finally {
    await act(async () => root.unmount());
  }
});

test('multi-router managed modes (vllm-ascend-mooncake & sglang-mooncake) keep concrete Router Type in Custom Image mode', async () => {
  const root = createRoot(container);
  const ref = createRef<FormInstance>();
  try {
    // 1. vllm-ascend-mooncake P/D: vLLM Router <-> MindIE-Motor
    await act(async () =>
      root.render(
        createElement(
          Form,
          {
            key: 'ascend',
            ref,
            initialValues: {
              disaggregation: { mode: 'vllm-ascend-mooncake', topology: 'pd' },
              roles: [
                { name: 'router', replicas: 1, overrides: { backend: false } }
              ]
            }
          },
          createElement(RouterForm, {
            index: 0,
            modeName: 'vllm-ascend-mooncake',
            routerFamilies: ['vLLM Router', 'MindIE-Motor']
          })
        )
      )
    );
    const typeSelect = () =>
      container.querySelector<HTMLSelectElement>(
        'select[aria-label="models.form.roles.router.type"]'
      )!;
    assert.ok(typeSelect());
    const unresolvedSummary = container.querySelector(
      '[data-router-image-summary="auto"]'
    );
    assert.ok(unresolvedSummary);
    assert.match(
      unresolvedSummary.textContent || '',
      /models\.form\.roles\.router\.imageAutoHint/
    );
    assert.doesNotMatch(
      unresolvedSummary.textContent || '',
      /vLLM Router|linux\/amd64|linux\/arm64|models\.form\.roles\.cpuonly/
    );
    assert.deepEqual(
      [...typeSelect().options].map((option) => option.value),
      ['__router_type_auto__', 'vLLM Router', 'MindIE-Motor']
    );

    await act(async () => {
      typeSelect().value = 'MindIE-Motor';
      typeSelect().dispatchEvent(
        new dom.window.Event('change', { bubbles: true })
      );
    });
    assert.equal(
      ref.current!.getFieldValue(['roles', 0, 'backend']),
      'MindIE-Motor'
    );

    await act(async () =>
      modeRadio('models.form.roles.router.customImage')!.click()
    );
    // Auto option is excluded in Custom Image mode; backend stays concrete MindIE-Motor.
    assert.deepEqual(
      [...typeSelect().options].map((option) => option.value),
      ['vLLM Router', 'MindIE-Motor']
    );
    assert.equal(
      ref.current!.getFieldValue(['roles', 0, 'backend']),
      'MindIE-Motor'
    );
    const motorCmd = container.querySelector<HTMLTextAreaElement>(
      'textarea[aria-label="backend.runCommand"]'
    )!;
    assert.equal(motorCmd.getAttribute('data-required'), 'false');
    assert.equal(
      motorCmd.placeholder,
      'models.form.roles.router.command.motor.placeholder'
    );
    assert.equal(
      motorCmd.getAttribute('data-description'),
      'models.form.roles.router.command.motor.tips'
    );

    // Returning to Auto clears image_name/run_command while keeping MindIE-Motor selected.
    await act(async () => {
      ref.current!.setFieldValue(['roles', 0, 'image_name'], 'my/motor:dev');
      ref.current!.setFieldValue(
        ['roles', 0, 'run_command'],
        'python3 -m custom'
      );
    });
    await act(async () =>
      modeRadio('models.form.roles.router.imageAuto')!.click()
    );
    assert.equal(ref.current!.getFieldValue(['roles', 0, 'image_name']), null);
    assert.equal(ref.current!.getFieldValue(['roles', 0, 'run_command']), null);
    assert.equal(
      ref.current!.getFieldValue(['roles', 0, 'backend']),
      'MindIE-Motor'
    );

    // 2. sglang-mooncake: sgl-router <-> SGLang Model Gateway
    await act(async () =>
      root.render(
        createElement(
          Form,
          {
            key: 'sglang',
            ref,
            initialValues: {
              disaggregation: { mode: 'sglang-mooncake', topology: 'pd' },
              roles: [
                { name: 'router', replicas: 1, overrides: { backend: false } }
              ]
            }
          },
          createElement(RouterForm, {
            index: 0,
            modeName: 'sglang-mooncake',
            routerFamilies: ['sgl-router', 'SGLang Model Gateway']
          })
        )
      )
    );
    await act(async () =>
      modeRadio('models.form.roles.router.customImage')!.click()
    );
    assert.equal(
      ref.current!.getFieldValue(['roles', 0, 'backend']),
      'sgl-router'
    );
    await act(async () => {
      typeSelect().value = 'SGLang Model Gateway';
      typeSelect().dispatchEvent(
        new dom.window.Event('change', { bubbles: true })
      );
    });
    assert.equal(
      ref.current!.getFieldValue(['roles', 0, 'backend']),
      'SGLang Model Gateway'
    );
  } finally {
    await act(async () => root.unmount());
  }
});

test('custom transport mode offers Custom (run_command required) and MindIE-Motor (run_command optional)', async () => {
  const root = createRoot(container);
  const ref = createRef<FormInstance>();
  try {
    await act(async () =>
      root.render(
        createElement(
          Form,
          {
            ref,
            initialValues: {
              disaggregation: { mode: 'custom' },
              roles: [
                { name: 'router', replicas: 1, overrides: { backend: false } }
              ]
            }
          },
          createElement(RouterForm, {
            index: 0,
            modeName: 'custom',
            routerFamilies: []
          })
        )
      )
    );

    // No Auto / Custom Image segmented switcher in custom transport mode.
    assert.equal(modeRadio('models.form.roles.router.imageAuto'), undefined);
    const typeSelect = container.querySelector<HTMLSelectElement>(
      'select[aria-label="models.form.roles.router.type"]'
    )!;
    assert.deepEqual(
      [...typeSelect.options].map((option) => option.value),
      ['Custom', 'MindIE-Motor']
    );
    assert.equal(typeSelect.value, 'Custom');

    const commandInput = () =>
      container.querySelector<HTMLTextAreaElement>(
        'textarea[aria-label="backend.runCommand"]'
      )!;
    assert.equal(commandInput().getAttribute('data-required'), 'true');
    assert.ok(container.querySelector('[data-testid="router-command-help"]'));

    // Switch to MindIE-Motor -> run_command becomes optional and sets backend = MindIE-Motor.
    await act(async () => {
      typeSelect.value = 'MindIE-Motor';
      typeSelect.dispatchEvent(
        new dom.window.Event('change', { bubbles: true })
      );
    });
    assert.equal(
      ref.current!.getFieldValue(['roles', 0, 'backend']),
      'MindIE-Motor'
    );
    assert.equal(commandInput().getAttribute('data-required'), 'false');
    assert.equal(
      commandInput().placeholder,
      'models.form.roles.router.command.motor.placeholder'
    );
    assert.equal(
      container.querySelector('[data-testid="router-command-help"]'),
      null
    );
  } finally {
    await act(async () => root.unmount());
  }
});

test('legacy SGLang Router backend displays as disabled legacy option instead of Auto and can be cleared to Auto', async () => {
  const root = createRoot(container);
  const ref = createRef<FormInstance>();
  try {
    await act(async () =>
      root.render(
        createElement(
          Form,
          {
            ref,
            initialValues: {
              disaggregation: { mode: 'sglang-mooncake', topology: 'pd' },
              roles: [
                {
                  name: 'router',
                  replicas: 1,
                  backend: 'SGLang Router',
                  backend_version: '0.1.0',
                  overrides: { backend: true }
                }
              ]
            }
          },
          createElement(RouterForm, {
            index: 0,
            modeName: 'sglang-mooncake',
            routerFamilies: ['sgl-router', 'SGLang Model Gateway']
          })
        )
      )
    );

    const typeSelect = container.querySelector<HTMLSelectElement>(
      'select[aria-label="models.form.roles.router.type"]'
    )!;
    assert.ok(typeSelect);
    // Must show the legacy value instead of masquerading as Auto.
    assert.equal(typeSelect.value, 'SGLang Router');
    const legacyOption = [...typeSelect.options].find(
      (opt) => opt.value === 'SGLang Router'
    );
    assert.ok(legacyOption);
    assert.equal(legacyOption.disabled, true);

    // Selecting Auto triggers onChange and clears backend + hidden backend_version.
    await act(async () => {
      typeSelect.value = '__router_type_auto__';
      typeSelect.dispatchEvent(
        new dom.window.Event('change', { bubbles: true })
      );
    });
    assert.equal(ref.current!.getFieldValue(['roles', 0, 'backend']), null);
    assert.equal(
      ref.current!.getFieldValue(['roles', 0, 'backend_version']),
      null
    );
    assert.equal(
      ref.current!.getFieldValue(['roles', 0, 'overrides', 'backend']),
      false
    );
    assert.equal(typeSelect.value, '__router_type_auto__');
    // Legacy option disappears once cleared.
    assert.equal(
      [...typeSelect.options].some((opt) => opt.value === 'SGLang Router'),
      false
    );
  } finally {
    await act(async () => root.unmount());
  }
});

test('custom router exposes volume mounts and switching to MindIE-Motor clears overrides', async () => {
  const container = document.createElement('div');
  const root = createRoot(container);
  const ref = createRef<FormInstance>();
  const Harness = () => {
    const [form] = Form.useForm();
    (ref as any).current = form;
    return createElement(
      Form,
      {
        form,
        initialValues: {
          disaggregation: { mode: 'custom', topology: 'pd' },
          roles: [
            {
              name: 'router',
              replicas: 1,
              backend: 'Custom',
              image_name: 'my-org/router:v1',
              run_command: 'router --port {{port}}',
              volume_mounts_override: true,
              volume_mounts: [
                {
                  type: 'host_path',
                  host_path: '/mnt/cfg',
                  mount_path: '/cfg',
                  read_only: true
                }
              ]
            }
          ]
        }
      },
      createElement(RouterForm, { index: 0, modeName: 'custom' })
    );
  };
  try {
    await act(async () => root.render(createElement(Harness)));
    assert.ok(
      container.querySelector('[data-testid="router-volume-mounts-0"]')
    );

    const typeSelect = container.querySelector<HTMLSelectElement>(
      'select[aria-label="models.form.roles.router.type"]'
    )!;
    await act(async () => {
      typeSelect.value = 'MindIE-Motor';
      typeSelect.dispatchEvent(
        new dom.window.Event('change', { bubbles: true })
      );
    });
    assert.equal(
      container.querySelector('[data-testid="router-volume-mounts-0"]'),
      null
    );
    assert.equal(
      ref.current!.getFieldValue(['roles', 0, 'volume_mounts_override']),
      false
    );
    assert.equal(
      ref.current!.getFieldValue(['roles', 0, 'volume_mounts']),
      null
    );
  } finally {
    await act(async () => root.unmount());
  }
});

test('editing PD router preserves saved volume_mounts ([] and non-empty) across async plan resolution', async () => {
  for (const savedMounts of [
    [
      {
        type: 'host_path',
        host_path: '/mnt/cfg',
        mount_path: '/cfg',
        read_only: true
      }
    ],
    []
  ]) {
    const container = document.createElement('div');
    const root = createRoot(container);
    const ref = createRef<FormInstance>();
    const Harness = ({ resolved }: { resolved?: any }) => {
      const [form] = Form.useForm();
      (ref as any).current = form;
      return createElement(
        Form,
        {
          form,
          initialValues: {
            disaggregation: { mode: 'sglang-mooncake', topology: 'pd' },
            roles: [
              {
                name: 'router',
                replicas: 1,
                backend: 'sgl-router',
                volume_mounts_override: true,
                volume_mounts: savedMounts
              }
            ]
          }
        },
        createElement(RouterForm, {
          index: 0,
          modeName: 'sglang-mooncake',
          resolved
        })
      );
    };
    try {
      // Initial render before async preview resolves must NOT wipe saved mounts.
      await act(async () =>
        root.render(createElement(Harness, { resolved: undefined }))
      );
      assert.equal(
        ref.current!.getFieldValue(['roles', 0, 'volume_mounts_override']),
        true
      );
      assert.deepEqual(
        ref.current!.getFieldValue(['roles', 0, 'volume_mounts']),
        savedMounts
      );

      // Once preview resolves as engine-sourced, mounts stay intact and visible.
      await act(async () =>
        root.render(
          createElement(Harness, {
            resolved: { backend: 'sgl-router', image_source: 'engine' }
          })
        )
      );
      assert.ok(
        container.querySelector('[data-testid="router-volume-mounts-0"]')
      );
      assert.equal(
        ref.current!.getFieldValue(['roles', 0, 'volume_mounts_override']),
        true
      );
      assert.deepEqual(
        ref.current!.getFieldValue(['roles', 0, 'volume_mounts']),
        savedMounts
      );

      // Once preview confirms role_catalog isolation, mounts are cleared and hidden.
      await act(async () =>
        root.render(
          createElement(Harness, {
            resolved: { backend: 'sgl-router', image_source: 'role_catalog' }
          })
        )
      );
      assert.equal(
        container.querySelector('[data-testid="router-volume-mounts-0"]'),
        null
      );
      assert.equal(
        ref.current!.getFieldValue(['roles', 0, 'volume_mounts_override']),
        false
      );
      assert.equal(
        ref.current!.getFieldValue(['roles', 0, 'volume_mounts']),
        null
      );
    } finally {
      await act(async () => root.unmount());
    }
  }
});

test('switching router image mode to auto or switching router type clears volume_mounts immediately', async () => {
  const container = document.createElement('div');
  const root = createRoot(container);
  const ref = createRef<FormInstance>();
  const Harness = () => {
    const [form] = Form.useForm();
    (ref as any).current = form;
    return createElement(
      Form,
      {
        form,
        initialValues: {
          disaggregation: { mode: 'sglang-mooncake', topology: 'pd' },
          roles: [
            {
              name: 'router',
              replicas: 1,
              backend: 'SGLang Model Gateway',
              image_name: 'my-org/gw:v1',
              overrides: { backend: true },
              volume_mounts_override: true,
              volume_mounts: [
                {
                  type: 'host_path',
                  host_path: '/mnt/cfg',
                  mount_path: '/cfg',
                  read_only: true
                }
              ]
            }
          ]
        }
      },
      createElement(RouterForm, {
        index: 0,
        modeName: 'sglang-mooncake',
        routerFamilies: ['sgl-router', 'SGLang Model Gateway']
      })
    );
  };
  try {
    await act(async () => root.render(createElement(Harness)));
    assert.ok(
      container.querySelector('[data-testid="router-volume-mounts-0"]')
    );

    // Switch back from custom image to auto without waiting for preview resolution.
    const autoRadio = [
      ...container.querySelectorAll<HTMLInputElement>('input[type="radio"]')
    ].find((input) =>
      input
        .closest('label')
        ?.textContent?.includes('models.form.roles.router.imageAuto')
    )!;
    assert.ok(autoRadio);
    await act(async () => {
      autoRadio.click();
    });
    assert.equal(
      ref.current!.getFieldValue(['roles', 0, 'volume_mounts_override']),
      false
    );
    assert.equal(
      ref.current!.getFieldValue(['roles', 0, 'volume_mounts']),
      null
    );

    // Re-seed mounts and switch router type -> also clears mounts immediately.
    await act(async () => {
      ref.current!.setFieldValue(['roles', 0, 'volume_mounts_override'], true);
      ref.current!.setFieldValue(['roles', 0, 'volume_mounts'], []);
    });
    const typeSelect = container.querySelector<HTMLSelectElement>(
      'select[aria-label="models.form.roles.router.type"]'
    )!;
    await act(async () => {
      typeSelect.value = 'sgl-router';
      typeSelect.dispatchEvent(
        new dom.window.Event('change', { bubbles: true })
      );
    });
    assert.equal(
      ref.current!.getFieldValue(['roles', 0, 'volume_mounts_override']),
      false
    );
    assert.equal(
      ref.current!.getFieldValue(['roles', 0, 'volume_mounts']),
      null
    );
  } finally {
    await act(async () => root.unmount());
  }
});
