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
const results=await Promise.all(networks.map(n=>checkNetwork(n)));

results.forEach((result,i)=>{
updateCard(i,result);
if(result.online){
online++;
totalTime+=result.time;
}
});

const average=online?Math.round(totalTime/online)+" ms":"Unavailable";
status.textContent=online+"/"+networks.length+
" ağ yanıt verdi · Ortalama: "+average+
" · Son tarama: "+new Date().toLocaleTimeString();

saveScanHistory(results);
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
