/**
 * The replica column's denominator.
 *
 * Under PD `Model.replicas` is a 0/1 deployment switch, so `ready / replicas`
 * would render "5 / 1". The declared size of a group is the sum of its roles'
 * replica counts, router included, which `role_status` already carries. For a
 * model without roles the sum degenerates to `replicas` and the display is
 * unchanged.
 */
export const modelReplicaCounts = (record: {
  replicas?: number;
  ready_replicas?: number;
  roles?: { replicas: number }[] | null;
  role_status?: Record<string, { desired: number; ready: number }> | null;
}) => {
  if (!record?.roles?.length) {
    return {
      ready: record?.ready_replicas ?? 0,
      total: record?.replicas ?? 0
    };
  }
  const status = record.role_status;
  if (status) {
    const entries = Object.values(status);
    return {
      ready: entries.reduce((sum, item) => sum + (item?.ready ?? 0), 0),
      total: entries.reduce((sum, item) => sum + (item?.desired ?? 0), 0)
    };
  }
  // No status yet (a group that has never been reconciled): the spec still
  // knows the declared size, so show it rather than a bare zero.
  return {
    ready: record.ready_replicas ?? 0,
    total: record.roles.reduce((sum, role) => sum + (role?.replicas ?? 0), 0)
  };
};
