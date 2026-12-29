// A priority is one raw value the server schedules by -- larger is more
// urgent -- carried by a class. These cut-offs are the UI's own reading of
// it, shared by every list that shows one (a user's class and an API key's)
// so the same value reads the same everywhere. They sit just above the steps
// the built-in classes are seeded on: above elevated (20) reads as urgent,
// above the baseline (0) as elevated, and the baseline and below as the
// ordinary run of the queue.
export const getRequestPriorityColor = (value: number): string => {
  if (value > 20) return 'red';
  if (value > 0) return 'gold';
  return 'green';
};

export const UserRoles = {
  ADMIN: 'admin',
  USER: 'user'
};

export const UserRolesOptions = [
  { label: 'users.form.admin', value: UserRoles.ADMIN },
  { label: 'users.form.user', value: UserRoles.USER }
];

export const AuthSources = {
  LOCAL: 'Local',
  OIDC: 'OIDC',
  SAML: 'SAML',
  CAS: 'CAS'
};

// ``locale: true`` on Local only — the IdP names (OIDC / SAML / CAS)
// are protocol acronyms and stay unchanged across locales, so they
// render verbatim and don't get a translation key.
export const AuthSourceOptions = [
  { label: 'users.form.source.local', value: AuthSources.LOCAL, locale: true },
  { label: AuthSources.OIDC, value: AuthSources.OIDC },
  { label: AuthSources.SAML, value: AuthSources.SAML },
  { label: AuthSources.CAS, value: AuthSources.CAS }
];
