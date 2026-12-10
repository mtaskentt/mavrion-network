import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync("functions/api/v1/proofline/verify.js", "utf8");
const moduleUrl = "data:text/javascript;base64," + Buffer.from(source).toString("base64");
const { onRequestGet, onRequest } = await import(moduleUrl);

const hashA = "0x" + "a".repeat(64);
const hashB = "0x" + "b".repeat(64);
const originalFetch = globalThis.fetch;

function makeRpcFetch({ secondHash = hashA, secondBlock = "0x64", secondChain = "0x1", failSecond = false } = {}) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    const host = new URL(url).hostname;
    const isSecond = host === "cloudflare-eth.com";
    if (isSecond && failSecond) throw new Error("simulated provider outage");
    calls.push({ host, init });
    const body = JSON.parse(init.body);
    let result;
    if (body.method === "eth_chainId") result = isSecond ? secondChain : "0x1";
    else if (body.method === "eth_blockNumber") result = isSecond ? secondBlock : "0x64";
    else if (body.method === "eth_getBlockByNumber") result = { hash: isSecond ? secondHash : hashA };
    else throw new Error("Unexpected RPC method: " + body.method);
    return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result }), {
      status: 200,
      headers: { "content-type": "application/json", "content-length": String(JSON.stringify({ result }).length) }
    });
  };
  return calls;
}

function context(url, headers = {}, method = "GET") {
  return { request: new Request(url, { method, headers }) };
}

try {
  {
    let called = false;
    globalThis.fetch = async () => { called = true; throw new Error("must not call RPC"); };
    const response = await onRequestGet(context("https://mavrion-network.pages.dev/api/v1/proofline/verify?network=ethereum", { origin: "https://evil.example" }));
    assert.equal(response.status, 403);
    assert.equal(called, false);
    console.log("PASS rejects cross-origin requests before provider calls");
  }

  {
    let called = false;
    globalThis.fetch = async () => { called = true; throw new Error("must not call RPC"); };
    const response = await onRequestGet(context("https://mavrion-network.pages.dev/api/v1/proofline/verify?network=unknown"));
    assert.equal(response.status, 400);
    assert.equal(called, false);
    console.log("PASS rejects unsupported network keys");
  }

  {
    const response = await onRequest(context("https://mavrion-network.pages.dev/api/v1/proofline/verify?network=ethereum", {}, "POST"));
    assert.equal(response.status, 405);
    console.log("PASS rejects non-GET methods");
  }

  {
    const calls = makeRpcFetch();
    const response = await onRequestGet(context("https://mavrion-network.pages.dev/api/v1/proofline/verify?network=ethereum"));
    const payload = await response.json();
    assert.equal(response.status, 200);
    assert.equal(payload.outcome, "AGREEMENT");
    assert.equal(payload.sharedBlockHeight, "100");
    assert.equal(payload.providers.length, 2);
    assert.ok(calls.length >= 6);
    assert.ok(calls.every(call => call.init.redirect === "error"));
    console.log("PASS reports agreement only for matching shared-height block hashes");
  }

  {
    makeRpcFetch({ secondHash: hashB });
    const response = await onRequestGet(context("https://mavrion-network.pages.dev/api/v1/proofline/verify?network=ethereum"));
    const payload = await response.json();
    assert.equal(payload.outcome, "DISAGREEMENT");
    assert.notEqual(payload.providers[0].sharedBlockHash, payload.providers[1].sharedBlockHash);
    console.log("PASS reports provider disagreement for different hashes");
  }

  {
    makeRpcFetch({ failSecond: true });
    const response = await onRequestGet(context("https://mavrion-network.pages.dev/api/v1/proofline/verify?network=ethereum"));
    const payload = await response.json();
    assert.equal(payload.outcome, "INCOMPLETE_EVIDENCE");
    assert.equal(payload.providers.length, 2);
    console.log("PASS treats provider outage as incomplete evidence, not agreement");
  }

  {
    makeRpcFetch({ secondChain: "0x5" });
    const response = await onRequestGet(context("https://mavrion-network.pages.dev/api/v1/proofline/verify?network=ethereum"));
    const payload = await response.json();
    assert.equal(payload.outcome, "INCOMPLETE_EVIDENCE");
    assert.equal(payload.providers.find(p => p.status === "FAILED")?.error, "Unexpected chain identity");
    console.log("PASS rejects a provider reporting the wrong chain identity");
  }
} finally {
  globalThis.fetch = originalFetch;
}
