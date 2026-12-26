import { Table as SealTable } from '@gpustack/core-ui';
import { useState, type ComponentProps, type CSSProperties } from 'react';
import { traceRecordKey } from './presentation';
import type { TraceRecord } from './requests';
import styles from './trace-table.module.less';

// The viewport shows at most ten two-line rows. Keep extra rows mounted on
// either side so scrolling within a block doesn't rebuild the table.
const rowHeight = 80;
const blockSize = 8;
const windowSize = blockSize * 4;

type Props = Pick<
  ComponentProps<typeof SealTable>,
  'columns' | 'loading' | 'empty'
> & {
  rows: TraceRecord[];
};

export default function TraceTable({ rows, ...props }: Props) {
  const [offset, setOffset] = useState(0);
  const first = Math.min(offset, Math.max(0, rows.length - windowSize));
  const visible = rows.slice(first, first + windowSize);
  const spacing = {
    '--trace-row-height': `${rowHeight}px`,
    '--trace-before': `${first * rowHeight}px`,
    '--trace-after': `${(rows.length - first - visible.length) * rowHeight}px`
  } as CSSProperties;

  return (
    <div
      className={styles.viewport}
      style={spacing}
      onScrollCapture={({ target }) => {
        if (
          !(target instanceof HTMLElement) ||
          !target.classList.contains('seal-table-scroll-y')
        )
          return;
        const block = Math.floor(target.scrollTop / (blockSize * rowHeight));
        setOffset(Math.max(0, block - 1) * blockSize);
      }}
    >
      <SealTable
        {...props}
        rowKey="key"
        dataSource={visible.map((row) => ({
          ...row,
          key: traceRecordKey(row)
        }))}
        emptyMinHeight="max(240px, calc(100vh - 520px))"
        scroll={{ x: true, y: 'clamp(280px, 60vh, 800px)' }}
      />
    </div>
  );
}
