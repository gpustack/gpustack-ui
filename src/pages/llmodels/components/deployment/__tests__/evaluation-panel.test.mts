import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PDDeploymentResolution } from '../../../apis/pd-deployments';
import type { PDEvaluationState } from '../evaluation-panel';

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: { id: string }) => id })
  }
});

const { default: DeploymentEvaluationPanel } =
  await import('../evaluation-panel.tsx');

const dom = new JSDOM('<div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  Element: { configurable: true, value: dom.window.Element },
  SVGElement: { configurable: true, value: dom.window.SVGElement },
  Node: { configurable: true, value: dom.window.Node },
  ShadowRoot: { configurable: true, value: dom.window.ShadowRoot },
  getComputedStyle: {
    configurable: true,
    value: (el: Element) => dom.window.getComputedStyle(el)
  },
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
after(() => dom.window.close());

const compatibleResolution = {
  status: 'satisfied',
  can_commit: true,
  plan: {
    mode: 'vllm-nixl',
    topology: 'pd',
    router: 'vLLM Router',
    roles: {
      prefill: { backend: 'vLLM', backend_version: '0.34.0' },
      decode: { backend: 'vLLM', backend_version: '0.34.0' },
      router: { backend: 'vLLM Router', backend_version: '0.1.17' }
    }
  },
  candidates: [],
  reasons: []
} as unknown as PDDeploymentResolution;

test('returns null when neither PD evaluation nor resource warning is visible', () => {
  const html = renderToStaticMarkup(
    createElement(DeploymentEvaluationPanel, {
      pdEvaluation: null,
      warningStatus: { show: false, message: '' }
    })
  );
  assert.equal(html, '');
});

test('merges PD success and resource warning into one card tinted by the highest severity and a single top-right close button', async () => {
  const onDismiss = mock.fn();
  const onOpenDetails = mock.fn();
  const onCloseWarning = mock.fn();
  const pdEvaluation: PDEvaluationState = {
    visible: true,
    severity: 'success',
    resolution: compatibleResolution,
    fingerprint: 'fp-1',
    onDismiss,
    onOpenDetails
  };

  const root = createRoot(dom.window.document.getElementById('root')!);
  try {
    await act(async () =>
      root.render(
        createElement(DeploymentEvaluationPanel, {
          pdEvaluation,
          warningStatus: {
            show: true,
            type: 'warning',
            title: 'Unable to find a schedulable worker for the model.',
            message: [
              'The group needs approximately 86.38 GiB VRAM and 2 GiB RAM in total.',
              'Prefill × 1: approximately 43.19 GiB VRAM each'
            ]
          },
          onCloseWarning
        })
      )
    );

    const panel = dom.window.document.querySelector<HTMLElement>(
      '[data-testid="deployment-evaluation-panel"]'
    )!;
    assert.ok(panel);
    assert.equal(panel.getAttribute('data-merged'), 'true');
    assert.equal(panel.getAttribute('data-severity'), 'warning');
    assert.equal(panel.style.background, 'var(--ant-color-warning-bg)');
    assert.match(panel.style.border, /--ant-color-warning-border/);

    assert.match(panel.textContent || '', /models\.form\.pd\.preview\.title/);
    assert.match(panel.textContent || '', /vLLM 0\.34\.0/);
    assert.match(
      panel.textContent || '',
      /Unable to find a schedulable worker for the model\./
    );
    assert.match(
      panel.textContent || '',
      /86\.38 GiB VRAM and 2 GiB RAM in total/
    );

    // Exactly one unified top-right close button dismisses both sections.
    const closeButtons = panel.querySelectorAll(
      'button[aria-label="common.button.close"]'
    );
    assert.equal(closeButtons.length, 1);

    const detailButton = [...panel.querySelectorAll('button')].find((btn) =>
      btn.textContent?.includes('common.button.detail')
    )!;
    await act(async () => detailButton.click());
    assert.equal(onOpenDetails.mock.callCount(), 1);

    await act(async () => (closeButtons[0] as HTMLButtonElement).click());
    assert.equal(onDismiss.mock.callCount(), 1);
    assert.equal(onCloseWarning.mock.callCount(), 1);
  } finally {
    await act(async () => root.unmount());
  }
});

test('blocking PD evaluations cannot be dismissed alone or with a resource notice', () => {
  for (const state of [
    { checking: true },
    { savedRevisionConflict: true, resolution: compatibleResolution },
    { resolution: { ...compatibleResolution, can_commit: false } }
  ]) {
    for (const warningStatus of [
      undefined,
      { show: true, message: 'Editing this model will restart it.' }
    ]) {
      const html = renderToStaticMarkup(
        createElement(DeploymentEvaluationPanel, {
          pdEvaluation: {
            visible: true,
            severity: 'warning',
            ...state,
            onDismiss: () => {}
          },
          warningStatus,
          onCloseWarning: () => {}
        })
      );
      assert.match(html, /deployment-evaluation-panel/);
      assert.doesNotMatch(html, /common\.button\.close/);
    }
  }
});

test('a failed resource evaluation can be retried independently of PD', async () => {
  const onRetry = mock.fn();
  const onRetryPD = mock.fn();
  const root = createRoot(dom.window.document.getElementById('root')!);
  try {
    await act(async () =>
      root.render(
        createElement(DeploymentEvaluationPanel, {
          pdEvaluation: {
            visible: true,
            severity: 'warning',
            failed: true,
            onRetry: onRetryPD,
            onDismiss: () => {}
          },
          warningStatus: {
            show: true,
            type: 'danger',
            message: 'Evaluation failed',
            onRetry
          },
          onCloseWarning: () => {}
        })
      )
    );
    const retry = dom.window.document.querySelector<HTMLButtonElement>(
      '[data-section="resource"] button'
    );
    assert.equal(retry?.textContent, 'common.button.retry');
    await act(async () => retry!.click());
    assert.equal(onRetry.mock.callCount(), 1);
    assert.equal(onRetryPD.mock.callCount(), 0);
    assert.equal(
      dom.window.document.querySelector(
        'button[aria-label="common.button.close"]'
      ),
      null
    );
  } finally {
    await act(async () => root.unmount());
  }
});

test('keeps the success tint with or without resource estimates and supports inline loading and retry', async () => {
  const onRetry = mock.fn();
  const root = createRoot(dom.window.document.getElementById('root')!);
  try {
    // Single PD success section uses success tint.
    await act(async () =>
      root.render(
        createElement(DeploymentEvaluationPanel, {
          pdEvaluation: {
            visible: true,
            severity: 'success',
            resolution: compatibleResolution,
            fingerprint: 'fp-2',
            onDismiss: () => {}
          }
        })
      )
    );
    const singlePD = dom.window.document.querySelector<HTMLElement>(
      '[data-testid="deployment-evaluation-panel"]'
    )!;
    assert.equal(singlePD.getAttribute('data-merged'), 'false');
    assert.equal(singlePD.getAttribute('data-severity'), 'success');
    assert.equal(singlePD.style.background, 'var(--ant-color-success-bg)');

    await act(async () =>
      root.render(
        createElement(DeploymentEvaluationPanel, {
          pdEvaluation: {
            visible: true,
            severity: 'success',
            resolution: compatibleResolution,
            fingerprint: 'fp-2',
            onDismiss: () => {}
          },
          warningStatus: {
            show: true,
            type: 'success',
            title: 'Resource Estimation',
            message: 'The group needs approximately 115.2 GiB VRAM.'
          }
        })
      )
    );
    const mergedSuccess = dom.window.document.querySelector<HTMLElement>(
      '[data-testid="deployment-evaluation-panel"]'
    )!;
    assert.equal(mergedSuccess.getAttribute('data-merged'), 'true');
    assert.equal(mergedSuccess.style.background, 'var(--ant-color-success-bg)');
    assert.match(mergedSuccess.style.border, /--ant-color-success-border/);
    assert.match(mergedSuccess.textContent || '', /Resource Estimation/);

    // Resource loading must not replace the PD warning tint.
    await act(async () =>
      root.render(
        createElement(DeploymentEvaluationPanel, {
          pdEvaluation: {
            visible: true,
            severity: 'warning',
            failed: true,
            onRetry,
            onDismiss: () => {}
          },
          warningStatus: {
            show: true,
            type: 'transition',
            message: 'models.form.evaluating'
          },
          onCloseWarning: () => {}
        })
      )
    );
    const mergedLoading = dom.window.document.querySelector<HTMLElement>(
      '[data-testid="deployment-evaluation-panel"]'
    )!;
    assert.equal(mergedLoading.getAttribute('data-merged'), 'true');
    assert.equal(mergedLoading.getAttribute('data-severity'), 'warning');
    assert.equal(mergedLoading.style.background, 'var(--ant-color-warning-bg)');
    assert.match(mergedLoading.textContent || '', /models\.form\.evaluating/);
    const retryButton = [...mergedLoading.querySelectorAll('button')].find(
      (btn) => btn.textContent?.includes('common.button.retry')
    )!;
    await act(async () => retryButton.click());
    assert.equal(onRetry.mock.callCount(), 1);
  } finally {
    await act(async () => root.unmount());
  }
});

test('single resource section renders safe http/https links with target="_blank" and rel="noopener noreferrer"', () => {
  const html = renderToStaticMarkup(
    createElement(DeploymentEvaluationPanel, {
      warningStatus: {
        show: true,
        type: 'danger',
        isHtml: true,
        message:
          'Check <a href="https://example.com/docs?a=1">docs</a> and <A href="http://example.org/guide" target="_self">guide</A>.'
      },
      onCloseWarning: () => {}
    })
  );
  const { window } = new JSDOM(html);
  const panel = window.document.querySelector<HTMLElement>(
    '[data-testid="deployment-evaluation-panel"]'
  )!;
  assert.equal(panel.getAttribute('data-merged'), 'false');
  assert.equal(panel.getAttribute('data-severity'), 'error');
  const links = [...panel.querySelectorAll('a')];
  assert.equal(links.length, 2);
  assert.equal(links[0].getAttribute('href'), 'https://example.com/docs?a=1');
  assert.equal(links[0].getAttribute('target'), '_blank');
  assert.equal(links[0].getAttribute('rel'), 'noopener noreferrer');
  assert.equal(links[0].textContent, 'docs');
  assert.equal(links[1].getAttribute('href'), 'http://example.org/guide');
  assert.equal(links[1].getAttribute('target'), '_blank');
  assert.equal(links[1].getAttribute('rel'), 'noopener noreferrer');
  assert.equal(links[1].textContent, 'guide');
  assert.equal(
    panel.querySelectorAll('button[aria-label="common.button.close"]').length,
    0
  );
  window.close();
});

test('renders plain messages without links and neutralizes XSS payloads as plain text', () => {
  const payloads = [
    'Plain text resource warning without any markup.',
    '<a href="javascript:alert(1)">click me</a>',
    '<img src=x onerror=alert(1)>',
    'Safe <a href="https://example.com">link</a> then <img src=x onerror=alert(1)>',
    '<a href="data:text/html,<script>alert(1)</script>">data link</a>'
  ];
  const html = renderToStaticMarkup(
    createElement(DeploymentEvaluationPanel, {
      warningStatus: {
        show: true,
        type: 'warning',
        message: payloads
      }
    })
  );
  const { window } = new JSDOM(html);
  const panel = window.document.querySelector<HTMLElement>(
    '[data-testid="deployment-evaluation-panel"]'
  )!;
  assert.equal(panel.querySelectorAll('img').length, 0);
  assert.equal(panel.querySelectorAll('script').length, 0);
  const links = [...panel.querySelectorAll('a')];
  assert.equal(links.length, 0);
  assert.ok(panel.textContent?.includes(payloads[3]));
  assert.match(panel.textContent || '', /Plain text resource warning/);
  assert.match(
    panel.textContent || '',
    /<a href="javascript:alert\(1\)">click me<\/a>/
  );
  assert.match(panel.textContent || '', /<img src=x onerror=alert\(1\)>/);
  window.close();

  // Even if isHtml is set, raw HTML/script is never injected via dangerouslySetInnerHTML.
  const htmlFlagMarkup = renderToStaticMarkup(
    createElement(DeploymentEvaluationPanel, {
      warningStatus: {
        show: true,
        type: 'warning',
        isHtml: true,
        message: '<img src=x onerror=alert(1)>'
      }
    })
  );
  const dom2 = new JSDOM(htmlFlagMarkup);
  assert.equal(dom2.window.document.querySelectorAll('img').length, 0);
  assert.match(
    dom2.window.document.body.textContent || '',
    /<img src=x onerror=alert\(1\)>/
  );
  dom2.window.close();
});
