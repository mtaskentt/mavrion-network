import assert from "node:assert/strict";
import fs from "node:fs";

const html = fs.readFileSync("archive/apps/network-explorer.html", "utf8");
const script = fs.readFileSync("assets/network-explorer-3.js", "utf8");
const css = fs.readFileSync("assets/network-explorer.css", "utf8");

assert.match(html, /id="server-history"/);
assert.match(html, /id="refresh-server-history"/);
assert.match(script, /fetch\("\/api\/v1\/core\/history\?hours=24"/);
assert.match(script, /credentials: "same-origin"/);
assert.match(script, /cache: "no-store"/);
assert.match(script, /payload\?\.source !== "D1 persisted observations"/);
assert.match(script, /response\.status === 503/);
assert.match(script, /renderServerHistory\(payload\)/);
assert.match(script, /createElementNS\("http:\/\/www\.w3\.org\/2000\/svg"/);
assert.match(script, /history-bar unavailable/);
assert.match(css, /\.history-bar\.responded/);
assert.match(css, /\.history-bar\.unavailable/);
assert.doesNotMatch(script, /innerHTML\s*=/);
console.log("PASS CORE server-history UI: same-origin fetch, fail-closed states, SVG rendering and text-only DOM");
