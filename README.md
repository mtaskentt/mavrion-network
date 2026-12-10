# MAVRION NETWORK

**BEYOND EVERY NETWORK**

MAVRION NETWORK is being developed as a multi-chain Web3 intelligence and infrastructure-verification product. The current application focuses on read-only network data, wallet intelligence, token-risk signals and independent RPC consistency checks.

## Current product modules

- **MAVRION CORE** — public blockchain endpoint health, block/checkpoint data, response latency, multi-provider comparisons and a scheduled-history prototype.
- **MAVRION SENTINEL** — token and contract risk indicators sourced from third-party data providers. Signals are informational and coverage-dependent.
- **MAVRION ATLAS** — read-only public-address and portfolio analysis across supported networks.
- **MAVRION PROOFLINE** — compares independent RPC providers on Ethereum, Base and Arbitrum at a shared block height. It can create a portable JSON evidence receipt with a SHA-256 content fingerprint and keep a small local history in the visitor's browser.

## Security boundaries

- The application does not request seed phrases or private keys.
- Wallet functionality is read-only. It does not sign transactions, transfer assets, approve tokens, swap, bridge or custody funds.
- Public RPC agreement is not proof that a blockchain, token, contract or provider is safe.
- Provider failures and incomplete data must be treated as unknown, not as a safe result.
- The static security checks run automatically on pull requests and pushes to the main branch.

## Project status

This is an active product-development project. The current release is a browser-based prototype, not a production-grade blockchain network or audited financial product.

**MAVRION does not currently operate its own blockchain and has no deployed token contract.** A draft TRON (TRC-20-compatible) token implementation is being reviewed on the `feature/mavrion-fixed-supply-token` branch. The draft proposes a 150,000,000 fixed initial supply and a 50M / 50M / 50M allocation plan, but the contract has not yet been compiled in CI, audited, deployed to Shasta, or deployed to TRON mainnet. No public sale, exchange listing, liquidity, or token utility is live or guaranteed. See [MAVRION token design](docs/TOKEN-DESIGN.md) and the [draft token implementation pull request](https://github.com/mtaskentt/mavrion-network/pull/29).

The CORE sampler source, D1 migrations and five-minute Cron configuration are committed, but Cloudflare D1 provisioning, Pages binding and live sampler deployment must still be completed and verified. See the [CORE production provisioning runbook](docs/CORE-PRODUCTION-RUNBOOK.md).

## Architecture

See [MAVRION CORE API](docs/CORE-API.md) for the server-side multi-chain status route. See [CORE scheduled sampler](docs/CORE-SAMPLER.md) for the sampling design. See [Product & Technical Architecture](docs/PRODUCT-ARCHITECTURE.md) for system boundaries, security gates, roadmap and revenue hypotheses. See [Cloudflare Edge Protection](docs/CLOUDFLARE-EDGE-PROTECTION.md) for the rate-limiting release gate.

## Official slogan

**BEYOND EVERY NETWORK**
