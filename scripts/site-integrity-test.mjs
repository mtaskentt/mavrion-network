
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const retired = ["dashboard","web3-toolkit","token-intelligence","wallet-tools","network-explorer","risk-intelligence","proofline","plans"];
const archived = retired.map(name => "archive/apps/" + name + ".html");
const redirects = fs.readFileSync("_redirects","utf8").split(/\r?\n/);
const html = fs.readFileSync("index.html","utf8");
assert.match(html,/<!doctype html>/i);
assert.match(html,/<html[^>]+lang=["']en["']/i);
assert.match(html,/src=["']\/language\.js["']/i);
assert.match(html,/href=["']\/assets\/language\.css["']/i);
for (const file of archived) assert.ok(fs.existsSync(file),"Archived page missing: "+file);
for (const name of retired) {
  assert.ok(redirects.includes("/"+name+" / 301"),"Route must redirect to homepage: "+name);
  assert.ok(redirects.includes("/"+name+".html / 301"),"HTML route must redirect to homepage: "+name);
  assert.ok(!html.includes('href="/'+name+'"'),"Homepage must not link to retired route: "+name);
}
let assetCount=0,scriptCount=0;
const refs=[...html.matchAll(/(?:src|href)=["']([^"']+)["']/gi)].map(m=>m[1]);
for(const ref of refs){
 if(/^(?:https?:|mailto:|tel:|#|data:|javascript:)/i.test(ref))continue;
 const clean=ref.split(/[?#]/,1)[0].replace(/^\//,"");
 if(!/\.(?:js|css)$/i.test(clean))continue;
 assert.ok(fs.existsSync(clean),"Missing homepage asset "+ref);assetCount++;
 if(/\.js$/i.test(clean)){new vm.Script(fs.readFileSync(clean,"utf8"),{filename:clean});scriptCount++;}
}
const languageSource=fs.readFileSync("language.js","utf8");new vm.Script(languageSource,{filename:"language.js"});
const textNode={nodeType:3,nodeValue:"Network Command Center"},buttons=[],handlers={};
const switcher={attrs:{},append(...items){buttons.push(...items)},setAttribute(k,v){this.attrs[k]=v},addEventListener(_n,cb){this.click=cb},querySelectorAll(){return buttons}};
const body={appendChild(){},querySelectorAll(){return[]}};
const document={readyState:"loading",documentElement:{lang:""},body,addEventListener(n,cb){handlers[n]=cb},createElement(tag){if(tag==="div")return switcher;return{dataset:{},textContent:"",attrs:{},classList:{toggle(){}},setAttribute(k,v){this.attrs[k]=v}}},createTreeWalker(){let seen=false;return{nextNode(){if(seen)return null;seen=true;return textNode}}},querySelectorAll(){return[]},querySelector(){return null},getElementById(){return switcher}};
const storage=new Map(),sandbox={document,NodeFilter:{SHOW_TEXT:4},localStorage:{getItem(k){return storage.get(k)??null},setItem(k,v){storage.set(k,v)}},MutationObserver:class{observe(){}}};
vm.runInNewContext(languageSource,sandbox,{filename:"language.js"});
assert.equal(typeof handlers.DOMContentLoaded,"function");handlers.DOMContentLoaded();
assert.equal(document.documentElement.lang,"en");assert.deepEqual(buttons.map(b=>b.textContent),["EN","TR"]);
switcher.click({target:{closest:()=>buttons[1]}});assert.equal(document.documentElement.lang,"tr");assert.equal(textNode.nodeValue,"Ağ Kontrol Merkezi");assert.equal(storage.get("mavrion-language"),"tr");
switcher.click({target:{closest:()=>buttons[0]}});assert.equal(document.documentElement.lang,"en");assert.equal(textNode.nodeValue,"Network Command Center");assert.equal(storage.get("mavrion-language"),"en");
console.log("PASS seven app pages and plans are preserved in archive/apps");
console.log("PASS retired routes redirect to homepage; homepage has no retired app links");
console.log("PASS homepage assets exist; "+scriptCount+" JavaScript files parse");
console.log("PASS English-default EN/TR language switcher works");
console.log("Site integrity checks passed ("+assetCount+" local asset references).");
