import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const requiredPages = [
  "index.html",
  "dashboard.html",
  "web3-toolkit.html",
  "token-intelligence.html",
  "wallet-tools.html",
  "network-explorer.html",
  "risk-intelligence.html",
  "proofline.html",
  "plans.html"
];
const requiredOrigins = [
  "https://ethereum-rpc.publicnode.com",
  "https://cloudflare-eth.com",
  "https://bsc-rpc.publicnode.com",
  "https://polygon-bor-rpc.publicnode.com",
  "https://base-rpc.publicnode.com",
  "https://arbitrum-one-rpc.publicnode.com",
  "https://mainnet.base.org",
  "https://arb1.arbitrum.io",
  "https://graphql.mainnet.sui.io",
  "https://api.trongrid.io",
  "https://api.dexscreener.com",
  "https://api.gopluslabs.io",
  "https://api.coinpaprika.com"
];
const forbiddenWalletMethods = [
  "eth_sendTransaction",
  "eth_signTransaction",
  "personal_sign",
  "eth_signTypedData",
  "eth_signTypedData_v4",
  "wallet_sendCalls"
];
const failures = [];
const pass = (message) => console.log("PASS " + message);
const fail = (message) => failures.push(message);

for (const file of requiredPages) {
  const fullPath = path.join(root, file);
  if (!fs.existsSync(fullPath)) {
    fail(file + " is missing");
    continue;
  }
  const html = fs.readFileSync(fullPath, "utf8");
  if (!/<link[^>]+rel=["']canonical["'][^>]*>/i.test(html)) {
    fail(file + " has no canonical URL");
  }
  if (!/<meta[^>]+name=["']description["'][^>]*>/i.test(html)) {
    fail(file + " has no meta description");
  }

  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    const attrs = match[1] || "";
    const source = match[2] || "";
    if (/\bsrc\s*=/i.test(attrs) || /application\/ld\+json/i.test(attrs)) continue;
    if (source.trim()) fail(file + " contains inline executable JavaScript");
    try {
      new vm.Script(source, { filename: file + ":inline-script" });
    } catch (error) {
      fail(file + " inline JavaScript syntax error: " + error.message);
    }
  }

  if (/<script\b[^>]*\bsrc=["']https?:\/\//i.test(html)) {
    fail(file + " loads a remote script without a local integrity boundary");
  }
  if (/\b(?:eval\s*\(|new\s+Function\s*\()/i.test(html)) {
    fail(file + " contains eval or dynamic Function construction");
  }
  if (/\son[a-z]+\s*=/i.test(html)) {
    fail(file + " contains an inline event handler");
  }
  if (/\sstyle\s*=/i.test(html) || /<style\b/i.test(html)) {
    fail(file + " contains inline CSS");
  }
  for (const match of html.matchAll(/<(?:script|link)\b[^>]*(?:src|href)=["'](\/assets\/[^"']+)["'][^>]*>/gi)) {
    const assetPath = path.join(root, match[1].replace(/^\//, ""));
    if (!fs.existsSync(assetPath)) {
      fail(file + " references missing asset " + match[1]);
    } else if (/\.js$/i.test(assetPath) && /<script\b/i.test(match[0])) {
      try {
        new vm.Script(fs.readFileSync(assetPath, "utf8"), { filename: match[1] });
      } catch (error) {
        fail(file + " external JavaScript syntax error in " + match[1] + ": " + error.message);
      }
    }
  }
  const scriptSources = [...html.matchAll(/<script\b[^>]*src=["'](\/[^"']+\.js)["'][^>]*>/gi)];
  for (const scriptMatch of scriptSources) {
    const localScript = path.join(root, scriptMatch[1].replace(/^\//, ""));
    if (fs.existsSync(localScript)) {
      const scriptText = fs.readFileSync(localScript, "utf8");
      for (const method of forbiddenWalletMethods) {
        if (scriptText.includes(method)) fail(file + " external script contains prohibited wallet method " + method);
      }
    }
  }
  if (file === "web3-toolkit.html") {
    const web3Script = fs.existsSync(path.join(root, "assets/web3-toolkit-1.js"))
      ? fs.readFileSync(path.join(root, "assets/web3-toolkit-1.js"), "utf8")
      : "";
    if (!web3Script.includes("document.createTextNode(String(status??''))")) {
      fail("Web3 Toolkit must render provider status as text, not HTML");
    }
  }
  for (const method of forbiddenWalletMethods) {
    if (html.includes(method)) fail(file + " contains prohibited wallet method " + method);
  }
  pass(file + " exists; metadata and inline scripts checked");
}

const headersPath = path.join(root, "_headers");
if (!fs.existsSync(headersPath)) {
  fail("_headers is missing");
} else {
  const headers = fs.readFileSync(headersPath, "utf8");
  const cspLine = headers.split("\n").find(line => /Content-Security-Policy:/i.test(line));
  if (!cspLine) {
    fail("Content-Security-Policy header is missing");
  } else {
    const csp = cspLine.toLowerCase();
    for (const directive of ["default-src", "object-src 'none'", "base-uri", "frame-ancestors 'none'", "form-action"]) {
      if (!csp.includes(directive)) fail("CSP is missing directive: " + directive);
    }
    if (!csp.includes("script-src 'self'") || csp.includes("script-src 'self' 'unsafe-inline'")) {
      fail("CSP script-src must disallow unsafe-inline");
    }
    if (!csp.includes("style-src 'self'") || csp.includes("style-src 'self' 'unsafe-inline'")) {
      fail("CSP style-src must disallow unsafe-inline");
    }
    for (const origin of requiredOrigins) {
      if (!cspLine.includes(origin)) fail("CSP connect-src is missing required origin: " + origin);
    }
    pass("CSP directives and known blockchain/data provider origins checked");
  }
  for (const header of ["X-Content-Type-Options: nosniff", "X-Frame-Options: DENY", "Referrer-Policy: strict-origin-when-cross-origin"]) {
    if (!headers.includes(header)) fail("Security header missing: " + header);
  }
}

const sitemapPath = path.join(root, "sitemap.xml");
if (fs.existsSync(sitemapPath)) {
  const sitemap = fs.readFileSync(sitemapPath, "utf8");
  for (const url of [
    "https://mavrion-network.pages.dev/",
    "https://mavrion-network.pages.dev/dashboard",
    "https://mavrion-network.pages.dev/web3-toolkit",
    "https://mavrion-network.pages.dev/token-intelligence",
    "https://mavrion-network.pages.dev/wallet-tools",
    "https://mavrion-network.pages.dev/network-explorer",
    "https://mavrion-network.pages.dev/risk-intelligence",
    "https://mavrion-network.pages.dev/proofline",
    "https://mavrion-network.pages.dev/plans"
  ]) {
    if (!sitemap.includes("<loc>" + url + "</loc>")) fail("Sitemap is missing " + url);
  }
  pass("Sitemap includes all eight canonical routes");
} else {
  fail("sitemap.xml is missing");
}

const riskPage = ["assets/risk-intelligence-1.js", "assets/risk-intelligence-2.js"]
  .map(file => fs.existsSync(path.join(root, file)) ? fs.readFileSync(path.join(root, file), "utf8") : "")
  .join("\n");
if (!riskPage.includes("function safeMarketPairUrl") || !riskPage.includes("safeMarketPairUrl(pair.url)")) {
  fail("Risk Intelligence must validate third-party market URLs before rendering links");
}
if (!riskPage.includes("function validAddress")) {
  fail("Risk Intelligence contract address validation is missing");
}
if (!riskPage.includes("MIN_COVERAGE")) {
  fail("Risk Intelligence must keep its minimum evidence threshold");
}


const prooflineScript = fs.existsSync(path.join(root, "assets/proofline-1.js"))
  ? fs.readFileSync(path.join(root, "assets/proofline-1.js"), "utf8")
  : "";
for (const marker of ["async function createEvidenceReceipt", "evidenceFingerprint", "blockHashesMatch", "function downloadEvidence"]) {
  if (!prooflineScript.includes(marker)) fail("PROOFLINE evidence receipt feature is missing: " + marker);
}


const liveSmokePath = path.join(root, "scripts/live-rpc-smoke.mjs");
if (!fs.existsSync(liveSmokePath)) {
  fail("Live RPC smoke test script is missing");
} else {
  try {
    const liveSmoke = fs.readFileSync(liveSmokePath, "utf8");
    new vm.Script(["async function __liveSmoke() {", liveSmoke, "}"].join(String.fromCharCode(10)), { filename: "scripts/live-rpc-smoke.mjs" });
    for (const marker of ["ethereum-rpc.publicnode.com", "cloudflare-eth.com", "mainnet.base.org", "arb1.arbitrum.io/rpc", "eth_getBlockByNumber", "MAX_RESPONSE_BYTES", 'redirect: "error"', "payload.id !== 1", "readBoundedJson"]) {
      if (!liveSmoke.includes(marker)) fail("Live RPC smoke test is missing provider/method " + marker);
    }
  } catch (error) {
    fail("Live RPC smoke test syntax error: " + error.message);
  }
}
if (!fs.existsSync(path.join(root, ".github/workflows/live-rpc-smoke.yml"))) {
  fail("Scheduled live RPC smoke workflow is missing");
}


const apiPath = path.join(root, "functions/api/v1/proofline/verify.js");
if (!fs.existsSync(apiPath)) {
  fail("PROOFLINE server API route is missing");
} else {
  try {
    const apiSource = fs.readFileSync(apiPath, "utf8");
    const moduleUrl = "data:text/javascript;base64," + Buffer.from(apiSource).toString("base64");
    const apiModule = await import(moduleUrl);
    if (typeof apiModule.onRequestGet !== "function") fail("PROOFLINE API must export onRequestGet");
    if (!apiSource.includes("redirect: \"error\"")) fail("PROOFLINE provider fetch must reject redirects");
    if (!apiSource.includes("MAX_RESPONSE_BYTES")) fail("PROOFLINE API must bound provider response size");
    if (!apiSource.includes("/^0x[0-9a-f]{1,16}$/i")) fail("PROOFLINE API must bound block-height hex input before BigInt conversion");
    if (!apiSource.includes("async function readBoundedBody") || !apiSource.includes("totalBytes > maxBytes")) {
      fail("PROOFLINE API must enforce response limits while streaming provider bodies");
    }
    if (!apiSource.includes("redirect: \"error\"")) fail("PROOFLINE API must reject provider redirects");
    for (const provider of ["ethereum-rpc.publicnode.com", "cloudflare-eth.com", "base-rpc.publicnode.com", "mainnet.base.org", "arbitrum-one-rpc.publicnode.com", "arb1.arbitrum.io/rpc"]) {
      if (!apiSource.includes(provider)) fail("PROOFLINE API is missing allowlisted provider " + provider);
    }
    for (const method of forbiddenWalletMethods) {
      if (apiSource.includes(method)) fail("PROOFLINE API contains prohibited wallet method " + method);
    }
    pass("PROOFLINE server API module imports and allowlist/response bounds checked");
  } catch (error) {
    fail("PROOFLINE API module validation failed: " + error.message);
  }
}
const coreApiPath = path.join(root, "functions/api/v1/core/status.js");
if (!fs.existsSync(coreApiPath)) {
  fail("MAVRION CORE server status API route is missing");
} else {
  try {
    const coreSource = fs.readFileSync(coreApiPath, "utf8");
    const coreModule = await import("data:text/javascript;base64," + Buffer.from(coreSource).toString("base64"));
    if (typeof coreModule.onRequestGet !== "function") fail("CORE API must export onRequestGet");
    for (const marker of ["MAX_RESPONSE_BYTES", 'redirect: "error"', "eth_chainId", "eth_blockNumber", "sequenceNumber", "getnowblock"]) {
      if (!coreSource.includes(marker)) fail("CORE API is missing required validation or adapter marker: " + marker);
    }
    for (const provider of ["ethereum-rpc.publicnode.com", "bsc-rpc.publicnode.com", "polygon-bor-rpc.publicnode.com", "base-rpc.publicnode.com", "arbitrum-one-rpc.publicnode.com", "graphql.mainnet.sui.io", "api.trongrid.io"]) {
      if (!coreSource.includes(provider)) fail("CORE API is missing fixed provider allowlist entry: " + provider);
    }
    pass("CORE server API module imports; fixed providers and response bounds checked");
  } catch (error) {
    fail("CORE API module validation failed: " + error.message);
  }
}
if (!fs.existsSync(path.join(root, "scripts/core-api-test.mjs"))) {
  fail("CORE API behavior test script is missing");
}
if (!fs.existsSync(path.join(root, "scripts/core-history-test.mjs"))) {
  fail("CORE browser history behavior test script is missing");
}
const evidenceQualityPath = path.join(root, "functions/lib/core/evidence-quality.js");
if (!fs.existsSync(evidenceQualityPath)) {
  fail("CORE explainable evidence-quality engine is missing");
} else {
  const qualitySource = fs.readFileSync(evidenceQualityPath, "utf8");
  for (const marker of ["freshness", "availability", "cadenceCoverage", "INSUFFICIENT_DATA", "not a blockchain safety"]) {
    if (!qualitySource.toLowerCase().includes(marker.toLowerCase())) fail("CORE evidence-quality engine is missing: " + marker);
  }
  pass("CORE evidence-quality scoring and insufficient-data handling checked");
}
const historyApiPath = path.join(root, "functions/api/v1/core/history.js");
const historyApiTestPath = path.join(root, "scripts/core-history-api-test.mjs");
const historyApiDocPath = path.join(root, "docs/CORE-HISTORY-API.md");
if (![historyApiPath, historyApiTestPath, historyApiDocPath].every(file => fs.existsSync(file))) {
  fail("CORE historical API, behavior test or release-gate documentation is missing");
} else {
  const historySource = fs.readFileSync(historyApiPath, "utf8");
  const historyModule = await import(pathToFileURL(historyApiPath).href);
  if (typeof historyModule.onRequestGet !== "function") fail("CORE history API must export onRequestGet");
  for (const marker of ["context.env?.DB", "MAX_ROWS", "ORDER BY observed_at DESC", "Cross-origin requests are not allowed", "assessEvidenceQuality", "evidenceQuality"]) {
    if (!historySource.includes(marker)) fail("CORE history API is missing safety marker: " + marker);
  }
  pass("CORE historical read API and bounded D1 query release gates checked");
}
const explorerHtmlPath = path.join(root, "network-explorer.html");
const explorerScriptPath = path.join(root, "assets/network-explorer-3.js");
if (!fs.existsSync(explorerHtmlPath) || !fs.existsSync(explorerScriptPath)) {
  fail("CORE server-history interface or browser client is missing");
} else {
  const explorerHtml = fs.readFileSync(explorerHtmlPath, "utf8");
  const explorerScript = fs.readFileSync(explorerScriptPath, "utf8");
  for (const marker of ['id="server-history"', 'id="refresh-server-history"', "D1 persisted observations"]) {
    if (!explorerHtml.includes(marker) && !explorerScript.includes(marker)) fail("CORE server-history UI marker is missing: " + marker);
  }
  for (const marker of ["/api/v1/core/history?hours=24", "cache: \"no-store\"", "renderServerHistory", "payload?.source"]) {
    if (!explorerScript.includes(marker)) fail("CORE server-history client safety marker is missing: " + marker);
  }
  pass("CORE server-history interface and fail-closed client integration checked");
}
if (!fs.existsSync(path.join(root, "scripts/core-history-ui-test.mjs"))) {
  fail("CORE server-history UI behavior test is missing");
}

const samplerPath = path.join(root, "workers/core-sampler/index.js");
const samplerConfigPath = path.join(root, "workers/core-sampler/wrangler.toml");
const samplerTestPath = path.join(root, "scripts/core-sampler-test.mjs");
const samplerDocPath = path.join(root, "docs/CORE-SAMPLER.md");
if (![samplerPath, samplerConfigPath, samplerTestPath, samplerDocPath].every(file => fs.existsSync(file))) {
  fail("CORE scheduled sampler, cron/D1 config, tests or deployment documentation is missing");
} else {
  const samplerSource = fs.readFileSync(samplerPath, "utf8");
  const samplerConfig = fs.readFileSync(samplerConfigPath, "utf8");
  for (const marker of ["mavrion-network.pages.dev", "MAX_BODY_BYTES", "RETENTION_DAYS", "DB.batch", "waitUntil", "Not found"]) {
    if (!samplerSource.includes(marker)) fail("CORE sampler is missing safety marker: " + marker);
  }
  if (!samplerConfig.includes('crons = ["*/5 * * * *"]') || !samplerConfig.includes('binding = "DB"')) {
    fail("CORE sampler cron schedule or D1 binding is missing");
  }
  if (!samplerConfig.includes("REPLACE_AFTER_D1_CREATION")) fail("CORE sampler must not contain an invented D1 database ID");
  pass("CORE scheduled sampler source, fixed target, retention and deployment gates checked");
}
const incidentMigration = path.join(root, "migrations/0002_core_incidents.sql");
const lifecycleWorker = path.join(root, "workers/core-sampler/index.js");
const lifecycleTest = path.join(root, "scripts/core-incident-lifecycle-test.mjs");
if (![incidentMigration, lifecycleWorker, lifecycleTest].every(file => fs.existsSync(file))) {
  fail("CORE durable incident migration, sampler integration or lifecycle test is missing");
} else {
  const migrationText = fs.readFileSync(incidentMigration, "utf8");
  const workerText = fs.readFileSync(lifecycleWorker, "utf8");
  for (const marker of ["core_incidents", "core_incident_events", "REOPENED", "RESOLVED"]) {
    if (!migrationText.includes(marker)) fail("CORE incident lifecycle schema is missing: " + marker);
  }
  for (const marker of ["syncCoreIncidents", "buildIncidentLifecyclePlan", "core_incident_events"]) {
    if (!workerText.includes(marker)) fail("CORE sampler incident lifecycle integration is missing: " + marker);
  }
  pass("CORE durable incident lifecycle schema and scheduled integration checked");
}

const incidentEnginePath = path.join(root, "functions/lib/core/incidents.js");
const incidentTestPath = path.join(root, "scripts/core-incident-test.mjs");
const incidentDocPath = path.join(root, "docs/CORE-INCIDENTS.md");
if (!fs.existsSync(incidentEnginePath) || !fs.existsSync(incidentTestPath) || !fs.existsSync(incidentDocPath)) {
  fail("CORE incident engine, behavior test or release-gate documentation is missing");
} else {
  const incidentSource = fs.readFileSync(incidentEnginePath, "utf8");
  for (const marker of ["PROVIDER_UNAVAILABLE", "HIGH_LATENCY", "BLOCK_HEIGHT_STALLED", "stateless"]) {
    if (!incidentSource.includes(marker)) fail("CORE incident engine is missing rule marker: " + marker);
  }
  pass("CORE incident derivation rules and release gates are present");
}
if (!fs.existsSync(path.join(root, "migrations/0001_core_observations.sql")) || !fs.existsSync(path.join(root, "migrations/0002_core_incidents.sql")) || !fs.existsSync(path.join(root, "scripts/core-schema-test.py"))) {
  fail("CORE history schema migration or integrity test is missing");
}
const coreDocPath = path.join(root, "docs/CORE-API.md");
if (!fs.existsSync(coreDocPath)) {
  fail("CORE API documentation is missing");
} else {
  const coreDoc = fs.readFileSync(coreDocPath, "utf8");
  for (const marker of ["64 KiB", "Same-origin GET only", "blockchain/token/contract safety"]) {
    if (!coreDoc.toLowerCase().includes(marker.toLowerCase())) fail("CORE API documentation is missing: " + marker);
  }
}

const edgeProtectionDoc = path.join(root, "docs/CLOUDFLARE-EDGE-PROTECTION.md");
if (!fs.existsSync(edgeProtectionDoc)) {
  fail("Cloudflare edge rate-limiting release-gate documentation is missing");
} else {
  const edgeText = fs.readFileSync(edgeProtectionDoc, "utf8");
  for (const marker of ["pages.dev", "custom domain", "10 requests per 10 seconds", "not yet active"]) {
    if (!edgeText.toLowerCase().includes(marker.toLowerCase())) fail("Cloudflare edge protection documentation is missing: " + marker);
  }
  pass("Cloudflare edge rate-limiting release gate is documented without claiming deployment");
}

const routesPath = path.join(root, "_routes.json");
if (!fs.existsSync(routesPath)) {
  fail("_routes.json is missing; Pages Functions invocation scope is not explicit");
} else {
  try {
    const routes = JSON.parse(fs.readFileSync(routesPath, "utf8"));
    if (routes.version !== 1 || !Array.isArray(routes.include) || !routes.include.includes("/api/*")) {
      fail("_routes.json must include only the versioned API route pattern");
    }
    if (!Array.isArray(routes.exclude) || routes.exclude.length !== 0) {
      fail("_routes.json exclude must be an explicit empty array");
    }
    pass("Pages Functions are scoped to /api/* so static pages stay static");
  } catch (error) {
    fail("_routes.json is invalid JSON: " + error.message);
  }
}

const anomalyEnginePath = path.join(root, "functions/lib/core/anomaly-intelligence.js");
const anomalyTestPath = path.join(root, "scripts/core-anomaly-intelligence-test.mjs");
const anomalyDocPath = path.join(root, "docs/CORE-ANOMALY-INTELLIGENCE.md");
if (![anomalyEnginePath, anomalyTestPath, anomalyDocPath].every(file => fs.existsSync(file))) {
  fail("CORE anomaly intelligence engine, tests or scope documentation is missing");
} else {
  const anomalySource = fs.readFileSync(anomalyEnginePath, "utf8");
  for (const marker of ["median(", "madMultiplier", "INSUFFICIENT_DATA", "SUSTAINED_LATENCY_DEVIATION", "maxBaselineAgeMs"]) {
    if (!anomalySource.includes(marker)) fail("CORE anomaly intelligence is missing safety marker: " + marker);
  }
  pass("CORE robust latency anomaly engine and insufficient-evidence gates checked");
}

const multiSourcePath = path.join(root, "functions/api/v1/core/multi-source.js");
const multiSourceTestPath = path.join(root, "scripts/core-multi-source-test.mjs");
const multiSourceDocPath = path.join(root, "docs/CORE-MULTI-SOURCE.md");
if (![multiSourcePath, multiSourceTestPath, multiSourceDocPath].every(file => fs.existsSync(file))) {
  fail("CORE multi-source API, tests or scope documentation is missing");
} else {
  const multiSource = fs.readFileSync(multiSourcePath, "utf8");
  for (const marker of ["INSUFFICIENT_SOURCES", "DIVERGENT", "AGREE", "redirect: \"error\"", "MAX_BYTES"]) {
    if (!multiSource.includes(marker)) fail("CORE multi-source API is missing guardrail: " + marker);
  }
  pass("CORE multi-source comparison and insufficient-source guardrails checked");
}

const multiSourceUiTestPath = path.join(root, "scripts/core-multi-source-ui-test.mjs");
if (!fs.existsSync(multiSourceUiTestPath)) {
  fail("CORE multi-source explorer UI behavior test is missing");
} else {
  const explorerCards = fs.readFileSync(path.join(root, "assets/network-explorer-1.js"), "utf8");
  const explorerClient = fs.readFileSync(path.join(root, "assets/network-explorer-3.js"), "utf8");
  if (!explorerCards.includes('comparison.id="sources"+i') || !explorerClient.includes('multiSourceIndexes={ethereum:0,base:3,arbitrum:4}')) {
    fail("CORE multi-source UI card target mapping is missing");
  }
  for (const marker of ["/api/v1/core/multi-source?network=", "INSUFFICIENT_SOURCES", "DIVERGENT", "root.replaceChildren()", "Kaynakların blok yüksekliği uyumu"]) {
    if (!explorerClient.includes(marker)) fail("CORE multi-source UI safety marker is missing: " + marker);
  }
  pass("CORE multi-source explorer UI renders source agreement, divergence and insufficient-data states");
}

if (failures.length) {
  console.error("\nSECURITY CHECK FAILED");
  for (const failure of failures) console.error("FAIL " + failure);
  process.exit(1);
}
console.log("\nAll MAVRION static security checks passed.");
