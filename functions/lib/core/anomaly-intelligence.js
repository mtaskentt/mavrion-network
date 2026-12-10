const DEFAULTS = Object.freeze({
  minBaselineSamples: 8,
  evaluationSamples: 3,
  minAbsoluteDeviationMs: 100,
  minRelativeDeviation: 0.5,
  madMultiplier: 3,
  maxBaselineAgeMs: 86400000
});

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * Detects sustained provider-latency changes against that provider's own history.
 * It is a latency anomaly signal, not a chain-health or security verdict.
 */
export function evaluateLatencyAnomalies(observations, options = {}) {
  if (!Array.isArray(observations)) throw new TypeError("observations must be an array");
  const config = { ...DEFAULTS, ...options };
  for (const key of Object.keys(DEFAULTS)) {
    if (!Number.isFinite(config[key]) || config[key] <= 0) throw new TypeError("invalid anomaly option: " + key);
  }
  if (!Number.isInteger(config.minBaselineSamples) || !Number.isInteger(config.evaluationSamples)) {
    throw new TypeError("sample counts must be integers");
  }

  const groups = new Map();
  for (const item of observations) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    if (typeof item.networkKey !== "string" || !item.networkKey.trim() ||
        typeof item.providerKey !== "string" || !item.providerKey.trim() ||
        item.status !== "RESPONDED" || !Number.isSafeInteger(item.latencyMs) ||
        item.latencyMs < 0 || item.latencyMs > 120000 ||
        typeof item.observedAt !== "string") continue;
    const timestamp = Date.parse(item.observedAt);
    if (!Number.isFinite(timestamp)) continue;
    const key = item.networkKey + ":" + item.providerKey;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ networkKey: item.networkKey, providerKey: item.providerKey, latencyMs: item.latencyMs, observedAt: item.observedAt, timestamp });
  }

  const assessments = [];
  for (const rows of groups.values()) {
    rows.sort((a, b) => a.timestamp - b.timestamp);
    const recent = rows.slice(-config.evaluationSamples);
    const baseline = rows.slice(0, Math.max(0, rows.length - config.evaluationSamples));
    const last = rows[rows.length - 1];
    const base = {
      networkKey: last.networkKey,
      providerKey: last.providerKey,
      status: "INSUFFICIENT_DATA",
      baselineSamples: baseline.length,
      evaluationSamples: recent.length,
      evaluatedAt: last.observedAt
    };
    if (baseline.length < config.minBaselineSamples || recent.length < config.evaluationSamples) {
      assessments.push({ ...base, reason: "NOT_ENOUGH_SAMPLES" });
      continue;
    }
    if (last.timestamp - baseline[baseline.length - 1].timestamp > config.maxBaselineAgeMs ||
        recent.some((row, index) => index > 0 && row.timestamp <= recent[index - 1].timestamp)) {
      assessments.push({ ...base, reason: "STALE_OR_INVALID_WINDOW" });
      continue;
    }
    const values = baseline.map(row => row.latencyMs);
    const center = median(values);
    const mad = median(values.map(value => Math.abs(value - center)));
    const robustSigma = mad * 1.4826;
    const threshold = center + Math.max(
      config.minAbsoluteDeviationMs,
      center * config.minRelativeDeviation,
      robustSigma * config.madMultiplier
    );
    const peak = Math.max(...recent.map(row => row.latencyMs));
    const anomalous = recent.every(row => row.latencyMs > threshold);
    assessments.push({
      ...base,
      status: anomalous ? "ANOMALY" : "NORMAL",
      reason: anomalous ? "SUSTAINED_LATENCY_DEVIATION" : "WITHIN_BASELINE",
      baselineMedianMs: center,
      baselineMadMs: mad,
      thresholdMs: Math.round(threshold * 100) / 100,
      observedPeakMs: peak,
      deviationRatio: center > 0 ? Math.round((peak / center) * 100) / 100 : null,
      evidence: recent.map(row => ({ observedAt: row.observedAt, latencyMs: row.latencyMs }))
    });
  }
  return assessments.sort((a, b) => a.networkKey.localeCompare(b.networkKey) || a.providerKey.localeCompare(b.providerKey));
}
