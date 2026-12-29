import { WarningOutlined } from '@ant-design/icons';
import { TooltipOverlayScroller } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex } from 'antd';
import type { ModelInstanceListItem } from '../../config/types';

export default function EngineValidationWarning({
  record
}: {
  record: ModelInstanceListItem;
}) {
  const intl = useIntl();
  const warnings = record.scheduler_validation_result?.warnings;
  if (!warnings?.length) return null;

  const label = intl.formatMessage({ id: 'models.engineValidation.warning' });
  return (
    <TooltipOverlayScroller
      toolTipProps={{ trigger: ['hover', 'focus'] }}
      maxHeight={200}
      title={
        <Flex vertical gap={4} style={{ overflowWrap: 'anywhere' }}>
          <strong>{label}</strong>
          {warnings.map((warning, index) => (
            <span key={index}>{warning}</span>
          ))}
        </Flex>
      }
    >
      <WarningOutlined
        aria-label={label}
        tabIndex={0}
        style={{ color: 'var(--ant-color-warning)' }}
      />
    </TooltipOverlayScroller>
  );
}
