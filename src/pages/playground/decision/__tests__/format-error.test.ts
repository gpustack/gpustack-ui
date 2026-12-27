import assert from 'node:assert/strict';
import test from 'node:test';
import { formatDecisionError } from '../format-error';

const mockFormatMessage = (
  { id }: { id: string },
  values?: Record<string, string | number>
) => (values ? `${id}:${JSON.stringify(values)}` : id);

test('maps vLLM extra_forbidden Python-dict error on body.assets to friendly image message', () => {
  const hugeBase64 = 'A'.repeat(200);
  const err = {
    response: {
      status: 400,
      data: {
        error: {
          message: `1 validation error:\n  {'type': 'extra_forbidden', 'loc': ('body', 'assets'), 'msg': 'Extra inputs are not permitted', 'input': {'img-1': {'type': 'image', 'format': 'png', 'data_base64': '${hugeBase64}'}}}`,
          type: 'Bad Request',
          param: 'body.assets',
          code: 400
        }
      }
    }
  };

  const result = formatDecisionError(err, {
    withImages: true,
    sentFields: { assets: true, images: true },
    formatMessage: mockFormatMessage
  });

  assert.equal(
    result,
    'playground.decision.error.incompatibleImageParam:{"field":"assets"}'
  );
});

test('maps TypeSafe api_usage_error rejecting images to friendly image message', () => {
  const err = {
    response: {
      status: 400,
      data: {
        error: {
          message: "Unknown field 'images' in request body",
          type: 'api_usage_error',
          code: 400
        }
      }
    }
  };

  const result = formatDecisionError(err, {
    withImages: true,
    sentFields: { assets: true, images: true },
    formatMessage: mockFormatMessage
  });

  assert.equal(
    result,
    'playground.decision.error.incompatibleImageParam:{"field":"images"}'
  );
});

test('maps FastAPI 422 detail array rejecting images to friendly image message', () => {
  const err = {
    response: {
      status: 422,
      data: {
        detail: [
          {
            type: 'extra_forbidden',
            loc: ['body', 'images'],
            msg: 'Extra inputs are not permitted',
            input: ['data:image/png;base64,AAAA']
          }
        ]
      }
    }
  };

  const result = formatDecisionError(err, {
    withImages: true,
    sentFields: { assets: true, images: true },
    formatMessage: mockFormatMessage
  });

  assert.equal(
    result,
    'playground.decision.error.incompatibleImageParam:{"field":"images"}'
  );
});

test('handles non-JSON plain text 400 rejecting body.assets without JSON.parse failures', () => {
  const err = {
    response: {
      status: 400,
      data: 'Bad Request: Extra inputs are not permitted (body.assets)'
    }
  };

  const result = formatDecisionError(err, {
    withImages: true,
    sentFields: { assets: true, images: false },
    formatMessage: mockFormatMessage
  });

  assert.equal(
    result,
    'playground.decision.error.incompatibleImageParam:{"field":"assets"}'
  );
});

test('falls back to generic image incompatibility message when both assets and images are rejected', () => {
  const err = {
    response: {
      status: 422,
      data: {
        detail: [
          {
            type: 'extra_forbidden',
            loc: ['body', 'assets'],
            msg: 'Extra inputs are not permitted'
          },
          {
            type: 'extra_forbidden',
            loc: ['body', 'images'],
            msg: 'Extra inputs are not permitted'
          }
        ]
      }
    }
  };

  const result = formatDecisionError(err, {
    withImages: true,
    sentFields: { assets: true, images: true },
    formatMessage: mockFormatMessage
  });

  assert.equal(result, 'playground.decision.error.incompatibleImageInput');
});

test('does not misclassify unreferenced asset api_usage_error as incompatible image format', () => {
  const err = {
    response: {
      status: 400,
      data: {
        error: {
          message: 'Asset img-1 in assets must be referenced in the request.',
          type: 'api_usage_error',
          code: 400
        }
      }
    }
  };

  const result = formatDecisionError(err, {
    withImages: true,
    sentFields: { assets: true, images: false },
    formatMessage: mockFormatMessage
  });

  assert.equal(
    result,
    'Asset img-1 in assets must be referenced in the request.'
  );
});

test('does not misclassify unreferenced-asset errors even when wording says assets are not permitted', () => {
  const err = {
    response: {
      status: 400,
      data: {
        error: {
          message: 'Unreferenced assets are not permitted in this request.',
          type: 'Bad Request',
          code: 400
        }
      }
    }
  };

  const result = formatDecisionError(err, {
    withImages: true,
    sentFields: { assets: true, images: false },
    formatMessage: mockFormatMessage
  });

  assert.equal(
    result,
    'Unreferenced assets are not permitted in this request.'
  );
});

test('formats non-image vLLM Pydantic validation errors without raw Python dict noise', () => {
  const err = {
    response: {
      status: 400,
      data: {
        error: {
          message:
            "2 validation errors:\n  {'type': 'missing', 'loc': ('body', 'questions', 'q1', 'criteria'), 'msg': 'Field required', 'input': {'type': 'choice'}}\n  {'type': 'string_type', 'loc': ('body', 'model'), 'msg': 'Input should be a valid string', 'input': None}",
          type: 'Bad Request',
          code: 400
        }
      }
    }
  };

  const result = formatDecisionError(err, {
    withImages: false,
    formatMessage: mockFormatMessage
  });

  assert.equal(
    result,
    'questions.q1.criteria: Field required; model: Input should be a valid string'
  );
});

test('formats inline Pydantic validation error using fallback param and escaped quotes', () => {
  const err = {
    response: {
      status: 400,
      data: {
        error: {
          message:
            "1 validation error: {'type': 'value_error', 'msg': 'Value doesn\\'t match schema', 'input': 123}",
          param: 'body.questions',
          type: 'Bad Request',
          code: 400
        }
      }
    }
  };

  const result = formatDecisionError(err, {
    withImages: false,
    formatMessage: mockFormatMessage
  });

  assert.equal(result, "questions: Value doesn't match schema");
});

test('parses loc tuples and lists containing closing brackets inside quoted keys', () => {
  const err = {
    response: {
      status: 400,
      data: {
        error: {
          message:
            "2 validation errors:\n  {'type': 'missing', 'loc': ('body', 'questions', 'q(1)', 'criteria'), 'msg': 'Field required', 'input': {}}\n  {'type': 'string_type', 'loc': ['body', 'questions', 'opt[0]', 'label'], 'msg': 'Input should be a valid string', 'input': 1}",
          type: 'Bad Request',
          code: 400
        }
      }
    }
  };

  const result = formatDecisionError(err, {
    withImages: false,
    formatMessage: mockFormatMessage
  });

  assert.equal(
    result,
    'questions.q(1).criteria: Field required; questions.opt[0].label: Input should be a valid string'
  );
});

test('formats non-image FastAPI detail arrays cleanly', () => {
  const err = {
    response: {
      status: 422,
      data: {
        detail: [
          {
            type: 'missing',
            loc: ['body', 'questions'],
            msg: 'Field required'
          }
        ]
      }
    }
  };

  const result = formatDecisionError(err, {
    withImages: false,
    formatMessage: mockFormatMessage
  });

  assert.equal(result, 'questions: Field required');
});

test('unwraps nested valid JSON strings inside error.message', () => {
  const err = {
    response: {
      status: 404,
      data: {
        error: {
          message: JSON.stringify({
            error: { message: 'Model not found' }
          })
        }
      }
    }
  };

  const result = formatDecisionError(err, {
    withImages: false,
    formatMessage: mockFormatMessage
  });

  assert.equal(result, 'Model not found');
});

test('preserves standard non-validation messages such as 501 verbatim', () => {
  const err = {
    response: {
      status: 501,
      data: {
        error: {
          code: 501,
          message: 'This model is not a decision model',
          type: 'not_supported_error'
        }
      }
    }
  };

  const result = formatDecisionError(err, {
    withImages: false,
    formatMessage: mockFormatMessage
  });

  assert.equal(result, 'This model is not a decision model');
});

test('omits long inline base64 payloads when falling back to raw non-JSON text', () => {
  const payload = 'B'.repeat(120);
  const err = {
    response: {
      status: 500,
      data: `Upstream failure processing data:image/png;base64,${payload} and 'data_base64': '${payload}'`
    }
  };

  const result = formatDecisionError(err, {
    withImages: true,
    sentFields: { assets: true, images: true },
    formatMessage: mockFormatMessage
  });

  assert.equal(
    result,
    "Upstream failure processing data:image/...;base64,<omitted> and 'data_base64': '<omitted>'"
  );
});
