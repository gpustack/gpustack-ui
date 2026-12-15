import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matchFilePath } from '../match-file-path';

test('matches exact single-file paths in root and subdirectories', () => {
  assert.equal(
    matchFilePath('qwen2.5-7b-q4_k_m.gguf', 'qwen2.5-7b-q4_k_m.gguf'),
    true
  );
  assert.equal(matchFilePath('Q4_K_M/model.gguf', 'Q4_K_M/model.gguf'), true);
  assert.equal(
    matchFilePath('qwen2.5-7b-q4_k_m.gguf', 'qwen2.5-7b-q8_0.gguf'),
    false
  );
});

test('matches sharded GGUF filename wildcards', () => {
  assert.equal(
    matchFilePath(
      'DeepSeek-R1-Q4_K_M-00001-of-00009.gguf',
      'DeepSeek-R1-Q4_K_M-*.gguf'
    ),
    true
  );
  assert.equal(
    matchFilePath(
      'Q4_K_M/DeepSeek-R1-Q4_K_M-00001-of-00009.gguf',
      'Q4_K_M/DeepSeek-R1-Q4_K_M-*.gguf'
    ),
    true
  );
  assert.equal(
    matchFilePath(
      'DeepSeek-R1-Q8_0-00001-of-00009.gguf',
      'DeepSeek-R1-Q4_K_M-*.gguf'
    ),
    false
  );
  assert.equal(
    matchFilePath(
      'DeepSeek-R1-Q4_K_M-00001-of-00009.bin',
      'DeepSeek-R1-Q4_K_M-*.gguf'
    ),
    false
  );
});

test('respects path separators for * and spans directories with **', () => {
  assert.equal(matchFilePath('a/b.gguf', '*.gguf'), false);
  assert.equal(
    matchFilePath('Q4_K_M/sub/model-00001.gguf', 'Q4_K_M/model-*.gguf'),
    false
  );
  assert.equal(matchFilePath('a/', 'a/*'), false);
  assert.equal(matchFilePath('a/b.gguf', '**/*.gguf'), true);
  assert.equal(matchFilePath('b.gguf', '**/*.gguf'), true);
  assert.equal(
    matchFilePath('Q4_K_M/sub/part-01.gguf', 'Q4_K_M/**/*.gguf'),
    true
  );
  assert.equal(matchFilePath('a/b/x/b/c', '**/b/c'), true);
});

test('matches single non-separator characters with ?', () => {
  assert.equal(matchFilePath('model-1.gguf', 'model-?.gguf'), true);
  assert.equal(matchFilePath('model-12.gguf', 'model-?.gguf'), false);
  assert.equal(matchFilePath('model-/.gguf', 'model-?.gguf'), false);
});

test('treats regex and extglob metacharacters literally', () => {
  assert.equal(
    matchFilePath(
      'model-v1.5+(fp16)[1]-00001.gguf',
      'model-v1.5+(fp16)[1]-*.gguf'
    ),
    true
  );
  assert.equal(matchFilePath('model-v1X5.gguf', 'model-v1.5.gguf'), false);
});

test('handles empty values and pathological wildcard patterns without backtracking', () => {
  assert.equal(matchFilePath('', ''), true);
  assert.equal(matchFilePath('a.gguf', ''), false);
  assert.equal(matchFilePath('', '*'), false);
  assert.equal(matchFilePath(`${'a'.repeat(500)}b`, '*a*a*a*a*a*a*a*c'), false);
});
