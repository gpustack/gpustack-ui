import _ from 'lodash';
import { queryRouteTargets } from '../apis';
import { RouteTarget } from '../config/types';

const useEditTargets = () => {
  // Every target stays in the table, the fallback included: the fallback is
  // a role on a row (the Fallback tag, found by id), not a row of its own,
  // so the row's weight and group membership are edited where it stands and
  // saving keeps its identity. The pointer is the row carrying the codes.
  // The gateway keeps the fallback tier out of target groups, so the row
  // and the pointer both go without memberships: what the form shows and
  // submits is what the gateway applies.
  const generateTargetData = (targetList: RouteTarget[]) => {
    const all = targetList || [];
    const fallbackRow =
      all.find(
        (ep) => ep.fallback_status_codes && ep.fallback_status_codes?.length > 0
      ) || null;

    const targets = fallbackRow
      ? all.map((ep) => (ep === fallbackRow ? _.omit(ep, 'groups') : ep))
      : all;

    return {
      targets: targets,
      fallbackTarget: fallbackRow ? _.omit(fallbackRow, 'groups') : null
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
