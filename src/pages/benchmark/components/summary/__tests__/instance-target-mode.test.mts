import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const element = ({ children }: any) => createElement('span', null, children);
mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: ({ id }: any, values?: any) =>
        values?.route ? `${id} ${values.route}` : id
    })
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: { AutoTooltip: element, TextAttribute: element }
});
mock.module('antd', {
  namedExports: {
    Descriptions: ({ items }: any) =>
      createElement(
        'dl',
        null,
        items.map(({ key, label, children }: any) =>
          createElement(
            'div',
            { key },
            createElement('dt', null, label),
            createElement('dd', null, children)
          )
        )
      ),
    Flex: element,
    Tag: element
  }
});
mock.module(
  new URL('../../../../llmodels/components/pd/role-status.ts', import.meta.url)
    .href,
  { namedExports: { roleLabel: (_intl: unknown, role: string) => role } }
);
mock.module(new URL('../deployment-members.tsx', import.meta.url).href, {
  defaultExport: () => null
});

const { default: DetailContext } =
  await import('../../../config/detail-context.ts');
const { default: Instance } = await import('../instance.tsx');

const render = (targetMode: string, role?: string, routeName?: string) =>
  renderToStaticMarkup(
    createElement(
      DetailContext.Provider,
      {
        value: {
          detailData: {
            target_mode: targetMode,
            model_instance_name: 'measured-endpoint',
            snapshot: {
              route_name: routeName,
              instances: {
                router: { name: 'measured-endpoint', role }
              }
            }
          },
          id: 12,
          profilesOptions: []
        } as any
      },
      createElement(Instance)
    )
  );

test('a direct Router benchmark names the Router as its target type', () => {
  assert.match(
    render('model_instance', 'router'),
    /benchmark\.detail\.targetMode\.router/
  );
});

test('ordinary instances and route benchmarks retain their own target labels', () => {
  assert.match(
    render('model_instance'),
    /benchmark\.form\.targetMode\.instance/
  );
  assert.match(
    render('route', 'router', 'measured-route'),
    /benchmark\.detail\.targetMode\.route measured-route/
  );
  assert.match(render('route', 'router'), /benchmark\.form\.targetMode\.route/);
});
