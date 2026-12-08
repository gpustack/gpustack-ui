import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, Fragment } from 'react';
import { createRoot } from 'react-dom/client';

const empty = () => null;
const passChildren = ({ children }: any) =>
  createElement(Fragment, null, children);
let fileSelection: Promise<boolean>;
const importModels = mock.fn(async (_body: any, _options: any) => ({
  entries: [],
  valid: true,
  items: []
}));

// Keep the real drawer's event handlers and state, while replacing browser-only
// widgets and the import service at their public boundaries.
mock.module('@ant-design/icons', {
  namedExports: {
    EditOutlined: empty,
    ExclamationCircleFilled: empty,
    LeftOutlined: empty,
    LoadingOutlined: empty,
    RightOutlined: empty,
    UploadOutlined: empty
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    AlertBlockInfo: ({ title, message }: any) =>
      createElement('div', { role: 'alert' }, title, message),
    BaseSelect: empty,
    GSDrawer: ({ children, footer, onClose }: any) =>
      createElement(
        Fragment,
        null,
        createElement('button', { onClick: onClose }, 'Close drawer'),
        children,
        footer
      ),
    IconFont: empty,
    ModalFooter: ({ description, onOk, okText, okBtnProps }: any) =>
      createElement(
        'footer',
        null,
        description,
        createElement(
          'button',
          { onClick: onOk, disabled: okBtnProps?.disabled },
          okText
        )
      ),
    OverlayScroller: passChildren,
    useSubmitLock: () => ({
      loading: false,
      guard: (action: () => void) => action(),
      run: (action: () => void) => action()
    })
  }
});
mock.module('@gpustack/core-ui/yaml-editor', {
  namedExports: {
    checkYamlFile: (file: File) =>
      file.name === 'rejected.txt' ? { id: 'unsupported-file' } : null,
    preloadYamlEditor: empty,
    YamlDiffEditor: ({ modified, onChange, onBlur }: any) =>
      createElement(
        Fragment,
        null,
        createElement('output', { 'data-draft': true }, modified),
        createElement('textarea', {
          'aria-label': 'YAML editor',
          defaultValue: modified,
          onInput: (event: any) => onChange(event.currentTarget.value),
          onBlur: (event: any) => onBlur(event.currentTarget.value)
        })
      )
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});
mock.module('antd', {
  namedExports: {
    Button: ({ onClick, disabled, children }: any) =>
      createElement('button', { onClick, disabled }, children),
    Flex: passChildren,
    Modal: ({ open, children, footer }: any) =>
      open ? createElement('div', { role: 'dialog' }, children, footer) : null,
    Space: passChildren,
    Upload: ({ beforeUpload, children }: any) =>
      createElement(
        Fragment,
        null,
        children,
        createElement('input', {
          type: 'file',
          'aria-label': 'YAML file',
          onChange: (event: any) => {
            fileSelection = beforeUpload(event.currentTarget.files[0]);
          }
        })
      )
  }
});
mock.module(
  new URL('../../../../../hooks/use-user-settings.ts', import.meta.url).href,
  { defaultExport: () => ({ isDarkTheme: false }) }
);
mock.module(new URL('../../../apis/index.ts', import.meta.url).href, {
  namedExports: { importModels }
});
mock.module(
  new URL('../../../config/deploments-context.ts', import.meta.url).href,
  { namedExports: { useDeploymentsContext: () => ({ clusterList: [] }) } }
);
for (const name of ['import-yaml-drawer', 'import-yaml-modal']) {
  mock.module(
    new URL(`../../../style/${name}.module.less`, import.meta.url).href,
    { defaultExport: {} }
  );
}
mock.module(new URL('../plan-nav-list.tsx', import.meta.url).href, {
  defaultExport: empty
});

const dom = new JSDOM('<div id="root"></div>', {
  url: 'http://localhost/'
});
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

const { default: ImportYamlModal } = await import('../import-yaml-modal.tsx');

const deferred = () => {
  let resolve!: (text: string) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<string>((success, failure) => {
    resolve = success;
    reject = failure;
  });
  return { promise, resolve, reject };
};
const file = (name: string, text: Promise<string>) => {
  const value = new dom.window.File([], name);
  Object.defineProperty(value, 'text', { value: () => text });
  return value;
};
const chooseFile = async (value: ReturnType<typeof file>) => {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
  Object.defineProperty(input, 'files', {
    configurable: true,
    value: [value]
  });
  await act(async () => {
    input.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  });
  return { finished: fileSelection };
};
const mount = async () => {
  importModels.mock.resetCalls();
  const onCancel = mock.fn();
  const root = createRoot(document.getElementById('root')!);
  await act(async () =>
    root.render(
      createElement(ImportYamlModal, {
        open: true,
        onCancel,
        onOk: empty
      })
    )
  );
  return { root, onCancel };
};
const draft = () => document.querySelector('[data-draft]')?.textContent;
const alert = () => document.querySelector('[role="alert"]')?.textContent;

for (const outcome of ['success', 'failure']) {
  test(`a superseded file read ${outcome} cannot replace the newer file or its review`, async (t) => {
    const { root } = await mount();
    t.after(async () => act(async () => root.unmount()));
    const oldRead = deferred();
    const old = await chooseFile(file('old.yaml', oldRead.promise));
    await chooseFile(file('new.yaml', Promise.resolve('name: new\n')));
    assert.equal(draft(), 'name: new\n');
    assert.equal(importModels.mock.callCount(), 1);

    await act(async () => {
      if (outcome === 'success') oldRead.resolve('name: old\n');
      else oldRead.reject(new Error('old read failed'));
      await old.finished;
    });

    assert.equal(draft(), 'name: new\n');
    assert.ok(document.body.textContent!.includes('new.yaml'));
    assert.equal(alert(), undefined);
    assert.equal(importModels.mock.callCount(), 1);
    assert.equal(
      importModels.mock.calls[0].arguments[0].content,
      'name: new\n'
    );
  });
}

for (const outcome of ['success', 'failure']) {
  test(`closing the drawer ignores a late file read ${outcome}`, async (t) => {
    const { root, onCancel } = await mount();
    t.after(async () => act(async () => root.unmount()));
    const reading = deferred();
    const selection = await chooseFile(file('closed.yaml', reading.promise));
    await act(async () => {
      document.querySelector<HTMLButtonElement>('button')!.click();
    });
    assert.equal(onCancel.mock.callCount(), 1);

    await act(async () => {
      if (outcome === 'success') reading.resolve('name: closed\n');
      else reading.reject(new Error('closed read failed'));
      await selection.finished;
    });

    assert.equal(draft(), undefined);
    assert.equal(alert(), undefined);
    assert.equal(document.querySelector('footer'), null);
    assert.ok(document.body.textContent!.includes('models.import.empty.title'));
    assert.equal(importModels.mock.callCount(), 0);
  });
}

test('a rejected new file also supersedes an older pending read', async (t) => {
  const { root } = await mount();
  t.after(async () => act(async () => root.unmount()));
  const reading = deferred();
  const old = await chooseFile(file('old.yaml', reading.promise));
  await chooseFile(file('rejected.txt', Promise.resolve('not YAML')));
  assert.ok(alert()!.includes('unsupported-file'));

  await act(async () => {
    reading.resolve('name: old\n');
    await old.finished;
  });

  assert.ok(alert()!.includes('unsupported-file'));
  assert.equal(draft(), undefined);
  assert.equal(importModels.mock.callCount(), 0);
});

test('rejecting a file clears the pending editor debounce and checking hint', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { root } = await mount();
  t.after(async () => act(async () => root.unmount()));
  await chooseFile(file('model.yaml', Promise.resolve('name: model\n')));
  const editor = document.querySelector<HTMLTextAreaElement>('textarea')!;
  await act(async () => {
    editor.value = 'name: edited\n';
    editor.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  });
  assert.ok(
    document
      .querySelector('footer')!
      .textContent!.includes('models.import.checking')
  );

  await chooseFile(file('rejected.txt', Promise.resolve('not YAML')));
  assert.ok(alert()!.includes('unsupported-file'));
  assert.ok(
    !document
      .querySelector('footer')!
      .textContent!.includes('models.import.checking')
  );
  await act(async () => t.mock.timers.tick(1000));
  assert.equal(importModels.mock.callCount(), 1);
  assert.ok(alert()!.includes('unsupported-file'));
});

const versionedYaml =
  'name: planned-deployment\ndisaggregation: {mode: vllm-nixl, features: [kv_event_routing]}\n';
const yamlCommitContext = {
  expected_saved_revision: null,
  expected_running_revision: null,
  expected_target_revision: null
};

function importCheckWithPD(status = 'satisfied') {
  return {
    valid: true,
    entries: [
      {
        index: 0,
        name: 'planned-deployment',
        action: 'create',
        desired: { name: 'planned-deployment' },
        current: {},
        raw: {},
        changes: [],
        errors: [],
        pd_preview: {
          status,
          plan: {
            mode: 'vllm-nixl',
            topology: 'pd',
            roles: {}
          },
          reasons: [{ code: 'fixture', message: 'Preview artifact fixture' }],
          candidates: [],
          preview_token: 'yaml-fixture-token',
          commit_context: yamlCommitContext
        }
      }
    ],
    items: []
  };
}

test('versioned YAML creates only after explicit plan review and preserves the reviewed file', async (t) => {
  const { root } = await mount();
  t.after(async () => act(async () => root.unmount()));
  importModels.mock.mockImplementation(async (body: any) =>
    body.dry_run ? importCheckWithPD() : { ...importCheckWithPD(), entries: [] }
  );
  await chooseFile(file('planned.yaml', Promise.resolve(versionedYaml)));
  const importButton =
    document.querySelector<HTMLButtonElement>('footer button')!;
  assert.equal(importButton.disabled, false);
  await act(async () => importButton.click());
  assert.equal(importModels.mock.callCount(), 1);
  assert.equal(importModels.mock.calls[0].arguments[0].versioned_pd, true);
  const dialog = document.querySelector('[role="dialog"]')!;
  assert.match(dialog.textContent || '', /planned-deployment/);
  assert.match(dialog.textContent || '', /vllm-nixl/);
  await act(async () =>
    dialog.querySelector<HTMLButtonElement>('button:last-child')!.click()
  );
  const body = importModels.mock.calls[1].arguments[0];
  assert.equal(body.dry_run, false);
  assert.equal(body.versioned_pd, true);
  assert.equal(body.content, versionedYaml);
  assert.deepEqual(body.pd_plan_commits, {
    'planned-deployment': {
      ...yamlCommitContext,
      preview_token: 'yaml-fixture-token'
    }
  });
});

test('an unresolved YAML preview cannot import even when file validation succeeds', async (t) => {
  const { root } = await mount();
  t.after(async () => act(async () => root.unmount()));
  importModels.mock.mockImplementation(async () =>
    importCheckWithPD('needs_confirmation')
  );
  await chooseFile(file('planned.yaml', Promise.resolve(versionedYaml)));
  const importButton =
    document.querySelector<HTMLButtonElement>('footer button')!;
  assert.ok(importButton.disabled);
  assert.match(document.body.textContent || '', /Preview artifact fixture/);
  await act(async () => importButton.click());
  assert.equal(importModels.mock.callCount(), 1);
});

test('a server that omits PD receipts cannot silently import an advanced YAML entry', async (t) => {
  const { root } = await mount();
  t.after(async () => act(async () => root.unmount()));
  importModels.mock.mockImplementation(async () => {
    const result = importCheckWithPD();
    delete (result.entries[0] as any).pd_preview;
    return result;
  });
  await chooseFile(file('planned.yaml', Promise.resolve(versionedYaml)));
  assert.ok(
    document.querySelector<HTMLButtonElement>('footer button')?.disabled
  );
  assert.equal(draft(), versionedYaml);
  assert.equal(importModels.mock.callCount(), 1);
});

test('submit failure offers a re-validate button that re-runs dry-run and re-enables import', async (t) => {
  const { root } = await mount();
  t.after(async () => act(async () => root.unmount()));
  let submitAttempts = 0;
  importModels.mock.mockImplementation(async (body: any) => {
    if (body.dry_run) return importCheckWithPD();
    submitAttempts += 1;
    if (submitAttempts === 1) {
      throw { response: { status: 409, data: { detail: 'Preview conflict' } } };
    }
    return { ...importCheckWithPD(), entries: [] };
  });

  await chooseFile(file('planned.yaml', Promise.resolve(versionedYaml)));
  const footerImport = () =>
    document.querySelector<HTMLButtonElement>('footer button')!;
  await act(async () => footerImport().click());
  await act(async () =>
    document
      .querySelector<HTMLButtonElement>('[role="dialog"] button:last-child')!
      .click()
  );

  assert.equal(footerImport().disabled, true);
  assert.match(alert() || '', /Preview conflict/);
  const revalidateButton = Array.from(
    document.querySelectorAll<HTMLButtonElement>('[role="alert"] button')
  ).find((button) => button.textContent === 'models.import.yaml.revalidate');
  assert.ok(revalidateButton, 'expected a re-validate button inside the alert');

  await act(async () => revalidateButton!.click());
  assert.equal(importModels.mock.callCount(), 3);
  assert.equal(importModels.mock.calls[2].arguments[0].dry_run, true);
  assert.equal(alert(), undefined);
  assert.equal(footerImport().disabled, false);
});

test('expired PD preview tokens trigger re-validation instead of submitting an expired token', async (t) => {
  const { root } = await mount();
  t.after(async () => act(async () => root.unmount()));
  const expiredCheck = importCheckWithPD();
  expiredCheck.entries[0].pd_preview.preview_token = '1.expired-token';
  const freshCheck = importCheckWithPD();
  freshCheck.entries[0].pd_preview.preview_token = `${Math.floor(Date.now() / 1000) + 3600}.fresh-token`;

  let dryRuns = 0;
  importModels.mock.mockImplementation(async (body: any) => {
    if (body.dry_run) {
      dryRuns += 1;
      return dryRuns === 1 ? expiredCheck : freshCheck;
    }
    return { ...freshCheck, entries: [] };
  });

  await chooseFile(file('planned.yaml', Promise.resolve(versionedYaml)));
  const footerImport =
    document.querySelector<HTMLButtonElement>('footer button')!;
  await act(async () => footerImport.click());

  assert.equal(importModels.mock.callCount(), 2);
  assert.equal(importModels.mock.calls[1].arguments[0].dry_run, true);
  assert.equal(document.querySelector('[role="dialog"]'), null);
});

test('closing the drawer while submit is in flight ignores stale submit errors', async (t) => {
  const { root } = await mount();
  t.after(async () => act(async () => root.unmount()));
  const pendingSubmit = deferred();
  importModels.mock.mockImplementation(async (body: any) =>
    body.dry_run
      ? {
          valid: true,
          entries: [
            {
              index: 0,
              name: 'plain',
              action: 'create',
              desired: { name: 'plain' },
              current: {},
              raw: {},
              changes: [],
              errors: []
            }
          ],
          items: []
        }
      : pendingSubmit.promise
  );

  await chooseFile(file('plain.yaml', Promise.resolve('name: plain\n')));
  await act(async () => {
    document.querySelector<HTMLButtonElement>('footer button')!.click();
  });
  await act(async () => {
    document.querySelector<HTMLButtonElement>('button')!.click();
  });
  await act(async () => {
    pendingSubmit.reject(new Error('late submit failure'));
    await Promise.resolve();
  });
  assert.equal(alert(), undefined);
});

test('PD confirmation dialog localizes role names instead of showing raw kv-conductor', async (t) => {
  const { root } = await mount();
  t.after(async () => act(async () => root.unmount()));
  const withConductor = importCheckWithPD();
  (withConductor.entries[0].pd_preview.plan.roles as any)['kv-conductor'] = {
    backend: 'KV Conductor',
    backend_version: '0.1.0',
    image_name: 'gpustack/kv-conductor:0.1.0'
  };
  importModels.mock.mockImplementation(async () => withConductor);

  await chooseFile(file('planned.yaml', Promise.resolve(versionedYaml)));
  await act(async () => {
    document.querySelector<HTMLButtonElement>('footer button')!.click();
  });
  const dialogText =
    document.querySelector('[role="dialog"]')?.textContent || '';
  assert.match(dialogText, /models\.form\.roles\.kvConductor · KV Conductor/);
  assert.doesNotMatch(dialogText, /kv-conductor · KV Conductor/);
});
