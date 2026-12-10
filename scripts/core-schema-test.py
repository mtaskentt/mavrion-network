import sqlite3
from pathlib import Path

migration = Path("migrations/0001_core_observations.sql").read_text(encoding="utf-8")
db = sqlite3.connect(":memory:")
db.executescript(migration)

tables = {
    row[0] for row in db.execute(
        "SELECT name FROM sqlite_master WHERE type='table'"
    )
}
assert "core_networks" in tables
assert "core_provider_observations" in tables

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

print("PASS CORE D1 schema: migration, seven networks, valid sample, constraints, and indexes")
