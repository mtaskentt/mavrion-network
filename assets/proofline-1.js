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
 const network=NETWORKS[$("network").value];
 $("providerAName").textContent=network.a.name;$("providerBName").textContent=network.b.name;
 setVerdict("","Collecting evidence","Querying both public providers. This can take several seconds.",null,null,null);
 $("status").textContent="Checking chain identity and latest block heights…";
 try{
  const outcomes=await Promise.allSettled([inspectProvider(network.a,network.chainId),inspectProvider(network.b,network.chainId)]);
  const a=outcomes[0].status==="fulfilled"?outcomes[0].value:null;
  const b=outcomes[1].status==="fulfilled"?outcomes[1].value:null;
  if(a)setProvider("providerA",a,null,"RESPONDED");else setProvider("providerA",network.a,null,"FAILED");
  if(b)setProvider("providerB",b,null,"RESPONDED");else setProvider("providerB",network.b,null,"FAILED");
  if(!a||!b){
   const reasons=outcomes.map((x,i)=>x.status==="rejected"?(i===0?network.a.name:network.b.name)+": "+x.reason.message:null).filter(Boolean).join(" · ");
   setVerdict("warn","INCOMPLETE EVIDENCE","At least one provider did not return a valid response. "+reasons,null,null,"Not comparable");
   $("status").textContent="Provider comparison incomplete. Retry later or inspect the provider status.";
   return;
  }
  const shared=a.block<b.block?a.block:b.block;
  const diff=a.block>b.block?a.block-b.block:b.block-a.block;
  const hashes=await Promise.allSettled([readHash(network.a,shared),readHash(network.b,shared)]);
  if(hashes[0].status==="rejected"||hashes[1].status==="rejected"){
   setProvider("providerA",a,null,hashes[0].status==="fulfilled"?"RESPONDED":"FAILED");
   setProvider("providerB",b,null,hashes[1].status==="fulfilled"?"RESPONDED":"FAILED");
   setVerdict("warn","INCOMPLETE EVIDENCE","Both providers returned chain identity and height, but the shared-height block hash could not be read from both endpoints.",shared.toString(),diff.toString(),"Not verified");
   $("status").textContent="Shared block comparison could not be completed.";
   return;
  }
  const hashA=hashes[0].value.hash,hashB=hashes[1].value.hash;
  setProvider("providerA",{...a,ms:a.ms+hashes[0].value.ms},hashA,"RESPONDED");
  setProvider("providerB",{...b,ms:b.ms+hashes[1].value.ms},hashB,"RESPONDED");
  if(hashA===hashB&&diff<=3n){
   setVerdict("good","PROVIDER AGREEMENT","Both providers returned the same block hash at the shared height and their latest heights are close. This is a point-in-time consistency check, not a security guarantee.",shared.toString(),diff.toString(),"MATCH");
   $("status").textContent="Verification completed. Evidence is shown below.";
  }else if(hashA===hashB){
   setVerdict("warn","AGREEMENT WITH HEIGHT GAP","The shared-height hash matches, but the latest provider heights differ materially. One endpoint may be lagging; inspect the height difference before relying on fresh data.",shared.toString(),diff.toString(),"MATCH AT SHARED HEIGHT");
   $("status").textContent="Provider data matches at a shared height, but a freshness gap was detected.";
  }else{
   setVerdict("bad","PROVIDER DISAGREEMENT","The providers returned different block hashes for the same block height. Treat this result as unresolved until independently investigated.",shared.toString(),diff.toString(),"MISMATCH");
   $("status").textContent="Warning: provider disagreement detected. Do not infer the cause from this check alone.";
  }
  const outcome=hashA===hashB?(diff<=3n?"AGREEMENT":"AGREEMENT_WITH_HEIGHT_GAP"):"DISAGREEMENT";
  await createEvidenceReceipt({
   networkKey:$("network").value,
   networkName:network.name,
   expectedChainId:network.chainId,
   sharedBlockHeight:shared.toString(),
   latestHeightDifference:diff.toString(),
   outcome,
   providers:[
    {name:a.name,url:a.url,chainId:a.chainId,latestBlock:a.block.toString(),responseTimeMs:a.ms+hashes[0].value.ms,sharedBlockHash:hashA},
    {name:b.name,url:b.url,chainId:b.chainId,latestBlock:b.block.toString(),responseTimeMs:b.ms+hashes[1].value.ms,sharedBlockHash:hashB}
   ]
  });
 }catch(error){
  setVerdict("warn","VERIFICATION ERROR",error.message,null,null,"Not verified");
  $("status").textContent="Verification failed. No safety conclusion can be drawn.";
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
