import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatYamlSyntaxError,
  parseStrictYamlMapping,
  sanitizeYamlErrorReason,
  YamlParseError
} from '../yaml';

test('parseStrictYamlMapping parses valid YAML mappings', () => {
  const result = parseStrictYamlMapping('a: 1\nb:\n  c: hello\n');
  assert.deepEqual(result, { a: 1, b: { c: 'hello' } });
});

test('parseStrictYamlMapping rejects syntax errors with reason, 1-based line and column, and no source snippet', () => {
  const cases = [
    {
      name: 'unclosed double quote',
      yaml: 'secret: super-secret-value\nSAMPLE: "QAYPOST0ZZ'
    },
    {
      name: 'unclosed array',
      yaml: 'secret: super-secret-value\ndefault_backend_param: ['
    },
    {
      name: 'wrong indentation',
      yaml: 'secret: super-secret-value\n worker_port: 10161'
    },
    {
      name: 'tab indentation',
      yaml: 'secret: super-secret-value\n\tworker_port: 10161'
    }
  ];

  for (const { name, yaml } of cases) {
    assert.throws(
      () => parseStrictYamlMapping(yaml, { allowEmpty: false }),
      (error: unknown) => {
        assert.ok(error instanceof YamlParseError, name);
        assert.equal(error.code, 'syntax', name);
        assert.match(error.message, /line \d+, column \d+/, name);
        // Must not embed raw YAML lines or secrets from error.message snippet
        assert.equal(error.message.includes('super-secret-value'), false, name);
        assert.equal(error.message.includes('\n'), false, name);
        return true;
      }
    );
  }
});

test('parseStrictYamlMapping preserves accurate line numbers for untrimmed leading newlines', () => {
  const yaml = '\n\n\na: 1\n b: 2';
  assert.throws(
    () => parseStrictYamlMapping(yaml, { allowEmpty: false }),
    (error: unknown) => {
      assert.ok(error instanceof YamlParseError);
      assert.equal(error.code, 'syntax');
      // Line 5 (1-based) is ` b: 2`, not shifted to line 2 by trimming
      assert.match(error.message, /line 5, column \d+/);
      return true;
    }
  );
});

test('parseStrictYamlMapping strips alias and tag names from syntax error reasons', () => {
  const cases = [
    { yaml: 'token: *secret_alias_value', secret: 'secret_alias_value' },
    { yaml: 'token: !secret_custom_tag 123', secret: 'secret_custom_tag' },
    { yaml: 'token: !!secret_std_tag 123', secret: 'secret_std_tag' },
    { yaml: 'token: !secret_handle!val 123', secret: 'secret_handle' }
  ];

  for (const { yaml, secret } of cases) {
    assert.throws(
      () => parseStrictYamlMapping(yaml, { allowEmpty: false }),
      (error: unknown) => {
        assert.ok(error instanceof YamlParseError);
        assert.equal(error.code, 'syntax');
        assert.equal(
          error.message.includes(secret),
          false,
          `Error message leaked "${secret}": ${error.message}`
        );
        assert.match(error.message, /line 1, column \d+/);
        return true;
      }
    );
  }
});

test('sanitizeYamlErrorReason redacts all dynamic js-yaml alias and tag templates', () => {
  assert.equal(
    sanitizeYamlErrorReason('unidentified alias "top_secret"'),
    'unidentified alias'
  );
  assert.equal(
    sanitizeYamlErrorReason('unknown tag <!secret_tag>'.replace('<!', '!<!')),
    'unknown tag'
  );
  assert.equal(
    sanitizeYamlErrorReason(
      'cannot resolve a node with !<!secret> explicit tag'
    ),
    'cannot resolve a node with explicit tag'
  );
  assert.equal(
    sanitizeYamlErrorReason(
      'unacceptable node kind for !<!secret> tag; it should be "scalar", not "mapping"'
    ),
    'unacceptable node kind for tag; it should be "scalar", not "mapping"'
  );
  assert.equal(
    sanitizeYamlErrorReason('undeclared tag handle "!secret!"'),
    'undeclared tag handle'
  );
  assert.equal(
    sanitizeYamlErrorReason('tag prefix is malformed: %ZZsecret'),
    'tag prefix is malformed'
  );
  assert.equal(
    sanitizeYamlErrorReason('tag name is malformed: !secret'),
    'tag name is malformed'
  );
});

test('formatYamlSyntaxError falls back safely for non-YAMLException errors', () => {
  assert.equal(
    formatYamlSyntaxError(new Error('raw secret line')),
    'invalid YAML syntax'
  );
});

test('parseStrictYamlMapping rejects non-mapping documents regardless of allowEmpty', () => {
  for (const allowEmpty of [false, true]) {
    for (const input of [
      'just a plain string',
      '- item1\n- item2',
      '42',
      'null',
      '~'
    ]) {
      assert.throws(
        () => parseStrictYamlMapping(input, { allowEmpty }),
        (error: unknown) => {
          assert.ok(error instanceof YamlParseError);
          assert.equal(error.code, 'notMapping');
          return true;
        }
      );
    }
  }
});

test('parseStrictYamlMapping enforces allowEmpty for empty and comment-only documents', () => {
  for (const emptyInput of ['', '   \n\t  ', '# only a comment\n']) {
    assert.deepEqual(
      parseStrictYamlMapping(emptyInput, { allowEmpty: true }),
      {}
    );
    assert.throws(
      () => parseStrictYamlMapping(emptyInput, { allowEmpty: false }),
      (error: unknown) => {
        assert.ok(error instanceof YamlParseError);
        assert.equal(error.code, 'empty');
        return true;
      }
    );
  }

  assert.throws(
    () => parseStrictYamlMapping('{}', { allowEmpty: false }),
    (error: unknown) => {
      assert.ok(error instanceof YamlParseError);
      assert.equal(error.code, 'empty');
      return true;
    }
  );
  assert.deepEqual(parseStrictYamlMapping('{}', { allowEmpty: true }), {});
});
