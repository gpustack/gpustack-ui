import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  flattenSiderMenuItems,
  orderQuickFindItems,
  searchFlatSiderMenuItems,
  type SiderMenuItem
} from '../sider-menu-filter';

const SAMPLE_MENU: SiderMenuItem[] = [
  { key: 'dashboard', name: 'Dashboard', path: '/dashboard' },
  {
    key: 'models',
    name: 'Model Service',
    children: [
      { key: 'deployments', name: 'Deployments', path: '/models/deployments' },
      { key: 'catalog', name: 'Model Catalog', path: '/models/catalog/*' }
    ]
  },
  {
    key: 'gateway',
    name: 'Gateway',
    children: [
      { key: 'routes', name: 'Model Routes', path: '/gateway/routes' },
      { key: 'audit', name: 'Audit', path: '/gateway/audit' }
    ]
  }
];

describe('flattenSiderMenuItems', () => {
  it('flattens menu groups with groupName breadcrumbs and strips wildcard paths', () => {
    const flat = flattenSiderMenuItems(SAMPLE_MENU);
    assert.deepEqual(
      flat.map((item) => ({
        key: item.key,
        name: item.name,
        path: item.path,
        groupName: item.groupName
      })),
      [
        {
          key: 'dashboard',
          name: 'Dashboard',
          path: '/dashboard',
          groupName: undefined
        },
        {
          key: 'deployments',
          name: 'Deployments',
          path: '/models/deployments',
          groupName: 'Model Service'
        },
        {
          key: 'catalog',
          name: 'Model Catalog',
          path: '/models/catalog',
          groupName: 'Model Service'
        },
        {
          key: 'routes',
          name: 'Model Routes',
          path: '/gateway/routes',
          groupName: 'Gateway'
        },
        {
          key: 'audit',
          name: 'Audit',
          path: '/gateway/audit',
          groupName: 'Gateway'
        }
      ]
    );
  });
});

describe('searchFlatSiderMenuItems', () => {
  const flat = flattenSiderMenuItems(SAMPLE_MENU);

  it('returns all items unchanged for blank queries', () => {
    assert.equal(searchFlatSiderMenuItems(flat, ''), flat);
    assert.equal(searchFlatSiderMenuItems(flat, '   '), flat);
  });

  it('ranks prefix title matches ahead of substring title and group matches', () => {
    const results = searchFlatSiderMenuItems(flat, 'model');
    assert.deepEqual(
      results.map((item) => item.key),
      ['catalog', 'routes', 'deployments']
    );
  });

  it('matches items by group name and path case-insensitively', () => {
    const byGroup = searchFlatSiderMenuItems(flat, 'GATEWAY');
    assert.deepEqual(
      byGroup.map((item) => item.key),
      ['routes', 'audit']
    );

    const byPath = searchFlatSiderMenuItems(flat, '/dashboard');
    assert.deepEqual(
      byPath.map((item) => item.key),
      ['dashboard']
    );
  });

  it('returns an empty list when nothing matches', () => {
    assert.deepEqual(searchFlatSiderMenuItems(flat, 'nonexistent'), []);
  });
});

describe('orderQuickFindItems', () => {
  const flat = flattenSiderMenuItems(SAMPLE_MENU);

  it('places recently visited valid paths first without duplicating items', () => {
    const ordered = orderQuickFindItems(flat, [
      '/gateway/audit',
      '/unknown',
      '/models/deployments',
      '/gateway/audit'
    ]);
    assert.deepEqual(
      ordered.map((item) => item.key),
      ['audit', 'deployments', 'dashboard', 'catalog', 'routes']
    );
  });

  it('returns the original order when recent paths are empty', () => {
    assert.equal(orderQuickFindItems(flat, []), flat);
  });
});
