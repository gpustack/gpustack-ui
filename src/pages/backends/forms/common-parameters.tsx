import { RightOutlined } from '@ant-design/icons';
import { MetadataList } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Flex, Input, InputNumber, Select, Tag } from 'antd';
import { createStyles } from 'antd-style';
import { useId, useState } from 'react';
import type {
  CommonParameter,
  CommonParameterDefinition
} from '../config/types';

interface Props {
  value?: CommonParameter[] | null;
  onChange?: (value: CommonParameter[]) => void;
}

const useStyles = createStyles(({ css, token }) => ({
  item: css`
    flex: 1;
    min-width: 0;
    border: 1px solid ${token.colorBorderSecondary};
    border-radius: ${token.borderRadiusLG}px;
  `,
  toggle: css`
    height: auto;
    min-height: 42px;
    padding: 8px 12px;
    border-radius: ${token.borderRadiusLG - 1}px;
    text-align: left;
    white-space: normal;
  `,
  summary: css`
    width: 100%;
    min-width: 0;
  `,
  flag: css`
    min-width: 0;
    font-family: var(--ant-font-family-code);
    font-weight: ${token.fontWeightStrong};
    overflow-wrap: anywhere;
  `,
  range: css`
    color: ${token.colorTextSecondary};
    font-size: ${token.fontSizeSM}px;
    font-variant-numeric: tabular-nums;
  `,
  details: css`
    padding: 12px;
    border-top: 1px solid ${token.colorBorderSecondary};
  `,
  label: css`
    color: ${token.colorTextSecondary};
    font-size: ${token.fontSizeSM}px;
  `
}));

const parameterTypes = ['string', 'int', 'float', 'bool'].map((value) => ({
  value
}));

function formatRange({ min, max }: CommonParameterDefinition) {
  if (min == null) return max == null ? '' : `≤ ${max}`;
  return max == null ? `≥ ${min}` : `${min}–${max}`;
}

export default function CommonParameters({ value, onChange }: Props) {
  const intl = useIntl();
  const { styles } = useStyles();
  const fieldId = useId();
  const [expanded, setExpanded] = useState<number>();
  const items = value || [];
  const label = (id: string) => intl.formatMessage({ id });
  const update = (index: number, change: Partial<CommonParameterDefinition>) =>
    onChange?.(
      items.map((item, i) => {
        if (i !== index) return item;
        if (typeof item !== 'string') return { ...item, ...change };
        return Object.keys(change).length === 1 && 'flag' in change
          ? change.flag || ''
          : { flag: item, ...change };
      })
    );

  return (
    <MetadataList
      label={label('backend.form.commonParameters')}
      description={label('backend.form.commonParameters.tips')}
      styles={{
        item: { alignItems: 'flex-start', marginBottom: 8 },
        delBtn: { marginTop: 9 }
      }}
      dataList={items.map((item) =>
        typeof item === 'string' ? { flag: item } : item
      )}
      btnText={label('backend.form.addParameter')}
      onAdd={() => {
        setExpanded(items.length);
        onChange?.([...items, { flag: '' }]);
      }}
      onDelete={(index) => {
        setExpanded((open) => {
          if (open === undefined || open === index) return undefined;
          return open > index ? open - 1 : open;
        });
        onChange?.(items.filter((_, i) => i !== index));
      }}
    >
      {(item: CommonParameterDefinition, index) => {
        const id = `${fieldId}-${index}`;
        const open = expanded === index;
        const range = formatRange(item);
        const showBounds =
          !item.value_type ||
          item.value_type === 'int' ||
          item.value_type === 'float' ||
          !!range;
        return (
          <div className={styles.item}>
            <Button
              block
              type="text"
              className={styles.toggle}
              aria-expanded={open}
              aria-controls={`${id}-details`}
              onClick={() => setExpanded(open ? undefined : index)}
            >
              <Flex
                component="span"
                className={styles.summary}
                align="center"
                gap="small"
              >
                <Flex
                  component="span"
                  flex="auto"
                  align="center"
                  justify="space-between"
                  gap="small"
                  wrap
                  style={{ minWidth: 0 }}
                >
                  <span className={styles.flag}>{item.flag || '--flag'}</span>
                  {(item.value_type || range) && (
                    <Flex component="span" align="center" gap="small" wrap>
                      {item.value_type && (
                        <Tag bordered={false} style={{ margin: 0 }}>
                          {item.value_type}
                        </Tag>
                      )}
                      {range && <span className={styles.range}>{range}</span>}
                    </Flex>
                  )}
                </Flex>
                <RightOutlined
                  aria-hidden
                  className={styles.range}
                  rotate={open ? 90 : 0}
                />
              </Flex>
            </Button>
            <div id={`${id}-details`} hidden={!open}>
              {open && (
                <Flex vertical gap="middle" className={styles.details}>
                  <Flex gap="small" wrap>
                    <Flex vertical gap={4} flex="3 1 210px">
                      <label htmlFor={`${id}-flag`} className={styles.label}>
                        {label('backend.form.parameter.flag')}
                      </label>
                      <Input
                        id={`${id}-flag`}
                        placeholder="--flag"
                        value={item.flag}
                        onChange={(event) =>
                          update(index, { flag: event.target.value })
                        }
                      />
                    </Flex>
                    <Flex vertical gap={4} flex="1 1 100px">
                      <label htmlFor={`${id}-type`} className={styles.label}>
                        {label('common.table.type')}
                      </label>
                      <Select
                        id={`${id}-type`}
                        placeholder={label('common.options.none')}
                        allowClear
                        value={item.value_type}
                        options={parameterTypes}
                        onChange={(value_type) => update(index, { value_type })}
                      />
                    </Flex>
                  </Flex>
                  {showBounds && (
                    <Flex gap="small" wrap>
                      <Flex vertical gap={4} flex="1 1 100px">
                        <label htmlFor={`${id}-min`} className={styles.label}>
                          {label('backend.form.parameter.min')}
                        </label>
                        <InputNumber
                          id={`${id}-min`}
                          style={{ width: '100%' }}
                          value={item.min}
                          onChange={(min) => update(index, { min })}
                        />
                      </Flex>
                      <Flex vertical gap={4} flex="1 1 100px">
                        <label htmlFor={`${id}-max`} className={styles.label}>
                          {label('backend.form.parameter.max')}
                        </label>
                        <InputNumber
                          id={`${id}-max`}
                          style={{ width: '100%' }}
                          value={item.max}
                          onChange={(max) => update(index, { max })}
                        />
                      </Flex>
                    </Flex>
                  )}
                  <Flex vertical gap={4}>
                    <label htmlFor={`${id}-options`} className={styles.label}>
                      {label('backend.form.parameter.options')}
                    </label>
                    <Select
                      id={`${id}-options`}
                      mode="tags"
                      value={item.options || []}
                      onChange={(options) => update(index, { options })}
                    />
                  </Flex>
                  <Flex vertical gap={4}>
                    <label
                      htmlFor={`${id}-description`}
                      className={styles.label}
                    >
                      {label('common.table.description')}
                    </label>
                    <Input
                      id={`${id}-description`}
                      value={item.description || ''}
                      onChange={(event) =>
                        update(index, { description: event.target.value })
                      }
                    />
                  </Flex>
                </Flex>
              )}
            </div>
          </div>
        );
      }}
    </MetadataList>
  );
}
