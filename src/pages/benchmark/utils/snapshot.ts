import type { InstancesData, Snapshot } from '../config/detail-types';

/** The member whose engine configuration the report describes.
 *
 * Not the endpoint, for a group: the endpoint is the router, which runs no
 * engine and holds no weights, so reading backend, parameters and model file
 * off it shows a report full of dashes for a deployment that has all three.
 * The GPU-bearing members of one group share these, so the first that has them
 * answers for the group. For every plain model it is the only member there is.
 */
export const engineMember = (
  snapshot?: Partial<Snapshot> | null
): InstancesData | undefined => {
  const members = Object.values(snapshot?.instances || {});
  return (
    members.find((member) => member?.resolved_path) ||
    members.find((member) => member?.role !== 'router' && member?.backend) ||
    members.find((member) => member?.backend) ||
    members[0]
  );
};
