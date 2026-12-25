---
name: create-crud-page
description: >-
  Scaffold a CRUD list/table page module in gpustack-ui or adopting GPUStack UI packages.
  Use when creating a new page module, building a list/table page, adding a
  create/edit FormDrawer, or setting up the components/config/forms/hooks/services
  structure for a feature.
---

# Create a CRUD Table Page

## Inputs (Collect First)

1. Confirm the **module name** (e.g., `api-keys`).
2. **Always ask for the API documentation before generating any code** (OpenAPI/Swagger URL, schema file path, or interface description). Derive `config/types.ts` (`FormData`, `ListItem`), `services/` request hooks, and form fields strictly from that schema — never guess field names or endpoints.
3. **Ask which form layout to scaffold**: (1) a plain form without tabs (default), or (2) a tabbed form using `ScrollSpyTabs` (only when the schema genuinely has multiple grouped sections).

Before building anything: **prioritize reusing shared `components`, `hooks`, and `utils` from `@gpustack/core-ui`** (see `../gpustack-ui-review/references/component-catalog.yaml`).

## Module Structure

Create the module under `src/pages/{module}` (or the package's `src/lib/pages/{module}` directory in plugin packages):

```text
{module}/
├── apis/         # plain HTTP request functions (URLs, payloads, response types)
├── components/   # add-{feature}-modal.tsx, extracted {feature}-cell.tsx
├── config/
│   ├── index.ts  # static constants, enums, *ValueMap / *LabelMap, StatusMaps mapping
│   └── types.ts  # TypeScript types only (FormData, ListItem)
├── forms/        # index.tsx (+ optional FormContext for complex multi-component forms)
├── hooks/        # use-{feature}-columns.tsx, use-create-{feature}.ts
├── services/     # request hooks via useQueryDataList / useQueryData from @gpustack/core-ui
└── index.tsx     # list page entry
```

For multi-tab pages, give each tab its own `{tab}/` subdirectory and keep page-level `components/`, `hooks/`, `config/`, and `services/` strictly for code shared by two or more tabs.

## Section Conventions

### 1. Components (`components/`)
- Name the create/edit drawer `add-{feature}-modal.tsx` (keep the `-modal` suffix even when built with `FormDrawer`).
- Use `FormDrawer` from `@gpustack/core-ui` for create/edit forms (bundles `GSDrawer` + `ColumnWrapper` + `ModalFooter` + `destroyOnHidden={true}`, `dismissible={false}` default; wrap `onSubmit` with `useSubmitLock`'s `guard` in the caller). Use `GSDrawer` with `destroyOnHidden` and `ColumnWrapper` (or explicit `paddingInline: 24` for plain content) for non-form detail drawers.
- Use `DeleteModal` for destructive deletions and `ConfirmModal` for non-destructive confirmations.
- Extract complex table cell renderers into `{feature}-cell.tsx`.

### 2. Config (`config/`)
- `config/types.ts`: types only (`FormData` for form shape, `ListItem` for table rows).
- `config/index.ts`: static constants, value/label maps, and status mappings.
- Translatable `Select` options: set `label` to the locale key and `locale: true`.

### 3. Forms (`forms/`)
- Put the main form in `forms/index.tsx`; wrap with `ScrollSpyTabs` only when tabbed.
- Use `getRuleMessage` from `useAppUtils()` (`@gpustack/core-ui`) for standard required-field validation.
- Match dynamic add-item fields to schema: plain object → `LabelSelector`, `string[]` → `ListInput`, object array → `MetadataList`.
- For cascading/dependent selections and async race protection, follow the **form-patterns** skill (`../form-patterns/SKILL.md`).
- Use `SectionTitle` from `@gpustack/core-ui` (fixed `medium`/`500` weight, not `<Divider titlePlacement="left">`) and pass flush inline `type="link"` `<PlusOutlined />` add buttons via `SectionTitle`'s `extra` prop rather than full-width dashed block buttons.

### 4. List Page Entry & Columns (`index.tsx` & `hooks/`)
- **Data fetching & `pageSize` persistence**: Use `useTableFetch({ key: PaginationKey.X })` from `@gpustack/core-ui` (cross-repo standard) — or `usePaginationStatus(PaginationKey.X)` from `@/hooks/use-pagination-status` in `gpustack-ui` for custom-fetch paginated lists — so `pageSize` persists across route switches.
- **Toolbar**: Use `FilterBar` or `PageTools` (`36px` toolbar height, `8px` left / `12px` right / `16px` bottom margin) with `BaseSelect` for all filter dropdowns (never bare `antd Select`). Trigger queries on filter change with debounce + abort/race cancellation.
- **Table**: Default to `Table as SealTable` from `@gpustack/core-ui` for all new data tables (never bare `antd Table` for a list/detail/overview table; omit `tableName`/`rowSelection` or disable `showRowNumber`/`columnSettings`/`resizable`/`stickyPagination` on lightweight embedded tables):
  - Pass `tableName` aligned to `PaginationKey`.
  - Give **every** column a unique `dataIndex` (including render-only action/operation columns) to prevent cell key collisions.
  - Mark primary identifier and action columns `hideable: false`, and action columns `resizable: false`.
  - Set `scroll={{ x: true }}` (never `'max-content'`), keep `minWidth` floors (`>= 176` for timestamps), and avoid lone `name` `span: 2` against `1fr` siblings.
  - Wrap single-line long text in `AutoTooltip` (never `flexWrap` untruncated text).
  - Pass `showSizeChanger: true` with `hideOnSinglePage: pageSize === DEFAULT_PAGE_SIZE`.
- **Empty state**: Pass `NoResult` for page lists and pair its `minHeight` with equal `emptyMinHeight` on `SealTable` to prevent refresh jumps. Use `Empty` with `image={Empty.PRESENTED_IMAGE_SIMPLE}` for simple non-page tables.
- **Card-style lists**: Use `InfiniteScrollerProvider` and Ant Design `Row` / `Col` (no `@media` queries unless requested).

### 5. APIs & Services (`apis/` & `services/`)
- Put plain HTTP request functions in `apis/` and wrap them into React hooks in `services/` using `useQueryDataList` (lists) or `useQueryData` (single records; `useRequest` is an alias for `useQueryData`) from `@gpustack/core-ui`. Keep requests action-driven (avoid `useEffect` fetch chains) and guard writes with `useSubmitLock`.

### 6. Status Display, Permissions, Styles & i18n
- **Status & tags**: Route by meaning — `StatusTag` (semantic status with dynamic message, mapped via `StatusMaps`), `StatusDot` (fixed enum, no message), `ThemeTag` (standalone category), `TextAttribute` (subordinate annotation). Never pass raw backend strings (`running`, `pending`) directly to `StatusTag.status`:

```ts
import { config, type StatusType } from '@gpustack/core-ui';

const { StatusMaps } = config;

export const XxxStatusValueMap = {
  Running: 'running',
  Pending: 'pending',
  Failed: 'failed'
};

export const XxxStatusStatusMap: Record<string, StatusType> = {
  [XxxStatusValueMap.Running]: StatusMaps.success,
  [XxxStatusValueMap.Pending]: StatusMaps.transitioning,
  [XxxStatusValueMap.Failed]: StatusMaps.error
};
```

- **Permissions**: Gate admin/org-admin actions with `Access` / `useAccess`.
- **Modal body scroll lock**: `ScrollerModal` manages `useBodyScroll` automatically — keep it mounted and toggle `open` (never conditionally unmount while open). Use `useBodyScroll` directly only in custom scroll-locking overlays.
- **Styles**: Avoid new `styled-components`; prefer `createStyles` or `*.module.less` with theme tokens.
- **i18n**: Add every new key to all 5 locales (`en-US`, `zh-CN`, `ja-JP`, `ru-RU`, `tr-TR`) and run the repository's locale check script (e.g., `npm run check:locales`).
- **Tests**: Place new tests in the owning directory's `__tests__/`.
