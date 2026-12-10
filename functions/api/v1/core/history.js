import { assessEvidenceQuality } from "../../../lib/core/evidence-quality.js";
const NETWORKS = new Set(["ethereum", "bsc", "polygon", "base", "arbitrum", "sui", "tron"]);
const DEFAULT_HOURS = 24;
const MAX_HOURS = 168;
const MAX_ROWS = 500;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      "x-frame-options": "DENY",
      "vary": "Origin"
    }
  });
}

export async function onRequestGet(context) {
  const request = context.request;
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  if (origin && origin !== url.origin) return json({ error: "Cross-origin requests are not allowed." }, 403);
  if (request.headers.get("sec-fetch-site") === "cross-site") return json({ error: "Cross-site requests are not allowed." }, 403);

  const network = url.searchParams.get("network");
  if (network && !NETWORKS.has(network)) return json({ error: "Unsupported network." }, 400);
  const rawHours = url.searchParams.get("hours");
  const hours = rawHours === null ? DEFAULT_HOURS : Number(rawHours);
  if (!Number.isInteger(hours) || hours < 1 || hours > MAX_HOURS || (rawHours !== null && !/^\d{1,3}$/.test(rawHours))) {
    return json({ error: "hours must be an integer from 1 to 168." }, 400);
  }

  const db = context.env?.DB;
  if (!db || typeof db.prepare !== "function") {
    return json({ error: "Historical storage is not configured yet." }, 503);
  }

  const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
  const sql = network
    ? "SELECT observation_id, network_key, provider_key, observed_at, status, latency_ms, block_height, error_code FROM core_provider_observations WHERE network_key = ? AND observed_at >= ? ORDER BY observed_at DESC LIMIT ?"
    : "SELECT observation_id, network_key, provider_key, observed_at, status, latency_ms, block_height, error_code FROM core_provider_observations WHERE observed_at >= ? ORDER BY observed_at DESC LIMIT ?";
  try {
    const statement = db.prepare(sql);
    const result = network
      ? await statement.bind(network, since, MAX_ROWS).all()
      : await statement.bind(since, MAX_ROWS).all();
    const rows = Array.isArray(result?.results) ? result.results : [];
    const summarySql = "SELECT network_key, COUNT(*) AS total_samples, SUM(CASE WHEN status = 'RESPONDED' THEN 1 ELSE 0 END) AS responded_samples, COUNT(DISTINCT provider_key) AS provider_count, MAX(observed_at) AS latest_observed_at FROM core_provider_observations WHERE " + (network ? "network_key = ? AND " : "") + "observed_at >= ? GROUP BY network_key";
    const summaryStatement = db.prepare(summarySql);
    const summaryResult = network
      ? await summaryStatement.bind(network, since).all()
      : await summaryStatement.bind(since).all();
    const quality = (Array.isArray(summaryResult?.results) ? summaryResult.results : [])
      .map(row => assessEvidenceQuality(row, Date.now(), hours));
    return json({
      schemaVersion: "1.0",
      product: "MAVRION CORE",
      source: "D1 persisted observations",
      network: network || "all",
      windowHours: hours,
      limit: MAX_ROWS,
      truncated: rows.length === MAX_ROWS,
      evidenceQuality: quality,
      observations: rows.map(row => ({
        observationId: row.observation_id,
        networkKey: row.network_key,
        providerKey: row.provider_key,
        observedAt: row.observed_at,
        status: row.status,
        latencyMs: row.latency_ms,
        blockHeight: row.block_height,
        errorCode: row.error_code
      }))
    });
  } catch {
    return json({ error: "Historical observations could not be read." }, 503);
  }
}

export function onRequest(context) {
  if (context.request.method === "OPTIONS") return json({ error: "CORS preflight is not supported; use same-origin GET." }, 405);
  return json({ error: "Method not allowed." }, 405);
}
