import { getYamlParseMessages, parseStrictYamlMapping } from '@/utils/yaml';
import { useIntl } from '@umijs/max';
import { useEffect, useRef, useState } from 'react';

export interface YamlEditorHandle {
  getValue?: () => string | undefined;
  setValue?: (value: string) => void;
}

export interface UseYamlMappingEditorOptions {
  /** Seeded YAML text (for example, serialized stored config or a comment template). */
  seedValue?: string;
  /** Whether empty / comment-only YAML is valid (returns `{}`). Defaults to `true`. */
  allowEmpty?: boolean;
  /** Fallback text when `setValue` receives an empty value. Defaults to `''`. */
  emptyFallback?: string;
}

/**
 * Shared state and strict YAML mapping validation for form-embedded YAML
 * editors (such as Cluster Worker Configuration and Provider Custom Config).
 *
 * Handles lazy-loaded Monaco editors whose `getValue()` is `undefined` until
 * mounted by falling back via `??` to the seeded text, while still honoring an
 * intentionally emptied editor (`''`).
 */
export default function useYamlMappingEditor({
  seedValue = '',
  allowEmpty = true,
  emptyFallback = ''
}: UseYamlMappingEditorOptions = {}) {
  const intl = useIntl();
  const editorRef = useRef<YamlEditorHandle | null>(null);
  const [value, setValueState] = useState<string>(seedValue);
  const storedValueRef = useRef<string>(seedValue);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    storedValueRef.current = seedValue;
    setValueState(seedValue);
    setError('');
  }, [seedValue]);

  const getValue = (): string => {
    // Monaco is lazy-loaded, so `getValue()` returns `undefined` until mounted.
    // Use `??`, not `||`, so an editor the user intentionally cleared (`''`)
    // does not fall back to the stored configuration.
    return editorRef.current?.getValue() ?? storedValueRef.current;
  };

  const setValue = (next?: string) => {
    const resolved = next || emptyFallback;
    storedValueRef.current = resolved;
    setValueState(resolved);
    setError('');
    editorRef.current?.setValue?.(resolved);
  };

  const parse = (): Record<string, any> => {
    const text = getValue();
    try {
      const parsed = parseStrictYamlMapping(text, {
        allowEmpty,
        messages: getYamlParseMessages(intl)
      });
      setError('');
      return parsed;
    } catch (err) {
      setError((err as Error).message);
      throw err;
    }
  };

  const onChange = () => {
    if (error) setError('');
  };

  const onUpload = (content: string) => {
    storedValueRef.current = content;
    setValueState(content);
    setError('');
  };

  return {
    editorRef,
    value,
    error,
    setError,
    getValue,
    setValue,
    parse,
    editorProps: {
      ref: editorRef,
      value,
      validateMessage: error,
      onChange,
      onUpload
    }
  };
}
