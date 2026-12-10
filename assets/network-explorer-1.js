const networks=[
{key:"ethereum",name:"Ethereum",type:"EVM MAINNET"},
{key:"bsc",name:"BNB Smart Chain",type:"EVM MAINNET"},
{key:"polygon",name:"Polygon",type:"EVM MAINNET"},
{key:"base",name:"Base",type:"EVM MAINNET"},
{key:"arbitrum",name:"Arbitrum One",type:"EVM MAINNET"},
{key:"sui",name:"SUI",type:"SUI MAINNET"},
{key:"tron",name:"TRON",type:"TRON MAINNET"}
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
