import assert from "node:assert/strict";
import { onRequestGet } from "../functions/api/v1/core/multi-source.js";

const url = "https://mavrion-network.pages.dev/api/v1/core/multi-source";
const request = (query, headers = {}) => new Request(url + "?" + query, { headers });
const response = payload => {
  const body = JSON.stringify(payload);
  return new Response(body, { status: 200, headers: { "content-type": "application/json", "content-length": String(new TextEncoder().encode(body).byteLength) } });
};
const originalFetch = globalThis.fetch;

async function run() {
  let calls = 0;
  globalThis.fetch = async (endpoint, init) => {
    calls++;
    assert.equal(init.redirect, "error");
    const body = JSON.parse(init.body);
    const isCloudflare = String(endpoint).includes("cloudflare-eth.com");
    return response({ jsonrpc: "2.0", id: body.id, result: body.method === "eth_chainId" ? "0x1" : (isCloudflare ? "0x1005" : "0x1003") });
  };
  const result = await onRequestGet({ request: request("network=ethereum") });
  const body = await result.json();
  assert.equal(result.status, 200);
  assert.equal(calls, 4);
  assert.equal(body.network.comparison, "AGREE");
  assert.equal(body.network.blockDelta, "2");
  assert.equal(body.providers.length, 2);
  assert.equal(body.providers.every(p => p.status === "RESPONDED"), true);

  globalThis.fetch = async (endpoint, init) => {
    const body = JSON.parse(init.body);
    const isCloudflare = String(endpoint).includes("cloudflare-eth.com");
    return response({ jsonrpc: "2.0", id: body.id, result: body.method === "eth_chainId" ? "0x1" : (isCloudflare ? "0x1200" : "0x1000") });
  };
  const divergent = await onRequestGet({ request: request("network=ethereum") });
  assert.equal((await divergent.json()).network.comparison, "DIVERGENT");

  globalThis.fetch = async (endpoint, init) => {
    if (String(endpoint).includes("cloudflare-eth.com")) throw new Error("offline");
    const body = JSON.parse(init.body);
    return response({ jsonrpc: "2.0", id: body.id, result: body.method === "eth_chainId" ? "0x1" : "0x1000" });
  };
  const partial = await onRequestGet({ request: request("network=ethereum") });
  const partialBody = await partial.json();
  assert.equal(partialBody.network.comparison, "INSUFFICIENT_SOURCES");
  assert.equal(partialBody.network.respondingSources, 1);
  assert.equal(partialBody.providers.find(p => p.key === "cloudflare").status, "UNAVAILABLE");

  const unsupported = await onRequestGet({ request: request("network=sui") });
  assert.equal(unsupported.status, 400);
  const cross = await onRequestGet({ request: request("network=ethereum", { origin: "https://attacker.example" }) });
  assert.equal(cross.status, 403);
  console.log("PASS CORE multi-source: independent allowlisted EVM sources, chain identity, block agreement, divergence and partial-source states");
}
try { await run(); } finally { globalThis.fetch = originalFetch; }
