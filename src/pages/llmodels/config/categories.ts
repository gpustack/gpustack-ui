export const modelCategoriesMap = {
  image: 'image',
  video: 'video',
  text_to_speech: 'text_to_speech',
  speech_to_text: 'speech_to_text',
  embedding: 'embedding',
  reranker: 'reranker',
  llm: 'llm',
  decision: 'decision'
};

export const COMBINABLE_MODEL_CATEGORIES = [
  modelCategoriesMap.llm,
  modelCategoriesMap.decision
] as const;

export const LLM_DECISION_CATEGORY_VALUE = `${modelCategoriesMap.llm}+${modelCategoriesMap.decision}`;

export const normalizeModelCategories = (
  value?: string[] | string | null
): string[] => {
  const list = Array.isArray(value) ? value : value ? [value] : [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of list) {
    if (typeof item === 'string' && item && !seen.has(item)) {
      seen.add(item);
      result.push(item);
    }
  }
  return result;
};

export const isLlmDecisionCategories = (
  value?: string[] | string | null
): boolean => {
  const list = normalizeModelCategories(value);
  return (
    list.length === 2 &&
    list.includes(modelCategoriesMap.llm) &&
    list.includes(modelCategoriesMap.decision)
  );
};

export const categoriesToSelectValue = (
  value?: string[] | string | null
): string | null => {
  const list = normalizeModelCategories(value);
  if (list.length === 0) {
    return null;
  }
  if (isLlmDecisionCategories(list)) {
    return LLM_DECISION_CATEGORY_VALUE;
  }
  if (list.length === 1) {
    return list[0];
  }
  return list.join('+');
};

export const selectValueToCategories = (value?: string | null): string[] => {
  if (!value) {
    return [];
  }
  if (value === LLM_DECISION_CATEGORY_VALUE) {
    return [...COMBINABLE_MODEL_CATEGORIES];
  }
  return value.includes('+')
    ? normalizeModelCategories(value.split('+'))
    : [value];
};

export const categoryOptions = [
  {
    label: 'LLM',
    value: modelCategoriesMap.llm,
    icon: 'chat',
    color: 'green'
  },
  {
    label: 'Embedding',
    value: modelCategoriesMap.embedding,
    icon: 'cube',
    color: 'magenta'
  },
  {
    label: 'Reranker',
    value: modelCategoriesMap.reranker,
    icon: 'rank',
    color: 'cyan'
  },
  {
    label: 'Image',
    value: modelCategoriesMap.image,
    icon: 'picture',
    color: 'orange'
  },
  {
    label: 'Video',
    value: modelCategoriesMap.video,
    icon: 'video',
    color: 'blue'
  },
  {
    label: 'TTS',
    value: modelCategoriesMap.text_to_speech,
    icon: 'sound-wave',
    color: 'geekblue'
  },
  {
    label: 'STT',
    value: modelCategoriesMap.speech_to_text,
    icon: 'audio',
    color: 'processing'
  },
  {
    label: 'Decision',
    value: modelCategoriesMap.decision,
    icon: 'alt-route',
    color: 'purple'
  }
];

export const modelCategories = [
  { label: 'common.options.auto', value: null, locale: true },
  ...categoryOptions
];

export const categoryOptionsWithOther = [
  ...categoryOptions,
  { label: 'common.option.other', value: null, locale: true }
];
