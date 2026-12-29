import React from 'react';

export interface ModelSelectionItem extends Global.BaseOption<string> {
  uid: number;
  instanceId: symbol;
  type?: string;
}

export type MessageItemAction =
  | 'upload'
  | 'delete'
  | 'copy'
  | 'markdown'
  | 'edit';

export type AudioFormat = 'wav' | 'mp3';

export interface AudioData {
  uid: string | number;
  base64: string;
  format: AudioFormat;
  data: {
    url: string;
    name: string;
    duration: number;
  };
}

export interface ToolFunctionDefinition {
  name: string;
  description?: string;
  parameters?: Record<string, any>;
  strict?: boolean;
}

export interface ChatToolDefinition {
  type: 'function';
  function: ToolFunctionDefinition;
}

export interface PlaygroundToolItem {
  id: string;
  name: string;
  description?: string;
  definition: ChatToolDefinition;
  /** True only when created/maintained from a built-in example with compatible schema. */
  isBuiltin?: boolean;
}

export interface ToolCallItem {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
  /** Internal UI snapshot indicating whether this call was dispatched as a built-in tool; stripped before API serialization. */
  isBuiltin?: boolean;
}

export interface MessageItem {
  content: string;
  /** Internal UI reasoning text kept separate from content; stripped before API serialization. */
  reasoning_content?: string;
  imgs?: { uid: string | number; dataUrl: string }[];
  audio?: AudioData[];
  role: string;
  title?: React.ReactNode;
  uid: number;
  tool_calls?: ToolCallItem[];
  tool_call_id?: string;
  name?: string;
}

type SchemaType =
  | 'Input'
  | 'InputNumber'
  | 'TextArea'
  | 'Select'
  | 'Slider'
  | 'Textarea'
  | 'Checkbox'
  | 'Switch'
  | 'AutoComplete';

export interface ParamsSchema {
  type: SchemaType;
  name: string;
  label: {
    text: string;
    isLocalized?: boolean;
  };
  initAttrs?: (meta: any) => Record<string, any>;
  dependencies?: string[];
  style?: React.CSSProperties;
  options?: Global.BaseOption<string | number | null>[];
  value?: string | number | boolean | string[];
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  disabledConfig?: {
    depends: string[];
    when: (values: Record<string, any>) => boolean;
  };
  defaultValue?: string | number | boolean;
  required?: boolean;
  rules: {
    required: boolean;
    message?: string;
    formatter?: (value: any) => any;
  }[];
  placeholder?:
    | React.ReactNode
    | {
        text: string;
        isLocalized?: boolean;
      };
  attrs?: Record<string, any>;
  formItemAttrs?: Record<string, any>;
  // True for a structured (object/array) argument rendered as a JSON
  // textarea: the runner parses its string value before sending.
  jsonObject?: boolean;
  description?: {
    text: string;
    html?: boolean;
    isLocalized?: boolean;
    isLink?: boolean;
  };
}
