-- Durable CORE incident lifecycle. Apply after 0001_core_observations.sql.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS core_incidents (
  incident_key TEXT PRIMARY KEY,
  incident_type TEXT NOT NULL CHECK (incident_type IN ('PROVIDER_UNAVAILABLE', 'HIGH_LATENCY', 'BLOCK_HEIGHT_STALLED')),
  network_key TEXT NOT NULL REFERENCES core_networks(network_key) ON UPDATE RESTRICT ON DELETE RESTRICT,
  provider_key TEXT NOT NULL CHECK (provider_key IN ('publicnode', 'cloudflare', 'base_public', 'arbitrum_public', 'sui_graphql', 'trongrid')),
  severity TEXT NOT NULL CHECK (severity IN ('warning', 'critical')),
  status TEXT NOT NULL CHECK (status IN ('ACTIVE', 'RESOLVED')),
  started_at TEXT NOT NULL,
  last_observed_at TEXT NOT NULL,
  resolved_at TEXT,
  sample_count INTEGER NOT NULL CHECK (sample_count BETWEEN 1 AND 100),
  summary TEXT NOT NULL CHECK (length(summary) <= 500),
  evidence_json TEXT NOT NULL CHECK (length(evidence_json) <= 18000),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (
    (network_key IN ('ethereum', 'bsc', 'polygon', 'base', 'arbitrum') AND provider_key = 'publicnode')
    OR (network_key = 'ethereum' AND provider_key = 'cloudflare')
    OR (network_key = 'base' AND provider_key = 'base_public')
    OR (network_key = 'arbitrum' AND provider_key = 'arbitrum_public')
    OR (network_key = 'sui' AND provider_key = 'sui_graphql')
    OR (network_key = 'tron' AND provider_key = 'trongrid')
  ),
  CHECK ((status = 'ACTIVE' AND resolved_at IS NULL) OR (status = 'RESOLVED' AND resolved_at IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS core_incident_events (
  event_id TEXT PRIMARY KEY,
  incident_key TEXT NOT NULL REFERENCES core_incidents(incident_key) ON UPDATE RESTRICT ON DELETE RESTRICT,
  event_type TEXT NOT NULL CHECK (event_type IN ('OPENED', 'UPDATED', 'REOPENED', 'RESOLVED')),
  occurred_at TEXT NOT NULL,
  severity TEXT CHECK (severity IS NULL OR severity IN ('warning', 'critical')),
  summary TEXT NOT NULL CHECK (length(summary) <= 500)
);

CREATE INDEX IF NOT EXISTS idx_core_incidents_status_updated
  ON core_incidents (status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_core_incidents_network_status
  ON core_incidents (network_key, status, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_core_incident_events_key_time
  ON core_incident_events (incident_key, occurred_at DESC);
