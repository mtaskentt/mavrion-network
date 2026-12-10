# MAVRION CORE — Scheduled Sampler

**Status:** Worker source, D1 migrations, configuration template and automated tests are committed. The Worker is not deployed and does not write to a live D1 database until Cloudflare resources are provisioned and bound. Follow the [CORE production provisioning runbook](CORE-PRODUCTION-RUNBOOK.md) for the complete sequence.

## Runtime design

- Separate Cloudflare Worker: `workers/core-sampler/index.js`.
- Cron cadence: every 5 minutes.
- Fixed target: the seven allowlisted CORE network status routes on `https://mavrion-network.pages.dev`.
- Ethereum, Base and Arbitrum are sampled through the fixed multi-source comparison API and persist two provider observations each; BNB Smart Chain, Polygon, Sui and TRON continue to persist one configured source each. Each result is normalized and inserted into `core_provider_observations`. The latest bounded observations are then evaluated and synchronized into the durable `core_incidents` and `core_incident_events` tables.
- The Worker also removes rows older than the documented 30-day retention window.
- The Worker has no public trigger endpoint; its fetch handler returns 404.
- If the D1 binding is absent, the scheduled job fails closed rather than silently discarding measurements.
- The Pages Function `GET /api/v1/core/history` independently requires the same D1 database to be bound as `DB` in the Pages production environment. Configuring the Worker binding alone is not enough.

The sampler does not accept client-supplied URLs, RPC methods, network names or provider endpoints. Provider probing remains inside the existing fixed CORE API adapters. The sampler response is capped at 16 KiB and requests have a 15-second timeout.

## Provisioning and release steps

1. Create a D1 database named `mavrion-core` in the Cloudflare account that owns the Pages project.
2. Replace `database_id` in `workers/core-sampler/wrangler.toml` with the actual D1 database ID.
3. Apply `migrations/0001_core_observations.sql` and `migrations/0002_core_incidents.sql` to that database, in order.
4. Deploy the Worker using `workers/core-sampler/wrangler.toml` and verify its `DB` D1 binding.
5. Confirm the five-minute Cron Trigger is active.
6. In the Pages project's production environment, add a D1 database binding named `DB` and select the same `mavrion-core` database.
7. Inspect D1 rows after at least two scheduled runs, including an unavailable-provider test.
8. Confirm `core_incidents` and `core_incident_events` record open/update/reopen/resolve transitions. Customer-facing alerts still require authentication, tenant isolation and delivery controls.

## Wrangler commands

After creating the database in Cloudflare and inserting its real ID in the config, run from the repository root:

```sh
npx wrangler d1 migrations apply mavrion-core --remote --config workers/core-sampler/wrangler.toml
npx wrangler deploy --config workers/core-sampler/wrangler.toml
```

The config's `migrations_dir = "../../migrations"` points to the repository's shared `migrations/` directory. The database ID is not an API credential, but do not commit Cloudflare API tokens or other secrets. For Pages D1 binding instructions and end-to-end SQL/API verification commands, see [CORE production provisioning runbook](CORE-PRODUCTION-RUNBOOK.md).

This repository integration does not have access to Cloudflare account provisioning controls, so those account-side steps remain outstanding until independently verified.

## Test

Run `node scripts/core-sampler-test.mjs`. The test mocks D1 and the CORE status endpoint; it does not claim a live Cloudflare deployment.
