import assert from "node:assert/strict";
import fs from "node:fs";

const cards=fs.readFileSync("assets/network-explorer-1.js","utf8");
const client=fs.readFileSync("assets/network-explorer-3.js","utf8");
const css=fs.readFileSync("assets/network-explorer.css","utf8");
assert.match(cards,/\["ethereum","base","arbitrum"\]/);
for(const index of [0,3,4]) assert.ok(cards.includes('id="sources'+index+'"'));
assert.match(client,/\/api\/v1\/core\/multi-source\?network=/);
assert.match(client,/comparisonLabels/);
assert.match(client,/INSUFFICIENT_SOURCES/);
assert.match(client,/DIVERGENT/);
assert.match(client,/Kaynakların blok yüksekliği uyumu/);
assert.match(client,/root\.replaceChildren\(\)/);
assert.match(client,/line\.textContent=provider\.name/);
assert.match(client,/credentials:"same-origin"/);
assert.match(client,/cache:"no-store"/);
assert.match(css,/\.source-comparison/);
console.log("PASS CORE multi-source explorer UI: supported networks, fail-closed states, text-only provider rendering and disclosure");
