import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync("workers/core-sampler/index.js", "utf8");
const module = await import("../workers/core-sampler/index.js");
const { buildIncidentLifecyclePlan } = module;
const candidate = {
  type: "PROVIDER_UNAVAILABLE", severity: "critical", networkKey: "ethereum",
  providerKey: "publicnode", startedAt: "2026-12-10T07:00:00.000Z",
  lastObservedAt: "2026-12-10T07:05:00.000Z", sampleCount: 2, summary: "provider unavailable", evidence: []
};
const opened = buildIncidentLifecyclePlan([candidate], [], "2026-12-10T07:06:00.000Z");
assert.equal(opened.upserts.length, 1);
assert.equal(opened.upserts[0].eventType, "OPENED");
assert.equal(opened.resolutions.length, 0);

const active = { incident_key: "ethereum:publicnode:PROVIDER_UNAVAILABLE", status: "ACTIVE", last_observed_at: candidate.lastObservedAt };
const unchanged = buildIncidentLifecyclePlan([candidate], [active], "2026-12-10T07:07:00.000Z");
assert.equal(unchanged.upserts[0].eventType, null, "same evidence window does not emit duplicate update events");

const changed = buildIncidentLifecyclePlan([{ ...candidate, lastObservedAt: "2026-12-10T07:10:00.000Z" }], [active], "2026-12-10T07:10:01.000Z");
assert.equal(changed.upserts[0].eventType, "UPDATED");

const reopened = buildIncidentLifecyclePlan([candidate], [{ ...active, status: "RESOLVED" }], "2026-12-10T07:11:00.000Z");
assert.equal(reopened.upserts[0].eventType, "REOPENED");

const resolved = buildIncidentLifecyclePlan([], [active], "2026-12-10T07:12:00.000Z");
assert.equal(resolved.resolutions.length, 1);
assert.equal(resolved.resolutions[0].eventType, "RESOLVED");

assert.match(source, /syncCoreIncidents\(env\.DB, now\(\)\)/);
assert.match(source, /INSERT INTO core_incidents/);
assert.match(source, /INSERT INTO core_incident_events/);
console.log("PASS CORE incident lifecycle: open, deduplicated update, changed update, reopen and resolve planning");
