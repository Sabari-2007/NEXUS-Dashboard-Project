import express from 'express';
import { loadData, filterRows, summarize, groupSummary, insights, comparisonPeriods } from './processing.js';

export function createApp() {
  const app = express();
  const data = loadData();
  const services = [...new Set(data.rows.map(row => row.service))].sort();
  const regions = [...new Set(data.rows.map(row => row.region))].sort();
  const dates = data.rows.map(row => row.date).sort();
  app.disable('x-powered-by');
  app.get('/api/meta', (_req, res) => res.json({ services, regions, from: dates[0], to: dates.at(-1) }));
  app.get('/api/quality', (_req, res) => {
    const counts = {};
    for (const issue of data.issues) counts[issue.type] = (counts[issue.type] ?? 0) + 1;
    res.json({ sourceCount: data.sourceCount, retainedCount: data.rows.length, counts, issues: data.issues });
  });
  app.get('/api/dashboard', (req, res) => {
    const filters = {};
    for (const key of ['service', 'region', 'search', 'from', 'to']) {
      if (req.query[key] !== undefined && typeof req.query[key] !== 'string')
        return res.status(400).json({ error: 'Filter values must be strings.' });
      filters[key] = req.query[key] ?? '';
    }
    for (const key of ['from', 'to']) {
      const value = filters[key];
      if (value && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) ||
          new Date(value).toISOString().slice(0, 10) !== value))
        return res.status(400).json({ error: 'Dates must be valid YYYY-MM-DD values.' });
    }
    if (filters.from && filters.to && filters.from > filters.to)
      return res.status(400).json({ error: 'Start date must be on or before end date.' });
    const rows = filterRows(data.rows, filters);
    res.json({ summary: summarize(rows), daily: groupSummary(rows, 'date'),
      services: groupSummary(rows, 'service'), insights: insights(rows), comparison: comparisonPeriods(rows), rowCount: rows.length });
  });
  return app;
}
