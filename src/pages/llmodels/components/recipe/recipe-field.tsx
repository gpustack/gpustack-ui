import { LoadingOutlined, WarningOutlined } from '@ant-design/icons';
import { Select as SealSelect } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex } from 'antd';
import { createStyles } from 'antd-style';
import React from 'react';
import { RecipeFit } from '../../config/recipes';
import { RecipeFitBadge } from './fit-badge';

const useStyles = createStyles(({ css, token }) => ({
  field: css`
    margin-bottom: ${token.marginLG}px;
    /* The select takes no input: hovering reaches the fit badge's tooltip
       beneath its search box, and a click opens the picker. */
    .ant-select-input {
      pointer-events: none;
    }
  `,
  notice: css`
    margin-top: 4px;
    color: ${token.colorWarningText};
    font-size: ${token.fontSizeSM}px;
  `
}));

const SELECTED = 'recipe';

/**
 * The recipe configuration a deployment uses, shown as the form's other
 * choices are; opening it opens the picker instead of a dropdown.
 */
const RecipeField: React.FC<{
  text: string;
  fit?: RecipeFit;
  loading?: boolean;
  // Whether the picker has anything to show.
  openable: boolean;
  onOpen: () => void;
  // What the configuration needs that the cluster does not give it.
  notices?: string[];
}> = ({ text, fit, loading, openable, onOpen, notices }) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const enabled = openable && !loading;

  return (
    <div className={styles.field}>
      <div onClick={() => enabled && onOpen()}>
        <SealSelect
          style={{ width: '100%' }}
          label={intl.formatMessage({ id: 'models.recipe.title' })}
          value={SELECTED}
          options={[{ value: SELECTED, label: text }]}
          labelRender={() => (
            <Flex align="center" gap={8}>
              <RecipeFitBadge fit={fit} showText={false} />
              <span>{text}</span>
            </Flex>
          )}
          open={false}
          disabled={!enabled}
          suffixIcon={loading ? <LoadingOutlined /> : undefined}
        ></SealSelect>
      </div>
      {!loading &&
        notices?.map((notice) => (
          <div key={notice} className={styles.notice}>
            <WarningOutlined /> {notice}
          </div>
        ))}
    </div>
  );
};

export default RecipeField;
