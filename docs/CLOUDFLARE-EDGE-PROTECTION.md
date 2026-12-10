# MAVRION — Cloudflare edge rate limiting

**Purpose:** Protect the public PROOFLINE endpoint from automated request bursts before adding paid users or scheduled monitoring.

## Current deployment constraint

The current public URL is a Cloudflare Pages `*.pages.dev` hostname. Zone-level WAF rate-limiting rules are configured on a Cloudflare zone, so do not assume a rule can be attached to the shared `pages.dev` hostname.

For a zone-level rule, first attach a custom domain to the Pages project and ensure that domain is active in a Cloudflare zone. Then create the rule on that zone. Cloudflare documents rate-limiting rules as zone rules and documents their plan-specific limits:
- https://developers.cloudflare.com/waf/rate-limiting-rules/
- https://developers.cloudflare.com/waf/rate-limiting-rules/create-zone-dashboard/

Do not add an unverified in-memory JavaScript counter and describe it as production rate limiting. Per-isolate counters reset and are not coordinated across Cloudflare locations.

## Recommended initial rule

In Cloudflare Dashboard:

1. Open **Websites**, select the zone serving the custom MAVRION domain.
2. Open **Security rules** and choose **Create rule → Rate limiting rules**.
3. Name it `MAVRION PROOFLINE API — burst protection`.
4. Match the URI path `/api/v1/proofline/verify`.
5. Count requests with the **IP** characteristic.
6. Start conservatively at **10 requests per 10 seconds**.
7. Choose **Block** for the shortest available mitigation period on the account.
8. Save the rule, then test normal use from the website and verify that a burst receives HTTP 429/Cloudflare mitigation.

The Free plan has a restricted rule budget and path-only expression fields; other plans expose more fields and rule slots. Check the account's available options before saving. If a rule already exists, do not overwrite it—review the existing ruleset and available quota first.

## Important limits

- Cloudflare's WAF rate counters are approximate; excess requests can reach the origin before mitigation takes effect.
- IP-based counting can group people behind the same mobile carrier, office or household NAT. Start with a modest threshold and inspect false positives.
- A WAF rule is edge abuse protection, not authentication, a strict global quota, or a substitute for provider-side limits.
- If MAVRION later offers API keys and paid plans, use authenticated customer identity for per-account quotas. For strict global upstream quotas, use a Durable Object-backed limiter.
- Never expose provider credentials in browser code.

## Release checklist

- [ ] A custom domain is attached to the Pages project and active in a Cloudflare zone.
- [ ] A PROOFLINE-specific rate-limit rule is active on that zone.
- [ ] Normal browser use works without repeated challenges.
- [ ] Burst testing confirms mitigation.
- [ ] 429/mitigation events are observable in Cloudflare security analytics.
- [ ] Thresholds are revisited after real traffic is measured.

**Status:** Documentation prepared; edge rule is not yet active. It requires a zone/custom-domain configuration in the Cloudflare account and must not be represented as deployed until verified.
