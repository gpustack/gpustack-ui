# Tokens, Colors, Spacing, Radius & Controls Reference

Ground-truth reference distilled from GPUStack UI's design specification and theme architecture across `gpustack-ui`, `@gpustack/core-ui`, and adopting UI packages.

---

## Explicit Non-Goals

Flagging these as "missing" is a **false positive** — do not recommend them:

1. **No decorative micro-animations**: No button press scale, rolling number animations (NumberFlow), or inline switch spinners.
2. **Keep `SealTable` header column vertical dividers**: They provide both column boundaries and column-resize handle anchors.
3. **Keep 5-state high-contrast semantic status tags**: Distributed cluster lifecycle states (`Downloading`, `Initializing`, `Running`, `Unreachable`, `Error`) intentionally use `StatusTag` / `StatusDot` with `StatusColorMap`, not muted monochrome pills.
4. **Keep brand blue & eye-comfort dark surfaces**: Light mode keeps `#007BFF` brand recognition; dark mode keeps `#141414` canvas + `#1e1e1e` container (never crush to pure `#000000`).
5. **No top-bar `(i)` page-info popovers**; keep the sidebar collapse toggle at the bottom of the sider.
6. **No English-only uppercase micro-labels**: `text-transform: uppercase` + wide `letter-spacing` breaks CJK typography.
7. **No `@media` queries** unless explicitly requested by a developer (use Ant Design `Row` / `Col` for responsive columns).
8. **Keep `FormDrawer` & `DeleteModal` `dismissible={false}` default**: Do not flag Escape/mask non-dismissal on these components as a defect.
9. **Desktop-only (no mobile adaptation)**: GPUStack UI targets desktop browsers only (`ProLayout` sets `disableMobile={true}`). Never recommend phone/portrait-mobile layouts (`375px`/`390px`), mobile bottom navigation bars, hamburger menus, mobile card-list replacements for data tables, or `44×44px` touch-target inflation.
10. **Keep built-in composite form micro-triggers native**: Antd / `@gpustack/core-ui` built-in sub-controls (`allowClear` clear icons at `12px`, `Tag` built-in `closeIcon`, `InputNumber` step arrows) intentionally keep their native dimensions — never override Antd internal classes to inflate them to `24px`/`28px` or flag them as target-size defects.

---

## Theme Two-Layer Source of Truth

All theme configuration lives under `src/config/theme/`:

1. **Layer 1 — Antd Theme Tokens (`constants.ts`, `light.ts`, `dark.ts`, `get-theme-config.ts`)**:
   - Single source of truth for brand/link colors, backgrounds (`colorBgBase/Layout/Container`), borders (`colorBorder/Secondary/Split`), shadows (`boxShadow/Secondary`), radius scale, font stacks, and component tokens (`Table`, `Modal`, `Menu`, `Button`, `Select`, `Segmented`).
   - Antd 6 emits `--ant-*` CSS variables automatically. **NEVER write `--ant-*` declarations in any `.less` or `.css` file.**
2. **Layer 2 — GPUStack Semantic CSS Tokens (`src/config/theme/tokens.less`)**:
   - Stores cross-package semantic variables not covered by Antd: layout paddings (`--layout-content-*`, `--page-content-padding`), extended borders (`--color-border-container`, `--color-border-overlay`), page background (`--color-bg-page`), status palette (`--color-status-*`), typography & modal radius vars.
   - **NEVER alias `var(--ant-*)` inside `html` / `:root` blocks**: Antd 6 scopes `--ant-*` variables to a descendant `ConfigProvider` class, so root-level `--x: var(--ant-*)` aliases resolve to guaranteed-invalid/transparent (consuming `var(--ant-*)` directly on descendant elements is fine).
   - **Overlay rule**:
     - Light mode: use Antd's native multi-layer shadow (`--ant-box-shadow-secondary`), **no extra border**.
     - Dark mode: use `1px solid var(--color-border-overlay)` (`rgba(255, 255, 255, 0.12)`) + `background-clip: border-box`.
     - **Dropdown / popover list item states**: Standard Antd `Select` / `BaseSelect` / `Dropdown` already inherit neutral active/selected fills from Layer 1 (`light.ts` / `dark.ts`). For **custom** popover lists or command menus (e.g., slash-command or model pickers), use neutral fill tokens — `var(--ant-color-fill-tertiary)` for hover/keyboard-active and `var(--ant-color-fill-secondary)` for selected — never `var(--ant-color-primary-bg)` or unoverridden `var(--ant-control-item-bg-active)` (which defaults to light blue).
3. **Drift guard**: `src/config/theme/__tests__/theme-tokens.test.ts` enforces Layer 1 ↔ Layer 2 parity (`colorBgLayout === --color-bg-page`, radius alignment, shared font stacks, dark link AA alignment, `Table.headerSplitColor`, `Segmented` radii, and zero `--ant-*` overrides).
4. **`@gpustack/core-ui` host contract variables** (always provide with fallback in custom themes):
   - `--color-border-overlay`
   - `--color-border-container`
   - `--border-radius-modal`
   - `--seal-table-row-min-height` / `--seal-table-child-row-height`
   - `--font-weight-medium` / `--font-size-base` / `--font-size-small`

### OKLCH & Browser Compatibility Red Lines

- **NEVER pass `oklch(...)` strings into Antd `theme.token`**: `@ant-design/fast-color` in Antd 6 cannot parse `oklch()` and silently falls back to `#000000`.
- **NEVER emit raw CSS `oklch()`**: `esbuildTarget` is `chrome80` (CSS `oklch()` requires Chrome 111+).
- **Correct workflow**: Calibrate luminance `L`, chroma `C`, and WCAG AA contrast (`>= 4.5:1` for body/headers) in OKLCH using `culori` (`modeOklch` + `clampChroma` + `formatHex`), then commit serialized `#rrggbb` / `rgba()` values (optionally noting the OKLCH value in a comment).
- Dark mode borders use white-alpha overlays (`rgba(255, 255, 255, 0.14)` primary, `0.08` secondary, `0.12` overlay/header split) so contrast stays consistent across stacked surfaces.

---

## Spacing & Layout Scale

Core spatial rhythm: **`4 / 8 / 12 / 16 / 24px`** (outer loose, inner tight).

| Surface / Slot | Standard Value | Token / Owner |
| :--- | :--- | :--- |
| Viewport edge to main white card | `8px` | `--page-content-padding: 8px` |
| Page header `.title` | Height `56px`, inline `24px` | `--page-header-height`, `page-box.less` |
| Sticky pagination bar `.footerSlot` | Height `53px` (`12px 24px` + `28px` controls), `:empty { display: none }` | `page-box.less` |
| Main content `.contentWrapper` | `24px` block / `24px` inline | `--layout-content-blockpadding / inlinepadding` |
| Filter bar to table gap | **`16px`** | `FilterBar` / `PageTools` default `marginBottom` |
| List toolbar internal gaps | Left filters **`8px`** / right action group **`12px`** | `FilterBar` / `PageTools` |
| Modal / drawer footer buttons | Gap **`16px`**, **`min-width: 88px`** | `ModalFooter` / `ConfirmModal` + `global.less` |
| Table cell padding | **`12px × 12px`** (24px gutter between columns) | `Table.cellPaddingBlock / Inline` |
| Chart / analytics card padding | **`16px 20px`** (regular small cards `16px`) | Analytics / monitoring chart cards |
| Sider width | Expanded `220px` / collapsed `56px`, item height `32px`, icon-text `8px` | `sider-menu.tsx` / `theme/*.ts` |

### Desktop Responsive Breakpoint Tiers (`src/config/breakpoints.ts`)

GPUStack UI uses Ant Design's 24-column Grid (`<Row>` / `<Col>`, common gutter `16` or `24`) without hand-written `@media` queries, scoped to desktop viewports:

| Breakpoint | Width | Role & Layout Expectation |
| :--- | :--- | :--- |
| **`xxl`** | `>= 1600px` | Wide desktop (`1920px+`) — full multi-column monitoring/card layouts; avoid lone `name` `span: 2` crushing sibling table columns |
| **`xl`** | `1200–1599px` | **Primary design baseline** (`1280px` / `1440px`) — zero clipping or overlap across lists, details, monitoring, and forms (`minWidth >= 176` on timestamp columns) |
| **`lg`** | `992–1199px` | Compact desktop / effective main-pane width when sider (`220px`) + docked AI assistant (`~460px`) are open together — collapse overflow filters via `ResponsiveFilterBar` and scroll `SealTable` horizontally via `scroll={{ x: true }}` |
| **`md`** | `768–991px` | Desktop half-screen fallback — preserve functional structure and scrollability without mobile-specific redesign |
| **`xs` / `sm`** | `< 768px` | **Non-target page viewports** — narrow-container rules (`min-width: 0`, `flex-wrap: wrap`, horizontal Markdown table scroll) apply only inside docked panels (`~460px` assistant) and narrow drawers |

---

## Border Radius Role Hierarchy

Read Antd tokens (`var(--ant-border-radius-*)`) first; never invent duplicate custom radius tokens.

| Role | Value | Source of Truth |
| :--- | :--- | :--- |
| Micro decorative element | `2px` | `var(--ant-border-radius-xs)` (`borderRadiusXS: 2`) |
| Small controls, bordered buttons, inputs, tags | `4px` | `var(--ant-border-radius)` (`borderRadius: 4`) |
| Cards, table headers, hover-only icon buttons | `6px` | `var(--ant-border-radius-lg)` (`borderRadiusLG: 6`) |
| Page main white card, composer cards, chat bubbles, System bar | `8px` | `--border-radius-container: 8px` |
| Modals & floating drawers | `12px` | `Modal.borderRadiusLG: 12` / `--border-radius-modal: 12px` |
| `Segmented` (stepped up one tier) | Track `6px` / thumb `4px` (`small: 4/3`, `large: 8`) | `components.Segmented` in `light.ts` / `dark.ts` |

**Radius rules**:
- **Nesting**: Inner elements must not be rounder than outer containers (`8px` card → `8px` bubble/composer → `6px / 4px` controls).
- **Hover vs permanent controls**: Hover-only icon buttons (header icons, sider items) use `6px`; permanent bordered controls (buttons, `InputNumber`, bordered badges) use `4px`.
- **`Segmented` shape**: Page-header view switchers use `shape="round"`; in-content/form `Segmented` uses the default rectangular theme (`6/4`).

---

## Control Height Matrix

Because `src/layouts/index.tsx` sets global `<ConfigProvider componentSize="large">`, any bare `<Button>` or `<Input>` defaults to **`40px`**. Always check whether the surface requires an explicit size or provider:

| Surface | Expected Height | Implementation |
| :--- | :--- | :--- |
| Core-UI labeled form fields | Own fixed height (`54px`) | Do not override globally |
| Modal / Drawer footer buttons | `40px` (`min-width: 88px`, `16px` gap) | `ModalFooter` / `ConfirmModal` / `global.less` |
| List & detail page toolbars, empty-state CTAs | **`36px`** | Wrap in `@gpustack/core-ui` `PageTools` / `FilterBar` / `NoResult` (built-in `controlHeightLG: 36` `ConfigProvider`; `gpustack-ui` also provides `ToolbarConfigProvider` for custom toolbars) — never hand-write `<Flex>` toolbars that fall back to `40px` |
| Monitoring control strips, embedded cards, AI assistant confirmation cards & card inputs | **`32px`** | Explicitly set `size="middle"` (or local `componentSize="middle"`) |
| Header icon buttons & pagination controls | **`28px`** | `height: 28px`, `border-radius: 6px` |

### Pointer Hit-Target & Spacing Rules

- **Minimum hit target (WCAG 2.2 SC 2.5.8)**: Standalone interactive controls and custom business icon triggers (toolbar/header icons, table row actions, card menus, custom copy/close/expand icons) MUST provide a hit area **`>= 24 × 24 CSS px`**. Wrap `14–16px` visual icons inside a **`>= 28 × 28px`** button hit area rather than binding `onClick` to bare `<Icon />` elements.
- **Built-in composite sub-controls exempt**: Native Antd / `@gpustack/core-ui` form micro-triggers (`allowClear` clear icons, `Tag` built-in `closeIcon`, `InputNumber` step arrows) keep their library defaults and are exempt from the `24px`/`28px` hit-target requirement.
- **Action spacing & anti-misclick**: Keep **`>= 8px`** spacing between adjacent standalone action buttons (`12–16px` between destructive and primary actions), and avoid placing another clickable custom `suffix` icon directly adjacent to an input's `allowClear` icon.

### List Toolbar Mandatory Rules

- Every filter dropdown in a toolbar MUST use `@gpustack/core-ui`'s **`BaseSelect`**, never bare `antd Select`.
- Search input prefix `<SearchOutlined />` uses `color: var(--ant-color-text-placeholder)`.
- Primary create/add button on the right carries `icon={<PlusOutlined />}` (dropdown add buttons use `icon={<DownOutlined />} iconPlacement="end"`).

---

## Semantic Status & Tag Selection Matrix

Pick by **meaning**, never generic `antd Tag` for status or category:

| Component | When to Use | Color Source |
| :--- | :--- | :--- |
| **`StatusTag`** | Semantic status with a **dynamic detail/message** (error tooltip, download progress, failure reason) | `StatusMaps` → `StatusColorMap` (`error`/`warning`/`transitioning`/`success`/`inactive`) |
| **`StatusDot`** | Semantic status with a **fixed enum and no message** (event type, health enum, feature toggle state) | `StatusColorMap` (`inactive` dot is quaternary) |
| **`ThemeTag`** | **Standalone category label** (permission scope, model name, primary worker badge) | Neutral default |
| **`TextAttribute`** | **Subordinate annotation trailing primary text** (e.g., `key-name [custom]`, role tag next to instance name) | `filled` (default) or `outlined`; manages its own leading margin |

- Never pass raw backend strings (`running`, `pending`) directly into `StatusTag.status` without mapping through `StatusMaps`.
- **Avoid borderless colored tags**: Colored tags MUST retain a crisp border (`variant="outlined"`, matching `ThemeTag` and `StatusTag`). Avoid borderless colored tags (`bordered={false}` or colored `variant="filled"` pills), which look soft and visually noisy — especially when repeated across a table or page. (Neutral muted `TextAttribute` pills carry no semantic color and are exempt.)
- **Font weight hierarchy**: Body text uses `400`; the entire UI title tier (page title, drawer title, and `SectionTitle`) is unified at `medium` (`500`, `var(--font-weight-medium)`). Let size and ink carry hierarchy — avoid `600` / `700` in UI chrome (semantic bold in Markdown/rich text content is separate).
- **Proximity before borders**: Use spacing and proximity to communicate grouping before adding another card or border; spacing and borders must reinforce the same grouping.
- **Section titles & form dynamic add buttons**: Use `SectionTitle` from `@gpustack/core-ui` (`font-weight: var(--font-weight-medium)` / `500`, `margin-bottom: 12px`) rather than `<Divider titlePlacement="left">` or one-off `600`/`700` headings. Dynamic add-item buttons inside forms should use only two patterns:
  - **Neutral filled button** (`variant="filled"`, default neutral color — as built into `MetadataList`, `LabelSelector`, and `ListInput`) inside field list containers; or
  - **Primary inline link button** (`<Button type="link"><PlusOutlined /> ...</Button>`) placed flush beside `SectionTitle` via its `extra` prop for adding section blocks (e.g., adding a backend version).
  - Avoid full-width `type="dashed" block` buttons or heavy solid `type="primary"` buttons for in-form dynamic additions.
- **Role-based contrast & text sizing rule**: Normal text, table headers, sider labels, and status tag labels require **`>= 4.5:1`** (`--ant-color-text-tertiary` is ~3.36:1 in light mode — use `--ant-color-text-secondary` for resting descriptions/body text and reserve `--ant-color-text-tertiary` for icons, placeholders, low-frequency action glyphs like copy icons, and auxiliary chrome); interactive control boundaries, focus indicators, and informative chart graphics require **`>= 3:1`**; purely decorative hairlines (such as `outlined` `StatusTag` borders at `1.41–1.68:1`) are exempt so borders never overpower their `>= 4.5:1` label. Avoid fixed `height` on text-wrapping containers that clips multi-line or resized text (use `min-height`).
- **Keyboard focus visibility**: Distinguish **Class A** (keyboard-unreachable: `document.activeElement` cannot reach it — fix with a real `<button>`/`<a>` or `tabIndex` + key handler, not just a ring) from **Class B** (focusable, but `outline`, `box-shadow`, and `border-color` are all unchanged on `:focus-visible`). A faint focus *glow* alone (~`1.13:1` in this theme) does not count as a visible focus indicator.
