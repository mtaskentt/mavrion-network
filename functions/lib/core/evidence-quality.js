export function assessEvidenceQuality(row, now = Date.now(), windowHours = 24) {
  if (!row || !Number.isFinite(now) || !Number.isInteger(windowHours) || windowHours < 1 || windowHours > 168) {
    throw new TypeError("invalid evidence quality input");
  }
  const total = Number(row.total_samples);
  const responded = Number(row.responded_samples);
  const providerCount = Number(row.provider_count);
  const latest = Date.parse(row.latest_observed_at);
  if (!Number.isSafeInteger(total) || total < 0 ||
      !Number.isSafeInteger(responded) || responded < 0 || responded > total ||
      !Number.isSafeInteger(providerCount) || providerCount < 0) {
    throw new TypeError("invalid evidence quality aggregates");
  }
  if (total === 0 || !Number.isFinite(latest)) {
    return {
      networkKey: row.network_key,
      score: null,
      level: "INSUFFICIENT_DATA",
      sampleCount: total,
      availabilityRate: null,
      freshnessAgeSeconds: null,
      cadenceCoverage: 0,
      providerCount,
      explanation: "Not enough timestamped observations to assess evidence quality."
    };
  }

  if (latest > now + 300000) {
    return {
      networkKey: row.network_key,
      score: null,
      level: "CLOCK_SKEW",
      sampleCount: total,
      availabilityRate: Math.round((responded / Math.max(total, 1)) * 1000) / 10,
      freshnessAgeSeconds: null,
      cadenceCoverage: Math.min(100, Math.round((total / (windowHours * 12)) * 1000) / 10),
      providerCount,
      explanation: "Latest observation timestamp is more than five minutes in the future; evidence quality is withheld pending clock validation."
    };
  }

  const ageSeconds = Math.max(0, Math.floor((now - latest) / 1000));
  const freshness = Math.max(0, Math.min(100, 100 * (1 - Math.max(0, ageSeconds - 300) / 3300)));
  const availability = total > 0 ? (responded / total) * 100 : 0;
  const expectedSamples = windowHours * 12;
  const cadenceCoverage = Math.min(100, (total / expectedSamples) * 100);
  const score = Math.round(freshness * 0.35 + availability * 0.35 + cadenceCoverage * 0.30);
  const level = score >= 85 ? "HIGH" : score >= 60 ? "MODERATE" : "LOW";

  return {
    networkKey: row.network_key,
    score,
    level,
    sampleCount: total,
    availabilityRate: Math.round(availability * 10) / 10,
    freshnessAgeSeconds: ageSeconds,
    components: { freshness: Math.round(freshness * 10) / 10, availability: Math.round(availability * 10) / 10, cadenceCoverage: Math.round(cadenceCoverage * 10) / 10 },
    weights: { freshness: 0.35, availability: 0.35, cadenceCoverage: 0.30 },
    cadenceCoverage: Math.round(cadenceCoverage * 10) / 10,
    providerCount,
    explanation: "Evidence quality describes freshness, observed endpoint availability and sampling coverage; it is not a blockchain safety or consensus score."
  };
}
