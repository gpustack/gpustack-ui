import { modelCategoriesMap } from '@/pages/llmodels/config/categories';
import { getGPUStackPlugin } from '@/plugins';
import { AutoTooltip } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import type { ColumnsType } from 'antd/es/table';
import { useMemo } from 'react';
import DeletedTag from '../../components/deleted-tag';
import type { BreakdownItem as ListItem } from '../../config/types';
import type { UsageModelsPluginColumn } from '../../hooks/use-models-columns';
import {
  formatAudioSeconds,
  formatImagePixels,
  formatVideoSeconds,
  hasImageUsage,
  hasVideoUsage,
  type MediaModality
} from '../../utils/media-usage';
import MediaCategoryTag from '../components/media-category-tag';
import MediaUsageCell from '../components/media-usage-cell';

export type MediaDimension = 'route' | 'user' | 'api_key';

type ColumnDef = ColumnsType<ListItem>[number];

const inferMediaCategories = (record: ListItem): string[] => {
  const categories: string[] = [];
  if (hasImageUsage(record)) {
    categories.push(modelCategoriesMap.image);
  }
  if (hasVideoUsage(record)) {
    categories.push(modelCategoriesMap.video);
  }
  if ((record.audio_characters ?? 0) > 0) {
    categories.push(modelCategoriesMap.text_to_speech);
  }
  if (
    (record.audio_seconds ?? 0) > 0 ||
    (record.audio_unknown_duration_requests ?? 0) > 0
  ) {
    categories.push(modelCategoriesMap.speech_to_text);
  }
  return categories;
};

const useMediaColumns = ({
  dimension,
  modality
}: {
  dimension: MediaDimension;
  modality: MediaModality;
}): ColumnDef[] => {
  const intl = useIntl();

  return useMemo(() => {
    const formatCount = (value?: number | null) =>
      typeof value === 'number' ? intl.formatNumber(value) : (value ?? '-');

    const formatPositiveCount = (value?: number | string | null) => {
      if (!value) return '-';
      return typeof value === 'number' ? intl.formatNumber(value) : value;
    };

    const entityColumns: ColumnDef[] = [];

    if (dimension === 'route') {
      entityColumns.push({
        title: intl.formatMessage({ id: 'common.table.name' }),
        dataIndex: ['route', 'label'],
        key: 'route_name',
        width: '26%',
        render: (text: string, record: ListItem) => (
          <span className="flex items-center gap-8">
            <AutoTooltip
              ghost
              style={{ maxWidth: 400 }}
              title={<span>{text}</span>}
            >
              <span
                className={
                  record.route?.deleted ? 'text-tertiary' : 'text-primary'
                }
              >
                {text}
              </span>
            </AutoTooltip>
            {record.route?.deleted && (
              <DeletedTag id={record.route?.identity?.current?.route_id} />
            )}
          </span>
        )
      });

      if (modality === 'all') {
        entityColumns.push({
          title: intl.formatMessage({ id: 'usage.media.col.type' }),
          key: 'category',
          width: '18%',
          render: (_: unknown, record: ListItem) => {
            const categories = inferMediaCategories(record);
            if (categories.length === 0) {
              return '-';
            }
            return (
              <span className="flex items-center flex-wrap gap-4">
                {categories.map((cat) => (
                  <MediaCategoryTag key={cat} categoryKey={cat} transparent />
                ))}
              </span>
            );
          }
        });
      }
    } else if (dimension === 'user') {
      entityColumns.push(
        {
          title: intl.formatMessage({ id: 'common.table.name' }),
          dataIndex: ['user', 'identity', 'value', 'user_name'],
          key: 'user_name',
          width: 200,
          render: (text: string, record: ListItem) => (
            <span className="flex items-center gap-8">
              <AutoTooltip
                ghost
                style={{ maxWidth: 400 }}
                title={<span>{text}</span>}
              >
                <span
                  className={
                    record.user?.deleted ? 'text-tertiary' : 'text-primary'
                  }
                >
                  {text}
                </span>
              </AutoTooltip>
              {record.user?.deleted && (
                <DeletedTag id={record.user?.identity?.current?.user_id} />
              )}
            </span>
          )
        },
        {
          title: intl.formatMessage({ id: 'usage.filter.modelsUsed' }),
          dataIndex: 'models_called',
          key: 'models_called',
          width: 130,
          sorter: true,
          render: (text: number) => (
            <AutoTooltip ghost style={{ maxWidth: 400 }}>
              <span className="tabular-nums">{formatPositiveCount(text)}</span>
            </AutoTooltip>
          )
        },
        {
          title: intl.formatMessage({ id: 'usage.table.user.apiKeysUsed' }),
          dataIndex: 'api_keys_used',
          key: 'api_keys_used',
          width: 140,
          sorter: true,
          render: (text: number) => (
            <AutoTooltip ghost>
              <span className="tabular-nums">{formatPositiveCount(text)}</span>
            </AutoTooltip>
          )
        }
      );
    } else {
      entityColumns.push(
        {
          title: intl.formatMessage({ id: 'common.table.name' }),
          dataIndex: ['api_key', 'identity', 'value', 'api_key_name'],
          key: 'api_key_name',
          width: 220,
          render: (text: string, record: ListItem) => (
            <span className="flex items-center gap-8">
              <AutoTooltip ghost title={<span>{text}</span>}>
                <span
                  className={
                    record.api_key?.deleted ? 'text-tertiary' : 'text-primary'
                  }
                >
                  {text}
                </span>
              </AutoTooltip>
              {record.api_key?.deleted && (
                <DeletedTag
                  id={record.api_key?.identity?.current?.api_key_id}
                />
              )}
            </span>
          )
        },
        {
          title: intl.formatMessage({ id: 'usage.tabs.users' }),
          dataIndex: ['api_key', 'identity', 'value', 'user_name'],
          key: 'user_name',
          width: 150,
          render: (text: string) => (
            <AutoTooltip ghost style={{ maxWidth: 400 }}>
              {text || '-'}
            </AutoTooltip>
          )
        },
        {
          title: intl.formatMessage({ id: 'usage.filter.modelsUsed' }),
          dataIndex: 'models_called',
          key: 'models_called',
          width: 130,
          sorter: true,
          render: (text: number) => (
            <AutoTooltip ghost>
              <span className="tabular-nums">{formatPositiveCount(text)}</span>
            </AutoTooltip>
          )
        }
      );
    }

    const metricColumns: ColumnDef[] = [];

    if (modality === 'all') {
      metricColumns.push({
        title: intl.formatMessage({ id: 'usage.metric.usage' }),
        key: 'media_usage',
        render: (_: unknown, record: ListItem) => (
          <MediaUsageCell
            record={record}
            variant={dimension === 'route' ? 'inline' : 'pills'}
          />
        )
      });
    } else if (modality === 'image') {
      metricColumns.push(
        {
          title: intl.formatMessage({ id: 'usage.media.metric.imageCount' }),
          dataIndex: 'image_count',
          key: 'image_count',
          sorter: true,
          render: (val: number) => (
            <AutoTooltip ghost>
              <span className="tabular-nums">{formatCount(val)}</span>
            </AutoTooltip>
          )
        },
        {
          title: intl.formatMessage({ id: 'usage.media.metric.imagePixels' }),
          dataIndex: 'image_pixels',
          key: 'image_pixels',
          sorter: true,
          render: (val: number) => (
            <AutoTooltip
              ghost
              title={val > 0 ? `${intl.formatNumber(val)} px` : undefined}
            >
              <span className="tabular-nums">
                {val > 0 ? formatImagePixels(val) : '-'}
              </span>
            </AutoTooltip>
          )
        }
      );
    } else if (modality === 'video') {
      metricColumns.push(
        {
          title: intl.formatMessage({ id: 'usage.media.metric.videoCount' }),
          dataIndex: 'video_count',
          key: 'video_count',
          sorter: true,
          render: (val: number) => (
            <AutoTooltip ghost>
              <span className="tabular-nums">{formatCount(val)}</span>
            </AutoTooltip>
          )
        },
        {
          title: intl.formatMessage({ id: 'usage.media.metric.videoSeconds' }),
          dataIndex: 'video_seconds',
          key: 'video_seconds',
          sorter: true,
          render: (val: number, record: ListItem) => {
            const unknown = record.video_unknown_duration_requests ?? 0;
            const unknownHint =
              unknown > 0
                ? intl.formatMessage(
                    { id: 'usage.media.tip.unknownDurationRequests' },
                    { count: intl.formatNumber(unknown) }
                  )
                : undefined;
            const baseTip = val > 0 ? `${intl.formatNumber(val)}s` : undefined;
            const tip =
              baseTip && unknownHint
                ? `${baseTip} (${unknownHint})`
                : baseTip || unknownHint;
            return (
              <AutoTooltip ghost title={tip}>
                <span className="tabular-nums">
                  {val > 0 ? formatVideoSeconds(val) : '-'}
                </span>
              </AutoTooltip>
            );
          }
        }
      );
    } else if (modality === 'audio_speech') {
      metricColumns.push({
        title: intl.formatMessage({
          id: 'usage.media.metric.audioCharacters'
        }),
        dataIndex: 'audio_characters',
        key: 'audio_characters',
        sorter: true,
        render: (val: number) => (
          <AutoTooltip ghost>
            <span className="tabular-nums">
              {val > 0 ? formatCount(val) : '-'}
            </span>
          </AutoTooltip>
        )
      });
    } else if (modality === 'audio_transcription') {
      metricColumns.push({
        title: intl.formatMessage({ id: 'usage.media.metric.audioSeconds' }),
        dataIndex: 'audio_seconds',
        key: 'audio_seconds',
        sorter: true,
        render: (val: number, record: ListItem) => {
          const unknown = record.audio_unknown_duration_requests ?? 0;
          const unknownHint =
            unknown > 0
              ? intl.formatMessage(
                  { id: 'usage.media.tip.unknownDurationRequests' },
                  { count: intl.formatNumber(unknown) }
                )
              : undefined;
          const baseTip = val > 0 ? `${intl.formatNumber(val)}s` : undefined;
          const tip =
            baseTip && unknownHint
              ? `${baseTip} (${unknownHint})`
              : baseTip || unknownHint;
          return (
            <AutoTooltip ghost title={tip}>
              <span className="tabular-nums">
                {val > 0 ? formatAudioSeconds(val) : '-'}
              </span>
            </AutoTooltip>
          );
        }
      });
    }

    const pluginColumns: UsageModelsPluginColumn[] =
      dimension === 'route'
        ? (getGPUStackPlugin()?.usage?.modelsExtraColumns ?? [])
        : [];
    const beforeLastActive: ColumnDef[] = pluginColumns
      .filter(
        (c) => (c.placement ?? 'before-last-active') === 'before-last-active'
      )
      .map((c) => ({
        title: intl.formatMessage({ id: c.titleId }),
        key: c.key,
        render: (_text: unknown, record: ListItem) => c.render(record)
      }));

    return [
      ...entityColumns,
      ...metricColumns,
      {
        title: intl.formatMessage({ id: 'usage.filter.apiRequests' }),
        dataIndex: 'api_requests',
        key: 'api_requests',
        width: dimension === 'route' ? '15%' : 140,
        sorter: true,
        ellipsis: { showTitle: false },
        render: (text: number) => (
          <AutoTooltip ghost>
            <span className="tabular-nums">{formatCount(text)}</span>
          </AutoTooltip>
        )
      },
      ...beforeLastActive,
      {
        title: intl.formatMessage({ id: 'usage.table.lastActive' }),
        dataIndex: 'last_active',
        key: 'last_active',
        width: dimension === 'route' ? '13%' : 130,
        ellipsis: { showTitle: false },
        render: (text: string) => (
          <AutoTooltip ghost>
            <span className="tabular-nums">{text}</span>
          </AutoTooltip>
        )
      }
    ];
  }, [dimension, intl, modality]);
};

export default useMediaColumns;
