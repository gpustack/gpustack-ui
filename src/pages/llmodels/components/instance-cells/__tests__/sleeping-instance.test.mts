import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

let capturedStatusValue: any = null;
let capturedActionKeys: string[] = [];

mock.module('@gpustack/core-ui', {
  namedExports: {
    StatusTag: ({ statusValue }: any) => {
      capturedStatusValue = statusValue;
      return createElement(
        'span',
        { 'data-status': statusValue.status },
        statusValue.text
      );
    },
    DropdownButtons: ({ items }: any) => {
      capturedActionKeys = (items ?? []).map((item: any) => item.key);
      return createElement('div', {
        'data-actions': capturedActionKeys.join(',')
      });
    },
    IconFont: () => null
  }
});

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      formatMessage: ({ id }: { id: string }, values?: Record<string, any>) =>
        values?.level ? `${id}:${values.level}` : id
    })
  }
});

mock.module('antd', {
  namedExports: {
    Button: ({ children }: any) => createElement('button', null, children)
  }
});

mock.module('@ant-design/icons', {
  namedExports: {
    DeleteOutlined: () => null,
    DownloadOutlined: () => null,
    EditOutlined: () => null
  }
});

mock.module(
  new URL('../../../hooks/use-download-instance-logs.tsx', import.meta.url)
    .href,
  {
    defaultExport: () => ({ downloadLogs: () => {} })
  }
);

mock.module(
  new URL('../../../hooks/use-run-benchmark.ts', import.meta.url).href,
  {
    namedExports: {
      useBenchmarkTargetInstance: () => ({ runBenchmarkOnInstance: () => {} })
    }
  }
);

const { InstanceStatusMap, status } = await import('../../../config/index.ts');
const { getInstanceStatusMessage, getInstanceStatusText } =
  await import('../../../utils/instance-status.ts');
const { default: InstanceStatusTag } =
  await import('../instance-status-cell.tsx');
const { default: ActionsCell } = await import('../actions-cell.tsx');

test('sleeping instance renders English Sleeping inactive status tag and localized sleep level tooltip', () => {
  capturedStatusValue = null;
  const html = renderToStaticMarkup(
    createElement(InstanceStatusTag, {
      record: {
        id: 8,
        name: 'demo-idle-sleep-cnlb2',
        state: InstanceStatusMap.Sleeping,
        state_message: '',
        sleep_status: {
          phase: 'asleep',
          current_level: 'L1',
          max_level: 'L1'
        }
      } as any,
      onSelect: () => {}
    })
  );

  assert.equal(status[InstanceStatusMap.Sleeping], 'inactive');
  assert.equal(capturedStatusValue?.status, 'inactive');
  assert.equal(capturedStatusValue?.text, 'Sleeping');
  assert.equal(
    capturedStatusValue?.message,
    'models.instance.status.sleeping.tips:L1'
  );
  assert.match(html, />Sleeping</);
});

test('explicit state_message takes precedence over sleep level tooltip', () => {
  const intl = {
    formatMessage: ({ id }: { id: string }, values?: Record<string, any>) =>
      values?.level ? `${id}:${values.level}` : id
  };
  assert.equal(getInstanceStatusText(InstanceStatusMap.Sleeping), 'Sleeping');
  assert.equal(
    getInstanceStatusMessage(
      {
        state: InstanceStatusMap.Sleeping,
        state_message: 'Custom backend message',
        sleep_status: { current_level: 'L2' }
      },
      intl
    ),
    'Custom backend message'
  );
});

test('sleeping instance actions include viewlog, download and delete, but exclude benchmark', () => {
  capturedActionKeys = [];
  renderToStaticMarkup(
    createElement(ActionsCell, {
      record: {
        id: 8,
        name: 'demo-idle-sleep-cnlb2',
        state: InstanceStatusMap.Sleeping
      } as any,
      modelData: {
        id: 5,
        categories: ['llm']
      } as any,
      onSelect: () => {}
    })
  );

  assert.deepEqual(capturedActionKeys, ['viewlog', 'download', 'delete']);
  assert.equal(capturedActionKeys.includes('benchmark'), false);
});

test('running LLM instance keeps benchmark alongside log and delete actions', () => {
  capturedActionKeys = [];
  renderToStaticMarkup(
    createElement(ActionsCell, {
      record: {
        id: 1,
        name: 'demo-autoscaling-abc',
        state: InstanceStatusMap.Running
      } as any,
      modelData: {
        id: 1,
        categories: ['llm']
      } as any,
      onSelect: () => {}
    })
  );

  assert.deepEqual(capturedActionKeys, [
    'viewlog',
    'download',
    'benchmark',
    'delete'
  ]);
});
