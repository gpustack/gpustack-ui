// What a row's actions menu offers. A built-in class cannot be deleted, and
// the default is refused deletion too -- exactly one class has to be the
// default -- so neither is offered the action that would only fail; both
// are still editable, and either can be made the default by another.
export type RowActionKey = 'edit' | 'setDefault' | 'delete';

// The default is offered to every class but the one that is it: making it
// again would be a no-op with a request behind it.
export const getRowActions = (record: {
  builtin: boolean;
  is_default?: boolean;
}): RowActionKey[] =>
  <RowActionKey[]>[
    'edit',
    ...(record.is_default ? [] : ['setDefault']),
    ...(record.builtin || record.is_default ? [] : ['delete'])
  ];
