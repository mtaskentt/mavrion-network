const HISTORY_KEY = "mavrion.core.scan-history.v1";
const HISTORY_LIMIT = 20;

function readScanHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter(item =>
      item && typeof item.checkedAt === "string" &&
      Array.isArray(item.networks) &&
      item.networks.every(network => network && typeof network.name === "string" &&
        ["RESPONDED", "UNAVAILABLE"].includes(network.status))
    ).slice(0, HISTORY_LIMIT) : [];
  } catch {
    return [];
  }
}

function deriveLocalIncidents(history) {
  const byNetwork = new Map();
  for (const scan of history.slice().reverse()) {
    const timestamp = Date.parse(scan.checkedAt);
    if (!Number.isFinite(timestamp)) continue;
    for (const network of scan.networks) {
      if (!byNetwork.has(network.name)) byNetwork.set(network.name, []);
      byNetwork.get(network.name).push({
        name: network.name,
        status: network.status,
        timestamp,
        responseTimeMs: Number.isFinite(network.responseTimeMs) ? network.responseTimeMs : null,
        block: network.block === null || network.block === undefined ? null : String(network.block)
      });
    }
  }

  const incidents = [];
  for (const [name, samples] of byNetwork) {
    const lastTwo = samples.slice(-2);
    if (lastTwo.length === 2 && lastTwo.every(sample => sample.status === "UNAVAILABLE")) {
      incidents.push({ type: "ERİŞİM KESİNTİSİ", name, detail: "Son iki taramada uç noktadan geçerli yanıt alınamadı." });
    }
    const lastThree = samples.slice(-3);
    if (lastThree.length === 3 && lastThree.every(sample =>
      sample.status === "RESPONDED" && sample.responseTimeMs !== null && sample.responseTimeMs >= 2000)) {
      const peak = Math.max(...lastThree.map(sample => sample.responseTimeMs));
      incidents.push({ type: peak >= 5000 ? "ÇOK YÜKSEK GECİKME" : "YÜKSEK GECİKME", name,
        detail: "Son üç taramada yanıt süresi 2.000 ms veya üzerindeydi." });
    }
    if (lastThree.length === 3 && lastThree.every(sample =>
      sample.status === "RESPONDED" && sample.block !== null && sample.block === lastThree[0].block) &&
      lastThree[2].timestamp - lastThree[0].timestamp >= 300000) {
      incidents.push({ type: "BLOK YÜKSEKLİĞİ DEĞİŞMEDİ", name,
        detail: "Üç taramada blok sayacı değişmedi. Örnekleme aralığı ve ağ üretim ritmi sonucu etkileyebilir." });
    }
  }
  return incidents;
}

function renderIncidentPreview(history) {
  const root = document.getElementById("incident-preview");
  if (!root) return;
  root.replaceChildren();
  const incidents = deriveLocalIncidents(history);
  if (!incidents.length) {
    const empty = document.createElement("p");
    empty.className = "sub";
    empty.textContent = "Son taramalarda eşik aşan yerel bir sinyal yok.";
    root.appendChild(empty);
    return;
  }
  const list = document.createElement("ul");
  list.className = "incident-list";
  incidents.forEach(incident => {
    const item = document.createElement("li");
    const title = document.createElement("strong");
    title.textContent = incident.name + " · " + incident.type;
    const detail = document.createElement("p");
    detail.className = "sub";
    detail.textContent = incident.detail;
    item.append(title, detail);
    list.appendChild(item);
  });
  root.appendChild(list);
}

function renderScanHistory() {
  const root = document.getElementById("scan-history");
  if (!root) return;
  const history = readScanHistory();
  renderIncidentPreview(history);
  root.replaceChildren();
  if (!history.length) {
    const empty = document.createElement("p");
    empty.className = "sub";
    empty.textContent = "Henüz kayıtlı tarama yok.";
    root.appendChild(empty);
    return;
  }

  const list = document.createElement("ol");
  list.className = "history-list";
  history.forEach(scan => {
    const item = document.createElement("li");
    const responding = scan.networks.filter(network => network.status === "RESPONDED").length;
    const summary = document.createElement("strong");
    summary.textContent = responding + "/" + scan.networks.length + " ağ yanıt verdi";
    const time = document.createElement("time");
    const date = new Date(scan.checkedAt);
    time.dateTime = scan.checkedAt;
    time.textContent = Number.isNaN(date.getTime()) ? "Tarih bilinmiyor" : date.toLocaleString();
    item.append(summary, time);
    list.appendChild(item);
  });
  root.appendChild(list);
}

function saveScanHistory(results) {
  const record = {
    checkedAt: new Date().toISOString(),
    networks: networks.map((network, index) => ({
      name: network.name,
      status: results[index]?.online ? "RESPONDED" : "UNAVAILABLE",
      block: results[index]?.block ?? null,
      responseTimeMs: Number.isFinite(Number(results[index]?.time)) ? Number(results[index].time) : null
    }))
  };
  try {
    const history = [record, ...readScanHistory()].slice(0, HISTORY_LIMIT);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    renderScanHistory();
  } catch {
    const root = document.getElementById("scan-history");
    if (root) root.textContent = "Tarama geçmişi bu tarayıcıda saklanamadı.";
  }
}

document.getElementById("clear-history")?.addEventListener("click", () => {
  try { localStorage.removeItem(HISTORY_KEY); } catch {}
  renderScanHistory();
});

function renderServerHistory(payload) {
  const root = document.getElementById("server-history");
  if (!root) return;
  root.replaceChildren();
  const quality = Array.isArray(payload?.evidenceQuality) ? payload.evidenceQuality : [];
  if (quality.length) {
    const qualityHeading = document.createElement("h3");
    qualityHeading.className = "server-quality-heading";
    qualityHeading.textContent = "Kanıt kalitesi · Güvenlik puanı değildir";
    root.appendChild(qualityHeading);
    const qualityGrid = document.createElement("div");
    qualityGrid.className = "server-quality-grid";
    quality.forEach(item => {
      const card = document.createElement("article");
      card.className = "server-quality-card";
      const title = document.createElement("strong");
      title.textContent = item.networkKey.toUpperCase();
      const score = document.createElement("div");
      score.className = "server-quality-score";
      score.textContent = item.score === null ? (item.level === "CLOCK_SKEW" ? "Saat uyuşmazlığı" : "Yetersiz veri") : item.score + "/100 · " + item.level;
      const detail = document.createElement("p");
      detail.className = "sub";
      detail.textContent = item.sampleCount + " örnek · erişilebilirlik " +
        (item.availabilityRate === null ? "—" : item.availabilityRate + "%") +
        " · örnekleme kapsamı " + item.cadenceCoverage + "% · tazelik " + (item.freshnessAgeSeconds === null ? "doğrulanmadı" : Math.floor(item.freshnessAgeSeconds / 60) + " dk") + " · kaynak " + item.providerCount;
      card.append(title, score, detail);
      qualityGrid.appendChild(card);
    });
    root.appendChild(qualityGrid);
  }
  const observations = Array.isArray(payload?.observations) ? payload.observations : [];
  if (!observations.length) {
    const empty = document.createElement("p");
    empty.className = "sub";
    empty.textContent = "Bu zaman aralığında sunucuya kaydedilmiş gözlem bulunmuyor.";
    root.appendChild(empty);
    return;
  }
  const names = {
    ethereum: "Ethereum", bsc: "BNB Smart Chain", polygon: "Polygon",
    base: "Base", arbitrum: "Arbitrum", sui: "Sui", tron: "TRON"
  };
  const groups = new Map();
  observations.forEach(item => {
    if (!item || !Object.prototype.hasOwnProperty.call(names, item.networkKey)) return;
    if (!groups.has(item.networkKey)) groups.set(item.networkKey, []);
    groups.get(item.networkKey).push(item);
  });
  groups.forEach((items, key) => {
    const card = document.createElement("article");
    card.className = "server-history-card";
    const heading = document.createElement("div");
    heading.className = "server-history-title";
    const name = document.createElement("strong");
    name.textContent = names[key];
    const count = document.createElement("span");
    count.textContent = items.length + " kayıt";
    heading.append(name, count);
    const chart = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    chart.setAttribute("viewBox", "0 0 600 82");
    chart.setAttribute("role", "img");
    chart.setAttribute("aria-label", names[key] + " son sunucu gözlemleri; yanıt süreleri milisaniye cinsinden");
    chart.classList.add("server-history-chart");
    const ordered = items.slice().reverse().slice(-24);
    const slot = 600 / Math.max(ordered.length, 1);
    ordered.forEach((sample, index) => {
      const bar = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      const latency = Number(sample.latencyMs);
      const validLatency = sample.status === "RESPONDED" && Number.isFinite(latency) && latency >= 0;
      const height = validLatency ? Math.max(3, Math.min(64, (latency / 10000) * 64)) : 64;
      bar.setAttribute("x", String(index * slot + 2));
      bar.setAttribute("y", String(70 - height));
      bar.setAttribute("width", String(Math.max(2, slot - 4)));
      bar.setAttribute("height", String(height));
      bar.setAttribute("rx", "2");
      bar.setAttribute("class", validLatency ? "history-bar responded" : "history-bar unavailable");
      const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
      const when = typeof sample.observedAt === "string" ? new Date(sample.observedAt).toLocaleString() : "Tarih bilinmiyor";
      title.textContent = when + " · " + (validLatency ? latency + " ms" : "Yanıt alınamadı");
      bar.appendChild(title);
      chart.appendChild(bar);
    });
    const latest = items[0];
    const detail = document.createElement("p");
    detail.className = "sub server-history-detail";
    detail.textContent = latest.status === "RESPONDED"
      ? "Son kayıt: " + (Number.isFinite(Number(latest.latencyMs)) ? latest.latencyMs + " ms" : "gecikme bilinmiyor") + " · " + new Date(latest.observedAt).toLocaleString()
      : "Son kayıt: uç noktadan geçerli yanıt alınamadı · " + new Date(latest.observedAt).toLocaleString();
    card.append(heading, chart, detail);
    root.appendChild(card);
  });
}

async function loadServerHistory() {
  const root = document.getElementById("server-history");
  if (!root) return;
  root.textContent = "Sunucu geçmişi yükleniyor...";
  try {
    const response = await fetch("/api/v1/core/history?hours=24", {
      method: "GET",
      headers: { accept: "application/json" },
      credentials: "same-origin",
      cache: "no-store"
    });
    if (!response.ok) {
      root.textContent = response.status === 503
        ? "Sunucu geçmişi henüz etkin değil. D1 veri tabanı ve örnekleyici yapılandırıldığında kayıtlar burada görünecek."
        : "Sunucu geçmişi şu anda alınamıyor. Daha sonra yeniden deneyin.";
      return;
    }
    const payload = await response.json();
    if (payload?.source !== "D1 persisted observations" || !Array.isArray(payload.observations)) {
      root.textContent = "Sunucu geçmişi yanıtı doğrulanamadı; veriler gösterilmedi.";
      return;
    }
    renderServerHistory(payload);
  } catch {
    root.textContent = "Sunucu geçmişine ulaşılamadı. Bağlantınızı kontrol edip yeniden deneyin.";
  }
}

document.getElementById("refresh-server-history")?.addEventListener("click", loadServerHistory);
loadServerHistory();

renderScanHistory();

let scanning=false;

function updateCard(i,result){
const state=document.getElementById("state"+i);
const block=document.getElementById("block"+i);
const time=document.getElementById("time"+i);

state.textContent=result.online?"ONLINE":"UNAVAILABLE";
state.className="pill "+(result.online?"online":"offline");
block.textContent=result.block;
time.textContent=result.time==="—"?"—":result.time+" ms";
}


const multiSourceIndexes={ethereum:0,base:3,arbitrum:4};
const comparisonLabels={
  AGREE:"KAYNAKLAR UYUMLU",
  DIVERGENT:"KAYNAKLAR FARKLI",
  INSUFFICIENT_SOURCES:"YETERSİZ KAYNAK"
};
function renderMultiSource(index,payload){
  const root=document.getElementById("sources"+index);
  if(!root)return;
  root.replaceChildren();
  const network=payload?.network;
  const providers=Array.isArray(payload?.providers)?payload.providers:[];
  if(!network||providers.length!==2){
    root.textContent="Kaynak karşılaştırması doğrulanamadı.";
    return;
  }
  const heading=document.createElement("strong");
  heading.className="source-comparison-heading";
  heading.textContent=comparisonLabels[network.comparison]||"DURUM BİLİNMİYOR";
  root.appendChild(heading);
  const delta=document.createElement("p");
  delta.className="source-comparison-detail";
  delta.textContent="Blok farkı: "+(network.blockDelta===null?"hesaplanamadı":network.blockDelta)+" · tolerans: "+network.maxBlockLag;
  root.appendChild(delta);
  providers.forEach(provider=>{
    const line=document.createElement("p");
    line.className="source-provider";
    const block=provider.latestBlock===null?"blok alınamadı":("blok "+Number(provider.latestBlock).toLocaleString("en-US"));
    line.textContent=provider.name+": "+(provider.status==="RESPONDED"?"YANIT VERDİ · "+block:"ERİŞİLEMİYOR · "+(provider.errorCode||"bilinmeyen hata"));
    root.appendChild(line);
  });
  const note=document.createElement("p");
  note.className="source-comparison-note";
  note.textContent="Kaynakların blok yüksekliği uyumu; konsensüs, kesinleşme veya ağ güvenliği kanıtı değildir.";
  root.appendChild(note);
}
async function loadMultiSourceComparisons(){
  await Promise.all(Object.entries(multiSourceIndexes).map(async ([network,index])=>{
    const root=document.getElementById("sources"+index);
    if(root)root.textContent="İki RPC kaynağı karşılaştırılıyor...";
    try{
      const response=await fetch("/api/v1/core/multi-source?network="+encodeURIComponent(network),{
        method:"GET",
        headers:{accept:"application/json"},
        credentials:"same-origin",
        cache:"no-store"
      });
      if(!response.ok)throw new Error("comparison unavailable");
      const payload=await response.json();
      if(payload?.product!=="MAVRION CORE"||payload?.network?.key!==network)throw new Error("invalid comparison");
      renderMultiSource(index,payload);
    }catch{
      if(root)root.textContent="Kaynak karşılaştırması şu anda alınamıyor; ana ağ taraması bundan bağımsızdır.";
    }
  }));
}

async function scanAll(){
if(scanning)return;
scanning=true;

const button=document.getElementById("refresh");
const status=document.getElementById("status");

button.disabled=true;
button.textContent="TARANIYOR...";
status.textContent="Blokzincir ağları kontrol ediliyor...";

let online=0;
let totalTime=0;

try {
const results=new Array(networks.length);
let completed=0;
await Promise.all(networks.map(async (network,i)=>{
const result=await checkNetwork(network);
results[i]=result;
updateCard(i,result);
completed++;
if(result.online){
online++;
totalTime+=Number(result.time)||0;
}
const average=online?Math.round(totalTime/online)+" ms":"—";
status.textContent=completed+"/"+networks.length+" ağ kontrol edildi · "+
online+" ağ yanıt verdi · Ortalama: "+average;
}));

const average=online?Math.round(totalTime/online)+" ms":"Unavailable";
status.textContent=online+"/"+networks.length+
" ağ yanıt verdi · Ortalama: "+average+
" · Son tarama: "+new Date().toLocaleTimeString();

saveScanHistory(results);
loadMultiSourceComparisons();
} catch {
status.textContent="Tarama tamamlanamadı. Lütfen yeniden deneyin.";
} finally {
button.disabled=false;
button.textContent="AĞLARI YENİLE";
scanning=false;
}
}

scanAll();

document.getElementById("refresh")?.addEventListener("click", scanAll);
