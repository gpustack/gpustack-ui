import { DownOutlined, RightOutlined } from '@ant-design/icons';
import { HeadlessCollapse } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Col, Flex, Row, Segmented, Typography } from 'antd';
import { createStyles } from 'antd-style';
import { round } from 'lodash';
import React, { useId, useState } from 'react';
import { loadAxisLabelId } from '../../config';
import { useDetailContext } from '../../config/detail-context';
import type {
  BenchmarkModalityStats,
  BenchmarkRequestModalities
} from '../../config/detail-types';
import { IMAGE_DATASET } from '../../config/image-dataset';
import { requestAccounting } from '../../utils/request-accounting';
import { recordedNumber } from '../../utils/stage-detail-metrics';
import StageStatisticsTable from './stage-statistics-table';
import { SectionTitle } from './ui';

const useStyles = createStyles(({ css }) => ({
  box: css`
    container-type: inline-size;
    min-width: 0;
    .stage-meta {
      padding-bottom: var(--ant-padding, 16px);
      margin-bottom: var(--ant-margin-lg, 24px);
      border-bottom: 1px solid var(--ant-color-border-secondary);
    }
    .meta-label,
    .meta-unit,
    .request-size-note {
      color: var(--ant-color-text-secondary);
      font-size: 12px;
    }
    .meta-value {
      color: var(--ant-color-text);
      font-size: 13px;
      font-weight: 500;
      font-variant-numeric: tabular-nums;
    }
    .meta-status {
      font-size: 12px;
      color: var(--color-status-error-text);
    }
    .load-col,
    .latency-col {
      min-width: 0;
    }
    .latency-col {
      border-top: 1px solid var(--ant-color-border-secondary);
      padding-top: var(--ant-padding-lg, 24px);
      margin-top: var(--ant-margin-lg, 24px);
    }
    .request-size {
      border-top: 1px solid var(--ant-color-border-secondary);
      margin-top: var(--ant-margin-lg, 24px);
      padding-top: var(--ant-padding-sm, 12px);
    }
    .request-size-toggle {
      padding: 0;
      height: auto;
    }
    .request-size-table {
      padding-top: var(--ant-padding-sm, 12px);
    }
    @container (min-width: 1520px) {
      .load-col {
        flex: 0 0 36%;
        max-width: 36%;
        padding-inline-end: 40px;
      }
      .latency-col {
        flex: 0 0 64%;
        max-width: 64%;
        border-top: none;
        border-inline-start: 1px solid var(--ant-color-border-secondary);
        padding-top: 0;
        padding-inline-start: 40px;
        margin-top: 0;
      }
    }
  `
}));

const MetricsResult: React.FC<{ data?: any }> = (props) => {
  const { styles } = useStyles();
  const { detailData } = useDetailContext();
  const aggregate = props.data ?? detailData;
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });
  const [requestSizeOpen, setRequestSizeOpen] = useState(false);
  const requestSizeId = useId();
  const [selected, setSelected] = useState<'all' | 'image' | 'text'>('all');
  const isImageRun = detailData?.dataset_name === IMAGE_DATASET;
  const showModality = props.data != null && isImageRun;
  const modality = showModality ? selected : 'all';
  const imageTokens = isImageRun && modality !== 'text';
  const benchmark =
    aggregate?.raw_metrics?.benchmarks?.[0] ?? aggregate?.raw_metrics;
  const modalities: BenchmarkRequestModalities | undefined =
    benchmark?.request_modalities;
  const rawImageRequests = recordedNumber(modalities?.image?.request_total);
  const rawTextRequests = recordedNumber(modalities?.text?.request_total);
  const hasRecordedModality =
    modalities != null && (rawImageRequests != null || rawTextRequests != null);
  const observed: BenchmarkModalityStats | undefined =
    modality === 'all'
      ? undefined
      : (modalities?.[modality] ??
        (hasRecordedModality
          ? { request_total: 0, request_successful: 0 }
          : undefined));
  const data = modality === 'all' ? aggregate : observed;
  const {
    successful: success,
    errored: failed,
    unplannedIncomplete: incomplete,
    total,
    cancelledAtBoundary,
    successRate
  } = requestAccounting(data);
  const duration = recordedNumber(benchmark?.duration);
  const target =
    recordedNumber(aggregate?.rate) ??
    (props.data == null ? recordedNumber(aggregate?.request_rate) : null);
  const missingModality =
    modality === 'all'
      ? null
      : !observed || total == null
        ? 'benchmark.detail.image.modalitiesUnavailable'
        : total === 0
          ? 'benchmark.detail.image.noRequests'
          : null;
  const measuredImageSeed = showModality
    ? recordedNumber(benchmark?.image_workload?.seed)
    : null;
  const imageRequests =
    rawImageRequests ??
    (hasRecordedModality && modalities?.image == null ? 0 : null);
  const textRequests =
    rawTextRequests ??
    (hasRecordedModality && modalities?.text == null ? 0 : null);
  const textOnlyStage =
    showModality &&
    imageRequests === 0 &&
    textRequests != null &&
    textRequests > 0;
  const actualImageRatio =
    imageRequests != null &&
    textRequests != null &&
    imageRequests + textRequests > 0
      ? intl.formatNumber(imageRequests / (imageRequests + textRequests), {
          style: 'percent',
          maximumFractionDigits: 1
        })
      : null;
  const count = (value: number | null) =>
    value == null
      ? '-'
      : value.toLocaleString(undefined, { maximumFractionDigits: 0 });
  const isConcurrency =
    loadAxisLabelId(detailData) === 'benchmark.form.concurrency';
  const meta = (
    key: string,
    label: string,
    value: React.ReactNode,
    unit?: string
  ) => (
    <Flex key={key} align="baseline" gap={8} wrap className="meta-item">
      <span className="meta-label">{label}</span>
      <span className="meta-value">{value}</span>
      {unit && <span className="meta-unit">{unit}</span>}
    </Flex>
  );

  return (
    <div className={styles.box}>
      <Flex
        wrap
        gap="8px 24px"
        align="center"
        className="stage-meta"
        role="group"
        aria-label={t('benchmark.detail.result.basic')}
      >
        {target != null &&
          meta(
            'target',
            t(
              isConcurrency
                ? 'benchmark.detail.stage.configuredConcurrency'
                : 'benchmark.detail.stage.configuredRate'
            ),
            target,
            t(
              isConcurrency
                ? 'benchmark.table.best.unit.concurrency'
                : 'benchmark.table.best.unit.rate'
            )
          )}
        {meta(
          'requests',
          t('benchmark.detail.statistics.successTotal'),
          <Flex wrap gap={4}>
            <span>
              {count(success)} / {count(total)}
            </span>
            {failed != null && failed > 0 && (
              <span className="meta-status">
                · {count(failed)} {t('benchmark.detail.requests.failed')}
              </span>
            )}
            {incomplete != null && incomplete > 0 && (
              <span className="meta-status">
                · {count(incomplete)}{' '}
                {t('benchmark.detail.requests.incomplete')}
              </span>
            )}
            {cancelledAtBoundary > 0 && (
              <span className="meta-label">
                · {count(cancelledAtBoundary)}{' '}
                {t('benchmark.detail.requests.samplingCancelled')}
              </span>
            )}
          </Flex>
        )}
        {modality !== 'all' &&
          successRate != null &&
          meta(
            'successRate',
            t('benchmark.detail.image.successShare'),
            intl.formatNumber(successRate, {
              style: 'percent',
              maximumFractionDigits: 1
            })
          )}
        {showModality &&
          modality === 'all' &&
          actualImageRatio != null &&
          meta(
            'actualImageRatio',
            t('benchmark.detail.image.actualShare'),
            actualImageRatio
          )}
        {modality === 'image' &&
          [
            ['image_count', 'count'],
            ['image_pixels', 'pixels'],
            ['image_bytes', 'bytes']
          ].map(([field, label]) => {
            const value = recordedNumber(
              observed?.[
                field as 'image_count' | 'image_pixels' | 'image_bytes'
              ]
            );
            return value == null
              ? null
              : meta(field, t(`benchmark.detail.image.${label}`), count(value));
          })}
        {measuredImageSeed != null &&
          meta(
            'imageSeed',
            t('benchmark.detail.image.stageSeed'),
            measuredImageSeed
          )}
        {meta(
          'duration',
          t('benchmark.detail.result.duration'),
          duration == null ? '-' : round(duration, 2).toLocaleString(),
          's'
        )}
      </Flex>
      {textOnlyStage && (
        <Typography.Text
          type="secondary"
          style={{ display: 'block', marginBottom: 12 }}
        >
          {t('benchmark.detail.image.textOnlyStage')}
        </Typography.Text>
      )}
      <Row>
        <Col span={24} className="load-col">
          <Flex
            align="center"
            justify="space-between"
            gap={10}
            wrap
            style={{ marginBottom: 12 }}
          >
            <SectionTitle
              style={{ fontSize: 13, fontWeight: 500, marginBottom: 0 }}
            >
              {t('benchmark.detail.statistics.load')}
            </SectionTitle>
            {showModality && (
              <Segmented
                value={modality}
                size="small"
                aria-label={t('benchmark.detail.image.requestType')}
                options={(['all', 'image', 'text'] as const).map((value) => ({
                  value,
                  label: t(`benchmark.detail.image.${value}`)
                }))}
                onChange={setSelected}
              />
            )}
          </Flex>
          {missingModality ? (
            <Typography.Text type="secondary">
              {t(missingModality)}
            </Typography.Text>
          ) : (
            <StageStatisticsTable
              kind="load"
              data={data}
              imageTokens={imageTokens}
            />
          )}
        </Col>
        {!missingModality && (
          <Col span={24} className="latency-col">
            <SectionTitle
              style={{ fontSize: 13, fontWeight: 500, marginBottom: 12 }}
            >
              {t('benchmark.detail.statistics.latency')}
            </SectionTitle>
            <StageStatisticsTable
              kind="latency"
              data={data}
              requestModality={modality !== 'all'}
            />
          </Col>
        )}
      </Row>
      {modality === 'all' && (
        <div className="request-size">
          <Button
            type="link"
            size="small"
            className="request-size-toggle"
            icon={requestSizeOpen ? <DownOutlined /> : <RightOutlined />}
            onClick={() => setRequestSizeOpen((open) => !open)}
            aria-label={t('benchmark.detail.statistics.requestSize')}
            aria-expanded={requestSizeOpen}
            aria-controls={requestSizeId}
          >
            <Flex align="center" wrap gap={8}>
              <span>{t('benchmark.detail.statistics.requestSize')}</span>
              <span className="request-size-note">
                {t('benchmark.detail.statistics.requestSizeNote')}
              </span>
            </Flex>
          </Button>
          <div id={requestSizeId}>
            <HeadlessCollapse open={requestSizeOpen}>
              {requestSizeOpen && (
                <div className="request-size-table">
                  <StageStatisticsTable
                    kind="tokens"
                    data={data}
                    imageTokens={imageTokens}
                  />
                </div>
              )}
            </HeadlessCollapse>
          </div>
        </div>
      )}
    </div>
  );
};

export default MetricsResult;
