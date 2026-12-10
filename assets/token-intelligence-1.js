"use strict";

const API="https://api.coinpaprika.com/v1";

const AUTO_REFRESH_MS=30*60*1000;
const MANUAL_COOLDOWN_MS=60*1000;
const CACHE_KEY="mavrion_token_intelligence_cache_v21";

const assets=[
{id:"btc-bitcoin",name:"Bitcoin",symbol:"BTC"},
{id:"eth-ethereum",name:"Ethereum",symbol:"ETH"},
{id:"sui-sui",name:"Sui",symbol:"SUI"},
{id:"trx-tron",name:"TRON",symbol:"TRX"},
{id:"ada-cardano",name:"Cardano",symbol:"ADA"},
{id:"sei-sei",name:"Sei",symbol:"SEI"},
{id:"ena-ethena",name:"Ethena",symbol:"ENA"}
];

const $=id=>document.getElementById(id);

let marketData={};
let globalData=null;
let lastSuccessfulUpdate=null;
let lastRequestTime=0;
let requestInProgress=false;
let selectedResearchId=null;
let autoRefreshTimer=null;

function escapeHTML(value){
return String(value??"").replace(/[&<>"']/g,char=>({
"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[char]));
}

function money(value){
if(value===null||value===undefined||!Number.isFinite(Number(value)))return "—";
return new Intl.NumberFormat("en-US",{
style:"currency",
currency:"USD",
maximumFractionDigits:Number(value)<1?8:2
}).format(Number(value));
}

function compact(value){
if(value===null||value===undefined||!Number.isFinite(Number(value)))return "—";
return new Intl.NumberFormat("en-US",{
notation:"compact",
maximumFractionDigits:2
}).format(Number(value));
}

function date(value){
if(!value)return "Not available";
const parsed=new Date(value);
return Number.isNaN(parsed.getTime())
?"Not available"
:parsed.toLocaleDateString();
}

function timeText(value){
if(!value)return "Waiting...";
const parsed=new Date(value);
if(Number.isNaN(parsed.getTime()))return "Waiting...";
return parsed.toLocaleString();
}

function loadCache(){
try{
const raw=localStorage.getItem(CACHE_KEY);
if(!raw)return;
const saved=JSON.parse(raw);
if(saved&&typeof saved==="object"){
marketData=saved.marketData||{};
globalData=saved.globalData||null;
lastSuccessfulUpdate=saved.lastSuccessfulUpdate||null;
}
}catch(error){
console.warn("MAVRION cache could not be read.",error);
}
}

function saveCache(){
try{
localStorage.setItem(CACHE_KEY,JSON.stringify({
marketData,
globalData,
lastSuccessfulUpdate
}));
}catch(error){
console.warn("MAVRION cache could not be saved.",error);
}
}

async function getJSON(url,timeout=15000){
const controller=new AbortController();
const timer=setTimeout(()=>controller.abort(),timeout);

try{
const response=await fetch(url,{
method:"GET",
mode:"cors",
headers:{Accept:"application/json"},
signal:controller.signal
});

if(!response.ok){
throw new Error("HTTP "+response.status);
}

return await response.json();

}catch(error){
if(error.name==="AbortError"){
throw new Error("Request timed out");
}
throw error;
}finally{
clearTimeout(timer);
}
}

function changeHTML(value){
const n=Number(value);
if(!Number.isFinite(n)){
return '<span class="neutral">Unavailable</span>';
}
const cls=n>0?"up":n<0?"down":"neutral";
return `<span class="${cls}">${n>0?"+":""}${n.toFixed(2)}%</span>`;
}

function animatePrice(element,oldPrice,newPrice){
if(!element)return;
const oldValue=Number(oldPrice);
const newValue=Number(newPrice);

element.classList.remove("flash-up","flash-down");

if(!Number.isFinite(oldValue)||!Number.isFinite(newValue)||oldValue===newValue){
return;
}

void element.offsetWidth;
element.classList.add(newValue>oldValue?"flash-up":"flash-down");
}

function coinCard(asset,data,oldData){
const q=data?.quotes?.USD||{};
const oldPrice=oldData?.quotes?.USD?.price;
const priceId="price-"+asset.symbol.toLowerCase();

return `
<article class="coin">
<div class="coinhead">
<div>
<div class="symbol">${escapeHTML(asset.symbol)}</div>
<h3>${escapeHTML(asset.name)}</h3>
</div>
<span class="muted">USD</span>
</div>

<div class="price" id="${priceId}">${money(q.price)}</div>

<div class="change">
${changeHTML(q.percent_change_24h)}
<span class="muted">24H</span>
</div>

<div class="metrics">
<div><span>MARKET CAP</span><b>${money(q.market_cap)}</b></div>
<div><span>24H VOLUME</span><b>${money(q.volume_24h)}</b></div>
<div><span>CIRCULATING SUPPLY</span><b>${compact(data.circulating_supply)}</b></div>
<div><span>MAX SUPPLY</span><b>${compact(data.max_supply)}</b></div>
</div>

<button type="button"
data-coin="${escapeHTML(asset.id)}" class="mavrion-inline-style-5">OPEN RESEARCH</button>
</article>`;
}

function errorCard(asset,error,oldData){
if(oldData){
return coinCard(asset,oldData,oldData)+`
<div class="muted mavrion-inline-style-6">
Refresh failed. Showing last saved data.
</div>`;
}

return `
<article class="coin">
<div class="symbol">${escapeHTML(asset.symbol)}</div>
<h3>${escapeHTML(asset.name)}</h3>
<p class="status">Data unavailable: ${escapeHTML(error.message||error)}</p>
</article>`;
}

function renderGlobal(){
if(!globalData)return;
$("globalCap").textContent=money(globalData.market_cap_usd);
$("globalVolume").textContent=money(globalData.volume_24h_usd);

$("btcDominance").textContent=
Number.isFinite(Number(globalData.bitcoin_dominance_percentage))
?Number(globalData.bitcoin_dominance_percentage).toFixed(2)+"%"
:"—";
}

function renderWatchlist(){
$("coinGrid").innerHTML=assets.map(asset=>{
const data=marketData[asset.id];
return data?coinCard(asset,data,null):`
<article class="coin">
<div class="symbol">${escapeHTML(asset.symbol)}</div>
<h3>${escapeHTML(asset.name)}</h3>
<p class="status">Waiting for market data...</p>
</article>`;
}).join("");
}

function updateLastUpdate(){
$("lastUpdate").textContent=timeText(lastSuccessfulUpdate);
}

async function loadGlobal(){
try{
const data=await getJSON(`${API}/global`);
globalData=data;
renderGlobal();
return true;
}catch(error){
console.warn("Global market request failed:",error);
return false;
}
}

async function loadData(options={}){
const manual=options.manual===true;

if(requestInProgress)return;

const now=Date.now();

if(manual&&now-lastRequestTime<MANUAL_COOLDOWN_MS){
const remaining=Math.ceil((MANUAL_COOLDOWN_MS-(now-lastRequestTime))/1000);
$("status").textContent=
`Please wait ${remaining} seconds before refreshing again.`;
return;
}

requestInProgress=true;
lastRequestTime=now;

const btn=$("refreshBtn");
btn.disabled=true;
$("connectionStatus").textContent="Updating market data...";

if(!Object.keys(marketData).length){
$("status").textContent="Connecting to CoinPaprika...";
renderWatchlist();
}

let success=0;
let failed=0;

const oldMarketData={...marketData};

try{
const results=await Promise.allSettled([
getJSON(`${API}/global`),
...assets.map(asset=>
getJSON(`${API}/tickers/${encodeURIComponent(asset.id)}?quotes=USD`)
)
]);

if(results[0].status==="fulfilled"){
globalData=results[0].value;
renderGlobal();
}else{
failed++;
}

const updated={...marketData};

for(let i=0;i<assets.length;i++){
const asset=assets[i];
const result=results[i+1];

if(result.status==="fulfilled"){
updated[asset.id]=result.value;
success++;
}else{
failed++;
console.warn("Asset refresh failed:",asset.symbol,result.reason);
}
}

marketData=updated;

if(success>0){
lastSuccessfulUpdate=new Date().toISOString();
saveCache();
updateLastUpdate();
}

renderWatchlist();

for(const asset of assets){
const oldPrice=oldMarketData[asset.id]?.quotes?.USD?.price;
const newPrice=marketData[asset.id]?.quotes?.USD?.price;
animatePrice(
$("price-"+asset.symbol.toLowerCase()),
oldPrice,
newPrice
);
}

if(success===assets.length){
$("connectionStatus").textContent="Market connection active";
$("status").textContent=
`All ${success} watchlist assets updated successfully.`;
}else if(success>0){
$("connectionStatus").textContent="Partially updated · saved data protected";
$("status").textContent=
`${success} assets updated. ${failed} requests failed. Previous successful data has been preserved.`;
}else{
$("connectionStatus").textContent="Connection problem · showing saved data";
$("status").textContent=
"Market refresh failed. Previously saved prices are being displayed where available.";
}

}catch(error){
console.error("Market update error:",error);
$("connectionStatus").textContent="Connection problem · saved data protected";
$("status").textContent=
"Unable to refresh market data. Previously saved information has been preserved.";
}finally{
requestInProgress=false;
btn.disabled=false;
}
}

async function searchCoins(query){
return getJSON(
`${API}/search/?q=${encodeURIComponent(query)}&c=currencies&limit=12`
);
}

async function handleSearch(event){
event.preventDefault();

const query=$("searchInput").value.trim();

if(query.length<2){
$("searchStatus").textContent="Enter at least two characters.";
return;
}

$("searchBtn").disabled=true;
$("searchResults").innerHTML="";
$("searchStatus").textContent="Searching market database...";

try{
const data=await searchCoins(query);
const results=(data.currencies||[])
.filter(item=>item.is_active!==false);

if(!results.length){
$("searchStatus").textContent="No matching active assets found.";
return;
}

$("searchResults").innerHTML=results.map(item=>`
<button type="button" class="result"
data-coin="${escapeHTML(item.id)}">
<span>
<strong>${escapeHTML(item.name)}</strong>
<small>${escapeHTML(item.symbol)} · ${escapeHTML(item.type||"Asset")}</small>
</span>
<span class="muted">
${item.rank?"Rank #"+escapeHTML(item.rank):"Unranked"} →
</span>
</button>
`).join("");

$("searchStatus").textContent=
`${results.length} matching results found.`;

}catch(error){
$("searchStatus").textContent=
"Search error: "+error.message;
}finally{
$("searchBtn").disabled=false;
}
}

function safeLinks(links){
if(!links||typeof links!=="object")return "";

const items=[];

for(const [label,url] of Object.entries(links)){
if(typeof url!=="string"||!url.trim())continue;

try{
const parsed=new URL(url);
if(parsed.protocol!=="https:")continue;

items.push(`
<a href="${escapeHTML(parsed.href)}"
target="_blank" rel="noopener noreferrer">
${escapeHTML(label.replace(/_/g," "))}
</a>`);
}catch(error){}
}

return items.slice(0,8).join("");
}

function riskAnalysis(ticker,profile){
const q=ticker?.quotes?.USD||{};
const circulating=Number(ticker?.circulating_supply);
const total=Number(ticker?.total_supply);
const max=Number(ticker?.max_supply);
const marketCap=Number(q.market_cap);
const volume=Number(q.volume_24h);
const items=[];

if(Number.isFinite(circulating)&&circulating>0&&Number.isFinite(max)&&max>0){
const ratio=circulating/max*100;

items.push({
title:"Circulating / max supply",
value:ratio.toFixed(1)+"%",
description:ratio<25
?"A relatively small share of maximum supply is circulating. Future supply changes deserve attention."
:ratio<70
?"A portion of maximum supply remains outside circulation. Monitor supply releases."
:"Most of the stated maximum supply is circulating."
});

}else if(Number.isFinite(circulating)&&Number.isFinite(total)&&total>0){

items.push({
title:"Circulating / total supply",
value:(circulating/total*100).toFixed(1)+"%",
description:"Maximum supply is not reported. This ratio compares circulating and total supply only."
});

}else{

items.push({
title:"Supply transparency",
value:"Insufficient data",
description:"Available supply fields are incomplete. No reliable ratio can be calculated."
});
}

if(marketCap>0&&volume>=0){
const ratio=volume/marketCap*100;

items.push({
title:"24H volume / market cap",
value:ratio.toFixed(2)+"%",
description:ratio<1
?"Reported daily volume is low relative to market value. Liquidity should be investigated further."
:ratio<5
?"Reported volume is moderate relative to market value."
:"Reported trading volume is relatively high compared with market value. This does not guarantee liquidity."
});

}else{

items.push({
title:"Trading activity",
value:"Insufficient data",
description:"Market capitalization or trading volume is unavailable."
});
}

items.push({
title:"Market position",
value:ticker?.rank?"Rank #"+ticker.rank:"Not ranked",
description:ticker?.rank
?"Provider-reported market ranking. Rankings can change as market values move."
:"The provider does not report a market rank for this asset."
});

items.push({
title:"Project profile",
value:profile?.open_source===true
?"Open source"
:profile?.open_source===false
?"Not open source"
:"Not confirmed",
description:"This field comes from the provider's project profile. It is not an independent security assessment."
});

return items;
}

async function openResearch(id){
selectedResearchId=id;

const section=$("detailSection");
section.classList.remove("hidden");
$("detailContent").innerHTML=
'<p class="status">Loading token research profile...</p>';

section.scrollIntoView({behavior:"smooth",block:"start"});

try{
const [ticker,profile]=await Promise.all([
getJSON(`${API}/tickers/${encodeURIComponent(id)}?quotes=USD`),
getJSON(`${API}/coins/${encodeURIComponent(id)}`)
]);

renderResearch(ticker,profile);

}catch(error){

$("detailContent").innerHTML=`
<h2>Research unavailable</h2>
<p class="status">${escapeHTML(error.message)}</p>
<p class="sub">
The provider may be temporarily unavailable or this asset may not have a complete profile.
</p>`;
}
}

function renderResearch(ticker,profile){
const q=ticker?.quotes?.USD||{};
const risks=riskAnalysis(ticker,profile);
const tags=Array.isArray(profile.tags)?profile.tags.slice(0,12):[];
const description=profile.description||
"No project description is available from the provider.";

const changes=[
["1 HOUR",q.percent_change_1h],
["24 HOURS",q.percent_change_24h],
["7 DAYS",q.percent_change_7d],
["30 DAYS",q.percent_change_30d]
];

const links=safeLinks(profile.links);

$("detailContent").innerHTML=`
<div class="detailhead">
<div>
<div class="symbol">
${escapeHTML(ticker.symbol)} · ${escapeHTML(profile.type||"CRYPTO ASSET")}
</div>
<h2 class="mavrion-inline-style-7">${escapeHTML(ticker.name)}</h2>
<p class="muted">
${ticker.rank?"Market rank #"+escapeHTML(ticker.rank):"Market rank unavailable"}
· ID: ${escapeHTML(ticker.id)}
</p>
</div>

<div>
<div class="muted">CURRENT PRICE</div>
<div class="detailprice">${money(q.price)}</div>
<div class="change">
${changeHTML(q.percent_change_24h)}
<span class="muted">24H</span>
</div>
</div>
</div>

<div class="metrics">
<div><span>MARKET CAP</span><b>${money(q.market_cap)}</b></div>
<div><span>24H VOLUME</span><b>${money(q.volume_24h)}</b></div>
<div><span>CIRCULATING SUPPLY</span><b>${compact(ticker.circulating_supply)}</b></div>
<div><span>TOTAL SUPPLY</span><b>${compact(ticker.total_supply)}</b></div>
<div><span>MAX SUPPLY</span><b>${compact(ticker.max_supply)}</b></div>
<div><span>ALL-TIME HIGH</span><b>${money(q.ath_price)}</b></div>
</div>

<h2>PRICE PERFORMANCE</h2>
<div class="metrics">
${changes.map(([label,value])=>`
<div><span>${label}</span><b>${changeHTML(value)}</b></div>
`).join("")}
</div>

<h2>SUPPLY & RISK INDICATORS</h2>
<div class="riskgrid">
${risks.map(item=>`
<div class="risk">
<strong>${escapeHTML(item.title)}</strong>
<div class="value">${escapeHTML(item.value)}</div>
<p>${escapeHTML(item.description)}</p>
</div>
`).join("")}
</div>

<h2>PROJECT PROFILE</h2>
<div class="metrics">
<div><span>ASSET TYPE</span><b>${escapeHTML(profile.type||"Not available")}</b></div>
<div><span>LAUNCH DATE</span><b>${escapeHTML(date(profile.started_at))}</b></div>
<div><span>PROOF TYPE</span><b>${escapeHTML(profile.proof_type||"Not available")}</b></div>
<div><span>HASH ALGORITHM</span><b>${escapeHTML(profile.hash_algorithm||"Not available")}</b></div>
<div><span>OPEN SOURCE</span><b>${profile.open_source===true?"Yes":profile.open_source===false?"No":"Not confirmed"}</b></div>
<div><span>PROVIDER STATUS</span><b>${profile.is_active===true?"Active":profile.is_active===false?"Inactive":"Unknown"}</b></div>
</div>

<h2>PROJECT DESCRIPTION</h2>
<p class="description">${escapeHTML(description)}</p>

${tags.length?`
<h2>PROJECT CATEGORIES</h2>
<div class="taglist">
${tags.map(tag=>`
<span class="tag">${escapeHTML(tag.name)}</span>
`).join("")}
</div>`:""}

${links?`
<h2>PROJECT LINKS</h2>
<div class="detailactions">${links}</div>`:""}

<p class="status">
Provider update: ${escapeHTML(ticker.last_updated||"Timestamp unavailable")}
</p>

<p class="note">
MAVRION automated research uses provider-supplied data. These indicators
do not constitute an independent audit, smart-contract security check,
financial recommendation or guarantee of safety. Missing data is not
interpreted as proof of risk or safety.
</p>
`;
}

function startAutoRefresh(){
if(autoRefreshTimer)clearInterval(autoRefreshTimer);

autoRefreshTimer=setInterval(()=>{
if(document.visibilityState==="visible"){
loadData({manual:false});
}
},AUTO_REFRESH_MS);
}

document.addEventListener("visibilitychange",()=>{
if(document.visibilityState==="visible"){
updateLastUpdate();
}
});

$("searchForm").addEventListener("submit",handleSearch);

$("searchResults").addEventListener("click",event=>{
const button=event.target.closest("[data-coin]");
if(!button)return;
openResearch(button.dataset.coin);
});

$("coinGrid").addEventListener("click",event=>{
const button=event.target.closest("[data-coin]");
if(!button)return;
openResearch(button.dataset.coin);
});

$("refreshBtn").addEventListener("click",()=>{
loadData({manual:true});
});

loadCache();

if(Object.keys(marketData).length){
renderWatchlist();
renderGlobal();
updateLastUpdate();
$("connectionStatus").textContent="Showing saved market data · checking for updates";
$("status").textContent="Saved market data loaded. Checking for fresh prices...";
}

loadData({manual:false});
startAutoRefresh();
