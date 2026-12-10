# MAVRION Hosting Migration Assessment

Status: preparation only. The production `main` branch and current Cloudflare project are intentionally unchanged.

## Verified repository architecture

- Static application pages and assets are in the repository root and `assets/`.
- Server endpoints are Cloudflare Pages Functions under `functions/api/v1/`.
- The current API surface includes CORE status, history and multi-source endpoints, plus Proofline verification.
- CORE persistence is defined by SQL migrations under `migrations/` and currently targets Cloudflare D1.
- Scheduled CORE sampling is implemented as a separate Cloudflare Worker under `workers/core-sampler/`.
- Existing route aliases are 200 rewrites in `_redirects`; they are not 301/302 browser redirects.
- The repository's automated checks passing does not prove that deployed APIs, database bindings, scheduled jobs, or public routes are healthy.

## Migration constraints

A static-only host is insufficient. A replacement must provide:
1. Static hosting for all seven application routes and shared assets.
2. Server-side API runtime compatible with the existing request/response behavior.
3. Persistent database with a deliberate migration from D1 SQL semantics and data.
4. A scheduled-job mechanism for CORE sampling.
5. Environment secrets and safe preview/production separation.
6. A repeatable deployment and smoke-test workflow.

## Proposed target for evaluation

Evaluate Vercel for static hosting/API routes and Supabase Postgres for persistence. This is a proposal, not a deployed or connected environment. Before implementation, validate D1-to-Postgres query compatibility, authentication/secrets, scheduler cadence, and total free-tier limits. Do not migrate production data until a verified backup and rollback plan exist.

## Safe sequence

1. Keep `main` and Cloudflare production untouched.
2. Build and test migration work only on `hosting-migration-prep`.
3. Connect the user's chosen hosting and database accounts.
4. Port one API endpoint and its tests first; verify request/response parity.
5. Port schema and test migrations against a non-production database.
6. Port the scheduled sampler and verify idempotency/retry behavior.
7. Deploy a private preview and run route, API, database, mobile, and Wi-Fi checks.
8. Switch production only after explicit user approval and a rollback-ready deployment.

## Current blockers

- No hosting provider account is connected in this workspace.
- No replacement database is connected.
- The current live redirect chain and Cloudflare dashboard-level redirect/access rules have not been inspected, so the exact cause of `ERR_TOO_MANY_REDIRECTS` remains unconfirmed.
- No production migration or DNS change has been made.
