import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync("functions/lib/core/incidents.js", "utf8");
const { evaluateCoreIncidents } = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));

function sample(id, minute, status = "RESPONDED", latencyMs = 120, blockHeight = "100") {
  return {
    observationId: id,
    networkKey: "ethereum",
    providerKey: "publicnode",
    observedAt: new Date(Date.UTC(2026, 11, 10, 6, minute)).toISOString(),
    status,
    latencyMs: status === "RESPONDED" ? latencyMs : null,
    blockHeight: status === "RESPONDED" ? blockHeight : null
  };
}

const healthy = [sample("h1", 0), sample("h2", 1, "RESPONDED", 180, "101"), sample("h3", 2, "RESPONDED", 210, "102")];
assert.deepEqual(evaluateCoreIncidents(healthy), [], "normal responses do not create incidents");

const outage = [sample("o1", 0), sample("o2", 1, "UNAVAILABLE"), sample("o3", 2, "UNAVAILABLE")];
const outageEvents = evaluateCoreIncidents(outage);
assert.equal(outageEvents.length, 1);
assert.equal(outageEvents[0].type, "PROVIDER_UNAVAILABLE");
assert.equal(outageEvents[0].severity, "critical");
assert.equal(outageEvents[0].sampleCount, 2, "only the consecutive failing evidence is attached");

const slow = [sample("s1", 0, "RESPONDED", 2400, "1"), sample("s2", 1, "RESPONDED", 2600, "2"), sample("s3", 2, "RESPONDED", 2800, "3")];
assert.equal(evaluateCoreIncidents(slow)[0].type, "HIGH_LATENCY");
assert.equal(evaluateCoreIncidents(slow)[0].severity, "warning");
const criticalSlow = slow.map((row, i) => ({ ...row, observationId: "c" + i, latencyMs: 6000 }));
assert.equal(evaluateCoreIncidents(criticalSlow)[0].severity, "critical");

const stalled = [
  sample("b1", 0, "RESPONDED", 100, "500"),
  sample("b2", 3, "RESPONDED", 100, "500"),
  sample("b3", 6, "RESPONDED", 100, "500")
];
assert.equal(evaluateCoreIncidents(stalled)[0].type, "BLOCK_HEIGHT_STALLED");
assert.equal(evaluateCoreIncidents(stalled, { stalledAfterMs: 600000 }).length, 0,
  "block stall requires the configured elapsed interval");

const recovered = [...outage, sample("r1", 3, "RESPONDED", 100, "501")];
assert.equal(evaluateCoreIncidents(recovered).length, 0, "a later successful sample breaks the outage streak");
assert.equal(evaluateCoreIncidents([sample("x1", 0), { ...sample("x2", 1), latencyMs: -1 }]).length, 0,
  "malformed observations are ignored");
assert.throws(() => evaluateCoreIncidents({}), /must be an array/);
assert.throws(() => evaluateCoreIncidents(healthy, { highLatencyMs: 0 }), /invalid incident threshold/);
assert.throws(() => evaluateCoreIncidents(healthy, { highLatencyMs: 3000, criticalLatencyMs: 2000 }), /must be >=/);

console.log("PASS CORE incident engine: outage, latency severity, stalled block, recovery, invalid input and thresholds");
