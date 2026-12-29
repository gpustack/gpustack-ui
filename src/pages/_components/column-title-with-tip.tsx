import { QuestionCircleOutlined } from '@ant-design/icons';
import { Space, Tooltip } from 'antd';

// A table column title followed by an info mark. For a column whose name
// alone does not say what its number means, the same way a form field in
// the deploy form carries its explanation on a `(?)` beside the label.
const ColumnTitleWithTip: React.FC<{ title: string; tip: string }> = ({
  title,
  tip
}) => (
  <Space size={4}>
    <span>{title}</span>
    <Tooltip title={tip} placement="top">
      <QuestionCircleOutlined
        style={{ color: 'var(--ant-color-text-tertiary)' }}
      />
    </Tooltip>
  </Space>
);

export default ColumnTitleWithTip;
