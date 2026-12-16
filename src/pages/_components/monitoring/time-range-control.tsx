import { QUICK_TIME_RANGES } from '@/pages/llmodels/detail/config';
import type {
  MonitoringCapabilities,
  MonitoringScope
} from '@/pages/llmodels/detail/config/types';
import {
  durationLabel,
  isFixedTimeRange,
  monitoringCapabilities,
  scopeTimeLabel,
  validateTimeRange
} from '@/pages/llmodels/detail/utils/time-range';
import { CalendarOutlined } from '@ant-design/icons';
import { BaseSelect } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import {
  Button,
  DatePicker,
  Flex,
  Grid,
  Modal,
  TimePicker,
  Tooltip,
  Typography
} from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useId, useState } from 'react';
import TimeRangePresets from './time-range-presets';

export interface TimeRangeControlProps {
  scope: Pick<MonitoringScope, 'window' | 'start' | 'end'>;
  changeScope: (
    patch: Partial<Pick<MonitoringScope, 'window' | 'start' | 'end'>>
  ) => void;
  capabilities?: { data: MonitoringCapabilities | null; stale: boolean };
  historyNote?: string;
  showRetention?: boolean;
  showLabel?: boolean;
  variant?: 'select' | 'presets';
}
const TimeRangeControl = ({
  scope,
  changeScope,
  capabilities,
  historyNote,
  showRetention = true,
  showLabel = true,
  variant = 'select'
}: TimeRangeControlProps) => {
  const intl = useIntl();
  const fieldId = useId();
  const screens = Grid.useBreakpoint();
  const limits = monitoringCapabilities(capabilities?.data);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const t = (key: string, values?: Record<string, string | number>) =>
    intl.formatMessage({ id: `modelMonitoring.${key}` }, values);
  const durationValues = {
    minimum: durationLabel(limits.min_query_seconds),
    maximum: durationLabel(limits.max_query_seconds)
  };
  const error = open
    ? validateTimeRange(draft?.[0]?.unix(), draft?.[1]?.unix(), limits)
    : null;
  const fixed = isFixedTimeRange(scope);
  const value = fixed ? 'custom' : scope.window;
  const customRangeHint = limits.supports_custom_range
    ? undefined
    : t('customRangeRequiresBackend');
  const options = [
    ...QUICK_TIME_RANGES.map(([window, seconds]) => ({
      value: window,
      label: window,
      disabled:
        seconds < limits.min_query_seconds || seconds > limits.max_query_seconds
    })),
    {
      value: 'custom',
      label: t('customTimeRange'),
      disabled: !limits.supports_custom_range
    }
  ];
  const retention =
    limits.retention_seconds != null
      ? t('retentionConfiguredTime', {
          duration: durationLabel(limits.retention_seconds)
        })
      : t('retentionUnknown');
  const openCustom = () => {
    if (!limits.supports_custom_range) return;
    const now = dayjs().startOf('second');
    const seconds =
      QUICK_TIME_RANGES.find(([value]) => value === scope.window)?.[1] || 3600;
    setDraft(
      fixed
        ? [dayjs(scope.start! * 1000), dayjs(scope.end! * 1000)]
        : [
            now.subtract(Math.min(limits.max_query_seconds, seconds), 'second'),
            now
          ]
    );
    setOpen(true);
  };
  const apply = () => {
    const start = draft?.[0]?.unix(),
      end = draft?.[1]?.unix();
    if (validateTimeRange(start, end, limits)) return;
    changeScope({ start: start!, end: end! });
    setOpen(false);
  };
  const selectRange = (next: string) => {
    const option = options.find((item) => item.value === next);
    if (!option || option.disabled) return;
    if (next === 'custom') openCustom();
    else if (next !== value) changeScope({ window: next });
  };
  const changeEndpoint = (
    index: 0 | 1,
    value: Dayjs | null,
    part: 'date' | 'time'
  ) => {
    if (!value) return;
    setDraft((current) => {
      const next: [Dayjs | null, Dayjs | null] = current
        ? [...current]
        : [null, null];
      const previous = next[index] || dayjs().startOf('second');
      // Date and time have separate compact panels; changing either keeps the
      // other part, including seconds, until the range is explicitly applied.
      next[index] =
        part === 'date'
          ? previous
              .date(1)
              .year(value.year())
              .month(value.month())
              .date(value.date())
          : previous
              .hour(value.hour())
              .minute(value.minute())
              .second(value.second());
      return next;
    });
  };
  return (
    <Flex
      vertical
      gap={4}
      style={{
        minWidth: variant === 'presets' ? 0 : showLabel ? 240 : 180,
        maxWidth: 460
      }}
    >
      {variant === 'presets' ? (
        <TimeRangePresets
          value={value}
          options={options}
          customRangeHint={customRangeHint}
          onChange={selectRange}
        />
      ) : (
        <Flex gap={8} align="center">
          {showLabel && (
            <label
              htmlFor={fieldId}
              style={{
                color: 'var(--ant-color-text-secondary)',
                whiteSpace: 'nowrap'
              }}
            >
              {t('window')}
            </label>
          )}
          <BaseSelect
            id={fieldId}
            aria-label={t('window')}
            value={value}
            style={{ minWidth: 140 }}
            options={options}
            onChange={selectRange}
          />
          <Tooltip title={customRangeHint || t('customTimeRange')}>
            <Button
              icon={<CalendarOutlined />}
              aria-label={t('customTimeRange')}
              disabled={!limits.supports_custom_range}
              onClick={openCustom}
            />
          </Tooltip>
        </Flex>
      )}
      {fixed && (
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {scopeTimeLabel(scope)}
        </Typography.Text>
      )}
      <Modal
        title={t('customTimeRange')}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={apply}
        okText={t('applyTimeRange')}
        okButtonProps={{ disabled: !!error || !limits.supports_custom_range }}
        destroyOnHidden
        width={600}
      >
        <Flex vertical gap={12}>
          {screens.xs ? (
            <Flex vertical gap={12}>
              {([0, 1] as const).map((index) => {
                const label = t(index === 0 ? 'rangeStart' : 'rangeEnd');
                return (
                  <Flex
                    vertical
                    gap={4}
                    key={index}
                    role="group"
                    aria-label={label}
                  >
                    <Typography.Text>{label}</Typography.Text>
                    <Flex gap={8}>
                      <DatePicker
                        aria-label={`${label} (YYYY-MM-DD)`}
                        value={draft?.[index]}
                        format="YYYY-MM-DD"
                        allowClear={false}
                        disabledDate={(date) =>
                          date.isAfter(dayjs().endOf('day'))
                        }
                        onChange={(value) =>
                          changeEndpoint(index, value, 'date')
                        }
                        style={{ flex: 1, minWidth: 0 }}
                      />
                      <TimePicker
                        aria-label={`${label} (HH:mm:ss)`}
                        value={draft?.[index]}
                        format="HH:mm:ss"
                        needConfirm={false}
                        allowClear={false}
                        onChange={(value) =>
                          changeEndpoint(index, value, 'time')
                        }
                        style={{ flex: 1, minWidth: 0 }}
                      />
                    </Flex>
                  </Flex>
                );
              })}
            </Flex>
          ) : (
            <DatePicker.RangePicker
              aria-label={t('customTimeRange')}
              showTime={{ format: 'HH:mm:ss' }}
              needConfirm={false}
              format="YYYY-MM-DD HH:mm:ss"
              placeholder={[t('rangeStart'), t('rangeEnd')]}
              value={draft}
              allowClear={false}
              onChange={(value) => setDraft(value)}
              disabledDate={(date) => date.isAfter(dayjs().endOf('day'))}
              style={{ width: '100%' }}
            />
          )}
          {error && (
            <Typography.Text type="danger" role="alert">
              {t(`timeRangeError.${error}`, durationValues)}
            </Typography.Text>
          )}
          <Typography.Text type="secondary">
            {t('queryRangeLimit', durationValues)}
            {showRetention && ` · ${retention}`}
            {showRetention &&
              limits.retention_size_based &&
              ` · ${t('retentionSizeBased')}`}
            {capabilities?.stale && ` · ${t('rangeCapabilityStale')}`}
          </Typography.Text>
          {showRetention && (
            <Typography.Text type="secondary">
              {t('retentionNotGuarantee')}
            </Typography.Text>
          )}
          <Typography.Text type="secondary">
            {t('fixedRangeRefresh')}
          </Typography.Text>
          <Typography.Text type="secondary">
            {historyNote || t('historicalScopeNote')}
          </Typography.Text>
        </Flex>
      </Modal>
    </Flex>
  );
};

export default TimeRangeControl;
