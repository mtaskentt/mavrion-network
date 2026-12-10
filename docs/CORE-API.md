# MAVRION CORE — Server-side Network Status API

**Status:** Implemented in the Pages Functions codebase; live production behavior still requires deployment and runtime verification.

## Route

`GET /api/v1/core/status?network={key}`

Supported keys: `ethereum`, `bsc`, `polygon`, `base`, `arbitrum`, `sui`, `tron`.

The route uses a fixed server-side provider allowlist. The browser cannot supply a provider URL, JSON-RPC method, GraphQL query, or arbitrary outbound destination.

## Provider checks

- EVM networks: verify JSON-RPC version and response IDs, verify `eth_chainId` against the expected chain ID, and validate `eth_blockNumber`.
- Sui: read the latest checkpoint sequence number through the configured GraphQL query; unsafe numeric values are rejected to avoid precision loss.
- TRON: read the latest block height from the configured public endpoint.

The API returns `RESPONDED` only when the expected network identity and the relevant height field pass validation. Otherwise it returns `UNAVAILABLE` with no height.

## Safety and limits

- Same-origin GET only; cross-origin requests and non-GET methods are rejected.
- Provider redirects are rejected.
- Provider requests have a 10-second timeout.
- Response bodies are capped at 64 KiB and bounded while streaming.
- Provider errors are normalized; raw upstream response bodies are not returned.
- The response is marked `no-store`.
- No wallet connection, private key, seed phrase, signature or transaction is involved.

## Interpretation

This is a point-in-time endpoint reachability and data-shape check. It is not a second-provider consensus check, a chain finality measurement, a validator audit, an uptime SLA or proof of blockchain/token/contract safety. A failed endpoint can be a provider outage or rate limit; it does not prove the chain itself is offline.

## Remaining release gates

- Run the browser flow against the deployed Pages Function on desktop and mobile.
- Verify real Sui and TRON provider behavior and handle provider-specific throttling.
- Add edge rate limiting after the custom domain and active Cloudflare zone are configured.
- Add scheduled sampling, bounded caching and historical observations before selling monitoring history or alerts. The separate live RPC smoke workflow cross-checks independent EVM providers for Ethereum, Base and Arbitrum.
