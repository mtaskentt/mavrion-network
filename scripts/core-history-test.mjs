import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync("assets/network-explorer-3.js", "utf8");
const storage = new Map();
const handlers = new Map();
const elements = new Map();

function element(id = "") {
  return {
    id,
    children: [],
    textContent: "",
    className: "",
    disabled: false,
    dateTime: "",
    append(...nodes) { this.children.push(...nodes); },
    appendChild(node) { this.children.push(node); return node; },
    replaceChildren(...nodes) { this.children = [...nodes]; },
    addEventListener(type, callback) { handlers.set(id + ":" + type, callback); }
  };
}

const document = {
  getElementById(id) {
    if (!elements.has(id)) elements.set(id, element(id));
    return elements.get(id);
  },
  createElement(tag) { return element(tag); }
};

const networks = [
  { name: "Ethereum" },
  { name: "SUI" }
];

let callCount = 0;
const context = {
  document,
  localStorage: {
    getItem(key) { return storage.has(key) ? storage.get(key) : null; },
    setItem(key, value) { storage.set(key, String(value)); },
    removeItem(key) { storage.delete(key); }
  },
  networks,
  checkNetwork: async network => {
    callCount++;
    return network.name === "Ethereum"
      ? { online: true, block: "12345", time: 42 }
      : { online: false, block: "—", time: "—" };
  }
};

const pause = () => new Promise(resolve => setTimeout(resolve, 0));
const key = "mavrion.core.scan-history.v1";

vm.runInNewContext(source, context, { filename: "assets/network-explorer-3.js" });
await pause();

let history = JSON.parse(storage.get(key) || "[]");
assert.equal(history.length, 1, "initial scan is saved");
assert.equal(history[0].networks.length, 2, "all configured networks are recorded");
assert.equal(history[0].networks[0].status, "RESPONDED", "responding network is recorded");
assert.equal(history[0].networks[1].status, "UNAVAILABLE", "unavailable network is not misreported as healthy");
assert.equal(history[0].networks[0].responseTimeMs, 42, "response time is stored as a number");
assert.equal(Object.keys(history[0]).sort().join(","), "checkedAt,networks", "record contains only expected top-level fields");

const refresh = handlers.get("refresh:click");
assert.equal(typeof refresh, "function", "refresh control is wired");
for (let i = 0; i < 22; i++) {
  refresh();
  await pause();
}
history = JSON.parse(storage.get(key));
assert.equal(history.length, 20, "history is capped at 20 records");
assert.equal(callCount, 46, "each completed scan checks both networks");
assert.equal(elements.get("incident-preview").children.length, 1, "repeated unavailable samples render a local incident preview");
assert.equal(elements.get("incident-preview").children[0].children[0].children[0].textContent.includes("SUI"), true, "incident preview identifies the affected network");

storage.set(key, "{invalid-json");
refresh();
await pause();
history = JSON.parse(storage.get(key));
assert.equal(history.length, 1, "corrupt local history is recovered on the next scan");

const clear = handlers.get("clear-history:click");
assert.equal(typeof clear, "function", "clear-history control is wired");
clear();
assert.equal(storage.has(key), false, "clear-history removes local records");
assert.equal(elements.get("scan-history").children.length, 1, "empty state is rendered after clearing");

console.log("PASS CORE browser history: initial save, status integrity, 20-record cap, corrupt storage recovery, and clear action");
