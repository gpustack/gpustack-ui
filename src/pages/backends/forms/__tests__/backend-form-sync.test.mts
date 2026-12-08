import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement, createRef } from 'react';

function isPlainObject(value: unknown): value is Record<string, any> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype
  );
}

// Mirrors @rc-component/util's merge used by AntD Form.setFieldsValue:
// plain objects are deep-merged (so omitted keys survive), while primitives,
// arrays, null, and undefined replace the target value.
function antdMerge(
  target: Record<string, any>,
  source: Record<string, any>
): Record<string, any> {
  const next: Record<string, any> = { ...target };
  for (const [key, value] of Object.entries(source)) {
    if (isPlainObject(next[key]) && isPlainObject(value)) {
      next[key] = antdMerge(next[key], value);
    } else {
      next[key] = value;
    }
  }
  return next;
}

let store: Record<string, any> = {};
let latestOnFinish: ((values: any) => void) | undefined;

const formInstance = {
  setFieldsValue: (values: Record<string, any>) => {
    if (values) {
      store = antdMerge(store, values);
    }
  },
  setFieldValue: (name: string, value: any) => {
    store = { ...store, [name]: value };
  },
  getFieldsValue: () => ({ ...store }),
  getFieldValue: (name: string) => store[name],
  resetFields: () => {
    store = {};
  },
  submit: () => {
    latestOnFinish?.({ ...store });
  },
  validateFields: async () => ({ ...store })
};

mock.module('antd', {
  namedExports: {
    Form: Object.assign(
      ({ children, initialValues, onFinish }: any) => {
        latestOnFinish = onFinish;
        if (initialValues && Object.keys(store).length === 0) {
          store = antdMerge(store, initialValues);
        }
        return createElement('form', null, children);
      },
      {
        useForm: () => [formInstance],
        useWatch: (name: string) => store[name]
      }
    )
  }
});

const moduleMock = (path: string, exports: any) =>
  mock.module(new URL(path, import.meta.url).href, exports);

moduleMock('../../config/index.ts', {
  namedExports: {
    BackendSourceValueMap: {
      CUSTOM: 'custom',
      BUILTIN: 'built_in',
      COMMUNITY: 'community'
    }
  }
});

moduleMock('../basic.tsx', {
  defaultExport: () => createElement('div', { 'data-basic': 'true' })
});

moduleMock('../versions-config.tsx', {
  defaultExport: () => createElement('div', { 'data-versions': 'true' })
});

const dom = new JSDOM('<!doctype html><div id="root"></div>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true }
});
after(() => dom.window.close());

const { createRoot } = await import('react-dom/client');
const { default: BackendForm } = await import('../index.tsx');

test('BackendForm replaces default_env without resurrecting deleted keys on YAML -> Form sync and submit', async (t) => {
  store = {};
  const submitted: any[] = [];
  const formRef = createRef<any>();
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await act(async () => root.unmount());
  });

  const initialData: any = {
    id: 1,
    backend_name: 'vllm',
    backend_source: 'custom',
    default_env: { A: '1', B: '2' },
    version_configs: [
      { version_no: 'v1', image_name: 'img:v1', custom_framework: 'cuda' }
    ]
  };

  await act(async () => {
    root.render(
      createElement(BackendForm, {
        action: 'edit',
        currentData: initialData,
        onFinish: (values: any) => submitted.push(values),
        ref: formRef
      })
    );
  });

  assert.deepEqual(formRef.current.getFieldsValue().default_env, {
    A: '1',
    B: '2'
  });

  // Delete single key B while keeping A (as happens on YAML -> Form sync)
  const afterSingleDelete = {
    ...initialData,
    default_env: { A: '1' }
  };
  await act(async () => {
    formRef.current.setFieldsValue(afterSingleDelete);
    root.render(
      createElement(BackendForm, {
        action: 'edit',
        currentData: afterSingleDelete,
        onFinish: (values: any) => submitted.push(values),
        ref: formRef
      })
    );
  });

  assert.deepEqual(formRef.current.getFieldsValue().default_env, { A: '1' });
  assert.equal('B' in formRef.current.getFieldsValue().default_env, false);

  await act(async () => {
    formRef.current.submit();
  });
  assert.equal(submitted.length, 1);
  assert.deepEqual(submitted[0].default_env, { A: '1' });

  // Delete all keys via empty object {}
  const afterEmptyObject = {
    ...initialData,
    default_env: {}
  };
  await act(async () => {
    formRef.current.setFieldsValue(afterEmptyObject);
    root.render(
      createElement(BackendForm, {
        action: 'edit',
        currentData: afterEmptyObject,
        onFinish: (values: any) => submitted.push(values),
        ref: formRef
      })
    );
  });
  assert.deepEqual(formRef.current.getFieldsValue().default_env, {});

  // Restore keys, then delete default_env completely (undefined)
  await act(async () => {
    formRef.current.setFieldsValue({ default_env: { A: '1', B: '2' } });
  });
  assert.deepEqual(formRef.current.getFieldsValue().default_env, {
    A: '1',
    B: '2'
  });

  const afterUndefined = {
    ...initialData,
    default_env: undefined
  };
  await act(async () => {
    formRef.current.setFieldsValue(afterUndefined);
    root.render(
      createElement(BackendForm, {
        action: 'edit',
        currentData: afterUndefined,
        onFinish: (values: any) => submitted.push(values),
        ref: formRef
      })
    );
  });
  assert.equal(formRef.current.getFieldsValue().default_env, undefined);

  // Partial setFieldsValue without default_env preserves existing default_env
  await act(async () => {
    formRef.current.setFieldsValue({ default_env: { KEEP: 'yes' } });
    formRef.current.setFieldsValue({ description: 'updated' });
  });
  assert.deepEqual(formRef.current.getFieldsValue().default_env, {
    KEEP: 'yes'
  });
  assert.equal(formRef.current.getFieldsValue().description, 'updated');
});
