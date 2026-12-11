import { StopOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import React from 'react';

/**
 * Marks a name whose entity no longer exists. An icon rather than a strike:
 * a line through text is loud and cuts the glyphs, an icon marks without
 * defacing. The "no entry" circle over the trash can: lighter at this size,
 * and — unlike a close icon inside a Tag — not mistaken for the tag's own
 * dismiss button. The name beside it is dimmed by the caller; the icon
 * carries the label for pointer hover and for screen readers.
 */
const DeletedMark: React.FC<{ style?: React.CSSProperties }> = ({ style }) => {
  const intl = useIntl();
  const label = intl.formatMessage({ id: 'usage.table.deleted' });
  return (
    <StopOutlined
      aria-label={label}
      title={label}
      style={{
        color: 'var(--ant-color-text-tertiary)',
        fontSize: 12,
        flexShrink: 0,
        ...style
      }}
    />
  );
};

export default DeletedMark;
