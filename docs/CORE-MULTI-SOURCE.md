# MAVRION CORE — Multi-Source Comparison

## Scope
The first multi-source release compares two fixed public RPC endpoints for Ethereum, Base and Arbitrum. Both endpoints are queried for chain identity and latest block height. Client-supplied provider URLs and RPC methods are not accepted.

## Interpretation
- `AGREE`: both sources responded with the expected chain ID and block heights differ by no more than the network-specific tolerance.
- `DIVERGENT`: both sources responded but their latest block heights exceed the tolerance.
- `INSUFFICIENT_SOURCES`: fewer than two sources returned valid evidence.

A response is not a consensus proof. Different public endpoints may share upstream infrastructure or dependencies; this implementation does not establish organizational or infrastructure independence. Block agreement does not prove chain safety, finality, transaction inclusion, or contract safety.

## Endpoint
`GET /api/v1/core/multi-source?network=ethereum|base|arbitrum`

The endpoint is read-only, same-origin, fixed allowlist, bounded response, no-store and fail-closed for invalid provider evidence.
