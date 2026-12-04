import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type {
  PDDeploymentResolution,
  PDResolvedPlan,
  PDResolvedRole
} from '../../apis/pd-deployments';

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({ formatMessage: ({ id }: { id: string }) => id })
  }
});
const {
  default: PDPreviewResult,
  differingChecks,
  getStartupDetails,
  groupReasons
} = await import('../pd-preview-result.tsx');

test('startup details reflect recipe connectors and Router metadata when provided', () => {
  const previewPlan = {
    roles: { router: { command_source: 'backend_version' } },
    mode_spec: {
      kv_lease: { connector: 'nixl' },
      router: { membership_update: 'dynamic' },
      roles: {
        prefill: { connector: { kv_connector: 'NixlConnector' } },
        decode: { connector: { kv_connector: 'NixlConnector' } }
      }
    }
  } as unknown as PDResolvedPlan;
  assert.deepEqual(getStartupDetails(previewPlan), {
    connectors: 'NixlConnector',
    commandSource: 'backend_version',
    membership: 'dynamic'
  });
  assert.deepEqual(getStartupDetails({ roles: {} } as PDResolvedPlan), {
    connectors: undefined,
    commandSource: undefined,
    membership: undefined
  });
});

test('compatibility messages group affected roles and retain changed scope', () => {
  const fact = {
    code: 'image_identity_unconfirmed',
    message: 'No platform manifest digest is confirmed.'
  };
  const prefill = { ...fact, role: 'prefill' };
  const decode = { ...fact, role: 'decode' };
  const selected = groupReasons([prefill, decode, prefill]);
  assert.equal(selected.size, 1);
  assert.deepEqual(
    [...selected.values()][0].roles,
    new Set(['prefill', 'decode'])
  );
  assert.equal(
    differingChecks(groupReasons([decode, prefill]), selected).size,
    0
  );
  assert.equal(differingChecks(groupReasons([prefill]), selected).size, 1);
  assert.equal(
    differingChecks(groupReasons([{ ...prefill, setting: 'image' }]), selected)
      .size,
    1
  );
});

test('preview groups identical known runtimes while retaining all role labels', () => {
  const engine = {
    backend: 'vLLM',
    backend_version: '0.34.0',
    image_name: 'gpustack/runner:example',
    image_source: 'engine'
  } as PDResolvedRole;
  const router = {
    ...engine,
    backend: 'sgl-router',
    backend_version: '0.1.0'
  };
  const resolution = {
    status: 'needs_confirmation',
    can_commit: false,
    plan: {
      topology: 'epd',
      recipe_revision: 1,
      roles: {
        router,
        decode: engine,
        observer: { ...engine, backend: 'Observer', backend_version: null },
        'observer-backup': {
          ...engine,
          backend: 'Observer',
          backend_version: null
        },
        'other-version': { ...engine, backend_version: '0.35.0' },
        'other-backend': { ...engine, backend: 'SGLang' },
        kv_conductor: {
          ...engine,
          backend: 'KV Conductor',
          backend_version: '3.3.0'
        },
        prefill: engine,
        encoder: engine
      }
    },
    candidates: [],
    reasons: [
      {
        code: 'image_identity_unconfirmed',
        role: 'prefill',
        message: 'No platform manifest digest is confirmed.'
      },
      {
        code: 'router_bundle_unconfirmed',
        role: 'router',
        message: 'No Router entrypoint and CLI evidence is confirmed.'
      }
    ]
  } as unknown as PDDeploymentResolution;
  const html = renderToStaticMarkup(
    createElement(PDPreviewResult, {
      resolution,
      detailsOpen: false,
      onDetailsOpenChange: () => {}
    })
  );
  const { window } = new JSDOM(html);
  const summary = window.document.body.textContent!;
  assert.doesNotMatch(summary, /preview\.needs_confirmation/);
  assert.match(summary, /common\.button\.detail/);
  assert.doesNotMatch(summary, /manifest digest|entrypoint and CLI evidence/);
  const rows = window.document.querySelectorAll(
    'dl[aria-label="models.form.pd.preview.runtime"] > div'
  );
  assert.deepEqual(
    Array.from(rows, (row) => [
      row.querySelector('dt')?.textContent,
      row.querySelector('dd')?.textContent
    ]),
    [
      [
        'models.form.roles.encoder / models.form.roles.prefill / models.form.roles.decode',
        'vLLM 0.34.0'
      ],
      ['models.form.roles.router', 'SGLang Router 0.1.0'],
      ['models.form.roles.kvConductor', 'KV Conductor 3.3.0'],
      ['observer', 'Observer'],
      ['observer-backup', 'Observer'],
      ['other-version', 'vLLM 0.35.0'],
      ['other-backend', 'SGLang 0.34.0']
    ]
  );
  window.close();
});

test('configuration conflicts remain visible in the compact preview', () => {
  const html = renderToStaticMarkup(
    createElement(PDPreviewResult, {
      resolution: {
        status: 'mismatch',
        candidates: [],
        reasons: [
          { code: 'invalid_configuration', message: 'Choose another image.' }
        ]
      },
      detailsOpen: false,
      onDetailsOpenChange: () => {}
    })
  );
  const { window } = new JSDOM(html);
  const summary = window.document.body.textContent!;
  assert.match(summary, /preview\.mismatch/);
  assert.match(summary, /Choose another image\./);
  window.close();
});
