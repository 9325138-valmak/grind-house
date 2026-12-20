import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { MENU, getHoursAndLocation, getMenu, localNow, validateOrder } from './cafe.mjs';
import { saveOrder } from './orders.mjs';

// Thursday 17 Dec 2026, 09:00 in Portland (17:00 UTC).
const THU_9AM = new Date('2026-12-17T17:00:00Z');
// Sunday 20 Dec 2026, 14:50 in Portland.
const SUN_2_50PM = new Date('2026-12-20T22:50:00Z');

test('menu prices match menu.html', async () => {
  const page = await readFile(new URL('../menu.html', import.meta.url), 'utf8');
  for (const item of MENU) {
    assert.match(page, new RegExp(`${item.name.replace('&', '&amp;')}[\\s\\S]{0,120}\\$${item.price.toFixed(2)}`), item.name);
  }
});

test('get_menu filters by category and refuses unknown ones', () => {
  assert.equal(getMenu().items.length, MENU.length);
  assert.ok(getMenu({ category: 'coffee' }).items.every((item) => item.category === 'coffee'));
  assert.ok('error' in getMenu({ category: 'tea' }));
});

test('local time is read in Portland', () => {
  assert.deepEqual(localNow(THU_9AM), { weekday: 4, date: '2026-12-17', minutes: 540, time: '09:00' });
  assert.equal(getHoursAndLocation(THU_9AM).openNow, true);
  assert.equal(getHoursAndLocation(new Date('2026-12-17T03:00:00Z')).openNow, false);
});

test('a valid order is priced and normalized', () => {
  const { order } = validateOrder({ items: [{ id: 'flat-white', quantity: 2 }, { id: 'banana-bread', quantity: 1 }], pickupTime: '9:30', name: 'Val' }, THU_9AM);
  assert.equal(order.total, 13.25);
  assert.equal(order.pickupTime, '09:30');
});

test('orders outside the rules are refused with a reason', () => {
  const base = { items: [{ id: 'espresso', quantity: 1 }], name: 'Val' };
  assert.match(validateOrder({ ...base, pickupTime: '09:05' }, THU_9AM).error, /15 minutes/);
  assert.match(validateOrder({ ...base, pickupTime: '19:00' }, THU_9AM).error, /today's hours/);
  assert.match(validateOrder({ ...base, pickupTime: '15:10' }, SUN_2_50PM).error, /today's hours/);
  assert.match(validateOrder({ ...base, pickupTime: 'noon' }, THU_9AM).error, /24-hour/);
  assert.match(validateOrder({ ...base, items: [{ id: 'latte', quantity: 1 }], pickupTime: '10:00' }, THU_9AM).error, /not on the menu/);
  assert.match(validateOrder({ ...base, items: [{ id: 'espresso', quantity: 11 }], pickupTime: '10:00' }, THU_9AM).error, /1 to 10/);
  assert.match(validateOrder({ ...base, name: ' ', pickupTime: '10:00' }, THU_9AM).error, /name/);
});

test('the same order twice within a minute is not sent twice', () => {
  const { order } = validateOrder({ items: [{ id: 'cold-brew', quantity: 1 }], pickupTime: '10:00', name: 'Ana' }, THU_9AM);
  const now = Date.now();
  assert.ok('saved' in saveOrder(order, 'test-visitor', now));
  assert.match(saveOrder(order, 'test-visitor', now + 5_000).error, /not sent twice/);
});
