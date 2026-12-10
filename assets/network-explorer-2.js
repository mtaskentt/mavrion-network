async function checkNetwork(n){
const controller=new AbortController();
const timeout=setTimeout(()=>controller.abort(),12000);
const start=performance.now();

try{
let response,data,block;

if(n.kind==="evm"){
response=await fetch(n.url,{
method:"POST",
headers:{"Content-Type":"application/json"},
body:JSON.stringify({
jsonrpc:"2.0",
id:1,
method:"eth_blockNumber",
params:[]
}),
signal:controller.signal
});
data=await response.json();
if(!response.ok||data.error||!data.result)
throw Error("RPC unavailable");
block=BigInt(data.result).toLocaleString("en-US");
}

if(n.kind==="sui"){
response=await fetch(n.url,{
method:"POST",
headers:{"Content-Type":"application/json"},
body:JSON.stringify({
query:"{ checkpoint { sequenceNumber } }"
}),
signal:controller.signal
});
data=await response.json();
if(!response.ok||data.errors||!data.data?.checkpoint)
throw Error("SUI unavailable");
block=Number(data.data.checkpoint.sequenceNumber).toLocaleString("en-US");
}

if(n.kind==="tron"){
response=await fetch(n.url,{
method:"POST",
headers:{"Content-Type":"application/json"},
body:"{}",
signal:controller.signal
});
data=await response.json();
if(!response.ok||!data.block_header?.raw_data?.number)
throw Error("TRON unavailable");
block=Number(data.block_header.raw_data.number).toLocaleString("en-US");
}

return{
online:true,
block:block,
time:Math.round(performance.now()-start)
};

}catch(error){
return{
online:false,
block:"Unavailable",
time:"—"
};
}finally{
clearTimeout(timeout);
}
}
