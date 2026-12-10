# MAVRION CORE — Anomaly Intelligence

## Purpose
The latency anomaly evaluator compares a provider only with its own historical response-time baseline. It uses the median and median absolute deviation (MAD), which are less sensitive to isolated historical spikes than a mean/standard-deviation baseline.

## Decision rule
- At least 8 baseline observations are required.
- The latest 3 observations form a separate evaluation window.
- All 3 latest observations must exceed the baseline median plus the greatest of: 100 ms, 50% of the median, or 3 × 1.4826 × MAD.
- The baseline must be recent (24-hour maximum age by default).
- Insufficient or stale evidence returns `INSUFFICIENT_DATA`; it never becomes a green/healthy verdict.

## Scope and limitations
This is a sustained provider-latency anomaly signal only. It does not establish chain safety, consensus, finality, decentralization, provider independence, or transaction correctness. It does not replace the existing fixed-threshold incident rules. The evaluator is pure and stateless; persistence, deduplication, incident lifecycle, and notifications require separate integration and tests before production use.
