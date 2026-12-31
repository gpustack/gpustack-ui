import { Table as SealTable } from '@gpustack/core-ui';
import {
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties
} from 'react';
import { traceRecordKey } from './presentation';
import type { TraceRecord } from './requests';
import styles from './trace-table.module.less';

// The viewport shows at most ten two-line rows. Keep extra rows mounted on
// either side so scrolling within a block doesn't rebuild the table.
const rowHeight = 80;
const blockSize = 8;
const windowSize = blockSize * 4;
const bodyHeight = 'clamp(280px, 60vh, 800px)';

type Props = Pick<
  ComponentProps<typeof SealTable>,
  'columns' | 'loading' | 'empty'
> & {
  rows: TraceRecord[];
};

export default function TraceTable({ rows, ...props }: Props) {
  const [offset, setOffset] = useState(0);
  // Scroll can reverse direction before React commits the previous block.
  const pendingOffset = useRef(0);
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
          !target.classList.contains(styles.scrollClass)
        )
          return;
        const block = Math.floor(target.scrollTop / (blockSize * rowHeight));
        const nextOffset = Math.max(0, block - 1) * blockSize;
        if (nextOffset === pendingOffset.current) return;
        pendingOffset.current = nextOffset;
        setOffset(nextOffset);
      }}
    >
      <SealTable
        {...props}
        rowKey="key"
        dataSource={visible.map((row) => ({
          ...row,
          key: traceRecordKey(row)
        }))}
        emptyMinHeight={`clamp(240px, calc(100vh - 520px), ${bodyHeight})`}
        scroll={{ x: true, y: bodyHeight }}
      />
    </div>
  );
}
