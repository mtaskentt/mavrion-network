const $ = id => document.getElementById(id);

const SECURITY_FIELDS = [
["is_honeypot","Honeypot",25,"1"],
["is_open_source","Open source",10,"0"],
["is_proxy","Proxy contract",5,"1"],
["is_mintable","Mintable",10,"1"],
["hidden_owner","Hidden owner",10,"1"],
["can_take_back_ownership","Ownership recovery",10,"1"],
["is_blacklisted","Blacklist function",8,"1"],
["transfer_pausable","Transfer pausable",5,"1"],
["cannot_sell_all","Cannot sell all",7,"1"],
["owner_change_balance","Owner can change balances",10,"1"],
["selfdestruct","Self-destruct function",10,"1"],
["external_call","External call risk signal",5,"1"]
];

const MIN_COVERAGE = 10;

function esc(value){
 return String(value ?? "").replace(/[&<>"']/g,c=>({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
 }[c]));
}
function validAddress(value){
 return /^0x[a-fA-F0-9]{40}$/.test(value);
}
function shortAddress(value){
 return value ? value.slice(0,6)+"..."+value.slice(-4) : "Not reported";
}
function formatNumber(value){
 const n=Number(value);
 return Number.isFinite(n)
  ? n.toLocaleString("en-US",{maximumFractionDigits:4})
  : "Not reported";
}
function setStatus(message){
 $("status").textContent=message;
}
function show(id){
 $(id).classList.remove("hidden");
}
function hide(id){
 $(id).classList.add("hidden");
}
function explorerLink(base,address){
 return base+"/address/"+encodeURIComponent(address);
}
function getSecurityObject(data,address){
 if(!data || typeof data!=="object") return null;
 const key=Object.keys(data).find(k=>k.toLowerCase()===address.toLowerCase());
 if(key && data[key] && typeof data[key]==="object") return data[key];
 if(data.result && typeof data.result==="object"){
  const nested=Object.keys(data.result).find(k=>k.toLowerCase()===address.toLowerCase());
  if(nested) return data.result[nested];
 }
 return null;
}
function getBestPair(pairs,address){
 if(!Array.isArray(pairs)) return null;
 const matching=pairs.filter(p=>{
  const b=p.baseToken?.address?.toLowerCase();
  const q=p.quoteToken?.address?.toLowerCase();
  return b===address.toLowerCase() || q===address.toLowerCase();
 });
 matching.sort((a,b)=>
  (Number(b.liquidity?.usd)||0)-(Number(a.liquidity?.usd)||0)
 );
 return matching[0]||null;
}
