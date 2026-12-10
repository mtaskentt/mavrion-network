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

function renderScanHistory() {
  const root = document.getElementById("scan-history");
  if (!root) return;
  const history = readScanHistory();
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
button.textContent="SCANNING...";
status.textContent="Checking blockchain networks...";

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
status.textContent=online+" of "+networks.length+
" networks responding · Average: "+average+
" · Last scan: "+new Date().toLocaleTimeString();

saveScanHistory(results);
} catch {
status.textContent="The scan could not be completed. Please try again.";
} finally {
button.disabled=false;
button.textContent="REFRESH NETWORKS";
scanning=false;
}
}

scanAll();

document.getElementById("refresh")?.addEventListener("click", scanAll);
