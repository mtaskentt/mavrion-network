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

const results=await Promise.all(
networks.map(n=>checkNetwork(n))
);

results.forEach((result,i)=>{
updateCard(i,result);
if(result.online){
online++;
totalTime+=result.time;
}
});

const average=online?
Math.round(totalTime/online)+" ms":"Unavailable";

status.textContent=
online+" of "+networks.length+
" networks responding · Average: "+average+
" · Last scan: "+new Date().toLocaleTimeString();

button.disabled=false;
button.textContent="REFRESH NETWORKS";
scanning=false;
}

scanAll();

document.getElementById("refresh")?.addEventListener("click", scanAll);
