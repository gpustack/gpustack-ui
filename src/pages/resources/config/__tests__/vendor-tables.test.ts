import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  AddWorkerDockerNotes,
  GPUDriverMap,
  GPUsConfigs,
  ManufacturerMap,
  VendorDriverKeyMap,
  dockerEnvCommandMap,
  manfacturerValueMap,
  registerAddWokerCommandMap
} from '../gpu-driver';

// A vendor is described by several parallel tables and switches. Adding one to
// `GPUDriverMap` and forgetting one of them leaves a blank logo or a missing
// command, which nothing else catches, so every vendor must appear in each.

const source = (path: string) =>
  readFileSync(join(process.cwd(), path), 'utf8');

test('every vendor has an entry in each table of gpu-driver', () => {
  const tables: Record<string, object> = {
    ManufacturerMap,
    GPUsConfigs,
    dockerEnvCommandMap,
    registerAddWokerCommandMap,
    AddWorkerDockerNotes
  };
  const missing = Object.entries(GPUDriverMap).flatMap(([vendor, driver]) =>
    Object.entries(tables)
      .filter(([, table]) => !(driver in table))
      .map(([name]) => `${vendor} is missing from ${name}`)
  );
  assert.deepEqual(missing, []);
});

test('every vendor value resolves to a driver', () => {
  const drivers = new Set(Object.values(GPUDriverMap));
  const broken = Object.entries(manfacturerValueMap)
    .filter(([, value]) => !drivers.has(VendorDriverKeyMap[value]))
    .map(([vendor]) => vendor);
  assert.deepEqual(broken, []);
});

test('every driver has a vendor value that maps back to it', () => {
  const values: Record<string, string> = manfacturerValueMap;
  const broken = Object.entries(GPUDriverMap)
    .filter(([vendor, driver]) => VendorDriverKeyMap[values[vendor]] !== driver)
    .map(([vendor]) => vendor);
  assert.deepEqual(broken, []);
});

// These files cannot be imported by the test runner (assets, UI library), so
// they are checked by reference.
test('every vendor is referenced where it is drawn or listed', () => {
  const checks: [string, (vendor: string) => RegExp][] = [
    [
      'src/pages/cluster-management/components/support-gpus.tsx',
      (vendor) => new RegExp(`GPUDriverMap\\.${vendor}\\b`)
    ],
    [
      'src/pages/backends/config/index.ts',
      (vendor) => new RegExp(`GPUDriverMap\\.${vendor}\\b`)
    ],
    [
      'src/pages/gpu-service/templates/components/template-card.tsx',
      (vendor) => new RegExp(`manfacturerValueMap\\.${vendor}\\b`)
    ]
  ];
  const missing = checks.flatMap(([file, pattern]) => {
    const text = source(file);
    return Object.keys(manfacturerValueMap)
      .filter((vendor) => !pattern(vendor).test(text))
      .map((vendor) => `${vendor} is not referenced in ${file}`);
  });
  assert.deepEqual(missing, []);
});

test('every vendor has a tag colour', () => {
  const text = source('src/pages/gpu-service/templates/config/index.tsx');
  const missing = Object.values(manfacturerValueMap).filter(
    (value) => !new RegExp(`^\\s*${value}:`, 'm').test(text)
  );
  assert.deepEqual(missing, []);
});
