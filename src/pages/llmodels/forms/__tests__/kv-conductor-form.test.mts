import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { PDResolvedRole } from '../../apis/pd-deployments';

let capturedParamsProps: any;
let capturedEnvProps: any;
let capturedResourcesProps: any;
let capturedSchedulingProps: any;

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: ({ id }: { id: string }) => id
    })
  }
});
mock.module('antd-style', {
  namedExports: {
    createStyles: () => () => ({
      styles: {
        imageCard: 'image-card',
        modeSwitcher: 'mode-switcher'
      }
    })
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    useAppUtils: () => ({ getRuleMessage: (_: string, id: string) => id }),
    TextAttribute: ({ children }: any) =>
      createElement('span', { 'data-testid': 'optional-tag' }, children),
    Input: {
      Input: ({ label, value, onChange, required }: any) =>
        createElement('input', {
          'aria-label': label,
          'data-required': String(!!required),
          value: value ?? '',
          onChange: (event: any) => onChange?.(event)
        }),
      TextArea: ({
        label,
        value,
        onChange,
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
            placeholder,
            'data-description': description,
            value: value ?? '',
            onChange: (event: any) => onChange?.(event)
          })
        )
    }
  }
});
mock.module('../backend-parameters-list.tsx', {
  defaultExport: (props: any) => {
    capturedParamsProps = props;
    return createElement('div', { 'data-testid': 'conductor-params' });
  }
});
mock.module('../roles/override-section.tsx', {
  defaultExport: ({ prefix, children }: any) =>
    createElement('div', null, prefix, children)
});
mock.module('../roles/system-managed.tsx', {
  defaultExport: ({ groups }: any) =>
    createElement(
      'div',
      null,
      groups.map((group: any, index: number) =>
        createElement('div', { key: index }, group.title, group.footer)
      )
    )
});
mock.module('../roles/role-environment.tsx', {
  defaultExport: (props: any) => {
    capturedEnvProps = props;
    return createElement('div', { 'data-testid': 'conductor-env' });
  }
});
mock.module('../roles/router-scheduling.tsx', {
  namedExports: {
    __esModule: true,
    default: (props: any) => {
      capturedSchedulingProps = props;
      return createElement('div', { 'data-testid': 'conductor-scheduling' });
    },
    RouterResources: (props: any) => {
      capturedResourcesProps = props;
      return createElement('div', { 'data-testid': 'conductor-resources' });
    }
  }
});

const dom = new JSDOM('<!doctype html><div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  getComputedStyle: { configurable: true, value: dom.window.getComputedStyle },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  Element: { configurable: true, value: dom.window.Element },
  SVGElement: { configurable: true, value: dom.window.SVGElement },
  ShadowRoot: { configurable: true, value: dom.window.ShadowRoot },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
dom.window.matchMedia = (media) => ({
  matches: false,
  media,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => false
});
after(() => dom.window.close());

const { Form } = await import('antd');
const { default: KVConductorForm } =
  await import('../roles/kv-conductor-form.tsx');

const container = document.getElementById('root')!;

const sampleResolved: PDResolvedRole = {
  image_name: 'quay.io/gpustack/mindie-motor:3.3.0',
  backend_parameters: [],
  env: {},
  command_source: 'recipe',
  parameter_sources: {},
  env_sources: {},
  required_args: ['--pending-ttl-secs', '60'],
  required_env: { RUST_LOG: 'info' },
  ports: [],
  artifact: {
    image_name: 'quay.io/gpustack/mindie-motor:3.3.0',
    platform: 'linux/arm64',
    dependencies: {}
  },
  capabilities: [],
  common_parameters: ['--pending-ttl-secs', '--log-level']
};

async function mountConductor(
  initialRole: Record<string, any> = { name: 'kv-conductor', replicas: 1 },
  resolved?: PDResolvedRole
) {
  capturedParamsProps = undefined;
  capturedEnvProps = undefined;
  capturedResourcesProps = undefined;
  capturedSchedulingProps = undefined;
  const root = createRoot(container);
  let form!: ReturnType<typeof Form.useForm>[0];

  function Harness() {
    [form] = Form.useForm();
    return createElement(
      Form,
      { form, initialValues: { roles: [initialRole] } },
      createElement(KVConductorForm, { index: 0, resolved })
    );
  }

  await act(async () => root.render(createElement(Harness)));
  return {
    form,
    unmount: () => act(async () => root.unmount())
  };
}

const modeRadio = (labelId: string) =>
  [...container.querySelectorAll<HTMLInputElement>('input[type="radio"]')].find(
    (input) => input.closest('label')?.textContent?.includes(labelId)
  );

test('KVConductorForm has no Backend or Backend Version dropdowns and defaults to MindIE-Motor auto image', async () => {
  const { form, unmount } = await mountConductor(
    { name: 'kv-conductor', replicas: 1 },
    sampleResolved
  );
  try {
    assert.equal(container.querySelector('select'), null);
    assert.doesNotMatch(
      container.textContent || '',
      /models\.form\.backend(?!_parameters)|backend\.version/
    );

    const autoRadio = modeRadio('models.form.roles.conductor.imageAuto');
    const customRadio = modeRadio('models.form.roles.conductor.customImage');
    assert.ok(autoRadio);
    assert.ok(customRadio);
    assert.equal(autoRadio.checked, true);
    assert.equal(customRadio.checked, false);

    const summary = container.querySelector(
      '[data-conductor-image-summary="auto"]'
    );
    assert.ok(summary);
    assert.match(
      summary.textContent || '',
      /quay\.io\/gpustack\/mindie-motor:3\.3\.0/
    );
    assert.doesNotMatch(
      summary.textContent || '',
      /linux\/arm64|linux\/amd64|models\.form\.roles\.cpuonly/
    );

    // Custom image & run_command fields are hidden in Auto mode
    const imageInput = container.querySelector<HTMLInputElement>(
      'input[aria-label="backend.imageName"]'
    );
    const commandInput = container.querySelector<HTMLTextAreaElement>(
      'textarea[aria-label="backend.runCommand"]'
    );
    assert.ok(imageInput?.closest('.ant-form-item-hidden'));
    assert.ok(commandInput?.closest('.ant-form-item-hidden'));

    // Parameters, env, resources, and scheduling remain wired to resolved defaults
    assert.deepEqual(capturedParamsProps.namePrefix, ['roles', 0]);
    assert.equal(capturedParamsProps.router, null);
    assert.deepEqual(capturedParamsProps.optionalDefaults, [
      '--pending-ttl-secs 60'
    ]);
    assert.deepEqual(
      capturedParamsProps.routerHints,
      sampleResolved.common_parameters
    );
    assert.deepEqual(capturedEnvProps.optionalDefaults, { RUST_LOG: 'info' });
    assert.equal(capturedResourcesProps.conductor, true);
    assert.equal(capturedSchedulingProps.conductor, true);

    // Toggle to Custom Image -> inputs become visible and editable
    await act(async () => customRadio.click());
    assert.equal(customRadio.checked, true);
    assert.equal(
      container.querySelector('[data-conductor-image-summary="auto"]'),
      null
    );
    assert.equal(imageInput?.closest('.ant-form-item-hidden'), null);
    assert.equal(commandInput?.closest('.ant-form-item-hidden'), null);

    await act(async () => {
      form.setFieldValue(['roles', 0, 'image_name'], 'custom/conductor:dev');
      form.setFieldValue(['roles', 0, 'run_command'], '--port {{port}}');
    });
    assert.equal(
      form.getFieldValue(['roles', 0, 'image_name']),
      'custom/conductor:dev'
    );
    assert.equal(
      form.getFieldValue(['roles', 0, 'run_command']),
      '--port {{port}}'
    );

    // Toggle back to Auto -> clears image_name and run_command
    await act(async () => autoRadio.click());
    assert.equal(autoRadio.checked, true);
    assert.equal(form.getFieldValue(['roles', 0, 'image_name']), undefined);
    assert.equal(form.getFieldValue(['roles', 0, 'run_command']), undefined);
    assert.ok(container.querySelector('[data-conductor-image-summary="auto"]'));
  } finally {
    await unmount();
  }
});

test('KVConductorForm opens in Custom Image mode when role already specifies image_name', async () => {
  const { unmount } = await mountConductor(
    {
      name: 'kv-conductor',
      replicas: 1,
      image_name: 'registry.local/conductor:v2',
      run_command: '--workers 2'
    },
    sampleResolved
  );
  try {
    const customRadio = modeRadio('models.form.roles.conductor.customImage');
    assert.equal(customRadio?.checked, true);
    assert.equal(
      container.querySelector('[data-conductor-image-summary="auto"]'),
      null
    );
    const imageInput = container.querySelector<HTMLInputElement>(
      'input[aria-label="backend.imageName"]'
    );
    const commandInput = container.querySelector<HTMLTextAreaElement>(
      'textarea[aria-label="backend.runCommand"]'
    );
    assert.equal(imageInput?.value, 'registry.local/conductor:v2');
    assert.equal(commandInput?.value, '--workers 2');
    assert.equal(imageInput?.closest('.ant-form-item-hidden'), null);
    assert.equal(commandInput?.closest('.ant-form-item-hidden'), null);
  } finally {
    await unmount();
  }
});

test('KVConductorForm renders read-only launch_preview when resolved provides launch_preview', async () => {
  const { unmount } = await mountConductor(
    { name: 'kv-conductor', replicas: 1 },
    {
      ...sampleResolved,
      launch_preview: ['kv-conductor', '--pending-ttl-secs', '60']
    }
  );
  try {
    const previewBox = container.querySelector(
      '[data-launch-command-preview]'
    )!;
    assert.ok(previewBox);
    const toggle = previewBox.querySelector<HTMLButtonElement>(
      'button[aria-expanded]'
    )!;
    await act(async () => toggle.click());
    assert.match(
      previewBox.querySelector('pre')?.textContent || '',
      /kv-conductor \\\n  --pending-ttl-secs 60/
    );
  } finally {
    await unmount();
  }
});

test('KVConductorForm inherits Router custom MindIE-Motor image in Auto mode and provides optional run_command hints in Custom mode', async () => {
  const root = createRoot(container);
  let form!: ReturnType<typeof Form.useForm>[0];

  function Harness() {
    [form] = Form.useForm();
    return createElement(
      Form,
      {
        form,
        initialValues: {
          disaggregation: { mode: 'custom' },
          roles: [
            {
              name: 'router',
              replicas: 1,
              backend: 'MindIE-Motor',
              image_name: 'registry.local/mindie-motor:custom-3.3'
            },
            { name: 'kv-conductor', replicas: 1 }
          ]
        }
      },
      createElement(KVConductorForm, { index: 1 })
    );
  }

  await act(async () => root.render(createElement(Harness)));
  try {
    const summary = container.querySelector(
      '[data-conductor-image-summary="auto"]'
    );
    assert.ok(summary);
    assert.match(
      summary.textContent || '',
      /registry\.local\/mindie-motor:custom-3\.3/
    );
    assert.doesNotMatch(
      summary.textContent || '',
      /linux\/arm64|linux\/amd64|models\.form\.roles\.cpuonly/
    );

    const customRadio = modeRadio('models.form.roles.conductor.customImage')!;
    await act(async () => customRadio.click());
    const commandInput = container.querySelector<HTMLTextAreaElement>(
      'textarea[aria-label="backend.runCommand"]'
    )!;
    assert.equal(
      commandInput.placeholder,
      'models.form.roles.conductor.runCommand.placeholder'
    );
    assert.equal(
      commandInput.getAttribute('data-description'),
      'models.form.roles.conductor.runCommand.tips'
    );
    assert.ok(container.querySelector('[data-testid="optional-tag"]'));
    assert.equal(form.getFieldValue(['roles', 1, 'image_name']), undefined);
  } finally {
    await act(async () => root.unmount());
  }
});

test('KVConductorForm shows auto hint without platform or cpuonly meta when image is unresolved', async () => {
  const { unmount } = await mountConductor({
    name: 'kv-conductor',
    replicas: 1
  });
  try {
    const summary = container.querySelector(
      '[data-conductor-image-summary="auto"]'
    );
    assert.ok(summary);
    assert.match(
      summary.textContent || '',
      /models\.form\.roles\.conductor\.imageAutoHint/
    );
    assert.doesNotMatch(
      summary.textContent || '',
      /linux\/arm64|linux\/amd64|models\.form\.roles\.cpuonly/
    );
  } finally {
    await unmount();
  }
});

test('KVConductorForm custom image required rule provides user-friendly message instead of raw field path', async () => {
  const { form, unmount } = await mountConductor({
    name: 'kv-conductor',
    replicas: 1
  });
  try {
    const customRadio = modeRadio('models.form.roles.conductor.customImage')!;
    await act(async () => customRadio.click());
    let validationError: any;
    try {
      await act(async () => {
        await form.validateFields();
      });
    } catch (error) {
      validationError = error;
    }
    assert.ok(validationError);
    assert.deepEqual(validationError.errorFields?.[0]?.errors, [
      'backend.imageName'
    ]);
  } finally {
    await unmount();
  }
});
