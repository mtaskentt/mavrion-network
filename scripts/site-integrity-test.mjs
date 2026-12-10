import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const routes = [
  ["/dashboard", "dashboard.html"],
  ["/web3-toolkit", "web3-toolkit.html"],
  ["/token-intelligence", "token-intelligence.html"],
  ["/wallet-tools", "wallet-tools.html"],
  ["/network-explorer", "network-explorer.html"],
  ["/risk-intelligence", "risk-intelligence.html"],
  ["/proofline", "proofline.html"]
];
const redirects = fs.readFileSync("_redirects", "utf8");
const htmlFiles = ["index.html", ...routes.map(([, file]) => file), "plans.html"];
let assetCount = 0;
let scriptCount = 0;

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, "utf8");
  assert.match(html, /<!doctype html>/i, file + " must declare HTML5");
  assert.match(html, /<html[^>]+lang=["']en["']/i, file + " must default to English");
  assert.match(html, /src=["']\/language\.js["']/i, file + " must load the language runtime");
  assert.match(html, /href=["']\/assets\/language\.css["']/i, file + " must load the language switcher styles");

  const refs = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/gi)].map(match => match[1]);
  for (const ref of refs) {
    if (/^(?:https?:|mailto:|tel:|#|data:|javascript:)/i.test(ref)) continue;
    const clean = ref.split(/[?#]/, 1)[0].replace(/^\//, "");
    if (!/\.(?:js|css)$/i.test(clean)) continue;
    assert.ok(fs.existsSync(clean), file + " references missing asset " + ref);
    assetCount += 1;
    if (/\.js$/i.test(clean)) {
      new vm.Script(fs.readFileSync(clean, "utf8"), { filename: clean });
      scriptCount += 1;
    }
  }
}

for (const [route, file] of routes) {
  assert.match(redirects, new RegExp("^" + route.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s+/" + file + "\\s+200$", "m"),
    route + " must map to " + file + " with a 200 rewrite");
}

const languageSource = fs.readFileSync("language.js", "utf8");
new vm.Script(languageSource, { filename: "language.js" });

const textNode = { nodeType: 3, nodeValue: "Network Command Center" };
const buttons = [];
const handlers = {};
const switcher = {
  attrs: {},
  append(...items) { buttons.push(...items); },
  setAttribute(key, value) { this.attrs[key] = value; },
  addEventListener(_name, callback) { this.click = callback; },
  querySelectorAll() { return buttons; }
};
const body = { appendChild() {}, querySelectorAll() { return []; } };
const document = {
  readyState: "loading",
  documentElement: { lang: "" },
  body,
  addEventListener(name, callback) { handlers[name] = callback; },
  createElement(tag) {
    if (tag === "div") return switcher;
    return {
      dataset: {},
      textContent: "",
      attrs: {},
      classList: { toggle() {} },
      setAttribute(key, value) { this.attrs[key] = value; }
    };
  },
  createTreeWalker() {
    let visited = false;
    return { nextNode() { if (visited) return null; visited = true; return textNode; } };
  },
  querySelectorAll() { return []; },
  querySelector() { return null; },
  getElementById() { return switcher; }
};
const storage = new Map();
const sandbox = {
  document,
  NodeFilter: { SHOW_TEXT: 4 },
  localStorage: {
    getItem(key) { return storage.get(key) ?? null; },
    setItem(key, value) { storage.set(key, value); }
  },
  MutationObserver: class { observe() {} }
};
vm.runInNewContext(languageSource, sandbox, { filename: "language.js" });
assert.equal(typeof handlers.DOMContentLoaded, "function", "language runtime must register initialization");
handlers.DOMContentLoaded();
assert.equal(document.documentElement.lang, "en", "default language must be English");
assert.deepEqual(buttons.map(button => button.textContent), ["EN", "TR"], "both language controls must be present");

switcher.click({ target: { closest: () => buttons[1] } });
assert.equal(document.documentElement.lang, "tr");
assert.equal(textNode.nodeValue, "Ağ Kontrol Merkezi", "Turkish selection must translate page text");
assert.equal(storage.get("mavrion-language"), "tr", "Turkish selection must persist");

switcher.click({ target: { closest: () => buttons[0] } });
assert.equal(document.documentElement.lang, "en");
assert.equal(textNode.nodeValue, "Network Command Center", "English selection must restore original page text");
assert.equal(storage.get("mavrion-language"), "en", "English selection must persist");

console.log("PASS all seven application routes map to existing HTML files");
console.log("PASS every page defaults to English and loads the language runtime/styles");
console.log("PASS all referenced local JavaScript/CSS assets exist; " + scriptCount + " JavaScript files parse");
console.log("PASS EN/TR switcher initializes, translates both directions and persists selection");
console.log("Site integrity checks passed (" + assetCount + " local asset references).");
