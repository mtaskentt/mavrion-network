import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync("functions/lib/core/anomaly-intelligence.js", "utf8");
const { evaluateLatencyAnomalies } = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));

function rows(values, networkKey = "ethereum", providerKey = "publicnode") {
  return values.map((latencyMs, i) => ({
    networkKey, providerKey, status: "RESPONDED", latencyMs,
    observedAt: new Date(Date.UTC(2026, 11, 10, 0, i)).toISOString()
  }));
}

const stable = evaluateLatencyAnomalies(rows([100, 105, 98, 102, 110, 99, 103, 101, 104, 100, 102]));
assert.equal(stable[0].status, "NORMAL", "stable latency remains normal");
const spike = evaluateLatencyAnomalies(rows([100, 105, 98, 102, 110, 99, 103, 101, 104, 900, 1100, 1300]));
assert.equal(spike[0].status, "ANOMALY");
assert.equal(spike[0].reason, "SUSTAINED_LATENCY_DEVIATION");
assert.ok(spike[0].thresholdMs < spike[0].observedPeakMs);
const oneOff = evaluateLatencyAnomalies(rows([100, 105, 98, 102, 110, 99, 103, 101, 900, 104, 100]));
assert.equal(oneOff[0].status, "NORMAL", "single transient spike does not alert");
const insufficient = evaluateLatencyAnomalies(rows([100, 105, 98, 102, 110, 99, 103, 101, 900, 1100]));
assert.equal(insufficient[0].status, "INSUFFICIENT_DATA", "baseline and evaluation windows are separate");
const zeroVariance = evaluateLatencyAnomalies(rows([0, 0, 0, 0, 0, 0, 0, 0, 0, 250, 300, 350]));
assert.equal(zeroVariance[0].status, "ANOMALY", "absolute floor handles zero-variance baselines");
const robust = evaluateLatencyAnomalies(rows([100, 101, 99, 100, 102, 98, 101, 100, 5000, 100, 100, 100, 100]));
assert.equal(robust[0].status, "NORMAL", "median/MAD baseline resists an isolated historical outlier");
const stale = evaluateLatencyAnomalies(rows([100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100]), { maxBaselineAgeMs: 1 });
assert.equal(stale[0].status, "INSUFFICIENT_DATA");
assert.throws(() => evaluateLatencyAnomalies({}, {}), /must be an array/);
assert.throws(() => evaluateLatencyAnomalies(rows([1]), { madMultiplier: 0 }), /invalid anomaly option/);
console.log("PASS CORE anomaly intelligence: baseline, sustained spike, transient spike, low-data, zero variance, robust outlier and invalid inputs");
