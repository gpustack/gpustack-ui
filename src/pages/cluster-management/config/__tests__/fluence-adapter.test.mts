import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mock, test } from 'node:test';

const fixture = (name: string) =>
  JSON.parse(
    readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8')
  );

// The adapter module reaches `@/utils` and core-ui icons through `../config`;
// the parsers under test use neither.
mock.module('@/utils', { namedExports: { convertFileSizeByUnit: () => '' } });
mock.module('@gpustack/core-ui', { namedExports: { icons: {} } });

const { cloudProviderAdapters, providerHasRegions } =
  await import('../cloud-providers.ts');
const adapter = cloudProviderAdapters.Fluence;

const vm = fixture('offer_vm');
const container = fixture('offer_container');
const noScript = fixture('offer_vm_no_startup_script');
const sold = {
  ...vm,
  id: 'sold-out',
  availability: { ...vm.availability, status: 'sold_out' }
};
const other = {
  ...vm,
  id: 'other-offer',
  osImages: ['ubuntu-22.04', 'debian-12']
};
const payload = { items: [vm, container, noScript, sold, other] };

test('only VM offers that take a startup script become instance types', () => {
  const list = adapter.parseInstanceTypes(payload);
  assert.deepEqual(
    list.map((item) => item.value),
    [vm.id, other.id]
  );
});

test('an instance type carries the offer id, GPU vendor, count and spec', () => {
  const [item] = adapter.parseInstanceTypes(payload);
  assert.equal(item.value, vm.id);
  assert.equal(item.vendor, 'nvidia');
  assert.equal(item.count, 1);
  assert.equal(item.description, 'RTX A4000 1X');
  assert.equal(item.specInfo.vram, '16 GiB');
  assert.equal(item.specInfo.vcpus, 4);
  assert.equal(item.specInfo.region, 'NO-2');
  assert.equal(item.specInfo.pricePerHour, '$0.1725/h');
  assert.match(item.label, /RTX A4000 1X - 16 GiB VRAM \/ 4 vCPUs/);
});

test('the price is kept out of the pool spec that is stored', () => {
  assert.deepEqual(adapter.volatileSpecKeys, ['pricePerHour']);
});

test('images are read from the offers and the default is the newest CUDA build with Docker', () => {
  const list = adapter.parseOSImages(payload);
  assert.equal(list[0].os_image, 'ubuntu-24.04-cuda12.8-docker');
  assert.equal(list[0].vendor, 'ubuntu');
  // Offers that cannot be bootstrapped contribute nothing.
  const shared = list.find((item) => item.os_image === 'ubuntu-22.04');
  assert.deepEqual(shared?.instanceTypes, [vm.id, other.id]);
  const alma = list.find((item) => item.os_image === 'almalinux-9');
  assert.equal(alma?.vendor, 'almaLinux');
});

test('the image list narrows to what the picked offer can boot', () => {
  const list = adapter.parseOSImages(payload);
  const forOther = adapter.matchOSImages(list, {}, other.id);
  assert.deepEqual(forOther.map((item) => item.os_image).sort(), [
    'debian-12',
    'ubuntu-22.04'
  ]);
  // No pick yet: the full list.
  assert.equal(adapter.matchOSImages(list, {}).length, list.length);
});

test('an empty or malformed payload gives empty lists', () => {
  assert.deepEqual(adapter.parseInstanceTypes(undefined), []);
  assert.deepEqual(adapter.parseOSImages({ error: 'x' }), []);
});

test('Fluence has no regions and no volumes', () => {
  assert.equal(providerHasRegions('Fluence'), false);
  assert.equal(adapter.supportsVolumes, false);
  assert.deepEqual(adapter.proxy.instanceTypes, {
    path: '/v3/gpu/offers',
    params: { workload: 'vm', perPage: 500 }
  });
});

test('a price in another currency is shown with its code', () => {
  const euro = { ...vm, price: { ...vm.price, currency: 'EUR' } };
  const [item] = adapter.parseInstanceTypes({ items: [euro] });
  assert.equal(item.specInfo.pricePerHour, 'EUR 0.1725/h');
});
