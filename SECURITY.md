# Security Policy

## Scope

MAVRION NETWORK is an actively developed, read-only Web3 intelligence prototype. Security reports are welcome for the website, its browser-side code, its public data integrations and repository automation.

## Current security boundaries

- The application must never request or collect seed phrases, private keys or exchange credentials.
- Wallet-related functionality is read-only.
- Transaction signing, transaction broadcast, token approvals, swaps, bridging and custody are out of scope.
- Public RPC endpoints and third-party market/security APIs are untrusted dependencies.
- A provider response or agreement between providers is not a guarantee that a chain, token, contract or provider is safe.

## Reporting a vulnerability

Please do not publish exploit details, private keys, seed phrases, wallet addresses tied to a real person, or other sensitive data in a public issue.

If GitHub private vulnerability reporting is enabled for this repository, use the repository's **Security** tab to submit a private report. If it is not enabled, open a minimal public issue asking maintainers for a private reporting route; do not include exploit instructions or sensitive evidence in that issue.

A useful report includes:
- A concise description and affected page or file.
- Reproduction steps using test accounts and non-sensitive data.
- The impact and conditions required to reproduce it.
- A suggested mitigation, if known.

## Coordinated disclosure

Please allow maintainers reasonable time to investigate and prepare a fix before publicly disclosing a vulnerability. There is currently no published bug bounty program or guaranteed response-time commitment.

## Verification limitations

Automated static checks are defense-in-depth, not a penetration test or smart-contract audit. Browser runtime behavior, live provider availability, third-party API behavior and Cloudflare production headers must be verified separately.
