import { IconFont } from '@gpustack/core-ui';
import { Flex, Tooltip } from 'antd';
import type { ReactNode } from 'react';
import css from './overview.module.less';

export default function OverviewLabel({
  children,
  help
}: {
  children: ReactNode;
  help?: string;
}) {
  return (
    <Flex component="span" align="center" gap={4} className={css.metricLabel}>
      <span className={css.metricName}>{children}</span>
      {help ? (
        <Tooltip title={help} trigger={['hover', 'focus']}>
          <span tabIndex={0} role="img" aria-label={help} className={css.help}>
            <IconFont type="icon-help" aria-hidden />
          </span>
        </Tooltip>
      ) : null}
    </Flex>
  );
}
