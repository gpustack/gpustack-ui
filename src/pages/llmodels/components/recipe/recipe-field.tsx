import {
  CheckCircleFilled,
  ControlOutlined,
  LoadingOutlined,
  WarningOutlined
} from '@ant-design/icons';
import { Select as SealSelect } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex, Tooltip, Typography } from 'antd';
import { createStyles } from 'antd-style';
import React, { useMemo, useState } from 'react';
import {
  RecipeFit,
  RecipeOptionItem,
  optionKey,
  titleNamesBackend,
  variantTitle
} from '../../config/recipes';
import { RecipeFitBadge } from './fit-badge';

const useStyles = createStyles(({ css, token }) => ({
  field: css`
    margin-bottom: ${token.marginLG}px;
  `,
  notice: css`
    margin-top: 4px;
    color: ${token.colorWarningText};
    font-size: ${token.fontSizeSM}px;
  `,
  option: css`
    min-width: 0;
  `,
  title: css`
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  `,
  meta: css`
    flex: none;
    color: ${token.colorTextTertiary};
    font-size: ${token.fontSizeSM}px;
  `,
  verified: css`
    color: ${token.colorSuccess};
  `
}));

const VERIFIED = new Set(['upstream-verified', 'gpustack-verified']);

/**
 * The recipe configuration a deployment uses, chosen by name like the form's
 * other choices: the configurations written for the cluster's hardware first,
 * those for any model next, and the rest on request. The recipe builder,
 * opened from the foot of the list, composes one option by option, with its
 * features and tuning; with no option to list, it is what the list offers.
 */
const RecipeField: React.FC<{
  options: RecipeOptionItem[];
  // The option applied, by ``optionKey``.
  value?: string;
  // What the field says with no option applied: identifying, none, ...
  text: string;
  // The option applied was changed in the builder from how it is written.
  adjusted?: boolean;
  fit?: RecipeFit;
  loading?: boolean;
  onSelect: (item: RecipeOptionItem) => void;
  // Without it, there is no builder to open.
  onOpenBuilder?: () => void;
  // What the configuration needs that the cluster does not give it.
  notices?: string[];
}> = (props) => {
  const { options, value, text, adjusted, fit, loading, notices } = props;
  const intl = useIntl();
  const { styles } = useStyles();
  const [showOthers, setShowOthers] = useState(false);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);

  const close = () => {
    setOpen(false);
    setSearch('');
  };

  const titled = useMemo(
    () =>
      options.map((item) => ({
        item,
        key: optionKey(item.recipeId, item.variant.name),
        title: variantTitle(item.variant, intl.formatMessage)
      })),
    [options, intl]
  );
  const selected = titled.find((o) => o.key === value);
  const own = titled.filter((o) => !o.item.generic);
  const matched = own.filter((o) => o.item.fit.fit === 'matched');
  const others = own.filter((o) => o.item.fit.fit !== 'matched');
  const generic = titled.filter((o) => o.item.generic);
  // Nothing written for the cluster's cards: the rest is all there is.
  const othersShown = showOthers || !!search || !matched.length;

  // Plain data only: the select deep-copies its options, and a rendered
  // label would take React's internals with it. ``optionRender`` draws them.
  const toOption = (o: (typeof titled)[number]) => ({
    value: o.key,
    label: o.title,
    title: o.title,
    fit: o.item.fit.fit,
    // Beside the name, when the name does not say it.
    backend: titleNamesBackend(o.item.variant) ? '' : o.item.variant.backend,
    verification: o.item.variant.verification
  });

  const renderOption = (data: ReturnType<typeof toOption>) => {
    return (
      <Flex align="center" gap={8} className={styles.option}>
        <RecipeFitBadge fit={data.fit} showText={false} />
        <span className={styles.title}>{data.title}</span>
        <span className={styles.meta}>
          {data.backend}
          {VERIFIED.has(data.verification) && (
            <Tooltip
              title={intl.formatMessage({
                id: `models.recipe.verification.${data.verification}`
              })}
            >
              <CheckCircleFilled
                className={styles.verified}
                style={{ marginInlineStart: 6 }}
              />
            </Tooltip>
          )}
        </span>
      </Flex>
    );
  };

  const group = (id: string, items: typeof titled) =>
    items.length
      ? [
          {
            label: intl.formatMessage({ id }),
            title: intl.formatMessage({ id }),
            options: items.map(toOption)
          }
        ]
      : [];

  const selectOptions = [
    ...group('models.recipe.group.matched', matched),
    ...group('models.recipe.generic', generic),
    ...(othersShown ? group('models.recipe.group.others', others) : [])
  ];

  const selectedTitle = selected
    ? adjusted
      ? intl.formatMessage(
          { id: 'models.recipe.adjusted' },
          { title: selected.title }
        )
      : selected.title
    : undefined;

  return (
    <div className={styles.field}>
      <SealSelect
        style={{ width: '100%' }}
        label={intl.formatMessage({ id: 'models.recipe.title' })}
        value={selected?.key}
        placeholder={text}
        options={selectOptions}
        optionRender={(option) =>
          renderOption(option.data as ReturnType<typeof toOption>)
        }
        // While a search is typed, the select hides the label's text but not
        // the badge's dot, which would sit over the input.
        labelRender={() =>
          search ? (
            selectedTitle
          ) : (
            <Flex align="center" gap={8}>
              <RecipeFitBadge fit={fit} showText={false} />
              <span className={styles.title}>{selectedTitle}</span>
            </Flex>
          )
        }
        showSearch={{
          filterOption: (input, option) =>
            String(option?.title || '')
              .toLowerCase()
              .includes(input.trim().toLowerCase())
        }}
        onSearch={setSearch}
        open={open}
        onOpenChange={(next) => (next ? setOpen(true) : close())}
        // Held open, the list does not close itself on a pick.
        onSelect={close}
        onChange={(key) => {
          const chosen = titled.find((o) => o.key === key);
          if (chosen) {
            props.onSelect(chosen.item);
          }
        }}
        disabled={loading || (!options.length && !props.onOpenBuilder)}
        suffixIcon={loading ? <LoadingOutlined /> : undefined}
        footer={
          <Flex justify="space-between" gap={8}>
            <span>
              {!!matched.length && !!others.length && !search && (
                <Typography.Link onClick={() => setShowOthers(!showOthers)}>
                  {intl.formatMessage(
                    {
                      id: showOthers
                        ? 'models.recipe.group.hideOthers'
                        : 'models.recipe.group.showOthers'
                    },
                    { count: others.length }
                  )}
                </Typography.Link>
              )}
            </span>
            {props.onOpenBuilder && (
              <Typography.Link
                onClick={() => {
                  close();
                  props.onOpenBuilder?.();
                }}
              >
                <ControlOutlined style={{ marginInlineEnd: 4 }} />
                {intl.formatMessage({ id: 'models.recipe.builder' })}
              </Typography.Link>
            )}
          </Flex>
        }
      ></SealSelect>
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
