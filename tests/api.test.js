import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';

test('REST endpoints return metadata, filtered metrics, quality and validation errors', async () => {
  const server = createApp().listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const meta = await (await fetch(base + '/api/meta')).json();
    assert.equal(meta.services.length, 8);
    assert.equal(meta.regions.length, 4);
    const all = await (await fetch(base + '/api/dashboard')).json();
    assert.ok(all.summary.requests > 0);
    assert.deepEqual(all.comparison, { days: 15, earlierFrom: '2026-10-01', earlierTo: '2026-10-15',
      laterFrom: '2026-10-16', laterTo: '2026-10-30' });
    assert.equal(all.daily.reduce((sum, day) => sum + day.requests, 0), all.summary.requests);
    const filtered = await (await fetch(base + '/api/dashboard?service=SEARCH&from=2026-10-01&to=2026-10-02')).json();
    assert.equal(filtered.services.length, 1);
    assert.equal(filtered.services[0].service, 'search');
    assert.equal(filtered.daily.length, 2);
    assert.equal(filtered.comparison.days, 1);
    assert.equal(filtered.summary.errorRate, filtered.summary.errors / filtered.summary.requests * 100);
    const empty = await (await fetch(base + '/api/dashboard?service=missing')).json();
    assert.equal(empty.rowCount, 0);
    assert.equal(empty.summary.errorRate, 0);
    const quality = await (await fetch(base + '/api/quality')).json();
    assert.equal(quality.counts.duplicate, 1);
    assert.equal(quality.counts.conflict, 1);
    assert.equal(quality.retainedCount, 239);
    assert.equal((await fetch(base + '/api/dashboard?from=2026-02-30')).status, 400);
    assert.equal((await fetch(base + '/api/dashboard?from=2026-10-20&to=2026-10-01')).status, 400);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
