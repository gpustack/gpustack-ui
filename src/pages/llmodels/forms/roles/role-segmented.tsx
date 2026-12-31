import { Flex, Segmented } from 'antd';
import { createStyles } from 'antd-style';
import React from 'react';

const useStyles = createStyles(({ css }) => ({
  count: css`
    padding: 0 5px;
    border-radius: 4px;
    background-color: var(--ant-color-fill-tertiary);
    font-size: 12px;
    line-height: 18px;
    white-space: nowrap;
    color: var(--ant-color-text-tertiary);
  `,
  errorDot: css`
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background-color: var(--ant-color-error);
  `
}));

export interface RoleSegmentedItem {
  value: string;
  label: string;
  replicas: number;
  hasError?: boolean;
}

interface RoleSegmentedProps {
  items: RoleSegmentedItem[];
  value: string;
  onChange: (value: string) => void;
}

const RoleSegmented: React.FC<RoleSegmentedProps> = ({
  items,
  value,
  onChange
}) => {
  const { styles } = useStyles();
  const options = items.map((item) => ({
    value: item.value,
    label: (
      <Flex align="center" justify="center" gap="2px 6px" wrap>
        <span>{item.label}</span>
        <span className={styles.count}>{`×${item.replicas}`}</span>
        {item.hasError && <span className={styles.errorDot} />}
      </Flex>
    )
  }));

  return (
    <Segmented
      block
      value={value}
      onChange={(next) => onChange(String(next))}
      options={options}
      styles={{
        label: {
          alignContent: 'center',
          height: '100%',
          lineHeight: 'var(--ant-line-height)',
          padding: 'var(--ant-padding-xxs)',
          whiteSpace: 'normal',
          overflowWrap: 'anywhere'
        }
      }}
      style={{ marginBottom: 12 }}
    />
  );
};

export default RoleSegmented;
