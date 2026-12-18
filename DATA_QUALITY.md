# Data quality report

The bundled `data/service-usage.json` is a byte-for-byte copy of the supplied file. Processing creates new objects in memory. The original file remains unchanged.

## Source audit

The source has 241 records covering October 1–30, 2026, eight canonical service names and four regions. The processing pipeline retains 239 records.

| Finding | Decision |
| --- | --- |
| October 12, payments-api, ap-south-1 | Two identical records have 92,895 requests, 280 errors, P95 167 ms and cost $92.04. Keep one. |
| October 19, payments-api / Payments-API, ap-south-1 | Normalize the name for comparison. The canonical record has 95,398 requests, 445 errors, P95 183 ms and cost $96.98. The case-variant record has 588,035 requests, 737 errors, P95 46 ms and cost $147.03. These are conflicting measurements for the same normalized key. |
| October 5, media-resize and October 15, auth-api | P95 is null. Keep the other measurements and leave latency unknown. |
| October 9, search, ap-southeast-1 | Cost is -$130.28. Keep traffic and error counts, and exclude this value from the validated cost sum. |

## Conflicting record investigation

The October 19 source has no web-gateway entry. The adjacent web-gateway records on October 18 and 20 use ap-south-1 and have 346,739 and 583,390 requests, P95 43 and 45 ms, and costs $87.59 and $146.16. The conflicting record resembles the October 20 web-gateway values. This suggests a possible mislabel, but the source has no record ID or other evidence establishing the intended service. We retain the consistently named payments-api record and quarantine the case variant. We do not relabel it as web-gateway. The quality API retains both records for review.

## Negative cost

A credit or billing adjustment is possible. The dataset has no transaction type, invoice reference or adjustment metadata to confirm this interpretation. The dashboard excludes the negative amount from validated cost totals. Including it as a valid adjustment would reduce the full-period cost from $16,713.25 to $16,582.97. Confirm the billing semantics with the source owner before changing this policy.

## Processing policy

Service names are trimmed, whitespace is collapsed and names are lowercased. Rows are keyed by date, normalized service and region. Identical measurements are deduplicated. Conflicting measurements are quarantined after the first valid record. This ordering policy is appropriate for the supplied canonical record and should be revisited if source priorities change. Invalid request counts or dimensions are excluded. Unknown or negative latency becomes null. Negative or non-finite cost becomes null and contributes nothing to cost totals.

The report at `GET /api/quality` exposes decisions and the original values for flagged records. The source file is available for independent review.
