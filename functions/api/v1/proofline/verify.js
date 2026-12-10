const NETWORKS = {
  ethereum: {
    name: "Ethereum Mainnet",
    chainId: "0x1",
    providers: [
      { name: "PublicNode", url: "https://ethereum-rpc.publicnode.com" },
      { name: "Cloudflare Ethereum Gateway", url: "https://cloudflare-eth.com" }
    ]
  },
  base: {
    name: "Base Mainnet",
    chainId: "0x2105",
    providers: [
      { name: "PublicNode", url: "https://base-rpc.publicnode.com" },
      { name: "Base Official RPC", url: "https://mainnet.base.org" }
    ]
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: "0xa4b1",
    providers: [
      { name: "PublicNode", url: "https://arbitrum-one-rpc.publicnode.com" },
      { name: "Arbitrum Official RPC", url: "https://arb1.arbitrum.io/rpc" }
    ]
  }
};

const TIMEOUT_MS = 10000;
const MAX_RESPONSE_BYTES = 65536;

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

async function cancelResponseBody(response) {
  try { await response.body?.cancel(); } catch {}
}

async function readBoundedBody(response, maxBytes) {
  const reader = response.body?.getReader?.();
  if (!reader) {
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > maxBytes) throw new Error("Provider response too large");
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  }

  const chunks = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        try { await reader.cancel(); } catch {}
        throw new Error("Provider response too large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(body);
}

async function rpc(url, method, params = []) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "accept": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      signal: controller.signal,
      redirect: "error"
    });
    if (!response.ok) {
      await cancelResponseBody(response);
      throw new Error("Provider HTTP " + response.status);
    }
    const contentLength = response.headers.get("content-length");
    if (contentLength !== null) {
      const declaredLength = Number(contentLength);
      if (!Number.isSafeInteger(declaredLength) || declaredLength < 0 || declaredLength > MAX_RESPONSE_BYTES) {
        await cancelResponseBody(response);
        throw new Error("Invalid or oversized provider response length");
      }
    }
    const text = await readBoundedBody(response, MAX_RESPONSE_BYTES);
    let payload;
    try { payload = JSON.parse(text); } catch { throw new Error("Invalid provider JSON"); }
    if (payload.error) throw new Error("Provider returned a JSON-RPC error");
    if (payload.result === undefined || payload.result === null) throw new Error("Provider returned no result");
    return payload.result;
  } catch (error) {
    if (error.name === "AbortError") throw new Error("Provider timeout");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function inspect(provider, expectedChainId) {
  const started = Date.now();
  const [chainId, latestBlock] = await Promise.all([
    rpc(provider.url, "eth_chainId"),
    rpc(provider.url, "eth_blockNumber")
  ]);
  if (String(chainId).toLowerCase() !== expectedChainId) throw new Error("Unexpected chain identity");
  if (typeof latestBlock !== "string" || !/^0x[0-9a-f]{1,16}$/i.test(latestBlock)) {
    throw new Error("Invalid latest block number");
  }
  return {
    name: provider.name,
    url: provider.url,
    chainId: String(chainId),
    block: BigInt(latestBlock),
    responseTimeMs: Date.now() - started
  };
}

async function readHash(provider, height) {
  const hash = await rpc(provider.url, "eth_getBlockByNumber", ["0x" + height.toString(16), false]);
  if (!hash || typeof hash.hash !== "string" || !/^0x[0-9a-f]{64}$/i.test(hash.hash)) {
    throw new Error("Invalid block hash");
  }
  return hash.hash.toLowerCase();
}

function safeProvider(provider, status, extra = {}) {
  return {
    name: provider.name,
    status,
    chainId: provider.chainId || null,
    latestBlock: provider.block === undefined ? null : provider.block.toString(),
    responseTimeMs: provider.responseTimeMs ?? null,
    sharedBlockHash: extra.sharedBlockHash || null,
    error: extra.error || null
  };
}

export async function onRequestGet(context) {
  const { request } = context;
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  if (origin && origin !== url.origin) return json({ error: "Cross-origin requests are not allowed." }, 403);
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return json({ error: "Cross-site requests are not allowed." }, 403);
  }

  const networkKey = url.searchParams.get("network");
  if (!networkKey || !Object.prototype.hasOwnProperty.call(NETWORKS, networkKey)) {
    return json({ error: "Choose a supported network: ethereum, base or arbitrum." }, 400);
  }

  const network = NETWORKS[networkKey];
  const checks = await Promise.allSettled(network.providers.map(provider => inspect(provider, network.chainId)));
  const inspected = checks.map((item, index) => item.status === "fulfilled"
    ? item.value
    : { name: network.providers[index].name, error: item.reason?.message || "Provider unavailable" });
  const available = inspected.filter(item => !item.error);

  if (available.length !== 2) {
    return json({
      schemaVersion: "1.0",
      product: "MAVRION PROOFLINE",
      checkedAt: new Date().toISOString(),
      network: { key: networkKey, name: network.name, expectedChainId: network.chainId },
      outcome: "INCOMPLETE_EVIDENCE",
      sharedBlockHeight: null,
      latestHeightDifference: null,
      providers: inspected.map(item => safeProvider(item, item.error ? "FAILED" : "RESPONDED", { error: item.error }))
    }, 200);
  }

  const sharedHeight = available[0].block < available[1].block ? available[0].block : available[1].block;
  const difference = available[0].block > available[1].block
    ? available[0].block - available[1].block
    : available[1].block - available[0].block;
  const hashes = await Promise.allSettled(available.map(provider => readHash(provider, sharedHeight)));
  const providers = available.map((provider, index) => safeProvider(
    provider,
    hashes[index].status === "fulfilled" ? "RESPONDED" : "FAILED",
    {
      sharedBlockHash: hashes[index].status === "fulfilled" ? hashes[index].value : null,
      error: hashes[index].status === "rejected" ? "Shared-height block hash unavailable" : null
    }
  ));

  if (hashes.some(item => item.status === "rejected")) {
    return json({
      schemaVersion: "1.0",
      product: "MAVRION PROOFLINE",
      checkedAt: new Date().toISOString(),
      network: { key: networkKey, name: network.name, expectedChainId: network.chainId },
      outcome: "INCOMPLETE_EVIDENCE",
      sharedBlockHeight: sharedHeight.toString(),
      latestHeightDifference: difference.toString(),
      providers
    }, 200);
  }

  const match = hashes[0].value === hashes[1].value;
  const outcome = !match ? "DISAGREEMENT" : difference > 3n ? "AGREEMENT_WITH_HEIGHT_GAP" : "AGREEMENT";
  return json({
    schemaVersion: "1.0",
    product: "MAVRION PROOFLINE",
    checkedAt: new Date().toISOString(),
    network: { key: networkKey, name: network.name, expectedChainId: network.chainId },
    outcome,
    sharedBlockHeight: sharedHeight.toString(),
    latestHeightDifference: difference.toString(),
    providers
  });
}

export function onRequest(context) {
  if (context.request.method === "OPTIONS") {
    return json({ error: "CORS preflight is not supported; use same-origin GET." }, 405);
  }
  return json({ error: "Method not allowed." }, 405);
}
