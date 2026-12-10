# MAVRION Token — Initial Design & Launch Gates

**Status:** Draft for founder review. This document records a proposed token design; it does not announce a live token, public sale, listing, price, or investment opportunity.

## Objective

Explore the lowest-cost responsible path to create a fixed-supply MAVRION token and, only after the required checks, distribute part of the supply to real users. A token deployment does not guarantee buyers, liquidity, revenue, or price appreciation.

## Proposed supply

- **Maximum and initial supply:** 150,000,000 MAVRION.
- **Decimals:** undecided; choose and document before implementation.
- **Minting:** no post-deployment mint function. The deployed contract must not allow the supply to increase.
- **Burning:** optional, only from tokens already held by an authorized holder or treasury. Burns must be irreversible, publicly verifiable, and never represented as scheduled unless a schedule is actually adopted and funded.
- **Ticker and network:** not finalized. Select a chain only after checking deployment cost, wallet support, explorer verification, liquidity requirements, and user demand.

## Proposed allocation

| Allocation | Amount | Share | Intended purpose |
|---|---:|---:|---|
| Founder | 50,000,000 | 33.3333% | Founder allocation; custody, vesting and disclosure terms must be published before distribution |
| Community distribution | 50,000,000 | 33.3333% | Any future public/community distribution, subject to legal review and transparent sale terms |
| Project treasury | 50,000,000 | 33.3333% | Development, contributors, events, grants, donations and disclosed operating expenses |
| **Total** | **150,000,000** | **100%** | |

These are proposed allocations, not deployed balances. No allocation should be described as locked, vested, sold, circulating, or held in a wallet until technically implemented and independently verifiable.

## Non-negotiable transparency rules

1. Publish the contract address, verified source code, chain, total supply and treasury addresses after deployment.
2. Publish allocation wallets and any vesting/lockup contracts before any public distribution.
3. Disclose founder control, treasury control, admin privileges and any upgrade or pause powers. Prefer an immutable, minimal contract; do not claim renounced ownership unless verified on-chain.
4. Publish sale price, accepted asset, sale window, minimum/maximum purchase, refund/cancellation terms, eligibility restrictions, fees and use of proceeds before accepting funds.
5. Never promise returns, guaranteed listings, guaranteed liquidity, price targets or guaranteed buyers.
6. Do not create fake volume, wash trades, fabricated holders, misleading partnerships, undisclosed paid promotion or artificial pumps.
7. Keep public records of treasury receipts and spending. Do not mix personal funds with project funds without clear disclosure.

## Testnet vs. real launch

- Testnet tokens are for testing only and have no promised monetary value. A testnet transfer or faucet balance is not revenue.
- Mainnet deployment normally requires the chain's native gas token. Creating a token for free in a web interface does not make mainnet deployment or trading free.
- A tradable market also requires a legitimate distribution path and, where applicable, liquidity. Liquidity is not free and must never be implied to exist before it is funded.
- Do not collect money or advertise a public sale while the chain, contract, legal status, sale terms, custody, security and refund process remain unresolved.

## Launch gates — all must be checked

- [ ] Choose the network based on actual cost and technical compatibility.
- [ ] Confirm the token name, ticker, decimals and final allocation policy.
- [ ] Review applicable Turkish and other relevant laws/regulations with qualified counsel before any public offer, marketing or fundraising.
- [ ] Prepare accurate risk disclosures and sale terms; describe any utility only if it is already implemented or clearly labeled as future/uncommitted.
- [ ] Implement and test a minimal fixed-supply contract with no mint function.
- [ ] Run testnet tests and independently review the contract; do not describe it as audited unless a real independent audit has occurred.
- [ ] Decide and implement transparent founder/treasury custody, vesting and access controls.
- [ ] Verify source code and publish contract, allocation and treasury evidence.
- [ ] Confirm a lawful, transparent distribution and refund process.
- [ ] Confirm real gas and liquidity funding before announcing a mainnet market.

## Immediate zero-budget work

Until a lawful, funded mainnet launch is feasible, continue with documentation, testnet experiments, contract tests, website disclosures and audience research. Do not imply that this work has created a live coin or generated income.

## Current status

As of this draft, MAVRION has no deployed native token contract, no confirmed mainnet token, no public sale, no exchange listing, and no token revenue. The existing MAVRION application remains a read-only Web3 intelligence prototype.