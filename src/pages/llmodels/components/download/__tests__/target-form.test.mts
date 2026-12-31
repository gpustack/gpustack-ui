import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, createRef } from 'react';
import { createRoot } from 'react-dom/client';

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  Element: { configurable: true, value: dom.window.Element },
  SVGElement: { configurable: true, value: dom.window.SVGElement },
  Node: { configurable: true, value: dom.window.Node },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

const queryWorkersList = mock.fn<(...args: any[]) => Promise<any>>();
const queryModelFilesList = mock.fn<(...args: any[]) => Promise<any>>();

let latestClusterSelectProps: any = null;
let latestWorkerSelectProps: any = null;
let latestOnFinish: ((values: any) => void) | null = null;
const formValues: Record<string, any> = {};
const watchers = new Set<() => void>();

const notifyWatchers = () => {
  for (const fn of watchers) fn();
};

const fakeForm = {
  getFieldValue: (key: string) => formValues[key],
  getFieldsValue: () => ({ ...formValues }),
  setFieldValue: (key: string, val: any) => {
    formValues[key] = val;
    notifyWatchers();
  },
  setFieldsValue: (vals: Record<string, any>) => {
    Object.assign(formValues, vals);
    notifyWatchers();
  },
  submit: () => latestOnFinish?.({ ...formValues })
};

mock.module('@/components/plugin-extra-fields', {
  defaultExport: () => null
});
mock.module('@/pages/_components/worker-select', {
  defaultExport: (props: any) => {
    latestWorkerSelectProps = props;
    return null;
  }
});
mock.module('@/pages/cluster-management/config', {
  namedExports: {
    ClusterStatusValueMap: { Ready: 'ready' },
    ClusterStatusLabelMap: { ready: 'Ready', not_ready: 'Not Ready' }
  }
});
mock.module('@/pages/resources/apis', {
  namedExports: {
    queryWorkersList,
    queryModelFilesList
  }
});
mock.module('@/pages/resources/config', {
  namedExports: {
    WorkerStatusMap: { ready: 'ready' }
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    Input: { Input: () => null },
    Select: (props: any) => {
      if (props.label === 'clusters.title') {
        latestClusterSelectProps = props;
      }
      return null;
    },
    TooltipList: () => null,
    useAppUtils: () => ({ getRuleMessage: (_t: string, id: string) => id })
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: any) => id })
  }
});

const React = await import('react');
const FormComp: any = ({ children, onFinish, initialValues }: any) => {
  latestOnFinish = onFinish;
  if (initialValues && formValues.source === undefined) {
    Object.assign(formValues, initialValues);
  }
  return createElement('form', null, children);
};
FormComp.Item = ({ children, name }: any) => {
  if (React.isValidElement(children)) {
    const origOnChange = (children.props as any).onChange;
    return React.cloneElement(children as any, {
      value: name ? formValues[name] : undefined,
      onChange: (val: any) => {
        if (name) {
          formValues[name] = val;
          notifyWatchers();
        }
        origOnChange?.(val);
      }
    });
  }
  return children ?? null;
};
FormComp.useForm = () => [fakeForm];
FormComp.useWatch = (name: string) => {
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    const listener = () => setTick((n) => n + 1);
    watchers.add(listener);
    return () => {
      watchers.delete(listener);
    };
  }, []);
  return formValues[name];
};

mock.module('antd', {
  namedExports: {
    Form: FormComp
  }
});

const { default: TargetForm, hasMatchingModelFile } =
  await import('../target-form.tsx');

const resetState = () => {
  for (const key of Object.keys(formValues)) delete formValues[key];
  watchers.clear();
  latestClusterSelectProps = null;
  latestWorkerSelectProps = null;
  latestOnFinish = null;
  queryWorkersList.mock.resetCalls();
  queryModelFilesList.mock.resetCalls();
};

test('seeds default cluster and first ready worker with perPage=1, checks duplicates per worker, and omits cluster_id on submit', async () => {
  resetState();
  queryWorkersList.mock.mockImplementation(async () => ({
    items: [{ id: 42, name: 'worker-alpha', cluster_id: 2, state: 'ready' }]
  }));
  queryModelFilesList.mock.mockImplementation(async () => ({
    items: [
      {
        id: 1,
        worker_id: 42,
        huggingface_repo_id: 'Qwen/Qwen2.5',
        huggingface_filename: 'model.gguf',
        resolved_paths: ['/cache/model.gguf']
      }
    ]
  }));

  const submitted: any[] = [];
  const formRef = createRef<any>();
  const root = createRoot(document.getElementById('root')!);

  await act(async () => {
    root.render(
      createElement(TargetForm, {
        ref: formRef,
        source: 'huggingface',
        clusterList: [
          { label: 'cluster-1', value: 1, state: 'ready', is_default: false },
          { label: 'cluster-2', value: 2, state: 'ready', is_default: true }
        ] as any,
        selectedModel: { name: 'Qwen/Qwen2.5' },
        fileName: 'model.gguf',
        onOk: (values) => submitted.push(values)
      })
    );
  });

  try {
    // Seeds default cluster (id 2) and queries only 1 ready worker (never page=-1).
    assert.equal(formValues.cluster_id, 2);
    assert.equal(queryWorkersList.mock.callCount(), 1);
    assert.deepEqual(queryWorkersList.mock.calls[0].arguments[0], {
      page: 1,
      perPage: 1,
      sort_by: 'name',
      cluster_id: 2,
      state: 'ready'
    });
    assert.equal(formValues.worker_id, 42);
    assert.deepEqual(latestWorkerSelectProps.pinnedOption, {
      label: 'worker-alpha',
      value: 42
    });
    assert.equal(latestWorkerSelectProps.state, 'ready');

    // Targeted duplicate check queries ONLY the selected worker + repo search (never page=-1).
    assert.equal(queryModelFilesList.mock.callCount(), 1);
    assert.deepEqual(queryModelFilesList.mock.calls[0].arguments[0], {
      worker_id: 42,
      search: 'Qwen/Qwen2.5',
      page: 1,
      perPage: 100
    });

    // Submitting sends numeric worker_id and omits cluster_id.
    await act(async () => {
      formRef.current.form.submit();
    });
    assert.deepEqual(submitted, [
      {
        source: 'huggingface',
        worker_id: 42
      }
    ]);

    // Switching cluster clears worker_id and pinnedOption.
    await act(async () => {
      latestClusterSelectProps.onChange(1);
    });
    assert.equal(formValues.cluster_id, 1);
    assert.equal(formValues.worker_id, undefined);
    assert.equal(latestWorkerSelectProps.pinnedOption, null);
  } finally {
    await act(async () => root.unmount());
  }
});

test('hasMatchingModelFile detects exact repo+file and local_path matches only when resolved_paths exist', () => {
  const items: any[] = [
    {
      huggingface_repo_id: 'org/repo',
      huggingface_filename: 'weights-00001-of-00002.gguf',
      resolved_paths: ['/data/weights-00001-of-00002.gguf']
    },
    {
      local_path: '/models/llama',
      resolved_paths: ['/models/llama']
    },
    {
      local_path: '/models/pending',
      resolved_paths: []
    }
  ];

  assert.equal(
    hasMatchingModelFile(items, {
      repoId: 'org/repo',
      fileName: 'weights-*-of-00002.gguf'
    }),
    true
  );
  assert.equal(
    hasMatchingModelFile(items, { localPath: '/models/llama' }),
    true
  );
  assert.equal(
    hasMatchingModelFile(items, { localPath: '/models/pending' }),
    false
  );
});

test('switching organization clears both cluster_id and worker_id without issuing a worker query', async () => {
  resetState();
  formValues.organization_id = 100;
  queryWorkersList.mock.mockImplementation(async () => ({
    items: [{ id: 11, name: 'org-a-worker', cluster_id: 1, state: 'ready' }]
  }));
  queryModelFilesList.mock.mockImplementation(async () => ({ items: [] }));

  const root = createRoot(document.getElementById('root')!);
  await act(async () => {
    root.render(
      createElement(TargetForm, {
        source: 'huggingface',
        clusterList: [
          {
            label: 'org-a-cluster',
            value: 1,
            state: 'ready',
            is_default: true,
            owner_principal_id: 100
          },
          {
            label: 'org-b-cluster',
            value: 2,
            state: 'ready',
            is_default: true,
            owner_principal_id: 200
          }
        ] as any,
        selectedModel: { name: 'Qwen/Qwen2.5' },
        onOk: () => {}
      })
    );
  });

  try {
    // Initial mount seeds org 100's default cluster and first Ready worker.
    assert.equal(formValues.cluster_id, 1);
    assert.equal(formValues.worker_id, 11);
    assert.equal(queryWorkersList.mock.callCount(), 1);

    // Switching to org 200 clears both cluster_id and worker_id and must NOT
    // auto-query workers for org 200's cluster.
    await act(async () => {
      fakeForm.setFieldValue('organization_id', 200);
    });

    assert.equal(formValues.cluster_id, undefined);
    assert.equal(formValues.worker_id, undefined);
    assert.equal(latestWorkerSelectProps.pinnedOption, null);
    assert.equal(latestWorkerSelectProps.disabled, true);
    assert.deepEqual(
      latestClusterSelectProps.options.map((c: any) => c.value),
      [2]
    );
    assert.equal(queryWorkersList.mock.callCount(), 1);
  } finally {
    await act(async () => root.unmount());
  }
});

test('does not auto-seed a non-Ready cluster and follows duplicate-check pagination across pages', async () => {
  resetState();
  queryModelFilesList.mock.mockImplementation(async (params: any) => {
    if (params.page === 1) {
      return {
        items: [
          {
            id: 1,
            worker_id: 77,
            huggingface_repo_id: 'Qwen/Qwen2.5',
            huggingface_filename: 'other.gguf',
            resolved_paths: ['/cache/other.gguf']
          }
        ],
        pagination: { totalPage: 2 }
      };
    }
    return {
      items: [
        {
          id: 2,
          worker_id: 77,
          huggingface_repo_id: 'Qwen/Qwen2.5',
          huggingface_filename: 'target.gguf',
          resolved_paths: ['/cache/target.gguf']
        }
      ],
      pagination: { totalPage: 2 }
    };
  });

  const root = createRoot(document.getElementById('root')!);
  await act(async () => {
    root.render(
      createElement(TargetForm, {
        source: 'huggingface',
        clusterList: [
          {
            label: 'offline-cluster',
            value: 9,
            state: 'not_ready',
            is_default: false
          }
        ] as any,
        selectedModel: { name: 'Qwen/Qwen2.5' },
        fileName: 'target.gguf',
        onOk: () => {}
      })
    );
  });

  try {
    // Must not silently fall back to non-Ready clusters[0].
    assert.equal(formValues.cluster_id, undefined);
    assert.equal(queryWorkersList.mock.callCount(), 0);

    // Selecting a worker triggers paginated duplicate check across page 1 -> page 2.
    await act(async () => {
      fakeForm.setFieldValue('worker_id', 77);
    });
    assert.equal(queryModelFilesList.mock.callCount(), 2);
    assert.equal(queryModelFilesList.mock.calls[0].arguments[0].page, 1);
    assert.equal(queryModelFilesList.mock.calls[1].arguments[0].page, 2);
  } finally {
    await act(async () => root.unmount());
  }
});

test('waits for clustersReady before seeding so stale cached clusters are not seeded before refresh settles', async () => {
  resetState();
  queryWorkersList.mock.mockImplementation(async (params: any) => ({
    items: [
      {
        id: 88,
        name: `worker-for-${params.cluster_id}`,
        cluster_id: params.cluster_id,
        state: 'ready'
      }
    ]
  }));
  queryModelFilesList.mock.mockImplementation(async () => ({ items: [] }));

  const root = createRoot(document.getElementById('root')!);
  const staleClusters = [
    { label: 'deleted-default', value: 1, state: 'ready', is_default: true },
    { label: 'fresh-cluster', value: 2, state: 'ready', is_default: false }
  ] as any;
  const freshClusters = [
    { label: 'fresh-cluster', value: 2, state: 'ready', is_default: true }
  ] as any;

  // Mount while on-open cluster refresh is still in flight: must not seed stale cluster 1.
  await act(async () => {
    root.render(
      createElement(TargetForm, {
        source: 'huggingface',
        clusterList: staleClusters,
        clustersReady: false,
        selectedModel: { name: 'Qwen/Qwen2.5' },
        onOk: () => {}
      })
    );
  });

  try {
    assert.equal(formValues.cluster_id, undefined);
    assert.equal(formValues.worker_id, undefined);
    assert.equal(queryWorkersList.mock.callCount(), 0);

    // Once refresh settles with the fresh list, seeds cluster 2 and queries only cluster 2's worker.
    await act(async () => {
      root.render(
        createElement(TargetForm, {
          source: 'huggingface',
          clusterList: freshClusters,
          clustersReady: true,
          selectedModel: { name: 'Qwen/Qwen2.5' },
          onOk: () => {}
        })
      );
    });

    assert.equal(formValues.cluster_id, 2);
    assert.equal(formValues.worker_id, 88);
    assert.equal(queryWorkersList.mock.callCount(), 1);
    assert.equal(queryWorkersList.mock.calls[0].arguments[0].cluster_id, 2);
  } finally {
    await act(async () => root.unmount());
  }
});
