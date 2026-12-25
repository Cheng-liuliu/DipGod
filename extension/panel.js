/* The side panel: stocks on the current page, search, and one stock's card.
   It holds a line open to the page's script, so the list follows the page. */
(function () {
  "use strict";
  const C = globalThis.DipGodCard, D = globalThis.DipGodDetect, $ = (id) => document.getElementById(id);
  const main = $("main"), back = $("back"), q = $("q"), more = $("more");
  document.adoptedStyleSheets = [C.sheet(`:root { ${C.LIGHT} } @media (prefers-color-scheme: dark) { :root { ${C.DARK} } }` + C.CSS)];

  let data = null;            // {names, signals}
  let page = { state: "wait", on: null, tickers: [] };
  let port = null, tabId = 0, windowId = 0, open = null, scroll = 0;

  /* ---- rows ---- */
  function last(s) {
    if (s === null) return [C.el("span", "old", C.el("b", "", "No signal yet")), C.el("span")];
    const when = C.el("span", "", C.date(s.day));
    if (s.since === null) when.append(" · New");
    else if (s.since !== undefined) when.append(" · ", C.el("span", C.tone(s.since), C.pct(s.since)));
    return [C.signal(s), when];
  }

  const rows = new Map();     // kept, so a changing page does not make the list flicker
  function row(t) {
    if (!rows.has(t)) rows.set(t, make(t));
    const b = rows.get(t), s = data.signals[t];
    if (s === undefined || (s && s.since === undefined)) seen.observe(b);
    return b;
  }
  function make(t) {
    const right = C.el("div", "last"), s = data.signals[t];
    const b = C.el("button", "row", C.logo(t), C.el("div", "id", C.el("b", "", t), C.el("span", "name", data.names[t])), right);
    b.onclick = () => show(t);
    if (s !== undefined) right.append(...last(s));
    return Object.assign(b, { ticker: t, right: right });
  }

  /* a stock missing from the signal list: read its own file once the row is in view */
  const seen = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target);
    const t = e.target.ticker;
    C.ask({ type: "stock", t: t }).then((d) => {
      data.signals[t] = d.sig && { ...d.sig, hot: !!(data.signals[t] && data.signals[t].hot) };
      e.target.right.replaceChildren(...last(data.signals[t]));
    }, () => {});
  }), { root: main });

  const day = (t) => (data.signals[t] || { day: "" }).day;
  const newest = (a, b) => day(b).localeCompare(day(a));

  /* ---- views ---- */
  function latest() {
    return [C.el("h2", "", "Latest signals"), ...Object.keys(data.signals).filter((t) => data.signals[t] && data.signals[t].hot && data.names[t]).sort(newest).slice(0, 20).map(row)];
  }

  function search(text) {
    const s = text.toLowerCase(), exact = D.resolve(text.replace(/^\$/, ""), data.names), hits = [];
    const key = s.replace(/^\$/, "").replace(/[./]/, "-");
    for (const [t, name] of Object.entries(data.names)) {
      const n = name.toLowerCase(), low = t.toLowerCase();
      const rank = t === exact ? 0 : n.startsWith(s) ? 1 : low.startsWith(key) ? 2 : n.includes(" " + s) ? 3 : 9;
      if (rank < 9) hits.push([rank, t]);
    }
    return hits.sort((a, b) => a[0] - b[0] || a[1].length - b[1].length || a[1].localeCompare(b[1])).slice(0, 30).map((h) => h[1]);
  }

  function draw() {
    if (open) return;
    seen.disconnect();
    back.hidden = true;
    more.hidden = false;
    const text = q.value.trim();
    if (!data) return main.replaceChildren(C.el("p", "msg", "Loading…"));
    if (text) {
      const hits = search(text);
      return main.replaceChildren(...(hits.length ? hits.map(row) : [C.el("p", "msg", `No stock matches “${text}”.`)]));
    }
    if (page.state === "wait") return main.replaceChildren(C.el("p", "msg", "Reading this page…"));
    if (page.tickers.length) {
      const list = page.tickers.slice().sort((a, b) => (b === page.on) - (a === page.on) || newest(a, b));
      main.replaceChildren(C.el("h2", "", "On this page"), ...list.map(row));
    } else {
      main.replaceChildren(C.el("p", "msg", page.state === "locked" ? "Click the DipGod icon in the toolbar to read this page." :
        page.state === "closed" ? "Chrome does not let extensions read this page." : "No stocks on this page."), ...latest());
    }
    main.scrollTop = scroll;
  }

  async function show(t) {
    if (!open) scroll = q.value.trim() ? 0 : main.scrollTop;
    const mine = open = { t: t };
    back.hidden = false;
    more.hidden = true;          // the card has its own button
    main.replaceChildren(C.wait(t, data.names[t]));
    main.scrollTop = 0;
    const box = await C.load(t, data.names[t], data.signals[t]);
    if (open === mine) main.replaceChildren(box);
  }
  function leave() { open = null; draw(); }

  back.onclick = leave;
  q.oninput = () => { open = null; if (!q.value.trim()) scroll = 0; draw(); if (q.value.trim()) main.scrollTop = 0; };
  q.onkeydown = (e) => { if (e.key === "Enter" && data && !open) { const t = search(q.value.trim())[0]; if (q.value.trim() && t) show(t); } };
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) { e.preventDefault(); leave(); } });

  /* ---- the page ---- */
  function set(p) {
    if (JSON.stringify(p) === JSON.stringify(page)) return;
    page = p;
    if (!q.value.trim()) { if (!open) scroll = main.scrollTop; draw(); }
  }

  function connect(id) {
    return new Promise((done) => {
      const p = chrome.tabs.connect(id, { name: "panel", frameId: 0 });
      p.onDisconnect.addListener(() => { void chrome.runtime.lastError; if (port === p) port = null; done(false); });
      p.onMessage.addListener((m) => { if (id === tabId) { port = p; set({ state: "read", on: m.page, tickers: m.tickers }); } done(true); });
    });
  }

  /* the page's script is there already on the listed sites; elsewhere a click
     on the toolbar icon is what lets it run, on that page only */
  async function follow() {
    const [tab] = await chrome.tabs.query({ active: true, windowId: windowId });
    if (!tab) return;
    if (port) { port.disconnect(); port = null; }
    if (tab.id !== tabId) scroll = 0;
    const id = tabId = tab.id;
    if (await connect(id) || id !== tabId) return;
    const target = { tabId: id };
    try {
      await chrome.scripting.insertCSS({ target: target, files: ["content.css"] });
      await chrome.scripting.executeScript({ target: target, files: ["detect.js", "card.js", "content.js"] });
    } catch (e) {
      const never = /chrome:|extensions gallery|Web Store|edge:/i.test(String(e.message));
      if (id === tabId) set({ state: never ? "closed" : "locked", on: null, tickers: [] });
      return;
    }
    if (!await connect(id) && id === tabId) set({ state: "read", on: null, tickers: [] });
  }

  async function start() {
    draw();
    windowId = (await chrome.windows.getCurrent()).id;
    chrome.tabs.onActivated.addListener((e) => { if (e.windowId === windowId) { set({ state: "wait", on: null, tickers: [] }); follow(); } });
    chrome.tabs.onUpdated.addListener((id, change) => { if (id === tabId && change.status === "complete") follow(); });
    chrome.runtime.onMessage.addListener((m) => { if (m.type === "clicked" && m.windowId === windowId) { if (open) leave(); follow(); } });
    follow();
    load();
  }
  function load() {
    C.ask({ type: "list" }).then((d) => { data = d; draw(); }, () => {
      const again = C.el("button", "open", "Try again");
      again.onclick = () => { draw(); load(); };
      main.replaceChildren(C.el("div", "card", C.el("div", "note", "Could not reach DipGod."), again));
    });
  }
  start();
})();
