import sqlite3
from pathlib import Path

migration = Path("migrations/0001_core_observations.sql").read_text(encoding="utf-8")
db = sqlite3.connect(":memory:")
db.executescript(migration)
incident_migration = Path("migrations/0002_core_incidents.sql").read_text(encoding="utf-8")
db.executescript(incident_migration)

tables = {
    row[0] for row in db.execute(
        "SELECT name FROM sqlite_master WHERE type='table'"
    )
}
assert "core_networks" in tables
assert "core_provider_observations" in tables
assert "core_incidents" in tables
assert "core_incident_events" in tables

networks = db.execute(
    "SELECT COUNT(*) FROM core_networks"
).fetchone()[0]
assert networks == 7, f"expected seven supported networks, got {networks}"

valid = (
    "obs-1", "ethereum", "publicnode", "2026-12-10T06:00:00Z",
    "scheduled", "RESPONDED", 125, "23456789", "1", None
)
db.execute(
    """INSERT INTO core_provider_observations
    (observation_id, network_key, provider_key, observed_at, sample_kind,
     status, latency_ms, block_height, chain_id, error_code)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
    valid
)
assert db.execute(
    "SELECT block_height FROM core_provider_observations WHERE observation_id='obs-1'"
).fetchone()[0] == "23456789"

def must_reject(values, label):
    try:
        db.execute(
            """INSERT INTO core_provider_observations
            (observation_id, network_key, provider_key, observed_at, sample_kind,
             status, latency_ms, block_height, chain_id, error_code)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            values
        )
    except sqlite3.IntegrityError:
        return
    raise AssertionError(f"database accepted invalid record: {label}")

must_reject(
    ("bad-status", "ethereum", "publicnode", "2026-12-10T06:00:01Z",
     "scheduled", "ONLINE", 10, "123", "1", None),
    "unknown status"
)
must_reject(
    ("bad-height", "ethereum", "publicnode", "2026-12-10T06:00:02Z",
     "scheduled", "RESPONDED", 10, "12xyz", "1", None),
    "non-decimal block height"
)
must_reject(
    ("bad-latency", "ethereum", "publicnode", "2026-12-10T06:00:03Z",
     "scheduled", "RESPONDED", -1, "123", "1", None),
    "negative latency"
)
must_reject(
    ("bad-unavailable", "ethereum", "publicnode", "2026-12-10T06:00:04Z",
     "scheduled", "UNAVAILABLE", 10, "123", "1", "TIMEOUT"),
    "unavailable sample with block height"
)

indexes = {
    row[0] for row in db.execute(
        "SELECT name FROM sqlite_master WHERE type='index'"
    )
}
for name in (
    "idx_core_observations_network_time",
    "idx_core_observations_provider_time",
    "idx_core_observations_retention"
):
    assert name in indexes, f"missing index {name}"


# Durable incident lifecycle constraints and foreign keys.
incident = (
    "ethereum:publicnode:PROVIDER_UNAVAILABLE", "PROVIDER_UNAVAILABLE",
    "ethereum", "publicnode", "critical", "ACTIVE",
    "2026-12-10T06:00:00Z", "2026-12-10T06:05:00Z", None,
    2, "Provider unavailable", "[]",
    "2026-12-10T06:05:00Z", "2026-12-10T06:05:00Z"
)
db.execute(
    """INSERT INTO core_incidents
    (incident_key, incident_type, network_key, provider_key, severity, status,
     started_at, last_observed_at, resolved_at, sample_count, summary,
     evidence_json, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
    incident
)
db.execute(
    """INSERT INTO core_incident_events
    (event_id, incident_key, event_type, occurred_at, severity, summary)
    VALUES (?, ?, ?, ?, ?, ?)""",
    ("event-1", incident[0], "OPENED", "2026-12-10T06:05:00Z", "critical", "Provider unavailable")
)
db.execute(
    "UPDATE core_incidents SET status='RESOLVED', resolved_at=?, updated_at=? WHERE incident_key=?",
    ("2026-12-10T06:10:00Z", "2026-12-10T06:10:00Z", incident[0])
)
assert db.execute(
    "SELECT status, resolved_at FROM core_incidents WHERE incident_key=?",
    (incident[0],)
).fetchone() == ("RESOLVED", "2026-12-10T06:10:00Z")

def must_reject_incident(values, label):
    try:
        db.execute(
            """INSERT INTO core_incidents
            (incident_key, incident_type, network_key, provider_key, severity, status,
             started_at, last_observed_at, resolved_at, sample_count, summary,
             evidence_json, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            values
        )
    except sqlite3.IntegrityError:
        return
    raise AssertionError(f"database accepted invalid incident: {label}")

must_reject_incident(
    ("bad-severity", "HIGH_LATENCY", "ethereum", "publicnode", "urgent", "ACTIVE",
     "2026-12-10T06:00:00Z", "2026-12-10T06:05:00Z", None, 3, "bad", "[]",
     "2026-12-10T06:05:00Z", "2026-12-10T06:05:00Z"),
    "unknown severity"
)
must_reject_incident(
    ("bad-state", "HIGH_LATENCY", "ethereum", "publicnode", "warning", "ACTIVE",
     "2026-12-10T06:00:00Z", "2026-12-10T06:05:00Z", "2026-12-10T06:06:00Z", 3, "bad", "[]",
     "2026-12-10T06:05:00Z", "2026-12-10T06:05:00Z"),
    "active incident with resolved_at"
)

print("PASS CORE D1 schema: observations, seven networks, incident lifecycle, constraints, and indexes")
