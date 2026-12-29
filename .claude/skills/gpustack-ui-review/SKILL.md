---
name: gpustack-ui-review
description: >-
  Comprehensive UI engineering, component usage, and visual design review skill
  for gpustack-ui, @gpustack/core-ui, and adopting GPUStack UI packages. Use both when
  building new UI (selecting core-ui components, theme tokens, spacing, and
  React patterns) and when reviewing PRs, pages, tables, forms, drawers, modals,
  charts, monitoring tabs, or chat/assistant interfaces. Reports ranked P0-P3
  findings without mutating code unless asked.
---

# GPUStack UI Engineering & Visual Review

Audit a PR diff, page module, component, or live screen across `gpustack-ui`, `@gpustack/core-ui`, and adopting GPUStack UI packages against GPUStack UI's engineering, component, and visual standards.

This is a **review**, not a rewrite — do not edit files unless the user explicitly asks. Point to exact `file:line`, explain the impact in one sentence, state the violated rule, and give a concrete fix naming the exact component, prop, or token.

## Reference Library (Progressive Disclosure)

Load only the references relevant to the current task or diff:

- **React state, requests, layout, naming, module splitting, tests, P0–P3** → [references/coding-standards.md](./references/coding-standards.md)
- **Component selection & subpath imports (`@gpustack/core-ui` / `gpustack-ui`)** → [references/component-catalog.yaml](./references/component-catalog.yaml)
- **Theme 2-layer tokens, OKLCH red lines, spacing, radius, control heights, semantic tags, Non-Goals** → [references/tokens-and-controls.md](./references/tokens-and-controls.md)
- **Tables, sticky pagination, typography, charts, monitoring/detail tabs, drawers, chat/assistant** → [references/tables-charts-and-surfaces.md](./references/tables-charts-and-surfaces.md)
- **Fast mechanical ripgrep checks & verification commands** → [references/grep-checks.md](./references/grep-checks.md)

## Review Contract & Anti-False-Positive Rules

1. **Ground every finding in code or live rendering**: Verify the symbol, component prop, or CSS token exists before citing it. If a screen is clean, say so — never invent findings.
2. **Respect product non-goals**: Never recommend patterns GPUStack explicitly rejects (see [tokens-and-controls.md](./references/tokens-and-controls.md#explicit-non-goals)), including:
   - Decorative micro-animations (button press scale, NumberFlow rolling digits, switch spinners)
   - Removing `SealTable` header column vertical dividers (they double as resize-handle anchors)
   - Replacing `StatusTag` / `StatusDot` 5-state semantic colors with neutral bordered tags
   - Crushing dark surfaces to pure `#000000` or replacing `#007BFF` brand blue
   - Pure-English `uppercase + letter-spacing` micro-labels (broken in CJK locales)
   - Adding `@media` queries (use Ant Design `Row` / `Col` unless explicitly requested)
   - Changing `FormDrawer` / `DeleteModal` default `dismissible={false}` behavior
   - Adding top-bar `(i)` page-info popovers
   - Mobile/phone-portrait layouts (`375px`/`390px`), mobile bottom nav bars, or `44×44px` touch-target inflation (GPUStack UI is desktop-only)
   - Overriding Antd / `@gpustack/core-ui` built-in composite form micro-triggers (`allowClear`, `Tag` `closeIcon`, `InputNumber` steppers) to `24px`/`28px`
3. **Separate diff scope from pre-existing debt**: When reviewing a PR, only flag issues introduced or directly touched by the diff unless a pre-existing bug actively breaks the new feature. Never ask to refactor untouched legacy `styled-components` or legacy `antd Table` files.
4. **Calibrate severity honestly**: Never inflate `P2`/`P3` convention or polish items into `P0`/`P1`.
5. **Target Ant Design v6 (`antd ^6.3`), never flag from v5 memory**: Never claim an Antd prop is invalid or non-existent based on v5 knowledge — TypeScript catches real prop errors, and local reviews must verify against `node_modules/antd/es/<component>/*.d.ts`. Common valid v6 props that replace deprecated v5 names include:
   - `Alert`: `title` (replaces deprecated `message`)
   - `Divider`: `orientation="vertical" | "horizontal"` (replaces `type`) and `titlePlacement` (replaces `orientation="left" | "right" | "center"`)
   - `Space` / `Splitter`: `orientation` (replaces `direction` / `layout`)
   - `Button`: `iconPlacement` (replaces `iconPosition`)
   - `Drawer` / `Modal` / `Tooltip` / `Tabs`: `destroyOnHidden` (replaces `destroyOnClose` / `destroyInactiveTabPane`)
   - `Spin`: `description` (replaces `tip`)
   - `Tag`: `variant="filled" | "outlined" | "solid"` (replaces `bordered={false}`); plus semantic `classNames` / `styles` and `mask={{ closable }}`

## Review Workflow

1. **Identify scope & load relevant references** from the Reference Library above.
2. **Run mechanical red-line checks** from [references/grep-checks.md](./references/grep-checks.md) over changed files (`oklch(`, `--ant-*` CSS declarations, `@media`, new `styled-components`, `uppercase`, bare `antd Table`/`Select`/`Tag`, `scroll={{ x: 'max-content' }}` on `SealTable`, missing `emptyMinHeight`, `size="large"` in compact cards, `100vh` inside drawers).
3. **Walk the 8 core dimensions**:
   - **Core-UI reuse & coding standards**: Check [component-catalog.yaml](./references/component-catalog.yaml) and [coding-standards.md](./references/coding-standards.md) (action-driven requests, filter debounce/abort, `useSubmitLock`, `Access`/`useAccess`, subpath imports for `FullMarkdown`/`charts`/`json-editor`, one directory per tab, schema-matched dynamic form lists).
   - **Theme tokens & color**: Layer 1 JS vs Layer 2 `tokens.less`, zero `oklch()` in Antd/CSS, zero `--ant-*` CSS overrides, zero root-level `var(--ant-*)` aliases in `html`/`:root`, light shadow vs dark `--color-border-overlay`, dark thin scrollbars, 4-component semantic tag routing, role-based contrast (`>= 4.5:1` text / `>= 3:1` controls & informative graphics / decorative hairline exemption, no `colorTextTertiary` on resting descriptions), `theme-tokens.test.ts`.
   - **Spacing, radius & control heights**: `4/8/12/16/24px` scale, desktop breakpoint tiers (`xxl`/`xl`/`lg`/`md`, narrow rules only for docked panels/drawers), proximity before borders, `SectionTitle` (not `<Divider titlePlacement="left">`), form dynamic add buttons limited to neutral filled (`MetadataList`/`LabelSelector`/`ListInput`) or primary inline `type="link"` beside `SectionTitle` (never dashed block buttons), crisp outlined borders on colored tags (avoid borderless colored tags), inner radius `<=` outer radius, `Segmented` shape, global `componentSize="large"` (`40px`) vs `PageTools`/`FilterBar` (`36px` + `BaseSelect`) vs embedded/monitoring/chat cards (`size="middle"` `32px`) vs header/pagination (`28px`) vs `ModalFooter` (`16px` gap, `min-width: 88px`), standalone/custom pointer hit targets `>= 24×24px` (`14–16px` icons inside `>= 28px` buttons; built-in `allowClear`/`Tag`/`InputNumber` micro-triggers exempt).
   - **Tables & sticky pagination**: Default all new data tables to `SealTable` (primary lists, tab lists, detail/overview/breakdown tables; disable unneeded chrome via omitting `tableName`/`rowSelection` or passing `showRowNumber={false}`/`columnSettings={false}`/`resizable={false}`/`stickyPagination={false}`; use `SimpleTable` for minimal static/tooltip/`rowSpan`/`colSpan` tables; allow bare `antd Table` only for `virtual` scroll, `fixed` columns, or compact `size="small"`/`onRow`/radio form tables), `tableName` on primary lists, unique `dataIndex` on every column (including `dataIndex: 'operations'`), persisted `pageSize` via `useTableFetch({ key: PaginationKey.X })` or `usePaginationStatus(PaginationKey.X)` for custom-fetch lists, `scroll={{ x: true }}`, global `12px` cell padding, no lone `name` `span: 2`, timestamp `minWidth >= 176px`, paired `emptyMinHeight`, `showSizeChanger` + `hideOnSinglePage`, `stickyPagination={false}` on embedded tables, `AutoTooltip` (no `flexWrap` on untruncated rows, `flexShrink: 0` on sibling badges), non-repeating/non-overlapping expanded rows.
   - **Data typography & CJK**: `.tabular-nums` / `.font-mono` (no `<MonoText>`), unified `400` body / `500` medium title tier (page, drawer, and `SectionTitle`; avoid `600`/`700` in UI chrome), zero `uppercase` on CJK labels.
   - **Charts & monitoring/detail pages**: `chart-colors.ts`, `1.5px` line width with locked `emphasis`, `useChartConfig` tooltips, semantic green/red/amber/purple discipline, KPI vs non-KPI toolbar layering, anti-flicker loading (`useStableVisibilityMetrics`, no list-tab `<Skeleton>` jumps).
   - **Drawers, modals, tooltips & chat/narrow surfaces**: `GSDrawer` (`destroyOnHidden`, `ColumnWrapper` or explicit `paddingInline: 24`), `useBodyScroll` lock/unlock parity (`ScrollerModal` kept mounted via `open`), Flex height chains, structured Tooltips when info has groups/categories (`GroupedInfoTooltipContent` for grouped key-value details, `TooltipList` for categorized field descriptions, dark-surface `--color-white-*` tokens, `TooltipOverlayScroller` for long tooltips), `8px` composer cards without default shadow, wrapping narrow toolbars (`min-width: 0`), horizontal-scroll Markdown tables with non-wrapping headers, collapsed `Sources` ahead of interactive cards, native `<button>` process toggles, memoized message entries with `conversationId`-scoped callbacks.
   - **Accessibility, i18n & safety**: `aria-label`/`title` on icon-only buttons, associated form labels, real `<button>`/`<a>` with clear `:focus-visible`, complete composite widget roles/keyboard navigation, `CopyButton` (no raw `navigator.clipboard`), `usePageVisibility` on polling/watch streams, `useFinishFailed`/`scrollToFirstError` and preserve-on-error on form submits, `removeSelectedKey`/`clearSelections` after row delete, `DeleteModal` for destructive actions, `locale: true` on translatable `Select` options, `npm run check:locales`.
4. **Live visual check (when dev server is available)**: Check light & dark themes across desktop viewports (`1440px` standard + `1280px` with `220px` sider and `~460px` docked panel open; no phone viewports) and hover/active/disabled/loading/empty states.
5. **Emit ranked findings (`P0` → `P3`)**:

```markdown
1. **[P1][layout-overflow]** `<path/to/composer.less>:<line>` — Fixed `height: 32px` without `flex-wrap: wrap` causes toolbar actions to overflow past the card border on narrow widths.
   - **Rule**: Narrow-surface toolbar wrapping & `min-width: 0`.
   - **Fix**: Switch `.tool-bar` to `min-height: 32px; flex-wrap: wrap;` and add `margin-inline-start: auto` on the right action group.
```

End with a concise verdict line including counts, e.g.:
`Verdict: 3 findings (0 P0, 1 P1, 2 P2) — 1 layout overflow, 1 token violation, 1 control sizing; tables, i18n, and accessibility look clean.`

## Related Skills

Sibling skills in this repository handle specific authoring and visual refinement workflows while sharing the same references:

- **Scaffolding CRUD pages** → [create-crud-page](../create-crud-page/SKILL.md)
- **Cascading & dependent form state** → [form-patterns](../form-patterns/SKILL.md)
- **Iterative visual polish & before/after browser inspection** → [visual-refinement](../visual-refinement/SKILL.md)

## Evolving This Skill

Update this repository (`gpustack-ui-guidelines`) as the single source of truth — do not edit synced copies inside target repos:

1. Replace superseded rules in place across the matching `references/*.md` file and `opencodereview/rule.json`.
2. Turn recurring false positives into explicit non-goals or narrower scopes; turn recurring escapes into a rule + `grep-checks.md` pattern.
3. Verify every cited component/path exists in `@gpustack/core-ui` / `gpustack-ui`.
4. Record a concise line in the Revision Log below.

### Revision Log

- `2026-12-27`: Added Ant Design v6 (`antd ^6.3`) anti-false-positive rule and high-frequency v5-to-v6 prop rename reference (`Alert.title`, `Divider.orientation`/`titlePlacement`, `Space`/`Splitter.orientation`, `Button.iconPlacement`, `destroyOnHidden`, `Spin.description`, `Tag.variant`, semantic `classNames`/`styles`, `mask={{ closable }}`) to `SKILL.md` and `opencodereview/rule.json`.
- `2026-12-27`: Formalized desktop-only (no mobile adaptation) and native built-in form micro-trigger (`allowClear`, `Tag` `closeIcon`, `InputNumber` steppers) exclusions in Explicit Non-Goals; added desktop responsive breakpoint tiers (`xxl`/`xl`/`lg`/`md`), WCAG 2.2 SC 2.5.8 pointer hit-target floor (`>= 24×24px`, wrapping `14–16px` custom icons in `>= 28px` buttons), role-based contrast bar (`4.5:1` text / `3:1` controls & informative graphics / decorative hairline exemption), and root-level `var(--ant-*)` alias red line across `tokens-and-controls.md`, `SKILL.md`, and `opencodereview/rule.json`.
- `2026-12-25`: Narrowed table selection policy to default all new data tables to `SealTable` (documenting configurable `showRowNumber`/`columnSettings`/`resizable`/`rowSelection`/`stickyPagination` opt-outs and `SimpleTable` for minimal static/tooltip tables) while restricting new bare `antd Table` usage to an explicit capability-gap allowlist (`virtual` scroll, `fixed` columns, compact `size="small"`/`onRow`/radio form tables), and added structured Tooltip rules (`GroupedInfoTooltipContent` for grouped key-value details, `TooltipList` for categorized field descriptions).
- `2026-12-25`: Expanded `component-catalog.yaml` with 14 audited high-frequency components and look-alike disambiguation rules (`AutoTooltip ghost`, `DropdownButtons` vs `DropdownActions` locale defaults, `SimpleSelect`/`MultipleSelect`, `CollapseContainer` vs `CollapsePanel`, `SectionHeader` vs `SectionTitle`, `CheckboxField` vs `Checkbox`, `AlertBlockInfo` vs `AlertInfo`, `HighlightCode` vs banned `ViewerEditor`, duplicate-name import routing) and synced key red lines into `opencodereview/rule.json`.
- `2026-12-24`: Consolidated reusable project/local skills (`create-crud-page`, `form-patterns`, `visual-refinement`) and universal rules from `table-drawer-patterns` & `DESIGN.md` (`SealTable` unique `dataIndex`, `pageSize` persistence, `GSDrawer` `destroyOnHidden`/`ColumnWrapper`, `SectionTitle` + inline `extra` link add buttons, unified `400`/`500` UI chrome font weights, proximity before borders), audited against live `@gpustack/core-ui` and `gpustack-ui` exports.
- `2026-12-24`: Initial `gpustack-ui-guidelines` repository combining coding standards, `@gpustack/core-ui` component catalog, visual/token/table/chart/chat references, mechanical grep checks, and unified `opencodereview/rule.json`.
