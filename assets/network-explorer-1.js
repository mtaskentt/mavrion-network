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
root.replaceChildren();
networks.forEach((n,i)=>{
const card=document.createElement("article");
card.className="card";
const title=document.createElement("h2");
title.textContent=n.name;
const type=document.createElement("div");
type.className="type";
type.textContent=n.type;
const state=document.createElement("span");
state.className="pill";
state.id="state"+i;
state.textContent="WAITING";
const blockRow=document.createElement("div");
blockRow.className="metric";
const blockLabel=document.createElement("span");
blockLabel.textContent="Latest block";
const block=document.createElement("strong");
block.id="block"+i;
block.textContent="—";
blockRow.append(blockLabel,block);
const timeRow=document.createElement("div");
timeRow.className="metric";
const timeLabel=document.createElement("span");
timeLabel.textContent="Response time";
const time=document.createElement("strong");
time.id="time"+i;
time.textContent="—";
timeRow.append(timeLabel,time);
card.append(title,type,state,blockRow,timeRow);
if(["ethereum","base","arbitrum"].includes(n.key)){
const comparison=document.createElement("div");
comparison.className="source-comparison";
comparison.id="sources"+i;
comparison.setAttribute("aria-live","polite");
comparison.textContent="İki kaynak karşılaştırması bekleniyor...";
card.appendChild(comparison);
}
root.appendChild(card);
});
}
buildCards();
