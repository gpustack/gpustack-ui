import { RightOutlined } from '@ant-design/icons';
import React from 'react';
import styled, { css } from 'styled-components';

export interface UsageKpiCardItem {
  key?: string;
  /** Metric title (plain string or <MetricLabel />) displayed above the figure. */
  title: React.ReactNode;
  /** Formatted KPI figure displayed as the primary value. */
  value: string;
  /** Optional click handler (e.g. jump from Media All overview into a modality view). */
  onClick?: () => void;
}

interface UsageKpiCardsProps {
  dataList: UsageKpiCardItem[];
}

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 16px;
  width: 100%;
`;

const Label = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-width: 0;
  font-size: 13px;
  line-height: 18px;
  font-weight: var(--font-weight-medium, 500);
  color: var(--ant-color-text-secondary);
  white-space: nowrap;
  transition: color 0.15s ease;
`;

const Chevron = styled(RightOutlined)`
  flex-shrink: 0;
  font-size: 11px;
  color: var(--ant-color-text-secondary);
  opacity: 0;
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
`;

const Card = styled.div<{ $clickable?: boolean }>`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
  min-height: 96px;
  padding: 16px 20px;
  background-color: var(--ant-color-bg-container);
  border: 1px solid var(--ant-color-border);
  border-radius: var(--border-radius-lg, 6px);
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease;
  ${({ $clickable }) =>
    $clickable &&
    css`
      cursor: pointer;
      &:hover {
        border-color: var(--ant-color-text-quaternary);
        ${Label} {
          color: var(--ant-color-text);
        }
        ${Chevron} {
          opacity: 0.75;
          transform: translateX(2px);
        }
      }
      &:active {
        background-color: var(--ant-color-fill-quaternary);
      }
      &:focus-visible {
        outline: 2px solid var(--ant-color-primary);
        outline-offset: 2px;
        ${Chevron} {
          opacity: 0.75;
        }
      }
    `}
`;

const Value = styled.div`
  max-width: 100%;
  font-size: var(--font-size-display, 24px);
  line-height: 30px;
  font-weight: var(--ant-font-weight-strong, 600);
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--ant-color-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const UsageKpiCards: React.FC<UsageKpiCardsProps> = ({ dataList }) => {
  return (
    <Grid>
      {dataList.map((item, idx) => (
        <Card
          key={item.key ?? idx}
          $clickable={!!item.onClick}
          role={item.onClick ? 'button' : undefined}
          tabIndex={item.onClick ? 0 : undefined}
          onClick={item.onClick}
          onKeyDown={
            item.onClick
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    item.onClick?.();
                  }
                }
              : undefined
          }
        >
          <Label>
            <span>{item.title}</span>
            {item.onClick && <Chevron aria-hidden="true" />}
          </Label>
          <Value>{item.value}</Value>
        </Card>
      ))}
    </Grid>
  );
};

export default UsageKpiCards;
