import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hideEmptyMenuGroups } from '../hide-empty-menu-groups';

const redirect = { path: '/models', redirect: '/models/deployments' };

const group = (children: any[], rest = {}) => ({
  name: 'models',
  path: '/models',
  children: [redirect, ...children],
  ...rest
});

const isHidden = (route: any) =>
  Boolean(hideEmptyMenuGroups([route])[0].hideInMenu);

test('hides a group whose pages are all unaccessible', () => {
  assert.equal(
    isHidden(
      group([
        { name: 'deployment', unaccessible: true },
        { name: 'benchmark', unaccessible: true }
      ])
    ),
    true
  );
});

test('hides a group whose pages are all hidden in the menu', () => {
  assert.equal(
    isHidden(group([{ name: 'deploymentDetail', hideInMenu: true }])),
    true
  );
});

test('hides a group left with only hidden and unaccessible pages', () => {
  assert.equal(
    isHidden(
      group([
        { name: 'deployment', unaccessible: true },
        { name: 'deploymentDetail', hideInMenu: true }
      ])
    ),
    true
  );
});

test('keeps a group with a visible page, and its pages', () => {
  const route = group([
    { name: 'deployment', unaccessible: true },
    { name: 'catalog' }
  ]);
  const [result] = hideEmptyMenuGroups([route]);
  assert.equal('hideInMenu' in result, false);
  assert.deepEqual(result.children, route.children);
});

test('keeps standalone pages', () => {
  const dashboard = { name: 'dashboard', path: '/dashboard', children: [] };
  const assistant = { name: 'assistant', path: '/assistant' };
  assert.deepEqual(hideEmptyMenuGroups<any>([dashboard, assistant]), [
    dashboard,
    assistant
  ]);
});

test('keeps a page that hides its children from the menu', () => {
  assert.equal(
    isHidden(
      group([{ name: 'detail', hideInMenu: true }], {
        hideChildrenInMenu: true
      })
    ),
    false
  );
});

test('hides a group whose nested groups are all empty', () => {
  const [result] = hideEmptyMenuGroups<any>([
    {
      name: 'outer',
      children: [
        { name: 'inner', children: [{ name: 'page', unaccessible: true }] }
      ]
    }
  ]);
  assert.equal(result.hideInMenu, true);
  assert.equal(result.children[0].hideInMenu, true);
});

test('reads groups declared with routes and leaves the input untouched', () => {
  const route = {
    name: 'models',
    routes: [{ name: 'deployment', unaccessible: true }]
  };
  assert.equal(isHidden(route), true);
  assert.equal('hideInMenu' in route, false);
});

test('falls back to routes when children is an empty array', () => {
  const route = {
    name: 'models',
    children: [],
    routes: [{ name: 'deployment', unaccessible: true }]
  };
  const [result] = hideEmptyMenuGroups([route]);
  assert.equal(result.hideInMenu, true);
  assert.deepEqual(result.children, route.routes);
  assert.equal('hideInMenu' in route, false);
});
