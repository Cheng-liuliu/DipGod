/* The only part that uses the network: it reads public files of dipgod.com.
   A page's text never reaches it, only the ticker whose card is opened. */
"use strict";
importScripts("stock.js", "sites.js");
const DATA = "https://dipgod.com/data/";

async function get(path) {
  const r = await fetch(DATA + path, { credentials: "omit", referrerPolicy: "no-referrer" });
  if (!r.ok) throw new Error(path + " " + r.status);
  return r;
}

/* every stock's name and latest signal: null when it never had one, "hot" when
   it is from the past month. Until the site has published last_signals.json only
   the past month is known; the panel then asks for the other stocks one by one. */
async function list() {
  const json = (f) => get(f).then((r) => r.json());
  const [all, last] = await Promise.all([json("watchlist.json"),
    json("last_signals.json").catch(() => json("recent.json").then((r) => {
      const rows = {};
      Object.entries(r.rows).forEach(([t, x]) => { rows[t] = [x[0], x[1], x[3]]; });
      return { from: r.days[0], rows: rows };
    }))]);
  const names = {};
  all.items.forEach((x) => { names[x[0]] = x[1]; });
  const signals = {};
  Object.entries(last.rows).forEach(([t, r]) => { signals[t] = r && { day: r[0], side: r[1], px: r[2], since: r[3], hot: r[0] >= last.from }; });
  return { names: names, signals: signals };
}

async function stock(t) {
  const text = await (await get("px/" + encodeURIComponent(t) + ".js")).text();
  return DipGodStock.summary(t, DipGodStock.parse(text));
}

const FILES = ["detect.js", "card.js", "content.js"], ALL = { origins: ["https://*/*", "http://*/*"] };
const clicked = new Map();               // tab -> reading it after a click on the icon

async function inject(tabId) {
  try {
    await chrome.scripting.insertCSS({ target: { tabId: tabId }, files: ["content.css"] });
    await chrome.scripting.executeScript({ target: { tabId: tabId }, files: FILES });
    return "read";
  } catch (e) {
    return /chrome:|extensions gallery|Web Store|edge:/i.test(String(e.message)) ? "closed" : "locked";
  }
}

function broker(url) {
  const host = new URL(url).hostname;
  return DipGodBrokers.some((b) => host === b || host.endsWith("." + b));
}

/* for the open panel: a broker's page is never read without a click on it.
   Without an address Chrome gives no access to the page either. */
async function read(tabId) {
  if (clicked.has(tabId)) return clicked.get(tabId);
  const tab = await chrome.tabs.get(tabId);
  return tab.url && broker(tab.url) ? "locked" : inject(tabId);
}

/* "all sites" is a permission the user gives and takes back in the settings */
async function everywhere() {
  const on = await chrome.permissions.contains(ALL), id = "everywhere";
  const has = (await chrome.scripting.getRegisteredContentScripts({ ids: [id] })).length > 0;
  if (has && !on) await chrome.scripting.unregisterContentScripts({ ids: [id] });
  if (!on || has) return;
  await chrome.scripting.registerContentScripts([{
    id: id, matches: ALL.origins, js: FILES, css: ["content.css"], runAt: "document_idle",
    excludeMatches: chrome.runtime.getManifest().content_scripts[0].matches.concat(DipGodBrokers.map((b) => "*://*." + b + "/*"))
  }]);
  for (const tab of await chrome.tabs.query({ url: ALL.origins })) if (!tab.discarded && !broker(tab.url)) inject(tab.id);
}
let turn = Promise.resolve();
const sync = () => { turn = turn.then(everywhere).catch((e) => console.error(e)); };
chrome.permissions.onAdded.addListener(sync);
chrome.permissions.onRemoved.addListener(sync);
chrome.runtime.onStartup.addListener(sync);

/* opening it here, not through the panel's own click setting, is what gives
   access to the page the icon was clicked on */
chrome.action.onClicked.addListener(async (tab) => {
  chrome.sidePanel.open({ windowId: tab.windowId });
  const done = inject(tab.id);
  clicked.set(tab.id, done);             // a panel that is just opening waits for it
  await done;
  clicked.delete(tab.id);
  chrome.runtime.sendMessage({ type: "clicked", windowId: tab.windowId }).catch(() => {});      // already open: read the page again
});

/* the number of stocks on the page with a signal from the past month; Chrome
   clears it when the tab goes to another page */
function badge(tabId, n) {
  chrome.action.setBadgeText({ tabId: tabId, text: n > 99 ? "99+" : n ? String(n) : "" }).catch(() => {});
  chrome.action.setTitle({ tabId: tabId, title: n ? `DipGod: ${n} ${n === 1 ? "stock" : "stocks"} on this page with a recent signal` : "DipGod" }).catch(() => {});
}
chrome.action.setBadgeBackgroundColor({ color: "#d92d20" });
chrome.action.setBadgeTextColor({ color: "#ffffff" });

chrome.runtime.onInstalled.addListener((e) => {
  sync();                                // an update forgets the registered script
  if (e.reason === "install") chrome.tabs.create({ url: "welcome.html" });
});

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.type === "count" && sender.tab) badge(sender.tab.id, msg.n);
  const job = msg.type === "list" ? list() : msg.type === "stock" ? stock(msg.t) : msg.type === "read" ? read(msg.tabId) : null;
  if (!job) return false;
  job.then((data) => reply({ data: data }), (e) => reply({ error: String(e.message || e) }));
  return true;
});
