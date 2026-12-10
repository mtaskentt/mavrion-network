import { assessEvidenceQuality } from "../functions/lib/core/evidence-quality.js";
import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync("functions/api/v1/core/history.js", "utf8");
const api = await import(new URL("../functions/api/v1/core/history.js", import.meta.url));
const url = "https://mavrion-network.pages.dev/api/v1/core/history";
const request = (query = "", headers = {}) => new Request(url + (query ? "?" + query : ""), { headers });

function mockDb(rows) {
  const boundCalls = [];
  return {
    get boundCalls() { return boundCalls; },
    prepare(sql) {
      assert.match(sql, /FROM core_provider_observations/);
      return {
        bind(...values) { boundCalls.push(values); return this; },
        async all() { return { results: sql.includes("COUNT(*) AS total_samples") ? [{ network_key: "ethereum", total_samples: 288, responded_samples: 280, provider_count: 2, latest_observed_at: new Date().toISOString() }] : rows }; }
      };
    }
  };
}

const noDb = await api.onRequestGet({ request: request() });
assert.equal(noDb.status, 503, "missing D1 must fail closed");

for (const query of ["network=unknown", "hours=0", "hours=169", "hours=1.5", "hours=9999", "hours=1e2"]) {
  const response = await api.onRequestGet({ request: request(query), env: { DB: mockDb([]) } });
  assert.equal(response.status, 400, query + " must be rejected");
}
const cross = await api.onRequestGet({
  request: request("", { origin: "https://attacker.example" }),
  env: { DB: mockDb([]) }
});
assert.equal(cross.status, 403);

const rows = [{
  observation_id: "obs-1", network_key: "ethereum", provider_key: "publicnode",
  observed_at: "2026-12-10T08:00:00.000Z", status: "RESPONDED",
  latency_ms: 120, block_height: "123456", error_code: null
}];
const db = mockDb(rows);
const good = await api.onRequestGet({
  request: request("network=ethereum&hours=24"),
  env: { DB: db }
});
const body = await good.json();
assert.equal(good.status, 200);
assert.equal(body.source, "D1 persisted observations");
assert.equal(body.observations.length, 1);
assert.equal(body.observations[0].blockHeight, "123456");
assert.equal(body.evidenceQuality[0].networkKey, "ethereum");
assert.equal(body.evidenceQuality[0].level, "HIGH");
assert.equal(db.boundCalls[0][0], "ethereum");
assert.equal(db.boundCalls[0][2], 500);
assert.deepEqual(db.boundCalls[1], ["ethereum", db.boundCalls[0][1]]);

const badMethod = await api.onRequest({ request: new Request(url, { method: "POST" }) });
assert.equal(badMethod.status, 405);

const now = Date.parse("2026-12-10T12:00:00.000Z");
const high = assessEvidenceQuality({
  network_key: "ethereum", total_samples: 288, responded_samples: 280,
  provider_count: 2, latest_observed_at: "2026-12-10T11:59:00.000Z"
}, now, 24);
assert.equal(high.level, "HIGH");
assert.equal(high.providerCount, 2);
const stale = assessEvidenceQuality({
  network_key: "ethereum", total_samples: 288, responded_samples: 288,
  provider_count: 1, latest_observed_at: "2026-12-10T09:00:00.000Z"
}, now, 24);
assert.ok(stale.score < high.score, "stale evidence must reduce quality");
const empty = assessEvidenceQuality({
  network_key: "sui", total_samples: 0, responded_samples: 0,
  provider_count: 0, latest_observed_at: null
}, now, 24);
assert.equal(empty.score, null);
assert.equal(empty.level, "INSUFFICIENT_DATA");
const clockSkew = assessEvidenceQuality({
  network_key: "base", total_samples: 288, responded_samples: 288,
  provider_count: 1, latest_observed_at: "2026-12-10T12:10:00.000Z"
}, now, 24);
assert.equal(clockSkew.score, null, "future timestamps must never produce a high-confidence score");
assert.equal(clockSkew.level, "CLOCK_SKEW");
assert.equal(high.weights.freshness, 0.35);
assert.equal(high.components.availability, Math.round((280 / 288) * 1000) / 10);
console.log("PASS evidence quality: freshness, availability, cadence, source count and insufficient-data states");
console.log("PASS CORE history API: D1 fail-closed, query validation, same-origin, bounded read and normalized response");
