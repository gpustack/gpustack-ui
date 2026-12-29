# GPUStack UI Coding Standards

Engineering conventions for `gpustack-ui` and adopting GPUStack UI packages (consuming `@gpustack/core-ui`). Always prioritize reusing shared components, hooks, and utilities from `@gpustack/core-ui`.

---

## 1. React State, Requests & Rendering Hygiene

Keep data flow explicit, predictable, and performant. The triggering **user action** is the source of truth for UI updates — not effect-driven synchronization.

1. **Avoid effect-driven requests**: Do not put request functions in `useEffect` dependencies. Trigger fetches from explicit user actions or mount/open lifecycle entry points.
2. **Action-driven form requests**: Fetch initial options when the form opens; trigger dependent fetches directly inside field `onChange` handlers rather than `useEffect` watchers.
3. **Parallelize independent requests**: Use `Promise.all()` for independent async fetches (e.g., loading multiple option lists on drawer open) instead of sequential `await` waterfalls.
4. **Update related state together**: Update all state tied to one action in the same handler; group strongly coupled states into one `useState` object instead of scattering dependent `useState` + `useEffect` chains.
5. **Lazy init & functional `setState`**: Pass a lazy initializer `useState(() => ...)` for expensive initial values (such as reading/parsing `localStorage`), and use functional updates `setState(prev => ...)` inside callbacks/async handlers whenever next state depends on previous state.
6. **Avoid premature memoization**: Do not add `useMemo` / `useCallback` / `React.memo` unless addressing a confirmed bottleneck (e.g., streaming conversation entries, heavy charts, or layout `<Outlet />` isolation).
7. **Never define components inside render**: Defining a React component inside another component's render body creates a new component type on every render, unmounting and remounting its DOM/state tree (losing focus and resetting effects).
8. **Avoid `{count && <Comp />}` numeric `0` leaks**: When the left-hand side can be `0`, render with `{count > 0 ? <Comp /> : null}` (or `Boolean(count)`) so React never renders a literal `"0"` into the DOM.
9. **Pre-index list/table lookups**: Build a `Map` or `Set` ahead of table cell renderers or list loops instead of calling `.find()` / `.includes()` per row (`O(N×M)` → `O(N+M)`).
10. **Guard storage & global listeners**: Wrap `localStorage` / `sessionStorage` reads and writes in `try/catch` with namespaced keys; always remove `window` / `document` event listeners on unmount and pass `{ passive: true }` on `scroll` / `wheel` / `touch` listeners that do not call `preventDefault()`.
11. **Pause background polling / watch streams**: Any custom polling loop, metrics refresh, or chunk/watch stream MUST use `@gpustack/core-ui`'s `usePageVisibility` to pause when the tab is hidden (`document.hidden`) and resume when visible again.
12. **Clipboard safety on HTTP deployments**: Never call `navigator.clipboard.writeText(...)` directly in feature code (fails as `undefined` on non-HTTPS internal deployments); always use `@gpustack/core-ui`'s `CopyButton` (which includes fallback handling).
13. **Form submission, validation scroll & feedback**:
    - Guard async write buttons with `useSubmitLock` + button `loading`, and show `message.success` upon successful create/edit/delete/action completion.
    - Close form drawers and call `resetFields()` **only after** `await onOk(data)` succeeds — preserve user input on error.
    - For long, tabbed (`ScrollSpyTabs`), or collapsible forms, wire `useFinishFailed` (expanding the target tab/collapse before `form.scrollToField`) or `scrollToFirstError` so validation errors are never hidden off-screen.
14. **Clear table row selections on mutation/scope change**: After single delete, batch delete, or filter/scope changes, call `removeSelectedKey` / `removeSelectedKeys` / `clearSelections` from `useTableRowSelection` so stale deleted IDs never remain in bulk action state.
15. **Filter changes trigger queries immediately**:
   - Discrete controls (`BaseSelect`, time range, status, switch): query immediately in `onChange` and reset pagination to page 1.
   - Text search inputs: query on type/paste with `300–400ms` debounce; Enter or Search cancels pending debounce and queries immediately.
   - Race & cancellation safety: cancel pending debounces on immediate actions/unmount/scope switch and abort superseded in-flight requests (or guard with a request generation token).

---

## 2. Styling & Layout Primitives

- **No new `styled-components`**: Use `createStyles` for component-scoped dynamic styles or CSS Modules (`*.module.less`) for structured static styles. Do not migrate untouched legacy `styled-components` outside your task scope.
- **No `@media` queries** unless explicitly requested by a developer; use Ant Design `Row` and `Col` for responsive grids.
- **Ant layout primitives over raw `display: flex`**:
  - 1D flex (`gap`, `align`, `justify`) → `Flex`
  - Uniform inline sequence → `Space`
  - Page/grid columns → `Row` / `Col`
- Drive spacing with theme scale (`4 / 8 / 12 / 16 / 24px`, `var(--ant-*)`), not arbitrary `px` literals.

---

## 3. Module Structure, Naming & Splitting

### Page Directory Layout
A page module under `src/pages/{module}` uses only the subdirectories it needs: `apis/`, `components/`, `config/`, `forms/`, `hooks/`, `services/`, `index.tsx`.

- **Create/edit modal or form drawer**: `add-{feature}-modal.tsx` (keep `-modal` even when implemented with `FormDrawer`)
- **Table columns hook**: `use-{feature}-columns.tsx`
- **Action / query hooks**: `use-{verb}-{noun}.ts` (e.g., `use-create-user.ts`, `use-query-user-list.ts`)
- **Extracted table cell**: `{feature}-cell.tsx`

### Responsibility-Based Splitting
Review splitting boundaries around **~600 lines** (a review signal, not a hard limit):
1. Does each extracted file own a distinct, clearly nameable responsibility?
2. Does its interface stay clean and cohesive (focused inputs/callbacks rather than passing whole mutable parent bags)?
3. Place extracted components in the owning directory by default — do not create a folder just to hold one file.

### One Directory Per Tab
In multi-tab pages:
- Each tab owns its own `{tab}/` (or `{tab}-tab/`) directory with its own `components/`, `hooks/`, `services/`, `index.tsx`.
- Page-level `components/`, `hooks/`, `config/`, `services/` hold **only** code shared by two or more tabs; any page-level file with only one consumer tab belongs inside that tab's directory.
- **No sibling-tab cross-imports (`../{sibling-tab}/...`)**: When a component or hook is shared by two or more tabs, promote it **along with its entire dependency chain** to the page-level directory (moving only the parent leaves cross-directory imports behind).

### Config & Types
- `config/types.ts` — TypeScript types only (`FormData` for forms, `ListItem` for table rows). Promote to `config/types/` barrel (`export type *`) when covering multiple backend domains.
- `config/index.ts` — static constants, enums, value/label maps (`*ValueMap`, `*LabelMap`).
- Translatable `Select` options: set `label` to the locale key and `locale: true` on the option.

---

## 4. Test Organization

- Preserve untouched existing test locations; migrate incrementally only when maintaining a test.
- Place all **new tests** in the owning directory's `__tests__/` (e.g., `src/pages/{module}/forms/__tests__/`).
- Keep naming `*.test.ts`, `*.test.tsx`, `*.test.mts`, or `*.test.mjs` (use `*.test.mts` when using `node:test` module mocks).
- Run tests via `node scripts/test.mjs <paths>` (not bare `tsx --test`), and run the repository's locale check script (e.g., `npm run check:locales`) whenever modifying locale files.

---

## 5. Permissions & i18n

- Gate admin/org-admin actions and views with `Access` / `useAccess`, not by omission alone.
- Keep locale keys synchronized across all 5 supported languages (`en-US`, `zh-CN`, `ja-JP`, `ru-RU`, `tr-TR`) and verify with the repository's locale check script (e.g., `npm run check:locales`).

---

## 6. Review Severity Levels (`P0`–`P3`)

Aligned 1:1 with org AI review severities (`critical` / `high` / `medium` / `low`):

| Level | AI Severity | Meaning | Merge Gate |
| :--- | :--- | :--- | :--- |
| **P0** | `critical` | Blocker — crash, data loss, security/permission bypass, `oklch()` in Antd token turning UI black, guaranteed build/CI failure | Must fix before merge |
| **P1** | `high` | Deterministic bug or broken core flow — stale async race, layout overflow, missing `emptyMinHeight` jump, dark-mode unreadable contrast/white scrollbar, missing locale key, broken keyboard a11y | Fix before merge |
| **P2** | `medium` | Maintainability, design-system, or secondary UX defect — wrong table/select/tag primitive, missing `size="middle"` (`40px` bloat), `--ant-*` CSS override, hardcoded colors, new `@media`/`styled-components`, CJK `uppercase` | Recommended to fix |
| **P3** | `low` | Optional polish — minor spacing, wording, naming refinement | Author's discretion |
