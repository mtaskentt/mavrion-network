# MAVRION Token — Initial Design & Launch Gates

**Status:** Draft implementation specification. No token is deployed and no public sale is open.

## Selected network

- **Network:** TRON
- **Token standard:** TRC-20-compatible Solidity contract
- **First deployment target:** TRON Shasta testnet
- **Mainnet:** Not authorized or funded yet; deployment requires TRX for network resources/fees.
- **Wallet target:** Trust Wallet, subject to successful testnet/mainnet import and explorer verification.
- **Token name and proposed ticker:** MAVRION (ticker choice remains subject to availability checks).

## Supply and contract behavior

- **Initial supply:** 150,000,000 MAVRION.
- **Decimals:** 18.
- **Minting:** One-time creation in the constructor. No public or privileged mint function exists; supply cannot be increased after deployment.
- **Burning:** Optional holder-initiated burn of the caller's own tokens. Burn is irreversible and reduces total supply.
- **Administration:** No owner, pause, blacklist, tax, proxy, or upgrade function is included in the initial minimal contract.
- **Initial custody:** The entire initial supply is assigned to the deploying wallet. Allocation wallets must be created and verified, then allocations distributed transparently before any sale. Do not describe the allocations as already separated or locked.

## Proposed allocation (not yet distributed)

| Allocation | Amount | Share | Intended purpose |
|---|---:|---:|---|
| Founder | 50,000,000 | 33.3333% | Founder allocation; custody and any vesting terms must be disclosed |
| Community distribution | 50,000,000 | 33.3333% | Potential future community/public distribution, subject to legal review and sale terms |
| Project treasury | 50,000,000 | 33.3333% | Development, contributors, events, grants, donations and disclosed operating expenses |
| **Total** | **150,000,000** | **100%** | |

These are intended allocations, not on-chain balances. The contract itself does not enforce this split.

## Required checks before any real-money sale

1. Compile and test the exact source with a TRON-compatible Solidity toolchain.
2. Review and independently test transfer, allowance, transferFrom, and burn behavior.
3. Deploy to Shasta testnet and verify the source and token metadata in a TRON explorer.
4. Test Trust Wallet visibility and transfers; wallet display is not proof of a listing or market.
5. Create separate, publicly disclosed founder, community-sale, and treasury wallets; distribute the intended amounts and verify transactions.
6. Obtain qualified legal advice on Turkish and relevant cross-border rules before advertising or accepting a public token sale.
7. Publish sale price, accepted asset, sale dates, eligibility, limits, refund terms, fees, custody, treasury control and use of proceeds before taking funds.
8. Do not promise returns, exchange listings, liquidity, price targets, or guaranteed buyers.
9. Never create fake volume, wash trades, fabricated holders, undisclosed paid promotion, or artificial pumps.

## Testnet and cost reality

- Shasta test tokens are for testing and have no promised monetary value. Testnet transfers are not revenue.
- Testnet deployment still requires test TRX/resources; faucet availability and quotas are not guaranteed.
- TRON mainnet deployment and transfers require TRX and/or available network resources. A zero-capital launch is not guaranteed.
- A token contract alone does not create buyers, a market, liquidity, or revenue. Do not accept funds until the contract, legal status, sale terms, and refund process are ready.

## Current implementation boundary

The accompanying Solidity contract is an initial, unaudited fixed-supply implementation. It is not yet compiled, tested, audited, deployed, or approved for a public sale. Do not use it to solicit funds before all launch gates are complete.
