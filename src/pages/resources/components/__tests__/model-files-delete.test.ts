import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildBatchDeleteCheckConfig,
  buildSingleDeleteCheckConfig,
  resolveDeleteCleanup,
  supportsDiskCleanup
} from '../model-files-delete';

test('supportsDiskCleanup disables cleanup for local_path and custom local_dir', () => {
  assert.equal(
    supportsDiskCleanup({ source: 'huggingface', local_dir: '' }),
    true
  );
  assert.equal(
    supportsDiskCleanup({ source: 'model_scope', local_dir: '   ' }),
    true
  );
  assert.equal(
    supportsDiskCleanup({ source: 'local_path', local_dir: '' }),
    false
  );
  assert.equal(
    supportsDiskCleanup({ source: 'huggingface', local_dir: '/mnt/models' }),
    false
  );
  assert.equal(
    supportsDiskCleanup({ source: 'model_scope', local_dir: '/data/ms' }),
    false
  );
  assert.equal(supportsDiskCleanup(undefined), false);
});

test('buildSingleDeleteCheckConfig disables checkbox with tooltip for external paths', () => {
  assert.deepEqual(
    buildSingleDeleteCheckConfig({ source: 'huggingface', local_dir: '' }),
    {
      checkText: 'resources.modelfiles.delete.tips',
      defautlChecked: true
    }
  );
  assert.deepEqual(
    buildSingleDeleteCheckConfig({ source: 'local_path', local_dir: '' }),
    {
      checkText: 'resources.modelfiles.delete.tips',
      defautlChecked: false,
      disabled: true,
      tooltip: 'resources.modelfiles.delete.disabled.tips'
    }
  );
  assert.deepEqual(
    buildSingleDeleteCheckConfig({
      source: 'huggingface',
      local_dir: '/mnt/models'
    }),
    {
      checkText: 'resources.modelfiles.delete.tips',
      defautlChecked: false,
      disabled: true,
      tooltip: 'resources.modelfiles.delete.disabled.tips'
    }
  );
});

test('buildBatchDeleteCheckConfig handles managed-only, external-only, and mixed selections', () => {
  const managed = { source: 'huggingface', local_dir: '' };
  const localPath = { source: 'local_path', local_dir: '' };
  const customDir = { source: 'model_scope', local_dir: '/mnt/models' };

  assert.deepEqual(buildBatchDeleteCheckConfig([managed]), {
    checkText: 'resources.modelfiles.delete.tips',
    defautlChecked: false
  });
  assert.deepEqual(buildBatchDeleteCheckConfig([localPath, customDir]), {
    checkText: 'resources.modelfiles.delete.tips',
    defautlChecked: false,
    disabled: true,
    tooltip: 'resources.modelfiles.delete.disabled.tips'
  });
  assert.deepEqual(buildBatchDeleteCheckConfig([managed, localPath]), {
    checkText: 'resources.modelfiles.delete.tips',
    defautlChecked: false,
    tooltip: 'resources.modelfiles.delete.mixed.tips'
  });
});

test('resolveDeleteCleanup forces cleanup=false for external paths even when checked', () => {
  assert.equal(
    resolveDeleteCleanup({ source: 'huggingface', local_dir: '' }, true),
    true
  );
  assert.equal(
    resolveDeleteCleanup({ source: 'huggingface', local_dir: '' }, false),
    false
  );
  assert.equal(
    resolveDeleteCleanup({ source: 'local_path', local_dir: '' }, true),
    false
  );
  assert.equal(
    resolveDeleteCleanup(
      { source: 'huggingface', local_dir: '/mnt/models' },
      true
    ),
    false
  );
  assert.equal(resolveDeleteCleanup(undefined, true), false);
});
