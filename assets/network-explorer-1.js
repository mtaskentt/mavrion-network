const networks=[
{
name:"Ethereum",
type:"EVM MAINNET",
url:"https://ethereum-rpc.publicnode.com",
kind:"evm"
},
{
name:"BNB Smart Chain",
type:"EVM MAINNET",
url:"https://bsc-rpc.publicnode.com",
kind:"evm"
},
{
name:"Polygon",
type:"EVM MAINNET",
url:"https://polygon-bor-rpc.publicnode.com",
kind:"evm"
},
{
name:"Base",
type:"EVM MAINNET",
url:"https://base-rpc.publicnode.com",
kind:"evm"
},
{
name:"Arbitrum One",
type:"EVM MAINNET",
url:"https://arbitrum-one-rpc.publicnode.com",
kind:"evm"
},
{
name:"SUI",
type:"SUI MAINNET",
url:"https://graphql.mainnet.sui.io/graphql",
kind:"sui"
},
{
name:"TRON",
type:"TRON MAINNET",
url:"https://api.trongrid.io/wallet/getnowblock",
kind:"tron"
}
];

const root=document.getElementById("networks");

function buildCards(){
root.innerHTML="";
networks.forEach((n,i)=>{
const card=document.createElement("article");
card.className="card";
card.innerHTML=`
<h2>${n.name}</h2>
<div class="type">${n.type}</div>
<span class="pill" id="state${i}">WAITING</span>
<div class="metric">
<span>Latest block</span>
<strong id="block${i}">—</strong>
</div>
<div class="metric">
<span>Response time</span>
<strong id="time${i}">—</strong>
</div>`;
root.appendChild(card);
});
}
buildCards();
