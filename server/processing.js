import { readFileSync } from 'node:fs';

export const normalizeService = value => String(value ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

export function processRows(source) {
  const rows = [];
  const seen = new Map();
  const issues = [];
  for (const [index, raw] of source.entries()) {
    const row = { ...raw, service: normalizeService(raw.service), region: String(raw.region ?? '').trim() };
    const key = JSON.stringify([row.date, row.service, row.region]);
    const previous = seen.get(key);
    if (previous) {
      const fields = ['requests', 'errors', 'p95_ms', 'cost_usd'];
      const identical = fields.every(field => previous[field] === row[field]);
      issues.push({ type: identical ? 'duplicate' : 'conflict', index, key, originalService: raw.service,
        record: row, retained: previous,
        decision: identical ? 'Removed identical duplicate' : 'Quarantined conflicting record; retained earlier canonical record' });
      continue;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row.date) || !row.service || !row.region ||
        !Number.isSafeInteger(row.requests) || !Number.isSafeInteger(row.errors) ||
        row.requests < 0 || row.errors < 0 || row.errors > row.requests) {
      issues.push({ type: 'invalid', index, record: row, decision: 'Excluded invalid request counts or dimensions' });
      continue;
    }
    if (raw.service !== row.service) issues.push({ type: 'normalized', index, original: raw.service, service: row.service });
    if (!Number.isFinite(row.p95_ms) || row.p95_ms < 0) {
      row.p95_ms = null;
      issues.push({ type: 'latency', index, date: row.date, service: row.service, decision: 'Unknown latency' });
    }
    if (!Number.isFinite(row.cost_usd) || row.cost_usd < 0) {
      issues.push({ type: 'cost', index, date: row.date, service: row.service, original: row.cost_usd,
        decision: 'Excluded from cost totals; adjustment meaning unverified' });
      row.cost_usd = null;
    }
    seen.set(key, row);
    rows.push(row);
  }
  return { rows, issues, sourceCount: source.length };
}

export function loadData() {
  return processRows(JSON.parse(readFileSync(new URL('../data/service-usage.json', import.meta.url), 'utf8')));
}

export function filterRows(rows, filters = {}) {
  const service = filters.service ? normalizeService(filters.service) : '';
  const search = normalizeService(filters.search);
  return rows.filter(row => (!service || row.service === service) &&
    (!filters.region || row.region === filters.region) &&
    (!filters.from || row.date >= filters.from) && (!filters.to || row.date <= filters.to) &&
    (!search || row.service.includes(search)));
}

export function summarize(rows) {
  const requests = rows.reduce((sum, row) => sum + row.requests, 0);
  const errors = rows.reduce((sum, row) => sum + row.errors, 0);
  const cost = rows.reduce((sum, row) => sum + (row.cost_usd ?? 0), 0);
  return { requests, errors, errorRate: requests ? errors / requests * 100 : 0, cost: Math.round(cost * 100) / 100 };
}

export function groupSummary(rows, field) {
  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row[field])) groups.set(row[field], []);
    groups.get(row[field]).push(row);
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([key, values]) => ({ [field]: key, ...summarize(values) }));
}

export function comparisonPeriods(rows) {
  const dates = [...new Set(rows.map(row => row.date))].sort();
  if (dates.length < 2) return null;
  const days = Math.floor((Date.parse(dates.at(-1)) - Date.parse(dates[0])) / 86400000) + 1;
  const window = Math.floor(days / 2);
  if (!window) return null;
  const day = 86400000;
  const iso = time => new Date(time).toISOString().slice(0, 10);
  const start = Date.parse(dates[0]), end = Date.parse(dates.at(-1));
  return { days: window, earlierFrom: dates[0], earlierTo: iso(start + (window - 1) * day),
    laterFrom: iso(end - (window - 1) * day), laterTo: dates.at(-1) };
}

// Compare equal calendar windows at the ends of the selected range.
export function insights(rows) {
  const periods = comparisonPeriods(rows);
  if (!periods) return [];
  const { days: window, earlierFrom, laterTo } = periods;
  const start = Date.parse(earlierFrom), end = Date.parse(laterTo);
  const services = [...new Set(rows.map(row => row.service))];
  return services.flatMap(service => {
    const subset = rows.filter(row => row.service === service);
    const earlier = subset.filter(row => Date.parse(row.date) < start + window * 86400000);
    const later = subset.filter(row => Date.parse(row.date) > end - window * 86400000);
    const earlierDays = new Set(earlier.map(row => row.date)).size;
    const laterDays = new Set(later.map(row => row.date)).size;
    // Avoid drawing comparisons when either window has sparse coverage.
    if (earlierDays < Math.ceil(window * 0.8) || laterDays < Math.ceil(window * 0.8)) return [];
    const coverage = { days: window, earlierDays, laterDays,
      earlierFrom, laterTo };
    const a = summarize(earlier), b = summarize(later);
    const result = [];
    if (a.requests && b.requests && b.errorRate > a.errorRate) {
      result.push({ service, type: 'error rate', earlier: a.errorRate, later: b.errorRate, unit: '%', ...coverage });
    }
    // Compare the median of available daily P95 measurements, without pooling percentiles.
    const median = values => {
      const sorted = values.map(r => r.p95_ms).filter(Number.isFinite).sort((x, y) => x - y);
      if (!sorted.length) return null;
      const mid = Math.floor(sorted.length / 2);
      return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    };
    const p = median(earlier), q = median(later);
    if (p !== null && q !== null && q > p) result.push({ service, type: 'median daily P95', earlier: p, later: q, unit: 'ms', ...coverage });
    return result;
  });
}
