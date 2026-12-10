import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync("functions/api/v1/core/history.js", "utf8");
const api = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));
const url = "https://mavrion-network.pages.dev/api/v1/core/history";
const request = (query = "", headers = {}) => new Request(url + (query ? "?" + query : ""), { headers });

function mockDb(rows) {
  let bound = null;
  return {
    get bound() { return bound; },
    prepare(sql) {
      assert.match(sql, /FROM core_provider_observations/);
      return {
        bind(...values) { bound = values; return this; },
        async all() { return { results: rows }; }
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
assert.equal(db.bound[0], "ethereum");
assert.equal(db.bound[2], 500);

const badMethod = await api.onRequest({ request: new Request(url, { method: "POST" }) });
assert.equal(badMethod.status, 405);
console.log("PASS CORE history API: D1 fail-closed, query validation, same-origin, bounded read and normalized response");
