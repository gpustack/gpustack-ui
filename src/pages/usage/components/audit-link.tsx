/**
 * The link from Usage tabs' rollups to the per-request rows behind
 * them (Gateway > Audit).
 *
 * Carries the tab's date range, so the audit list opens on the same period.
 * The entity filters are carried only where they map: a breakdown filter is
 * a set of identity snapshots and the audit list filters by entity id, so a
 * dimension narrowed to exactly one live entry becomes one id, and anything
 * broader (nothing selected, several selected, an entity that no longer
 * exists) is left open. The user id travels in the "All" scope only — the
 * audit list refuses another user's id in "My". Organizations and user
 * groups have no audit filter: the audit list scopes by the consumer Org
 * through the caller's own context.
 */
import { ArrowRightOutlined } from '@ant-design/icons';
import { useAccess, useIntl, useNavigate } from '@umijs/max';
import { Button } from 'antd';
import React, { useMemo } from 'react';
import type { BreakdownFilters, FilterOptionType } from '../config/types';

export const GATEWAY_AUDIT_PATH = '/gateway/audit';

// The live id of a dimension narrowed to one entry. ``api_key_id`` arrives
// as a string on the wire, and a deleted entity has no live id at all.
const onlyId = (
  items: FilterOptionType[] | undefined,
  pick: (
    current: FilterOptionType['identity']['current']
  ) => number | string | null | undefined
): number | undefined => {
  if (items?.length !== 1) return undefined;
  const value = Number(pick(items[0].identity.current) ?? NaN);
  return Number.isInteger(value) && value > 0 ? value : undefined;
};

// The query string the audit page reads on mount.
export const auditQueryString = (
  filters: BreakdownFilters,
  dateRange: { start_date: string; end_date: string },
  scope: string,
  operations?: string[]
): string => {
  const params = new URLSearchParams({
    start_date: dateRange.start_date,
    end_date: dateRange.end_date
  });
  const set = (key: string, value: number | undefined) => {
    if (value !== undefined) {
      params.set(key, String(value));
    }
  };
  set(
    'route_id',
    onlyId(filters.routes, (current) => current?.route_id)
  );
  // One caller control on the audit page: a key and its user are not both
  // carried. The key is the narrower filter (and may belong to a user other
  // than the one selected here), so it wins and the user id is left out.
  const apiKeyId = onlyId(filters.api_keys, (current) => current?.api_key_id);
  set('api_key_id', apiKeyId);
  if (scope === 'all' && apiKeyId === undefined) {
    set(
      'user_id',
      onlyId(filters.users, (current) => current?.user_id)
    );
  }
  const activeOps = operations?.length ? operations : filters.operations;
  if (activeOps?.length) {
    activeOps.forEach((op) => {
      if (op) {
        params.append('operation', op);
      }
    });
  }
  return params.toString();
};

type AuditLinkProps = {
  filters: BreakdownFilters;
  dateRange: { start_date: string; end_date: string };
  scope: string;
  operations?: string[];
};

const AuditLink: React.FC<AuditLinkProps> = ({
  filters,
  dateRange,
  scope,
  operations
}) => {
  const intl = useIntl();
  const navigate = useNavigate();
  // The audit list is a management view and the server refuses everyone
  // else, so the link is not offered to them in the first place.
  const access = useAccess();
  const canAudit = !!access.canSeeOrgAdmin;
  const search = useMemo(
    () => auditQueryString(filters, dateRange, scope, operations),
    [filters, dateRange.start_date, dateRange.end_date, scope, operations]
  );

  if (!canAudit) {
    return null;
  }

  return (
    <Button
      type="link"
      size="small"
      icon={<ArrowRightOutlined />}
      iconPlacement="end"
      onClick={() => navigate(`${GATEWAY_AUDIT_PATH}?${search}`)}
    >
      {intl.formatMessage({ id: 'gateway.audit.link' })}
    </Button>
  );
};

export default AuditLink;
