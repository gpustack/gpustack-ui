export const expirationOptions = [
  {
    label: 'apikeys.form.expiration.7days',
    type: 'day',
    value: 7,
    locale: true
  },
  {
    label: 'apikeys.form.expiration.1month',
    type: 'month',
    value: 1,
    locale: true
  },
  {
    label: 'apikeys.form.expiration.6months',
    type: 'month',
    value: 6,
    locale: true
  },
  {
    label: 'apikeys.form.expiration.never',
    type: 'never',
    value: -1,
    locale: true
  }
];

export const accessScopeOptions = [
  {
    label: 'apikeys.accessScope.management',
    value: 'management',
    description: 'v2/',
    locale: true
  },
  {
    label: 'apikeys.table.bindModels',
    value: 'inference',
    description: 'v1/',
    locale: true
  },
  {
    label: 'apikeys.accessScope.mcp',
    value: 'mcp',
    description: '/mcp-hub',
    locale: true
  }
];
