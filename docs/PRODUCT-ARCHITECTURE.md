# MAVRION NETWORK — Product & Technical Architecture

**Status:** Architecture baseline documented in main. CORE status and history APIs, the five-minute scheduled sampler source, D1 migrations and PROOFLINE multi-provider verification API are implemented with behavior tests in CI. Cloudflare resource provisioning, production bindings, live runtime verification, provider reliability and edge protection remain release gates.  
**Principle:** Read-only by default, evidence before claims, no custody of user funds.

## Product direction

MAVRION should evolve from a collection of public-data pages into a multi-chain intelligence and monitoring product. The first commercial value should come from dependable monitoring and research workflows, not from launching a token or promising investment returns.

### Product pillars

1. **MAVRION CORE** — operational command center for chain/provider health, latency, data freshness and incidents. The Pages Function checks seven supported networks through a fixed server-side provider allowlist; it validates EVM chain IDs and block heights, Sui checkpoints and TRON block heights. A separate sampler is implemented to persist scheduled observations and incident lifecycle data to D1, but it is not yet deployed to a provisioned database.
2. **MAVRION SENTINEL** — evidence-based token and contract risk screening. Every finding carries its source, timestamp, coverage and limitations.
3. **MAVRION ATLAS** — read-only wallet and portfolio intelligence with clear chain identification and valuation confidence.
4. **MAVRION PROOFLINE** — cross-provider verification MVP compares chain identity, latest heights and block hashes at a shared height across independent EVM RPC endpoints. The current browser implementation is read-only and point-in-time. It can export JSON evidence with a SHA-256 content fingerprint and retain up to ten receipts locally in the visitor's browser. This fingerprint is not a provider signature or external notarization.

## Target architecture

```text
Browser / Mobile Web
        |
Static presentation layer (Cloudflare Pages)
        |
Versioned API boundary (Cloudflare Pages Function — current; dedicated Worker gateway — future)
        |
Input validation · rate limits · caching · request IDs
        |
Domain services
  | CORE health | SENTINEL risk | ATLAS wallet | PROOFLINE evidence |
        |
Provider adapters
  | EVM RPC | Sui GraphQL | TRON API | Market/security data |
        |
CORE persistence (implemented, provisioning pending)
  | D1 observations | incident lifecycle | five-minute Worker sampler
        |
Future customer data (not yet implemented)
  | accounts/preferences/alerts | Queue-backed delivery | tenant isolation
```

### Trust boundaries

- Browser code never receives private keys, seed phrases, exchange credentials or provider secrets.
- No transaction signing, token approvals, swaps, bridging or custody in the initial product.
- Public addresses are treated as user-provided data, validated per chain, and not stored by default.
- Third-party responses are untrusted. Render as text or encode before HTML insertion; validate every outbound URL.
- A provider timeout, missing field or disagreement is **unknown**, never “safe”.
- RPC health is provider reachability, not proof that a chain is secure or decentralized.

## Security and reliability gates

### Gate A — current static site

- Keep executable JavaScript in same-origin external assets; CI parses referenced scripts and rejects inline executable code.
- Keep CSS in same-origin stylesheets; CI rejects inline style blocks and attributes.
- Enforce `script-src 'self'`, check security headers and CSP provider origins, and reject inline event handlers and style attributes. Enforce `style-src 'self'`; page styles and the language selector are served from same-origin CSS assets.
- Prevent accidental addition of wallet signing/transaction methods.
- Check canonical routes and sitemap consistency.
- Keep remote JavaScript dependencies out of the browser unless reviewed, pinned and integrity-protected.

### Gate B — API boundary

- CORE and PROOFLINE provider checks currently run in versioned Cloudflare Pages Functions; a dedicated Worker gateway is a future option, not yet deployed.
- Validate chain IDs, addresses, query lengths and allowed operations server-side.
- Bound provider timeouts, response bodies and block-height input sizes; reject redirects and malformed JSON-RPC data.
- Edge rate limiting is a production release gate. The current `pages.dev` hostname has no confirmed zone-level WAF rule; attach a custom domain and activate a PROOFLINE-specific Cloudflare rate-limit rule before public launch.
- Do not use per-isolate in-memory counters as production rate limiting. Cloudflare WAF counters are approximate; strict global quotas require a coordinated limiter.
- Keep provider secrets in server-side secret storage; never in HTML or public JavaScript.
- Use strict CORS allowlists and structured error responses.

### Gate C — data integrity

- Normalize provider data into typed schemas.
- Store source, observed-at time, chain ID and provider identity with each result.
- Cross-check high-impact readings against a second provider where practical.
- Expose coverage and confidence; do not fabricate missing holder, liquidity or security data.
- Add synthetic checks and alerting before claiming production-grade uptime.

### Gate D — wallet and contract features

- Keep the initial product read-only.
- Any future signing feature requires a separate threat model, explicit user intent, chain/domain verification, transaction decoding, simulation, exact-amount approvals and independent security review.
- No smart contract or token launch until a real product, threat model, legal review and independent audit justify it.

## Revenue model to validate

1. **Free:** public network status, basic token lookup and limited wallet snapshots.
2. **Pro subscription:** saved watchlists, historical health, scheduled alerts, multi-wallet workspaces and downloadable evidence reports.
3. **Business/API:** monitored endpoint portfolios, SLA-style reports, webhook alerts and usage-based API access.
4. **Research reports:** clearly sourced risk and infrastructure reports for teams.

Do not build paid tiers before usage proves which workflows users repeatedly need. Start with a narrow, measurable customer problem and a free-tier acquisition loop. Avoid paid infrastructure until usage or signed customer demand justifies it.

## Delivery sequence

1. **Security baseline:** automated static checks, CSP/provider alignment, XSS review and CI gate.
2. **Edge protection:** attach a custom domain, configure and verify a PROOFLINE rate-limit rule, and document false-positive handling.
3. **Runtime validation:** browser tests on desktop/mobile, live RPC checks, failure-state tests and accessibility.
4. **CORE data layer:** deploy D1 migrations and the five-minute sampler; bind the same database to the Pages production environment; verify persisted observations, evidence quality and incident lifecycle from live data.
5. **Proofline MVP:** independent provider comparison and portable local evidence receipts for Ethereum, Base and Arbitrum. Validate provider availability and mobile downloads before public launch.
6. **Commercial MVP:** saved monitors, alerts and customer workspaces; validate willingness to pay before expanding.
