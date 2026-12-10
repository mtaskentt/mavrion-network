# MAVRION CORE — Historical Read API

**Status:** API route and mocked behavior tests are committed. Historical data is not available until the D1 database is provisioned, migration applied, and the Pages Function receives a `DB` binding.

## Endpoint

`GET /api/v1/core/history?hours=24&network=ethereum`

- `hours`: integer from 1 to 168; defaults to 24.
- `network`: optional allowlisted network key; omit for all supported networks.
- Returns at most 500 newest observations, with a `truncated` indicator.
- Reads only the fixed `core_provider_observations` table using bound SQL parameters.
- Same-origin only, GET only, no-store.
- Returns HTTP 503 when D1 is not configured or cannot be read. It never fabricates empty history to imply a successful connection.

## Release gates

1. Create and migrate the D1 database.
2. Add the Pages D1 binding named `DB` to the production Pages project and its preview environment as appropriate.
3. Deploy the Pages Functions change.
4. Verify an unauthenticated read returns HTTP 503 before binding and a bounded response after real scheduled observations have been persisted.
5. Add tenant isolation and authentication before exposing customer-specific data or billing features. This endpoint is an internal public aggregate prototype, not a paid customer API.


## Evidence Quality (v1)

The historical endpoint also returns a per-network `evidenceQuality` summary. Its transparent 0–100 indicator combines:
- **Freshness (35%)** — how recently the latest persisted observation was recorded; freshness begins to decay after five minutes and reaches zero after one hour.
- **Observed endpoint availability (35%)** — responded samples divided by all samples in the requested window.
- **Sampling coverage (30%)** — observed sample count against the five-minute schedule's expected count for the requested window.

A network with no timestamped observations returns `score: null` and `INSUFFICIENT_DATA`, never a fabricated zero or green status. Provider count is exposed separately and is not treated as independent consensus. This indicator measures the quality of MAVRION's collected evidence only; it is not a chain-security, decentralization, finality or investment score. The current sampler uses a single configured provider per network, so provider diversity is not yet established.


Future-dated observations more than five minutes ahead of the evaluator clock are marked `CLOCK_SKEW` and receive no numeric score until clock integrity is restored. The response includes component scores and their weights so downstream consumers can reproduce the composite indicator.
