// What a row's actions menu offers. A built-in class cannot be deleted — the
// server refuses — so it is not offered the action that would only fail; its
// description is still the operator's to write.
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
    ...(record.builtin ? [] : ['delete'])
  ];
