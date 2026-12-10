# MAVRION CORE — Scheduled Sampler

**Status:** Worker source, configuration template and automated tests are committed. It is not deployed and does not write to a live D1 database until Cloudflare resources are provisioned and bound.

## Runtime design

- Separate Cloudflare Worker: `workers/core-sampler/index.js`.
- Cron cadence: every 5 minutes.
- Fixed target: the seven allowlisted CORE network status routes on `https://mavrion-network.pages.dev`.
- Ethereum, Base and Arbitrum are sampled through the fixed multi-source comparison API and persist two provider observations each; BNB Smart Chain, Polygon, Sui and TRON continue to persist one configured source each. Each result is normalized and inserted into `core_provider_observations`. The latest bounded observations are then evaluated and synchronized into the durable `core_incidents` and `core_incident_events` tables.
- The Worker also removes rows older than the documented 30-day retention window.
- The Worker has no public trigger endpoint; its fetch handler returns 404.
- If the D1 binding is absent, the scheduled job fails closed rather than silently discarding measurements.

The sampler does not accept client-supplied URLs, RPC methods, network names or provider endpoints. Provider probing remains inside the existing fixed CORE API adapters. The sampler response is capped at 16 KiB and requests have a 15-second timeout.

## Provisioning and release steps

1. Create a D1 database named `mavrion-core` in the Cloudflare account that owns the Pages project.
2. Replace `database_id` in `workers/core-sampler/wrangler.toml` with the actual D1 database ID.
3. Apply `migrations/0001_core_observations.sql` and `migrations/0002_core_incidents.sql` to that database.
4. Deploy from `workers/core-sampler` using Wrangler and verify the Worker has the `DB` D1 binding.
5. Confirm the five-minute cron trigger is active.
6. Inspect D1 rows after at least two scheduled runs, including an unavailable-provider test.
7. Confirm `core_incidents` and `core_incident_events` record open/update/reopen/resolve transitions. Customer-facing alerts still require authentication, tenant isolation and delivery controls.

Example commands (run from `workers/core-sampler` after setting the real database ID):

```sh
npx wrangler d1 create mavrion-core
npx wrangler d1 migrations apply mavrion-core --remote
npx wrangler deploy
```

The first command returns the database ID that must be entered into `wrangler.toml` before migration/deployment. Do not commit Cloudflare API tokens or credentials. This repo integration does not have access to the Cloudflare account provisioning controls, so those account-side steps remain outstanding.

## Test

Run `node scripts/core-sampler-test.mjs`. The test mocks D1 and the CORE status endpoint; it does not claim a live Cloudflare deployment.
