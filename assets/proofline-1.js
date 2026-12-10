"use strict";
const NETWORKS={
 ethereum:{name:"Ethereum Mainnet",chainId:"0x1",a:{name:"PublicNode",url:"https://ethereum-rpc.publicnode.com"},b:{name:"Cloudflare Ethereum Gateway",url:"https://cloudflare-eth.com"}},
 base:{name:"Base Mainnet",chainId:"0x2105",a:{name:"PublicNode",url:"https://base-rpc.publicnode.com"},b:{name:"Base Official RPC",url:"https://mainnet.base.org"}},
 arbitrum:{name:"Arbitrum One",chainId:"0xa4b1",a:{name:"PublicNode",url:"https://arbitrum-one-rpc.publicnode.com"},b:{name:"Arbitrum Official RPC",url:"https://arb1.arbitrum.io/rpc"}}
};
const $=id=>document.getElementById(id);
let busy=false;
let lastEvidence=null;
async function rpc(url,method,params=[],timeoutMs=10000){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),timeoutMs);
 const started=performance.now();
 try{
  const response=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params}),signal:controller.signal});
  if(!response.ok)throw new Error("HTTP "+response.status);
  const body=await response.json();
  if(body.error)throw new Error(body.error.message||"RPC error");
  if(body.result===undefined||body.result===null)throw new Error("Empty RPC result");
  return {result:body.result,ms:Math.round(performance.now()-started)};
 }catch(error){
  if(error.name==="AbortError")throw new Error("Request timed out");
  throw error;
 }finally{clearTimeout(timer);}
}
async function inspectProvider(provider,expectedChainId){
 const identity=await rpc(provider.url,"eth_chainId");
 if(String(identity.result).toLowerCase()!==expectedChainId.toLowerCase())throw new Error("Unexpected chain ID: "+identity.result);
 const latest=await rpc(provider.url,"eth_blockNumber");
 if(!/^0x[0-9a-f]+$/i.test(latest.result))throw new Error("Invalid block number");
 return {name:provider.name,url:provider.url,chainId:identity.result,block:BigInt(latest.result),ms:identity.ms+latest.ms};
}
async function readHash(provider,block){
 const value=await rpc(provider.url,"eth_getBlockByNumber",["0x"+block.toString(16),false]);
 const hash=value.result?.hash;
 if(typeof hash!=="string"||!/^0x[0-9a-f]{64}$/i.test(hash))throw new Error("Invalid block hash");
 return {hash:hash.toLowerCase(),ms:value.ms};
}
function setProvider(prefix,provider,hash,state){
 $(prefix+"Name").textContent=provider?.name||"Provider";
 const pill=$(prefix+"State");pill.textContent=state||"NOT CHECKED";pill.className="pill "+(state==="RESPONDED"?"good":state==="FAILED"?"bad":"");
 $(prefix+"Chain").textContent=provider?.chainId||"—";
 $(prefix+"Block").textContent=provider?.block?.toString()||"—";
 $(prefix+"Time").textContent=provider?.ms!==undefined?provider.ms+" ms":"—";
 $(prefix+"Hash").textContent=hash||"—";
}
function setVerdict(kind,title,summary,shared,diff,agreement){
 const v=$("verdictTitle");v.className="verdict "+kind;v.textContent=title;
 $("summary").textContent=summary;$("sharedBlock").textContent=shared??"—";$("heightDiff").textContent=diff??"—";$("agreement").textContent=agreement??"—";
}
async function verify(){
 if(busy)return;
 busy=true;$("run").disabled=true;$("run").textContent="VERIFYING…";
 const networkKey=$("network").value;
 const network=NETWORKS[networkKey];
 $("providerAName").textContent=network.a.name;$("providerBName").textContent=network.b.name;
 setVerdict("","Collecting evidence","MAVRION API is querying both independent providers.",null,null,null);
 $("status").textContent="Requesting server-side provider comparison…";
 try{
  const response=await fetch("/api/v1/proofline/verify?network="+encodeURIComponent(networkKey),{
   method:"GET",headers:{"Accept":"application/json"},credentials:"same-origin",cache:"no-store"
  });
  const payload=await response.json();
  if(!response.ok)throw new Error(payload.error||"Verification API unavailable (HTTP "+response.status+")");
  const providers=Array.isArray(payload.providers)?payload.providers:[];
  const a=providers[0]||{},b=providers[1]||{};
  const mapProvider=p=>({
   name:p.name,chainId:p.chainId||"—",block:p.latestBlock===null?undefined:p.latestBlock,
   ms:p.responseTimeMs===null?undefined:p.responseTimeMs
  });
  const pa=mapProvider(a),pb=mapProvider(b);
  setProvider("providerA",pa,a.sharedBlockHash,a.status||"FAILED");
  setProvider("providerB",pb,b.sharedBlockHash,b.status||"FAILED");
  const shared=payload.sharedBlockHeight??null;
  const diff=payload.latestHeightDifference??null;
  if(payload.outcome==="AGREEMENT"){
   setVerdict("good","PROVIDER AGREEMENT","Both providers returned the same block hash at the shared height. This is a point-in-time consistency check, not a security guarantee.",shared,diff,"MATCH");
   $("status").textContent="Server-side verification completed.";
  }else if(payload.outcome==="AGREEMENT_WITH_HEIGHT_GAP"){
   setVerdict("warn","AGREEMENT WITH HEIGHT GAP","The shared-height hash matches, but provider freshness differs materially. Inspect the height gap before relying on current data.",shared,diff,"MATCH AT SHARED HEIGHT");
   $("status").textContent="Matching block evidence found, with a provider height gap.";
  }else if(payload.outcome==="DISAGREEMENT"){
   setVerdict("bad","PROVIDER DISAGREEMENT","The providers returned different block hashes for the same height. Treat this as unresolved evidence and investigate independently.",shared,diff,"MISMATCH");
   $("status").textContent="Warning: independent providers disagree.";
  }else{
   setVerdict("warn","INCOMPLETE EVIDENCE","The API could not collect complete evidence from both providers. No safety conclusion can be drawn.",shared,diff,"Not verified");
   $("status").textContent="Provider comparison incomplete. Retry later.";
  }
  if(providers.length===2&&providers.every(p=>typeof p.sharedBlockHash==="string")){
   await createEvidenceReceipt({
    networkKey,networkName:network.name,expectedChainId:network.chainId,
    sharedBlockHeight:String(shared),latestHeightDifference:String(diff),
    outcome:payload.outcome,
    providers:providers.map(p=>({
     name:p.name,url:network[p.name===network.a.name?"a":"b"].url,
     chainId:p.chainId,latestBlock:p.latestBlock,
     responseTimeMs:p.responseTimeMs,sharedBlockHash:p.sharedBlockHash
    }))
   });
  }else{
   $("evidenceStatus").textContent="A complete provider comparison is required before an evidence receipt can be created.";
   $("downloadEvidence").disabled=true;
  }
 }catch(error){
  setVerdict("warn","VERIFICATION ERROR",error.message,null,null,"Not verified");
  $("status").textContent="Server-side verification failed. No safety conclusion can be drawn.";
 }finally{
  busy=false;$("run").disabled=false;$("run").textContent="VERIFY PROVIDERS";
 }
}
$("run").addEventListener("click",verify);
$("network").addEventListener("change",()=>{
 const n=NETWORKS[$("network").value];$("providerAName").textContent=n.a.name;$("providerBName").textContent=n.b.name;
});

async function createEvidenceReceipt(data){
 const receipt={
  schemaVersion:"1.0",
  product:"MAVRION PROOFLINE",
  verification:{
   timestamp:new Date().toISOString(),
   networkKey:data.networkKey,
   networkName:data.networkName,
   expectedChainId:data.expectedChainId,
   sharedBlockHeight:data.sharedBlockHeight,
   latestHeightDifference:data.latestHeightDifference,
   outcome:data.outcome,
   blockHashesMatch:data.providers[0].sharedBlockHash===data.providers[1].sharedBlockHash
  },
  providers:data.providers,
  limitations:[
   "This is a point-in-time comparison of public RPC responses.",
   "Provider agreement is not proof of blockchain, token, smart-contract or provider safety.",
   "A disagreement does not by itself prove an attack; investigate independently."
  ]
 };
 try{
  if(window.crypto?.subtle){
   const bytes=await window.crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(receipt)));
   receipt.evidenceFingerprint="sha256:"+Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
  }else receipt.evidenceFingerprint="unavailable";
 }catch(error){receipt.evidenceFingerprint="unavailable";}
 lastEvidence=receipt;
 $("verifiedAt").textContent=new Date(receipt.verification.timestamp).toLocaleString();
 $("evidenceHash").textContent=receipt.evidenceFingerprint;
 $("evidenceStatus").textContent="Evidence receipt generated. A local copy is available for download.";
 $("downloadEvidence").disabled=false;
 let count=0;
 try{
  const history=JSON.parse(localStorage.getItem("mavrion-proofline-receipts")||"[]");
  const next=[receipt,...(Array.isArray(history)?history:[])].slice(0,10);
  localStorage.setItem("mavrion-proofline-receipts",JSON.stringify(next));
  count=next.length;
 }catch(error){count=0;}
 $("receiptCount").textContent=count?String(count):"Not saved";
}
function downloadEvidence(){
 if(!lastEvidence)return;
 const blob=new Blob([JSON.stringify(lastEvidence,null,2)],{type:"application/json"});
 const url=URL.createObjectURL(blob);
 const link=document.createElement("a");
 link.href=url;
 link.download="mavrion-proofline-"+lastEvidence.verification.networkKey+"-"+lastEvidence.verification.timestamp.replace(/[:.]/g,"-")+".json";
 document.body.appendChild(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$("downloadEvidence").addEventListener("click",downloadEvidence);
