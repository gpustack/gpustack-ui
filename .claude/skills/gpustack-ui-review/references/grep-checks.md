# Fast Mechanical Red-Line Checks

Run these targeted `rg` (ripgrep) scans against the PR's changed files (`<files>`) before doing a line-by-line review. Every hit still requires human verification — filter out comments, tests, or intentional legacy exceptions.

## 1. Theme & Color Red Lines (`P0`–`P2`)

```bash
# [P0/P1] oklch() in theme tokens or CSS (breaks Antd fast-color & chrome80)
rg -n "oklch\(" <files>

# [P1] Hand-written --ant-* CSS variable declarations (must come from Layer 1 theme JS)
rg -n --glob '*.{less,css}' "^\s*--ant-[a-z0-9-]+\s*:" <files>

# [P2] Hardcoded hex/rgb colors outside src/config/theme/ and src/config/chart-colors.ts
rg -n "(#[0-9a-fA-F]{3,8}\b|rgba?\()" <files>
```

## 2. Styling, Responsive & CJK Red Lines (`P2`)

```bash
# [P2] @media queries (forbidden unless explicitly requested; use Ant Row/Col)
rg -n "@media\b" <files>

# [P2] New styled-components usage (prefer createStyles or *.module.less)
rg -n "from ['\"]styled-components['\"]" <files>

# [P2] Uppercase / wide letter-spacing (broken in CJK locales)
rg -n "text-transform\s*:\s*uppercase|textTransform\s*:\s*['\"]uppercase['\"]" <files>

# [P2] Raw display: flex in new JSX/TSX (prefer Ant Flex/Space/Row/Col)
rg -n "display:\s*['\"]flex['\"]" <files>
```

## 3. Core-UI Reuse & Control Sizing (`P1`–`P2`)

```bash
# [P2] Bare antd Table or Select (new tables default to SealTable — antd Table only allowed for virtual scroll, fixed cols, or compact size="small"/onRow/radio form tables; filter bar Select -> BaseSelect)
rg -n "import\s*\{[^}]*\b(Table|Select)\b[^}]*\}\s*from\s*['\"]antd['\"]" <files>

# [P2] Generic antd Tag (check if status/category -> StatusTag/StatusDot/ThemeTag/TextAttribute)
rg -n "import\s*\{[^}]*\bTag\b[^}]*\}\s*from\s*['\"]antd['\"]" <files>

# [P1/P2] SealTable with forbidden 'max-content' horizontal scroll
rg -n "scroll=\{\{\s*x:\s*['\"]max-content['\"]" <files>

# [P1] NoResult with minHeight — verify parent SealTable passes matching emptyMinHeight
rg -n "NoResult|emptyMinHeight" <files>

# [P1/P2] SealTable with tableName — verify pageSize persists via useTableFetch({ key }) or usePaginationStatus
rg -n "tableName=|usePaginationStatus|useTableFetch" <files>

# [P1] Body scroll lock/unlock parity — verify ScrollerModal stays mounted via open and saveScrollHeight pairs with restoreScrollHeight
rg -n "ScrollerModal|useBodyScroll|saveScrollHeight|restoreScrollHeight" <files>

# [P2] Local Table cellPaddingInline overrides (must stay global 12px)
rg -n "cellPaddingInline" <files>

# [P2] size="large" inside embedded cards / drawers / compact panels (global default is already 40px)
rg -n "size=['\"]large['\"]" <files>

# [P1] Synchronous Monaco bundle trap (never import ViewerEditor from @gpustack/core-ui)
rg -n "import\s*\{[^}]*\bViewerEditor\b[^}]*\}\s*from\s*['\"]@gpustack/core-ui['\"]" <files>

# [P1] Raw navigator.clipboard call (fails on non-HTTPS HTTP deployments; use CopyButton)
rg -n "navigator\.clipboard" <files>

# [P2] Borderless colored Tag (keep crisp outlined borders on colored tags)
rg -n "<Tag\b[^>]*(bordered=\{false\}|variant=['\"]filled['\"])" <files>
```

## 4. Accessibility & Interactive Hygiene (`P1`–`P2`)

```bash
# [P1/P2] Click handlers on non-interactive div/span elements
rg -n "<(div|span)\b[^>]*onClick=" <files>

# [P2] Inline hardcoded 100vh inside drawer/modal bodies (prefer Flex height chains)
rg -n "100vh" <files>

# [P2] Deprecated Antd destroyOnClose (use destroyOnHidden)
rg -n "destroyOnClose" <files>

# [P2] Divider used as form section title (use SectionTitle instead)
rg -n "<Divider[^>]*titlePlacement=" <files>

# [P2] Resting tertiary text color (verify not used on body descriptions; AA < 4.5:1 in light)
rg -n "color-text-tertiary|colorTextTertiary" <files>
```

## 5. Verification Commands (Run Before Approving)

```bash
# Locale key parity across all 5 languages (or the repository's locale check script)
npm run check:locales

# Theme Layer 1 <-> Layer 2 parity guard (required when touching src/config/theme/)
node scripts/test.mjs src/config/theme/__tests__/theme-tokens.test.ts

# Targeted unit tests for modified modules
node scripts/test.mjs <affected-test-files>
```
