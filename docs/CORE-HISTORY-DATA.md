# MAVRION CORE — Historical Data Schema

**Status:** Migration and local SQLite integrity test are committed as preparation. No D1 database, binding, scheduled writer, retention job or production history API is configured by this migration alone.

## Migration

- File: `migrations/0001_core_observations.sql`
- Test: `python3 scripts/core-schema-test.py`
- Tables: `core_networks` and `core_provider_observations`.
- Supported network keys are constrained to the seven CORE networks.
- Provider identifiers, sample kinds, status values, error codes, latency bounds and numeric block-height strings are constrained by the database.
- Indexes support network/provider time-series reads and retention cleanup.

## Data minimization

The schema stores only network/provider observations: observed time, status, latency, block height, chain ID, a normalized error code and sample kind. It intentionally has no columns for wallet addresses, account identifiers, IP addresses, credentials, private keys, seed phrases or raw provider response bodies.

Block heights and chain IDs are stored as decimal text to avoid JavaScript integer precision loss across EVM, Sui and TRON data.

## Retention and operational requirements

The initial retention target is 30 days. A scheduled cleanup task must delete older rows using the indexed `created_at` column. This is a policy target, not an automatic D1 TTL feature. Cleanup must be measured and monitored after deployment.

Before enabling production writes:
1. Provision a D1 database in the correct Cloudflare account.
2. Configure a Pages-compatible binding for the deployed runtime.
3. Apply migrations through the deployment process and verify the schema version.
4. Add an authenticated or strictly server-owned scheduled sampling path; never accept arbitrary provider URLs from clients.
5. Add bounded read endpoints, pagination and per-network query limits.
6. Add incident derivation only after baseline samples establish sensible thresholds.
7. Verify backup, retention, access logging and failure behavior.

No user-facing historical monitoring or uptime claim should be sold until scheduled samples, retention, provider coverage and production runtime behavior have been verified.
