import assert from "node:assert/strict";
import worker, { runCoreSampling } from "../workers/core-sampler/index.js";

const originalFetch = globalThis.fetch;
const originalRandomUUID = globalThis.crypto?.randomUUID;
let statements = [];
let fetchCalls = [];

const db = {
  prepare(sql) {
    return {
      sql,
      values: [],
      bind(...values) { this.values = values; return this; },
      async all() { return { results: [] }; }
    };
  },
  async batch(batch) {
    statements = batch;
    return batch.map((_, index) => ({ meta: { changes: index === batch.length - 1 ? 2 : 1 } }));
  }
};

function mockResponse(key, overrides = {}) {
  return new Response(JSON.stringify({
    schemaVersion: "1.0",
    product: "MAVRION CORE",
    network: {
      key,
      status: "RESPONDED",
      latestBlock: "123456",
      responseTimeMs: 245,
      checkedAt: "2026-12-10T07:00:00.000Z",
      error: null,
      ...overrides
    }
  }), { status: 200, headers: { "content-type": "application/json" } });
}

async function run() {
  globalThis.fetch = async (url, init) => {
    fetchCalls.push({ url: String(url), init });
    const key = new URL(url).searchParams.get("network");
    if (key === "sui") return mockResponse(key, { status: "UNAVAILABLE", latestBlock: null, responseTimeMs: null, error: "Provider did not return valid network data." });
    return mockResponse(key);
  };

  const fixedNow = () => new Date("2026-12-10T07:05:00.000Z");
  const result = await runCoreSampling({ DB: db }, { fetchImpl: globalThis.fetch, now: fixedNow });
  assert.equal(result.sampledNetworks, 7);
  assert.equal(result.persistedObservations, 7);
  assert.equal(result.retentionDeleted, 2);
  assert.equal(fetchCalls.length, 7);
  assert.equal(statements.length, 8, "seven observations plus one retention cleanup");
  assert.ok(fetchCalls.every(call => call.init.method === "GET" && call.init.redirect === "error"));
  const sui = statements.find(statement => statement.values[1] === "sui");
  assert.equal(sui.values[2], "sui_graphql");
  assert.equal(sui.values[5], "UNAVAILABLE");
  assert.equal(sui.values[6], null);
  assert.equal(sui.values[7], null);
  assert.equal(sui.values[9], "PROVIDER_ERROR");
  const cleanup = statements[7];
  assert.match(cleanup.sql, /DELETE FROM core_provider_observations/);
  assert.equal(cleanup.values[0], "2026-11-10T07:05:00.000Z");

  let waitPromise;
  worker.scheduled({ cron: "*/5 * * * *" }, { DB: db }, { waitUntil(promise) { waitPromise = promise; } });
  assert.ok(waitPromise instanceof Promise, "scheduled handler delegates work to waitUntil");
  await waitPromise;

  let rejected = false;
  try { await runCoreSampling({}, { fetchImpl: globalThis.fetch, now: fixedNow }); }
  catch (error) { rejected = /D1 binding is required/.test(error.message); }
  assert.equal(rejected, true, "sampling fails closed without a D1 binding");

  const response = await worker.fetch();
  assert.equal(response.status, 404, "the sampler exposes no public trigger endpoint");
  console.log("PASS CORE scheduled sampler: fixed allowlist, bounded observations, D1 batch, 30-day retention, fail-closed binding and no public trigger");
}
try { await run(); } finally { globalThis.fetch = originalFetch; }
