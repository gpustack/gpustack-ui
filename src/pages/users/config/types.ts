export interface FormData {
  username: string;
  id?: number;
  is_admin: boolean | string;
  full_name: string;
  password: string;
  is_active?: boolean;
  source?: string;
  // Administrator-granted: the request priority class the user runs as, and
  // the policy for how the user's own API keys may choose within it.
  // ``null`` on the class means none, so no priority -- on edit; a user is
  // created with the default class where none is named. Both absent from the
  // self-update schema on the server, so a user cannot raise their own.
  request_priority_class_id?: number | null;
  request_priority_policy?: string;
}

export interface ListItem extends FormData {
  id: number;
  source: string;
  avatar_url: string;
  created_at: string;
  updated_at: string;
  // Resolved by the server for display: the name and value of the class.
  request_priority_class_name?: string | null;
  request_priority?: number | null;
}
