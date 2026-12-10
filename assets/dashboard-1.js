"use strict";
const networks=[
{name:"Ethereum",type:"EVM Mainnet",kind:"evm",url:"https://ethereum-rpc.publicnode.com"},
{name:"BNB Smart Chain",type:"EVM Mainnet",kind:"evm",url:"https://bsc-rpc.publicnode.com"},
{name:"Polygon",type:"EVM Mainnet",kind:"evm",url:"https://polygon-bor-rpc.publicnode.com"},
{name:"Base",type:"EVM Mainnet",kind:"evm",url:"https://base-rpc.publicnode.com"},
{name:"Arbitrum One",type:"EVM Mainnet",kind:"evm",url:"https://arbitrum-one-rpc.publicnode.com"},
{name:"SUI",type:"SUI Mainnet",kind:"sui",url:"https://graphql.mainnet.sui.io/graphql"},
{name:"TRON",type:"TRON Mainnet",kind:"tron",url:"https://api.trongrid.io/wallet/getnowblock"}
];
const root=document.getElementById("networks");
const refreshButton=document.getElementById("refresh");
let scanning=false;
function makeCards(){
root.replaceChildren();
networks.forEach((network,index)=>{
const card=document.createElement("article");
card.className="network";
card.innerHTML='<div class="network-top"><h3></h3><span class="state" id="state'+index+'">BEKLENİYOR</span></div><div class="network-type"></div><div class="network-data"><span>Son blok / checkpoint</span><strong id="block'+index+'">—</strong></div><div class="network-data"><span>Yanıt süresi</span><strong id="time'+index+'">—</strong></div>';
card.querySelector("h3").textContent=network.name;
card.querySelector(".network-type").textContent=network.type;
root.appendChild(card);
});
}
async function requestJSON(url,options,timeoutMs=9000){
const controller=new AbortController();
const timer=setTimeout(()=>controller.abort(),timeoutMs);
try{
const response=await fetch(url,{...options,signal:controller.signal});
if(!response.ok)throw new Error("HTTP "+response.status);
return await response.json();
}finally{clearTimeout(timer);}
}
async function checkNetwork(network){
const started=performance.now();
try{
let block;
if(network.kind==="evm"){
const data=await requestJSON(network.url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"eth_blockNumber",params:[]})});
if(data.error||typeof data.result!=="string")throw new Error("RPC yanıtı geçersiz");
block=BigInt(data.result).toLocaleString("tr-TR");
}else if(network.kind==="sui"){
const data=await requestJSON(network.url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query:"{ checkpoint { sequenceNumber } }"})});
if(data.errors||!data.data?.checkpoint?.sequenceNumber)throw new Error("SUI yanıtı geçersiz");
block=Number(data.data.checkpoint.sequenceNumber).toLocaleString("tr-TR");
}else{
const data=await requestJSON(network.url,{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"});
const number=data.block_header?.raw_data?.number;
if(!Number.isFinite(Number(number)))throw new Error("TRON yanıtı geçersiz");
block=Number(number).toLocaleString("tr-TR");
}
return {online:true,block,time:Math.round(performance.now()-started)};
}catch(error){return {online:false,block:"Veri alınamadı",time:null};}
}
function renderResult(index,result){
const state=document.getElementById("state"+index);
state.textContent=result.online?"ERİŞİLEBİLİR":"YANIT YOK";
state.className="state "+(result.online?"online":"offline");
document.getElementById("block"+index).textContent=result.block;
document.getElementById("time"+index).textContent=result.time===null?"—":result.time+" ms";
}
async function scanAll(){
if(scanning)return;
scanning=true;
refreshButton.disabled=true;
refreshButton.textContent="Kontrol ediliyor…";
document.getElementById("status").textContent="Yedi ağın herkese açık RPC/API uç noktaları kontrol ediliyor…";
try{
const results=await Promise.all(networks.map(checkNetwork));
results.forEach(renderResult);
const online=results.filter(item=>item.online);
const average=online.length?Math.round(online.reduce((sum,item)=>sum+item.time,0)/online.length):null;
const onlineEl=document.getElementById("onlineCount");
onlineEl.textContent=online.length+" / "+networks.length;
onlineEl.className=online.length===networks.length?"good":online.length===0?"warn":"";
document.getElementById("averageTime").textContent=average===null?"—":average+" ms";
document.getElementById("lastCheck").textContent=new Date().toLocaleTimeString("tr-TR");
document.getElementById("status").textContent=online.length+" ağ yanıt verdi; "+(networks.length-online.length)+" ağdan yanıt alınamadı.";
}catch(error){
document.getElementById("status").textContent="Kontrol tamamlanamadı. Biraz sonra yeniden deneyin.";
}finally{
scanning=false;
refreshButton.disabled=false;
refreshButton.textContent="Ağları yenile";
}
}
makeCards();
scanAll();
