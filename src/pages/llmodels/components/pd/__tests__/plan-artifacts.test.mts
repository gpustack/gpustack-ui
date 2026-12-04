import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PDPlanSummary } from '../../../config/types';

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: { id: string }) => id })
  }
});
const PDPlanArtifacts = (await import('../plan-artifacts.tsx')).default;

test('plan artifact summaries show pinned identities and preserve missing history', () => {
  const summary = renderToStaticMarkup(
    createElement(PDPlanArtifacts, {
      title: 'Stored revision',
      plan: {
        mode: 'vllm-nixl',
        topology: 'pd',
        recipe_revision: 2,
        router: 'vLLM Router',
        roles: {
          router: {
            backend: 'vLLM Router',
            backend_version: '0.1.17',
            image_name: 'registry.example/router:0.1.17',
            image_source: 'standalone',
            manifest_digest: 'sha256:67f3',
            platform: 'linux/arm64'
          }
        }
      }
    })
  );
  assert.match(summary, /Stored revision/);
  assert.match(summary, /registry\.example\/router:0\.1\.17/);
  assert.match(summary, /sha256:67f3/);
  assert.match(summary, /linux\/arm64/);
  const missing = renderToStaticMarkup(
    createElement(PDPlanArtifacts, { title: 'Stored revision' })
  );
  assert.match(missing, /models\.revisions\.pd\.noRecordedPlan/);
});

test('plan artifact summaries distinguish enabled, explicitly empty and unavailable features', () => {
  const plan: PDPlanSummary = {
    mode: 'vllm-nixl',
    topology: 'pd',
    recipe_revision: 2,
    router: 'vLLM Router',
    roles: {}
  };
  const render = (plan: PDPlanSummary) =>
    renderToStaticMarkup(
      createElement(PDPlanArtifacts, { title: 'Running plan', plan })
    );
  const enabled = render({
    ...plan,
    features: ['kv_event_routing', 'future_feature']
  });
  assert.match(enabled, /models\.revisions\.pd\.features/);
  assert.match(enabled, /models\.form\.pd\.preview\.kvEvents/);
  assert.match(enabled, /future_feature/);
  assert.doesNotMatch(enabled, /common\.options\.none/);

  const empty = render({ ...plan, features: [] });
  assert.match(empty, /models\.revisions\.pd\.features/);
  assert.match(empty, /common\.options\.none/);
  for (const older of [render(plan), render({ ...plan, features: null })]) {
    assert.doesNotMatch(
      older,
      /models\.revisions\.pd\.features|common\.options\.none/
    );
  }
});
