const networks=[
{
name:"ETHEREUM",symbol:"ETH",dex:"ethereum",
rpc:"https://ethereum-rpc.publicnode.com",
tokens:[
{symbol:"USDT",name:"Tether USD",address:"0xdAC17F958D2ee523a2206206994597C13D831ec7",decimals:6,stable:true},
{symbol:"USDC",name:"USD Coin",address:"0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",decimals:6,stable:true},
{symbol:"WETH",name:"Wrapped Ether",address:"0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",decimals:18,wrapped:true}
]
},
{
name:"BNB SMART CHAIN",symbol:"BNB",dex:"bsc",
rpc:"https://bsc-rpc.publicnode.com",
tokens:[
{symbol:"USDT",name:"Binance-Peg USDT",address:"0x55d398326f99059fF775485246999027B3197955",decimals:18,stable:true},
{symbol:"USDC",name:"Binance-Peg USDC",address:"0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d",decimals:18,stable:true},
{symbol:"WBNB",name:"Wrapped BNB",address:"0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c",decimals:18,wrapped:true}
]
},
{
name:"POLYGON",symbol:"POL",dex:"polygon",
rpc:"https://polygon-bor-rpc.publicnode.com",
tokens:[
{symbol:"USDT",name:"USDT0",address:"0xc2132D05D31c914a87C6611C10748AEb04B58e8F",decimals:6,stable:true},
{symbol:"USDC",name:"USD Coin",address:"0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",decimals:6,stable:true},
{symbol:"USDC.e",name:"Bridged USDC",address:"0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174",decimals:6,stable:true},
{symbol:"WPOL",name:"Wrapped POL",address:"0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270",decimals:18,wrapped:true}
]
},
{
name:"BASE",symbol:"ETH",dex:"base",
rpc:"https://base-rpc.publicnode.com",
tokens:[
{symbol:"USDC",name:"USD Coin",address:"0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",decimals:6,stable:true},
{symbol:"WETH",name:"Wrapped Ether",address:"0x4200000000000000000000000000000000000006",decimals:18,wrapped:true}
]
},
{
name:"ARBITRUM",symbol:"ETH",dex:"arbitrum",
rpc:"https://arbitrum-one-rpc.publicnode.com",
tokens:[
{symbol:"USDT",name:"USDT0",address:"0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",decimals:6,stable:true},
{symbol:"USDC",name:"USD Coin",address:"0xaf88d065e77c8cC2239327C5EDb3A432268e5831",decimals:6,stable:true},
{symbol:"WETH",name:"Wrapped Ether",address:"0x82aF49447D8a07e3bd95BD0d56f35241523fBab1",decimals:18,wrapped:true}
]
}
];

const SUI_GRAPHQL="https://graphql.mainnet.sui.io/graphql";
const results=document.getElementById("networkResults");
const statusBox=document.getElementById("status");
const scanBtn=document.getElementById("scanBtn");
const tokenRows=document.getElementById("tokenRows");
let running=false;

function money(value){
if(!Number.isFinite(value))return "Unavailable";
return "$"+value.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
}
function amount(value){
if(!Number.isFinite(value))return "Unavailable";
return value.toLocaleString("en-US",{maximumFractionDigits:8});
}
function shortAddress(a){
return a.length>19?a.slice(0,10)+"..."+a.slice(-7):a;
}
function setNetwork(index,value,detail,state="neutral"){
const card=results.children[index];
card.querySelector(".balance").textContent=value;
const small=card.querySelector(".small");
small.textContent=detail;
small.className="small "+state;
}
function setNotApplicable(index){
setNetwork(index,"Not applicable","Not checked for this address type","neutral");
}
function setChecking(index){
setNetwork(index,"Checking...","Connecting to public network","neutral");
}
function resetNetworks(type){
for(let i=0;i<7;i++)setNotApplicable(i);
if(type==="evm"){
networks.forEach((n,i)=>setChecking(i));
}
if(type==="sui")setChecking(5);
if(type==="tron")setChecking(6);
}
async function fetchJSON(url,options={},timeout=15000){
const controller=new AbortController();
const timer=setTimeout(()=>controller.abort(),timeout);
try{
const response=await fetch(url,{...options,signal:controller.signal});
if(!response.ok)throw new Error("HTTP "+response.status);
return await response.json();
}catch(error){
if(error.name==="AbortError")throw new Error("Request timed out");
throw error;
}finally{
clearTimeout(timer);
}
}
async function rpc(net,method,params){
const data=await fetchJSON(net.rpc,{
method:"POST",
headers:{"Content-Type":"application/json"},
body:JSON.stringify({jsonrpc:"2.0",id:1,method,params})
});
if(data.error)throw new Error(data.error.message||"RPC error");
if(data.result===undefined||data.result===null)throw new Error("Empty RPC response");
return data.result;
}
async function nativeBalance(net,address){
const raw=await rpc(net,"eth_getBalance",[address,"latest"]);
return Number(BigInt(raw))/1e18;
}
function balanceCallData(address){
return "0x70a08231"+"0".repeat(24)+address.slice(2).toLowerCase();
}
async function tokenBalance(net,address,token){
const raw=await rpc(net,"eth_call",[
{to:token.address,data:balanceCallData(address)},
"latest"
]);
return Number(BigInt(raw))/Math.pow(10,token.decimals);
}
async function getPriceMap(net){
const addresses=net.tokens.map(t=>t.address).join(",");
const map={};
try{
const pairs=await fetchJSON(
"https://api.dexscreener.com/tokens/v1/"+net.dex+"/"+addresses,
{},12000
);
if(Array.isArray(pairs)){
for(const token of net.tokens){
const matches=pairs.filter(p=>
p.baseToken&&
p.baseToken.address.toLowerCase()===token.address.toLowerCase()&&
Number(p.priceUsd)>0
);
matches.sort((a,b)=>
Number((b.liquidity||{}).usd||0)-Number((a.liquidity||{}).usd||0)
);
if(matches.length){
map[token.address.toLowerCase()]={
price:Number(matches[0].priceUsd),
source:"DEX Screener"
};
}
}
}
}catch(e){
console.warn("Price service unavailable:",net.name,e);
}
for(const token of net.tokens){
const key=token.address.toLowerCase();
if(!map[key]&&token.stable){
map[key]={price:1,source:"Indicative stablecoin estimate"};
}
}
return map;
}
function getNativePrice(net,priceMap){
const wrapped=net.tokens.find(t=>t.wrapped);
if(!wrapped)return null;
return priceMap[wrapped.address.toLowerCase()]||null;
}
async function analyzeEvmNetwork(net,address){
const priceMap=await getPriceMap(net);
const nativePromise=nativeBalance(net,address);
const tokenPromises=net.tokens.map(async token=>{
try{
return {token,balance:await tokenBalance(net,address,token),error:false};
}catch(error){
return {token,balance:null,error:true};
}
});
const [native,tokenResults]=await Promise.all([
nativePromise,Promise.all(tokenPromises)
]);
const nativePrice=getNativePrice(net,priceMap);
const nativeValue=nativePrice?native*nativePrice.price:null;
const tokenData=tokenResults.map(item=>{
const quote=priceMap[item.token.address.toLowerCase()]||null;
return {
network:net.name,
symbol:item.token.symbol,
name:item.token.name,
balance:item.balance,
price:quote?quote.price:null,
value:item.balance!==null&&quote?item.balance*quote.price:null,
source:quote?quote.source:"Price unavailable",
error:item.error
};
});
return {
native,nativePrice:nativePrice?nativePrice.price:null,nativeValue,
tokens:tokenData,
successful:tokenResults.filter(t=>!t.error).length
};
}

/* SUI GRAPHQL */
async function suiQuery(query,variables={}){
const data=await fetchJSON(SUI_GRAPHQL,{
method:"POST",
headers:{"Content-Type":"application/json"},
body:JSON.stringify({query,variables})
});
if(data.errors&&data.errors.length){
throw new Error(data.errors[0].message||"SUI GraphQL error");
}
if(!data.data)throw new Error("SUI GraphQL returned no data");
return data.data;
}
async function getSuiBalances(address){
const query=`
query GetAllBalances($owner: SuiAddress!, $after: String) {
 address(address: $owner) {
  balances(first: 50, after: $after) {
   nodes {
    coinType { repr }
    totalBalance
   }
   pageInfo { hasNextPage endCursor }
  }
 }
}`;
let all=[];
let after=null;
let pages=0;
let hasMore=false;
do{
const data=await suiQuery(query,{owner:address,after});
const connection=data.address?.balances;
if(!connection)throw new Error("SUI address balance data unavailable");
all=all.concat(connection.nodes||[]);
hasMore=!!connection.pageInfo?.hasNextPage;
after=connection.pageInfo?.endCursor||null;
pages++;
}while(hasMore&&after&&pages<3);
return {balances:all,partial:hasMore,pages};
}
async function getSuiMetadata(coinType){
const query=`
query CoinInfo($type: String!) {
 coinMetadata(coinType: $type) {
  name
  symbol
  decimals
 }
}`;
const data=await suiQuery(query,{type:coinType});
return data.coinMetadata||null;
}
async function mapLimit(items,limit,worker){
const output=new Array(items.length);
let next=0;
async function run(){
while(true){
const index=next++;
if(index>=items.length)return;
try{output[index]=await worker(items[index],index);}
catch(e){output[index]=null;}
}
}
await Promise.all(Array.from({length:Math.min(limit,items.length)},run));
return output;
}
async function scanSui(address){
const result=await getSuiBalances(address);
const balances=result.balances;
const metadata=await mapLimit(balances,5,async item=>{
return await getSuiMetadata(item.coinType.repr);
});
const tokens=balances.map((item,index)=>{
const meta=metadata[index];
const raw=BigInt(item.totalBalance||"0");
const decimals=meta&&Number.isInteger(meta.decimals)?meta.decimals:null;
const readable=decimals===null?null:Number(raw)/Math.pow(10,decimals);
return {
network:"SUI",
symbol:meta?.symbol||item.coinType.repr.split("::").pop()||"Unknown",
name:meta?.name||item.coinType.repr,
balance:readable,
rawBalance:raw.toString(),
decimals,
price:null,
value:null,
coinType:item.coinType.repr,
metadataAvailable:!!meta
};
});
const suiToken=tokens.find(t=>t.coinType==="0x2::sui::SUI");
return {
tokens,
suiBalance:suiToken?suiToken.balance:0,
partial:result.partial,
pages:result.pages
};
}
async function scanTron(address){
const data=await fetchJSON("https://api.trongrid.io/wallet/getaccount",{
method:"POST",
headers:{"Content-Type":"application/json"},
body:JSON.stringify({address,visible:true})
});
return Number(data.balance||0)/1e6;
}

/* TABLE */
function addTokenRow(item,balanceText){
const tr=document.createElement("tr");
const values=[
item.network,
item.symbol,
balanceText,
item.price===null?"Unavailable":money(item.price),
item.value===null?"Unavailable":money(item.value)
];
values.forEach((value,i)=>{
const td=document.createElement("td");
td.textContent=value;
if(i===1)td.className="tokenname";
if(i===4&&item.value!==null)td.className="tokenvalue";
tr.appendChild(td);
});
tokenRows.appendChild(tr);
}
function renderTokenRows(items){
tokenRows.innerHTML="";
let count=0;
items.forEach(item=>{
let display;
if(item.balance===null){
display=item.rawBalance!==undefined
?item.rawBalance+" raw units (metadata unavailable)"
:"Unavailable";
}else{
display=amount(item.balance);
if(item.balance>0)count++;
}
addTokenRow(item,display);
});
if(!items.length){
tokenRows.innerHTML='<tr><td colspan="5" class="empty">No token results.</td></tr>';
}
return count;
}

/* MAIN ANALYSIS */
async function scanWallet(){
if(running)return;
const address=document.getElementById("address").value.trim();
const isEvm=/^0x[a-fA-F0-9]{40}$/.test(address);
const isSui=/^0x[a-fA-F0-9]{64}$/.test(address);
const isTron=/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(address);

if(!isEvm&&!isSui&&!isTron){
statusBox.textContent="Address format not recognized. Check the address.";
return;
}

const type=isEvm?"evm":isSui?"sui":"tron";
const applicable=type==="evm"?5:1;

running=true;
scanBtn.disabled=true;
scanBtn.textContent="ANALYZING...";
statusBox.textContent="Analyzing "+shortAddress(address)+"...";
document.getElementById("summarySection").classList.remove("hidden");
document.getElementById("totalValue").textContent="Calculating...";
document.getElementById("totalNote").textContent="Reading public blockchain data";
document.getElementById("networkCount").textContent="0 / "+applicable;
document.getElementById("networkNote").textContent="Applicable network responses";
document.getElementById("tokenCount").textContent="0";
tokenRows.innerHTML='<tr><td colspan="5" class="empty">Reading token balances...</td></tr>';
document.getElementById("tokenNote").textContent="Scanning supported assets...";
resetNetworks(type);

let totalValue=0;
let knownValue=true;
let successfulNetworks=0;
let allTokens=[];
let notes=[];

try{
if(type==="evm"){
const jobs=networks.map(async(net,index)=>{
try{
const result=await analyzeEvmNetwork(net,address);
successfulNetworks++;
setNetwork(
index,
amount(result.native)+" "+net.symbol,
result.nativePrice
?"Native value: "+money(result.nativeValue)
:"Native balance received; price unavailable",
"good"
);
if(result.nativePrice){
totalValue+=result.nativeValue;
}else if(result.native>0){
knownValue=false;
}
result.tokens.forEach(token=>{
allTokens.push(token);
if(token.balance!==null&&token.balance>0){
if(token.value!==null)totalValue+=token.value;
else knownValue=false;
}
});
}catch(error){
setNetwork(index,"Unavailable",error.message||"RPC request failed","bad");
}
});
await Promise.all(jobs);
}

if(type==="sui"){
try{
statusBox.textContent="Reading all SUI token balances...";
const result=await scanSui(address);
successfulNetworks++;
setNetwork(
5,
amount(result.suiBalance)+" SUI",
"SUI GraphQL: "+result.tokens.length+" coin types discovered",
"good"
);
allTokens=allTokens.concat(result.tokens);
if(result.tokens.some(t=>t.balance===null)){
knownValue=false;
notes.push("Some SUI token metadata is unavailable.");
}
if(result.tokens.some(t=>t.balance>0)){
knownValue=false;
notes.push("SUI token prices are not yet available; portfolio value is incomplete.");
}
if(result.partial){
notes.push("SUI scan reached the 150-token page limit; additional balances may remain.");
}
}catch(e){
setNetwork(5,"Unavailable","SUI GraphQL error: "+e.message,"bad");
notes.push("SUI scan failed.");
}
}

if(type==="tron"){
try{
const bal=await scanTron(address);
successfulNetworks++;
setNetwork(6,amount(bal)+" TRX","TRON mainnet response received","good");
if(bal>0){
knownValue=false;
notes.push("TRX price is unavailable; portfolio value is incomplete.");
}
}catch(e){
setNetwork(6,"Unavailable",e.message||"TRON API connection failed","bad");
}
}

const count=renderTokenRows(allTokens);
document.getElementById("totalValue").textContent=
knownValue?money(totalValue):"Incomplete";
document.getElementById("totalNote").textContent=
knownValue
?"Estimated value of supported assets"
:"Some asset prices or balances are unavailable";
document.getElementById("networkCount").textContent=
successfulNetworks+" / "+applicable;
document.getElementById("tokenCount").textContent=count;
document.getElementById("lastUpdated").textContent=
"Last update: "+new Date().toLocaleString();

statusBox.textContent=
"Analysis complete for "+shortAddress(address)+
". Applicable networks responding: "+successfulNetworks+"/"+applicable+
". Token entries: "+allTokens.length+".";
if(notes.length)statusBox.textContent+=" "+notes.join(" ");

document.getElementById("tokenNote").textContent=
type==="sui"
?"SUI fungible coin balances discovered through GraphQL. Prices are not included. NFT and transaction history scanning are not included."
:type==="tron"
?"TRON native balance checked. TRC-20 token discovery and token prices are not yet included. NFT and transaction history scanning are not included."
:"EVM selected token contracts are checked across five networks. NFT and transaction history scanning are not included.";

}catch(error){
statusBox.textContent="Analysis error: "+error.message;
}finally{
running=false;
scanBtn.disabled=false;
scanBtn.textContent="ANALYZE WALLET";
}
}

document.getElementById("scanBtn")?.addEventListener("click", scanWallet);
