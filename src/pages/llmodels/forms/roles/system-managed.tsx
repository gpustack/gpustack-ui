import { LabelInfo } from '@gpustack/core-ui';
import { Flex } from 'antd';
import { createStyles } from 'antd-style';
import React from 'react';

const useStyles = createStyles(({ css }) => ({
  managed: css`
    .managed-group {
      border: 1px solid var(--ant-color-border);
      border-radius: 6px;
      padding: 10px 12px 12px;
    }
    .managed-group + .managed-group {
      margin-top: 12px;
    }
    .managed-title {
      margin-bottom: 8px;
      font-size: 13px;
      color: var(--ant-color-text-secondary);
    }
    .managed-footer {
      margin-top: 8px;
      .label {
        display: none;
      }
      div:has(> .label) {
        padding: 0;
        border: none;
        border-radius: 0;
      }
      .ant-form-item {
        margin-bottom: 0;
      }
    }
  `
}));

interface ManagedGroup {
  title: string;
  description?: string;
  titleExtra?: React.ReactNode;
  footer: React.ReactNode;
}

const SystemManaged = ({ groups }: { groups: ManagedGroup[] }) => {
  const { styles } = useStyles();

  return (
    <div className={styles.managed}>
      {groups.map(({ title, description, titleExtra, footer }) => (
        <div className="managed-group" key={title}>
          <Flex
            className="managed-title"
            align="center"
            justify="space-between"
            gap={8}
            wrap="wrap"
          >
            <LabelInfo label={title} description={description} />
            {titleExtra}
          </Flex>
          <div className="managed-footer">{footer}</div>
        </div>
      ))}
    </div>
  );
};

export default SystemManaged;
