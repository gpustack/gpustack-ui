import {
  formatPriorityClassName,
  type RequestPriorityClassItem
} from '@/hooks/use-request-priority-classes';
import { getRequestPriorityColor } from '@/pages/users/config';
import { ThemeTag } from '@gpustack/core-ui';

type RequestPriorityCellProps = {
  // The class the key runs as, ``null`` when it inherits its owner's.
  classId: number | null;
  // Every class by id, to name the one carried.
  classes?: Map<number, RequestPriorityClassItem>;
  // What the key in fact runs as, where that differs from the class it
  // carries: under a fixed policy the owner's class is what runs, whatever
  // an administrator once set on the key. Shown in place of ``classId``.
  effectiveClassId?: number | null;
};

// Read-only: the class is the key's owner's to choose, in the key's own form,
// and an administrator's there too. The list only says which one it is.
const RequestPriorityCell: React.FC<RequestPriorityCellProps> = ({
  classId,
  effectiveClassId,
  classes
}) => {
  const shownId = effectiveClassId === undefined ? classId : effectiveClassId;
  const cls = shownId == null ? undefined : classes?.get(shownId);
  if (!cls) return <>-</>;
  return (
    <ThemeTag
      color={getRequestPriorityColor(cls.value)}
      style={{ marginInlineEnd: 0 }}
    >
      {formatPriorityClassName(cls.name)} ({cls.value})
    </ThemeTag>
  );
};

export default RequestPriorityCell;
