---
name: visual-refinement
description: >-
  Refine an existing frontend interface using GPUStack UI's established design
  rules and rendered evidence. Use for targeted improvements to visual hierarchy,
  semantic colors, typography, spacing, surfaces, or shared visual tokens across
  light and dark themes. Does not invent a new brand style or replace project
  design specifications.
---

# Visual Refinement

Improve readability, hierarchy, and visual consistency of an existing interface grounded in confirmed project design rules and live rendered evidence. Keep reusable refinement methodology separate from project-specific token values (which live in `../gpustack-ui-review/references/`).

## 1. Establish Clear Diagnosis Before Editing

- Read the target component, neighboring elements, and applicable project standards first. Distinguish active rules from superseded experiments; never execute superseded proposals.
- Pin feedback to the exact variable and surface (radius, stroke width, contrast, hierarchy, and spacing are distinct problems — never tweak one variable to mask another).
- State what each edit improves: scanability, visual hierarchy, accessibility, consistency, or maintainability. Do not expand a targeted visual fix into an unrequested full-page redesign.
- Inspect sibling states, variants, and existing shared implementations first — they often already encode the right visual relationship.

## 2. Evaluate Color by Role & Real Rendered Surface

- Separate text, informative graphics, decorative borders, background surfaces, and translucent fills. Apply the right contrast bar to each role instead of forcing one threshold on every colored element.
- Confirm whether a color carries semantic status, brand identity, series distinction, or decoration before changing it.
- Measure colors against the **actual rendered background** in a running page (compositing semi-transparent layers over their true underlying surface) in **both light and dark themes** — never assume lightening/darkening works symmetrically across themes.
- Reaching minimum WCAG contrast does not guarantee good hierarchy; overly loud borders or secondary labels can steal focus from primary content.
- Re-verify a color whenever its surface or role changes (text, status dot, border, and badge fill should not be blindly collapsed just because they share a semantic name).
- When color distinguishes data series or states, verify color-vision distinguishability and back up critical meaning with text, icon, or position encoding.

## 3. Judge Hierarchy, Grouping & Layout

- Font weight follows a disciplined two-step UI scale (`400` body; `500` medium across the entire title tier — page, drawer, and section titles — letting size and ink carry hierarchy; avoid `600`/`700` in UI chrome). Distinguish persistent navigation chrome from primary content and floating overlay headers.
- Within a single visual group, ensure size, weight, color, and position reinforce rather than contradict each other.
- Decide whether a group actually needs a container before adding backgrounds or borders — low contrast is rarely solved by wrapping another card around an element.
- Tune spacing as a cohesive group so proximity and borders express the same grouping.
- Normalize measurement criteria before comparing heights (compare same role, variant, and layout scope — separating control core, floating label frame, and hit area).
- Apply changes in dependency order: fix foundational variables first (control height → surrounding spacing → borders/radii → focus outline).
- Keep viewport size, content, theme, and state identical when comparing before/after screenshots.

## 4. Modify Shared Token Sources Safely

- Trace token declaration, scope, theme derivation, and all consumers before editing. Distinguish dead overrides from live effective values.
- Remember CSS custom properties resolve in the scope of the declaring element — referencing a descendant-scoped variable from `:root` will silently fail.
- Search all consumers before renaming or deleting shared tokens/utility classes and update fallbacks in sync.

## 5. Calibrate Checks & Verify on Live Renders

- Static lint and type checks do not establish visual correctness. Confirm visual changes in a running browser across **both light and dark themes**, interactive states (`hover`, `focus-visible`, `active`, `disabled`, `loading`, `empty`), and narrow supported viewports.
- Separate **Class A (keyboard-unreachable)** elements (`document.activeElement` can never reach them — fix with a real `<button>`/`<a>` or `tabIndex` + key handler) from **Class B (focus-invisible)** elements (focusable, but `outline`, `box-shadow`, and `border-color` are all unchanged on `:focus-visible`). A faint focus glow (~`1.13:1`) does not count as a visible focus indicator.
- Report exact verification coverage (themes, viewports, states checked) and state explicitly what was not visually verified. Never claim an unrendered change is visually confirmed.
