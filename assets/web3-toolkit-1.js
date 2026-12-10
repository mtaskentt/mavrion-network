const chains=[
{id:'eth',name:'Ethereum',url:'https://ethereum-rpc.publicnode.com',symbol:'ETH'},
{id:'bnb',name:'BNB Smart Chain',url:'https://bsc-rpc.publicnode.com',symbol:'BNB'},
{id:'polygon',name:'Polygon',url:'https://polygon-bor-rpc.publicnode.com',symbol:'POL'},
{id:'base',name:'Base',url:'https://mainnet.base.org',symbol:'ETH'},
{id:'arbitrum',name:'Arbitrum One',url:'https://arb1.arbitrum.io/rpc',symbol:'ETH'}
];

const SUI_GRAPHQL='https://graphql.mainnet.sui.io/graphql';
const TRON_API='https://api.trongrid.io';

async function fetchJSON(url,options={},timeout=15000){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),timeout);
 try{
  const response=await fetch(url,{...options,signal:controller.signal});
  if(!response.ok)throw new Error('HTTP '+response.status);
  return await response.json();
 }finally{
  clearTimeout(timer);
 }
}

async function rpc(url,method,params=[]){
 const data=await fetchJSON(url,{
  method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})
 });
 if(data.error)throw new Error(data.error.message||'RPC error');
 return data.result;
}

async function suiQuery(query){
 const data=await fetchJSON(SUI_GRAPHQL,{
  method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({query})
 });
 if(data.errors?.length)throw new Error(data.errors[0].message||'SUI GraphQL error');
 if(!data.data)throw new Error('SUI GraphQL returned no data');
 return data.data;
}

function formatSuiBalance(raw){
 const units=BigInt(raw);
 const base=1000000000n;
 const whole=units/base;
 const fraction=(units%base).toString().padStart(9,'0').replace(/0+$/,'');
 return whole.toString()+(fraction?'.'+fraction:'')+' SUI';
}

function setCard(id,value,status,ok=true,extra=''){
 const el=document.getElementById(id);
 el.querySelector('.value').textContent=value;
 const statusEl=el.querySelector('.status');statusEl.replaceChildren();const dot=document.createElement('i');dot.className='dot '+(ok?'ok':'err');statusEl.append(dot,document.createTextNode(String(status??'')));
 const x=document.getElementById(id+'Extra');
 if(x&&extra)x.textContent=extra;
}

function showResult(id,message){
 document.getElementById(id).textContent=message;
}

function addResult(id,label,value){
 const out=document.getElementById(id);
 const row=document.createElement('div');
 row.textContent=label+': '+value;
 out.appendChild(row);
}

async function loadEvm(chain){
 try{
  const hex=await rpc(chain.url,'eth_blockNumber');
  setCard(chain.id,BigInt(hex).toLocaleString('en-US'),'Bağlandı · son blok',true);
 }catch(error){
  setCard(chain.id,'Bağlantı yok','RPC yanıt vermedi',false);
 }
}

async function loadSui(){
 try{
  const data=await suiQuery('{ checkpoint { sequenceNumber } }');
  const checkpoint=data.checkpoint?.sequenceNumber;
  if(checkpoint===undefined||checkpoint===null)throw new Error('Checkpoint unavailable');
  setCard('sui',BigInt(checkpoint).toLocaleString('en-US'),'Bağlandı · checkpoint',true,'SUI Mainnet · GraphQL');
 }catch(error){
  setCard('sui','Bağlantı yok','SUI GraphQL verisi alınamadı',false);
 }
}

async function loadTron(){
 try{
  const data=await fetchJSON(TRON_API+'/wallet/getnowblock',{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:'{}'
  });
  const number=data.block_header?.raw_data?.number;
  if(number===undefined)throw new Error('Blok bilgisi yok');
  setCard('tron',Number(number).toLocaleString('en-US'),'Bağlandı · son blok',true);
 }catch(error){
  setCard('tron','Bağlantı yok','TRON verisi alınamadı',false);
 }
}

async function refresh(){
 const button=document.getElementById('refresh');
 button.disabled=true;
 button.textContent='Ağlar kontrol ediliyor…';
 await Promise.all([
  ...chains.map(loadEvm),
  loadSui(),
  loadTron()
 ]);
 button.disabled=false;
 button.textContent='Ağ verilerini yenile';
}

document.getElementById('refresh').addEventListener('click',refresh);

document.getElementById('connect').addEventListener('click',async()=>{
 const out=document.getElementById('evmResult');
 if(!window.ethereum){
  showResult('evmResult','Bu tarayıcıda uyumlu EVM cüzdanı bulunamadı. MetaMask veya Trust Wallet tarayıcısını deneyebilirsiniz.');
  return;
 }
 try{
  const accounts=await window.ethereum.request({method:'eth_requestAccounts'});
  document.getElementById('evmAddress').value=accounts[0]||'';
  showResult('evmResult','Cüzdan adresi alındı. Bakiyeleri görmek için sorgulama düğmesine basın.');
 }catch(error){
  showResult('evmResult','Cüzdan bağlantısı reddedildi veya başarısız oldu.');
 }
});

document.getElementById('evmLookup').addEventListener('click',async()=>{
 const address=document.getElementById('evmAddress').value.trim();
 const out=document.getElementById('evmResult');
 out.textContent='';
 if(!/^0x[a-fA-F0-9]{40}$/.test(address)){
  showResult('evmResult','Geçerli bir 0x EVM adresi girin.');
  return;
 }
 showResult('evmResult','EVM bakiyeleri sorgulanıyor…');
 const rows=await Promise.all(chains.map(async chain=>{
  try{
   const hex=await rpc(chain.url,'eth_getBalance',[address,'latest']);
   const balance=Number(BigInt(hex))/1e18;
   return {name:chain.name,value:balance.toFixed(6)+' '+chain.symbol};
  }catch(error){
   return {name:chain.name,value:'Sorgulanamadı'};
  }
 }));
 out.textContent='';
 rows.forEach(row=>addResult('evmResult',row.name,row.value));
});

document.getElementById('suiLookup').addEventListener('click',async()=>{
 const address=document.getElementById('suiAddress').value.trim();
 const out=document.getElementById('suiResult');
 out.textContent='';
 if(!/^0x[a-fA-F0-9]{64}$/.test(address)){
  showResult('suiResult','Geçerli bir SUI adresi girin. Adres 0x ile başlamalı ve 64 hexadecimal karakter içermelidir.');
  return;
 }
 showResult('suiResult','SUI bakiyesi sorgulanıyor…');
 try{
  const data=await suiQuery(`{ address(address: "${address}") { balance(coinType: "0x2::sui::SUI") { totalBalance } } }`);
  const totalBalance=data.address?.balance?.totalBalance;
  if(totalBalance===undefined||totalBalance===null)throw new Error('SUI balance unavailable');
  out.textContent='';
  addResult('suiResult','SUI bakiyesi',formatSuiBalance(totalBalance));
  addResult('suiResult','Veri kaynağı','SUI Mainnet GraphQL');
 }catch(error){
  showResult('suiResult','SUI bakiyesi alınamadı. RPC servisi geçici olarak yanıt vermiyor olabilir.');
 }
});

document.getElementById('tronLookup').addEventListener('click',async()=>{
 const address=document.getElementById('tronAddress').value.trim();
 const out=document.getElementById('tronResult');
 out.textContent='';
 if(!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(address)){
  showResult('tronResult','Geçerli bir TRON ana ağ adresi girin. Adres genellikle T ile başlar ve 34 karakterdir.');
  return;
 }
 showResult('tronResult','TRON bakiyesi sorgulanıyor…');
 try{
  const data=await fetchJSON(TRON_API+'/wallet/getaccount',{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({address:address,visible:true})
  });
  if(!data.address)throw new Error('Hesap bulunamadı');
  const trx=(Number(data.balance||0)/1e6).toFixed(6);
  out.textContent='';
  addResult('tronResult','TRX bakiyesi',trx+' TRX');
  addResult('tronResult','Dondurulmuş kaynak',data.frozen?.length?'Mevcut':'Bilgi yok');
 }catch(error){
  showResult('tronResult','TRON bakiyesi alınamadı. Adresi ve ağ servisini kontrol edin.');
 }
});

refresh();
