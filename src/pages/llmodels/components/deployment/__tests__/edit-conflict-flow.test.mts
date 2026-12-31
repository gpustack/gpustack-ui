import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, beforeEach, mock, test } from 'node:test';
import { act, createElement, forwardRef, Fragment } from 'react';
import { createRoot } from 'react-dom/client';

const empty = () => null;
const errorToast = mock.fn((_msg?: any) => undefined);
const successToast = mock.fn((_msg?: any) => undefined);
const saveScrollHeight = mock.fn();
const restoreScrollHeight = mock.fn();
const warningToast = mock.fn();
const restartModel = mock.fn(async () => {});
const queryDetail = mock.fn(
  async (_id: number, _options?: { signal?: AbortSignal }): Promise<any> => ({})
);
const requestSpy = mock.fn(
  async (_url: string, _options?: any): Promise<any> => ({})
);
const handleSearch = mock.fn();

let rowAction: ((action: string, row: any) => Promise<void>) | undefined;
let latestModalProps: any;
let onCell: (row: any, extra: any) => Promise<void>;
let onUpdateRoles: (row: any, roles: any[]) => Promise<void>;
let confirmation: any;
const lifecycle = mock.fn(
  async (_id: number, _action: string): Promise<any> => ({})
);
let activePlugin: any = {};

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id }),
    useNavigate: () => empty,
    useSearchParams: () => [new URLSearchParams()],
    request: (url: string, options: any) => requestSpy(url, options)
  }
});
mock.module('ahooks', {
  namedExports: { useMemoizedFn: (fn: unknown) => fn }
});
mock.module('jotai', {
  namedExports: { useAtom: () => [[], empty] }
});
mock.module('antd', {
  namedExports: {
    Button: ({ children, onClick, loading }: any) =>
      createElement(
        'button',
        { onClick, disabled: loading, 'data-testid': 'conflict-reload' },
        children
      ),
    Flex: ({ children }: any) => createElement('div', {}, children),
    Space: empty,
    message: {
      error: errorToast,
      success: successToast,
      info: empty,
      warning: warningToast
    }
  }
});
mock.module('@ant-design/icons', {
  namedExports: { DownOutlined: empty }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    AlertBlockInfo: ({ title, message }: any) =>
      createElement(
        'div',
        { role: 'alert', 'data-testid': 'conflict-alert' },
        createElement('div', { 'data-testid': 'conflict-title' }, title),
        createElement('div', { 'data-testid': 'conflict-desc' }, message)
      ),
    DeleteModal: forwardRef((_props, ref: any) => {
      if (ref) ref.current = { show: (props: any) => (confirmation = props) };
      return null;
    }),
    DropdownActions: empty,
    DropdownButtons: empty,
    icons: {},
    PageTools: empty,
    Table: (props: any) => {
      onCell = props.onCell;
      return null;
    },
    useBodyScroll: () => ({
      saveScrollHeight,
      restoreScrollHeight
    }),
    useExpandedRowKeys: () => ({
      expandedRowKeys: [],
      updateExpandedRowKeys: empty,
      removeExpandedRowKey: empty,
      handleExpandChange: empty,
      handleExpandAll: empty
    }),
    useTableRowSelection: () => ({
      selectedRowKeys: [],
      selectedRows: [],
      rowSelection: {},
      clearSelections: empty
    })
  }
});

const moduleMock = (path: string, exports: any) =>
  mock.module(new URL(path, import.meta.url).href, exports);

moduleMock('../../../../../atoms/models.ts', {
  namedExports: {
    modelsExpandKeysAtom: {},
    modelsSessionAtom: {}
  }
});
// Reads recipes of the server; what an edit saves does not touch them.
moduleMock('../../recipe-management/use-save-as-recipe.tsx', {
  defaultExport: () => ({ open: empty, drawer: null })
});
moduleMock('../../../../../plugins/index.ts', {
  namedExports: {
    getGPUStackPlugin: () => activePlugin
  }
});
moduleMock('../../../../../plugins/deployments.ts', {
  namedExports: {
    getDeploymentsPlugin: () => activePlugin.llmodels ?? {},
    hasPluginComponent: (name: string) => !!activePlugin.components?.[name],
    opensWithoutReplicas: () => false,
    withPluginActions: (actions: any[]) => actions
  }
});
moduleMock('../../../../../utils/index.ts', {
  namedExports: {
    handleBatchRequest: empty,
    platformCall: () => ({ isMac: false })
  }
});
moduleMock('../../../../model-routes/hooks/use-open-playground.ts', {
  defaultExport: () => ({})
});
moduleMock('../../../../resources/hooks/use-grafana-link.tsx', {
  defaultExport: () => ({ ActionButton: empty })
});
moduleMock('../../../config/button-actions.ts', {
  namedExports: { ButtonList: [], modalConfig: {}, sourceOptions: [] }
});
moduleMock('../../../config/deploments-context.ts', {
  namedExports: {
    useDeploymentsContext: () => ({
      clusterList: [],
      workerList: [],
      targetList: [],
      generateFormValues: (row: any) => ({ ...row })
    })
  }
});
moduleMock('../../../hooks/use-no-resource-result.tsx', {
  defaultExport: () => ({ noResourceResult: null })
});
moduleMock('../../../hooks/use-export-deployments.ts', {
  defaultExport: () => ({ exportDeployments: empty })
});
moduleMock('../../../hooks/use-query-pd-modes.ts', {
  namedExports: { fetchCatalog: async () => [] }
});
moduleMock('../../../hooks/use-run-benchmark.ts', {
  namedExports: { useBenchmarkTargetInstance: () => empty }
});
moduleMock('../../../hooks/use-view-instance-logs.ts', {
  defaultExport: () => ({
    openViewLogsModalStatus: { open: false, currentData: {} },
    openViewLogsModal: empty,
    closeViewLogsModal: empty
  })
});
moduleMock('../../../hooks/use-models-columns.tsx', {
  defaultExport: ({ handleSelect, onUpdateRoles: updateRoles }: any) => {
    rowAction = handleSelect;
    onUpdateRoles = updateRoles;
    return [];
  }
});
moduleMock('../../../instance-view/left-filters.tsx', {
  defaultExport: empty
});
moduleMock('../deploy-modal.tsx', { defaultExport: empty });
moduleMock('../import-yaml-modal.tsx', { defaultExport: empty });
moduleMock('../revisions/hooks/use-model-revisions.ts', {
  defaultExport: () => ({ open: empty, close: empty })
});
moduleMock('../revisions/revision-history-drawer.tsx', {
  defaultExport: empty
});
moduleMock('../../instance/instances.tsx', { defaultExport: empty });
moduleMock('../../view-logs-modal.tsx', { defaultExport: empty });
moduleMock('../../../apis/index.ts', {
  namedExports: {
    MODELS_API: '/models',
    createModel: empty,
    deleteModel: empty,
    deleteModelInstance: empty,
    queryModelDetail: queryDetail,
    queryModelInstancesList: async () => ({ items: [] }),
    restartModel,
    updateModelLifecycle: lifecycle,
    updateModel: async (
      params: { id: number; data: any },
      options?: {
        expectedUpdatedAt?: string | null;
        skipErrorHandler?: boolean;
      }
    ) => {
      const { expectedUpdatedAt, ...requestOptions } = options ?? {};
      return requestSpy(`/models/${params.id}`, {
        method: 'PUT',
        data: params.data,
        ...requestOptions,
        ...(expectedUpdatedAt && {
          headers: {
            'X-GPUStack-Expected-Updated-At': expectedUpdatedAt
          }
        })
      });
    }
  }
});

const { default: EditConflictNotice } =
  await import('../edit-conflict-notice.tsx');
const { default: PluginExtraFields } =
  await import('../../../../../components/plugin-extra-fields.tsx');

moduleMock('../update-modal.tsx', {
  defaultExport: (props: any) => {
    latestModalProps = props;
    if (!props.open) return null;
    return createElement(
      Fragment,
      null,
      createElement(PluginExtraFields, {
        name: 'DeploymentEditNotice',
        context: {
          record: props.currentData?.row,
          realAction: props.currentData?.realAction,
          onReload: props.onReload
        },
        fallback: props.editConflict
          ? createElement(EditConflictNotice, { onReload: props.onReload })
          : null
      })
    );
  }
});

const { default: Models } = await import('../../table-list.tsx');

const dom = new JSDOM('<!doctype html><html><body></body></html>');
(globalThis as any).window = dom.window;
(globalThis as any).document = dom.window.document;
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

after(() => dom.window.close());

beforeEach(() => {
  activePlugin = {};
  latestModalProps = undefined;
  rowAction = undefined;
  confirmation = undefined;
  saveScrollHeight.mock.resetCalls();
  restoreScrollHeight.mock.resetCalls();
  warningToast.mock.resetCalls();
  lifecycle.mock.resetCalls();
  errorToast.mock.resetCalls();
  successToast.mock.resetCalls();
  queryDetail.mock.resetCalls();
  requestSpy.mock.resetCalls();
  handleSearch.mock.resetCalls();
});

const mountTable = () => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  // A save loads the list again a moment later, which may be after its test.
  let isMounted = true;
  act(() => {
    root.render(
      createElement(Models, {
        dataSource: [],
        loading: false,
        loadend: true,
        total: 0,
        queryParams: { page: 1, perPage: 10 },
        sortOrder: [],
        handleSearch: () => isMounted && handleSearch(),
        handleNameChange: empty,
        handlePageChange: empty,
        handleClusterChange: empty,
        handleDeleteSuccess: empty,
        handleCategoryChange: empty,
        onViewLogs: empty,
        onCancelViewLogs: empty,
        onStatusChange: empty,
        onFilterChange: empty
      } as any)
    );
  });
  return {
    container,
    unmount: () => {
      isMounted = false;
      act(() => root.unmount());
      container.remove();
    }
  };
};

test('an edit records updated_at, sends X-GPUStack-Expected-Updated-At, shows conflict notice on 409, and reloads to save', async () => {
  const { container, unmount } = mountTable();
  try {
    const row = {
      id: 42,
      name: 'qwen',
      source: 'local_path',
      local_path: '/models/qwen',
      replicas: 1,
      updated_at: '2026-12-19T00:00:00Z'
    };
    const detailV1 = {
      ...row,
      description: 'v1',
      updated_at: '2026-12-19T00:01:00Z'
    };
    const detailV2 = {
      ...row,
      description: 'v2-from-other-user',
      updated_at: '2026-12-19T00:02:00Z'
    };

    let detailCalls = 0;
    queryDetail.mock.mockImplementation(async () => {
      detailCalls += 1;
      return detailCalls === 1 ? detailV1 : detailV2;
    });

    // Open Edit drawer: must fetch detail to record fresh updated_at.
    await act(async () => {
      await rowAction?.('edit', row);
    });
    assert.equal(queryDetail.mock.callCount(), 1);
    assert.equal(latestModalProps.open, true);
    assert.equal(
      latestModalProps.currentData.row.updated_at,
      '2026-12-19T00:01:00Z'
    );

    // First save hits 409 from concurrent modification.
    requestSpy.mock.mockImplementationOnce(async () => {
      throw Object.assign(new Error('Conflict'), {
        response: {
          status: 409,
          data: {
            code: 409,
            reason: 'Conflict',
            message: 'Model changed after the proposal. Request a new proposal.'
          }
        }
      });
    });

    await act(async () => {
      await latestModalProps.onOk({
        name: 'qwen',
        description: 'my-edit',
        replicas: 1
      });
    });

    // Sent header with opened updated_at and skipErrorHandler: true.
    assert.equal(requestSpy.mock.callCount(), 1);
    const [url1, opts1] = requestSpy.mock.calls[0].arguments;
    assert.equal(url1, '/models/42');
    assert.equal(opts1.method, 'PUT');
    assert.equal(opts1.skipErrorHandler, true);
    assert.equal(
      opts1.headers['X-GPUStack-Expected-Updated-At'],
      '2026-12-19T00:01:00Z'
    );

    // Modal stays open, raw backend error is NOT toasted, conflict notice is shown.
    assert.equal(latestModalProps.open, true);
    assert.equal(errorToast.mock.callCount(), 0);
    assert.equal(
      container.querySelector('[data-testid="conflict-title"]')?.textContent,
      'models.form.update.conflict.title'
    );
    assert.equal(
      container.querySelector('[data-testid="conflict-desc"] span')
        ?.textContent,
      'models.form.update.conflict.tips'
    );

    // Clicking Reload loads latest deployment and clears conflict notice.
    const reloadBtn = container.querySelector(
      '[data-testid="conflict-reload"]'
    ) as HTMLButtonElement;
    assert.ok(reloadBtn);
    await act(async () => {
      reloadBtn.click();
    });
    assert.equal(queryDetail.mock.callCount(), 2);
    assert.equal(
      latestModalProps.currentData.row.updated_at,
      '2026-12-19T00:02:00Z'
    );
    assert.equal(
      container.querySelector('[data-testid="conflict-alert"]'),
      null
    );

    // Retrying save now sends the reloaded updated_at and closes cleanly.
    requestSpy.mock.mockImplementationOnce(async () => ({ id: 42 }));
    await act(async () => {
      await latestModalProps.onOk({
        name: 'qwen',
        description: 'my-edit-2',
        replicas: 1
      });
    });
    const [, opts2] = requestSpy.mock.calls[1].arguments;
    assert.equal(
      opts2.headers['X-GPUStack-Expected-Updated-At'],
      '2026-12-19T00:02:00Z'
    );
    assert.equal(latestModalProps.open, false);
    assert.equal(successToast.mock.callCount(), 1);
  } finally {
    unmount();
  }
});

test('non-version 409 (AlreadyExists) reports the real error message instead of conflict notice', async () => {
  const { container, unmount } = mountTable();
  try {
    queryDetail.mock.mockImplementation(async () => ({
      id: 42,
      name: 'qwen',
      replicas: 1,
      updated_at: '2026-12-19T00:01:00Z'
    }));

    await act(async () => {
      await rowAction?.('edit', { id: 42, name: 'qwen', replicas: 1 });
    });

    requestSpy.mock.mockImplementationOnce(async () => {
      throw Object.assign(new Error('AlreadyExists'), {
        response: {
          status: 409,
          data: {
            code: 409,
            reason: 'AlreadyExists',
            message: "Model with name 'dup' already exists."
          }
        }
      });
    });

    await act(async () => {
      await latestModalProps.onOk({ name: 'dup', replicas: 1 });
    });

    assert.equal(latestModalProps.open, true);
    assert.equal(
      container.querySelector('[data-testid="conflict-alert"]'),
      null
    );
    assert.equal(errorToast.mock.callCount(), 1);
    assert.equal(
      errorToast.mock.calls[0].arguments[0],
      "Model with name 'dup' already exists."
    );
  } finally {
    unmount();
  }
});

test('the saveEdit of a plugin owns the saving of an edit', async () => {
  const pluginSaveEdit = mock.fn(async ({ save }: any) =>
    save({ expectedUpdatedAt: '2026-12-19T00:05:00Z', skipErrorHandler: true })
  );
  activePlugin = {
    llmodels: {
      saveEdit: pluginSaveEdit
    }
  };
  const { unmount } = mountTable();
  try {
    queryDetail.mock.mockImplementation(async () => ({
      id: 42,
      name: 'qwen',
      replicas: 1,
      updated_at: '2026-12-19T00:01:00Z'
    }));
    requestSpy.mock.mockImplementationOnce(async () => ({ id: 42 }));

    await act(async () => {
      await rowAction?.('edit', { id: 42, name: 'qwen', replicas: 1 });
    });
    await act(async () => {
      await latestModalProps.onOk({ name: 'qwen', replicas: 1 });
    });

    assert.equal(pluginSaveEdit.mock.callCount(), 1);
    assert.equal(
      requestSpy.mock.calls[0].arguments[1].headers[
        'X-GPUStack-Expected-Updated-At'
      ],
      '2026-12-19T00:05:00Z'
    );
    assert.equal(latestModalProps.open, false);
  } finally {
    unmount();
  }
});

test('opening edit deduplicates concurrent clicks and reports transport errors', async () => {
  const { unmount } = mountTable();
  try {
    let resolveDetail!: (value: any) => void;
    queryDetail.mock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveDetail = resolve;
        })
    );

    const first = rowAction?.('edit', { id: 42, name: 'qwen', replicas: 1 });
    const second = rowAction?.('edit', { id: 42, name: 'qwen', replicas: 1 });
    assert.equal(queryDetail.mock.callCount(), 1);

    await act(async () => {
      resolveDetail({
        id: 42,
        name: 'qwen',
        replicas: 1,
        updated_at: '2026-12-19T00:01:00Z'
      });
      await Promise.all([first, second]);
    });
    assert.equal(latestModalProps.open, true);

    await act(async () => {
      latestModalProps.onCancel();
    });

    queryDetail.mock.mockImplementationOnce(async () => {
      throw new Error('Network Error');
    });

    await act(async () => {
      await rowAction?.('edit', { id: 42, name: 'qwen', replicas: 1 });
    });

    assert.equal(latestModalProps.open, false);
    assert.equal(errorToast.mock.callCount(), 1);
    assert.equal(errorToast.mock.calls[0].arguments[0], 'Network Error');
  } finally {
    unmount();
  }
});

const shown = {
  id: 7,
  name: 'chat',
  source: 'local_path',
  local_path: '/models/chat',
  replicas: 1,
  backend_parameters: ['--old'],
  updated_at: 'T1'
};
const refused = (status: number, message: string, code?: string) =>
  Object.assign(new Error(`HTTP ${status}`), {
    response: {
      status,
      data: { reason: 'Conflict', message, ...(code && { details: { code } }) }
    }
  });
const outdated = () =>
  refused(409, 'The deployment has changed.', 'model_updated_at_conflict');
const CONFLICT = 'models.form.update.conflict.title';
const toasts = () => errorToast.mock.calls.map(({ arguments: [text] }) => text);

const editing = async (run: () => Promise<void>) => {
  const { unmount } = mountTable();
  try {
    await act(run);
  } finally {
    unmount();
  }
};

test('an inline replica edit keeps the settings another user has saved', async () => {
  queryDetail.mock.mockImplementation(async () => ({
    ...shown,
    backend_parameters: ['--new'],
    updated_at: 'T2'
  }));
  await editing(() => onCell(shown, { oldValue: 1, newValue: 3 }));
  assert.equal(requestSpy.mock.callCount(), 1);
  const [, { data, headers }] = requestSpy.mock.calls[0].arguments;
  assert.equal(data.replicas, 3);
  assert.deepEqual(data.backend_parameters, ['--new']);
  assert.equal(headers['X-GPUStack-Expected-Updated-At'], 'T2');
  assert.deepEqual(toasts(), []);
  assert.equal(successToast.mock.callCount(), 1);
});

test('an inline replica edit on an outdated row sends nothing and loads the list again', async () => {
  // What a plugin adds to a deployment decides its replicas as well.
  activePlugin = {
    llmodels: { shownScaling: (record: any) => record.from_plugin ?? null }
  };
  for (const change of [
    { replicas: 2 },
    { replicas: 0 },
    { from_plugin: { enabled: true } },
    { scaling_schedule: { enabled: true, baseline_replicas: 1, rules: [] } }
  ]) {
    errorToast.mock.resetCalls();
    handleSearch.mock.resetCalls();
    queryDetail.mock.mockImplementation(async () => ({ ...shown, ...change }));
    await editing(() => onCell(shown, { oldValue: 1, newValue: 3 }));
    assert.equal(requestSpy.mock.callCount(), 0, JSON.stringify(change));
    assert.deepEqual(toasts(), [CONFLICT]);
    assert.equal(handleSearch.mock.callCount(), 1);
  }
});

test('an inline edit shows each error once, in its own words', async () => {
  queryDetail.mock.mockImplementation(async () => shown);
  requestSpy.mock.mockImplementationOnce(async () => {
    throw outdated();
  });
  await editing(() => onCell(shown, { oldValue: 1, newValue: 3 }));
  assert.deepEqual(toasts(), [CONFLICT]);
  assert.equal(handleSearch.mock.callCount(), 1);
  assert.equal(
    requestSpy.mock.calls[0].arguments[1].skipErrorHandler,
    true,
    'the global handler would show it again'
  );

  errorToast.mock.resetCalls();
  requestSpy.mock.mockImplementationOnce(async () => {
    throw refused(403, 'Not allowed.');
  });
  await editing(() => onCell(shown, { oldValue: 1, newValue: 3 }));
  assert.deepEqual(toasts(), ['Not allowed.']);
  assert.equal(handleSearch.mock.callCount(), 1, 'the row is not outdated');
});

test('a scheduled deployment is read after the confirmation, whatever its schedule did', async () => {
  const schedule = { enabled: true, baseline_replicas: 1, rules: [] };
  const row = { ...shown, scaling_schedule: schedule };
  queryDetail.mock.mockImplementation(async () => ({
    ...row,
    replicas: 4,
    updated_at: 'T2'
  }));
  await editing(() => onCell(row, { oldValue: 1, newValue: 3 }));
  assert.equal(queryDetail.mock.callCount(), 0);
  await confirmation.onOk();
  const [, { data, headers }] = requestSpy.mock.calls[0].arguments;
  assert.equal(data.replicas, 3);
  assert.equal(data.scaling_schedule.enabled, false);
  assert.equal(headers['X-GPUStack-Expected-Updated-At'], 'T2');
});

test('an inline role edit changes the counts and nothing else of the roles', async () => {
  const role = (name: string, replicas: number, params: string[]) => ({
    name,
    replicas,
    backend_parameters: params
  });
  const row = {
    ...shown,
    roles: [role('prefill', 1, ['--old']), role('decode', 1, ['--old'])]
  };
  const latest = {
    ...row,
    roles: [role('prefill', 1, ['--new']), role('decode', 1, ['--old'])],
    updated_at: 'T2'
  };
  const edited = [role('prefill', 1, ['--old']), role('decode', 4, ['--old'])];
  queryDetail.mock.mockImplementation(async () => latest);
  await editing(() => onUpdateRoles(row, edited));
  const [, { data, headers }] = requestSpy.mock.calls[0].arguments;
  assert.deepEqual(data.roles, [
    role('prefill', 1, ['--new']),
    role('decode', 4, ['--old'])
  ]);
  assert.equal(headers['X-GPUStack-Expected-Updated-At'], 'T2');

  requestSpy.mock.resetCalls();
  queryDetail.mock.mockImplementation(async () => ({
    ...latest,
    roles: [role('prefill', 2, ['--new']), role('decode', 1, ['--old'])]
  }));
  await editing(() => assert.rejects(onUpdateRoles(row, edited)));
  assert.equal(requestSpy.mock.callCount(), 0);
  assert.deepEqual(toasts(), [CONFLICT]);
});

test('starting and stopping show the last error once', async () => {
  for (const [error, text] of [
    [refused(403, 'Not allowed.'), 'Not allowed.'],
    [outdated(), CONFLICT]
  ] as const) {
    errorToast.mock.resetCalls();
    lifecycle.mock.mockImplementation(async () => {
      throw error;
    });
    await editing(async () => {
      await rowAction?.('start', shown);
      assert.deepEqual(toasts(), [text]);
      await rowAction?.('stop', shown);
      await assert.rejects(confirmation.onOk());
    });
    assert.deepEqual(toasts(), [text, text]);
  }
  assert.equal(successToast.mock.callCount(), 0);
});

test('hidden plugin actions defer to the host, and async failures are shown', async () => {
  const onClick = mock.fn(async () => {
    throw new Error('plugin failed');
  });
  activePlugin = {
    llmodels: {
      rowActions: [
        { key: 'edit', show: (row: any) => row.id !== shown.id, onClick }
      ]
    }
  };
  queryDetail.mock.mockImplementation(async () => shown);
  await editing(async () => {
    await rowAction?.('edit', shown);
    assert.equal(onClick.mock.callCount(), 0);
    assert.equal(queryDetail.mock.callCount(), 1);
    await rowAction?.('edit', { id: 10 });
    assert.deepEqual(toasts(), ['plugin failed']);
  });
});

test('superseded edits and cancelled reloads cannot change the drawer or relock scrolling', async () => {
  const { unmount } = mountTable();
  try {
    const first = Promise.withResolvers<any>();
    queryDetail.mock.mockImplementationOnce(() => first.promise);
    const pending = rowAction?.('edit', shown);
    const other = { ...shown, id: 8 };
    queryDetail.mock.mockImplementation(async () => other);
    await act(async () => {
      await rowAction?.('edit', other);
    });
    assert.equal(queryDetail.mock.calls[0].arguments[1]?.signal?.aborted, true);
    await act(async () => {
      first.resolve(shown);
      await pending;
    });
    assert.equal(latestModalProps.currentData.row.id, 8);
    await act(async () => {
      await latestModalProps.onReload();
    });
    assert.equal(saveScrollHeight.mock.callCount(), 1);
    const reload = Promise.withResolvers<any>();
    queryDetail.mock.mockImplementationOnce(() => reload.promise);
    const reloading = latestModalProps.onReload();
    act(() => latestModalProps.onCancel());
    assert.equal(
      queryDetail.mock.calls.at(-1)?.arguments[1]?.signal?.aborted,
      true
    );
    await act(async () => {
      reload.resolve(other);
      await reloading;
    });
    assert.equal(latestModalProps.open, false);
    assert.equal(saveScrollHeight.mock.callCount(), 1);
    assert.equal(restoreScrollHeight.mock.callCount(), 1);
  } finally {
    unmount();
  }
});

test('a failed restart after a successful save shows only the warning', async () => {
  const { unmount } = mountTable();
  try {
    queryDetail.mock.mockImplementation(async () => shown);
    restartModel.mock.mockImplementationOnce(async () => {
      throw new Error('restart failed');
    });
    await act(async () => {
      await rowAction?.('edit', shown);
    });
    await act(async () => {
      await latestModalProps.onOk(shown, { restart: true });
    });
    assert.equal(warningToast.mock.callCount(), 1);
    assert.equal(successToast.mock.callCount(), 0);
    assert.equal(latestModalProps.open, false);
  } finally {
    unmount();
  }
});
