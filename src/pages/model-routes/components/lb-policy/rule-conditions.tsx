import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import { BaseSelect, MetadataList } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Flex, Input, Typography } from 'antd';
import { createStyles } from 'antd-style';
import { LB_HEADER_MATCH_OPTIONS } from '../../config';
import {
  availableKinds,
  newCondition,
  type RuleCondition,
  type RuleKind
} from '../../utils/rule-draft';

const useStyles = createStyles(({ css }) => ({
  join: css`
    min-width: 2.5em;
  `,
  row: css`
    min-width: 0;
    flex: 1;
    .ant-select {
      max-width: 100%;
    }
  `,
  add: css`
    padding-inline: 0;
  `,
  bound: css`
    width: 6em;
  `,
  header: css`
    flex: 1 1 8em;
    min-width: 0;
  `
}));

const kindLabels: Record<RuleKind, string> = {
  image: 'routes.lb.ruleEditor.content',
  tokens: 'routes.lb.ruleEditor.tokens',
  bytes: 'routes.lb.ruleEditor.bytes',
  header: 'routes.lb.groups.header'
};

interface RowProps {
  rows: RuleCondition[];
  index: number;
  update: (row: RuleCondition) => void;
  remove: () => void;
}

function ConditionRow({ rows, index, update, remove }: RowProps) {
  const { styles } = useStyles();
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });
  const row = rows[index];
  const kindOptions = availableKinds(rows, index).map((value) => ({
    value,
    label: t(kindLabels[value])
  }));

  function changeKind(kind: RuleKind) {
    if (row.kind === kind) return;
    if (
      (row.kind === 'bytes' || row.kind === 'tokens') &&
      (kind === 'tokens' || kind === 'bytes')
    ) {
      update({ ...row, kind });
    } else {
      update(newCondition(kind));
    }
  }

  const bound = (key: 'min' | 'max', label: string) =>
    (row.kind === 'bytes' || row.kind === 'tokens') && (
      <Input
        className={styles.bound}
        inputMode="numeric"
        aria-label={t(label)}
        placeholder={t(label)}
        value={row[key]}
        onChange={(event) => update({ ...row, [key]: event.target.value })}
      />
    );

  const removeLabel = intl.formatMessage(
    { id: 'routes.lb.ruleEditor.remove' },
    { index: index + 1 }
  );
  return (
    <Flex className={styles.row} gap="var(--ant-margin-xs)" align="center" wrap>
      <span className={styles.join}>
        {t(index ? 'routes.lb.ruleEditor.and' : 'routes.lb.ruleEditor.if')}
      </span>
      <BaseSelect
        aria-label={t('routes.lb.ruleEditor.conditions')}
        style={{ width: 'max-content', minWidth: 220 }}
        popupMatchSelectWidth={false}
        options={kindOptions}
        value={row.kind}
        onChange={changeKind}
      />
      {row.kind === 'image' ? (
        <BaseSelect
          aria-label={t('routes.lb.groups.image')}
          style={{ width: 'max-content', minWidth: 148 }}
          options={[
            { value: 'yes', label: t('routes.lb.groups.image.yes') },
            { value: 'no', label: t('routes.lb.groups.image.no') }
          ]}
          value={row.hasImage ? 'yes' : 'no'}
          popupMatchSelectWidth={false}
          onChange={(value) => update({ ...row, hasImage: value === 'yes' })}
        />
      ) : row.kind === 'header' ? (
        <>
          <Input
            aria-label={t('routes.lb.groups.header.namePlaceholder')}
            className={styles.header}
            maxLength={256}
            placeholder={t('routes.lb.ruleEditor.headerKey')}
            value={row.name}
            onChange={(e) => update({ ...row, name: e.target.value })}
          />
          <BaseSelect
            aria-label={t('routes.lb.ruleEditor.compare')}
            style={{ width: 'max-content', minWidth: 114 }}
            popupMatchSelectWidth={false}
            options={LB_HEADER_MATCH_OPTIONS.map(({ label, value }) => ({
              value,
              label: t(label)
            }))}
            value={row.type}
            onChange={(type) => update({ ...row, type })}
          />
          <Input
            aria-label={t('routes.lb.groups.header.valuePlaceholder')}
            className={styles.header}
            placeholder={t('routes.lb.groups.header.valuePlaceholder')}
            value={row.value}
            onChange={(e) => update({ ...row, value: e.target.value })}
          />
        </>
      ) : (
        <>
          <BaseSelect
            aria-label={t('routes.lb.ruleEditor.compare')}
            style={{ width: 'max-content', minWidth: 130 }}
            popupMatchSelectWidth={false}
            value={row.operator}
            options={[
              { value: 'min', label: t('routes.lb.ruleEditor.minimum') },
              { value: 'max', label: t('routes.lb.ruleEditor.maximum') },
              { value: 'range', label: t('routes.lb.ruleEditor.range') }
            ]}
            onChange={(operator) => update({ ...row, operator })}
          />
          <Flex align="center" gap="small">
            {row.operator !== 'max' &&
              bound('min', 'routes.lb.groups.contextMin')}
            {row.operator === 'range' && <span>–</span>}
            {row.operator !== 'min' &&
              bound('max', 'routes.lb.groups.contextMax')}
            <Typography.Text type="secondary">
              {t(
                row.kind === 'tokens'
                  ? 'routes.lb.groups.lengthUnit.tokens'
                  : 'routes.lb.groups.lengthUnit.bytes'
              )}
            </Typography.Text>
          </Flex>
        </>
      )}
      {rows.length > 1 && (
        <Button
          type="text"
          size="small"
          icon={<MinusCircleOutlined />}
          style={{ marginInlineStart: 'auto' }}
          aria-label={removeLabel}
          title={removeLabel}
          onClick={remove}
        />
      )}
    </Flex>
  );
}

interface ConditionsProps {
  rows: RuleCondition[];
  onChange: (rows: RuleCondition[]) => void;
}

export default function RuleConditions({ rows, onChange }: ConditionsProps) {
  const { styles } = useStyles();
  const intl = useIntl();
  return (
    <Flex vertical gap="var(--ant-margin-xs)">
      <Flex align="center" gap="var(--ant-margin-xs)" wrap>
        <Typography.Text strong>
          {intl.formatMessage({ id: 'routes.lb.ruleEditor.conditions' })}
        </Typography.Text>
        <Typography.Text
          type="secondary"
          style={{ fontSize: 'var(--ant-font-size-sm)' }}
        >
          {intl.formatMessage({ id: 'routes.lb.ruleEditor.all' })}
        </Typography.Text>
        <Button
          type="link"
          icon={<PlusOutlined />}
          className={styles.add}
          style={{ marginInlineStart: 'auto' }}
          onClick={() =>
            onChange([...rows, newCondition(availableKinds(rows)[0])])
          }
        >
          {intl.formatMessage({ id: 'routes.lb.ruleEditor.addCondition' })}
        </Button>
      </Flex>
      {/* Custom actions keep the add link in the heading and the last condition required. */}
      <MetadataList
        label={null}
        disabled
        dataList={rows}
        styles={{
          wrapper: { border: 0, padding: 0 },
          item: { marginBottom: 'var(--ant-margin-xs)' }
        }}
      >
        {(_, index) => (
          <ConditionRow
            rows={rows}
            index={index}
            update={(next) =>
              onChange(rows.map((item, i) => (i === index ? next : item)))
            }
            remove={() => onChange(rows.filter((_, i) => i !== index))}
          />
        )}
      </MetadataList>
    </Flex>
  );
}
