import { formatLargeNumber } from '@/utils';
import { useAccess, useIntl } from '@umijs/max';
import { Segmented } from 'antd';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import AuditLink from '../components/audit-link';
import DailyUsage from '../components/daily-usage';
import ExportData from '../components/export-data';
import FilterBar from '../components/filter-bar';
import MetricLabel from '../components/metric-label';
import UsageKpiCards, {
  type UsageKpiCardItem
} from '../components/usage-kpi-cards';
import { groupByOptions } from '../config';
import useExportTable from '../hooks/use-export-table';
import { useUsageFilters } from '../hooks/use-usage-filters';
import useQueryUsageMetaData from '../services/use-query-meta-data';
import {
  API_REQUESTS_METRIC,
  formatAudioSeconds,
  formatImagePixels,
  formatVideoSeconds,
  getDefaultMediaMetric,
  getMediaMetricOptions,
  getOperationsForModality,
  type MediaModality
} from '../utils/media-usage';
import MediaBreakdownTabs from './components/media-breakdown-tabs';

type DateType = 'date' | 'week' | 'month' | 'quarter' | 'year';

const resolveNextGroupBy = (
  nextModality: MediaModality,
  nextMetric: string,
  currentGroupBy: string | null,
  supportsOperationGroupBy: boolean
): string | null => {
  if (
    nextModality === 'all' &&
    nextMetric === API_REQUESTS_METRIC &&
    supportsOperationGroupBy
  ) {
    return 'operation';
  }
  if (currentGroupBy === 'operation') {
    return null;
  }
  return currentGroupBy;
};

const MediaTab: React.FC = () => {
  const intl = useIntl();
  const access = useAccess();
  const { exportTable, exporting: exportingTable } = useExportTable();
  const [modality, setModality] = useState<MediaModality>('all');
  const [openExportModal, setOpenExportModal] = useState(false);
  const [breakdownRefreshKey, setBreakdownRefreshKey] = useState(0);
  const [breakdownPageResetKey, setBreakdownPageResetKey] = useState(0);

  const [chartFilters, setChartFilters] = useState<{
    metric: string;
    group_by: string | null;
    granularity: string;
  }>({
    metric: API_REQUESTS_METRIC,
    group_by: 'operation',
    granularity: 'day'
  });

  const { detailData: metaData, fetchData: fetchMetaData } =
    useQueryUsageMetaData();

  const supportsOperationGroupBy = useMemo(
    () =>
      metaData.group_bys.length === 0 ||
      metaData.group_bys.some((item) => item.key === 'operation'),
    [metaData.group_bys]
  );

  const chartGroupByOptions = useMemo(() => {
    if (
      modality === 'all' &&
      chartFilters.metric === API_REQUESTS_METRIC &&
      supportsOperationGroupBy
    ) {
      return [
        { label: 'usage.media.col.type', value: 'operation' },
        ...groupByOptions
      ];
    }
    return groupByOptions;
  }, [chartFilters.metric, modality, supportsOperationGroupBy]);

  const mediaBaseFilters = useMemo(
    () => ({
      operations: getOperationsForModality(modality, metaData.operations)
    }),
    [modality, metaData.operations]
  );

  const chartMetricOptions = useMemo(
    () => getMediaMetricOptions(modality, metaData.metrics),
    [modality, metaData.metrics]
  );

  const summaryColumns = useMemo(
    () => [
      {
        title: intl.formatMessage({ id: 'usage.filter.apiRequests' }),
        dataIndex: 'api_requests',
        key: 'api_requests'
      },
      {
        title: intl.formatMessage({ id: 'usage.media.metric.imageCount' }),
        dataIndex: 'image_count',
        key: 'image_count'
      },
      {
        title: intl.formatMessage({ id: 'usage.media.metric.imagePixels' }),
        dataIndex: 'image_pixels',
        key: 'image_pixels'
      },
      {
        title: intl.formatMessage({ id: 'usage.media.metric.videoCount' }),
        dataIndex: 'video_count',
        key: 'video_count'
      },
      {
        title: intl.formatMessage({ id: 'usage.media.metric.videoSeconds' }),
        dataIndex: 'video_seconds',
        key: 'video_seconds'
      },
      {
        title: intl.formatMessage({
          id: 'usage.media.metric.audioCharacters'
        }),
        dataIndex: 'audio_characters',
        key: 'audio_characters'
      },
      {
        title: intl.formatMessage({ id: 'usage.media.metric.audioSeconds' }),
        dataIndex: 'audio_seconds',
        key: 'audio_seconds'
      },
      {
        title: intl.formatMessage({ id: 'usage.filter.modelsUsed' }),
        dataIndex: 'models_called',
        key: 'models_called'
      }
    ],
    [intl]
  );

  const { filters, commonFilters, fetchData, timeSeriesData, filterBar } =
    useUsageFilters({
      initialScope: access.canSeeOrgAdmin ? 'all' : 'self',
      metaData,
      chartFilters,
      summaryColumns,
      baseFilters: mediaBaseFilters
    });

  const initialMediaOpsKeyRef = useRef(mediaBaseFilters.operations.join(','));

  useEffect(() => {
    fetchMetaData(mediaBaseFilters);
    fetchData(commonFilters, chartFilters, mediaBaseFilters);
  }, []);

  // If the server declares a different set of `domain === 'media'` operations
  // once `/usage/meta` resolves, refresh the All overview with that exact list.
  useEffect(() => {
    if (modality !== 'all' || metaData.operations.length === 0) return;
    const nextKey = mediaBaseFilters.operations.join(',');
    if (nextKey !== initialMediaOpsKeyRef.current) {
      initialMediaOpsKeyRef.current = nextKey;
      fetchData(commonFilters, chartFilters, mediaBaseFilters);
    }
  }, [mediaBaseFilters, metaData.operations.length, modality]);

  useEffect(() => {
    if (!supportsOperationGroupBy && chartFilters.group_by === 'operation') {
      const next = { ...chartFilters, group_by: null };
      setChartFilters(next);
      fetchData(commonFilters, next, mediaBaseFilters);
    }
  }, [supportsOperationGroupBy]);

  // Prune any selected model (route) that is no longer present in the newly
  // fetched modality's option list so switching Image -> Video doesn't leave
  // an image model pinned and yielding an empty view.
  useEffect(() => {
    if (commonFilters.routes.length === 0) return;
    const validRouteValues = new Set(metaData.routes.map((item) => item.value));
    const pruned = commonFilters.routes.filter((val) =>
      validRouteValues.has(val)
    );
    if (pruned.length !== commonFilters.routes.length) {
      filterBar.onRoutesChange(pruned);
    }
  }, [metaData.routes]);

  const handleModalityChange = (nextModality: MediaModality) => {
    setModality(nextModality);
    const nextBaseFilters = {
      operations: getOperationsForModality(nextModality, metaData.operations)
    };
    const nextMetricOptions = getMediaMetricOptions(
      nextModality,
      metaData.metrics
    );
    const nextMetric = getDefaultMediaMetric(nextModality, nextMetricOptions);
    const nextGroupBy = resolveNextGroupBy(
      nextModality,
      nextMetric,
      chartFilters.group_by,
      supportsOperationGroupBy
    );
    const nextChartFilters = {
      ...chartFilters,
      metric: nextMetric,
      group_by: nextGroupBy
    };
    setChartFilters(nextChartFilters);
    fetchMetaData(nextBaseFilters);
    fetchData(commonFilters, nextChartFilters, nextBaseFilters);
    setBreakdownPageResetKey((prev) => prev + 1);
  };

  const handleModalityChangeRef = useRef(handleModalityChange);
  handleModalityChangeRef.current = handleModalityChange;

  const handleChartFilterChange = (type: string, value: string | null) => {
    let next = { ...chartFilters, [type]: value };
    if (type === 'metric') {
      if (
        modality === 'all' &&
        value === API_REQUESTS_METRIC &&
        supportsOperationGroupBy &&
        !chartFilters.group_by
      ) {
        next = { ...next, group_by: 'operation' };
      } else if (
        value !== API_REQUESTS_METRIC &&
        chartFilters.group_by === 'operation'
      ) {
        next = { ...next, group_by: null };
      }
    }
    setChartFilters(next);
    fetchData(commonFilters, next);
  };

  const summaryCards: UsageKpiCardItem[] = useMemo(() => {
    const summary = timeSeriesData?.summary || {
      input_tokens: 0,
      output_tokens: 0,
      total_tokens: 0,
      api_requests: 0,
      models_called: 0,
      image_count: 0,
      image_pixels: 0,
      video_count: 0,
      video_seconds: 0,
      video_unknown_duration_requests: 0,
      audio_characters: 0,
      audio_seconds: 0,
      audio_unknown_duration_requests: 0
    };

    const imageCount = summary.image_count ?? 0;
    const imagePixels = summary.image_pixels ?? 0;
    const videoCount = summary.video_count ?? 0;
    const videoSeconds = summary.video_seconds ?? 0;
    const videoUnknownDuration = summary.video_unknown_duration_requests ?? 0;
    const audioChars = summary.audio_characters ?? 0;
    const audioSeconds = summary.audio_seconds ?? 0;
    const audioUnknownDuration = summary.audio_unknown_duration_requests ?? 0;

    const appendUnknownHint = (base: string | undefined, unknown: number) => {
      if (unknown <= 0) return base;
      const hint = intl.formatMessage(
        { id: 'usage.media.tip.unknownDurationRequests' },
        { count: intl.formatNumber(unknown) }
      );
      return base ? `${base} (${hint})` : hint;
    };

    if (modality === 'image') {
      return [
        {
          key: 'image_count',
          value: String(formatLargeNumber(imageCount)),
          title: intl.formatMessage({ id: 'usage.media.metric.imageCount' })
        },
        {
          key: 'image_pixels',
          value: imagePixels > 0 ? formatImagePixels(imagePixels) : '0',
          title: (
            <MetricLabel
              text={intl.formatMessage({
                id: 'usage.media.metric.imagePixels'
              })}
              tooltip={
                imagePixels > 0
                  ? `${intl.formatNumber(imagePixels)} px`
                  : intl.formatMessage({ id: 'usage.media.tip.imagePixels' })
              }
            />
          )
        },
        {
          key: 'api_requests',
          value: String(formatLargeNumber(summary.api_requests ?? 0)),
          title: intl.formatMessage({ id: 'usage.filter.apiRequests' })
        },
        {
          key: 'models_called',
          value: (summary.models_called ?? 0).toString(),
          title: intl.formatMessage({ id: 'usage.filter.modelsUsed' })
        }
      ];
    }

    if (modality === 'video') {
      const videoDurationLabel =
        videoSeconds === 0 && videoUnknownDuration > 0
          ? '-'
          : formatVideoSeconds(videoSeconds);
      const videoDurationTip = appendUnknownHint(
        videoSeconds > 0
          ? `${intl.formatNumber(videoSeconds)}s`
          : intl.formatMessage({ id: 'usage.media.tip.videoSeconds' }),
        videoUnknownDuration
      );
      return [
        {
          key: 'video_count',
          value: String(formatLargeNumber(videoCount)),
          title: intl.formatMessage({ id: 'usage.media.metric.videoCount' })
        },
        {
          key: 'video_seconds',
          value: videoDurationLabel,
          title: (
            <MetricLabel
              text={intl.formatMessage({
                id: 'usage.media.metric.videoSeconds'
              })}
              tooltip={videoDurationTip}
            />
          )
        },
        {
          key: 'api_requests',
          value: String(formatLargeNumber(summary.api_requests ?? 0)),
          title: intl.formatMessage({ id: 'usage.filter.apiRequests' })
        },
        {
          key: 'models_called',
          value: (summary.models_called ?? 0).toString(),
          title: intl.formatMessage({ id: 'usage.filter.modelsUsed' })
        }
      ];
    }

    if (modality === 'audio_speech') {
      return [
        {
          key: 'audio_characters',
          value: String(formatLargeNumber(audioChars)),
          title: (
            <MetricLabel
              text={intl.formatMessage({
                id: 'usage.media.metric.audioCharacters'
              })}
              tooltip={
                audioChars > 0
                  ? intl.formatMessage(
                      { id: 'usage.media.unit.characters' },
                      { count: intl.formatNumber(audioChars) }
                    )
                  : intl.formatMessage({
                      id: 'usage.media.tip.audioCharacters'
                    })
              }
            />
          )
        },
        {
          key: 'api_requests',
          value: String(formatLargeNumber(summary.api_requests ?? 0)),
          title: intl.formatMessage({ id: 'usage.filter.apiRequests' })
        },
        {
          key: 'models_called',
          value: (summary.models_called ?? 0).toString(),
          title: intl.formatMessage({ id: 'usage.filter.modelsUsed' })
        }
      ];
    }

    if (modality === 'audio_transcription') {
      const audioDurationLabel =
        audioSeconds === 0 && audioUnknownDuration > 0
          ? '-'
          : formatAudioSeconds(audioSeconds);
      const audioDurationTip = appendUnknownHint(
        audioSeconds > 0
          ? `${intl.formatNumber(audioSeconds)}s`
          : intl.formatMessage({ id: 'usage.media.tip.audioSeconds' }),
        audioUnknownDuration
      );
      return [
        {
          key: 'audio_seconds',
          value: audioDurationLabel,
          title: (
            <MetricLabel
              text={intl.formatMessage({
                id: 'usage.media.metric.audioSeconds'
              })}
              tooltip={audioDurationTip}
            />
          )
        },
        {
          key: 'api_requests',
          value: String(formatLargeNumber(summary.api_requests ?? 0)),
          title: intl.formatMessage({ id: 'usage.filter.apiRequests' })
        },
        {
          key: 'models_called',
          value: (summary.models_called ?? 0).toString(),
          title: intl.formatMessage({ id: 'usage.filter.modelsUsed' })
        }
      ];
    }

    // All media overview: 4 clickable modality cards + API Requests + Models Used.
    const imageTooltip =
      imagePixels > 0
        ? `${intl.formatMessage(
            { id: 'usage.media.unit.images' },
            { count: intl.formatNumber(imageCount) }
          )} · ${formatImagePixels(imagePixels)}`
        : undefined;
    const videoBaseTooltip =
      videoSeconds > 0
        ? `${intl.formatMessage(
            { id: 'usage.media.unit.videos' },
            { count: intl.formatNumber(videoCount) }
          )} · ${formatVideoSeconds(videoSeconds)}`
        : undefined;
    const videoTooltip = appendUnknownHint(
      videoBaseTooltip,
      videoUnknownDuration
    );
    const sttTooltip = appendUnknownHint(
      audioSeconds > 0
        ? `${intl.formatNumber(audioSeconds)}s`
        : intl.formatMessage({ id: 'usage.media.tip.audioSeconds' }),
      audioUnknownDuration
    );

    return [
      {
        key: 'image_count',
        value: String(formatLargeNumber(imageCount)),
        onClick: () => handleModalityChangeRef.current('image'),
        title: imageTooltip ? (
          <MetricLabel
            text={intl.formatMessage({ id: 'usage.media.metric.imageCount' })}
            tooltip={imageTooltip}
          />
        ) : (
          intl.formatMessage({ id: 'usage.media.metric.imageCount' })
        )
      },
      {
        key: 'video_count',
        value: String(formatLargeNumber(videoCount)),
        onClick: () => handleModalityChangeRef.current('video'),
        title: videoTooltip ? (
          <MetricLabel
            text={intl.formatMessage({ id: 'usage.media.metric.videoCount' })}
            tooltip={videoTooltip}
          />
        ) : (
          intl.formatMessage({ id: 'usage.media.metric.videoCount' })
        )
      },
      {
        key: 'audio_characters',
        value: String(formatLargeNumber(audioChars)),
        onClick: () => handleModalityChangeRef.current('audio_speech'),
        title: (
          <MetricLabel
            text={intl.formatMessage({
              id: 'usage.media.metric.audioCharacters'
            })}
            tooltip={
              audioChars > 0
                ? intl.formatMessage(
                    { id: 'usage.media.unit.characters' },
                    { count: intl.formatNumber(audioChars) }
                  )
                : intl.formatMessage({
                    id: 'usage.media.tip.audioCharacters'
                  })
            }
          />
        )
      },
      {
        key: 'audio_seconds',
        value:
          audioSeconds === 0 && audioUnknownDuration > 0
            ? '-'
            : formatAudioSeconds(audioSeconds),
        onClick: () => handleModalityChangeRef.current('audio_transcription'),
        title: (
          <MetricLabel
            text={intl.formatMessage({ id: 'usage.media.metric.audioSeconds' })}
            tooltip={sttTooltip}
          />
        )
      },
      {
        key: 'api_requests',
        value: String(formatLargeNumber(summary.api_requests ?? 0)),
        title: intl.formatMessage({ id: 'usage.filter.apiRequests' })
      },
      {
        key: 'models_called',
        value: (summary.models_called ?? 0).toString(),
        title: intl.formatMessage({ id: 'usage.filter.modelsUsed' })
      }
    ];
  }, [intl, modality, timeSeriesData?.summary]);

  const breakdownDateRange = useMemo(
    () => ({
      start_date: commonFilters.start_date,
      end_date: commonFilters.end_date
    }),
    [commonFilters.end_date, commonFilters.start_date]
  );

  const handlePickerChange = (picker: DateType) => {
    setChartFilters((prev) => ({
      ...prev,
      granularity: picker === 'date' ? 'day' : picker
    }));
  };

  const handleSearch = () => {
    filterBar.handleSearch();
    setBreakdownRefreshKey((prev) => prev + 1);
  };

  const handleBreakdownPageReset = () => {
    setBreakdownPageResetKey((prev) => prev + 1);
  };

  const modalityOptions = useMemo(
    () => [
      {
        label: intl.formatMessage({ id: 'usage.media.filter.all' }),
        value: 'all'
      },
      {
        label: intl.formatMessage({ id: 'usage.media.filter.image' }),
        value: 'image'
      },
      {
        label: intl.formatMessage({ id: 'usage.media.filter.video' }),
        value: 'video'
      },
      {
        label: intl.formatMessage({ id: 'usage.media.filter.textToSpeech' }),
        value: 'audio_speech'
      },
      {
        label: intl.formatMessage({ id: 'usage.media.filter.speechToText' }),
        value: 'audio_transcription'
      }
    ],
    [intl]
  );

  return (
    <div>
      <FilterBar
        {...filterBar}
        prefix={
          <Segmented
            style={{ flexShrink: 0 }}
            options={modalityOptions}
            value={modality}
            onChange={(val) => handleModalityChange(val as MediaModality)}
          />
        }
        onScopeChange={(value) => {
          filterBar.onScopeChange(value);
          handleBreakdownPageReset();
        }}
        onDateChange={(dates, dateStrings) => {
          filterBar.onDateChange(dates, dateStrings);
          handleBreakdownPageReset();
        }}
        onRoutesChange={(value) => {
          filterBar.onRoutesChange(value);
          handleBreakdownPageReset();
        }}
        onUsersChange={(value) => {
          filterBar.onUsersChange(value);
          handleBreakdownPageReset();
        }}
        onApiKeysChange={(value) => {
          filterBar.onApiKeysChange(value);
          handleBreakdownPageReset();
        }}
        onOrganizationsChange={(value) => {
          filterBar.onOrganizationsChange(value);
          handleBreakdownPageReset();
        }}
        onUserGroupsChange={(value) => {
          filterBar.onUserGroupsChange(value);
          handleBreakdownPageReset();
        }}
        handleSearch={handleSearch}
        handlePickerChange={handlePickerChange}
        exportingTable={exportingTable}
        onExportTable={() =>
          exportTable({
            filters,
            dateRange: breakdownDateRange,
            scope: commonFilters.scope
          })
        }
        onExportChart={() => setOpenExportModal(true)}
      />
      <div className="m-t-16 m-b-16">
        <UsageKpiCards dataList={summaryCards} />
      </div>
      <DailyUsage
        timeSeriesData={timeSeriesData}
        chartTitle={
          modality === 'all'
            ? intl.formatMessage({
                id: 'usage.media.chart.requestDistribution'
              })
            : undefined
        }
        metric={chartFilters.metric}
        metricOptions={chartMetricOptions}
        groupBy={chartFilters.group_by}
        groupByOptions={chartGroupByOptions}
        granularity={chartFilters.granularity}
        startDate={commonFilters.start_date}
        endDate={commonFilters.end_date}
        onMetricChange={(value) => handleChartFilterChange('metric', value)}
        onGroupByChange={(value) => handleChartFilterChange('group_by', value)}
        onGranularityChange={(value) =>
          handleChartFilterChange('granularity', value)
        }
      />
      <MediaBreakdownTabs
        modality={modality}
        filters={filters}
        dateRange={breakdownDateRange}
        scope={commonFilters.scope}
        pageResetKey={breakdownPageResetKey}
        refreshKey={breakdownRefreshKey}
        extraContent={
          <AuditLink
            filters={filters}
            dateRange={breakdownDateRange}
            scope={commonFilters.scope}
            operations={mediaBaseFilters.operations}
          />
        }
      />
      <ExportData
        metaData={metaData}
        granularity={chartFilters.granularity}
        initialScope={commonFilters.scope}
        commonFilters={commonFilters}
        baseFilters={mediaBaseFilters}
        open={openExportModal}
        handlePickerChange={handlePickerChange}
        onCancel={() => setOpenExportModal(false)}
        initialState={{
          activeRoutes: filterBar.selectedRoutes,
          activeApiKeys: filterBar.activeApiKeys,
          users: commonFilters.users,
          start_date: commonFilters.start_date,
          end_date: commonFilters.end_date
        }}
      />
    </div>
  );
};

export default MediaTab;
