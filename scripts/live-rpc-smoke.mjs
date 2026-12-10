const NETWORKS = [
  {
    key: "ethereum",
    name: "Ethereum Mainnet",
    chainId: "0x1",
    providers: [
      { name: "PublicNode", url: "https://ethereum-rpc.publicnode.com" },
      { name: "Cloudflare Ethereum Gateway", url: "https://cloudflare-eth.com" }
    ]
  },
  {
    key: "base",
    name: "Base Mainnet",
    chainId: "0x2105",
    providers: [
      { name: "PublicNode", url: "https://base-rpc.publicnode.com" },
      { name: "Base Official RPC", url: "https://mainnet.base.org" }
    ]
  },
  {
    key: "arbitrum",
    name: "Arbitrum One",
    chainId: "0xa4b1",
    providers: [
      { name: "PublicNode", url: "https://arbitrum-one-rpc.publicnode.com" },
      { name: "Arbitrum Official RPC", url: "https://arb1.arbitrum.io/rpc" }
    ]
  }
];

const TIMEOUT_MS = 12_000;
let hardFailures = 0;
let unhealthyNetworks = 0;
const results = [];

async function rpc(url, method, params = []) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      signal: controller.signal
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const payload = await response.json();
    if (payload.error) throw new Error(payload.error.message || "JSON-RPC error");
    if (payload.result === undefined || payload.result === null) throw new Error("Empty JSON-RPC result");
    return payload.result;
  } catch (error) {
    if (error.name === "AbortError") throw new Error("Timed out after " + TIMEOUT_MS + " ms");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function inspect(provider, expectedChainId) {
  const chainId = await rpc(provider.url, "eth_chainId");
  if (String(chainId).toLowerCase() !== expectedChainId) {
    throw new Error("Unexpected chain ID " + String(chainId));
  }
  const blockHex = await rpc(provider.url, "eth_blockNumber");
  if (typeof blockHex !== "string" || !/^0x[0-9a-f]+$/i.test(blockHex)) {
    throw new Error("Invalid latest block number");
  }
  return { name: provider.name, url: provider.url, chainId, block: BigInt(blockHex) };
}

async function blockHash(provider, height) {
  const block = await rpc(provider.url, "eth_getBlockByNumber", ["0x" + height.toString(16), false]);
  if (typeof block?.hash !== "string" || !/^0x[0-9a-f]{64}$/i.test(block.hash)) {
    throw new Error("Invalid block hash at shared height");
  }
  return block.hash.toLowerCase();
}

for (const network of NETWORKS) {
  const inspected = await Promise.allSettled(network.providers.map(provider => inspect(provider, network.chainId)));
  const providers = inspected.map((item, index) => item.status === "fulfilled"
    ? item.value
    : { name: network.providers[index].name, error: item.reason.message });

  const record = { network: network.name, providers, checkedAt: new Date().toISOString() };
  const healthy = providers.filter(provider => !provider.error);

  if (healthy.length === 0) {
    record.status = "UNAVAILABLE";
    hardFailures += 1;
  } else if (healthy.length === 1) {
    record.status = "DEGRADED";
  } else {
    const sharedHeight = healthy[0].block < healthy[1].block ? healthy[0].block : healthy[1].block;
    record.sharedBlockHeight = sharedHeight.toString();
    const hashes = await Promise.allSettled(healthy.map(provider => blockHash(provider, sharedHeight)));
    if (hashes.some(item => item.status === "rejected")) {
      record.status = "INCOMPLETE_EVIDENCE";
      record.hashErrors = hashes.map(item => item.status === "rejected" ? item.reason.message : null);
    } else {
      record.hashesMatch = hashes[0].value === hashes[1].value;
      const heightGap = healthy[0].block > healthy[1].block
        ? healthy[0].block - healthy[1].block
        : healthy[1].block - healthy[0].block;
      record.latestHeightDifference = heightGap.toString();
      record.status = record.hashesMatch ? (heightGap <= 3n ? "AGREEMENT" : "AGREEMENT_WITH_HEIGHT_GAP") : "DISAGREEMENT";
    }
  }

  results.push(record);
  // A green monitoring run means every network has complete provider agreement.
  // Degraded, incomplete, stale or conflicting evidence must be visible as a failed run.
  if (record.status !== "AGREEMENT") unhealthyNetworks += 1;
  const icon = record.status === "AGREEMENT" ? "PASS" :
    record.status === "UNAVAILABLE" || record.status === "DISAGREEMENT" ? "FAIL" : "WARN";
  console.log(icon + " " + JSON.stringify(record, (_, value) => typeof value === "bigint" ? value.toString() : value));
}

console.log("\nMAVRION live RPC smoke test summary");
console.log("Networks checked: " + results.length);
console.log("Hard failures (both providers unavailable): " + hardFailures);
console.log("Networks requiring attention: " + unhealthyNetworks);
if (unhealthyNetworks > 0) process.exitCode = 1;
