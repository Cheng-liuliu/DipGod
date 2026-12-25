/* The only part that uses the network: it reads public files of dipgod.com.
   A page's text never reaches it, only the ticker whose card is opened. */
"use strict";
importScripts("stock.js");
const DATA = "https://dipgod.com/data/";

async function get(path) {
  const r = await fetch(DATA + path, { credentials: "omit", referrerPolicy: "no-referrer" });
  if (!r.ok) throw new Error(path + " " + r.status);
  return r;
}

/* every stock's name, and the latest signal of those that had one in the past month */
async function list() {
  const [all, recent] = await Promise.all(["watchlist.json", "recent.json"].map((f) => get(f).then((r) => r.json())));
  const names = {};
  all.items.forEach((x) => { names[x[0]] = x[1]; });
  const signals = {};
  Object.entries(recent.rows).forEach(([t, r]) => { signals[t] = { day: r[0], side: r[1], px: r[3] }; });
  return { names: names, signals: signals };
}

async function stock(t) {
  const text = await (await get("px/" + encodeURIComponent(t) + ".js")).text();
  return DipGodStock.summary(t, DipGodStock.parse(text));
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  const job = msg.type === "list" ? list() : msg.type === "stock" ? stock(msg.t) : null;
  if (!job) return false;
  job.then((data) => reply({ data: data }), (e) => reply({ error: String(e.message || e) }));
  return true;
});
