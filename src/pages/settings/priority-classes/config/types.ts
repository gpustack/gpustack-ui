// The range the server validates a value against; the form mirrors it so a
// mistake is caught on the field.
export const PRIORITY_CLASS_VALUE_MIN = -100;
export const PRIORITY_CLASS_VALUE_MAX = 100;

// A class name is spelled the way a code identifier is.
export const PRIORITY_CLASS_NAME_PATTERN = /^[a-z][a-z0-9_-]{0,31}$/;

export interface FormData {
  name: string;
  value: number;
  description?: string | null;
  is_default?: boolean;
}

export interface ListItem {
  id: number;
  created_at: string;
  updated_at: string;
  name: string;
  value: number;
  description?: string | null;
  builtin: boolean;
  // The class a new user is given; exactly one of the list has it. Sent
  // only to make a class the default; the server refuses to leave none.
  is_default?: boolean;
}
