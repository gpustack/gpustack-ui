import { categoryConfig } from '@/pages/_components/model-tag';
import { modelCategoriesMap } from '@/pages/llmodels/config/categories';
import { formatLargeNumber } from '@/utils';
import { ThemeTag } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex, Tooltip } from 'antd';
import React from 'react';
import type { BreakdownItem } from '../../config/types';
import {
  formatAudioSeconds,
  formatImagePixels,
  formatVideoSeconds,
  hasImageUsage,
  hasVideoUsage
} from '../../utils/media-usage';
import MediaCategoryTag from './media-category-tag';

interface MediaUsageLine {
  key: string;
  categoryKey: string;
  primary: string;
  secondary?: string;
  tooltip?: string;
}

const MediaUsageCell: React.FC<{
  record: BreakdownItem;
  variant?: 'inline' | 'pills';
}> = ({ record, variant = 'inline' }) => {
  const intl = useIntl();
  const lines: MediaUsageLine[] = [];

  if (hasImageUsage(record)) {
    const count = record.image_count ?? 0;
    const pixels = record.image_pixels ?? 0;
    lines.push({
      key: 'image',
      categoryKey: modelCategoriesMap.image,
      primary: intl.formatMessage(
        { id: 'usage.media.unit.images' },
        { count: String(formatLargeNumber(count)) }
      ),
      secondary: pixels > 0 ? formatImagePixels(pixels) : undefined,
      tooltip:
        pixels > 0
          ? `${intl.formatMessage(
              { id: 'usage.media.unit.images' },
              { count: intl.formatNumber(count) }
            )} · ${intl.formatNumber(pixels)} px`
          : intl.formatMessage(
              { id: 'usage.media.unit.images' },
              { count: intl.formatNumber(count) }
            )
    });
  }

  if (hasVideoUsage(record)) {
    const count = record.video_count ?? 0;
    const seconds = record.video_seconds ?? 0;
    const unknown = record.video_unknown_duration_requests ?? 0;
    const baseTip =
      seconds > 0
        ? `${intl.formatMessage(
            { id: 'usage.media.unit.videos' },
            { count: intl.formatNumber(count) }
          )} · ${intl.formatNumber(seconds)}s`
        : intl.formatMessage(
            { id: 'usage.media.unit.videos' },
            { count: intl.formatNumber(count) }
          );
    const unknownHint =
      unknown > 0
        ? intl.formatMessage(
            { id: 'usage.media.tip.unknownDurationRequests' },
            { count: intl.formatNumber(unknown) }
          )
        : undefined;
    lines.push({
      key: 'video',
      categoryKey: modelCategoriesMap.video,
      primary: intl.formatMessage(
        { id: 'usage.media.unit.videos' },
        { count: String(formatLargeNumber(count)) }
      ),
      secondary: seconds > 0 ? formatVideoSeconds(seconds) : undefined,
      tooltip: unknownHint ? `${baseTip} (${unknownHint})` : baseTip
    });
  }

  const audioChars = record.audio_characters ?? 0;
  if (audioChars > 0) {
    lines.push({
      key: 'tts',
      categoryKey: modelCategoriesMap.text_to_speech,
      primary: intl.formatMessage(
        { id: 'usage.media.unit.characters' },
        { count: String(formatLargeNumber(audioChars)) }
      ),
      tooltip: `${categoryConfig[modelCategoriesMap.text_to_speech]?.label}: ${intl.formatMessage(
        { id: 'usage.media.unit.characters' },
        { count: intl.formatNumber(audioChars) }
      )}`
    });
  }

  const audioSeconds = record.audio_seconds ?? 0;
  const audioUnknown = record.audio_unknown_duration_requests ?? 0;
  if (audioSeconds > 0 || audioUnknown > 0) {
    const unknownHint =
      audioUnknown > 0
        ? intl.formatMessage(
            { id: 'usage.media.tip.unknownDurationRequests' },
            { count: intl.formatNumber(audioUnknown) }
          )
        : undefined;
    const baseTip =
      audioSeconds > 0
        ? `${categoryConfig[modelCategoriesMap.speech_to_text]?.label}: ${intl.formatNumber(audioSeconds)}s`
        : `${categoryConfig[modelCategoriesMap.speech_to_text]?.label}`;
    lines.push({
      key: 'stt',
      categoryKey: modelCategoriesMap.speech_to_text,
      primary: audioSeconds > 0 ? formatAudioSeconds(audioSeconds) : '-',
      tooltip: unknownHint ? `${baseTip} (${unknownHint})` : baseTip
    });
  }

  if (lines.length === 0) {
    return <span className="text-tertiary">-</span>;
  }

  // Models table (single-modality row): normal-weight primary value + ThemeTag chip.
  if (variant === 'inline' && lines.length === 1) {
    const line = lines[0];
    return (
      <Tooltip title={line.tooltip}>
        <Flex
          component="span"
          align="center"
          gap={8}
          className="tabular-nums"
          style={{ display: 'inline-flex', whiteSpace: 'nowrap' }}
        >
          <span className="text-primary">{line.primary}</span>
          {line.secondary && (
            <ThemeTag style={{ margin: 0, fontSize: 12 }}>
              {line.secondary}
            </ThemeTag>
          )}
        </Flex>
      </Tooltip>
    );
  }

  // Users / API Keys (or multi-modality row): auto-wrapping ThemeTag pills
  // with the unified category icon.
  return (
    <Flex wrap align="center" gap={8} className="tabular-nums">
      {lines.map((line) => (
        <Tooltip key={line.key} title={line.tooltip}>
          <MediaCategoryTag categoryKey={line.categoryKey}>
            <span className="text-primary">{line.primary}</span>
            {line.secondary && (
              <span className="text-tertiary" style={{ fontSize: 12 }}>
                · {line.secondary}
              </span>
            )}
          </MediaCategoryTag>
        </Tooltip>
      ))}
    </Flex>
  );
};

export default MediaUsageCell;
