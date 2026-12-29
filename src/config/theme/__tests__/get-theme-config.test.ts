import { theme } from 'antd';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COLOR_PRIMARY } from '../constants';
import getThemeConfig from '../get-theme-config';

test('applies custom colorLink independently from colorPrimary in light and dark themes', () => {
  for (const mode of ['light', 'realDark'] as const) {
    const config = getThemeConfig({
      theme: mode,
      colorPrimary: '#2BE613',
      colorLink: '#F44308'
    });

    assert.equal(config.token?.colorPrimary, '#2BE613');
    assert.equal(config.token?.colorLink, '#F44308');

    const defaultToken = theme.getDesignToken(
      getThemeConfig({
        theme: mode,
        colorPrimary: '#2BE613'
      })
    );
    const customToken = theme.getDesignToken(config);

    assert.notEqual(customToken.colorLink, defaultToken.colorLink);
    assert.notEqual(customToken.colorLink, customToken.colorPrimary);
    assert.notEqual(customToken.colorLinkHover, defaultToken.colorLinkHover);
  }
});

test('omits colorLink and falls back to default colorPrimary when unset', () => {
  const config = getThemeConfig({
    theme: 'light',
    colorPrimary: '',
    colorLink: ''
  });

  assert.equal(config.token?.colorPrimary, COLOR_PRIMARY);
  assert.equal('colorLink' in (config.token || {}), false);
});
