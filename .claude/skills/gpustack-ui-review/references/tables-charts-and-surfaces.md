# Tables, Typography, Charts, Monitoring & Chat Surfaces Reference

Detailed review rules for complex UI surfaces in `gpustack-ui`, `@gpustack/core-ui`, and adopting UI packages.

---

## 1. Tables (`SealTable` / `@gpustack/core-ui`) & Sticky Pagination

### Core Rules

- **Default all new data tables to `@gpustack/core-ui` `Table` (`SealTable`)** — covering primary list pages, tab lists, detail/overview/breakdown tables, and server-paginated tables:
  - For primary list pages, pass `tableName` (matching `PaginationKey` / `*PaginationKey`), mark identifier and action columns `hideable: false`, and mark action columns `resizable: false`.
  - For secondary, overview, or embedded tables that do not need extra chrome, omit `tableName` and `rowSelection` (or explicitly pass `showRowNumber={false}`, `columnSettings={false}`, `resizable={false}`, `stickyPagination={false}`) — `rowSelection` is off unless `enableSelection` is `true`, and `showRowNumber` / `columnSettings` / `resizable` all default to `Boolean(tableName)`.
- **Minimal static / tooltip tables**: Use `@gpustack/core-ui` `SimpleTable` for lightweight key-value summaries, tooltip/popover mini-tables, or tables needing `rowSpan` / `colSpan` (no loading, sorting, or pagination).
- **Strict `antd Table` allowlist (P2 outside allowlist)**: New code MUST NOT use bare `antd Table` unless the table genuinely requires a capability `SealTable` does not support:
  1. `virtual` scrolling for large datasets (e.g., export previews, high-volume event logs, large topology tables);
  2. `fixed: 'left' | 'right'` sticky columns;
  3. Compact inline form-editable tables or explicit `size="small"` / `onRow` / custom `radio` `rowSelection` interactions not supported by `SealTable`.
  - Untouched legacy `antd Table` files outside the PR diff remain out of scope.
- **Unique `dataIndex` on every column (P1)**: `SealTable` keys rendered cells by `${dataIndex}-${rowIndex}`. Every column — including action columns (use `dataIndex: 'operations'`) — **MUST** have a unique `dataIndex`; omitting or duplicating it causes cells and rows to overlap.
- **Dimensions**:
  - Header height: **`44px`** (`--seal-table-header-height: 44px`), keep column vertical dividers.
  - Row min-height: **`52px`** (`--seal-table-row-min-height: 52px`), expanding naturally for multi-line content.
  - Expanded child row min-height: `max(44px, calc(var(--seal-table-row-min-height) * 0.85))`.
  - Cell padding: **`12px × 12px`** globally — **never** override `Table.cellPaddingInline` locally on individual list pages.
- **No outer 4-side table border** in full-page scroll layouts (avoids double borders against the main white card and sticky pagination bar).
- **Dynamic tall rows** (tables with one-to-many cells like tag lists or multi-device specs): Never raise global row `min-height`; handle density inside the cell (e.g., collapse tags beyond 2–3 into `+N` with hover expand).

### Column Width & Scrolling Traps

- **Do not give `name` alone `span: 2`** when sibling flexible columns have no `span` (default `1fr`) — `name` will grab 25%–40% on wide screens and crush neighbors. Omit `span` for equal distribution; always provide `minWidth` floors.
- **Timestamp columns (`YYYY-MM-DD HH:mm:ss`)**: Set `minWidth >= 176px` (`176–180px`) so seconds are not truncated at `1440px`.
- **Horizontal scroll**:
  - `SealTable`: use `scroll={{ x: true }}` (or explicit px). **NEVER** pass `scroll={{ x: 'max-content' }}` — on a CSS grid of `fr` tracks, one wrap-heavy cell inflates every track to thousands of pixels.
  - Allowlisted / legacy `antd Table`: use `scroll={{ x: 'max-content' }}` **plus** `className="scroll-table"`.
- **Expanded sub-rows**:
  - Must not restate information already shown on the parent row (status, counts, name).
  - Custom sub-grids inside expanded rows must use `minmax(0, ...fr)` + `overflow: hidden` (or explicit column min-widths) so status pills and timestamps never collide on narrow viewports.
- **Long text cells & `AutoTooltip`**: Keep single-line cells truncated via `AutoTooltip` (`overflow: hidden`), never wrapping haphazardly. Do **not** add `flexWrap: 'wrap'` on flex rows containing untruncated text with `AutoTooltip`; give sibling tags/badges `flexShrink: 0` so the text truncates cleanly without pushing badges out of view.

### Sticky Pagination & Refresh Anti-Jump

- `SealTable` defaults to `stickyPagination = true`, portaling pagination into `.footerSlot` (`53px` height, `12px 24px` padding, `28px` controls, left: `total | ghost pageSize`, right: `< [1] 2 3 >` with neutral `--ant-color-fill-secondary` active page and `tabular-nums`).
- **Embedded secondary tables** (e.g., summary tables inside overview pages) MUST pass `stickyPagination={false}` so they do not hijack the page footer slot.
- **Standalone pagination (non-`SealTable` views)**: For paginated card grids, custom lists, or drawer footers, use `@gpustack/core-ui`'s exported `TablePagination` (with `sticky` when placed in a sticky page/drawer footer) rather than bare `antd Pagination`.
- **Pagination controls & `pageSize` persistence (P1/P2)**:
  - Standard paginated lists pass `showSizeChanger: true` AND `hideOnSinglePage: pageSize === DEFAULT_PAGE_SIZE` (so increasing page size to fit all rows onto 1 page does not hide the pagination bar and trap the user).
  - Passing `tableName={PaginationKey.X}` on `SealTable` **only persists column preferences** (widths/visibility) — it does **not** persist `pageSize`. Every paginated primary list MUST persist `pageSize` across menu/route switches via `@gpustack/core-ui`'s `useTableFetch({ key: PaginationKey.X })`, or for custom-fetch paginated lists in `gpustack-ui` via `@/hooks/use-pagination-status` (`usePaginationStatus(PaginationKey.X)`: seed initial `perPage` from `pagination.perPage || DEFAULT_PER_PAGE`, call `setPagination({ perPage: resolvedSize })` on size change, and reset `page` to `1`).
- **Empty-state refresh anti-jump (P1)**: Whenever `<SealTable empty={<NoResult minHeight={...} />}>` uses a custom `minHeight`, `<SealTable>` **MUST** also receive the exact same `emptyMinHeight` prop — otherwise unloading `NoResult` during refresh collapses `.empty-wrapper` to `160px` and causes a ~190px jump.

---

## 2. Data Typography & CJK Readiness

- **Do not build a `<MonoText>` React wrapper**: Use global CSS utility classes from `src/assets/styles/common.less` (avoids breaking `<AutoTooltip>` / `<Link>` nesting):
  - `.tabular-nums` — aligned numeric digits in the regular UI font
  - `.font-mono` — `--ant-font-family-code` + `tabular-nums`
  - `SealTable` rows enable `tabular-nums` by default and support `ColumnProps.mono?: boolean`.

| Style | Applicable Fields |
| :-- | :-- |
| **`.tabular-nums`** | Counts, replicas (`3 / 3`), percentages, KPI headline figures, pagination totals |
| **`.font-mono`** | GPU VRAM (`48.2 / 80 GiB`), token counts, latencies (`TTFT` / `TPOT`), IPs/ports, request IDs, masked API keys, timestamps, model/image/container identifiers |
| **Regular body** | Names, descriptions, status labels, menu items, form labels |

- **CJK safety**: Never use `text-transform: uppercase` or exaggerated `letter-spacing` on labels that translate into zh-CN / ja-JP / ru-RU / tr-TR.

---

## 3. Charts, Dashboards & Detail / Monitoring Pages

### Charts & Semantic Palette

- **Single color source**: Chart series colors live in `src/config/chart-colors.ts` (dual light/dark palettes calibrated in OKLCH, serialized to Hex). Flag hardcoded hex strings inside chart components.
- **Stroke width & hover**: Line charts use **`1.5px`** stroke width and lock `emphasis.lineStyle.width` to the base width — **no line thickening on hover**.
- **Tooltips**: Every ECharts instance (line, bar, pie, distribution, load sweep) must use `@gpustack/core-ui`'s `useChartConfig` tooltip styling (light: no border + `--ant-box-shadow-secondary`; dark: `1px solid --color-border-overlay`).
- **Semantic color discipline**:
  - Throughput / Token 3-part breakdown: bright 3-step blue scale (Total / Input / Output); multi-instance comparison keeps `CHART_SERIES_COLORS`.
  - **TTFT** across latency/performance charts: warm amber (`#d97706` light / `#f0a92b` dark).
  - **P99** across percentile/histogram charts: pure purple (`#9333ea` light / `#c084fc` dark, separated from blue).
  - **Green** (`#22c55e` / `#4ade80`) reserved strictly for peak markers / achieved throughput; **Red** (`#e5484d` / `#f05d62`) reserved strictly for gaps / overload / SLO violations.
  - Running vs Waiting requests: blue + warm amber (not green next to blue).
- **Axes & layout**: Hide solid X/Y axis lines and tick marks; keep subtle horizontal dashed grid lines; align legends across side-by-side cards so X-axis baselines line up; empty charts hold `min-height: 220px` (or `compactEmpty` on multi-chart monitoring tabs).

### Detail & Monitoring Tabs

- **Toolbar height split**: Page-top actions and list-style tabs (traces, instances, GPUs) use `PageTools` / `FilterBar` (or `gpustack-ui`'s `ToolbarConfigProvider`) (**`36px`**); analytical monitoring control strips use `componentSize="middle"` (**`32px`**) + `padding: 8px 12px`.
- **Monitoring control-strip layering**:
  - When KPI summary cards sit between global filters and collapsible sections → split into top filter bar → KPI cards → sticky section nav bar.
  - When no KPI cards sit in between → combine filter bar and section nav into one compact two-row panel (do not stack two separate floating bars).
  - Active section pill uses soft primary tint (`--ant-color-primary-bg` + `--ant-color-primary-text`) with no `1px` blue border.
- **Anti-flicker on load & filter switch**:
  - List-style detail tabs render filter bar + `<SealTable loading emptyMinHeight>` immediately (avoid full-tab `<Skeleton>` jumps and include pending states in `loading`).
  - Monitoring tabs stabilize visible section navigation, empty-state height, and `AvailabilityNotice` across scope/time-range transitions (`useStableVisibilityMetrics` / `useStableAvailability` keyed by resource/scope). Show `AvailabilityNotice` only for explicit diagnostic reasons, not generic `no_data`.

---

## 4. Drawers, Modals, Tooltips & Chat / Assistant Surfaces

### Drawers & Modals

- **Use `GSDrawer` from `@gpustack/core-ui`** (not raw `antd Drawer`): provides floating margin (`8px` top/right/bottom), `12px` radius (`--border-radius-modal`), `1px` border, top-right close button, and Flex height chains (flag hardcoded `100vh` inside drawer bodies that causes double scrollbars).
- **Drawer lifecycle & padding**: Use `destroyOnHidden` (not deprecated `destroyOnClose`). `GSDrawer` sets `paddingInline: 0` by default because it is designed to wrap scrollable bodies with `ColumnWrapper` (as `FormDrawer` does); when rendering plain content without `ColumnWrapper`, apply `paddingInline: 24` explicitly so content is not flush against the edge or double-padded.
- **`FormDrawer` `dismissible` contract**: Keep the default `dismissible={false}` on multi-field or multi-step forms (prevents accidental Escape data loss; `GSDrawer` shows `EscHint`), and explicitly pass `dismissible={true}` on tiny 1–2 field drawers so simple edits do not require extra clicks to dismiss.
- **Body scroll lock/unlock parity (P1)**: Modals and drawers that lock `window.__GPUSTACK_BODY_SCROLLER__` on open via `useBodyScroll` (`saveScrollHeight()`) or `ScrollerModal` MUST unlock scrolling (`restoreScrollHeight()`) when closed or unmounted:
  - Keep `ScrollerModal`-backed components mounted and control visibility via `open` (`{ open, row }`) — never conditionally unmount `{visible && <Modal open />}` on close, which skips `open: true -> false` transitions and can leave the page permanently unscrollable.
  - For manual `useBodyScroll()` hooks (e.g., `GSDrawer` / `FormDrawer`), pair every `saveScrollHeight()` with `restoreScrollHeight()` across cancel, submit/navigation, and unmount paths.
  - Do not widen drawers unnecessarily for sparse content.
- Footer actions use `ModalFooter` / `ConfirmModal` (`16px` gap, `min-width: 88px`).

### Structured Tooltips (Grouped & Categorized Content)

- **Never dump grouped or categorized tooltip content into one flat paragraph or raw `\n`-joined text** — present it with a clear visual structure matching the information shape:
  - **Grouped key-value / multi-attribute details** (reference: deployment instance name tooltip in `src/pages/llmodels/components/instance-cells/name-cell.tsx`): Use `GroupedInfoTooltipContent` (`@/pages/_components/grouped-info-tooltip-content` in `gpustack-ui`, or the same grouped row pattern) — organize attributes into semantic groups separated by subtle horizontal dividers (`1px solid var(--color-white-light-1)`), with left-aligned icon + muted label (`--color-white-tertiary`), right-aligned value (`--color-white-secondary`), and optional subordinate `hint` text.
  - **Categorized descriptions / option-by-option help** (reference: deployment form `backend` field `description` in `src/pages/llmodels/forms/backend.tsx`): Use `TooltipList` from `@gpustack/core-ui` (`list: { title, tips }[]`) so each category renders a highlighted heading (`title:`) over its muted explanation.
- **Dark-surface foreground tokens**: Tooltip panels stay dark in both light and dark themes; custom structured tooltip content MUST use dark-surface tokens (`--ant-color-text-light-solid`, `--color-white-secondary`, `--color-white-tertiary`, `--color-white-light-1`) rather than page-themed text colors, and wrap long overflow-prone lists in `TooltipOverlayScroller`.

### Chat, Assistant & Narrow-Viewport Composers

- **Composer cards**: `8px` radius (`--border-radius-container`), `12px` padding, no default drop shadow (focus ring on `:focus-within` only), `min-width: 0`.
- **Narrow-width toolbars**: Bottom action bars must use `min-height` + `flex-wrap: wrap` with `margin-inline-start: auto` on the right action group so buttons wrap cleanly onto a second row instead of overflowing the card border. Parent flex columns must set `min-width: 0`.
- **Markdown inside narrow drawers**:
  - Wide tables must scroll horizontally (`display: block; overflow-x: auto`) with `thead th { white-space: nowrap; }` and `word-break: normal` so headers/values never break mid-letter.
  - Body typography uses readable line-height (`~1.65`) with explicit paragraph/list block spacing and subtle inline `code` pills.
  - Any scrollable table, code block, thinking panel, or chat scroller MUST style thin dark-mode-safe scrollbars (`scrollbar-color` + `::-webkit-scrollbar`) so dark themes never flash bright white native scrollbars.
- **Process & metadata noise control**:
  - Thinking / tool-activity toggles use lightweight frameless native `<button>` rows when collapsed (no clipped Antd button wave halo, aligned icons, capped `max-height` when expanded).
  - Verbose reference/source lists (`Sources`) default to collapsed and sit ahead of interactive cards (`QuestionCard` / `ActionCard`) so auto-scroll never pushes primary controls out of view.
  - Interactive cards inside conversations use `size="middle"` (`32px`) controls, right-aligned footer buttons (with secondary detail links pushed left via `marginInlineEnd: 'auto'`), and neutral user message bubbles (`8px` radius).
  - Long conversation lists memoize individual message entries (`React.memo`) with conversation-scoped stable callbacks so typing, resizing, and streaming tokens do not re-render completed Markdown turns.
