"use strict";
const NETWORKS={
 ethereum:{name:"Ethereum Mainnet",chainId:"0x1",a:{name:"PublicNode",url:"https://ethereum-rpc.publicnode.com"},b:{name:"Cloudflare Ethereum Gateway",url:"https://cloudflare-eth.com"}},
 base:{name:"Base Mainnet",chainId:"0x2105",a:{name:"PublicNode",url:"https://base-rpc.publicnode.com"},b:{name:"Base Official RPC",url:"https://mainnet.base.org"}},
 arbitrum:{name:"Arbitrum One",chainId:"0xa4b1",a:{name:"PublicNode",url:"https://arbitrum-one-rpc.publicnode.com"},b:{name:"Arbitrum Official RPC",url:"https://arb1.arbitrum.io/rpc"}}
};
const $=id=>document.getElementById(id);
let busy=false;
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
