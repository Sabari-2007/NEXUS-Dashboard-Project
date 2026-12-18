# NEXUS — Service Operations Intelligence

A compact service-operations dashboard for exploring the supplied daily usage data. It provides a REST API, three KPIs, daily trends, a sortable service comparison and transparent data-quality reporting.

**Live dashboard** — [https://nexus-dashboard-9tih.onrender.com/](https://nexus-dashboard-9tih.onrender.com/)

## Architecture

- **Data** — `data/service-usage.json` is an unchanged copy of the supplied source.
- **Processing** — `server/processing.js` normalizes and validates records, filters them and calculates summaries and period comparisons in memory.
- **API** — `server/app.js` exposes read-only Express endpoints.
- **Interface** — React, Vite, Recharts and Lucide render the dashboard in `src/`. The development server mounts Vite and Express on one port.
- **Tests** — Node's built-in test runner covers processing and HTTP endpoints. An independent source audit verifies the KPIs.

No database or authentication is required. Node.js 20.19+ or 22.12+ and npm are recommended for Vite.

## Install and run

From the project directory, run this single command in CMD or a terminal

```sh
npm install && npm run dev
```

Open the local URL printed in the terminal. Set the `PORT` environment variable to use a different port.

For a production build

```sh
npm run build
npm start
```

## Deploy on Render

The included `render.yaml` defines a free Node web service. In Render, create a Blueprint from this repository and deploy it. Render supplies the port automatically. The resulting public URL serves both the dashboard and API.

Alternatively, create a Web Service with build command `npm ci && npm run build` and start command `npm start`, using the Free instance type.

Free instances can spin down when idle, so the first visit may take about a minute.

## API

| Endpoint | Description |
| --- | --- |
| `GET /api/meta` | Available services, regions and date bounds. |
| `GET /api/dashboard` | Summary, daily aggregates, service aggregates, insights and matching row count. |
| `GET /api/quality` | Source and retained counts, issue counts and individual processing decisions. |

Dashboard filters are optional and can be combined. `service` is case-insensitive, `region` matches a region, `search` matches a service substring, and `from` and `to` are inclusive ISO dates.

```text
GET /api/dashboard?service=search&region=ap-southeast-1&from=2026-10-01&to=2026-10-15
```

Invalid date formats or reversed date ranges return HTTP 400. A filter with no matches returns empty series and zero totals.

## Metric definitions

- **Total requests** — sum of valid request counts in the selected records.
- **Overall error rate** — sum of valid errors divided by sum of corresponding valid requests, multiplied by 100. A zero-request selection displays 0%.
- **Total cost** — sum of validated nonnegative recorded USD costs. Unknown costs do not contribute.
- **Daily trends** — request sums or weighted error rates by date. The service table uses the same definitions per service.
- **Operational insights** — compare the first and last equal-length calendar windows in the selected data span. An odd middle day is omitted. Each window must contain records for at least 80% of its days for the service. Error rates use summed counts. Latency compares medians of available daily P95 measurements. It does not estimate a pooled P95. Only increases are reported, and the three largest relative increases are shown. These are descriptive comparisons and do not establish service health.

## Data quality

See [DATA_QUALITY.md](DATA_QUALITY.md) for the investigation and decisions. One identical duplicate and one conflicting case-variant record are excluded. Two missing P95 values remain unknown. A negative cost may be an adjustment, but its meaning is unverified, so it is excluded from validated cost totals. The original JSON is preserved.

The independent full-period audit yields 44,229,319 requests, 167,518 errors, 0.3787487662% overall error rate and $16,713.25 validated cost. Including the unverified negative cost would yield $16,582.97.

## Tests

```sh
npm test
npm run verify:kpis
npm run build
```

The KPI audit independently excludes the two identified source records and totals costs in integer cents, then compares the result with the application summary. The audit is specific to the supplied dataset.

## Limitations and future improvements

The source is loaded at startup. Restart the server after changing the file. The application is designed for a small local dataset. Conflict resolution keeps the first valid record and flags later conflicts for review. Billing adjustment semantics and the identity of the quarantined record require confirmation from the data owner.

Possible extensions include source record IDs, explicit billing adjustment types, a review workflow for conflicts and server-side pagination if the dataset grows substantially.
