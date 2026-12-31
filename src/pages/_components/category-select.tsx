import { QuestionCircleOutlined, ScanOutlined } from '@ant-design/icons';
import { BaseSelect, IconFont, Select as SealSelect } from '@gpustack/core-ui';
import { Space } from 'antd';
import type { ComponentProps, ReactNode } from 'react';
import {
  categoriesToSelectValue,
  categoryOptions,
  categoryOptionsWithOther,
  LLM_DECISION_CATEGORY_VALUE,
  modelCategories,
  modelCategoriesMap,
  normalizeModelCategories,
  selectValueToCategories
} from '../llmodels/config/categories';
import styles from './category-select.module.less';
import { categoryConfig } from './model-tag';

type CategoryOption = {
  value?: string | number | null;
  label?: ReactNode;
};

const LLM_DECISION_OPTION = {
  label: 'LLM + Decision',
  value: LLM_DECISION_CATEGORY_VALUE
};

const insertLlmDecisionOption = <T extends { value: string | null }>(
  options: T[]
): Array<T | typeof LLM_DECISION_OPTION> => {
  const llmIndex = options.findIndex(
    (option) => option.value === modelCategoriesMap.llm
  );
  if (llmIndex === -1) {
    return options;
  }
  return [
    ...options.slice(0, llmIndex + 1),
    LLM_DECISION_OPTION,
    ...options.slice(llmIndex + 1)
  ];
};

const renderCategoryOption = (
  option: CategoryOption,
  emptyOption?: 'auto' | 'other'
) => {
  if (option.value === LLM_DECISION_CATEGORY_VALUE) {
    return (
      <Space size="small">
        <span aria-hidden="true" className={styles.icon}>
          <IconFont type="icon-quickreply_outlined" />
        </span>
        <span>{option.label || LLM_DECISION_OPTION.label}</span>
      </Space>
    );
  }

  const config = categoryConfig[option.value ?? ''];

  return (
    <Space size="small">
      <span aria-hidden="true" className={styles.icon}>
        {config?.icon ||
          (option.value == null && emptyOption === 'auto' ? (
            <ScanOutlined />
          ) : (
            <QuestionCircleOutlined />
          ))}
      </span>
      <span>{option.label}</span>
    </Space>
  );
};

// FilterBar owns its Select; give it the same renderers as CategorySelect.
const renderDefaultCategoryOption = (option: CategoryOption) =>
  renderCategoryOption(option);

export const categorySelectRenderProps = {
  optionRender: renderDefaultCategoryOption,
  labelRender: renderDefaultCategoryOption
};

type CategorySelectProps = Omit<
  ComponentProps<typeof SealSelect>,
  'options'
> & {
  control?: 'form' | 'filter';
  emptyOption?: 'auto' | 'other';
  categoryValues?: string[];
  allowCombined?: boolean;
};

const CategorySelect = ({
  control = 'form',
  emptyOption,
  categoryValues,
  allowCombined = false,
  value,
  onChange,
  ...props
}: CategorySelectProps) => {
  const baseOptions =
    emptyOption === 'auto'
      ? modelCategories
      : emptyOption === 'other'
        ? categoryOptionsWithOther
        : categoryOptions;
  const filteredOptions = categoryValues
    ? baseOptions.filter(
        (option) =>
          option.value != null && categoryValues.includes(option.value)
      )
    : baseOptions;
  const Select = control === 'filter' ? BaseSelect : SealSelect;
  const renderOption = (option: CategoryOption) =>
    renderCategoryOption(option, emptyOption);

  if (!allowCombined) {
    return (
      <Select
        options={filteredOptions}
        optionRender={renderOption}
        labelRender={renderOption}
        value={value}
        onChange={onChange}
        {...props}
      />
    );
  }

  const combinedOptions = insertLlmDecisionOption(filteredOptions);
  const currentCategories = normalizeModelCategories(value);
  const selectValue = categoriesToSelectValue(currentCategories);

  const renderCombinedLabel = (option?: CategoryOption) => {
    const formatStoredLabel = () =>
      currentCategories
        .map((key) => categoryConfig[key]?.label || key)
        .join(' + ');

    if (!option) {
      return currentCategories.length > 0
        ? renderCategoryOption(
            { value: null, label: formatStoredLabel() },
            emptyOption
          )
        : null;
    }

    if (
      typeof option.value === 'string' &&
      option.value !== LLM_DECISION_CATEGORY_VALUE &&
      currentCategories.length > 1 &&
      option.value === selectValue
    ) {
      return renderCategoryOption(
        { value: option.value, label: formatStoredLabel() },
        emptyOption
      );
    }

    return renderCategoryOption(option, emptyOption);
  };

  const handleCombinedChange = (
    nextValue: string | null,
    option: Parameters<NonNullable<CategorySelectProps['onChange']>>[1]
  ) => {
    onChange?.(selectValueToCategories(nextValue), option);
  };

  return (
    <Select
      options={combinedOptions}
      optionRender={renderOption}
      labelRender={renderCombinedLabel}
      value={selectValue}
      onChange={handleCombinedChange}
      {...props}
    />
  );
};

export default CategorySelect;
