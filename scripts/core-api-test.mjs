import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync("functions/api/v1/core/status.js", "utf8");
const api = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));
const originalFetch = globalThis.fetch;
const baseUrl = "https://mavrion-network.pages.dev/api/v1/core/status";

function request(query = "network=ethereum", headers = {}) {
  return new Request(baseUrl + (query ? "?" + query : ""), { headers });
}
function response(payload) {
  return new Response(JSON.stringify(payload), { status: 200, headers: { "content-type": "application/json" } });
}

async function run() {
  let calls = 0;
  globalThis.fetch = async () => { calls += 1; throw new Error("Unexpected provider request"); };

  const unknown = await api.onRequestGet({ request: request("network=unknown") });
  assert.equal(unknown.status, 400);
  assert.equal(calls, 0);

  const crossOrigin = await api.onRequestGet({ request: request("network=ethereum", { origin: "https://attacker.example" }) });
  assert.equal(crossOrigin.status, 403);
  assert.equal(calls, 0);

  const wrongMethod = await api.onRequest({ request: new Request(baseUrl, { method: "POST" }) });
  assert.equal(wrongMethod.status, 405);

  globalThis.fetch = async (url, init) => {
    calls += 1;
    const body = JSON.parse(init.body);
    assert.equal(init.redirect, "error");
    if (body.method === "eth_chainId") return response({ jsonrpc: "2.0", id: 1, result: "0x1" });
    if (body.method === "eth_blockNumber") return response({ jsonrpc: "2.0", id: 2, result: "0x1234" });
    throw new Error("Unexpected RPC method");
  };
  calls = 0;
  const healthy = await api.onRequestGet({ request: request("network=ethereum") });
  const healthyBody = await healthy.json();
  assert.equal(healthy.status, 200);
  assert.equal(healthyBody.network.status, "RESPONDED");
  assert.equal(healthyBody.network.latestBlock, "4660");
  assert.equal(calls, 2);

  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    return response({ jsonrpc: "2.0", id: body.id, result: body.method === "eth_chainId" ? "0x38" : "0x1234" });
  };
  const wrongChain = await api.onRequestGet({ request: request("network=ethereum") });
  const wrongChainBody = await wrongChain.json();
  assert.equal(wrongChainBody.network.status, "UNAVAILABLE", "wrong chain identity must not be reported as healthy");

  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    return response({ jsonrpc: "2.0", id: body.id + 99, result: body.method === "eth_chainId" ? "0x1" : "0x1234" });
  };
  const mismatchedRpcId = await api.onRequestGet({ request: request("network=ethereum") });
  assert.equal((await mismatchedRpcId.json()).network.status, "UNAVAILABLE", "mismatched JSON-RPC IDs must be rejected");

  globalThis.fetch = async () => new Response(new ReadableStream({
    start(controller) { controller.enqueue(new Uint8Array(65537)); controller.close(); }
  }), { status: 200, headers: { "content-type": "application/json" } });
  const oversized = await api.onRequestGet({ request: request("network=ethereum") });
  const oversizedBody = await oversized.json();
  assert.equal(oversizedBody.network.status, "UNAVAILABLE", "oversized provider data must be rejected");

  globalThis.fetch = async (url, init) => {
    const provider = String(url);
    if (provider.includes("graphql")) return response({ data: { checkpoint: { sequenceNumber: "98765" } } });
    if (provider.includes("trongrid")) return response({ block_header: { raw_data: { number: 76543 } } });
    throw new Error("Unexpected provider");
  };
  const sui = await api.onRequestGet({ request: request("network=sui") });
  assert.equal((await sui.json()).network.latestBlock, "98765");
  const tron = await api.onRequestGet({ request: request("network=tron") });
  assert.equal((await tron.json()).network.latestBlock, "76543");
  globalThis.fetch = async () => response({ data: { checkpoint: { sequenceNumber: Number.MAX_SAFE_INTEGER + 1 } } });
  const unsafeSui = await api.onRequestGet({ request: request("network=sui") });
  assert.equal((await unsafeSui.json()).network.status, "UNAVAILABLE", "unsafe numeric SUI checkpoints must be rejected");

  console.log("PASS CORE rejects unknown networks, cross-origin requests and non-GET methods");
  console.log("PASS CORE verifies EVM chain identity, JSON-RPC IDs and block heights");
  console.log("PASS CORE rejects oversized provider responses and invalid evidence");
  console.log("PASS CORE parses precise SUI checkpoints and TRON block heights");
}
try { await run(); } finally { globalThis.fetch = originalFetch; }
