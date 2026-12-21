import type { FormInstance } from 'antd';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

mock.module('@gpustack/core-ui', {
  namedExports: {
    Input: {
      Input: ({ value, onChange, label, status }: any) =>
        createElement('input', {
          'aria-label': label,
          'data-status': status,
          value: value ?? '',
          onChange
        })
    },
    MetadataList: ({ dataList = [], children, onAdd, onDelete }: any) =>
      createElement(
        'div',
        { 'data-testid': 'metadata-list' },
        dataList.map((item: any, idx: number) =>
          createElement(
            'div',
            { key: idx },
            children(item, idx),
            createElement(
              'button',
              { type: 'button', onClick: () => onDelete?.(idx) },
              'delete'
            )
          )
        ),
        createElement(
          'button',
          { type: 'button', onClick: () => onAdd?.() },
          'add'
        )
      ),
    Select: ({ value, onChange, options = [], label, status }: any) =>
      createElement(
        'select',
        {
          'aria-label': label,
          'data-status': status,
          value: value ?? '',
          onChange: (e: any) => onChange?.(e.target.value)
        },
        options.map((opt: any) =>
          createElement(
            'option',
            { key: opt.value, value: opt.value },
            opt.label
          )
        )
      ),
    Switch: ({ checked, onChange, label }: any) =>
      createElement('input', {
        type: 'checkbox',
        'aria-label': label,
        checked: Boolean(checked),
        onChange: (e: any) => onChange?.(e.target.checked)
      }),
    useAppUtils: () => ({ getRuleMessage: (_: string, id: string) => id })
  }
});

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});

mock.module(
  new URL('../volume-mounts-list.module.less', import.meta.url).href,
  {
    defaultExport: {
      listWrapper: 'list-wrapper',
      itemGrid: 'item-grid',
      typeCell: 'type-cell',
      fullRightCell: 'full-right-cell',
      halfCell: 'half-cell',
      readonlyCell: 'readonly-cell'
    }
  }
);

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  Element: { configurable: true, value: dom.window.Element },
  SVGElement: { configurable: true, value: dom.window.SVGElement },
  Node: { configurable: true, value: dom.window.Node },
  MutationObserver: { configurable: true, value: dom.window.MutationObserver },
  ShadowRoot: { configurable: true, value: dom.window.ShadowRoot },
  getComputedStyle: { configurable: true, value: dom.window.getComputedStyle },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
dom.window.matchMedia = () =>
  ({
    matches: false,
    media: '',
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false
  }) as any;

const { Form, Input } = await import('antd');
const { FormContext } = await import('../../config/form-context.ts');
const { default: VolumeMountsList, RoleVolumeMountsMode } =
  await import('../volume-mounts-list.tsx');

const container = document.getElementById('root')!;
const root = createRoot(container);

after(async () => {
  await act(async () => {
    root.unmount();
  });
});

const clusterList = [
  { label: 'docker-1', value: 1, provider: 'Docker', state: 'ready' },
  { label: 'k8s-1', value: 2, provider: 'Kubernetes', state: 'ready' }
];

const renderHarness = async ({
  initialValues,
  submitAttempted,
  tick = 0
}: {
  initialValues: Record<string, any>;
  submitAttempted: boolean;
  tick?: number;
}) => {
  let formRef!: FormInstance;
  const Harness = ({
    attempted,
    renderTick
  }: {
    attempted: boolean;
    renderTick: number;
  }) => {
    const [form] = Form.useForm();
    formRef = form;
    return createElement(
      FormContext.Provider,
      {
        value: {
          action: 'create',
          clusterList,
          submitAttempted: attempted
        } as any
      },
      createElement(
        Form,
        { form, initialValues, 'data-tick': renderTick },
        createElement(
          Form.Item,
          { name: 'cluster_id' },
          createElement(Input, null)
        ),
        createElement(
          Form.Item,
          {
            name: 'name',
            rules: [{ required: true, message: 'name required' }]
          },
          createElement(Input, null)
        ),
        createElement(VolumeMountsList, null)
      )
    );
  };

  await act(async () => {
    root.render(
      createElement(Harness, { attempted: submitAttempted, renderTick: tick })
    );
  });

  return {
    getForm: () => formRef,
    rerender: async (attempted: boolean, nextTick: number) => {
      await act(async () => {
        root.render(
          createElement(Harness, {
            attempted,
            renderTick: nextTick
          })
        );
      });
    }
  };
};

test('submission retry succeeds after initial validation error with unset volume_mounts', async () => {
  const harness = await renderHarness({
    initialValues: { cluster_id: 1, name: '' },
    submitAttempted: false
  });
  const form = harness.getForm();

  // First submit fails because name is empty.
  await assert.rejects(() => form.validateFields());

  // Parent flips submitAttempted and re-renders (e.g., modal loading toggle).
  await harness.rerender(true, 1);

  // User fills the required field and clicks Save again while a re-render occurs.
  await act(async () => {
    form.setFieldValue('name', 'my-model');
  });
  const validatePromise = form.validateFields();
  await harness.rerender(true, 2);

  const values = await validatePromise;
  assert.equal(values.name, 'my-model');
});

test('validator rejects PVC mount after switching cluster from Kubernetes to Docker', async () => {
  const harness = await renderHarness({
    initialValues: {
      cluster_id: 2,
      name: 'k8s-model',
      volume_mounts: [
        {
          type: 'pvc',
          claim_name: 'shared-pvc',
          mount_path: '/data',
          read_only: false
        }
      ]
    },
    submitAttempted: true
  });
  const form = harness.getForm();

  // Valid on Kubernetes cluster.
  await form.validateFields();

  // Switch to Docker cluster -> PVC mount must now fail validation.
  await act(async () => {
    form.setFieldValue('cluster_id', 1);
  });
  await assert.rejects(
    () => form.validateFields(),
    (err: any) => {
      const messages = (err?.errorFields || []).flatMap(
        (f: any) => f.errors || []
      );
      return messages.includes('models.form.volumeMounts.pvc.k8sOnly');
    }
  );
});

test('validator rejects reserved mount paths, traversal, and normalized duplicates', async () => {
  const cases: Array<{ mounts: any[]; expectedError: string }> = [
    {
      mounts: [{ type: 'host_path', host_path: '/mnt/a', mount_path: '/proc' }],
      expectedError: 'models.form.volumeMounts.mountPath.reserved'
    },
    {
      mounts: [
        { type: 'host_path', host_path: '/mnt/a', mount_path: '/var/lib' }
      ],
      expectedError: 'models.form.volumeMounts.mountPath.reserved'
    },
    {
      mounts: [
        { type: 'host_path', host_path: '/mnt/../data', mount_path: '/data' }
      ],
      expectedError: 'models.form.volumeMounts.path.traversal'
    },
    {
      mounts: [
        { type: 'host_path', host_path: '/mnt/a', mount_path: '/data' },
        { type: 'host_path', host_path: '/mnt/b', mount_path: '/data/.' }
      ],
      expectedError: 'models.form.volumeMounts.mountPath.duplicate'
    }
  ];

  const harness = await renderHarness({
    initialValues: { cluster_id: 1, name: 'docker-model', volume_mounts: [] },
    submitAttempted: true
  });
  const form = harness.getForm();

  for (const { mounts, expectedError } of cases) {
    await act(async () => {
      form.setFieldValue('volume_mounts', mounts);
    });
    await assert.rejects(
      () => form.validateFields(),
      (err: any) => {
        const messages = (err?.errorFields || []).flatMap(
          (f: any) => f.errors || []
        );
        return messages.includes(expectedError);
      },
      `Expected ${expectedError} for ${JSON.stringify(mounts)}`
    );
  }
});

test('RoleVolumeMountsMode switching back to inherit clears role volume_mounts to null before notifying', async () => {
  let formRef!: FormInstance;
  const changes: Array<{ changed: any; all: any }> = [];

  const Harness = () => {
    const [form] = Form.useForm();
    formRef = form;
    return createElement(
      FormContext.Provider,
      {
        value: {
          action: 'edit',
          clusterList,
          onValuesChange: (changed: any, all: any) => {
            changes.push({ changed, all });
          }
        } as any
      },
      createElement(
        Form,
        {
          form,
          initialValues: {
            cluster_id: 1,
            roles: [
              {
                name: 'prefill',
                volume_mounts_override: true,
                volume_mounts: [
                  {
                    type: 'host_path',
                    host_path: '/mnt/data',
                    mount_path: '/data',
                    read_only: false
                  }
                ]
              }
            ]
          }
        },
        createElement(RoleVolumeMountsMode, { index: 0 })
      )
    );
  };

  await act(async () => {
    root.render(createElement(Harness));
  });

  const inheritRadio = [
    ...container.querySelectorAll<HTMLInputElement>('input[type="radio"]')
  ].find((input) =>
    input
      .closest('label')
      ?.textContent?.includes('models.form.volumeMounts.role.inherit')
  )!;
  assert.ok(inheritRadio);

  await act(async () => {
    inheritRadio.click();
  });

  assert.equal(
    formRef.getFieldValue(['roles', 0, 'volume_mounts_override']),
    false
  );
  assert.equal(formRef.getFieldValue(['roles', 0, 'volume_mounts']), null);
  assert.equal(changes.length, 1);
  assert.equal(changes[0].changed.roles[0].volume_mounts_override, false);
  assert.equal(changes[0].changed.roles[0].volume_mounts, null);
});
