import useCoolColors from '@/hooks/use-cool-colors';
import { DownOutlined, UpOutlined } from '@ant-design/icons';
import { SectionTitle } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { useSize } from 'ahooks';
import { Button, Col, Empty, Flex, Row, Segmented, Tooltip } from 'antd';
import { useRef, useState } from 'react';
import type {
  DashboardMetric,
  DashboardMetrics,
  DashboardRank
} from '../config/types';
import { compactCount } from '../utils/overview';
import OverviewCard from './overview-card';
import OverviewLabel from './overview-label';
import OverviewMetricTooltip from './overview-metric-tooltip';
import css from './overview.module.less';

const MIN_TWO_COLUMN_WIDTH = 800;
const DEFAULT_VISIBLE_ROWS = 5;

export interface OverviewRankingRow extends DashboardRank {
  user_name?: string | null;
}

export interface OverviewRankingProps {
  title: string;
  current: DashboardMetrics;
  tokens: OverviewRankingRow[];
  requests: OverviewRankingRow[];
  color?: string;
}

export default function OverviewRanking({
  title,
  current,
  tokens: tokenRows,
  requests: requestRows,
  color
}: OverviewRankingProps) {
  const intl = useIntl();
  const generateCoolColors = useCoolColors();
  const t = (key: string, values?: Record<string, any>) =>
    intl.formatMessage({ id: `dashboard.overview.${key}` }, values);
  const [metric, setMetric] = useState<DashboardMetric>('total_tokens');
  const [expanded, setExpanded] = useState(false);
  const tokens = metric === 'total_tokens';
  const list = tokens ? tokenRows : requestRows;
  const total = current[metric];
  const listContainer = useRef<HTMLDivElement>(null);
  const split =
    (useSize(listContainer)?.width ?? 0) >= MIN_TWO_COLUMN_WIDTH &&
    list.length > 1;
  const collapsible = !split && list.length > DEFAULT_VISIBLE_ROWS;
  const visibleList =
    collapsible && !expanded ? list.slice(0, DEFAULT_VISIBLE_ROWS) : list;
  const firstColumnLength = Math.ceil(visibleList.length / 2);
  const columns = split
    ? [
        visibleList.slice(0, firstColumnLength),
        visibleList.slice(firstColumnLength)
      ]
    : [visibleList];
  const maxValue = list.length
    ? Math.max(...list.map((row) => row[metric]))
    : 0;
  const scaleMax = maxValue > 0 ? maxValue * 1.1 : 0;
  const barColor = color ?? generateCoolColors(5)[0];
  const formatShare = (value: number) =>
    total ? ((value / total) * 100).toFixed(1) : '0.0';

  return (
    <OverviewCard>
      <Flex vertical style={{ height: '100%' }}>
        <Flex
          justify="space-between"
          align="center"
          gap={8}
          wrap
          style={{ marginBottom: 16 }}
        >
          <SectionTitle role="heading" aria-level={2} className={css.title}>
            <OverviewLabel help={t('rankingHelp')}>{title}</OverviewLabel>
          </SectionTitle>
          <Segmented
            size="small"
            value={metric}
            options={[
              { label: t('tokens'), value: 'total_tokens' },
              { label: t('requests'), value: 'api_requests' }
            ]}
            onChange={(value) => {
              setMetric(value as DashboardMetric);
            }}
          />
        </Flex>
        <div
          ref={listContainer}
          style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
        >
          {list.length ? (
            <>
              <Row
                gutter={[28, 8]}
                aria-label={title}
                style={{ marginBottom: collapsible ? 10 : 0 }}
              >
                {columns.map((rows, columnIndex) => {
                  const rankOffset = columnIndex * firstColumnLength;
                  return (
                    <Col key={rankOffset} span={split ? 12 : 24}>
                      <div
                        className={css.rankingList}
                        data-rank-offset={rankOffset}
                        data-axis-max={scaleMax}
                      >
                        {rows.map((row, index) => {
                          const rank = rankOffset + index + 1;
                          const value = row[metric];
                          const share = formatShare(value);
                          const percent =
                            scaleMax > 0 && value > 0
                              ? Math.max(2, (value / scaleMax) * 100)
                              : 0;
                          const ownerLabel = row.user_name
                            ? t('apiKeyOwner', { user: row.user_name })
                            : null;
                          const nameTitle = ownerLabel
                            ? `${row.name} · ${ownerLabel}`
                            : row.name;

                          return (
                            <div
                              key={`${row.id ?? 'row'}-${row.name}-${rank}`}
                              className={css.rankingRow}
                              data-rank-item={row.name}
                            >
                              <span
                                className={css.rankingIndex}
                                data-top={rank <= 3 ? 'true' : 'false'}
                              >
                                {rank}
                              </span>
                              <div className={css.rankingBody}>
                                <div className={css.rankingHeader}>
                                  <span
                                    className={css.rankingName}
                                    title={nameTitle}
                                  >
                                    {row.name}
                                  </span>
                                  <Tooltip
                                    title={
                                      <OverviewMetricTooltip
                                        row={row}
                                        metric={metric}
                                        share={share}
                                        owner={row.user_name}
                                      />
                                    }
                                    trigger={['hover', 'focus']}
                                    placement="topRight"
                                    mouseEnterDelay={0.15}
                                  >
                                    <span
                                      className={css.rankingNumbers}
                                      tabIndex={0}
                                    >
                                      <span className={css.rankingCount}>
                                        {compactCount(value)}
                                      </span>
                                      <span className={css.rankingShare}>
                                        {share}%
                                      </span>
                                    </span>
                                  </Tooltip>
                                </div>
                                <div
                                  className={css.rankingTrack}
                                  aria-hidden="true"
                                >
                                  <div
                                    className={css.rankingFill}
                                    style={{
                                      width: `${percent}%`,
                                      backgroundColor: barColor
                                    }}
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </Col>
                  );
                })}
              </Row>
              {collapsible ? (
                <div className={css.rankingFooter}>
                  <Button
                    type="link"
                    size="small"
                    className={css.rankingToggle}
                    icon={expanded ? <UpOutlined /> : <DownOutlined />}
                    iconPosition="end"
                    onClick={() => setExpanded((prev) => !prev)}
                  >
                    {expanded
                      ? t('rankingShowTop5')
                      : t('rankingShowAll', { count: list.length })}
                  </Button>
                </div>
              ) : null}
            </>
          ) : (
            <div className={css.emptyBox}>
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={t('empty')}
              />
            </div>
          )}
        </div>
      </Flex>
    </OverviewCard>
  );
}
