import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PDPlanSummary } from '../../../config/types';

mock.module('@gpustack/core-ui', {
  namedExports: {
    ThemeTag: ({ children, color }: any) =>
      createElement('span', { 'data-theme-tag': color || 'default' }, children)
  }
});
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: (
        { id }: { id: string },
        values?: Record<string, unknown>
      ) => (values ? `${id}:${Object.values(values).join(',')}` : id)
    })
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
  assert.match(summary, /models\.form\.roles\.router/);
  assert.match(summary, /models\.form\.pd\.imageSource\.standalone/);
  assert.match(summary, /data-theme-tag="default"/);
  assert.match(summary, /registry\.example\/router:0\.1\.17/);
  assert.match(summary, /sha256:67f3/);
  assert.doesNotMatch(summary, /linux\/arm64/);
  const grid = renderToStaticMarkup(
    createElement(PDPlanArtifacts, {
      title: 'Running plan v1',
      layout: 'grid',
      plan: {
        mode: 'vllm-nixl',
        topology: 'epd',
        router: 'vLLM Router',
        roles: {
          'kv-conductor': {
            backend: 'KV Conductor',
            backend_version: '0.1.0',
            image_name: 'gpustack/kv-conductor:0.1.0',
            image_source: 'motor_catalog'
          },
          router: {
            backend: 'vLLM Router',
            backend_version: '0.1.17',
            image_name: 'vllm/vllm-router:v0.1.17',
            image_source: 'role_catalog',
            platform: 'linux/amd64'
          },
          encoder: {
            backend: 'vLLM',
            backend_version: '0.34.0',
            image_name: 'gpustack/runner:cuda13.0-vllm0.34.0',
            image_source: 'runner',
            platform: 'linux/amd64'
          }
        }
      }
    })
  );
  assert.match(grid, /data-pd-plan-layout="grid"/);
  assert.match(grid, /data-theme-tag="processing"/);
  assert.doesNotMatch(grid, /linux\/amd64/);
  const gridBody = grid.slice(grid.indexOf('data-pd-plan-layout="grid"'));
  assert.ok(
    gridBody.indexOf('models.form.roles.encoder') <
      gridBody.indexOf('models.form.roles.router')
  );
  assert.ok(
    gridBody.indexOf('models.form.roles.router') <
      gridBody.indexOf('models.form.roles.kvConductor')
  );
  assert.match(gridBody, /models\.form\.pd\.imageSource\.runner/);
  assert.match(gridBody, /models\.form\.pd\.imageSource\.roleCatalog/);
  assert.match(gridBody, /models\.form\.pd\.imageSource\.motorCatalog/);
  const missing = renderToStaticMarkup(
    createElement(PDPlanArtifacts, { title: 'Stored revision' })
  );
  assert.match(missing, /models\.revisions\.pd\.noRecordedPlan/);
});

test('plan artifact summaries distinguish enabled, explicitly empty and unavailable features', () => {
  const plan: PDPlanSummary = {
    mode: 'vllm-nixl',
    topology: 'pd',
    router: 'vLLM Router',
    roles: {}
  };
  const render = (plan: PDPlanSummary) =>
    renderToStaticMarkup(
      createElement(PDPlanArtifacts, { title: 'Running plan', plan })
    );
  const enabled = render({
    ...plan,
    features: ['kv_event_routing', 'hybrid_fallback', 'future_feature']
  });
  assert.match(enabled, /models\.revisions\.pd\.features/);
  assert.match(enabled, /models\.form\.pd\.preview\.kvEvents/);
  assert.match(enabled, /models\.form\.pd\.preview\.hybridFallback/);
  assert.match(enabled, /future_feature/);
  assert.doesNotMatch(enabled, /common\.options\.none|hybrid_fallback/);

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
