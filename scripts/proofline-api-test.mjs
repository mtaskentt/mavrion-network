import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync("functions/api/v1/proofline/verify.js", "utf8");
const moduleUrl = "data:text/javascript;base64," + Buffer.from(source).toString("base64");
const api = await import(moduleUrl);
const originalFetch = globalThis.fetch;
const baseUrl = "https://mavrion-network.pages.dev/api/v1/proofline/verify";

function request(query = "network=ethereum", headers = {}) {
  return new Request(baseUrl + (query ? "?" + query : ""), { headers });
}

function jsonResponse(result) {
  return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result }), {
    status: 200,
    headers: { "content-type": "application/json" }
  });
}

async function run() {
  let upstreamCalls = 0;
  globalThis.fetch = async () => {
    upstreamCalls += 1;
    throw new Error("Unexpected upstream request");
  };

  const badNetwork = await api.onRequestGet({ request: request("network=unknown") });
  assert.equal(badNetwork.status, 400, "unknown network must be rejected");
  assert.equal(upstreamCalls, 0, "unknown network must not call providers");

  const crossOrigin = await api.onRequestGet({
    request: request("network=ethereum", { origin: "https://attacker.example" })
  });
  assert.equal(crossOrigin.status, 403, "cross-origin request must be rejected");
  assert.equal(upstreamCalls, 0, "cross-origin request must not call providers");

  const method = await api.onRequest({ request: new Request(baseUrl, { method: "POST" }) });
  assert.equal(method.status, 405, "non-GET methods must be rejected");

  const observedRedirectPolicies = [];
  upstreamCalls = 0;
  globalThis.fetch = async (url, init) => {
    upstreamCalls += 1;
    observedRedirectPolicies.push(init.redirect);
    const provider = String(url);
    const body = JSON.parse(init.body);
    const chainId = provider.includes("base") || provider.includes("mainnet.base.org")
      ? "0x2105"
      : provider.includes("arbitrum")
        ? "0xa4b1"
        : "0x1";
    if (body.method === "eth_chainId") return jsonResponse(chainId);
    if (body.method === "eth_blockNumber") return jsonResponse("0x100");
    if (body.method === "eth_getBlockByNumber") {
      return new Response(JSON.stringify({
        jsonrpc: "2.0", id: 1, result: { hash: "0x" + "a".repeat(64) }
      }), { status: 200, headers: { "content-type": "application/json" } });
    }
    throw new Error("Unexpected JSON-RPC method: " + body.method);
  };

  upstreamCalls = 0;
  globalThis.fetch = async (url, init) => {
    upstreamCalls += 1;
    const body = JSON.parse(init.body);
    if (body.method === "eth_chainId") return jsonResponse("0x1");
    if (body.method === "eth_blockNumber") return jsonResponse("0x" + "f".repeat(65));
    throw new Error("Block hash must not be requested for an invalid height");
  };
  const malformedHeight = await api.onRequestGet({ request: request("network=ethereum") });
  assert.equal(malformedHeight.status, 200);
  const malformedBody = await malformedHeight.json();
  assert.equal(malformedBody.outcome, "INCOMPLETE_EVIDENCE", "oversized block heights must be rejected");
  assert.equal(upstreamCalls, 4, "invalid block heights must stop before hash verification");

  globalThis.fetch = async (url, init) => {
    upstreamCalls += 1;
    observedRedirectPolicies.push(init.redirect);
    const provider = String(url);
    const body = JSON.parse(init.body);
    const chainId = provider.includes("base") || provider.includes("mainnet.base.org")
      ? "0x2105"
      : provider.includes("arbitrum")
        ? "0xa4b1"
        : "0x1";
    if (body.method === "eth_chainId") return jsonResponse(chainId);
    if (body.method === "eth_blockNumber") return jsonResponse("0x100");
    if (body.method === "eth_getBlockByNumber") {
      return new Response(JSON.stringify({
        jsonrpc: "2.0", id: 1, result: { hash: "0x" + "a".repeat(64) }
      }), { status: 200, headers: { "content-type": "application/json" } });
    }
    throw new Error("Unexpected JSON-RPC method: " + body.method);
  };

  upstreamCalls = 0;
  const agreement = await api.onRequestGet({ request: request("network=ethereum") });
  assert.equal(agreement.status, 200);
  const agreementBody = await agreement.json();
  assert.equal(agreementBody.outcome, "AGREEMENT", "matching provider evidence must agree");
  assert.equal(agreementBody.providers.length, 2);
  assert.equal(upstreamCalls, 6, "verification should make the expected six bounded RPC calls");
  assert.ok(observedRedirectPolicies.every(value => value === "error"), "provider redirects must be rejected");

  upstreamCalls = 0;
  globalThis.fetch = async () => {
    upstreamCalls += 1;
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(65537));
        controller.close();
      }
    });
    return new Response(stream, { status: 200, headers: { "content-type": "application/json" } });
  };

  const oversized = await api.onRequestGet({ request: request("network=ethereum") });
  assert.equal(oversized.status, 200);
  const oversizedBody = await oversized.json();
  assert.equal(oversizedBody.outcome, "INCOMPLETE_EVIDENCE", "oversized streamed provider bodies must not be trusted");
  assert.equal(oversizedBody.providers.length, 2);
  assert.equal(upstreamCalls, 4, "oversized bodies should stop before block-hash requests");

  console.log("PASS PROOFLINE rejects invalid networks and cross-origin requests");
  console.log("PASS PROOFLINE allows only GET and rejects provider redirects");
  console.log("PASS PROOFLINE rejects oversized block heights before BigInt conversion");
  console.log("PASS PROOFLINE reports agreement only for matching provider block evidence");
  console.log("PASS PROOFLINE bounds streamed provider responses and degrades safely");
}

try {
  await run();
} finally {
  globalThis.fetch = originalFetch;
}
