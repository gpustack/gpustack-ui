import {
  CheckCircleFilled,
  LoadingOutlined,
  WarningOutlined
} from '@ant-design/icons';
import { IconFont, Select as SealSelect } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Flex, Tooltip, Typography } from 'antd';
import { createStyles } from 'antd-style';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  RecipeFit,
  RecipeOptionItem,
  TITLE_SEPARATOR,
  deploymentTitles,
  optionKey,
  verificationLabel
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
    white-space: nowrap;
  `,
  checkpoint: css`
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  `,
  detail: css`
    flex-shrink: 0;
    max-width: 65%;
    overflow: hidden;
    text-overflow: ellipsis;
  `,
  mode: css`
    flex: none;
  `,
  meta: css`
    flex: none;
    color: ${token.colorTextTertiary};
    font-size: ${token.fontSizeSM}px;
  `,
  verified: css`
    color: ${token.colorSuccess};
  `,
  select: css`
    flex: 1;
    min-width: 0;
  `,
  // A bare icon, centred on the field beside it; the large size keeps the
  // icon-only button square. At rest it is as light as the field's label.
  builder: css`
    flex: none;
    color: ${token.colorTextTertiary};
  `
}));

const VERIFIED = new Set(['upstream-verified', 'gpustack-verified']);

/**
 * The recipe configuration a deployment uses, chosen by name like the form's
 * other choices: the configurations that fit the cluster first, the rest on
 * request; in each, those written for the model before those for any model.
 * The recipe builder, opened from the button beside the field, composes one
 * option by option, with its features and tuning; with no option to list, it
 * is the only way to one.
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
  // No model to identify yet: the field and the builder wait for one.
  disabled?: boolean;
  onSelect: (item: RecipeOptionItem) => void;
  // Without it, there is no builder to open.
  onOpenBuilder?: () => void;
  // What the configuration needs that the cluster does not give it.
  notices?: string[];
}> = (props) => {
  const { options, value, text, adjusted, fit, loading, disabled, notices } =
    props;
  const intl = useIntl();
  const { styles } = useStyles();
  const [showOthers, setShowOthers] = useState(false);
  // Set when the toggle shows the other hardware's configurations, so the
  // list is brought to them once they are drawn.
  const [revealOthers, setRevealOthers] = useState(false);
  const footerRef = useRef<HTMLSpanElement>(null);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);

  const close = () => {
    setOpen(false);
    setSearch('');
  };

  const titled = useMemo(() => {
    const titles = deploymentTitles(
      options.map((item) => item.variant),
      intl.formatMessage
    );
    return options.map((item, index) => ({
      item,
      key: optionKey(item.recipeId, item.variant.name),
      title: titles[index]
    }));
  }, [options, intl]);
  const selected = titled.find((o) => o.key === value);
  const ordered = [
    ...titled.filter((o) => !o.item.generic),
    ...titled.filter((o) => o.item.generic)
  ];
  const matched = ordered.filter((o) => o.item.fit.fit === 'matched');
  const others = ordered.filter((o) => o.item.fit.fit !== 'matched');
  // Nothing written for the cluster's cards: the rest is all there is.
  const othersShown = showOthers || !!search || !matched.length;

  // The other hardware's configurations are added below those that fit, out
  // of sight of a list scrolled anywhere above its foot: bring their heading
  // to the middle, the last that fit above it and the others below. The list
  // draws only the rows in view, so its place is reckoned from the rows above
  // it, the heading and the configurations that fit.
  useEffect(() => {
    if (!revealOthers) return;
    const frame = requestAnimationFrame(() => {
      setRevealOthers(false);
      const holder = footerRef.current
        ?.closest('.ant-select-dropdown')
        ?.querySelector<HTMLElement>('.rc-virtual-list-holder');
      const row = holder?.querySelector<HTMLElement>('.ant-select-item-option');
      if (holder && row?.offsetHeight) {
        const height = row.offsetHeight;
        const above = Math.floor((holder.clientHeight / height - 1) / 2);
        holder.scrollTop = Math.max(0, (matched.length + 1 - above) * height);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [revealOthers, matched.length]);

  // Plain data only: the select deep-copies its options, and a rendered
  // label would take React's internals with it. ``optionRender`` draws them.
  const toOption = (o: (typeof titled)[number]) => ({
    value: o.key,
    label: o.title.label,
    // Suppress the browser's native title over the workload tooltip.
    title: '',
    display: o.title,
    searchText: [o.title.label, o.item.variant.strategy_short].join(' '),
    fit: o.item.fit.fit,
    verification: o.item.variant.verification,
    verifiedBy: verificationLabel(o.item.variant, intl.formatMessage)
  });

  type Title = (typeof titled)[number]['title'];
  const renderTip = (title: Title) => (
    <Flex vertical gap="small">
      <span>{title.label}</span>
      {title.tips && (
        <span style={{ whiteSpace: 'pre-line' }}>{title.tips}</span>
      )}
    </Flex>
  );

  const renderTitle = (title: Title) => (
    <Flex align="center" gap="small" className={styles.title}>
      <Flex align="center" className={styles.title}>
        <span className={styles.checkpoint}>{title.checkpoint}</span>
        <span className={styles.detail}>
          {TITLE_SEPARATOR}
          {title.detail}
        </span>
      </Flex>
      {title.mode && <span className={styles.mode}>{title.mode}</span>}
    </Flex>
  );

  const renderOption = (data: ReturnType<typeof toOption>) => {
    return (
      <Flex align="center" gap={8} className={styles.option}>
        <RecipeFitBadge fit={data.fit} showText={false} />
        <Tooltip title={renderTip(data.display)} placement="right">
          {renderTitle(data.display)}
        </Tooltip>
        <span className={styles.meta}>
          {VERIFIED.has(data.verification) && (
            <Tooltip title={data.verifiedBy}>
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
    ...(othersShown ? group('models.recipe.group.others', others) : [])
  ];

  const markAdjusted = (title: string) =>
    intl.formatMessage({ id: 'models.recipe.adjusted' }, { title });
  const applied =
    selected && adjusted
      ? {
          ...selected.title,
          label: markAdjusted(selected.title.label),
          ...(selected.title.mode
            ? { mode: markAdjusted(selected.title.mode) }
            : { detail: markAdjusted(selected.title.detail) })
        }
      : selected?.title;

  // The search input overlays the selected label and receives its hover events.
  const renderSelected = () =>
    search || !applied ? (
      applied?.label
    ) : (
      <Flex align="center" gap={8}>
        <RecipeFitBadge fit={fit} showText={false} />
        {renderTitle(applied)}
      </Flex>
    );

  return (
    <div className={styles.field}>
      <Flex gap={4} align="center">
        <Tooltip title={!open && applied ? renderTip(applied) : null}>
          <div className={styles.select}>
            <SealSelect
              style={{ width: '100%' }}
              label={intl.formatMessage({ id: 'models.recipe.title' })}
              value={selected?.key}
              // With no option applied, the text says why: the label is
              // raised above it rather than drawn over it.
              alwaysFocus
              placeholder={text}
              options={selectOptions}
              optionRender={(option) =>
                renderOption(option.data as ReturnType<typeof toOption>)
              }
              labelRender={renderSelected}
              showSearch={{
                filterOption: (input, option) =>
                  String(option?.searchText || option?.label || '')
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
              disabled={loading || disabled || !options.length}
              suffixIcon={loading ? <LoadingOutlined /> : undefined}
              footer={
                !!matched.length &&
                !!others.length &&
                !search && (
                  <span ref={footerRef}>
                    <Typography.Link
                      onClick={() => {
                        setShowOthers(!showOthers);
                        setRevealOthers(!showOthers);
                      }}
                    >
                      {intl.formatMessage(
                        {
                          id: showOthers
                            ? 'models.recipe.group.hideOthers'
                            : 'models.recipe.group.showOthers'
                        },
                        { count: others.length }
                      )}
                    </Typography.Link>
                  </span>
                )
              }
            />
          </div>
        </Tooltip>
        {props.onOpenBuilder && (
          <Tooltip title={intl.formatMessage({ id: 'models.recipe.builder' })}>
            <Button
              type="text"
              size="large"
              className={styles.builder}
              icon={<IconFont type="icon-tune" style={{ fontSize: 24 }} />}
              aria-label={intl.formatMessage({ id: 'models.recipe.builder' })}
              disabled={loading || disabled}
              onClick={props.onOpenBuilder}
            />
          </Tooltip>
        )}
      </Flex>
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
