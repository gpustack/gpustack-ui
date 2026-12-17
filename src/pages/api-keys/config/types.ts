export interface ListItem {
  name: string;
  description: string;
  id: number;
  value: string;
  masked_value?: string;
  user_id?: number;
  user_name?: string;
  // The owning principal — an Org, or a USER principal for a
  // personal-scope key, or NULL for an admin "All" mode key (no
  // tenant pinning).
  owner_principal_id?: number | null;
  // The request priority class the key runs as, overriding its owner's.
  // ``null`` when it inherits it. The owner names one within their policy,
  // a platform admin names any; the server decides, on create and update.
  request_priority_class_id?: number | null;
  created_at: string;
  updated_at: string;
  expires_at: string;
  allowed_model_names: string[];
  custom?: string;
  scope?: string[];
  is_custom?: boolean;
}

export interface FormData {
  name: string;
  allowed_type: 'all' | 'custom' | 'management';
  key_type: 'auto' | 'custom';
  description: string;
  allowed_model_names: string[];
  expires_in: number | null;
  custom?: string;
  scope?: string[];
  request_priority_class_id?: number | null;
}
