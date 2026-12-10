# MAVRION CORE — Incident Derivation

**Status:** Stateless detection rules are connected to the scheduled sampler source and a D1-backed incident lifecycle schema. The Worker and migration are committed but not deployed; no live incident history or customer alert service is active.

## Detection rules

The pure function in `functions/lib/core/incidents.js` groups observations by network and provider, sorts them by observation time and derives provisional active incidents:

- **Provider unavailable:** 2 consecutive `UNAVAILABLE` samples (default).
- **High latency:** 3 consecutive `RESPONDED` samples at or above 2,000 ms (default); severity becomes critical at or above 5,000 ms.
- **Block height stalled:** 3 consecutive valid responses with the same block height spanning at least 5 minutes (default).

Thresholds are configurable and validated. Invalid observations are ignored. A successful observation breaks an outage streak. A stalled-height signal is only a heuristic: chain production cadence and sampling interval vary, so it must not be interpreted as proof of a chain halt.

## Evidence and lifecycle

Each derived incident includes its network, provider, severity, sample count, time range and bounded normalized evidence fields. The incident ID is deterministic for the current evidence window, not a durable database identifier.

Detection remains a pure function. The scheduled sampler now has a D1 lifecycle writer that opens, updates, reopens and resolves durable incident records and appends transition events. Before production alerting, MAVRION must still add:
1. Provision D1 and apply migrations `0001_core_observations.sql` and `0002_core_incidents.sql`.
2. Deploy the sampler Worker with the real D1 binding and verify persisted lifecycle transitions.
3. Add per-network/provider baselines and threshold calibration.
4. Add alert delivery controls, retries, customer preferences and abuse protection.
5. Add operational monitoring and end-to-end tests against the deployed Cloudflare runtime.

Do not advertise uptime, real-time alerts or historical incident coverage until those pieces are deployed and verified.

## Test

Run `node scripts/core-incident-test.mjs`. The security workflow runs this test on pushes and pull requests.


## Durable lifecycle

`workers/core-sampler/index.js` now evaluates the latest bounded observations after each scheduled sample. `core_incidents` stores the current state keyed by network, provider and incident type; `core_incident_events` records `OPENED`, `UPDATED`, `REOPENED` and `RESOLVED` transitions. Repeated identical evidence does not create duplicate update events. The lifecycle remains inactive until the second migration is applied and the Worker is deployed with D1.
