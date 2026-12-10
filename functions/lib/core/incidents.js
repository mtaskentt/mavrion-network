const DEFAULTS = Object.freeze({
  unavailableSamples: 2,
  highLatencySamples: 3,
  highLatencyMs: 2000,
  criticalLatencyMs: 5000,
  stalledSamples: 3,
  stalledAfterMs: 300000
});

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizeObservation(value) {
  if (!isRecord(value)) return null;
  if (typeof value.networkKey !== "string" || !value.networkKey.trim()) return null;
  if (typeof value.providerKey !== "string" || !value.providerKey.trim()) return null;
  if (value.status !== "RESPONDED" && value.status !== "UNAVAILABLE") return null;
  if (typeof value.observedAt !== "string" || !Number.isFinite(Date.parse(value.observedAt))) return null;
  if (value.latencyMs !== null && value.latencyMs !== undefined &&
      (!Number.isSafeInteger(value.latencyMs) || value.latencyMs < 0 || value.latencyMs > 120000)) return null;
  if (value.blockHeight !== null && value.blockHeight !== undefined &&
      (typeof value.blockHeight !== "string" || !/^\d{1,78}$/.test(value.blockHeight))) return null;
  if (value.status === "RESPONDED" && (value.blockHeight === null || value.blockHeight === undefined)) return null;
  if (value.status === "UNAVAILABLE" && value.blockHeight !== null && value.blockHeight !== undefined) return null;
  return {
    observationId: typeof value.observationId === "string" ? value.observationId : null,
    networkKey: value.networkKey,
    providerKey: value.providerKey,
    status: value.status,
    observedAt: value.observedAt,
    timestamp: Date.parse(value.observedAt),
    latencyMs: value.latencyMs ?? null,
    blockHeight: value.blockHeight ?? null
  };
}

function trailing(rows, count, predicate) {
  if (rows.length < count) return [];
  const selected = rows.slice(-count);
  return selected.every(predicate) ? selected : [];
}

function makeIncident(type, severity, rows, summary) {
  const first = rows[0];
  const last = rows[rows.length - 1];
  return {
    id: [type, first.networkKey, first.providerKey, first.observedAt, last.observedAt].join(":"),
    type,
    severity,
    status: "ACTIVE",
    networkKey: first.networkKey,
    providerKey: first.providerKey,
    startedAt: first.observedAt,
    lastObservedAt: last.observedAt,
    sampleCount: rows.length,
    evidence: rows.map(row => ({
      observationId: row.observationId,
      observedAt: row.observedAt,
      status: row.status,
      latencyMs: row.latencyMs,
      blockHeight: row.blockHeight
    })),
    summary
  };
}

/**
 * Derives provisional incidents from ordered or unordered provider observations.
 * This function is intentionally stateless: callers must persist observations and
 * manage incident lifecycle/deduplication separately before enabling notifications.
 */
export function evaluateCoreIncidents(observations, options = {}) {
  if (!Array.isArray(observations)) throw new TypeError("observations must be an array");
  const config = { ...DEFAULTS, ...options };
  for (const key of ["unavailableSamples", "highLatencySamples", "highLatencyMs", "criticalLatencyMs", "stalledSamples", "stalledAfterMs"]) {
    if (!Number.isSafeInteger(config[key]) || config[key] < 1) throw new TypeError("invalid incident threshold: " + key);
  }
  if (config.criticalLatencyMs < config.highLatencyMs) throw new TypeError("critical latency must be >= high latency");

  const groups = new Map();
  for (const item of observations) {
    const row = normalizeObservation(item);
    if (!row) continue;
    const key = row.networkKey + ":" + row.providerKey;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }

  const incidents = [];
  for (const rows of groups.values()) {
    rows.sort((a, b) => a.timestamp - b.timestamp);
    const outage = trailing(rows, config.unavailableSamples, row => row.status === "UNAVAILABLE");
    if (outage.length) {
      incidents.push(makeIncident("PROVIDER_UNAVAILABLE", "critical", outage,
        "Provider did not return valid network data in consecutive observations."));
    }

    const slow = trailing(rows, config.highLatencySamples,
      row => row.status === "RESPONDED" && row.latencyMs !== null && row.latencyMs >= config.highLatencyMs);
    if (slow.length) {
      const peak = Math.max(...slow.map(row => row.latencyMs));
      incidents.push(makeIncident("HIGH_LATENCY", peak >= config.criticalLatencyMs ? "critical" : "warning", slow,
        "Provider response latency exceeded the configured threshold in consecutive observations."));
    }

    const stalled = trailing(rows, config.stalledSamples,
      row => row.status === "RESPONDED" && row.blockHeight !== null);
    if (stalled.length &&
        stalled.every(row => row.blockHeight === stalled[0].blockHeight) &&
        stalled[stalled.length - 1].timestamp - stalled[0].timestamp >= config.stalledAfterMs) {
      incidents.push(makeIncident("BLOCK_HEIGHT_STALLED", "warning", stalled,
        "Block height did not change across observations spanning the configured minimum interval."));
    }
  }
  return incidents.sort((a, b) => a.networkKey.localeCompare(b.networkKey) ||
    a.providerKey.localeCompare(b.providerKey) || a.type.localeCompare(b.type));
}
