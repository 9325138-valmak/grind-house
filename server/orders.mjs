// Keeps pickup orders and refuses abuse. This demo holds orders in memory and prints each one to the log;
// a real cafe would forward them to its POS, an email inbox or a kitchen printer here.

import { createHash, randomInt } from 'node:crypto';

const ORDERS_PER_HOUR_PER_VISITOR = 5;
const DUPLICATE_WINDOW_MS = 60_000;
const KEEP_MS = 24 * 60 * 60_000;

const orders = [];
const recentByVisitor = new Map();

const fingerprint = (order) =>
  createHash('sha256').update(JSON.stringify([order.items.map((line) => [line.id, line.quantity]), order.name, order.pickupTime])).digest('hex');

function prune(now) {
  while (orders.length && now - orders[0].createdAt > KEEP_MS) {
    orders.shift();
  }
  for (const [visitor, times] of recentByVisitor) {
    const kept = times.filter((entry) => now - entry.at < 60 * 60_000);
    if (kept.length) recentByVisitor.set(visitor, kept);
    else recentByVisitor.delete(visitor);
  }
}

// `visitor` is the client's address. Returns { saved } or { error }.
export function saveOrder(order, visitor, now = Date.now()) {
  prune(now);
  const recent = recentByVisitor.get(visitor) ?? [];
  if (recent.length >= ORDERS_PER_HOUR_PER_VISITOR) {
    return { error: 'Too many orders from this connection in the last hour. Please call the cafe.' };
  }
  const key = fingerprint(order);
  if (recent.some((entry) => entry.key === key && now - entry.at < DUPLICATE_WINDOW_MS)) {
    return { error: 'This exact order was just placed. It was not sent twice. Tell the visitor it is already in.' };
  }
  const saved = { orderNumber: `GH-${randomInt(1000, 10000)}`, ...order, createdAt: now };
  orders.push(saved);
  recentByVisitor.set(visitor, [...recent, { key, at: now }]);
  console.log(`[order] ${saved.orderNumber} ${saved.pickupDate} ${saved.pickupTime} ${saved.name}: ` +
    `${saved.items.map((line) => `${line.quantity}x ${line.name}`).join(', ')} = $${saved.total.toFixed(2)}`);
  return { saved };
}

export const listOrders = () => [...orders];
