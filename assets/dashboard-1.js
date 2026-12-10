"use strict";

const networks = [
  { key: "ethereum", name: "Ethereum", type: "EVM MAINNET" },
  { key: "bsc", name: "BNB Smart Chain", type: "EVM MAINNET" },
  { key: "polygon", name: "Polygon", type: "EVM MAINNET" },
  { key: "base", name: "Base", type: "EVM MAINNET" },
  { key: "arbitrum", name: "Arbitrum One", type: "EVM MAINNET" },
  { key: "sui", name: "SUI", type: "SUI MAINNET" },
  { key: "tron", name: "TRON", type: "TRON MAINNET" }
];

const root = document.getElementById("networks");
const refreshButton = document.getElementById("refresh");
const statusElement = document.getElementById("status");
let scanning = false;

function makeCards() {
  root.replaceChildren();
  networks.forEach((network, index) => {
    const card = document.createElement("article");
    card.className = "network";
    card.innerHTML = '<div class="network-top"><h3></h3><span class="state" id="state' + index + '">BEKLENİYOR</span></div><div class="network-type"></div><div class="network-data"><span>Son blok / checkpoint</span><strong id="block' + index + '">—</strong></div><div class="network-data"><span>Yanıt süresi</span><strong id="time' + index + '">—</strong></div>';
    card.querySelector("h3").textContent = network.name;
    card.querySelector(".network-type").textContent = network.type;
    root.appendChild(card);
  });
}

async function checkNetwork(network) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch("/api/v1/core/status?network=" + encodeURIComponent(network.key), {
      method: "GET",
      headers: { "Accept": "application/json" },
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal
    });
    let payload;
    try { payload = await response.json(); }
    catch { throw new Error("INVALID_API_RESPONSE"); }
    if (!response.ok || payload?.product !== "MAVRION CORE" ||
        payload?.network?.key !== network.key) throw new Error("CORE_API_UNAVAILABLE");
    const result = payload.network;
    if (result.status !== "RESPONDED" || result.latestBlock === null) {
      return { online: false, block: "Veri alınamadı", time: null };
    }
    return {
      online: true,
      block: BigInt(result.latestBlock).toLocaleString("tr-TR"),
      time: Number.isFinite(result.responseTimeMs) ? result.responseTimeMs : null
    };
  } catch {
    return { online: false, block: "Veri alınamadı", time: null };
  } finally {
    clearTimeout(timer);
  }
}

function renderResult(index, result) {
  const state = document.getElementById("state" + index);
  state.textContent = result.online ? "ERİŞİLEBİLİR" : "YANIT YOK";
  state.className = "state " + (result.online ? "online" : "offline");
  document.getElementById("block" + index).textContent = result.block;
  document.getElementById("time" + index).textContent =
    result.time === null ? "—" : result.time + " ms";
}

function updateSummary(results, completed) {
  const online = results.filter(Boolean).filter(item => item.online);
  const measured = online.filter(item => item.time !== null);
  const average = measured.length
    ? Math.round(measured.reduce((sum, item) => sum + item.time, 0) / measured.length)
    : null;
  const onlineElement = document.getElementById("onlineCount");
  onlineElement.textContent = online.length + " / " + networks.length;
  onlineElement.className = online.length === networks.length ? "good" : online.length === 0 && completed === networks.length ? "warn" : "";
  document.getElementById("averageTime").textContent = average === null ? "—" : average + " ms";
  if (completed === networks.length) {
    document.getElementById("lastCheck").textContent = new Date().toLocaleTimeString("tr-TR");
    statusElement.textContent = online.length + " ağ yanıt verdi; " +
      (networks.length - online.length) + " ağdan geçerli yanıt alınamadı.";
  } else {
    statusElement.textContent = completed + "/" + networks.length +
      " ağ kontrol edildi; " + online.length + " ağ yanıt verdi. Diğer sonuçlar bekleniyor…";
  }
}

async function scanAll() {
  if (scanning) return;
  scanning = true;
  refreshButton.disabled = true;
  refreshButton.textContent = "Kontrol ediliyor…";
  statusElement.textContent = "MAVRION CORE ağları kontrol ediyor; sonuçlar geldikçe gösterilecek…";
  const results = new Array(networks.length);
  let completed = 0;
  updateSummary(results, completed);
  try {
    await Promise.all(networks.map(async (network, index) => {
      const result = await checkNetwork(network);
      results[index] = result;
      renderResult(index, result);
      completed += 1;
      updateSummary(results, completed);
    }));
  } finally {
    scanning = false;
    refreshButton.disabled = false;
    refreshButton.textContent = "Ağları yenile";
  }
}

makeCards();
scanAll();
refreshButton.addEventListener("click", scanAll);
