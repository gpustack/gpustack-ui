import { queryRouteTargets } from '../apis';
import { RouteTarget } from '../config/types';

const useEditTargets = () => {
  // Every target stays in the table, the fallback included: the fallback is
  // a role on a row (the Fallback tag, found by id), not a row of its own,
  // so the row's weight and group membership are edited where it stands and
  // saving keeps its identity. The pointer is the row carrying the codes.
  // Memberships stay on the row even though the gateway keeps the fallback
  // tier out of groups: they are submitted as they stand (an absent `groups`
  // would leave a stale reference server-side) and intact if the role
  // moves on.
  const generateTargetData = (targetList: RouteTarget[]) => {
    const targets = targetList || [];
    const fallbackTarget =
      targets.find(
        (ep) => ep.fallback_status_codes && ep.fallback_status_codes?.length > 0
      ) || null;

    return {
      targets: targets,
      fallbackTarget: fallbackTarget
    };
  };

  const fetchTargets = async (accessId: number) => {
    try {
      const res = await queryRouteTargets({ id: accessId });
      return res.items || [];
    } catch (error) {
      return [];
    }
  };

  return {
    generateTargetData,
    fetchTargets
  };
};

export default useEditTargets;
