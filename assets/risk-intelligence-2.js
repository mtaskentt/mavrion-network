function signalResult(value,risky){
 if(value===undefined || value===null || value==="") return null;
 return String(value)===risky;
}
function renderSignal(label,value,risky){
 const result=signalResult(value,risky);
 if(result===null){
  return {risk:null,html:`<div class="signal"><span>${esc(label)}</span><strong class="muted">Not reported</strong></div>`};
 }
 return {
  risk:result,
  html:`<div class="signal"><span>${esc(label)}</span><strong class="${result?"danger":"safe"}">${result?"Risk signal":"No risk signal reported"}</strong></div>`
 };
}
function validOwner(value){
 return typeof value==="string" && validAddress(value);
}
function safeMarketPairUrl(value){
 try{
  const parsed=new URL(value);
  if(parsed.protocol!=="https:" ||
     !(parsed.hostname==="dexscreener.com" || parsed.hostname.endsWith(".dexscreener.com"))){
   return null;
  }
  return parsed.href;
 }catch(error){
  return null;
 }
}
async function analyzeToken(){
 const address=$("address").value.trim();
 const option=$("chain").selectedOptions[0];
 const chain=$("chain").value;
 const dex=option.dataset.dex;
 const explorer=option.dataset.explorer;

 if(!validAddress(address)){
  setStatus("Enter a valid EVM contract address.");
  return;
 }

 $("analyze").disabled=true;
 $("analyze").textContent="ANALYZING...";
 setStatus("Fetching security and market data...");

 ["results","securityPanel","proxyPanel","distributionPanel","marketPanel"].forEach(hide);

 try{
  const securityUrl=`https://api.gopluslabs.io/api/v1/token_security/${chain}?contract_addresses=${address}`;
  const marketUrl=`https://api.dexscreener.com/token-pairs/v1/${dex}/${address}`;

  const fetchJSONWithTimeout=async(url,timeoutMs=12000)=>{
   const controller=new AbortController();
   const timer=setTimeout(()=>controller.abort(),timeoutMs);
   try{
    const response=await fetch(url,{signal:controller.signal});
    if(!response.ok) throw Error("Provider returned HTTP "+response.status);
    return await response.json();
   }catch(error){
    if(error.name==="AbortError") throw Error("Provider request timed out");
    throw error;
   }finally{
    clearTimeout(timer);
   }
  };
  const responses=await Promise.allSettled([
   fetchJSONWithTimeout(securityUrl),
   fetchJSONWithTimeout(marketUrl)
  ]);

  const securityData=responses[0].status==="fulfilled"?responses[0].value:null;
  const pairs=responses[1].status==="fulfilled"?responses[1].value:null;
  const security=getSecurityObject(securityData,address);
  const pair=getBestPair(pairs,address);

  let known=0;
  let riskWeight=0;
  let knownWeight=0;
  let signalHTML="";

  SECURITY_FIELDS.forEach(([key,label,weight,risky])=>{
   const item=renderSignal(label,security?.[key],risky);
   signalHTML+=item.html;
   if(item.risk!==null){
    known++;
    knownWeight+=weight;
    if(item.risk) riskWeight+=weight;
   }
  });

  ["buy_tax","sell_tax"].forEach(key=>{
   const value=security?.[key];
   let risk=null;
   if(value!==undefined && value!==null && value!==""){
    const n=Number(value);
    if(Number.isFinite(n)){
     risk=n>0.05;
     known++;
     knownWeight+=5;
     if(risk) riskWeight+=5;
    }
   }
   const label=key==="buy_tax"?"Buy tax":"Sell tax";
   signalHTML+=`<div class="signal"><span>${label}</span><strong class="${risk===null?"muted":risk?"warn":"safe"}">${risk===null?"Not reported":formatNumber(Number(value)*100)+"%"}</strong></div>`;
  });

  const coverage=Math.round(known/14*100);
  const enoughData=known>=MIN_COVERAGE;
  const score=enoughData && knownWeight>0
   ?Math.round(100-(riskWeight/knownWeight*100))
   :null;

  $("score").textContent=score===null?"—":score;
  $("scoreUnit").textContent=score===null?"":" /100";

  $("riskLabel").textContent=score===null
   ?"Insufficient data"
   :score>=80?"Lower reported risk"
   :score>=50?"Moderate reported risk"
   :"Higher reported risk";

  $("coverage").textContent=`Data coverage: ${known}/14 fields (${coverage}%)`;
  $("scoreNote").textContent=score===null
   ?"A reliable score cannot be calculated. More security data is required."
   :"This score uses reported fields only. It is not an audit or safety guarantee.";

  $("signals").innerHTML=signalHTML;
  show("results");
  show("securityPanel");

  const baseMatch=pair?.baseToken?.address?.toLowerCase()===address.toLowerCase();
  const quoteMatch=pair?.quoteToken?.address?.toLowerCase()===address.toLowerCase();

  $("tokenName").textContent=baseMatch
   ?pair.baseToken.name||pair.baseToken.symbol||"Unknown"
   :quoteMatch
    ?pair.quoteToken.name||pair.quoteToken.symbol||"Unknown"
    :"Not reported";

  $("price").textContent=baseMatch&&pair?.priceUsd
   ?"$"+formatNumber(pair.priceUsd)
   :"Not reported";

  $("liquidity").textContent=pair?.liquidity?.usd
   ?"$"+formatNumber(pair.liquidity.usd)
   :"Not reported";

  $("volume").textContent=pair?.volume?.h24
   ?"$"+formatNumber(pair.volume.h24)
   :"Not reported";

  const buys=Number(pair?.txns?.h24?.buys);
  const sells=Number(pair?.txns?.h24?.sells);
  $("transactions").textContent=Number.isFinite(buys+sells)
   ?(buys+sells).toLocaleString("en-US")
   :"Not reported";

  $("holders").textContent=security?.holder_count??"Not reported";

  const owner=security?.owner_address;
  const creator=security?.creator_address;
  const implementation=security?.implementation_address;

  let proxyHTML="";
  proxyHTML+=`<div class="signal"><span>Proxy status</span><strong>${security?.is_proxy==="1"?"Reported as proxy":security?.is_proxy==="0"?"Not reported as proxy":"Not reported"}</strong></div>`;
  proxyHTML+=`<div class="signal"><span>Source verification</span><strong>${security?.is_open_source==="1"?"Reported open source":security?.is_open_source==="0"?"Not verified":"Not reported"}</strong></div>`;

  proxyHTML+=`<div class="signal"><span>Owner address</span><strong>${validOwner(owner)?`<a target="_blank" rel="noopener" href="${explorerLink(explorer,owner)}">${esc(shortAddress(owner))}</a>`:"Not reported"}</strong></div>`;

  proxyHTML+=`<div class="signal"><span>Creator address</span><strong>${validOwner(creator)?`<a target="_blank" rel="noopener" href="${explorerLink(explorer,creator)}">${esc(shortAddress(creator))}</a>`:"Not reported"}</strong></div>`;

  proxyHTML+=`<div class="signal"><span>Implementation address</span><strong>${validOwner(implementation)?`<a target="_blank" rel="noopener" href="${explorerLink(explorer,implementation)}">${esc(shortAddress(implementation))}</a>`:"Not reported"}</strong></div>`;

  proxyHTML+=`<div class="signal"><span>Contract explorer</span><strong><a target="_blank" rel="noopener" href="${explorerLink(explorer,address)}">Open contract</a></strong></div>`;

  $("proxyInfo").innerHTML=proxyHTML;
  show("proxyPanel");

  $("distributionInfo").innerHTML=
   `<div class="signal"><span>Reported holder count</span><strong>${esc(security?.holder_count??"Not reported")}</strong></div>
    <div class="signal"><span>Top holder concentration</span><strong class="muted">Not reported</strong></div>
    <div class="signal"><span>Distribution verification</span><strong class="muted">Holder breakdown unavailable</strong></div>`;

  show("distributionPanel");

  const marketPairUrl=pair?safeMarketPairUrl(pair.url):null;
  $("marketInfo").innerHTML=pair
   ?`<div class="signal"><span>Trading pair</span><strong>${esc(pair.baseToken?.symbol||"?")} / ${esc(pair.quoteToken?.symbol||"?")}</strong></div>
     <div class="signal"><span>DEX</span><strong>${esc(pair.dexId||"Not reported")}</strong></div>
     <div class="signal"><span>Market pair</span><strong>${marketPairUrl?`<a target="_blank" rel="noopener noreferrer" href="${esc(marketPairUrl)}">Open market pair</a>`:"Link unavailable"}</strong></div>`
   :`<div class="signal"><span>Market data</span><strong class="muted">Not reported</strong></div>`;

  show("marketPanel");

  if(!security&&!pair){
   setStatus("No provider data returned. Check the address or try again later.");
  }else{
   setStatus("Analysis completed. Review missing fields before drawing conclusions.");
  }

 }catch(error){
  setStatus("Analysis failed: "+error.message);
 }finally{
  $("analyze").disabled=false;
  $("analyze").textContent="ANALYZE TOKEN";
 }
}

$("analyze").addEventListener("click",analyzeToken);
$("address").addEventListener("keydown",event=>{
 if(event.key==="Enter") analyzeToken();
});
