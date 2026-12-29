---
name: form-patterns
description: >-
  Patterns for forms with cascading/dependent selections in gpustack-ui and
  adopting GPUStack UI packages. Use when building a form where picking one field
  derives another (pick A -> auto-pick B -> write form), handling async option
  loading on modal/drawer open, or protecting against stale async results.
---

# Form Patterns

Keep cascading selections (`pick A -> derive B -> write form`) on a single, predictable, action-driven path.

## Accessing the Form: `Form.useForm()`, `Form.useFormInstance()`, or `form.current`

Choose one form-ownership style consistently per module:

- **Preferred for new forms (shared Antd `Form` context)**: Create `const [form] = Form.useForm<FormData>()` in the drawer/modal container (passing `form={form}` to `<Form>`), and let nested field components read it via `const form = Form.useFormInstance<FormData>()`. Call `form.setFieldsValue(...)` directly.
- **Self-contained form component (`forms/index.tsx`)**: Holds its own `Form.useForm()` instance → call `form.setFieldsValue(...)` directly.
- **Ref-forwarded Drawer/Modal wrapper** (`useImperativeHandle` + `ref={form}`, common in existing `add-*-modal.tsx` modules): Outer wrapper holds `const form = useRef(null)` driven by an `open` prop → call `form.current?.setFieldsValue(...)` (or `form.current?.submit()`).

## 1. No Silent Fallback for Derived Selections

When deriving field B from field A, match by rule and return `undefined` if no match — leave the field empty rather than silently falling back to `list[0]`, which hides data issues and fabricates a valid selection.

```ts
const findB = (key, list) =>
  key ? list.find((x) => x.key === key) : undefined;
```

Clear Ant Design form fields with `undefined`, never `''` (`undefined` restores the placeholder; `''` is treated as a real value).

## 2. Async Race Protection (`sessionRef`)

For fetches triggered by lifecycle entries (such as drawer/modal open), tag each invocation with an incrementing `sessionRef` and discard stale responses if the drawer closed/reopened or the scope rotated before the response arrived:

```ts
const sessionRef = useRef(0);

useEffect(() => {
  if (!open) {
    sessionRef.current += 1;
    return;
  }
  const session = ++sessionRef.current;
  Promise.all([fetchA(), fetchB()]).then(([as, bs]) => {
    if (sessionRef.current !== session) return;
    applySelection(as.items[0], findB(as.items[0].key, bs.items));
  });
}, [open]);
```

## 3. Atomic State + Form Write Template

Back cascading selectors with one shared state object and update state + form atomically in a single helper:

```ts
type Selection = { a?: string; b?: number };

const [selection, setSelection] = useState<Selection>({});
const sessionRef = useRef(0);
const form = useRef<any>(null);

const findB = (key, list) =>
  key ? list.find((x) => x.key === key) : undefined;

const applySelection = (a, b) => {
  setSelection({ a: a.name, b: b?.id });
  form.current?.setFieldsValue({
    field: b?.field,
    spec: { ...currentSpec, ...b?.spec }
  });
};

// Trigger 1: drawer/modal opened
useEffect(() => {
  if (!open) {
    sessionRef.current++;
    setSelection({});
    return;
  }
  const session = ++sessionRef.current;
  Promise.all([fetchA(), fetchB()]).then(([as, bs]) => {
    if (sessionRef.current !== session) return;
    const first = as.items[0];
    applySelection(first, findB(first.key, bs.items));
  });
}, [open]);

// Trigger 2: user picks A
const handleAChange = (a) => {
  applySelection(a, findB(a.key, listB));
};

// Trigger 3: user picks B
const handleBChange = (b) => {
  setSelection((prev) => ({ ...prev, b: b.id }));
  form.current?.setFieldsValue({ ...b.fields });
};
```

## 4. Controlled Input with Derived Fields

When a controlled field's value comes from **both** user input and a programmatic default (e.g., slider + preset seeding), funnel both through **one commit function** instead of duplicating "write field + recompute derived":

- Forward `onChange(value)` directly to the commit function (pass the value explicitly so programmatic defaults reuse the same path).
- Separate the **commit action** (write field + recompute dependents) from the **render-derive** helper (read current field → recompute dependents) so edit/reload paths can re-derive cleanly without fabricating a user event.

```ts
const commitRatio = (value: number) => {
  form.setFieldsValue({ spec: { resources: { ratio: value, cores: 100 } } });
  rescaleDerived();
};

const rescaleDerived = () => {
  const ratio = form.getFieldValue(['spec', 'resources', 'ratio']);
  form.setFieldsValue({
    spec: {
      resources: {
        cpu: floorScale(unit.cpu, ratio),
        ram: floorScale(unit.ram, ratio)
      }
    }
  });
};

const applyDefaults = (item) => commitRatio(Math.min(10, item.maxRatio) || 10);
```

## Related

- Module structure and required-field validation (`getRuleMessage`) live in **create-crud-page** (`../create-crud-page/SKILL.md`).
- Schema-matched dynamic list fields (`LabelSelector`, `ListInput`, `MetadataList`) live in **gpustack-ui-review** (`../gpustack-ui-review/references/component-catalog.yaml`).
