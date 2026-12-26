import type { ListItem, ModelInstanceListItem } from '../config/types';

/**
 * The table opens a row only above a non-empty list of instances. A row that
 * opens without replicas usually has none, so it gets a stand-in that is never
 * shown as an instance.
 */
const STAND_IN = '__standsInForInstances';

/** The id is a text, which the id of no instance is. */
interface StandIn {
  id: string;
  model_id: number;
  [STAND_IN]: true;
}
type Row = Pick<ListItem, 'id' | 'replicas'>;
type Child = ModelInstanceListItem | StandIn;

export const standInFor = (row: Pick<Row, 'id'>): StandIn => ({
  id: `no-instance-${row.id}`,
  model_id: row.id,
  [STAND_IN]: true
});

export const isStandIn = (item?: object | null): item is StandIn =>
  !!item && STAND_IN in item;

/** What a row that opens without replicas lists when it has no instance. */
export const instancesOrStandIn = (
  row: Row,
  instances: ModelInstanceListItem[],
  opensWithoutReplicas: (row: Row) => boolean
): Child[] =>
  instances.length || row.replicas || !opensWithoutReplicas(row)
    ? instances
    : [standInFor(row)];

/**
 * The instances the table watches, with a stand-in for each listed row that
 * opens without replicas and has no instance.
 */
export const withStandIns = (
  instances: ModelInstanceListItem[],
  rows: Row[],
  opensWithoutReplicas: (row: Row) => boolean
): Child[] => {
  const owners = new Set(instances.map((item) => item.model_id));
  const standIns = rows
    .filter(
      (row) => !row.replicas && !owners.has(row.id) && opensWithoutReplicas(row)
    )
    .map(standInFor);
  return standIns.length ? [...instances, ...standIns] : instances;
};
