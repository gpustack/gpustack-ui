import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mock, test, type TestContext } from 'node:test';
import { Fragment, act, createElement, useCallback, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type {
  PDDeploymentDraft,
  PDResolvedPlan
} from '../../apis/pd-deployments';
import type { PDEvaluationState } from '../../components/deployment/evaluation-panel';
import type { PDPlanCommit } from '../../config/types';
import type { PDPlanReview } from '../pd-deployment-preview';

let legacy = false;
let recipesHandler: (() => Promise<unknown>) | undefined;
let recipeItems:
  | {
      mode: string;
      topology: 'pd' | 'epd';
      router: string;
      revisions: {
        revision: number;
        status: 'active' | 'archived';
        features: Record<string, unknown>;
        requires?: Record<string, string>;
      }[];
    }[]
  | undefined;
mock.module('antd-style', {
  namedExports: { createStyles: () => () => ({ styles: {} }) }
});
const pending: {
  signal: AbortSignal;
  data: unknown;
  resolve: (value: unknown) => void;
  reject: (error: unknown) => void;
}[] = [];
mock.module('@gpustack/core-ui', {
  namedExports: {
    LabelInfo: ({ label }: { label: string }) =>
      createElement('span', null, label),
    Select: ({
      value,
      onChange,
      options,
      disabled,
      'aria-label': label
    }: any) =>
      createElement(
        'select',
        {
          role: 'combobox',
          'aria-label': label,
          value,
          disabled,
          onChange: (event: any) =>
            onChange(
              options.find(
                (item: any) => String(item.value) === event.target.value
              )?.value
            )
        },
        options.map((item: any) =>
          createElement(
            'option',
            {
              key: item.value,
              value: item.value,
              disabled: item.disabled
            },
            item.label
          )
        )
      )
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: (
        { id }: { id: string },
        values?: Record<string, unknown>
      ) =>
        values
          ? `${id}(${Object.entries(values)
              .map(([k, v]) => `${k}=${v}`)
              .join(',')})`
          : id
    }),
    request: (
      path: string,
      options: { signal: AbortSignal; data: unknown }
    ) => {
      if (path === '/pd-recipes') {
        if (recipesHandler) return recipesHandler();
        if (legacy) return Promise.reject({ response: { status: 404 } });
        return Promise.resolve({
          items: recipeItems ?? [
            { mode, topology: 'pd', router: 'vLLM Router', revisions: [] },
            { mode, topology: 'epd', router: 'vLLM Router', revisions: [] }
          ],
          facets: {}
        });
      }
      return new Promise((resolve, reject) =>
        pending.push({
          signal: options.signal,
          data: options.data,
          resolve,
          reject
        })
      );
    }
  }
});

const dom = new JSDOM('<div id="root"></div>');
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

const { Form } = await import('antd');
const { pdPreviewTokenExpired } =
  await import('../../utils/pd-write-intent.ts');
const { default: PDDeploymentPreview } =
  await import('../pd-deployment-preview.tsx');
const { default: DeploymentEvaluationPanel } =
  await import('../../components/deployment/evaluation-panel.tsx');

for (const path of [
  '../gather-locality.tsx',
  '../roles/role-form.tsx',
  '../roles/router-form.tsx'
]) {
  mock.module(path, { defaultExport: () => null });
}
mock.module('../roles/kv-conductor-form.tsx', {
  defaultExport: ({ index }: { index: number }) =>
    createElement(
      Form.Item,
      { name: ['roles', index, 'worker_selector', 'zone'] },
      createElement('input', { 'aria-label': 'Conductor worker label' })
    )
});
const { default: Roles } = await import('../roles/index.tsx');
const { rolesFormToPayload } = await import('../roles/transform.ts');

const { schedulerValidationAtom } = await import('../../../../atoms/system.ts');

const container = document.getElementById('root')!;
const mode = 'vllm-nixl';
const motorMode = 'vllm-ascend-mooncake';
const hybridFallback = 'hybrid_fallback';
const kvEvents = 'kv_event_routing';
const commitContext = {
  expected_saved_revision: null,
  expected_running_revision: null,
  expected_target_revision: null
};

const waitForPreview = (context: TestContext, ms = 250) =>
  act(async () => context.mock.timers.tick(ms));

const compatible = (token: string) => ({
  status: 'satisfied',
  plan: { mode, topology: 'pd', roles: {} },
  candidates: [],
  reasons: [],
  preview_token: token,
  commit_context: commitContext
});

const motorRecipes: NonNullable<typeof recipeItems> = [
  {
    mode: motorMode,
    topology: 'pd',
    router: 'vLLM Router',
    revisions: [{ revision: 1, status: 'active', features: { [kvEvents]: {} } }]
  },
  {
    mode: motorMode,
    topology: 'pd',
    router: 'MindIE-Motor',
    revisions: [
      {
        revision: 1,
        status: 'active',
        features: { [hybridFallback]: {}, [kvEvents]: {} }
      }
    ]
  },
  {
    mode: motorMode,
    topology: 'epd',
    router: 'vLLM Router',
    revisions: [{ revision: 1, status: 'active', features: {} }]
  }
];

const featureSwitch = (label: 'hybridFallback' | 'kvEvents') =>
  container.querySelector<HTMLButtonElement>(
    `[aria-label$=".preview.${label}"]`
  );

const motorCompatible = (
  features: string[],
  router = 'MindIE-Motor',
  version = '3.3.0'
) => ({
  ...compatible('motor-plan'),
  available_features: [hybridFallback, kvEvents],
  plan: {
    mode: motorMode,
    topology: 'pd',
    router,
    features,
    roles: {
      router: { backend: router, backend_version: version },
      ...(router === 'MindIE-Motor' &&
        features.includes(kvEvents) && {
          'kv-conductor': { backend: 'KV Conductor' }
        })
    }
  }
});

test('preview expiry tolerates a partial commit and checks signed-token prefixes', () => {
  const past = Math.floor(Date.now() / 1000) - 1;
  const future = past + 3600;
  assert.equal(pdPreviewTokenExpired(), false);
  assert.equal(pdPreviewTokenExpired(commitContext as PDPlanCommit), false);
  assert.equal(
    pdPreviewTokenExpired({ ...commitContext, preview_token: `${past}.sig` }),
    true
  );
  assert.equal(
    pdPreviewTokenExpired({ ...commitContext, preview_token: `${future}.sig` }),
    false
  );
});

async function mount(
  expectedSavedRevision?: number,
  deferInitialPreview?: boolean,
  initialDraft?: any
) {
  const root = createRoot(container);
  const planUpdate = mock.fn();
  const routerFamiliesChange = mock.fn();
  const saveReviewRef: { current: PDPlanReview | null } = { current: null };
  const topologyChange = mock.fn((topology: string) => ({
    topology,
    roles: form.getFieldValue('roles').map(({ name }: { name: string }) => name)
  }));
  let form: any;
  function Fixture({ open = true }: { open?: boolean }) {
    const [pdEvaluation, setPDEvaluation] = useState<PDEvaluationState | null>(
      null
    );
    return createElement(
      Fragment,
      null,
      createElement(
        Form,
        {
          ref: (instance: any) => {
            form = instance;
          },
          initialValues: {
            name: 'test-model',
            backend: 'vLLM',
            cluster_id: 1,
            source: 'local_path',
            local_path: '/models/text',
            disaggregation: { mode },
            roles: [{ name: 'prefill' }, { name: 'decode' }, { name: 'router' }]
          }
        },
        createElement(PDDeploymentPreview, {
          open,
          buildDraft: () => ({
            deployment: form?.getFieldsValue(true) ?? {
              cluster_id: 1,
              disaggregation: { mode }
            }
          }),
          initialDraft,
          deferInitialPreview,
          onEvaluationChange: setPDEvaluation,
          onPlanChange: planUpdate,
          onRouterFamiliesChange: routerFamiliesChange,
          expectedSavedRevision,
          saveReviewRef,
          onTopologyChange: topologyChange
        })
      ),
      createElement(DeploymentEvaluationPanel, { pdEvaluation })
    );
  }
  await act(async () => root.render(createElement(Fixture)));
  return {
    form,
    planUpdate,
    saveReviewRef,
    topologyChange,
    setOpen: (open: boolean) =>
      act(async () => root.render(createElement(Fixture, { open }))),
    unmount: () => act(async () => root.unmount())
  };
}

test('closing keeps topology controls through the animation but cancels preview work and cached authorization', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { setOpen, saveReviewRef, unmount } = await mount();
  try {
    const topology = () =>
      container.querySelector('[aria-label$=".preview.topology"]');
    const control = topology();
    assert.ok(control);
    await setOpen(false);
    assert.equal(topology(), control);
    await waitForPreview(context);
    assert.equal(pending.length, 0);
    await setOpen(true);
    await waitForPreview(context);
    const first = pending[0];
    await setOpen(false);
    assert.ok(first.signal.aborted);
    await setOpen(true);
    await act(async () => first.resolve(compatible('stale')));
    await waitForPreview(context);
    await act(async () => pending[1].resolve(compatible('previous')));
    assert.equal(
      (await saveReviewRef.current!.reviewForSave()).commit?.preview_token,
      'previous'
    );
    await setOpen(false);
    assert.equal(
      (await saveReviewRef.current!.reviewForSave()).commit,
      undefined
    );
    await setOpen(true);
    await waitForPreview(context);
    assert.equal(pending.length, 3);
    await act(async () => pending[2].resolve(compatible('current')));
    assert.equal(
      (await saveReviewRef.current!.reviewForSave()).commit?.preview_token,
      'current'
    );
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('Save cannot use a compatible result for inputs edited during preflight', async () => {
  const { form, planUpdate, saveReviewRef, unmount } = await mount();
  try {
    let saveReview: ReturnType<PDPlanReview['reviewForSave']> | undefined;
    await act(async () => {
      saveReview = saveReviewRef.current!.reviewForSave();
    });
    const first = pending[0];
    assert.equal(first.signal.aborted, false);
    await act(async () => form.setFieldValue('backend_version', '0.30.0'));
    assert.equal(first.signal.aborted, true);
    await act(async () =>
      first.resolve({
        status: 'satisfied',
        plan: { mode, topology: 'pd', roles: {} },
        reasons: [{ code: 'old', message: 'stale result' }],
        candidates: [],
        preview_token: 'stale-token',
        commit_context: {
          expected_saved_revision: null,
          expected_running_revision: null,
          expected_target_revision: null
        }
      })
    );
    assert.deepEqual(await saveReview, { handled: true });
    assert.doesNotMatch(container.textContent!, /stale result/);
    assert.equal(form.getFieldValue('backend_version'), '0.30.0');
    assert.equal(planUpdate.mock.calls.at(-1)?.arguments[0], undefined);
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('role speculation invalidates the PD preview and saves the latest pairing', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { form, saveReviewRef, unmount } = await mount(undefined, true);
  try {
    const rolePath = ['roles', 1, 'speculative_config'];
    const mtp = { enabled: true, algorithm: 'mtp', num_draft_tokens: 4 };
    await act(async () => form.setFieldValue(rolePath, null));
    await waitForPreview(context);
    assert.equal(pending.length, 0);
    await act(async () => form.setFieldValue(rolePath, mtp));
    await waitForPreview(context);
    assert.equal(pending.length, 1);
    await act(async () => form.setFieldValue(rolePath, { enabled: false }));
    assert.equal(pending[0].signal.aborted, true);
    await waitForPreview(context);
    assert.equal(pending.length, 2);
    await act(async () => pending[1].resolve(compatible('disabled')));
    await act(async () => pending[0].resolve(compatible('stale')));
    const review = await saveReviewRef.current!.reviewForSave();
    assert.equal(review.commit?.preview_token, 'disabled');
    assert.equal(pending.length, 2);
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('volume mount edits refresh the preview and distinguish inheritance from an empty role override', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { form, saveReviewRef, unmount } = await mount(undefined, true);
  try {
    const rolePath = ['roles', 1, 'volume_mounts'];
    await act(async () => {
      form.setFieldValue('volume_mounts', []);
      form.setFieldValue(rolePath, null);
    });
    await waitForPreview(context);
    assert.equal(pending.length, 0);

    const mounts = [
      { type: 'host_path', host_path: '/data', mount_path: '/output' }
    ];
    await act(async () => form.setFieldValue('volume_mounts', mounts));
    await waitForPreview(context);
    assert.equal(pending.length, 1);
    assert.deepEqual(
      (pending[0].data as PDDeploymentDraft).deployment.volume_mounts,
      mounts
    );
    await act(async () => pending[0].resolve(compatible('inherited')));

    await act(async () => form.setFieldValue(rolePath, []));
    await waitForPreview(context);
    assert.equal(pending.length, 2);
    assert.deepEqual(
      (pending[1].data as PDDeploymentDraft).deployment.roles?.[1]
        .volume_mounts,
      []
    );
    await act(async () => pending[1].resolve(compatible('empty-override')));
    await act(async () => form.setFieldValue(rolePath, null));
    await waitForPreview(context);
    assert.equal(pending.length, 3);
    await act(async () => pending[2].resolve(compatible('restored')));
    const review = await saveReviewRef.current!.reviewForSave();
    assert.equal(review.commit?.preview_token, 'restored');
    assert.equal(pending.length, 3);
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('automatic preview coalesces fast edits and ignores a late stale response', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { form, unmount } = await mount();
  try {
    await waitForPreview(context);
    const initial = pending[0];
    assert.ok(initial);
    assert.doesNotMatch(container.textContent!, /preview\.checkAgain/);

    await act(async () => form.setFieldValue('cluster_id', 2));
    assert.equal(initial.signal.aborted, true);
    await waitForPreview(context, 150);
    await act(async () => {
      form.setFieldValue('backend_version', '0.33.0');
      form.setFieldValue(['roles', 2, 'backend'], 'vLLM Router');
      form.setFieldValue(['roles', 2, 'backend_version'], '0.1.17');
    });
    await waitForPreview(context, 249);
    assert.equal(pending.length, 1);

    await waitForPreview(context, 1);
    assert.equal(pending.length, 2);
    const latest = pending[1];
    const { deployment } = latest.data as any;
    assert.equal(deployment.cluster_id, 2);
    assert.equal(deployment.backend_version, '0.33.0');
    assert.equal(deployment.roles[2].backend_version, '0.1.17');
    await act(async () => latest.resolve(compatible('latest-token')));
    assert.equal(
      container.querySelector('[role="status"]')?.getAttribute('data-status'),
      'success'
    );
    await act(async () =>
      initial.resolve({
        status: 'mismatch',
        reasons: [{ code: 'old', message: 'stale result' }],
        candidates: []
      })
    );
    assert.equal(
      container.querySelector('[role="status"]')?.getAttribute('data-status'),
      'success'
    );
    assert.doesNotMatch(
      container.textContent!,
      /stale result|preview\.checkAgain/
    );
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('automatic preview waits until the selected model source is complete', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { form, unmount } = await mount();
  try {
    await act(async () => form.setFieldValue('local_path', ' '));
    await waitForPreview(context);
    assert.equal(pending.length, 0);
    await act(async () => form.setFieldValue('local_path', '/models/image'));
    await waitForPreview(context);
    assert.equal(pending.length, 1);
    assert.equal(
      (pending[0].data as any).deployment.local_path,
      '/models/image'
    );
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('changing model and role validation refreshes PD warnings and binds only the latest draft', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { form, saveReviewRef, unmount } = await mount();
  try {
    await waitForPreview(context);
    await act(async () => form.setFieldValue('scheduler_validation', 'warn'));
    await waitForPreview(context);
    assert.equal(pending[0].signal.aborted, true);
    assert.equal(
      (pending[1].data as any).deployment.scheduler_validation,
      'warn'
    );
    const path = ['roles', 0, 'scheduler_validation'];
    await act(async () => form.setFieldValue(path, 'strict'));
    await waitForPreview(context);
    assert.equal(pending[1].signal.aborted, true);
    assert.equal(
      (pending[2].data as any).deployment.roles[0].scheduler_validation,
      'strict'
    );
    await act(async () => form.setFieldValue(path, null));
    await waitForPreview(context);
    assert.equal(
      (pending[3].data as any).deployment.roles[0].scheduler_validation,
      null
    );
    const warning = 'Prefill and Decode have different KV layouts.';
    await act(async () =>
      pending[3].resolve({
        ...compatible('current'),
        can_commit: true,
        reasons: [{ code: 'engine_validation_warning', message: warning }]
      })
    );
    await act(async () => pending[2].resolve(compatible('stale')));
    assert.equal(
      container.querySelector('[role="status"]')?.getAttribute('data-status'),
      'warning'
    );
    assert.ok(container.textContent?.includes(warning));
    const result = await saveReviewRef.current!.reviewForSave();
    assert.deepEqual(result.commit, {
      ...commitContext,
      preview_token: 'current'
    });
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('a late platform policy replaces PD approval and shows why a satisfied plan is blocked', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const store = createRequire(import.meta.url)('jotai').getDefaultStore();
  const { saveReviewRef, unmount } = await mount();
  const warning = {
    code: 'engine_validation_warning',
    message: 'Role advisory'
  };
  const blocked = {
    ...compatible('must-not-commit'),
    can_commit: false,
    plan: { ...compatible('').plan, router: 'vLLM Router' },
    reasons: null,
    candidates: [
      {
        router: 'vLLM Router',
        status: 'satisfied',
        reasons: [
          {
            code: 'engine_validation_error',
            message: 'Platform blocked this layout'
          },
          warning
        ]
      }
    ]
  };
  try {
    await waitForPreview(context);
    await act(async () => store.set(schedulerValidationAtom, 'unavailable'));
    assert.equal(pending[0].signal.aborted, false);
    await act(async () => pending[0].resolve(compatible('old-policy')));
    assert.equal(
      (await saveReviewRef.current!.reviewForSave()).commit?.preview_token,
      'old-policy'
    );
    await act(async () => store.set(schedulerValidationAtom, 'strict'));
    await waitForPreview(context);
    await act(async () => pending[1].resolve(blocked));
    assert.equal(
      container.querySelector('[data-status]')?.getAttribute('data-status'),
      'error'
    );
    assert.ok(container.textContent?.includes('Platform blocked this layout'));
    assert.ok(container.textContent?.includes(warning.message));
    let review!: ReturnType<PDPlanReview['reviewForSave']>;
    await act(async () => {
      review = saveReviewRef.current!.reviewForSave();
    });
    await act(async () => pending[2].resolve(blocked));
    assert.equal((await review).legacyAllowed, false);
    assert.equal((await review).commit, undefined);
  } finally {
    await unmount();
    store.set(schedulerValidationAtom, undefined);
    pending.length = 0;
  }
});

test('Save shares the automatic check already running for the current draft', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { saveReviewRef, unmount } = await mount();
  try {
    await waitForPreview(context);
    assert.equal(pending.length, 1);
    let saving!: ReturnType<PDPlanReview['reviewForSave']>;
    await act(async () => {
      saving = saveReviewRef.current!.reviewForSave();
    });
    assert.equal(pending.length, 1);
    assert.equal(pending[0].signal.aborted, false);
    await act(async () => pending[0].resolve(compatible('shared-token')));
    assert.deepEqual(await saving, {
      handled: true,
      commit: { ...commitContext, preview_token: 'shared-token' }
    });
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('Save renews an expired compatibility token for the current draft', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { saveReviewRef, unmount } = await mount();
  try {
    await waitForPreview(context);
    await act(async () => pending[0].resolve(compatible('1.expired-token')));
    let saving!: ReturnType<PDPlanReview['reviewForSave']>;
    await act(async () => {
      saving = saveReviewRef.current!.reviewForSave();
    });
    assert.equal(pending.length, 2);
    await act(async () => pending[1].resolve(compatible('renewed-token')));
    assert.deepEqual(await saving, {
      handled: true,
      commit: { ...commitContext, preview_token: 'renewed-token' }
    });
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('edit Save refreshes running and target revisions without changing the saved head', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { saveReviewRef, unmount } = await mount(4);
  try {
    await waitForPreview(context);
    await act(async () =>
      pending[0].resolve({
        ...compatible('starting-token'),
        commit_context: {
          ...commitContext,
          expected_saved_revision: 4,
          expected_target_revision: 4
        }
      })
    );
    let saving!: ReturnType<PDPlanReview['reviewForSave']>;
    await act(async () => {
      saving = saveReviewRef.current!.reviewForSave();
    });
    assert.equal(pending.length, 2);
    const running = {
      ...commitContext,
      expected_saved_revision: 4,
      expected_running_revision: 4
    };
    await act(async () =>
      pending[1].resolve({
        ...compatible('running-token'),
        commit_context: running
      })
    );
    assert.deepEqual(await saving, {
      handled: true,
      commit: { ...running, preview_token: 'running-token' }
    });
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('edit Save refuses a preview for a newer saved deployment revision', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { saveReviewRef, unmount } = await mount(4);
  try {
    let saving!: ReturnType<PDPlanReview['reviewForSave']>;
    await act(async () => {
      saving = saveReviewRef.current!.reviewForSave();
    });
    await act(async () =>
      pending[0].resolve({
        ...compatible('concurrent-token'),
        commit_context: { ...commitContext, expected_saved_revision: 5 }
      })
    );
    assert.deepEqual(await saving, { handled: true });
    assert.match(container.textContent!, /preview\.savedRevisionChanged/);
  } finally {
    await unmount();
    pending.length = 0;
  }
});

for (const warningChanged of [false, true]) {
  test(`edit Save commits with ${warningChanged ? 'changed' : 'unchanged'} warnings`, async (context) => {
    context.mock.timers.enable({ apis: ['setTimeout'] });
    const { saveReviewRef, unmount } = await mount(4);
    const starting = {
      ...compatible('starting-confirmed'),
      status: 'needs_confirmation',
      can_commit: true,
      reasons: [
        {
          code: 'connector_dependency_unconfirmed',
          message: 'Check dependency'
        }
      ],
      commit_context: {
        ...commitContext,
        expected_saved_revision: 4,
        expected_target_revision: 4
      }
    };
    try {
      await waitForPreview(context);
      await act(async () => pending[0].resolve(starting));
      let saving!: ReturnType<PDPlanReview['reviewForSave']>;
      await act(async () => {
        saving = saveReviewRef.current!.reviewForSave();
      });
      const running = {
        ...commitContext,
        expected_saved_revision: 4,
        expected_running_revision: 4
      };
      await act(async () =>
        pending[1].resolve({
          ...starting,
          reasons: warningChanged
            ? [
                {
                  code: 'motor_artifact_unverified',
                  message: 'New warning'
                }
              ]
            : starting.reasons,
          commit_context: running,
          preview_token: 'refreshed-confirmed'
        })
      );
      const decision = await saving;
      assert.deepEqual(decision.commit, {
        ...running,
        preview_token: 'refreshed-confirmed'
      });
      assert.equal(
        decision.warning,
        warningChanged
          ? 'models.form.pd.preview.reason.motorArtifactUnverified'
          : undefined
      );
      if (warningChanged)
        assert.match(
          container.textContent!,
          /preview\.reason\.motorArtifactUnverified/
        );
      assert.equal(document.querySelector('[role="dialog"]'), null);
    } finally {
      await unmount();
      pending.length = 0;
    }
  });
}

test('Retry is shown only after a compatibility request fails', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { unmount } = await mount();
  const retry = () =>
    [...container.querySelectorAll('button')].find(
      (button) => button.textContent === 'common.button.retry'
    );
  try {
    assert.equal(retry(), undefined);
    await waitForPreview(context);
    await act(async () =>
      pending[0].reject(new Error('connection interrupted'))
    );
    assert.ok(retry());
    await act(async () => retry()!.click());
    assert.equal(pending.length, 2);
    await act(async () => pending[1].resolve(compatible('retry-token')));
    assert.equal(
      container.querySelector('[role="status"]')?.getAttribute('data-status'),
      'success'
    );
    assert.equal(retry(), undefined);
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('PD form renders topology and KV routing controls without recipe revision', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { unmount } = await mount();
  try {
    await waitForPreview(context);
    await act(async () => pending[0].resolve(compatible('layout-token')));
    const controls = Array.from(
      container.querySelectorAll(
        '[aria-label$=".preview.topology"], [aria-label$=".preview.kvEvents"]'
      ),
      (item) => item.getAttribute('aria-label')?.split('.').at(-1)
    );
    assert.deepEqual(controls, ['topology', 'kvEvents']);
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('Configuration Evaluation publishes state to DeploymentEvaluationPanel outside the form body', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const root = createRoot(container);
  let form: any;
  const noop = () => {};
  function EvaluationHost() {
    const [pdEvaluation, setPDEvaluation] = useState<PDEvaluationState | null>(
      null
    );
    return createElement(
      Fragment,
      null,
      createElement(
        'div',
        { 'data-testid': 'form-body' },
        createElement(
          Form,
          {
            ref: (instance: any) => {
              form = instance;
            },
            initialValues: {
              name: 'test-model',
              backend: 'vLLM',
              cluster_id: 1,
              source: 'local_path',
              local_path: '/models/text',
              disaggregation: { mode },
              roles: [
                { name: 'prefill' },
                { name: 'decode' },
                { name: 'router' }
              ]
            }
          },
          createElement(PDDeploymentPreview, {
            buildDraft: () => ({
              deployment: form?.getFieldsValue(true) ?? {
                cluster_id: 1,
                disaggregation: { mode }
              }
            }),
            onEvaluationChange: setPDEvaluation,
            onPlanChange: noop,
            onRouterFamiliesChange: noop
          })
        )
      ),
      createElement(
        'div',
        { 'data-testid': 'evaluation-slot' },
        createElement(DeploymentEvaluationPanel, { pdEvaluation })
      )
    );
  }
  await act(async () => root.render(createElement(EvaluationHost)));
  const formBody = container.querySelector('[data-testid="form-body"]')!;
  const footerSlot = container.querySelector(
    '[data-testid="evaluation-slot"]'
  )!;
  try {
    await waitForPreview(context);
    assert.match(footerSlot.textContent || '', /preview\.checking/);
    assert.doesNotMatch(formBody.textContent || '', /preview\.checking/);
    await act(async () => pending[0].resolve(compatible('portal-token')));
    assert.match(footerSlot.textContent || '', /preview\.title/);
    assert.equal(
      footerSlot.querySelector('[role="status"]')?.getAttribute('data-status'),
      'success'
    );
    assert.doesNotMatch(formBody.textContent || '', /preview\.title/);
    const detailButton = [...footerSlot.querySelectorAll('button')].find(
      (button) => button.textContent?.includes('common.button.detail')
    )!;
    assert.ok(detailButton);
    await act(async () => detailButton.click());
    const detail = document.querySelector('[role="dialog"]')!;
    assert.match(detail.textContent || '', /preview\.topology/);
    assert.doesNotMatch(detail.textContent || '', /preview\.revision/);
    const closeCard = footerSlot.querySelector(
      'button[aria-label="common.button.close"]'
    ) as HTMLButtonElement | null;
    assert.ok(closeCard);
    await act(async () => closeCard!.click());
    assert.equal(footerSlot.querySelector('[role="status"]'), null);
  } finally {
    await act(async () => root.unmount());
    pending.length = 0;
  }
});

test('a negative image-input detection leaves E/P/D and Encoder selected', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { form, topologyChange, unmount } = await mount();
  const topology = () =>
    container.querySelector<HTMLSelectElement>(
      '[aria-label$=".preview.topology"]'
    )!;
  try {
    const control = topology();
    assert.equal(
      control.querySelector<HTMLOptionElement>('[value="epd"]')!.disabled,
      false
    );
    await act(async () => {
      control.value = 'epd';
      control.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    });
    assert.equal(form.getFieldValue(['disaggregation', 'topology']), 'epd');
    assert.deepEqual(topologyChange.mock.calls[0]?.result, {
      topology: 'epd',
      roles: ['prefill', 'decode', 'router', 'encoder']
    });
    await waitForPreview(context);
    assert.equal(
      (pending[0].data as any).deployment.disaggregation.topology,
      'epd'
    );
    await act(async () =>
      pending[0].resolve({
        status: 'satisfied',
        plan: { mode, topology: 'epd', roles: {} },
        candidates: [],
        reasons: [
          {
            code: 'image_input_unsupported',
            message: 'Image detection warning'
          }
        ]
      })
    );
    assert.equal(form.getFieldValue(['disaggregation', 'topology']), 'epd');
    assert.equal(
      topology().querySelector<HTMLOptionElement>('[value="epd"]')!.disabled,
      false
    );
    await act(async () => {
      const control = topology();
      control.value = 'pd';
      control.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    });
    assert.deepEqual(topologyChange.mock.calls[1]?.result, {
      topology: 'pd',
      roles: ['prefill', 'decode', 'router']
    });
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('a transport without a published E/P/D recipe still disables the option', async () => {
  const { form, unmount } = await mount();
  try {
    await act(async () =>
      form.setFieldValue('disaggregation', { mode: 'vllm-mooncake' })
    );
    const epd = container.querySelector<HTMLOptionElement>(
      '[aria-label$=".preview.topology"] [value="epd"]'
    )!;
    assert.equal(epd.disabled, true);
  } finally {
    await unmount();
  }
});

test('KV event preview shows only changed Router and Conductor values without exposing recipe revisions', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { form, unmount } = await mount();
  const toggle = container.querySelector<HTMLButtonElement>(
    '[aria-label$=".preview.kvEvents"]'
  )!;
  const response = (version: string, conductor = false) => ({
    status: 'satisfied',
    plan: {
      mode,
      topology: 'pd',
      roles: {
        router: {
          backend: 'vLLM Router',
          backend_version: version,
          image_name:
            version === '0.1.15' ? 'example/runner:1' : 'example/router:1',
          image_source: version === '0.1.15' ? 'engine' : 'recipe'
        },
        ...(conductor ? { kv_conductor: {} } : {})
      }
    },
    reasons: [],
    candidates: [
      {
        router: 'vLLM Router',
        status: 'mismatch',
        role_versions: {},
        reasons: [
          {
            code: 'feature_unavailable',
            message: 'Older revision is unavailable.'
          }
        ]
      }
    ]
  });
  const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')!;
  const action = (name: string) =>
    [...dialog().querySelectorAll('button')].find((button) =>
      button.textContent?.replace(/\s/g, '').includes(name)
    )!;
  try {
    await act(async () => toggle.click());
    await act(async () => {
      pending[0].resolve(response('0.1.15'));
      pending[1].resolve(response('0.1.17'));
    });
    assert.match(
      dialog().textContent!,
      /0\.1\.15 · .*runnerImage → .*0\.1\.17 · .*standaloneImage/
    );
    assert.doesNotMatch(dialog().textContent!, /Older revision is unavailable/);
    assert.doesNotMatch(dialog().textContent!, /preview\.conductorAbsent/);
    await act(async () => action('Cancel').click());
    assert.equal(form.getFieldValue(['disaggregation', 'features']), undefined);

    const calls = pending.length;
    await act(async () => toggle.click());
    await act(async () => pending[calls].resolve(response('0.1.15', true)));
    assert.doesNotMatch(dialog().textContent!, /models\.form\.roles\.router ·/);
    assert.match(
      dialog().textContent!,
      /preview\.conductorAbsent → .*preview\.conductorIncluded/
    );
    await act(async () => action('OK').click());
    assert.deepEqual(form.getFieldValue(['disaggregation', 'features']), [
      'kv_event_routing'
    ]);
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('Save commits directly for mismatch with can_commit true and fallback plan, while blocking plan null', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { form, saveReviewRef, unmount } = await mount();
  try {
    await waitForPreview(context);
    await act(async () =>
      pending[0].resolve({
        status: 'mismatch',
        can_commit: true,
        plan: { mode, topology: 'pd', roles: {} },
        candidates: [],
        reasons: [
          {
            code: 'version_mismatch',
            role: 'prefill',
            message: 'Engine version conflicts with router.'
          }
        ],
        preview_token: 'fallback-token',
        commit_context: commitContext
      })
    );
    assert.equal(
      container.querySelector('[role="status"]')?.getAttribute('data-status'),
      'warning'
    );
    assert.match(
      container.textContent!,
      /preview\.reason\.versionMismatchGeneric/
    );
    const allowed = await saveReviewRef.current!.reviewForSave();
    assert.deepEqual(allowed.commit, {
      ...commitContext,
      preview_token: 'fallback-token'
    });

    await act(async () => form.setFieldValue('backend_version', '0.1.0'));
    await waitForPreview(context);
    await act(async () =>
      pending[1].resolve({
        status: 'mismatch',
        can_commit: false,
        plan: null,
        candidates: [],
        reasons: [
          {
            code: 'missing_image',
            role: 'prefill',
            message: 'No runnable image found.'
          }
        ]
      })
    );
    assert.equal(
      container.querySelector('[role="status"]')?.getAttribute('data-status'),
      'error'
    );
    assert.match(container.textContent!, /No runnable image found\./);
    // Non-committable cached mismatch must NOT be reused on Save; triggers a fresh resolve.
    let blockedPromise!: ReturnType<PDPlanReview['reviewForSave']>;
    await act(async () => {
      blockedPromise = saveReviewRef.current!.reviewForSave();
    });
    assert.equal(pending.length, 3);
    await act(async () =>
      pending[2].resolve({
        status: 'mismatch',
        can_commit: false,
        plan: null,
        candidates: [],
        reasons: [
          {
            code: 'missing_image',
            role: 'prefill',
            message: 'No runnable image found.'
          }
        ]
      })
    );
    const blocked = await blockedPromise;
    assert.equal(blocked.commit, undefined);
    assert.equal(blocked.legacyAllowed, false);
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('changing topology selects its first role without keeping a shared tab', async () => {
  const root = createRoot(container);
  const pd = ['prefill', 'decode', 'router'].map((name) => ({ name }));
  const epd = [...pd, { name: 'encoder' }];
  const role = (name: string) =>
    [
      ...container.querySelectorAll<HTMLInputElement>('input[type="radio"]')
    ].find((input) =>
      input.closest('label')?.textContent?.includes(`models.form.roles.${name}`)
    )!;

  let form: ReturnType<typeof Form.useForm>[0];
  function RoleTabs() {
    [form] = Form.useForm();
    return createElement(
      Form,
      { form, initialValues: { roles: pd } },
      createElement(Roles, { enabled: true, modeName: mode })
    );
  }
  try {
    await act(async () => root.render(createElement(RoleTabs)));
    assert.equal(role('prefill').checked, true);
    await act(async () => role('decode').click());
    assert.equal(role('decode').checked, true);
    await act(async () => form.setFieldValue('roles', epd));
    assert.equal(role('encoder').checked, true);
    await act(async () => role('router').click());
    assert.equal(role('router').checked, true);
    await act(async () => form.setFieldValue('roles', pd));
    assert.equal(role('prefill').checked, true);
  } finally {
    await act(async () => root.unmount());
  }
});

test('Motor KV Events keep the editable Conductor draft across preview failure and remove it on disable', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const root = createRoot(container);
  const roleNames = ['prefill', 'decode', 'router'];
  const transport = 'vllm-ascend-mooncake';
  const router = {
    backend: 'MindIE-Motor Coordinator',
    backend_version: '3.3.0'
  };
  const conductor = {
    backend: 'KV Conductor',
    backend_version: '0.1.0',
    image_name: 'example/mindie-motor:3.3.0'
  };
  const response = (features: string[]) => ({
    status: 'satisfied',
    plan: {
      mode: transport,
      topology: 'pd',
      router: 'MindIE-Motor',
      features,
      roles: {
        router,
        ...(features.length ? { 'kv-conductor': conductor } : {})
      }
    },
    reasons: [],
    candidates: []
  });
  const noop = () => {};
  let form: ReturnType<typeof Form.useForm>[0];
  function MotorDeploymentForm() {
    [form] = Form.useForm();
    const [previewPlan, setPreviewPlan] = useState<PDResolvedPlan>();
    return createElement(
      Form,
      {
        form,
        initialValues: {
          name: 'test-model',
          backend: 'vLLM',
          cluster_id: 1,
          source: 'local_path',
          local_path: '/models/text',
          disaggregation: { mode: transport },
          roles: roleNames.map((name) => ({ name }))
        }
      },
      createElement(Roles, {
        enabled: true,
        modeName: transport,
        previewPlan,
        pdBody: createElement(PDDeploymentPreview, {
          buildDraft: () => ({ deployment: form.getFieldsValue(true) }),
          onPlanChange: setPreviewPlan,
          onRouterFamiliesChange: noop
        })
      })
    );
  }
  const conductorTab = () =>
    [
      ...container.querySelectorAll<HTMLInputElement>('input[type="radio"]')
    ].find((radio) =>
      radio
        .closest('label')
        ?.textContent?.includes('models.form.roles.kvConductor')
    );
  const toggle = () =>
    container.querySelector<HTMLButtonElement>(
      '[aria-label$=".preview.kvEvents"]'
    )!;
  const confirm = () =>
    [
      ...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')
    ].find((button) => button.textContent?.replace(/\s/g, '') === 'OK')!;
  try {
    await act(async () => root.render(createElement(MotorDeploymentForm)));
    await waitForPreview(context);
    await act(async () => pending[0].resolve(response([])));
    assert.equal(conductorTab(), undefined);

    await act(async () => toggle().click());
    await act(async () =>
      pending.at(-1)!.resolve(response(['kv_event_routing']))
    );
    assert.equal(conductorTab(), undefined);
    await act(async () => confirm().click());
    assert.ok(conductorTab());
    await act(async () => conductorTab()!.click());
    const worker = () =>
      container.querySelector<HTMLInputElement>(
        'input[aria-label="Conductor worker label"]'
      );
    assert.ok(worker());
    await act(async () =>
      form.setFieldValue(['roles', 3, 'worker_selector', 'zone'], 'rack-a')
    );
    await waitForPreview(context);
    const edited = pending.at(-1)!;
    assert.deepEqual(
      (
        edited.data as {
          deployment: { roles: { name: string; worker_selector?: object }[] };
        }
      ).deployment.roles.find(({ name }) => name === 'kv-conductor')
        ?.worker_selector,
      { zone: 'rack-a' }
    );
    await act(async () =>
      edited.reject(new Error('temporary preview failure'))
    );
    assert.ok(conductorTab());
    assert.equal(worker()?.value, 'rack-a');

    await act(async () => toggle().click());
    assert.equal(conductorTab(), undefined);
    await waitForPreview(context);
    const request = pending.at(-1)!;
    assert.deepEqual(
      (
        request.data as { deployment: { roles: { name: string }[] } }
      ).deployment.roles.map(({ name }) => name),
      roleNames
    );
    await act(async () => request.resolve(response([])));
    assert.equal(conductorTab(), undefined);
    assert.equal(worker(), null);
  } finally {
    await act(async () => root.unmount());
    pending.length = 0;
  }
});

test('a v1 server skips v2 topology and feature controls', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  legacy = true;
  const { form, unmount } = await mount();
  try {
    assert.equal(
      container.querySelector('[aria-label$=".preview.topology"]'),
      null
    );
    assert.equal(
      container.querySelector('[aria-label$=".preview.kvEvents"]'),
      null
    );
    assert.deepEqual(form.getFieldValue('disaggregation'), { mode });
    await waitForPreview(context);
    assert.equal(pending.length, 0);
  } finally {
    await unmount();
    legacy = false;
  }
});

test('the result keeps scoped related tests in details until opened', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { form, unmount } = await mount();
  const response = {
    status: 'satisfied',
    plan: {
      mode,
      topology: 'pd',
      roles: { router: { command_source: 'recipe' } },
      mode_spec: {
        kv_lease: { connector: 'nixl' },
        router: { membership_update: 'dynamic' }
      }
    },
    candidates: [],
    reasons: []
  };
  try {
    await waitForPreview(context);
    await act(async () => pending[0].resolve(response));
    const firstDetailButton = [...container.querySelectorAll('button')].find(
      (button) => button.textContent?.includes('common.button.detail')
    )!;
    await act(async () => firstDetailButton.click());
    const initialDetails = document.querySelector('[role="dialog"]')!;
    const connector = [...initialDetails.querySelectorAll('dt')].find((term) =>
      term.textContent?.endsWith('.preview.recipeConnector')
    );
    assert.equal(connector?.nextElementSibling?.textContent, 'nixl');
    assert.match(initialDetails.textContent!, /preview\.source\.recipe/);
    assert.match(initialDetails.textContent!, /preview\.membership\.dynamic/);

    await act(async () => form.setFieldValue('backend_version', '0.30.0'));
    assert.equal(document.querySelector('[role="dialog"]'), null);
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('Save commits a preview with displayed warnings without a Confirm plan button', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { form, saveReviewRef, unmount } = await mount();
  const expected = {
    expected_saved_revision: null,
    expected_running_revision: null,
    expected_target_revision: null
  };
  const confirm = () =>
    [...container.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('.preview.confirmPlan')
    );
  try {
    await waitForPreview(context);
    const result = {
      plan: { mode, topology: 'pd', roles: {} },
      candidates: [],
      reasons: [],
      preview_token: 'fixture-token',
      commit_context: expected
    };
    await act(async () =>
      pending[0].resolve({ ...result, status: 'needs_confirmation' })
    );
    assert.equal(confirm(), undefined);
    // Non-committable cached result triggers a fresh resolve on Save.
    let uncommittableSave!: ReturnType<PDPlanReview['reviewForSave']>;
    await act(async () => {
      uncommittableSave = saveReviewRef.current!.reviewForSave();
    });
    assert.equal(pending.length, 2);
    await act(async () =>
      pending[1].resolve({ ...result, status: 'needs_confirmation' })
    );
    assert.equal((await uncommittableSave).commit, undefined);

    await act(async () => form.setFieldValue('backend_version', '0.32.0'));
    await waitForPreview(context);
    await act(async () =>
      pending[2].resolve({
        ...result,
        status: 'needs_confirmation',
        can_commit: true,
        reasons: [
          {
            code: 'connector_dependency_unconfirmed',
            message: 'Confirm that the image provides the NIXL package.'
          }
        ]
      })
    );
    assert.equal(confirm(), undefined);
    assert.deepEqual((await saveReviewRef.current!.reviewForSave()).commit, {
      ...expected,
      preview_token: 'fixture-token'
    });
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('Save commits on the first click when preview discovers a verification warning', async () => {
  const { saveReviewRef, unmount } = await mount();
  try {
    let saving!: ReturnType<PDPlanReview['reviewForSave']>;
    await act(async () => {
      saving = saveReviewRef.current!.reviewForSave();
    });
    await act(async () =>
      pending[0].resolve({
        ...compatible('warning-token'),
        status: 'needs_confirmation',
        can_commit: true,
        reasons: [
          { code: 'image_digest_unconfirmed', message: 'Check image digest' }
        ]
      })
    );
    assert.deepEqual((await saving).commit, {
      ...commitContext,
      preview_token: 'warning-token'
    });
    assert.doesNotMatch(container.textContent!, /Check image digest/);
    assert.equal(document.querySelector('[role="dialog"]'), null);
  } finally {
    await unmount();
    pending.length = 0;
  }
});

for (const code of ['image_input_unconfirmed', 'image_input_unsupported']) {
  test(`Save retains image-input advisory ${code} without demanding confirmation`, async (context) => {
    context.mock.timers.enable({ apis: ['setTimeout'] });
    const { form, saveReviewRef, unmount } = await mount();
    try {
      await act(async () =>
        form.setFieldValue('disaggregation', { mode, topology: 'epd' })
      );
      await waitForPreview(context);
      await act(async () =>
        pending[0].resolve({
          status: 'satisfied',
          plan: { mode, topology: 'epd', roles: {} },
          candidates: [],
          reasons: [{ code, message: 'Confirm image input.' }],
          preview_token: 'fixture-advisory-token',
          commit_context: {
            expected_saved_revision: null,
            expected_running_revision: null,
            expected_target_revision: null
          }
        })
      );
      assert.match(
        container.textContent || '',
        code === 'image_input_unsupported'
          ? /preview\.epdImageUnsupported/
          : /preview\.reason\.imageInputUnconfirmed/
      );
      const confirm = [...container.querySelectorAll('button')].find((button) =>
        button.textContent?.includes('.preview.confirmImagePlan')
      );
      assert.equal(confirm, undefined);
      assert.deepEqual((await saveReviewRef.current!.reviewForSave()).commit, {
        ...commitContext,
        preview_token: 'fixture-advisory-token'
      });
    } finally {
      await unmount();
      pending.length = 0;
    }
  });
}

test('KV event preview attributes a Prefill capability failure to the configuration', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { form, unmount } = await mount();
  const toggle = container.querySelector<HTMLButtonElement>(
    '[aria-label$=".preview.kvEvents"]'
  )!;
  try {
    await act(async () => toggle.click());
    await act(async () => {
      pending[0].resolve({ status: 'satisfied', candidates: [], reasons: [] });
      pending[1].resolve({
        status: 'mismatch',
        reasons: [
          {
            code: 'feature_capability_unavailable',
            role: 'prefill',
            setting: 'kv_event_routing',
            message: 'Prefill image cannot publish and expose KV events.'
          }
        ],
        candidates: []
      });
    });
    const dialog = document.querySelector('[role="dialog"]')!;
    assert.match(dialog.textContent!, /preview\.mismatch/);
    assert.match(dialog.textContent!, /preview\.kvEventsPrefillRequired/);
    const ok = [...dialog.querySelectorAll('button')].find(
      (button) => button.textContent?.trim() === 'OK'
    );
    assert.equal(ok?.disabled, true);
    assert.equal(form.getFieldValue(['disaggregation', 'features']), undefined);
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('KV event preview explains that the selected E/P/D recipe lacks the feature', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { form, unmount } = await mount();
  try {
    await act(async () =>
      form.setFieldValue('disaggregation', {
        mode,
        topology: 'epd'
      })
    );
    const toggle = container.querySelector<HTMLButtonElement>(
      '[aria-label$=".preview.kvEvents"]'
    )!;
    await act(async () => toggle.click());
    await act(async () => {
      pending[0].resolve({ status: 'satisfied', candidates: [], reasons: [] });
      pending[1].resolve({
        status: 'mismatch',
        reasons: [
          {
            code: 'feature_unavailable',
            role: 'router',
            setting: 'features',
            message:
              "Features are unavailable in this recipe: ['kv_event_routing']."
          }
        ],
        candidates: []
      });
    });
    const dialog = document.querySelector('[role="dialog"]')!;
    assert.match(dialog.textContent!, /preview\.kvEventsRecipeUnavailable/);
    assert.doesNotMatch(dialog.textContent!, /kv_event_routing/);
    const ok = [...dialog.querySelectorAll('button')].find(
      (button) => button.textContent?.trim() === 'OK'
    );
    assert.equal(ok?.disabled, true);
    assert.deepEqual(form.getFieldValue('disaggregation'), {
      mode,
      topology: 'epd'
    });
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('the KV switch uses catalog features for the selected topology', async () => {
  const transport = 'vllm-ascend-mooncake';
  const feature = { kv_event_routing: {} };
  recipeItems = [
    {
      mode: transport,
      topology: 'pd',
      router: 'vLLM Router',
      features: feature
    },
    {
      mode: transport,
      topology: 'epd',
      router: 'vLLM Router',
      features: {}
    }
  ];
  const { form, unmount } = await mount();
  const toggle = () =>
    container.querySelector<HTMLButtonElement>(
      '[aria-label$=".preview.kvEvents"]'
    )!;
  const select = (topology: 'epd' | 'pd', enabled = false) =>
    act(async () =>
      form.setFieldValue('disaggregation', {
        mode: transport,
        topology,
        features: enabled ? ['kv_event_routing'] : []
      })
    );
  try {
    await select('epd');
    assert.equal(toggle(), null);
    assert.doesNotMatch(
      container.textContent!,
      /preview\.kvEventsTopologyUnavailable|preview\.kvEventsRecipeUnavailable/
    );

    await select('pd');
    assert.equal(toggle().disabled, false);
    assert.doesNotMatch(
      container.textContent!,
      /preview\.kvEventsTopologyUnavailable/
    );

    await select('epd', true);
    assert.equal(toggle().disabled, false);
    await act(async () => toggle().click());
    assert.deepEqual(form.getFieldValue(['disaggregation', 'features']), []);
    assert.equal(toggle(), null);
  } finally {
    await unmount();
    recipeItems = undefined;
    pending.length = 0;
  }
});

test('automatic preview waits for a non-empty deployment name', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { form, unmount } = await mount();
  try {
    await act(async () => form.setFieldValue('name', '   '));
    await waitForPreview(context);
    assert.equal(pending.length, 0);
    await act(async () => form.setFieldValue('name', 'named-model'));
    await waitForPreview(context);
    assert.equal(pending.length, 1);
    assert.equal((pending[0].data as any).deployment.name, 'named-model');
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('switching topology from pd to epd clears unsupported kv_event_routing', async () => {
  const { form, unmount } = await mount();
  try {
    await act(async () =>
      form.setFieldValue('disaggregation', {
        mode,
        topology: 'pd',
        features: ['kv_event_routing']
      })
    );
    const control = container.querySelector<HTMLSelectElement>(
      '[aria-label$=".preview.topology"]'
    )!;
    await act(async () => {
      control.value = 'epd';
      control.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    });
    assert.deepEqual(form.getFieldValue('disaggregation'), {
      mode,
      topology: 'epd',
      features: []
    });
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('switching Motor P/D to E/P/D clears Hybrid Fallback', async () => {
  recipeItems = motorRecipes;
  const { form, unmount } = await mount();
  try {
    await act(async () =>
      form.setFieldValue('disaggregation', {
        mode: motorMode,
        topology: 'pd',
        features: [hybridFallback, kvEvents]
      })
    );
    const topology = container.querySelector<HTMLSelectElement>(
      '[aria-label$=".preview.topology"]'
    )!;
    await act(async () => {
      topology.value = 'epd';
      topology.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    });
    assert.deepEqual(form.getFieldValue('disaggregation'), {
      mode: motorMode,
      topology: 'epd',
      features: []
    });
    assert.equal(featureSwitch('hybridFallback'), null);
  } finally {
    await unmount();
    recipeItems = undefined;
    pending.length = 0;
  }
});

test('a supported E/P/D recipe keeps KV event routing across the topology switch', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  recipeItems = [
    {
      mode,
      topology: 'epd',
      router: 'vLLM Router',
      revisions: [
        { revision: 1, status: 'active', features: {} },
        { revision: 2, status: 'active', features: { kv_event_routing: {} } }
      ]
    }
  ];
  const { form, unmount } = await mount();
  try {
    await act(async () =>
      form.setFieldValue('disaggregation', {
        mode,
        topology: 'pd',
        features: ['kv_event_routing']
      })
    );
    const topology = container.querySelector<HTMLSelectElement>(
      '[aria-label$=".preview.topology"]'
    )!;
    await act(async () => {
      topology.value = 'epd';
      topology.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    });
    const intent = {
      mode,
      topology: 'epd',
      features: ['kv_event_routing']
    };
    assert.deepEqual(form.getFieldValue('disaggregation'), intent);
    const toggle = container.querySelector<HTMLButtonElement>(
      '[aria-label$=".preview.kvEvents"]'
    )!;
    assert.equal(toggle.disabled, false);
    assert.equal(toggle.getAttribute('aria-checked'), 'true');
    await waitForPreview(context);
    assert.deepEqual(
      (pending.at(-1)!.data as any).deployment.disaggregation,
      intent
    );
  } finally {
    await unmount();
    recipeItems = undefined;
    pending.length = 0;
  }
});

test('KV event switch modal explains Router switch to MindIE-Motor, hides manifest digest noise, and groups real warnings', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { unmount } = await mount();
  const toggle = container.querySelector<HTMLButtonElement>(
    '[aria-label$=".preview.kvEvents"]'
  )!;
  const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')!;
  try {
    await act(async () => toggle.click());
    await act(async () => {
      pending[0].resolve({
        status: 'needs_confirmation',
        can_commit: true,
        plan: {
          mode: 'vllm-ascend-mooncake',
          topology: 'pd',
          router: 'vLLM Router',
          roles: {
            router: {
              backend: 'vLLM Router',
              backend_version: '0.1.17',
              image_name: 'example/vllm-router:0.1.17',
              image_source: 'recipe'
            }
          }
        },
        candidates: [],
        reasons: [
          {
            code: 'image_identity_unconfirmed',
            role: 'prefill',
            message:
              'The image reference has no confirmed platform manifest digest.'
          }
        ]
      });
      pending[1].resolve({
        status: 'needs_confirmation',
        can_commit: true,
        plan: {
          mode: 'vllm-ascend-mooncake',
          topology: 'pd',
          router: 'MindIE-Motor',
          roles: {
            router: {
              backend: 'MindIE-Motor',
              backend_version: '3.3.0',
              image_name: 'example/mindie-motor:3.3.0',
              image_source: 'recipe'
            },
            kv_conductor: {
              backend: 'KV Conductor',
              backend_version: '3.3.0'
            }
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
            code: 'version_unconfirmed',
            role: 'decode',
            message: 'Raw decode custom image message.'
          },
          {
            code: 'version_unconfirmed',
            role: 'prefill',
            message: 'Raw prefill custom image message.'
          },
          {
            code: 'version_unconfirmed',
            role: 'prefill',
            message: 'Raw prefill custom image message.'
          }
        ]
      });
    });

    const modalText = dialog().textContent!;
    assert.match(
      modalText,
      /preview\.kvEventsProposalRouterAndConductor\(fromRouter=vLLM Router,toRouter=MindIE-Motor Coordinator\)/
    );
    assert.match(
      modalText,
      /vLLM Router · 0\.1\.17 · .*standaloneImage → MindIE-Motor Coordinator · 3\.3\.0 · .*standaloneImage/
    );
    assert.match(
      modalText,
      /preview\.conductorAbsent → .*preview\.conductorIncluded/
    );
    assert.doesNotMatch(modalText, /confirmed platform manifest digest/);
    assert.match(
      modalText,
      /models\.form\.roles\.prefill, models\.form\.roles\.decode · models\.form\.pd\.preview\.versionUnconfirmed/
    );
    assert.equal(modalText.match(/preview\.versionUnconfirmed/g)?.length, 1);
    assert.doesNotMatch(
      modalText,
      /(?<!roles\.)\b(?:prefill|decode) ·|Raw prefill|Raw decode/
    );
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('mismatch card hides manifest digest noise inline while keeping it in View details', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { unmount } = await mount();
  try {
    await waitForPreview(context);
    await act(async () =>
      pending[0].resolve({
        status: 'mismatch',
        can_commit: true,
        plan: {
          mode,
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
            code: 'version_mismatch',
            role: 'prefill',
            message: 'Engine version conflicts with router.'
          }
        ]
      })
    );

    assert.match(
      container.textContent!,
      /preview\.reason\.versionMismatchGeneric/
    );
    assert.doesNotMatch(
      container.textContent!,
      /preview\.reason\.imageIdentityUnconfirmed/
    );

    const detailButton = [...container.querySelectorAll('button')].find(
      (button) => button.textContent?.includes('common.button.detail')
    )!;
    assert.ok(detailButton);
    await act(async () => detailButton.click());

    const detail = document.querySelector('[role="dialog"]')!;
    assert.match(
      detail.textContent!,
      /preview\.reason\.imageIdentityUnconfirmed/
    );
    assert.match(
      detail.textContent!,
      /preview\.reason\.versionMismatchGeneric/
    );
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('enabling KV Event Routing skips modal when Router and KV Conductor do not change', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { form, unmount } = await mount();
  const toggle = container.querySelector<HTMLButtonElement>(
    '[aria-label$=".preview.kvEvents"]'
  )!;
  const sglangPlan = {
    mode: 'sglang-nixl',
    topology: 'pd',
    router: 'sgl-router',
    roles: {
      prefill: { backend: 'SGLang', backend_version: '0.5.23' },
      decode: { backend: 'SGLang', backend_version: '0.5.23' },
      router: {
        backend: 'sgl-router',
        backend_version: '0.1.0',
        image_source: 'role_catalog'
      }
    }
  };
  try {
    await act(async () => toggle.click());
    await act(async () => {
      pending[0].resolve({
        status: 'satisfied',
        can_commit: true,
        plan: sglangPlan,
        candidates: [],
        reasons: []
      });
      pending[1].resolve({
        status: 'satisfied',
        can_commit: true,
        plan: { ...sglangPlan, features: ['kv_event_routing'] },
        candidates: [],
        reasons: []
      });
    });
    assert.equal(document.querySelector('[role="dialog"]'), null);
    assert.deepEqual(form.getFieldValue(['disaggregation', 'features']), [
      'kv_event_routing'
    ]);
    assert.equal(
      container.querySelector('[role="status"]')?.getAttribute('data-status'),
      'success'
    );
  } finally {
    await unmount();
    pending.length = 0;
  }
});

for (const removeFeature of ['hybridFallback', 'kvEvents'] as const) {
  test(`Hybrid Fallback and KV Event Routing can coexist and disable ${removeFeature} independently`, async (context) => {
    context.mock.timers.enable({ apis: ['setTimeout'] });
    recipeItems = motorRecipes;
    const { form, unmount } = await mount();
    const dialog = () =>
      document.querySelector<HTMLElement>('[role="dialog"]')!;
    const roles = () =>
      form.getFieldValue('roles').map(({ name }: { name: string }) => name);
    const requestFeatures = () =>
      (pending.at(-1)!.data as PDDeploymentDraft).deployment.disaggregation
        ?.features;
    const confirm = () =>
      act(async () =>
        dialog().querySelector<HTMLButtonElement>('.ant-btn-primary')!.click()
      );
    try {
      await act(async () =>
        form.setFieldValue('disaggregation', { mode: motorMode })
      );
      await waitForPreview(context);
      await act(async () =>
        pending.at(-1)!.resolve(motorCompatible([], 'vLLM Router', '0.1.17'))
      );

      await act(async () => featureSwitch('hybridFallback')!.click());
      assert.deepEqual(requestFeatures(), [hybridFallback]);
      await act(async () =>
        pending.at(-1)!.resolve(motorCompatible([hybridFallback]))
      );
      assert.equal(
        dialog().querySelector('.ant-modal-title')?.textContent,
        'models.form.pd.preview.hybridFallback'
      );
      assert.match(
        dialog().textContent!,
        /preview\.hybridFallbackProposalRouterSwitch\(fromRouter=vLLM Router,toRouter=MindIE-Motor Coordinator\)/
      );
      await confirm();
      assert.deepEqual(form.getFieldValue(['disaggregation', 'features']), [
        hybridFallback
      ]);
      assert.deepEqual(roles(), ['prefill', 'decode', 'router']);

      await act(async () => featureSwitch('kvEvents')!.click());
      assert.deepEqual(requestFeatures(), [hybridFallback, kvEvents]);
      await act(async () =>
        pending.at(-1)!.resolve(motorCompatible([hybridFallback, kvEvents]))
      );
      assert.equal(
        dialog().querySelector('.ant-modal-title')?.textContent,
        'models.form.pd.preview.kvEvents'
      );
      await confirm();
      assert.deepEqual(form.getFieldValue(['disaggregation', 'features']), [
        hybridFallback,
        kvEvents
      ]);
      assert.deepEqual(roles(), [
        'prefill',
        'decode',
        'router',
        'kv-conductor'
      ]);

      await act(async () => featureSwitch(removeFeature)!.click());
      assert.deepEqual(form.getFieldValue(['disaggregation', 'features']), [
        removeFeature === 'hybridFallback' ? kvEvents : hybridFallback
      ]);
    } finally {
      await unmount();
      recipeItems = undefined;
      pending.length = 0;
    }
  });
}

test('a compatible Motor router version change uses the Hybrid Fallback explanation', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  recipeItems = motorRecipes;
  const { form, unmount } = await mount();
  try {
    await act(async () =>
      form.setFieldValue('disaggregation', { mode: motorMode })
    );
    await waitForPreview(context);
    await act(async () =>
      pending.at(-1)!.resolve(motorCompatible([], 'MindIE-Motor', '3.1.0'))
    );
    await act(async () => featureSwitch('hybridFallback')!.click());
    await act(async () =>
      pending.at(-1)!.resolve(motorCompatible([hybridFallback]))
    );
    assert.match(
      document.querySelector('[role="dialog"]')!.textContent!,
      /preview\.hybridFallbackProposalRouterVersion/
    );
  } finally {
    await unmount();
    recipeItems = undefined;
    pending.length = 0;
  }
});

test('a Hybrid Fallback proposal adds the Motor KV Conductor when KV Event Routing is selected', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  recipeItems = motorRecipes;
  const { form, unmount } = await mount();
  try {
    await act(async () =>
      form.setFieldValue('disaggregation', {
        mode: motorMode,
        features: [kvEvents]
      })
    );
    await waitForPreview(context);
    await act(async () =>
      pending
        .at(-1)!
        .resolve(motorCompatible([kvEvents], 'vLLM Router', '0.1.17'))
    );
    await act(async () => featureSwitch('hybridFallback')!.click());
    await act(async () =>
      pending.at(-1)!.resolve(motorCompatible([kvEvents, hybridFallback]))
    );
    const dialog = document.querySelector('[role="dialog"]')!;
    assert.match(
      dialog.textContent!,
      /preview\.hybridFallbackProposalRouterAndConductor\(fromRouter=vLLM Router,toRouter=MindIE-Motor Coordinator\)/
    );
    await act(async () =>
      dialog.querySelector<HTMLButtonElement>('.ant-btn-primary')!.click()
    );
    assert.deepEqual(form.getFieldValue(['disaggregation', 'features']), [
      kvEvents,
      hybridFallback
    ]);
    assert.equal(form.getFieldValue(['roles', 3, 'name']), 'kv-conductor');
  } finally {
    await unmount();
    recipeItems = undefined;
    pending.length = 0;
  }
});

test('readiness=all blocks Hybrid Fallback until the incompatible selection is removed', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  recipeItems = motorRecipes;
  const { form, saveReviewRef, unmount } = await mount();
  try {
    const intent = { mode: motorMode, readiness: 'all' };
    await act(async () => form.setFieldValue('disaggregation', intent));
    await waitForPreview(context);
    await act(async () =>
      pending.at(-1)!.resolve({
        ...motorCompatible([]),
        available_features: [kvEvents]
      })
    );
    const switchWithoutFallback = featureSwitch('hybridFallback')!;
    assert.ok(switchWithoutFallback.disabled);
    assert.match(
      container.textContent!,
      /preview\.hybridFallbackRequiresAnyReady/
    );
    await act(async () => switchWithoutFallback.click());
    assert.equal(pending.length, 1);

    await act(async () =>
      form.setFieldValue('disaggregation', {
        ...intent,
        features: [hybridFallback]
      })
    );
    await act(async () => {
      assert.deepEqual(await saveReviewRef.current!.reviewForSave(), {
        handled: true
      });
    });
    assert.equal(pending.length, 1);
    const enabled = featureSwitch('hybridFallback')!;
    assert.equal(enabled.getAttribute('aria-checked'), 'true');
    assert.equal(enabled.disabled, false);
    await act(async () => enabled.click());
    assert.deepEqual(form.getFieldValue('disaggregation'), {
      ...intent,
      features: []
    });
  } finally {
    await unmount();
    recipeItems = undefined;
    pending.length = 0;
  }
});

test('changing readiness invalidates an in-flight Hybrid Fallback proposal', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  recipeItems = motorRecipes;
  const { form, unmount } = await mount();
  try {
    await act(async () =>
      form.setFieldValue('disaggregation', { mode: motorMode })
    );
    await waitForPreview(context);
    await act(async () => pending.at(-1)!.resolve(motorCompatible([])));
    await act(async () => featureSwitch('hybridFallback')!.click());
    const proposal = pending.at(-1)!;
    await act(async () =>
      form.setFieldValue(['disaggregation', 'readiness'], 'all')
    );
    assert.ok(proposal.signal.aborted);
    await act(async () => proposal.resolve(motorCompatible([hybridFallback])));
    assert.equal(document.querySelector('[role="dialog"]'), null);
    assert.equal(form.getFieldValue(['disaggregation', 'readiness']), 'all');
    assert.equal(form.getFieldValue(['disaggregation', 'features']), undefined);
    assert.ok(featureSwitch('hybridFallback')!.disabled);
  } finally {
    await unmount();
    recipeItems = undefined;
    pending.length = 0;
  }
});

test('confirming Motor KV Events keeps previewPlan intact when kv-conductor is seeded and invalidates only on custom conductor image/command', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const root = createRoot(container);
  const roleNames = ['prefill', 'decode', 'router'];
  const transport = 'vllm-ascend-mooncake';
  const kvEventArgs = [
    '--block-size',
    '128',
    '--enable-prefix-caching',
    '--prefix-caching-hash-algo',
    'sha256_cbor',
    '--kv-events-config',
    '{"enable_kv_cache_events":true,"publisher":"zmq"}'
  ];
  const baseResponse = {
    status: 'satisfied',
    plan: {
      mode: transport,
      topology: 'pd',
      router: 'vLLM Router',
      features: [],
      roles: {
        prefill: {
          backend: 'vLLM',
          backend_version: '0.11.0',
          required_args: []
        },
        decode: {
          backend: 'vLLM',
          backend_version: '0.11.0',
          required_args: []
        },
        router: { backend: 'vLLM Router', backend_version: '0.1.17' }
      }
    },
    reasons: [],
    candidates: []
  };
  const kvEventsResponse = {
    status: 'satisfied',
    can_commit: true,
    plan: {
      mode: transport,
      topology: 'pd',
      router: 'MindIE-Motor',
      features: ['kv_event_routing'],
      mode_spec: {
        name: transport,
        roles: {
          prefill: {
            connector: {
              kv_connector: 'MooncakeConnectorStoreV1',
              kv_role: 'kv_producer'
            },
            args: kvEventArgs
          },
          decode: {
            connector: {
              kv_connector: 'MooncakeConnectorStoreV1',
              kv_role: 'kv_consumer'
            },
            args: kvEventArgs
          }
        }
      },
      roles: {
        prefill: {
          backend: 'vLLM',
          backend_version: '0.11.0',
          required_args: kvEventArgs,
          launch_preview: ['vllm', 'serve', ...kvEventArgs]
        },
        decode: {
          backend: 'vLLM',
          backend_version: '0.11.0',
          required_args: kvEventArgs,
          launch_preview: ['vllm', 'serve', ...kvEventArgs]
        },
        router: {
          backend: 'MindIE-Motor',
          backend_version: '3.3.0'
        },
        'kv-conductor': {
          image_name: 'example/mindie-motor:3.3.0',
          required_args: []
        }
      }
    },
    reasons: [],
    candidates: []
  };

  const planUpdates: (PDResolvedPlan | undefined)[] = [];
  const noop = () => {};
  let form!: ReturnType<typeof Form.useForm>[0];
  function MotorDeploymentForm() {
    [form] = Form.useForm();
    const [previewPlan, setPreviewPlan] = useState<PDResolvedPlan>();
    const handlePlanChange = useCallback((plan?: PDResolvedPlan) => {
      planUpdates.push(plan);
      setPreviewPlan(plan);
    }, []);
    return createElement(
      Form,
      {
        form,
        initialValues: {
          name: 'test-model',
          backend: 'vLLM',
          cluster_id: 1,
          source: 'local_path',
          local_path: '/models/text',
          disaggregation: { mode: transport },
          roles: roleNames.map((name) => ({ name }))
        }
      },
      createElement(Roles, {
        enabled: true,
        modeName: transport,
        previewPlan,
        pdBody: createElement(PDDeploymentPreview, {
          buildDraft: () => ({ deployment: form.getFieldsValue(true) }),
          onPlanChange: handlePlanChange,
          onRouterFamiliesChange: noop
        })
      })
    );
  }
  const toggle = () =>
    container.querySelector<HTMLButtonElement>(
      '[aria-label$=".preview.kvEvents"]'
    )!;
  const confirm = () =>
    [
      ...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')
    ].find((button) => button.textContent?.replace(/\s/g, '') === 'OK')!;

  try {
    await act(async () => root.render(createElement(MotorDeploymentForm)));
    await waitForPreview(context);
    await act(async () => pending[0].resolve(baseResponse));

    await act(async () => toggle().click());
    await act(async () => pending.at(-1)!.resolve(kvEventsResponse));

    const updatesBeforeConfirm = planUpdates.length;
    const requestsBeforeConfirm = pending.length;
    await act(async () => confirm().click());

    // Roles' useLayoutEffect seeds kv-conductor into form.roles immediately.
    assert.deepEqual(
      form.getFieldValue('roles').map(({ name }: { name: string }) => name),
      ['prefill', 'decode', 'router', 'kv-conductor']
    );

    // Syncing kv-conductor before computing confirmed avoids a redundant resolve.
    await waitForPreview(context, 300);
    assert.equal(
      pending.length,
      requestsBeforeConfirm,
      'confirming Motor KV Events must not fire a redundant resolve after seeding kv-conductor'
    );

    const updatesAfterConfirm = planUpdates.slice(updatesBeforeConfirm);
    assert.ok(updatesAfterConfirm.length >= 1);
    assert.ok(
      updatesAfterConfirm.every((plan) => plan !== undefined),
      'previewPlan must not drop to undefined when kv-conductor is seeded'
    );
    const activePlan = planUpdates.at(-1)!;
    assert.deepEqual(activePlan.features, ['kv_event_routing']);
    assert.deepEqual(activePlan.roles.prefill.required_args, kvEventArgs);

    // Customizing kv-conductor's image_name must invalidate the previous rolePlan.
    await act(async () =>
      form.setFieldValue(['roles', 3, 'image_name'], 'custom/conductor:dev')
    );
    assert.equal(planUpdates.at(-1), undefined);
  } finally {
    await act(async () => root.unmount());
    pending.length = 0;
  }
});

test('KV event switch hides when preview reports kv_event_routing unavailable, unless already enabled', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  recipeItems = [
    {
      mode,
      topology: 'pd',
      router: 'vLLM Router',
      revisions: [
        { revision: 1, status: 'active', features: {} },
        { revision: 2, status: 'active', features: { kv_event_routing: {} } }
      ]
    }
  ];
  const { form, unmount } = await mount();
  const toggle = () =>
    container.querySelector<HTMLButtonElement>(
      '[aria-label$=".preview.kvEvents"]'
    );
  try {
    await waitForPreview(context);
    await act(async () =>
      pending.at(-1)!.resolve({
        ...compatible('token-no-kv'),
        available_features: []
      })
    );
    assert.equal(toggle(), null);

    // When backend reports kv_event_routing available, the switch renders.
    await act(async () => form.setFieldValue('backend_version', '0.32.0'));
    await waitForPreview(context);
    await act(async () =>
      pending.at(-1)!.resolve({
        ...compatible('token-with-kv'),
        available_features: ['kv_event_routing']
      })
    );
    assert.ok(toggle());

    // An already-enabled deployment keeps the switch visible so it can be turned off.
    await act(async () =>
      form.setFieldValue('disaggregation', {
        mode,
        topology: 'pd',
        features: ['kv_event_routing']
      })
    );
    await waitForPreview(context);
    await act(async () =>
      pending.at(-1)!.resolve({
        ...compatible('token-enabled-unavailable'),
        available_features: []
      })
    );
    assert.ok(toggle());
  } finally {
    await unmount();
    recipeItems = undefined;
    pending.length = 0;
  }
});

test('KV event switch hides when selected router has no kv_event_routing recipe', async () => {
  recipeItems = [
    {
      mode: 'vllm-ascend-mooncake',
      topology: 'pd',
      router: 'vLLM Router',
      revisions: [{ revision: 1, status: 'active', features: {} }]
    },
    {
      mode: 'vllm-ascend-mooncake',
      topology: 'pd',
      router: 'MindIE-Motor',
      revisions: [
        { revision: 1, status: 'active', features: { kv_event_routing: {} } }
      ]
    }
  ];
  const { form, unmount } = await mount();
  const toggle = () =>
    container.querySelector<HTMLButtonElement>(
      '[aria-label$=".preview.kvEvents"]'
    );
  try {
    await act(async () => {
      form.setFieldValue('disaggregation', {
        mode: 'vllm-ascend-mooncake',
        topology: 'pd'
      });
      form.setFieldValue('roles', [
        { name: 'prefill' },
        { name: 'decode' },
        { name: 'router', backend: 'vLLM Router' }
      ]);
    });
    assert.equal(toggle(), null);

    await act(async () => {
      form.setFieldValue('roles', [
        { name: 'prefill' },
        { name: 'decode' },
        { name: 'router', backend: 'MindIE-Motor' }
      ]);
    });
    assert.ok(toggle());
  } finally {
    await unmount();
    recipeItems = undefined;
    pending.length = 0;
  }
});

test('Hybrid Fallback appears for eligible Motor routes and follows available_features', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  recipeItems = motorRecipes;
  const { form, unmount } = await mount();
  try {
    assert.equal(featureSwitch('hybridFallback'), null);
    await act(async () => {
      form.setFieldValue('disaggregation', { mode: motorMode });
      form.setFieldValue(['roles', 2, 'backend'], 'vLLM Router');
    });
    assert.equal(featureSwitch('hybridFallback'), null);
    await waitForPreview(context);
    await act(async () =>
      pending.at(-1)!.resolve({
        ...motorCompatible([], 'vLLM Router', '0.1.17'),
        available_features: []
      })
    );
    assert.equal(featureSwitch('hybridFallback'), null);

    await act(async () =>
      form.setFieldValue(['roles', 2, 'backend'], 'MindIE-Motor')
    );
    assert.ok(featureSwitch('hybridFallback'));
    await waitForPreview(context);
    await act(async () =>
      pending
        .at(-1)!
        .resolve({ ...motorCompatible([]), available_features: [kvEvents] })
    );
    assert.equal(featureSwitch('hybridFallback'), null);
    await act(async () =>
      form.setFieldValue(['roles', 2, 'backend_version'], '3.3.0')
    );
    await waitForPreview(context);
    await act(async () => pending.at(-1)!.resolve(motorCompatible([])));
    assert.ok(featureSwitch('hybridFallback'));
  } finally {
    await unmount();
    recipeItems = undefined;
    pending.length = 0;
  }
});

test('deferInitialPreview skips auto-evaluation on edit open and non-recipe edits until a PD recipe field changes', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { form, unmount } = await mount(undefined, true);
  try {
    await waitForPreview(context, 500);
    assert.equal(
      pending.length,
      0,
      'opening Edit without changes must not call resolvePDDeployment'
    );
    assert.equal(
      Boolean(container.querySelector('[role="status"]')),
      false,
      'opening Edit without changes must not show checking or evaluation card'
    );

    // Non-recipe edits and mount-time hydration normalization must still not trigger auto-evaluation.
    await act(async () => {
      form.setFieldValue('description', 'updated note');
      form.setFieldValue('replicas', 2);
      form.setFieldValue('distributed_inference_across_workers', true);
      form.setFieldValue('image_name', null);
      form.setFieldValue('run_command', '');
      form.setFieldValue('disaggregation', {
        mode,
        topology: 'pd',
        features: []
      });
    });
    await waitForPreview(context, 500);
    assert.equal(
      pending.length,
      0,
      'editing non-PD-recipe fields or hydrating nil/default values must not trigger resolvePDDeployment'
    );
    assert.equal(Boolean(container.querySelector('[role="status"]')), false);

    // Changing a PD-recipe-relevant field (backend_version) triggers evaluation immediately.
    await act(async () => {
      form.setFieldValue('backend_version', '0.34.0');
    });
    await waitForPreview(context, 300);
    assert.equal(
      pending.length,
      1,
      'changing a PD-recipe-relevant field must trigger resolvePDDeployment'
    );
    await act(async () => {
      pending[0].resolve(compatible('tok-edit'));
    });
    assert.equal(Boolean(container.querySelector('[role="status"]')), true);
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('deferInitialPreview with initialDraft ignores GPU cascader rehydration and triggers on role env_mode change', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const initialDraft = {
    deployment: {
      name: 'test-model',
      backend: 'vLLM',
      cluster_id: 1,
      source: 'local_path',
      local_path: '/models/text',
      image_name: null,
      run_command: null,
      disaggregation: { mode, topology: 'pd' },
      roles: [
        {
          name: 'prefill',
          gpu_selector: { gpu_ids: ['worker-1:cuda:0'], gpus_per_replica: 1 }
        },
        { name: 'decode' },
        { name: 'router' }
      ]
    }
  };
  const { form, unmount } = await mount(undefined, true, initialDraft);
  try {
    // Rehydrate role GPU ids into cascader pairs matching UpdateModal's async initGPUSelector.
    await act(async () => {
      form.setFieldValue('roles', [
        {
          name: 'prefill',
          gpu_selector: {
            gpu_ids: [['worker-1', 'worker-1:cuda:0']],
            gpus_per_replica: 1
          }
        },
        { name: 'decode' },
        { name: 'router' }
      ]);
    });
    await waitForPreview(context, 500);
    assert.equal(
      pending.length,
      0,
      'rehydrating flat GPU ids to cascader pairs must not trigger resolvePDDeployment'
    );

    // Changing role env_mode is a PD recipe change and must trigger evaluation.
    await act(async () => {
      form.setFieldValue(['roles', 0, 'env_mode'], 'replace');
    });
    await waitForPreview(context, 300);
    assert.equal(
      pending.length,
      1,
      'changing role env_mode must trigger resolvePDDeployment'
    );
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('KV event switch stays visible for custom Router images when available_features includes kv_event_routing and handles needs_confirmation', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  recipeItems = [
    {
      mode: 'vllm-nixl',
      topology: 'pd',
      router: 'vLLM Router',
      revisions: [
        { revision: 1, status: 'active', features: {} },
        { revision: 2, status: 'active', features: { kv_event_routing: {} } }
      ]
    },
    {
      mode: 'sglang-mooncake',
      topology: 'pd',
      router: 'sgl-router',
      revisions: [
        { revision: 1, status: 'active', features: { kv_event_routing: {} } }
      ]
    },
    {
      mode: 'vllm-ascend-mooncake',
      topology: 'pd',
      router: 'MindIE-Motor',
      revisions: [
        { revision: 1, status: 'active', features: { kv_event_routing: {} } }
      ]
    }
  ];
  const { form, unmount } = await mount();
  const toggle = () =>
    container.querySelector<HTMLButtonElement>(
      '[aria-label$=".preview.kvEvents"]'
    );
  try {
    for (const [transport, routerBackend, customImage] of [
      ['vllm-nixl', 'vLLM Router', 'registry.local/vllm-router:dev'],
      ['sglang-mooncake', 'sgl-router', 'registry.local/sgl-router:dev'],
      [
        'vllm-ascend-mooncake',
        'MindIE-Motor',
        'registry.local/mindie-motor:dev'
      ]
    ] as const) {
      await act(async () => {
        form.setFieldValue('disaggregation', {
          mode: transport,
          topology: 'pd'
        });
        form.setFieldValue('roles', [
          { name: 'prefill' },
          { name: 'decode' },
          { name: 'router', backend: routerBackend, image_name: customImage }
        ]);
      });
      await waitForPreview(context);
      await act(async () =>
        pending.at(-1)!.resolve({
          status: 'needs_confirmation',
          can_commit: true,
          available_features: ['kv_event_routing'],
          plan: {
            mode: transport,
            topology: 'pd',
            router: routerBackend,
            roles: {
              router: {
                backend: routerBackend,
                image_name: customImage,
                image_source: 'role'
              }
            }
          },
          candidates: [],
          reasons: [
            {
              code: 'motor_artifact_unverified',
              role: 'router',
              message: 'Custom router image compatibility is unverified.'
            }
          ],
          preview_token: `tok-${routerBackend}`,
          commit_context: commitContext
        })
      );
      assert.ok(
        toggle(),
        `KV Events switch must stay visible for custom ${routerBackend} image`
      );
    }

    // Enabling KV Events with custom MindIE-Motor image opens confirmation modal when kv-conductor is added.
    const beforeToggleCalls = pending.length;
    await act(async () => toggle()!.click());
    await act(async () =>
      pending[beforeToggleCalls].resolve({
        status: 'needs_confirmation',
        can_commit: true,
        available_features: ['kv_event_routing'],
        plan: {
          mode: 'vllm-ascend-mooncake',
          topology: 'pd',
          router: 'MindIE-Motor',
          features: ['kv_event_routing'],
          roles: {
            router: {
              backend: 'MindIE-Motor',
              image_name: 'registry.local/mindie-motor:dev',
              image_source: 'role'
            },
            'kv-conductor': {
              image_name: 'registry.local/mindie-motor:dev',
              image_source: 'role'
            }
          }
        },
        candidates: [],
        reasons: [
          {
            code: 'motor_artifact_unverified',
            role: 'router',
            message: 'Verify custom MindIE-Motor image supports KV events.'
          }
        ],
        preview_token: 'tok-motor-kv',
        commit_context: commitContext
      })
    );
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
    assert.ok(dialog);
    assert.match(
      dialog.textContent || '',
      /preview\.reason\.motorArtifactUnverified/
    );
    const okButton = [...dialog.querySelectorAll('button')].find(
      (button) => button.textContent?.replace(/\s/g, '') === 'OK'
    )!;
    assert.equal(okButton.disabled, false);
    await act(async () => okButton.click());
    assert.deepEqual(form.getFieldValue(['disaggregation', 'features']), [
      'kv_event_routing'
    ]);
  } finally {
    await unmount();
    recipeItems = undefined;
    pending.length = 0;
  }
});

test('Roles in custom transport mode shows KV Conductor tab only when Router is MindIE-Motor', async () => {
  const root = createRoot(container);
  let form!: ReturnType<typeof Form.useForm>[0];

  function CustomModeRoles() {
    [form] = Form.useForm();
    return createElement(
      Form,
      {
        form,
        initialValues: {
          disaggregation: { mode: 'custom' },
          roles: [
            { name: 'prefill', replicas: 1 },
            { name: 'decode', replicas: 1 },
            { name: 'router', replicas: 1, backend: 'Custom' }
          ]
        }
      },
      createElement(Roles, { enabled: true, modeName: 'custom' })
    );
  }

  try {
    await act(async () => root.render(createElement(CustomModeRoles)));
    assert.deepEqual(
      form.getFieldValue('roles').map(({ name }: { name: string }) => name),
      ['prefill', 'decode', 'router']
    );
    assert.doesNotMatch(
      container.textContent || '',
      /models\.form\.roles\.kvConductor/
    );

    // Switch Router to MindIE-Motor -> KV Conductor tab appears.
    await act(async () =>
      form.setFieldValue(['roles', 2, 'backend'], 'MindIE-Motor')
    );
    assert.deepEqual(
      form.getFieldValue('roles').map(({ name }: { name: string }) => name),
      ['prefill', 'decode', 'router', 'kv-conductor']
    );
    assert.match(
      container.textContent || '',
      /models\.form\.roles\.kvConductor/
    );

    // Switch Router back to Custom -> KV Conductor tab disappears.
    await act(async () =>
      form.setFieldValue(['roles', 2, 'backend'], 'Custom')
    );
    assert.deepEqual(
      form.getFieldValue('roles').map(({ name }: { name: string }) => name),
      ['prefill', 'decode', 'router']
    );
    assert.doesNotMatch(
      container.textContent || '',
      /models\.form\.roles\.kvConductor/
    );
  } finally {
    await act(async () => root.unmount());
  }
});

test('reviewForSave does not reuse cached non-committable mismatch and commits when fresh resolve succeeds', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { saveReviewRef, unmount } = await mount();
  try {
    await waitForPreview(context);
    assert.equal(pending.length, 1);
    await act(async () =>
      pending[0].resolve({
        status: 'mismatch',
        can_commit: false,
        plan: null,
        candidates: [],
        reasons: [{ code: 'temporary_error', message: 'Temporary mismatch' }]
      })
    );

    let saving!: ReturnType<PDPlanReview['reviewForSave']>;
    await act(async () => {
      saving = saveReviewRef.current!.reviewForSave();
    });
    assert.equal(pending.length, 2);
    await act(async () => pending[1].resolve(compatible('recovered-token')));
    assert.deepEqual(await saving, {
      handled: true,
      commit: { ...commitContext, preview_token: 'recovered-token' }
    });
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('editing non-PD fields (description, categories, restart_on_error) keeps live preview intact and refreshes once on Save', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { form, saveReviewRef, unmount } = await mount();
  try {
    await waitForPreview(context);
    assert.equal(pending.length, 1);
    await act(async () => pending[0].resolve(compatible('initial-token')));
    assert.equal(
      container.querySelector('[role="status"]')?.getAttribute('data-status'),
      'success'
    );

    // Non-PD field edits must NOT clear the preview card, show checking, or re-fetch.
    await act(async () => {
      form.setFieldValue('description', 'Updated description');
      form.setFieldValue('categories', 'llm');
      form.setFieldValue('restart_on_error', false);
    });
    assert.equal(
      container.querySelector('[role="status"]')?.getAttribute('data-status'),
      'success'
    );
    assert.doesNotMatch(container.textContent || '', /preview\.checking/);
    await waitForPreview(context, 500);
    assert.equal(
      pending.length,
      1,
      'editing non-PD fields must not trigger /pd-deployments/resolve'
    );

    // Save triggers one final resolve because full draft fingerprint changed.
    let saving!: ReturnType<PDPlanReview['reviewForSave']>;
    await act(async () => {
      saving = saveReviewRef.current!.reviewForSave();
    });
    assert.equal(pending.length, 2);
    await act(async () => pending[1].resolve(compatible('updated-desc-token')));
    assert.deepEqual(await saving, {
      handled: true,
      commit: { ...commitContext, preview_token: 'updated-desc-token' }
    });
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('reviewForSave returns handled: false when /pd-recipes is still pending and /pd-deployments/resolve returns 404', async () => {
  recipesHandler = () => new Promise(() => {});
  const { saveReviewRef, unmount } = await mount();
  try {
    let saving!: ReturnType<PDPlanReview['reviewForSave']>;
    await act(async () => {
      saving = saveReviewRef.current!.reviewForSave();
    });
    assert.equal(pending.length, 1);
    await act(async () => pending[0].reject({ response: { status: 404 } }));
    assert.deepEqual(await saving, { handled: false });
  } finally {
    recipesHandler = undefined;
    await unmount();
    pending.length = 0;
  }
});

test('malformed /pd-recipes response marks preview unavailable instead of leaving available stuck at undefined', async () => {
  recipesHandler = () => Promise.resolve({ items: null });
  const { saveReviewRef, unmount } = await mount();
  try {
    const decision = await saveReviewRef.current!.reviewForSave();
    assert.deepEqual(decision, { handled: false });
  } finally {
    recipesHandler = undefined;
    await unmount();
    pending.length = 0;
  }
});

test('reviewForSave waits for an in-flight KV Events preview instead of silently swallowing Save', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { saveReviewRef, unmount } = await mount();
  const toggle = container.querySelector<HTMLButtonElement>(
    '[aria-label$=".preview.kvEvents"]'
  )!;
  try {
    // 1. In-flight KV Events proposal opens confirmation modal -> Save waits until modal opens.
    await act(async () => toggle.click());
    assert.equal(pending.length, 2);
    let settled = false;
    let saving!: ReturnType<PDPlanReview['reviewForSave']>;
    await act(async () => {
      saving = saveReviewRef.current!.reviewForSave().then((res) => {
        settled = true;
        return res;
      });
    });
    assert.equal(
      settled,
      false,
      'reviewForSave must await the in-flight KV Events preview'
    );
    await act(async () => {
      pending[0].resolve({
        status: 'satisfied',
        plan: {
          mode,
          topology: 'pd',
          roles: {
            router: { backend: 'vLLM Router', backend_version: '0.1.15' }
          }
        },
        candidates: [],
        reasons: []
      });
      pending[1].resolve({
        status: 'satisfied',
        plan: {
          mode,
          topology: 'pd',
          roles: {
            router: { backend: 'vLLM Router', backend_version: '0.1.17' }
          }
        },
        candidates: [],
        reasons: []
      });
    });
    assert.deepEqual(await saving, { handled: true });
    assert.equal(settled, true);
    assert.ok(document.querySelector('[role="dialog"]'));

    // Dismiss modal, then verify Save proceeds if an in-flight KV Events preview fails.
    const cancel = [
      ...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')
    ].find((btn) => btn.textContent?.replace(/\s/g, '').includes('Cancel'))!;
    await act(async () => cancel.click());

    const beforeSecond = pending.length;
    await act(async () => toggle.click());
    let secondSave!: ReturnType<PDPlanReview['reviewForSave']>;
    await act(async () => {
      secondSave = saveReviewRef.current!.reviewForSave();
    });
    // Proposal request fails with 500 -> draft is unchanged -> Save continues to resolve fresh and commit.
    await act(async () => {
      pending[beforeSecond].reject(new Error('proposal failed'));
    });
    assert.equal(pending.length, beforeSecond + 2);
    await act(async () =>
      pending[beforeSecond + 1].resolve(compatible('after-failed-proposal'))
    );
    assert.deepEqual(await secondSave, {
      handled: true,
      commit: { ...commitContext, preview_token: 'after-failed-proposal' }
    });
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('needs_confirmation with version_mismatch and can_commit true displays warning inline and commits on Save', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { saveReviewRef, unmount } = await mount();
  try {
    await waitForPreview(context);
    await act(async () =>
      pending[0].resolve({
        status: 'needs_confirmation',
        can_commit: true,
        plan: {
          mode,
          topology: 'pd',
          router: 'vLLM Router',
          roles: {
            prefill: { backend: 'vLLM', backend_version: '0.11.0' },
            decode: { backend: 'vLLM', backend_version: '0.11.0' },
            router: { backend: 'vLLM Router', backend_version: '0.1.17' }
          }
        },
        candidates: [],
        reasons: [
          {
            code: 'version_mismatch',
            role: 'prefill',
            setting: 'backend_version',
            message: 'Version 0.11.0 does not satisfy >=0.12.0.',
            params: { version: '0.11.0', constraint: '>=0.12.0' }
          }
        ],
        preview_token: 'version-mismatch-confirm-token',
        commit_context: commitContext
      })
    );
    assert.equal(
      container.querySelector('[role="status"]')?.getAttribute('data-status'),
      'warning'
    );
    assert.match(container.textContent!, /preview\.reason\.versionMismatch/);
    const outcome = await saveReviewRef.current!.reviewForSave();
    assert.deepEqual(outcome, {
      handled: true,
      commit: {
        ...commitContext,
        preview_token: 'version-mismatch-confirm-token'
      }
    });
  } finally {
    await unmount();
    pending.length = 0;
  }
});

test('KV Events keeps the signed three-role draft until the generated Conductor is customized', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const transport = 'vllm-ascend-mooncake';
  recipeItems = [
    {
      mode: transport,
      topology: 'pd',
      router: 'MindIE-Motor',
      revisions: [
        { revision: 1, status: 'active', features: { kv_event_routing: {} } }
      ]
    }
  ];
  const root = createRoot(container);
  const saveReviewRef: { current: PDPlanReview | null } = { current: null };
  let form!: ReturnType<typeof Form.useForm>[0];

  function ExplicitMotorFixture({ routerBackend }: { routerBackend?: string }) {
    [form] = Form.useForm();
    const buildDraft = () => {
      const values = form.getFieldsValue(true);
      return {
        deployment: {
          ...values,
          roles: rolesFormToPayload(values.roles, values)
        }
      };
    };
    return createElement(
      Form,
      {
        form,
        initialValues: {
          name: 'test-model',
          backend: 'vLLM',
          cluster_id: 1,
          source: 'local_path',
          local_path: '/models/text',
          disaggregation: { mode: transport, topology: 'pd' },
          roles: [
            { name: 'prefill', replicas: 1 },
            { name: 'decode', replicas: 1 },
            {
              name: 'router',
              replicas: 1,
              ...(routerBackend ? { backend: routerBackend } : {})
            }
          ]
        }
      },
      createElement(PDDeploymentPreview, {
        buildDraft,
        onPlanChange: () => {},
        onRouterFamiliesChange: () => {},
        saveReviewRef
      })
    );
  }

  const motorKvResolution = (token: string) => ({
    status: 'satisfied',
    can_commit: true,
    available_features: ['kv_event_routing'],
    plan: {
      mode: transport,
      topology: 'pd',
      router: 'MindIE-Motor',
      features: ['kv_event_routing'],
      roles: {
        prefill: { backend: 'vLLM', backend_version: '0.11.0' },
        decode: { backend: 'vLLM', backend_version: '0.11.0' },
        router: { backend: 'MindIE-Motor', backend_version: '3.3.0' },
        'kv-conductor': { image_name: 'example/mindie-motor:3.3.0' }
      }
    },
    candidates: [],
    reasons: [],
    preview_token: token,
    commit_context: commitContext
  });

  const baseResolution = {
    status: 'satisfied',
    can_commit: true,
    available_features: ['kv_event_routing'],
    plan: {
      mode: transport,
      topology: 'pd',
      router: 'MindIE-Motor',
      features: [],
      roles: {
        prefill: { backend: 'vLLM', backend_version: '0.11.0' },
        decode: { backend: 'vLLM', backend_version: '0.11.0' },
        router: { backend: 'MindIE-Motor', backend_version: '3.3.0' }
      }
    },
    candidates: [],
    reasons: [],
    preview_token: 'tok-base',
    commit_context: commitContext
  };

  try {
    // Explicit Motor and Auto both use a generated Conductor until customized.
    await act(async () =>
      root.render(
        createElement(ExplicitMotorFixture, { routerBackend: 'MindIE-Motor' })
      )
    );
    await waitForPreview(context);
    await act(async () => pending[0].resolve(baseResolution));

    const toggle = container.querySelector<HTMLButtonElement>(
      '[aria-label$=".preview.kvEvents"]'
    )!;
    await act(async () => toggle.click());
    assert.equal(pending.length, 2);
    assert.deepEqual(
      (pending[1].data as any).deployment.roles.map((r: any) => r.name),
      ['prefill', 'decode', 'router']
    );
    await act(async () => pending[1].resolve(motorKvResolution('tok-3-role')));

    const okButton = [
      ...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')
    ].find((btn) => btn.textContent?.replace(/\s/g, '') === 'OK')!;
    await act(async () => okButton.click());
    assert.deepEqual(
      form.getFieldValue('roles').map((r: any) => r.name),
      ['prefill', 'decode', 'router', 'kv-conductor']
    );

    // No redundant auto-resolve after confirm.
    await waitForPreview(context, 300);
    assert.equal(pending.length, 2);

    assert.deepEqual(await saveReviewRef.current!.reviewForSave(), {
      handled: true,
      commit: { ...commitContext, preview_token: 'tok-3-role' }
    });
    await act(async () =>
      form.setFieldValue(['roles', 3, 'worker_selector'], { zone: 'cpu' })
    );
    let saving!: ReturnType<PDPlanReview['reviewForSave']>;
    await act(async () => {
      saving = saveReviewRef.current!.reviewForSave();
    });
    assert.equal(
      pending.length,
      3,
      'reviewForSave must re-preview a configured Conductor'
    );
    assert.deepEqual(
      (pending[2].data as any).deployment.roles.map((r: any) => r.name),
      ['prefill', 'decode', 'router', 'kv-conductor']
    );
    await act(async () => pending[2].resolve(motorKvResolution('tok-4-role')));
    assert.deepEqual(await saving, {
      handled: true,
      commit: { ...commitContext, preview_token: 'tok-4-role' }
    });

    await act(async () => root.unmount());
    pending.length = 0;

    // Auto router (no explicit router.backend): rolesFormToPayload drops uncustomized
    //    kv-conductor so the confirmed draft fingerprint matches the proposal -> reuses cleanly.
    const root2 = createRoot(container);
    try {
      await act(async () => root2.render(createElement(ExplicitMotorFixture)));
      await waitForPreview(context);
      await act(async () => pending[0].resolve(baseResolution));

      const toggle2 = container.querySelector<HTMLButtonElement>(
        '[aria-label$=".preview.kvEvents"]'
      )!;
      await act(async () => toggle2.click());
      await act(async () =>
        pending[1].resolve(motorKvResolution('tok-auto-reusable'))
      );

      const okButton2 = [
        ...document.querySelectorAll<HTMLButtonElement>(
          '[role="dialog"] button'
        )
      ].find((btn) => btn.textContent?.replace(/\s/g, '') === 'OK')!;
      await act(async () => okButton2.click());

      const reused = await saveReviewRef.current!.reviewForSave();
      assert.equal(pending.length, 2);
      assert.deepEqual(reused, {
        handled: true,
        commit: { ...commitContext, preview_token: 'tok-auto-reusable' }
      });
    } finally {
      await act(async () => root2.unmount());
    }
  } finally {
    recipeItems = undefined;
    pending.length = 0;
  }
});
