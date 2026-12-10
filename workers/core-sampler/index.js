import { evaluateCoreIncidents } from "../../functions/lib/core/incidents.js";
const NETWORKS = Object.freeze([
  { key: "ethereum", multiSource: true },
  { key: "bsc", provider: "publicnode" },
  { key: "polygon", provider: "publicnode" },
  { key: "base", multiSource: true },
  { key: "arbitrum", multiSource: true },
  { key: "sui", provider: "sui_graphql" },
  { key: "tron", provider: "trongrid" }
]);

const STATUS_ORIGIN = "https://mavrion-network.pages.dev";
const STATUS_PATH = "/api/v1/core/status";
const MULTI_SOURCE_PATH = "/api/v1/core/multi-source";
const MAX_BODY_BYTES = 16384;
const REQUEST_TIMEOUT_MS = 15000;
const RETENTION_DAYS = 30;

function errorCode(status, error) {
  if (status === "RESPONDED") return null;
  if (error === "Provider timeout") return "TIMEOUT";
  if (error === "Provider HTTP error") return "HTTP_ERROR";
  if (error === "Unexpected chain identity") return "WRONG_CHAIN";
  if (error === "Provider rate limited") return "RATE_LIMITED";
  if (error === "Invalid provider JSON" || error === "Invalid block height" ||
      error === "Invalid SUI checkpoint" || error === "Invalid TRON block height" ||
      error === "Invalid JSON-RPC response") return "INVALID_RESPONSE";
  return "PROVIDER_ERROR";
}

async function readJsonBounded(response) {
  const length = response.headers.get("content-length");
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_BODY_BYTES)) {
    await response.body?.cancel();
    throw new Error("Response too large");
  }
  if (!response.body?.getReader) {
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength > MAX_BODY_BYTES) throw new Error("Response too large");
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  }
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > MAX_BODY_BYTES) {
        try { await reader.cancel(); } catch {}
        throw new Error("Response too large");
      }
      chunks.push(part.value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
}

async function observe(network, fetchImpl = fetch, now = () => new Date()) {
  const observedAt = now().toISOString();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const url = new URL(STATUS_PATH, STATUS_ORIGIN);
    url.searchParams.set("network", network.key);
    const response = await fetchImpl(url.toString(), {
      method: "GET",
      headers: { accept: "application/json" },
      redirect: "error",
      signal: controller.signal
    });
    if (!response.ok || response.redirected) {
      await response.body?.cancel();
      throw new Error(response.status === 429 ? "Provider rate limited" : "Provider HTTP error");
    }
    const payload = await readJsonBounded(response);
    const sample = payload?.network;
    if (!sample || sample.key !== network.key ||
        (sample.status !== "RESPONDED" && sample.status !== "UNAVAILABLE")) {
      throw new Error("Invalid provider JSON");
    }
    if (sample.status === "RESPONDED" &&
        (typeof sample.latestBlock !== "string" || !/^\d{1,78}$/.test(sample.latestBlock) ||
         !Number.isSafeInteger(sample.responseTimeMs) || sample.responseTimeMs < 0 ||
         sample.responseTimeMs > 120000)) {
      throw new Error("Invalid block height");
    }
    return {
      observation_id: crypto.randomUUID(),
      network_key: network.key,
      provider_key: network.provider,
      observed_at: typeof sample.checkedAt === "string" && Number.isFinite(Date.parse(sample.checkedAt))
        ? new Date(sample.checkedAt).toISOString() : observedAt,
      sample_kind: "scheduled",
      status: sample.status,
      latency_ms: sample.status === "RESPONDED" ? sample.responseTimeMs : null,
      block_height: sample.status === "RESPONDED" ? sample.latestBlock : null,
      chain_id: null,
      error_code: errorCode(sample.status, sample.error)
    };
  } catch (error) {
    return {
      observation_id: crypto.randomUUID(),
      network_key: network.key,
      provider_key: network.provider,
      observed_at: observedAt,
      sample_kind: "scheduled",
      status: "UNAVAILABLE",
      latency_ms: null,
      block_height: null,
      chain_id: null,
      error_code: error.name === "AbortError" ? "TIMEOUT" : errorCode("UNAVAILABLE", error.message)
    };
  } finally {
    clearTimeout(timer);
  }
}

export function buildIncidentLifecyclePlan(candidates, existing, now = new Date().toISOString()) {
  const current = new Map((Array.isArray(existing) ? existing : []).map(item => [item.incident_key, item]));
  const candidateMap = new Map();
  for (const item of candidates || []) {
    const key = [item.networkKey, item.providerKey, item.type].join(":");
    candidateMap.set(key, item);
  }
  const upserts = [];
  const resolutions = [];
  for (const [key, item] of candidateMap) {
    const prior = current.get(key);
    const eventType = !prior ? "OPENED" : prior.status === "RESOLVED" ? "REOPENED" :
      prior.last_observed_at === item.lastObservedAt ? null : "UPDATED";
    upserts.push({ key, item, eventType });
  }
  for (const [key, prior] of current) {
    if (prior.status === "ACTIVE" && !candidateMap.has(key)) resolutions.push({ key, prior, eventType: "RESOLVED" });
  }
  return { now, upserts, resolutions };
}

export async function syncCoreIncidents(db, now = new Date()) {
  if (!db || typeof db.prepare !== "function" || typeof db.batch !== "function") {
    throw new Error("CORE incident persistence requires D1.");
  }
  const observed = await Promise.all(NETWORKS.map(async network => {
    const result = await db.prepare(
      "SELECT observation_id, network_key, provider_key, observed_at, status, latency_ms, block_height FROM core_provider_observations WHERE network_key = ? ORDER BY observed_at DESC LIMIT 3"
    ).bind(network.key).all();
    return (Array.isArray(result?.results) ? result.results : []).map(row => ({
      observationId: row.observation_id,
      networkKey: row.network_key,
      providerKey: row.provider_key,
      observedAt: row.observed_at,
      status: row.status,
      latencyMs: row.latency_ms,
      blockHeight: row.block_height
    }));
  }));
  const candidates = evaluateCoreIncidents(observed.flat());
  const existingResult = await db.prepare(
    "SELECT incident_key, status, last_observed_at FROM core_incidents"
  ).all();
  const plan = buildIncidentLifecyclePlan(candidates, existingResult?.results || [], now.toISOString());
  const statements = [];
  for (const entry of plan.upserts) {
    const item = entry.item;
    const evidence = JSON.stringify(item.evidence);
    statements.push(db.prepare(
      "INSERT INTO core_incidents (incident_key, incident_type, network_key, provider_key, severity, status, started_at, last_observed_at, resolved_at, sample_count, summary, evidence_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'ACTIVE', ?, ?, NULL, ?, ?, ?, ?, ?) ON CONFLICT(incident_key) DO UPDATE SET severity = excluded.severity, status = 'ACTIVE', last_observed_at = excluded.last_observed_at, resolved_at = NULL, sample_count = excluded.sample_count, summary = excluded.summary, evidence_json = excluded.evidence_json, updated_at = excluded.updated_at"
    ).bind(entry.key, item.type, item.networkKey, item.providerKey, item.severity,
      item.startedAt, item.lastObservedAt, item.sampleCount, item.summary, evidence, plan.now, plan.now));
    if (entry.eventType) {
      statements.push(db.prepare(
        "INSERT INTO core_incident_events (event_id, incident_key, event_type, occurred_at, severity, summary) VALUES (?, ?, ?, ?, ?, ?)"
      ).bind(crypto.randomUUID(), entry.key, entry.eventType, plan.now, item.severity, item.summary));
    }
  }
  for (const entry of plan.resolutions) {
    statements.push(db.prepare(
      "UPDATE core_incidents SET status = 'RESOLVED', resolved_at = ?, updated_at = ? WHERE incident_key = ? AND status = 'ACTIVE'"
    ).bind(plan.now, plan.now, entry.key));
    statements.push(db.prepare(
      "INSERT INTO core_incident_events (event_id, incident_key, event_type, occurred_at, severity, summary) VALUES (?, ?, 'RESOLVED', ?, NULL, ?)"
    ).bind(crypto.randomUUID(), entry.key, plan.now, "The latest observations no longer meet the incident threshold."));
  }
  if (statements.length) await db.batch(statements);
  return { activeCandidates: plan.upserts.length, openedOrUpdatedEvents: plan.upserts.filter(x => x.eventType).length,
    resolvedIncidents: plan.resolutions.length };
}

async function observeMultiSource(network, fetchImpl = fetch, now = () => new Date()) {
  const observedAt = now().toISOString();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const providers = network.key === "ethereum"
    ? [{ key: "publicnode" }, { key: "cloudflare" }]
    : network.key === "base"
      ? [{ key: "publicnode" }, { key: "base_public" }]
      : [{ key: "publicnode" }, { key: "arbitrum_public" }];
  try {
    const url = new URL(MULTI_SOURCE_PATH, STATUS_ORIGIN);
    url.searchParams.set("network", network.key);
    const response = await fetchImpl(url.toString(), {
      method: "GET", headers: { accept: "application/json" },
      redirect: "error", signal: controller.signal
    });
    if (!response.ok || response.redirected) {
      await response.body?.cancel();
      throw new Error(response.status === 429 ? "Provider rate limited" : "Provider HTTP error");
    }
    const payload = await readJsonBounded(response);
    if (payload?.network?.key !== network.key || !Array.isArray(payload.providers) ||
        payload.providers.length !== 2) throw new Error("Invalid provider JSON");
    const returned = new Map(payload.providers.map(item => [item.key, item]));
    return providers.map(provider => {
      const sample = returned.get(provider.key);
      if (!sample || (sample.status !== "RESPONDED" && sample.status !== "UNAVAILABLE")) {
        return {
          observation_id: crypto.randomUUID(), network_key: network.key,
          provider_key: provider.key, observed_at: observedAt, sample_kind: "scheduled",
          status: "UNAVAILABLE", latency_ms: null, block_height: null,
          chain_id: null, error_code: "INVALID_RESPONSE"
        };
      }
      const valid = sample.status === "UNAVAILABLE" ||
        (typeof sample.latestBlock === "string" && /^\\d{1,78}$/.test(sample.latestBlock) &&
         Number.isSafeInteger(sample.responseTimeMs) && sample.responseTimeMs >= 0 &&
         sample.responseTimeMs <= 120000 && typeof sample.checkedAt === "string" &&
         Number.isFinite(Date.parse(sample.checkedAt)));
      if (!valid) {
        return {
          observation_id: crypto.randomUUID(), network_key: network.key,
          provider_key: provider.key, observed_at: observedAt, sample_kind: "scheduled",
          status: "UNAVAILABLE", latency_ms: null, block_height: null,
          chain_id: null, error_code: "INVALID_RESPONSE"
        };
      }
      return {
        observation_id: crypto.randomUUID(), network_key: network.key,
        provider_key: provider.key,
        observed_at: sample.status === "RESPONDED" ? new Date(sample.checkedAt).toISOString() : observedAt,
        sample_kind: "scheduled", status: sample.status,
        latency_ms: sample.status === "RESPONDED" ? sample.responseTimeMs : null,
        block_height: sample.status === "RESPONDED" ? sample.latestBlock : null,
        chain_id: null,
        error_code: sample.status === "RESPONDED" ? null :
          (["TIMEOUT", "HTTP_ERROR", "WRONG_CHAIN", "INVALID_RESPONSE"].includes(sample.errorCode)
            ? sample.errorCode : "PROVIDER_ERROR")
      };
    });
  } catch (error) {
    return providers.map(provider => ({
      observation_id: crypto.randomUUID(), network_key: network.key,
      provider_key: provider.key, observed_at: observedAt, sample_kind: "scheduled",
      status: "UNAVAILABLE", latency_ms: null, block_height: null, chain_id: null,
      error_code: error.name === "AbortError" ? "TIMEOUT" : errorCode("UNAVAILABLE", error.message)
    }));
  } finally { clearTimeout(timer); }
}

export async function runCoreSampling(env, options = {}) {
  if (!env?.DB || typeof env.DB.prepare !== "function" || typeof env.DB.batch !== "function") {
    throw new Error("CORE D1 binding is required; sampling aborted without persistence.");
  }
  const fetchImpl = options.fetchImpl || fetch;
  const now = options.now || (() => new Date());
  const batches = await Promise.all(NETWORKS.map(network => network.multiSource
    ? observeMultiSource(network, fetchImpl, now)
    : observe(network, fetchImpl, now)));
  const observations = batches.flat();
  const statements = observations.map(row => env.DB.prepare(
    `INSERT INTO core_provider_observations
      (observation_id, network_key, provider_key, observed_at, sample_kind, status,
       latency_ms, block_height, chain_id, error_code)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    row.observation_id, row.network_key, row.provider_key, row.observed_at,
    row.sample_kind, row.status, row.latency_ms, row.block_height, row.chain_id, row.error_code
  ));
  const cutoff = new Date(now().getTime() - RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  statements.push(env.DB.prepare(
    "DELETE FROM core_provider_observations WHERE created_at < ?"
  ).bind(cutoff));
  const results = await env.DB.batch(statements);
  const incidentLifecycle = await syncCoreIncidents(env.DB, now());
  return {
    sampledNetworks: NETWORKS.length,
    persistedObservations: observations.length,
    retentionDeleted: Number(results[results.length - 1]?.meta?.changes || 0),
    incidentLifecycle
  };
}

export default {
  async fetch() {
    return new Response("Not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  },
  scheduled(controller, env, ctx) {
    ctx.waitUntil(runCoreSampling(env));
  }
};
