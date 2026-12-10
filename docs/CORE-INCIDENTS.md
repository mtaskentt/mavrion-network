# MAVRION CORE — Incident Derivation

**Status:** Provisional, stateless derivation logic with automated tests. It is not connected to production D1 observations, a scheduler, a notification channel or a customer-facing alert service.

## Detection rules

The pure function in `functions/lib/core/incidents.js` groups observations by network and provider, sorts them by observation time and derives provisional active incidents:

- **Provider unavailable:** 2 consecutive `UNAVAILABLE` samples (default).
- **High latency:** 3 consecutive `RESPONDED` samples at or above 2,000 ms (default); severity becomes critical at or above 5,000 ms.
- **Block height stalled:** 3 consecutive valid responses with the same block height spanning at least 5 minutes (default).

Thresholds are configurable and validated. Invalid observations are ignored. A successful observation breaks an outage streak. A stalled-height signal is only a heuristic: chain production cadence and sampling interval vary, so it must not be interpreted as proof of a chain halt.

## Evidence and lifecycle

Each derived incident includes its network, provider, severity, sample count, time range and bounded normalized evidence fields. The incident ID is deterministic for the current evidence window, not a durable database identifier.

This module is deliberately stateless. Before production alerting, MAVRION must add:
1. D1 observation ingestion from a server-owned scheduled sampler.
2. Incident persistence, deduplication and lifecycle transitions (open, update, resolve).
3. Per-network/provider baselines and threshold calibration.
4. Alert delivery controls, retries, customer preferences and abuse protection.
5. Operational monitoring and end-to-end tests against the deployed Cloudflare runtime.

Do not advertise uptime, real-time alerts or historical incident coverage until those pieces are deployed and verified.

## Test

Run `node scripts/core-incident-test.mjs`. The security workflow runs this test on pushes and pull requests.
