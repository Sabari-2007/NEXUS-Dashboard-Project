import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, ArrowDownUp, BarChart3, CalendarDays, ChevronDown, CircleAlert, Coins, Database, Filter, Layers3, RefreshCw, RotateCcw, Search, TrendingUp, Zap } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import './styles.css';

const emptyFilters = { service: '', region: '', search: '', from: '', to: '' };
const number = new Intl.NumberFormat('en-US');
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
const percent = value => `${value.toFixed(2)}%`;
const compact = value => new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
const shortDate = value => new Date(`${value}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

function Brand() {
  return <div className="brand">
    <div className="brand-mark" aria-hidden="true"><svg viewBox="0 0 36 36" fill="none"><path d="M7 26V10h5l12 15V10h5v16h-5L12 11v15H7Z" fill="currentColor"/><path d="m7 7 5-3h17l-5 3H7Z" fill="#55e5ed"/></svg></div>
    <div><div className="brand-name">NEXUS</div><div className="brand-sub">Service Operations Intelligence</div></div>
  </div>;
}

function Kpi({ icon: Icon, title, value, caption, tone }) {
  return <article className={`kpi ${tone}`}>
    <div className="kpi-top"><span className="kpi-label">{title}</span><span className="icon-box"><Icon size={19}/></span></div>
    <div className="kpi-value">{value}</div><div className="kpi-caption">{caption}</div>
  </article>;
}

function FilterBar({ filters, setFilters, meta, reset }) {
  const change = (key, value) => setFilters(old => ({ ...old, [key]: value }));
  return <section className="filter-panel" aria-label="Dashboard filters">
    <div className="filter-heading"><Filter size={16}/> <span>Filters</span></div>
    <div className="filter-grid">
      <label>Service<select value={filters.service} onChange={e => change('service', e.target.value)}>
        <option value="">All services</option>{meta?.services.map(s => <option key={s} value={s}>{s}</option>)}
      </select></label>
      <label>Region<select value={filters.region} onChange={e => change('region', e.target.value)}>
        <option value="">All regions</option>{meta?.regions.map(s => <option key={s} value={s}>{s}</option>)}
      </select></label>
      <label>Search services<span className="input-icon"><Search size={15}/><input type="search" placeholder="Search name" value={filters.search} onChange={e => change('search', e.target.value)}/></span></label>
      <label>From<input type="date" value={filters.from || meta?.from || ''} onChange={e => change('from', e.target.value)}/></label>
      <label>To<input type="date" value={filters.to || meta?.to || ''} onChange={e => change('to', e.target.value)}/></label>
      <button className="secondary reset" onClick={reset}><RotateCcw size={15}/> Reset</button>
    </div>
  </section>;
}

function TrendChart({ daily }) {
  const [metric, setMetric] = useState('requests');
  return <section className="panel chart-panel">
    <div className="panel-heading"><div><div className="eyebrow">VOLUME & RELIABILITY</div><h2>Daily trends</h2></div>
      <div className="segmented" aria-label="Chart metric">
        <button aria-pressed={metric === 'requests'} onClick={() => setMetric('requests')}>Requests</button>
        <button aria-pressed={metric === 'errorRate'} onClick={() => setMetric('errorRate')}>Error rate</button>
      </div>
    </div>
    <div className="chart-wrap" role="img" aria-label={metric === 'requests' ? 'Daily request volume chart' : 'Daily error rate chart'}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={daily} margin={{ top: 12, right: 14, left: 0, bottom: 0 }}>
          <defs><linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#45d5e4" stopOpacity={0.34}/><stop offset="100%" stopColor="#45d5e4" stopOpacity={0.015}/></linearGradient></defs>
          <CartesianGrid vertical={false} stroke="#273650" strokeDasharray="3 5"/>
          <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fill: '#9cacc5', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={35}/>
          <YAxis tickFormatter={v => metric === 'requests' ? compact(v) : `${v.toFixed(2)}%`} tick={{ fill: '#9cacc5', fontSize: 11 }} axisLine={false} tickLine={false} width={58}/>
          <Tooltip labelFormatter={shortDate} formatter={v => [metric === 'requests' ? number.format(v) : percent(v), metric === 'requests' ? 'Requests' : 'Error rate']}
            contentStyle={{ background: '#17243a', border: '1px solid #354762', borderRadius: 8, color: '#eef4ff' }} labelStyle={{ color: '#eef4ff' }}/>
          <Area type="monotone" dataKey={metric} stroke="#45d5e4" strokeWidth={2.5} fill="url(#areaFill)" isAnimationActive={false}/>
        </AreaChart>
      </ResponsiveContainer>
    </div>
    <div className="legend"><span/> {metric === 'requests' ? 'Daily requests' : 'Daily error rate'}</div>
  </section>;
}

function Insights({ items, comparison }) {
  const ranked = [...items].sort((a, b) => (b.later - b.earlier) / Math.max(b.earlier, 0.001) - (a.later - a.earlier) / Math.max(a.earlier, 0.001));
  return <section className="panel insights-panel">
    <div className="eyebrow">PERIOD COMPARISON</div><h2>Operational insights</h2>
    <p className="panel-description">Increases across equal-length windows.</p>
    {ranked.length ? <div className="insight-list">{ranked.slice(0, 3).map(item =>
      <div className="insight" key={item.service + item.type}>
        <span className="insight-icon"><TrendingUp size={16}/></span>
        <div><strong>{item.service}</strong><p>{item.type === 'error rate' ? 'Error rate' : 'Median daily P95'} rose from {item.unit === '%' ? percent(item.earlier) : `${item.earlier} ms`} to {item.unit === '%' ? percent(item.later) : `${item.later} ms`}.</p></div>
      </div>)}</div> : <p className="muted">No increases found in the available comparison windows.</p>}
    <details className="method"><summary>How comparisons work</summary>
      {comparison ? <p>Earlier: {comparison.earlierFrom} to {comparison.earlierTo}<br/>Later: {comparison.laterFrom} to {comparison.laterTo}<br/>{comparison.days} calendar days per window.</p>
        : <p>At least two distinct dates are required for a comparison.</p>}
      <p>Compares the first and last equal calendar-day windows in the selected data span. Each window needs at least 80% of days represented for that service. Error rates use summed errors and requests. Latency compares medians of available daily P95 values. Missing latency values are ignored. These changes do not establish service health.</p></details>
  </section>;
}

function PerformanceTable({ services }) {
  const [sort, setSort] = useState({ key: 'requests', direction: -1 });
  const changeSort = key => setSort(old => ({ key, direction: old.key === key ? -old.direction : -1 }));
  const sorted = useMemo(() => [...services].sort((a, b) => {
    const x = a[sort.key], y = b[sort.key];
    return sort.direction * (typeof x === 'string' ? x.localeCompare(y) : x - y);
  }), [services, sort]);
  const total = services.reduce((n, s) => n + s.requests, 0);
  return <section className="panel table-panel">
    <div className="panel-heading"><div><div className="eyebrow">SERVICE BREAKDOWN</div><h2>Service performance</h2></div><span className="count-pill">{services.length} {services.length === 1 ? 'service' : 'services'}</span></div>
    <div className="table-scroll"><table><thead><tr>
      {[['service','Service'], ['requests','Requests'], ['errorRate','Error rate'], ['cost','Cost']].map(([key, label]) =>
        <th key={key} aria-sort={sort.key === key ? (sort.direction === 1 ? 'ascending' : 'descending') : 'none'}>
          <button onClick={() => changeSort(key)}>{label} <ArrowDownUp size={13}/></button>
        </th>)}
    </tr></thead><tbody>{sorted.map(s => <tr key={s.service}>
      <td><span className="service-name"><span className="service-dot"/>{s.service}</span></td>
      <td><div className="request-cell"><span>{number.format(s.requests)}</span><span className="mini-track"><i style={{ width: `${total ? s.requests / total * 100 : 0}%` }}/></span></div></td>
      <td>{percent(s.errorRate)}</td><td>{money.format(s.cost)}</td>
    </tr>)}</tbody></table></div>
  </section>;
}

function Quality({ quality }) {
  if (!quality) return null;
  return <section className="panel quality">
    <div className="quality-title"><Database size={18}/><h2>Data quality</h2><span className="count-pill">Source audit</span></div>
    <p className="panel-description">{number.format(quality.retainedCount)} of {number.format(quality.sourceCount)} source records retained. Quality decisions apply to the full dataset.</p>
    <p className="panel-description">{quality.counts.duplicate ?? 0} identical duplicates removed · {quality.counts.conflict ?? 0} conflicting records quarantined · {quality.counts.invalid ?? 0} invalid records excluded.</p>
    <details><summary>Review processing decisions <ChevronDown size={15}/></summary>
      <ul>{quality.issues.map((issue, index) => <li key={index}><strong>{issue.type}</strong> · {issue.decision || `Normalized ${issue.original} to ${issue.service}`}
        {issue.record && <span> · {issue.record.date} / {issue.record.service} / {issue.record.region}</span>}
        {!issue.record && issue.date && <span> · {issue.date} / {issue.service}</span>}
        {issue.type === 'duplicate' && <span>. Matching request, error, latency and cost values were counted once.</span>}
        {issue.type === 'conflict' && <span>. Source name {issue.originalService}, {number.format(issue.record.requests)} requests. Retained {number.format(issue.retained.requests)} requests under the canonical name. The source has no record ID to resolve the conflicting measurements.</span>}
        {issue.type === 'cost' && <span>. Source value {money.format(issue.original)}. A billing adjustment is possible and requires confirmation.</span>}
        {issue.type === 'latency' && <span>. Missing latency is excluded from latency comparisons.</span>}
      </li>)}</ul>
      <p>Full record details are available from <a href="/api/quality">the quality API</a>.</p>
    </details>
  </section>;
}

function App() {
  const [filters, setFilters] = useState(emptyFilters);
  const [meta, setMeta] = useState(null), [quality, setQuality] = useState(null);
  const [data, setData] = useState(null), [error, setError] = useState('');
  const [loading, setLoading] = useState(true), [revision, setRevision] = useState(0);
  const reset = useCallback(() => setFilters({ ...emptyFilters }), []);
  useEffect(() => {
    const controller = new AbortController();
    Promise.all(['/api/meta', '/api/quality'].map(async url => {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error('Unable to load dataset information.');
      return response.json();
    })).then(([m, q]) => { setMeta(m); setQuality(q); }).catch(e => {
      if (e.name !== 'AbortError') setError(e.message);
    });
    return () => controller.abort();
  }, [revision]);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
        const response = await fetch(`/api/dashboard?${params}`, { signal: controller.signal });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to load dashboard.');
        setData(result); setError('');
      } catch (e) {
        if (e.name !== 'AbortError') { setError(e.message); setData(null); }
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }, 180);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [filters, revision]);
  return <>
    <header className="topbar"><div className="top-inner"><Brand/><div className="status"><span/> Dataset workspace</div></div></header>
    <main>
      <div className="page-heading"><div><div className="eyebrow page-eyebrow"><Layers3 size={14}/> OPERATIONS ANALYTICS</div>
        <h1>Service overview</h1><p>Explore service traffic, reliability and spend across your dataset.</p></div>
        <button className="secondary refresh" onClick={() => setRevision(v => v + 1)}><RefreshCw size={16}/> Refresh</button>
      </div>
      <FilterBar {...{ filters, setFilters, meta, reset }}/>
      {error && <div className="notice error" role="alert"><CircleAlert size={18}/> {error} <button className="secondary" onClick={() => setRevision(v => v + 1)}>Retry</button></div>}
      {loading && !data && <div className="notice" role="status">Loading dashboard…</div>}
      {data && <>
        <div className="section-label"><span>KEY METRICS</span><span className="loading-label" role="status">{loading ? 'Updating…' : ''}</span></div>
        <div className="kpi-grid">
          <Kpi icon={Zap} title="Total requests" value={number.format(data.summary.requests)} caption="Requests in selected records" tone="cyan"/>
          <Kpi icon={Activity} title="Overall error rate" value={percent(data.summary.errorRate)} caption={`${number.format(data.summary.errors)} total errors`} tone="indigo"/>
          <Kpi icon={Coins} title="Total cost" value={money.format(data.summary.cost)} caption="Valid recorded costs · USD" tone="violet"/>
        </div>
        {data.rowCount ? <>
          <div className="analysis-grid"><TrendChart daily={data.daily}/><Insights items={data.insights} comparison={data.comparison}/></div>
          <PerformanceTable services={data.services}/>
        </> : <div className="notice" role="status"><BarChart3 size={18}/> No records match these filters. <button className="secondary" onClick={reset}>Reset filters</button></div>}
      </>}
      <Quality quality={quality}/>
      <footer><CalendarDays size={14}/> NEXUS · Service Operations Intelligence</footer>
    </main>
  </>;
}

createRoot(document.getElementById('root')).render(<App/>);
