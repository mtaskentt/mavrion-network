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
