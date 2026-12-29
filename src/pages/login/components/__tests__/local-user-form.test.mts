import { Form } from 'antd';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

mock.module('@umijs/max', {
  namedExports: {
    useIntl: () => ({
      locale: 'en-US',
      formatMessage: ({ id }: { id: string }) => id
    })
  }
});
mock.module('@gpustack/core-ui', {
  namedExports: {
    IconFont: () => null,
    HighlightCode: ({ code, copyValue }: { code: string; copyValue: string }) =>
      createElement('pre', { 'data-copy': copyValue }, code)
  }
});

const { default: LocalUserForm } = await import('../local-user-form.tsx');

function renderLogin(command: string | null | undefined, firstTime = true) {
  function Login() {
    const [form] = Form.useForm();
    return createElement(LocalUserForm, {
      form,
      handleLogin: () => {},
      loginOption: {
        first_time_setup: firstTime,
        ...(command === undefined
          ? {}
          : { get_initial_password_command: command })
      }
    });
  }
  return renderToStaticMarkup(createElement(Login));
}

const docker = 'docker exec gpustack-server cat /data/initial_admin_password';

test('the first login explains how to adapt the Compose name without changing the copied command', () => {
  const html = renderLogin(docker);
  assert.match(html, /users\.login\.dockerContainerHint.*<pre/);
  assert.ok(html.includes(`<pre data-copy="${docker}">${docker}</pre>`));
});

test('other commands and returning users get no Compose instructions', () => {
  for (const command of [
    'kubectl exec gpustack-server -n default -- cat /data/initial_admin_password',
    'cat /data/initial_admin_password',
    'docker exec gpustack-server-2 cat /data/initial_admin_password'
  ]) {
    const html = renderLogin(command);
    assert.doesNotMatch(html, /dockerContainerHint/);
    assert.ok(html.includes(command));
  }
  assert.doesNotMatch(
    renderLogin(docker, false),
    /dockerContainerHint|initial_admin_password/
  );
});

for (const [label, command] of [
  ['missing', undefined],
  ['null', null],
  ['empty', '']
] as const) {
  test(`first login hides instructions when the command is ${label}`, () => {
    const html = renderLogin(command);
    assert.match(html, /type="password"/);
    assert.ok(!/getInitialPassword|dockerContainerHint|<pre/.test(html));
  });
}
