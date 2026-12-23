// Model and role share the remaining width. The table scrolls before the
// picker, replica count or actions become unusable in a narrow drawer.
export function targetTableLayout(showWeight: boolean) {
  const widths = {
    weight: showWeight ? 154 : 0,
    maxInflight: showWeight ? 186 : 242,
    actions: 68
  };
  const controls = Object.values(widths).reduce((sum, n) => sum + n, 0);
  return { ...widths, minWidth: 420 + controls };
}
