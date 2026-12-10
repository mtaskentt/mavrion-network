const SOURCES = Object.freeze({
  ethereum: {
    name: "Ethereum",
    chainId: "0x1",
    maxBlockLag: 5,
    providers: [
      { key: "publicnode", name: "PublicNode", url: "https://ethereum-rpc.publicnode.com" },
      { key: "cloudflare", name: "Cloudflare Ethereum Gateway", url: "https://cloudflare-eth.com" }
    ]
  },
  base: {
    name: "Base",
    chainId: "0x2105",
    maxBlockLag: 10,
    providers: [
      { key: "publicnode", name: "PublicNode", url: "https://base-rpc.publicnode.com" },
      { key: "base_public", name: "Base Public RPC", url: "https://mainnet.base.org" }
    ]
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: "0xa4b1",
    maxBlockLag: 10,
    providers: [
      { key: "publicnode", name: "PublicNode", url: "https://arbitrum-one-rpc.publicnode.com" },
      { key: "arbitrum_public", name: "Arbitrum Public RPC", url: "https://arb1.arbitrum.io/rpc" }
    ]
  }
});

const TIMEOUT_MS = 8000;
const MAX_BYTES = 32768;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      "x-frame-options": "DENY",
      "vary": "Origin"
    }
  });
}

async function readBody(response) {
  const length = response.headers.get("content-length");
  if (length !== null && (!/^\\d+$/.test(length) || Number(length) > MAX_BYTES)) {
    await response.body?.cancel();
    throw new Error("Response too large");
  }
  const reader = response.body?.getReader?.();
  if (!reader) {
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength > MAX_BYTES) throw new Error("Response too large");
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  }
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > MAX_BYTES) {
        try { await reader.cancel(); } catch {}
        throw new Error("Response too large");
      }
      chunks.push(part.value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
}

async function rpc(provider, method, id) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const started = Date.now();
  try {
    const response = await fetch(provider.url, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id, method, params: [] }),
      signal: controller.signal,
      redirect: "error"
    });
    if (!response.ok || response.redirected) {
      await response.body?.cancel();
      throw new Error("HTTP_ERROR");
    }
    const payload = await readBody(response);
    if (!payload || payload.jsonrpc !== "2.0" || payload.id !== id || payload.error ||
        !Object.prototype.hasOwnProperty.call(payload, "result")) throw new Error("INVALID_RESPONSE");
    return { value: payload.result, latencyMs: Date.now() - started };
  } catch (error) {
    if (error.name === "AbortError") throw new Error("TIMEOUT");
    throw error;
  } finally { clearTimeout(timer); }
}

async function probe(network, provider) {
  const [identity, block] = await Promise.all([
    rpc(provider, "eth_chainId", 1),
    rpc(provider, "eth_blockNumber", 2)
  ]);
  if (String(identity.value).toLowerCase() !== network.chainId) throw new Error("WRONG_CHAIN");
  if (typeof block.value !== "string" || !/^0x[0-9a-f]{1,16}$/i.test(block.value)) throw new Error("INVALID_RESPONSE");
  return {
    key: provider.key,
    name: provider.name,
    status: "RESPONDED",
    latestBlock: BigInt(block.value).toString(),
    responseTimeMs: Math.max(identity.latencyMs, block.latencyMs),
    checkedAt: new Date().toISOString(),
    errorCode: null
  };
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const origin = context.request.headers.get("origin");
  if (origin && origin !== url.origin) return json({ error: "Cross-origin requests are not allowed." }, 403);
  if (context.request.headers.get("sec-fetch-site") === "cross-site") return json({ error: "Cross-site requests are not allowed." }, 403);
  const key = url.searchParams.get("network");
  if (!key || !Object.prototype.hasOwnProperty.call(SOURCES, key)) {
    return json({ error: "Multi-source comparison is currently available for Ethereum, Base and Arbitrum." }, 400);
  }
  const network = SOURCES[key];
  const providers = await Promise.all(network.providers.map(async provider => {
    try { return await probe(network, provider); }
    catch (error) {
      return {
        key: provider.key, name: provider.name, status: "UNAVAILABLE",
        latestBlock: null, responseTimeMs: null, checkedAt: new Date().toISOString(),
        errorCode: ["TIMEOUT", "HTTP_ERROR", "WRONG_CHAIN", "INVALID_RESPONSE"].includes(error.message) ? error.message : "PROVIDER_ERROR"
      };
    }
  }));
  const available = providers.filter(item => item.status === "RESPONDED");
  let comparison = "INSUFFICIENT_SOURCES";
  let blockDelta = null;
  if (available.length === 2) {
    const a = BigInt(available[0].latestBlock);
    const b = BigInt(available[1].latestBlock);
    const delta = a > b ? a - b : b - a;
    blockDelta = delta.toString();
    comparison = delta <= BigInt(network.maxBlockLag) ? "AGREE" : "DIVERGENT";
  }
  return json({
    schemaVersion: "1.0",
    product: "MAVRION CORE",
    network: { key, name: network.name, comparison, blockDelta, maxBlockLag: network.maxBlockLag, sourceCount: providers.length, respondingSources: available.length },
    providers
  });
}

export function onRequest(context) {
  if (context.request.method === "OPTIONS") return json({ error: "CORS preflight is not supported; use same-origin GET." }, 405);
  return json({ error: "Method not allowed." }, 405);
}
