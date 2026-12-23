import { EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons';
import { CopyButton, TextAttribute, ThemeTag } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Flex, Typography } from 'antd';
import { useState } from 'react';
import { formatGPUTypeAllocation } from '../../../components/instance-cells/vgpu-info';
import type {
  GPUTypeSelector,
  ListItem,
  RoleSpec,
  ScalingSchedule
} from '../../../config/types';
import { hasScalingScheduleConfig } from '../../../forms/scaling-schedule';
import {
  formatEnvEntries,
  formatLoraAdapter,
  formatRecordTags,
  formatScalingRuleSummary
} from '../utils/formatters';

export const descriptionStyles = {
  label: {
    alignItems: 'center',
    minHeight: 28,
    maxWidth: '45%',
    overflowWrap: 'anywhere'
  },
  content: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    minWidth: 0,
    overflowWrap: 'anywhere',
    textAlign: 'end'
  }
} as const;

export const verticalDescriptionStyles = {
  label: {
    fontSize: 12,
    lineHeight: 1.4,
    overflowWrap: 'anywhere'
  },
  content: {
    alignItems: 'center',
    minHeight: 24,
    minWidth: 0,
    overflowWrap: 'anywhere'
  }
} as const;

export const MASKED_SECRET = '••••••••';

const tagStyle = {
  marginInlineEnd: 0,
  height: 'auto',
  maxWidth: '100%',
  whiteSpace: 'normal',
  overflowWrap: 'anywhere'
} as const;

const codeTagStyle = {
  ...tagStyle,
  fontFamily: 'var(--ant-font-family-code)',
  fontSize: 'var(--font-size-code)'
} as const;

export const ParameterBlock = ({
  text,
  ariaLabel
}: {
  text: string;
  ariaLabel?: string;
}) => (
  <Flex
    align="flex-start"
    justify="space-between"
    gap={8}
    style={{
      padding: 'var(--ant-padding-xs) var(--ant-padding-sm)',
      background: 'var(--ant-color-fill-quaternary)',
      border: '1px solid var(--ant-color-border-secondary)',
      borderRadius: 'var(--ant-border-radius)'
    }}
  >
    <Typography.Paragraph
      aria-label={ariaLabel}
      style={{
        margin: 0,
        minWidth: 0,
        flex: 1,
        fontFamily: 'var(--ant-font-family-code)',
        fontSize: 'var(--font-size-code)',
        whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere'
      }}
    >
      {text || '—'}
    </Typography.Paragraph>
    {text && <CopyButton text={text} size="small" />}
  </Flex>
);

export const EnvBlock = ({
  env,
  ariaLabel
}: {
  env?: Record<string, any> | null;
  ariaLabel?: string;
}) => {
  const intl = useIntl();
  const [revealedValues, setRevealedValues] = useState<Record<string, string>>(
    {}
  );
  const entries = formatEnvEntries(env);

  if (!entries.length) {
    return <ParameterBlock text="" ariaLabel={ariaLabel} />;
  }

  const isEntryRevealed = (entry: { key: string; value: string }) =>
    Object.prototype.hasOwnProperty.call(revealedValues, entry.key) &&
    revealedValues[entry.key] === entry.value;

  const toggleReveal = (entry: { key: string; value: string }) => {
    setRevealedValues((prev) => {
      if (
        Object.prototype.hasOwnProperty.call(prev, entry.key) &&
        prev[entry.key] === entry.value
      ) {
        const next = { ...prev };
        delete next[entry.key];
        return next;
      }
      return { ...prev, [entry.key]: entry.value };
    });
  };

  const maskedCopyText = entries
    .map((entry) => {
      const value =
        entry.sensitive && entry.value !== '' ? MASKED_SECRET : entry.value;
      return `${entry.key}=${value}`;
    })
    .join('\n');

  return (
    <Flex
      align="flex-start"
      justify="space-between"
      gap={8}
      aria-label={ariaLabel}
      style={{
        padding: 'var(--ant-padding-xs) var(--ant-padding-sm)',
        background: 'var(--ant-color-fill-quaternary)',
        border: '1px solid var(--ant-color-border-secondary)',
        borderRadius: 'var(--ant-border-radius)'
      }}
    >
      <Flex vertical gap={4} style={{ minWidth: 0, flex: 1 }}>
        {entries.map((entry) => {
          const needsMask = entry.sensitive && entry.value !== '';
          const isRevealed = needsMask && isEntryRevealed(entry);
          const displayValue =
            needsMask && !isRevealed ? MASKED_SECRET : entry.value;
          return (
            <Flex
              key={entry.key}
              align="center"
              justify="space-between"
              gap={8}
              style={{ minWidth: 0 }}
            >
              <Typography.Text
                style={{
                  fontFamily: 'var(--ant-font-family-code)',
                  fontSize: 'var(--font-size-code)',
                  overflowWrap: 'anywhere',
                  minWidth: 0,
                  flex: 1
                }}
              >
                {`${entry.key}=${displayValue}`}
              </Typography.Text>
              {needsMask && (
                <Flex align="center" gap={2} style={{ flexShrink: 0 }}>
                  {isRevealed && (
                    <CopyButton
                      text={entry.value}
                      size="small"
                      btnStyle={{ height: 22, width: 22, padding: 0 }}
                    />
                  )}
                  <Button
                    type="text"
                    size="small"
                    aria-label={intl.formatMessage(
                      {
                        id: isRevealed
                          ? 'modelMonitoring.hideSecretValue'
                          : 'modelMonitoring.revealSecretValue'
                      },
                      { key: entry.key }
                    )}
                    icon={
                      isRevealed ? <EyeInvisibleOutlined /> : <EyeOutlined />
                    }
                    onClick={() => toggleReveal(entry)}
                    style={{ flexShrink: 0, height: 22, width: 22, padding: 0 }}
                  />
                </Flex>
              )}
            </Flex>
          );
        })}
      </Flex>
      <CopyButton text={maskedCopyText} size="small" />
    </Flex>
  );
};

export const TagList = ({
  items,
  code = false,
  align = 'flex-end',
  empty = '—'
}: {
  items: string[];
  code?: boolean;
  align?: 'flex-start' | 'flex-end';
  empty?: string;
}) => {
  if (!items.length) return <>{empty}</>;
  return (
    <Flex gap={4} wrap justify={align} style={{ minWidth: 0 }}>
      {items.map((item, index) => (
        <ThemeTag
          key={`${item}-${index}`}
          style={code ? codeTagStyle : tagStyle}
        >
          {item}
        </ThemeTag>
      ))}
    </Flex>
  );
};

export const GPUAllocationValue = ({
  gpuSelector,
  gpuTypeSelector,
  gpuTypeDisplayNames,
  inherited = false,
  emptyLabel,
  align = 'flex-end'
}: {
  gpuSelector?: RoleSpec['gpu_selector'] | ListItem['gpu_selector'];
  gpuTypeSelector?: GPUTypeSelector | null;
  gpuTypeDisplayNames?: Record<string, string>;
  inherited?: boolean;
  emptyLabel?: string;
  align?: 'flex-start' | 'flex-end';
}) => {
  const intl = useIntl();
  const inheritedTag = inherited ? (
    <TextAttribute>
      {intl.formatMessage({ id: 'modelMonitoring.inherited' })}
    </TextAttribute>
  ) : null;

  if (gpuTypeSelector?.type) {
    const label = formatGPUTypeAllocation(
      intl,
      gpuTypeSelector,
      gpuTypeDisplayNames?.[gpuTypeSelector.type]
    );
    return (
      <Flex align="center" justify={align} gap={4} wrap>
        <ThemeTag style={tagStyle}>{label}</ThemeTag>
        {inheritedTag}
      </Flex>
    );
  }

  const gpuIds = (gpuSelector?.gpu_ids || []).filter(Boolean);
  if (gpuIds.length) {
    return (
      <Flex align="center" justify={align} gap={4} wrap>
        <TagList items={gpuIds} code align={align} />
        {inheritedTag}
      </Flex>
    );
  }

  const labelTags = formatRecordTags(gpuSelector?.label_selector);
  if (labelTags.length) {
    return (
      <Flex align="center" justify={align} gap={4} wrap>
        <TagList items={labelTags} code align={align} />
        {inheritedTag}
      </Flex>
    );
  }

  return (
    <>
      {emptyLabel ?? intl.formatMessage({ id: 'common.options.auto' })}
      {inheritedTag}
    </>
  );
};

export const LoraListValue = ({
  loraList,
  align = 'flex-end'
}: {
  loraList?: ListItem['lora_list'] | null;
  align?: 'flex-start' | 'flex-end';
}) => {
  const items = loraList || [];
  if (!items.length) return <>—</>;
  return (
    <Flex vertical gap={4} align={align} style={{ minWidth: 0 }}>
      {items.map((adapter, index) => {
        const { name, target } = formatLoraAdapter(adapter);
        return (
          <ThemeTag key={`${name}-${index}`} style={tagStyle}>
            {target ? `${name} · ${target}` : name}
          </ThemeTag>
        );
      })}
    </Flex>
  );
};

export const ScalingScheduleValue = ({
  schedule,
  align = 'flex-end'
}: {
  schedule?: ScalingSchedule | null;
  align?: 'flex-start' | 'flex-end';
}) => {
  const intl = useIntl();
  if (!schedule || !hasScalingScheduleConfig(schedule)) {
    return <>{intl.formatMessage({ id: 'common.button.disabled' })}</>;
  }

  const statusId = !schedule.enabled
    ? 'common.button.disabled'
    : schedule.paused
      ? 'models.scaling.paused'
      : 'common.button.enabled';
  const rules = schedule.rules || [];
  const textAlign = align === 'flex-start' ? 'start' : 'end';

  return (
    <Flex vertical gap={6} align={align} style={{ minWidth: 0 }}>
      <Flex align="center" justify={align} gap={6} wrap>
        <ThemeTag style={tagStyle}>
          {intl.formatMessage({ id: statusId })}
        </ThemeTag>
        {schedule.baseline_replicas != null && (
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {`${intl.formatMessage({ id: 'models.form.scaling.baseline' })}: ${schedule.baseline_replicas}`}
          </Typography.Text>
        )}
      </Flex>
      {rules.length > 0 && (
        <Flex vertical gap={4} align={align} style={{ minWidth: 0 }}>
          {rules.map((rule, index) => (
            <Typography.Text
              key={`${rule.start_cron}-${index}`}
              style={{
                fontSize: 12,
                overflowWrap: 'anywhere',
                textAlign
              }}
            >
              {formatScalingRuleSummary(intl, rule)}
            </Typography.Text>
          ))}
        </Flex>
      )}
    </Flex>
  );
};
