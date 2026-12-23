import { CardWrapper } from '@gpustack/core-ui';
import type { ReactNode } from 'react';

export default function OverviewCard({ children }: { children: ReactNode }) {
  return (
    <CardWrapper
      style={{
        height: '100%',
        minWidth: 0,
        paddingBlock: 16,
        paddingInline: 20
      }}
    >
      {children}
    </CardWrapper>
  );
}
