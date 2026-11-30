import { PlusOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Button, Dropdown, Flex, Tag, Tooltip } from 'antd';
import { createStyles } from 'antd-style';
import { useState } from 'react';

interface TargetGroupMembershipProps {
  // Group names this target belongs to.
  value: string[];
  // Names it may pick from: the route's defined groups.
  options: string[];
  onChange: (next: string[]) => void;
}

const useStyles = createStyles(({ css }) => ({
  // A round, dashed "+" at the end of the chips: the one affordance in the
  // cell, sized to the chips so the row stays level.
  add: css`
    flex: none;
    width: 22px;
    height: 22px;
    min-width: 0;
    padding: 0;
    border-style: dashed;
    color: var(--ant-color-text-secondary);

    &:hover {
      color: var(--ant-color-primary);
      border-color: var(--ant-color-primary);
    }
  `
}));

// A target's group membership as chips in the table's "Groups" column: each
// joined group is a closable tag, the round "+" opens a list of the defined
// groups that closes on a pick; a target in no group shows nothing but the
// add button.
const TargetGroupMembership = ({
  value,
  options,
  onChange
}: TargetGroupMembershipProps) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const [open, setOpen] = useState(false);
  const tips = intl.formatMessage({ id: 'routes.form.target.inGroups.tips' });
  const addTitle = intl.formatMessage({
    id: 'routes.form.target.inGroups.add'
  });

  const add = (name: string) => onChange([...value, name]);
  // Only the groups not joined yet: a joined one is removed by its chip's
  // (x), so listing it here would be a second way to say the same thing.
  const remaining = options.filter((name) => !value.includes(name));
  const allJoinedTitle = intl.formatMessage({
    id: 'routes.form.target.inGroups.allJoined'
  });

  // Group tags take the list page's rounded tag shape, not antd's square.
  const chipStyle = { borderRadius: 12, marginInlineEnd: 0 } as const;

  return (
    <Flex align="center" gap={6} wrap>
      {value.map((name) => (
        <Tag
          key={name}
          bordered={false}
          color="blue"
          closable
          style={chipStyle}
          onClose={(e) => {
            e.preventDefault();
            onChange(value.filter((item) => item !== name));
          }}
        >
          {name}
        </Tag>
      ))}
      {options.length > 0 && (
        <Dropdown
          open={open}
          trigger={['click']}
          onOpenChange={(next, info) => {
            if (info.source === 'trigger') {
              setOpen(next);
            }
          }}
          menu={{
            // A plain list (no check marks), closing on a pick like any
            // select. Nothing to highlight: joined groups are not listed.
            selectable: true,
            items: remaining.map((name) => ({ key: name, label: name })),
            onClick: ({ key }) => {
              add(key);
              setOpen(false);
            }
          }}
        >
          <Tooltip title={remaining.length ? addTitle : allJoinedTitle}>
            <Button
              size="small"
              shape="circle"
              className={styles.add}
              aria-label={addTitle}
              disabled={remaining.length === 0}
              icon={<PlusOutlined />}
            />
          </Tooltip>
        </Dropdown>
      )}
    </Flex>
  );
};

export default TargetGroupMembership;
