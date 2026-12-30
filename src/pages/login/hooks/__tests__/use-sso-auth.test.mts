import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { ExternalAuth } from '../../apis/index.ts';

const dom = new JSDOM('<div id="root"></div>');
Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  IS_REACT_ACT_ENVIRONMENT: true
});
after(() => dom.window.close());

const location = { search: '' };
let provider: ExternalAuth;
mock.module('@umijs/max', {
  namedExports: {
    history: { location },
    useIntl: () => ({ formatMessage: ({ id }: { id: string }) => id })
  }
});
mock.module(new URL('../../apis/index.ts', import.meta.url).href, {
  namedExports: { fetchAuthConfig: async () => ({ external_auth: provider }) }
});
const { useSSOAuth } = await import('../use-sso-auth.ts');

for (const entry of ['button', 'deep link']) {
  test(`SSO ${entry} checks the browser protocol only when required by the Server`, async () => {
    location.search = entry === 'deep link' ? '?sso=1' : '';
    for (const [protocol, requiresHttps, blocked] of [
      ['http', true, true],
      ['https', true, false],
      ['http', undefined, false]
    ] as const) {
      dom.reconfigure({ url: protocol + '://console.example/login' });
      provider = {
        type: 'SAML',
        display_name: 'SSO',
        login_url: window.location.href + '#provider',
        requires_https: requiresHttps
      };
      const root = createRoot(document.getElementById('root')!);
      const errors: string[] = [];
      let loading = false;
      function Login() {
        const sso = useSSOAuth({
          fetchUserInfo: async () => ({}),
          onLoading: (value) => {
            loading = value;
          },
          onError: (error) => errors.push(error.message)
        });
        return createElement('button', { onClick: sso.loginWithExternalAuth });
      }
      await act(async () => root.render(createElement(Login)));
      if (entry === 'button')
        await act(async () => document.querySelector('button')!.click());
      await act(async () => root.unmount());
      assert.equal(window.location.hash, blocked ? '' : '#provider');
      assert.deepEqual(errors, blocked ? ['common.sso.requiresHttps'] : []);
      if (blocked) assert.equal(loading, false);
    }
  });
}
