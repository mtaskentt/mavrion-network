-- MAVRION CORE historical observations.
-- Apply only after a D1 database is provisioned and its binding is configured.
-- No wallet addresses, user identifiers, IP addresses, credentials or raw provider bodies are stored.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS core_networks (
  network_key TEXT PRIMARY KEY
    CHECK (network_key IN ('ethereum', 'bsc', 'polygon', 'base', 'arbitrum', 'sui', 'tron')),
  display_name TEXT NOT NULL,
  chain_family TEXT NOT NULL
    CHECK (chain_family IN ('evm', 'sui', 'tron')),
  enabled INTEGER NOT NULL DEFAULT 1
    CHECK (enabled IN (0, 1))
);

INSERT OR IGNORE INTO core_networks (network_key, display_name, chain_family) VALUES
  ('ethereum', 'Ethereum', 'evm'),
  ('bsc', 'BNB Smart Chain', 'evm'),
  ('polygon', 'Polygon', 'evm'),
  ('base', 'Base', 'evm'),
  ('arbitrum', 'Arbitrum', 'evm'),
  ('sui', 'Sui', 'sui'),
  ('tron', 'TRON', 'tron');

CREATE TABLE IF NOT EXISTS core_provider_observations (
  observation_id TEXT PRIMARY KEY,
  network_key TEXT NOT NULL
    REFERENCES core_networks(network_key) ON UPDATE RESTRICT ON DELETE RESTRICT,
  provider_key TEXT NOT NULL
    CHECK (provider_key IN (
      'publicnode', 'cloudflare', 'base_public', 'arbitrum_public',
      'sui_graphql', 'trongrid'
    )),
  observed_at TEXT NOT NULL,
  sample_kind TEXT NOT NULL DEFAULT 'scheduled'
    CHECK (sample_kind IN ('scheduled', 'manual')),
  status TEXT NOT NULL
    CHECK (status IN ('RESPONDED', 'UNAVAILABLE')),
  latency_ms INTEGER
    CHECK (latency_ms IS NULL OR latency_ms BETWEEN 0 AND 120000),
  block_height TEXT
    CHECK (block_height IS NULL OR (
      length(block_height) BETWEEN 1 AND 78 AND
      block_height NOT GLOB '*[^0-9]*'
    )),
  chain_id TEXT
    CHECK (chain_id IS NULL OR (
      length(chain_id) BETWEEN 1 AND 20 AND
      chain_id NOT GLOB '*[^0-9]*'
    )),
  error_code TEXT
    CHECK (error_code IS NULL OR error_code IN (
      'TIMEOUT', 'HTTP_ERROR', 'INVALID_RESPONSE', 'WRONG_CHAIN',
      'RATE_LIMITED', 'PROVIDER_ERROR'
    )),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (
    (network_key IN ('ethereum', 'bsc', 'polygon', 'base', 'arbitrum') AND provider_key = 'publicnode')
    OR (network_key = 'ethereum' AND provider_key = 'cloudflare')
    OR (network_key = 'base' AND provider_key = 'base_public')
    OR (network_key = 'arbitrum' AND provider_key = 'arbitrum_public')
    OR (network_key = 'sui' AND provider_key = 'sui_graphql')
    OR (network_key = 'tron' AND provider_key = 'trongrid')
  ),
  CHECK (
    (status = 'RESPONDED' AND block_height IS NOT NULL AND error_code IS NULL)
    OR
    (status = 'UNAVAILABLE' AND block_height IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_core_observations_network_time
  ON core_provider_observations (network_key, observed_at DESC);

CREATE INDEX IF NOT EXISTS idx_core_observations_provider_time
  ON core_provider_observations (provider_key, observed_at DESC);

CREATE INDEX IF NOT EXISTS idx_core_observations_retention
  ON core_provider_observations (created_at);
