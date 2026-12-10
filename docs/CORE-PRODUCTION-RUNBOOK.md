# MAVRION CORE — Production provisioning runbook

**Purpose:** Bring the already-tested CORE scheduled sampler and historical API online without claiming that account-side resources exist before they are verified.

## Preconditions

- The Cloudflare account owns the `mavrion-network` Pages project.
- The latest `main` revision is deployed to that Pages project.
- Wrangler is available locally and authenticated to the same Cloudflare account.
- Do not paste API tokens, account credentials or secrets into GitHub issues, commits or chat.

## 1. Create the D1 database

In the Cloudflare dashboard, open **Storage & databases → D1 SQL Database** (the menu wording may vary), create a database named `mavrion-core`, and copy its database ID.

Alternatively, from the repository root, use Wrangler to create the database. If the command is run with the sampler config, first confirm the placeholder database ID does not prevent config validation.

## 2. Set the sampler database ID

Edit `workers/core-sampler/wrangler.toml` and replace:

```toml
database_id = "REPLACE_AFTER_D1_CREATION"
```

with the exact database ID returned by Cloudflare. Do not commit credentials. The database ID is an identifier, not an API secret.

## 3. Apply the D1 migrations

From the repository root:

```sh
npx wrangler d1 migrations apply mavrion-core --remote --config workers/core-sampler/wrangler.toml
```

The config points `migrations_dir` to `../../migrations`, which resolves to the repository's `migrations/` directory. Apply the migrations in order; do not manually recreate their tables.

Verify the schema:

```sh
npx wrangler d1 execute mavrion-core --remote --config workers/core-sampler/wrangler.toml --command "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('core_networks','core_provider_observations','core_incidents','core_incident_events') ORDER BY name;"
```

Expected tables: `core_networks`, `core_provider_observations`, `core_incidents`, `core_incident_events`.

## 4. Bind D1 to the Pages project

The historical API is a Pages Function and needs the same database binding:

1. Open **Workers & Pages → mavrion-network → Settings**.
2. Find **Functions → D1 database bindings** (the exact panel label can vary).
3. Add a binding with variable name **DB**.
4. Select the `mavrion-core` database and save.
5. Confirm the production environment has the binding. Preview and production bindings are separate; configure only the environments intended for testing and release.

Without this binding, `GET /api/v1/core/history` must return HTTP 503. That is an intentional fail-closed response, not a successful empty history.

## 5. Deploy the scheduled sampler

From the repository root:

```sh
npx wrangler deploy --config workers/core-sampler/wrangler.toml
```

The config declares the `DB` D1 binding and a five-minute cron trigger. Confirm the Worker deployment and Cron Trigger in the Cloudflare dashboard. The Worker has no public manual trigger; its HTTP handler intentionally returns 404.

## 6. Verify end-to-end persistence

After at least two scheduled intervals:

```sh
npx wrangler d1 execute mavrion-core --remote --config workers/core-sampler/wrangler.toml --command "SELECT network_key, provider_key, COUNT(*) AS samples, MAX(observed_at) AS latest FROM core_provider_observations GROUP BY network_key, provider_key ORDER BY network_key, provider_key;"
```

Then check the public Pages Function:

```sh
curl -i "https://mavrion-network.pages.dev/api/v1/core/history?hours=24&network=ethereum"
```

A successful response must identify `D1 persisted observations` as its source and contain actual rows with timestamps. A 503 means the Pages D1 binding or schema is not ready; do not mask it with mock data.

Check incident lifecycle tables:

```sh
npx wrangler d1 execute mavrion-core --remote --config workers/core-sampler/wrangler.toml --command "SELECT status, COUNT(*) AS total FROM core_incidents GROUP BY status; SELECT event_type, COUNT(*) AS total FROM core_incident_events GROUP BY event_type;"
```

## Release acceptance criteria

- [ ] D1 database exists and both migrations are applied.
- [ ] Worker deployment has the `DB` binding.
- [ ] Five-minute Cron Trigger is active.
- [ ] At least two scheduled sampling cycles have persisted observations.
- [ ] All seven networks appear; Ethereum, Base and Arbitrum each have two provider rows per sampling cycle when both responses are available.
- [ ] Pages production environment has the same D1 database bound as `DB`.
- [ ] Historical API returns real D1 observations, not a mocked response.
- [ ] Incident tables and retention cleanup are operating.
- [ ] A failure test confirms unavailable providers are stored as unavailable, never as healthy.
- [ ] No customer-facing uptime, consensus or security guarantee is made from these measurements alone.

## Operational boundary

The repository contains the sampler source, migrations, configuration template and automated mocked tests. Those artifacts do not create Cloudflare resources. This runbook is complete only after the account-side checks above are performed and recorded. Keep the first release read-only; customer accounts, alert delivery, API keys, strict quotas and paid subscriptions are separate release gates.
