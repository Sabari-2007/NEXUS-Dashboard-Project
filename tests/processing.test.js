import test from 'node:test';
import assert from 'node:assert/strict';
import { processRows, normalizeService, filterRows, summarize, insights } from '../server/processing.js';

const sample = { date: '2026-10-01', service: 'Search', region: 'us-east-1', requests: 100, errors: 5, p95_ms: 50, cost_usd: 2 };

test('normalizes service names and removes only identical duplicates', () => {
  assert.equal(normalizeService('  SEARCH  '), 'search');
  const result = processRows([sample, { ...sample }, { ...sample, service: ' search ', requests: 200 }]);
  assert.equal(result.rows.length, 1);
  assert.deepEqual(result.issues.map(i => i.type), ['normalized', 'duplicate', 'conflict']);
  assert.equal(result.rows[0].requests, 100);
});

test('unknown latency and unverified negative cost are preserved as unknown', () => {
  const original = { ...sample, p95_ms: null, cost_usd: -4 };
  const result = processRows([original]);
  assert.equal(result.rows[0].p95_ms, null);
  assert.equal(result.rows[0].cost_usd, null);
  assert.equal(original.cost_usd, -4);
  assert.equal(summarize(result.rows).cost, 0);
  assert.equal(summarize(result.rows).requests, 100);
  assert.deepEqual(result.issues.map(i => i.type), ['normalized', 'latency', 'cost']);
});

test('error rate uses total errors divided by total requests', () => {
  const result = summarize([sample, { ...sample, requests: 900, errors: 9 }]);
  assert.ok(Math.abs(result.errorRate - 1.4) < 1e-12);
  assert.equal(result.cost, 4);
  assert.equal(summarize([]).errorRate, 0);
  assert.equal(summarize([{ ...sample, requests: 0, errors: 0 }]).errorRate, 0);
});

test('filters by normalized service, region, search and inclusive dates', () => {
  const rows = processRows([sample, { ...sample, date: '2026-10-02', service: 'Ledger' }]).rows;
  assert.equal(filterRows(rows, { service: ' SEARCH ', region: 'us-east-1', from: '2026-10-01', to: '2026-10-01' }).length, 1);
  assert.equal(filterRows(rows, { search: 'edg' })[0].service, 'ledger');
  assert.equal(filterRows(rows, { region: 'eu-west-1' }).length, 0);
});

test('invalid counts are excluded and comparisons ignore missing latency', () => {
  const result = processRows([{ ...sample, errors: 101 }, { ...sample, p95_ms: null },
    { ...sample, date: '2026-10-02', p95_ms: 80, errors: 10 }]);
  assert.equal(result.rows.length, 2);
  assert.ok(result.issues.some(i => i.type === 'invalid'));
  const changes = insights(result.rows);
  assert.ok(changes.some(i => i.type === 'error rate'));
  assert.ok(!changes.some(i => i.type === 'median daily P95'));
});
