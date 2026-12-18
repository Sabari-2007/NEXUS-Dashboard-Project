import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { loadData, summarize } from '../server/processing.js';

// Independent audit of the supplied source. The two exclusions are identified
// from the original record values, without using the application's cleaner.
const source = JSON.parse(readFileSync(new URL('../data/service-usage.json', import.meta.url)));
let duplicateRemoved = false, conflictRemoved = false;
const audited = [];
for (const row of source) {
  if (row.date === '2026-10-12' && row.service === 'payments-api' &&
      row.region === 'ap-south-1' && row.requests === 92895 && row.errors === 280 &&
      row.p95_ms === 167 && row.cost_usd === 92.04) {
    if (duplicateRemoved) continue;
    duplicateRemoved = true;
  }
  if (row.date === '2026-10-19' && row.service === 'Payments-API' &&
      row.region === 'ap-south-1' && row.requests === 588035) {
    conflictRemoved = true;
    continue;
  }
  audited.push(row);
}
assert.ok(duplicateRemoved && conflictRemoved, 'Expected source audit records not found');
const requests = audited.reduce((n, r) => n + r.requests, 0);
const errors = audited.reduce((n, r) => n + r.errors, 0);
// Integer cents avoid floating point accumulation in the independent calculation.
const cents = audited.reduce((n, r) => n + (r.cost_usd >= 0 ? Math.round(r.cost_usd * 100) : 0), 0);
const expected = { requests, errors, errorRate: errors / requests * 100, cost: cents / 100 };
assert.deepEqual(summarize(loadData().rows), expected);
console.log('Independent source audit matches dashboard:', expected);
console.log('Including the unverified negative adjustment would change cost to', (cents - 13028) / 100, 'USD.');
