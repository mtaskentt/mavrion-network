const NETWORKS = Object.freeze([
  { key: "ethereum", provider: "publicnode" },
  { key: "bsc", provider: "publicnode" },
  { key: "polygon", provider: "publicnode" },
  { key: "base", provider: "publicnode" },
  { key: "arbitrum", provider: "publicnode" },
  { key: "sui", provider: "sui_graphql" },
  { key: "tron", provider: "trongrid" }
]);

const STATUS_ORIGIN = "https://mavrion-network.pages.dev";
const STATUS_PATH = "/api/v1/core/status";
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

export async function runCoreSampling(env, options = {}) {
  if (!env?.DB || typeof env.DB.prepare !== "function" || typeof env.DB.batch !== "function") {
    throw new Error("CORE D1 binding is required; sampling aborted without persistence.");
  }
  const fetchImpl = options.fetchImpl || fetch;
  const now = options.now || (() => new Date());
  const observations = await Promise.all(NETWORKS.map(network => observe(network, fetchImpl, now)));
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
  return {
    sampledNetworks: observations.length,
    persistedObservations: observations.length,
    retentionDeleted: Number(results[results.length - 1]?.meta?.changes || 0)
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
