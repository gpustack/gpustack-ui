import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { FormData } from '../../config/types';

let values: FormData;
const form = { setFieldValue: mock.fn() };
const box = ({ children }: any) => createElement('div', null, children);
mock.module('@umijs/max', {
  namedExports: { useIntl: () => ({ formatMessage: ({ id }: any) => id }) }
});
mock.module('antd', {
  namedExports: {
    Collapse: ({ items }: any) =>
      createElement(
        'div',
        null,
        items.map(({ key, label, children }: any) =>
          createElement('div', { key }, label, children)
        )
      ),
    Flex: box,
    Form: {
      useFormInstance: () => form,
      useWatch: (selector: (data: FormData) => unknown) => selector(values)
    },
    Typography: { Text: box }
  }
});

const { default: VersionInheritancePreview } =
  await import('../version-inheritance-preview.tsx');

test('previews effective defaults without exposing environment values or modifying the form', () => {
  values = {
    backend_name: 'custom-backend',
    default_entrypoint: '/usr/local/bin/default',
    default_run_command: '--serve',
    health_check_path: '/live',
    default_backend_param: ['--first', '--second'],
    default_env: { DEVICE: 'do-not-print-a', AUTH_TOKEN: 'do-not-print-b' },
    version_configs: [
      { env: { DEVICE: 'explicit-override' }, is_default: false }
    ]
  };

  const result = renderToStaticMarkup(
    createElement(VersionInheritancePreview, { index: 0 })
  );
  assert.match(result, /\/usr\/local\/bin\/default/);
  assert.match(result, /--serve/);
  assert.match(result, /\/live/);
  assert.match(result, /--first/);
  assert.match(result, /--second/);
  assert.match(result, /AUTH_TOKEN/);
  assert.doesNotMatch(result, /DEVICE|do-not-print|explicit-override/);

  values.version_configs![0].default_backend_param = [];
  values.version_configs![0].health_check_path = '/explicit';
  values.version_configs![0].entrypoint = '/custom/bin';
  values.version_configs![0].run_command = '';
  const overridden = renderToStaticMarkup(
    createElement(VersionInheritancePreview, { index: 0 })
  );
  assert.doesNotMatch(overridden, /--first|--second|\/live|\/explicit/);
  assert.doesNotMatch(overridden, /\/usr\/local\/bin\/default|\/custom\/bin/);
  assert.match(overridden, /--serve/);
  assert.equal(form.setFieldValue.mock.callCount(), 0);
});
