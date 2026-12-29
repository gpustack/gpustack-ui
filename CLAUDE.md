# Repo

This is the **open source UI** (`gpustack-ui`). Common `components`, `hooks`, and `utils` are published as `@gpustack/core-ui` and consumed throughout `src`.

**Always prioritize reusing common `components`, `hooks`, and `utils` from `@gpustack/core-ui`.**

## Shared UI Guidelines (synced from `gpustack/gpustack-ui-guidelines`)

- **Coding standards & state/request rules**: @./.claude/skills/gpustack-ui-review/references/coding-standards.md
- **Component usage catalog (`@gpustack/core-ui` & `gpustack-ui`)**: consult `.claude/skills/gpustack-ui-review/references/component-catalog.yaml` before adding new components or picking between wrappers.
- **Synced skills** (available in `.claude/skills/` and `.agents/skills/`):
  - `gpustack-ui-review` — UI design checks, token/table/chart/chat rules, and pre-PR self-reviews.
  - `create-crud-page` — scaffolding list/table CRUD pages, drawers, and delete flows.
  - `form-patterns` — cascading/dependent form state and race-safe resets.
  - `visual-refinement` — iterative visual polish and before/after browser inspection.
- Do not edit synced files under `.claude/skills/{gpustack-ui-review,create-crud-page,form-patterns,visual-refinement}/`, `.agents/skills/`, or `.opencodereview/rule.json` directly here — update `gpustack/gpustack-ui-guidelines` instead and run the `Sync UI Guidelines` workflow.

## Repository-Specific Notes

- **Form modal extraction threshold**: `FormDrawer` covers create/edit drawers; `FormModal` has not been extracted yet because only two dialog forms exist (`src/pages/gpu-service/templates/components/edit-yaml-modal`, `src/pages/profile/components/modify-password-modal`). At the third consumer, extract `FormModal` into `@gpustack/core-ui` matching `FormDrawer`'s props.
- **Large `config/types.ts` promotion**: When a module's `config/types.ts` spans multiple backend domains (next candidate: `src/pages/llmodels/config/types.ts`), promote it to a `config/types/` barrel (`export type *`) keeping `from '../config/types'` unchanged and keeping constants in `config/index.ts`.
- **Incremental test migration**: Preserve existing untouched test locations. When maintaining an existing test, move only the affected file into its owning directory's `__tests__/`, update relative imports/mock paths/commands in the same change, and do not leave duplicate copies.
- **Verification**: Run targeted tests via `node scripts/test.mjs <paths>` and verify locale parity via `npm run check:locales` whenever modifying `src/locales/`.
