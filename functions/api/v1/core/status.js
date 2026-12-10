const NETWORKS = {
  ethereum: { name: "Ethereum", type: "EVM MAINNET", kind: "evm", chainId: "0x1", provider: "PublicNode", url: "https://ethereum-rpc.publicnode.com" },
  bsc: { name: "BNB Smart Chain", type: "EVM MAINNET", kind: "evm", chainId: "0x38", provider: "PublicNode", url: "https://bsc-rpc.publicnode.com" },
  polygon: { name: "Polygon", type: "EVM MAINNET", kind: "evm", chainId: "0x89", provider: "PublicNode", url: "https://polygon-bor-rpc.publicnode.com" },
  base: { name: "Base", type: "EVM MAINNET", kind: "evm", chainId: "0x2105", provider: "PublicNode", url: "https://base-rpc.publicnode.com" },
  arbitrum: { name: "Arbitrum One", type: "EVM MAINNET", kind: "evm", chainId: "0xa4b1", provider: "PublicNode", url: "https://arbitrum-one-rpc.publicnode.com" },
  sui: { name: "SUI", type: "SUI MAINNET", kind: "sui", provider: "Sui GraphQL", url: "https://graphql.mainnet.sui.io/graphql" },
  tron: { name: "TRON", type: "TRON MAINNET", kind: "tron", provider: "Trongrid Public API", url: "https://api.trongrid.io/wallet/getnowblock" }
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

async function cancelBody(response) {
  try { await response.body?.cancel(); } catch {}
}

async function readBoundedBody(response) {
  const length = response.headers.get("content-length");
  if (length !== null) {
    const parsed = Number(length);
    if (!Number.isSafeInteger(parsed) || parsed < 0 || parsed > MAX_RESPONSE_BYTES) {
      await cancelBody(response);
      throw new Error("Provider response too large");
    }
  }
  const reader = response.body?.getReader?.();
  if (!reader) {
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > MAX_RESPONSE_BYTES) throw new Error("Provider response too large");
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  }
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      total += part.value.byteLength;
      if (total > MAX_RESPONSE_BYTES) {
        try { await reader.cancel(); } catch {}
        throw new Error("Provider response too large");
      }
      chunks.push(part.value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

async function requestJson(provider, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(provider.url, {
      method: "POST",
      headers: { "content-type": "application/json", "accept": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
      redirect: "error"
    });
    if (!response.ok) {
      await cancelBody(response);
      throw new Error("Provider HTTP error");
    }
    const text = await readBoundedBody(response);
    try { return JSON.parse(text); } catch { throw new Error("Invalid provider JSON"); }
  } catch (error) {
    if (error.name === "AbortError") throw new Error("Provider timeout");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function rpcResult(payload, expectedId) {
  if (!payload || payload.jsonrpc !== "2.0" || payload.id !== expectedId || payload.error || !Object.prototype.hasOwnProperty.call(payload, "result")) {
    throw new Error("Invalid JSON-RPC response");
  }
  return payload.result;
}

async function probe(network) {
  const started = Date.now();
  let latestBlock;
  if (network.kind === "evm") {
    const [identity, block] = await Promise.all([
      requestJson(network, { jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }),
      requestJson(network, { jsonrpc: "2.0", id: 2, method: "eth_blockNumber", params: [] })
    ]);
    if (String(rpcResult(identity, 1)).toLowerCase() !== network.chainId) {
      throw new Error("Unexpected chain identity");
    }
    const blockResult = rpcResult(block, 2);
    if (typeof blockResult !== "string" || !/^0x[0-9a-f]{1,16}$/i.test(blockResult)) {
      throw new Error("Invalid block height");
    }
    latestBlock = BigInt(blockResult).toString();
  } else if (network.kind === "sui") {
    const payload = await requestJson(network, { query: "{ checkpoint { sequenceNumber } }" });
    const sequence = payload?.data?.checkpoint?.sequenceNumber;
    if (payload.errors || (typeof sequence !== "string" && !(Number.isSafeInteger(sequence) && sequence >= 0)) || !/^\d{1,24}$/.test(String(sequence))) {
      throw new Error("Invalid SUI checkpoint");
    }
    latestBlock = String(sequence);
  } else {
    const payload = await requestJson(network, {});
    const height = payload?.block_header?.raw_data?.number;
    if (!Number.isSafeInteger(height) || height < 0) throw new Error("Invalid TRON block height");
    latestBlock = String(height);
  }
  return {
    key: Object.keys(NETWORKS).find(key => NETWORKS[key] === network),
    name: network.name,
    provider: network.provider,
    status: "RESPONDED",
    latestBlock,
    responseTimeMs: Date.now() - started,
    checkedAt: new Date().toISOString(),
    error: null
  };
}

export async function onRequestGet(context) {
  const request = context.request;
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  if (origin && origin !== url.origin) return json({ error: "Cross-origin requests are not allowed." }, 403);
  if (request.headers.get("sec-fetch-site") === "cross-site") return json({ error: "Cross-site requests are not allowed." }, 403);

  const key = url.searchParams.get("network");
  if (!key || !Object.prototype.hasOwnProperty.call(NETWORKS, key)) {
    return json({ error: "Choose a supported network." }, 400);
  }

  const network = NETWORKS[key];
  try {
    return json({ schemaVersion: "1.0", product: "MAVRION CORE", network: await probe(network) });
  } catch {
    return json({
      schemaVersion: "1.0",
      product: "MAVRION CORE",
      network: {
        key,
        name: network.name,
        provider: network.provider,
        status: "UNAVAILABLE",
        latestBlock: null,
        responseTimeMs: null,
        checkedAt: new Date().toISOString(),
        error: "Provider did not return valid network data."
      }
    });
  }
}

export function onRequest(context) {
  if (context.request.method === "OPTIONS") return json({ error: "CORS preflight is not supported; use same-origin GET." }, 405);
  return json({ error: "Method not allowed." }, 405);
}
