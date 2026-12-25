import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { FONT_FAMILY, FONT_FAMILY_CODE } from '../constants';
import dark from '../dark';
import light from '../light';

const TOKENS_PATH = path.resolve(__dirname, '../tokens.less');
const tokensSource = fs.readFileSync(TOKENS_PATH, 'utf8');

function extractBlock(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = tokensSource.match(
    new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\n\\}`)
  );
  assert.ok(match, `Expected CSS block "${selector}" in tokens.less`);
  return match[1];
}

function parseTokens(block: string): Record<string, string> {
  const result: Record<string, string> = {};
  const cleaned = block
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
  for (const match of cleaned.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    result[match[1]] = match[2].trim();
  }
  return result;
}

const lightCssTokens = parseTokens(extractBlock('html'));
const darkCssTokens = parseTokens(extractBlock("html[data-theme='realDark']"));

describe('theme token engineering invariants', () => {
  it('keeps Layer 1 (Antd) and Layer 2 (tokens.less) page backgrounds in sync', () => {
    assert.equal(
      light.token.colorBgLayout.toLowerCase(),
      lightCssTokens['--color-bg-page'].toLowerCase()
    );
    assert.equal(
      dark.token.colorBgLayout.toLowerCase(),
      darkCssTokens['--color-bg-page'].toLowerCase()
    );
  });

  it('keeps the radius scale consistent across light.ts, dark.ts, and tokens.less', () => {
    for (const themeConfig of [light, dark]) {
      assert.equal(
        `${themeConfig.components.Modal.borderRadiusLG}px`,
        lightCssTokens['--border-radius-modal']
      );
      assert.equal(
        `${themeConfig.token.borderRadiusLG}px`,
        lightCssTokens['--border-radius-lg']
      );
      assert.equal(
        `${themeConfig.token.borderRadius}px`,
        lightCssTokens['--border-radius-base']
      );
      assert.equal(
        `${themeConfig.token.borderRadiusXS}px`,
        lightCssTokens['--border-radius-mini']
      );
      assert.equal(
        themeConfig.components.Table.headerBorderRadius,
        themeConfig.token.borderRadiusLG
      );
    }
    assert.deepEqual(light.components.Segmented, dark.components.Segmented);
    assert.equal(
      `${light.components.Segmented.borderRadius}px`,
      lightCssTokens['--border-radius-lg']
    );
  });

  it('shares the same font stacks across light and dark themes', () => {
    assert.equal(light.token.fontFamily, FONT_FAMILY);
    assert.equal(dark.token.fontFamily, FONT_FAMILY);
    assert.equal(light.token.fontFamilyCode, FONT_FAMILY_CODE);
    assert.equal(dark.token.fontFamilyCode, FONT_FAMILY_CODE);
  });

  it('keeps dark-mode link tokens aligned with colorPrimaryText and defines dark overlay rim token', () => {
    assert.equal(dark.token.colorLink, dark.token.colorPrimaryText);
    assert.equal(dark.token.colorLinkHover, dark.token.colorPrimaryTextHover);
    assert.ok(
      darkCssTokens['--color-border-overlay'],
      'dark theme must define --color-border-overlay'
    );
    assert.ok(
      light.components.Table.headerSplitColor,
      'light theme must define Table.headerSplitColor for SealTable header dividers'
    );
    assert.ok(
      dark.components.Table.headerSplitColor,
      'dark theme must define Table.headerSplitColor for SealTable header dividers'
    );
  });

  it('never overrides --ant-* CSS variables in tokens.less', () => {
    const antDeclarations = [
      ...Object.keys(lightCssTokens),
      ...Object.keys(darkCssTokens)
    ].filter((name) => name.startsWith('--ant-'));
    assert.deepEqual(antDeclarations, []);
  });
});
