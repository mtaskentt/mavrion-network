async function checkNetwork(network){
const started=performance.now();
const controller=new AbortController();
const timeout=setTimeout(()=>controller.abort(),15000);
try{
const response=await fetch("/api/v1/core/status?network="+encodeURIComponent(network.key),{
method:"GET",
headers:{"Accept":"application/json"},
credentials:"same-origin",
cache:"no-store",
signal:controller.signal
});
const payload=await response.json();
if(!response.ok||!payload.network)throw new Error("CORE API unavailable");
const result=payload.network;
return {
online:result.status==="RESPONDED",
block:result.latestBlock===null?"Unavailable":Number(result.latestBlock).toLocaleString("en-US"),
time:result.responseTimeMs===null?"—":result.responseTimeMs
};
}catch(error){
return {online:false,block:"Unavailable",time:"—"};
}finally{
clearTimeout(timeout);
}
}
