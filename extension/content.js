/* Marks the tickers on a page and shows the card on hover. It draws with the
   browser's highlight feature and adds no element inside the page's own text,
   so sites that redraw themselves (X, Reddit) are not disturbed. */
(function () {
  "use strict";
  if (globalThis.DipGodPage || !CSS.highlights) return;
  globalThis.DipGodPage = true;
  const C = globalThis.DipGodCard, D = globalThis.DipGodDetect;
  const SKIP = "script,style,noscript,textarea,input,select,code,pre,svg,[contenteditable]:not([contenteditable=false]),[data-dipgod=off]";

  let names = null, signals = {};
  const marks = new Map();              // text node -> [{t, range, layer}]
  const byParent = new WeakMap();       // element -> its marked text nodes
  const layers = {};
  ["dipgod", "dipgod-buy", "dipgod-sell"].forEach((k) => { layers[k] = new Highlight(); CSS.highlights.set(k, layers[k]); });

  /* ---- finding ---- */
  function clear(node) {
    (marks.get(node) || []).forEach((m) => m.layer.delete(m.range));
    marks.delete(node);
  }

  function scanText(node) {
    clear(node);
    const p = node.parentElement, text = node.data;
    if (!p || text.length > 20000 || !/[A-Za-z]/.test(text) || p.closest(SKIP)) return;
    let hits = D.find(text, names);
    const word = text.trim();
    if (!hits.length && word.length < 8) {      // a link to the stock's own page: "F" on Yahoo Finance
      const a = p.closest("a[href]"), t = a && D.fromUrl(a.href, names);
      const own = word === word.toUpperCase() ? D.resolve(word, names) : null, line = own && p.closest("tr,li,a,[role=row]");
      // or a row of a watchlist or a portfolio: "F" next to "Ford Motor"
      if ((t && D.resolve(word, names) === t) || (line && line.textContent.length < 400 && D.named(line.innerText, names[own]))) hits = [{ t: t || own, start: text.indexOf(word), end: text.indexOf(word) + word.length }];
    }
    if (!hits.length) return;
    marks.set(node, hits.map((h) => {
      const range = new Range(), s = signals[h.t], layer = layers[s && s.hot ? "dipgod-" + s.side : "dipgod"];
      range.setStart(node, h.start);
      range.setEnd(node, h.end);
      layer.add(range);
      return { t: h.t, range: range, layer: layer };
    }));
    if (!byParent.has(p)) byParent.set(p, new Set());
    byParent.get(p).add(node);
  }

  function scan(node) {
    if (node.nodeType === 3) return scanText(node);
    if (node.nodeType !== 1 || node === host || node.closest(SKIP)) return;
    const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) scanText(w.currentNode);
  }

  const queue = new Set();
  let waiting = false;
  function flush() {
    waiting = false;
    for (const n of marks.keys()) if (!n.isConnected) clear(n);
    const todo = [...queue];
    queue.clear();
    todo.forEach((n) => { if (n.isConnected) scan(n); });
    soon();
  }
  function watch() {
    new MutationObserver((list) => {
      list.forEach((m) => { if (m.type === "characterData") queue.add(m.target); else m.addedNodes.forEach((n) => queue.add(n)); });
      if (!waiting) { waiting = true; setTimeout(flush, 250); }
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  }

  /* ---- the hover card ---- */
  const host = document.createElement("dipgod-card"), root = host.attachShadow({ mode: "closed" });
  root.adoptedStyleSheets = [C.sheet(`
:host { all: initial; position: fixed; z-index: 2147483647; display: none; ${C.LIGHT} }
:host([dark]) { ${C.DARK} }
.card { width: 324px; padding: 12px; background: var(--bg); border: 1px solid var(--line); border-radius: 3px; box-shadow: 0 12px 32px -8px rgba(0,0,0,.35); }
` + C.CSS)];
  let shown = null, over = null, timer = 0, frame = 0;

  const inside = (r, x, y) => x >= r.left - 1 && x <= r.right + 1 && y >= r.top - 2 && y <= r.bottom + 2;

  function markAt(x, y) {
    for (const e of document.elementsFromPoint(x, y)) {      // through any link laid over the text
      for (const node of byParent.get(e) || []) {
        for (const m of marks.get(node) || []) {
          const rect = [...m.range.getClientRects()].find((r) => inside(r, x, y));
          if (rect) return { m: m, rect: rect };
        }
      }
    }
    return null;
  }

  function isDark() {
    for (const e of [document.body, document.documentElement]) {
      const c = e && getComputedStyle(e).backgroundColor.match(/[\d.]+/g);
      if (c && (c.length < 4 || +c[3] > 0)) return c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 < 110;
    }
    return false;                        // no colour of its own: the browser's white
  }

  function place(rect) {
    const w = 324, h = host.getBoundingClientRect().height, gap = 6;
    const below = rect.bottom + gap + h <= innerHeight || rect.top < innerHeight - rect.bottom;
    host.style.left = Math.max(8, Math.min(rect.left, innerWidth - w - 8)) + "px";
    host.style.top = Math.max(8, Math.min(below ? rect.bottom + gap : rect.top - gap - h, innerHeight - h - 8)) + "px";
  }

  async function open(hit) {
    const t = hit.m.t, name = names[t];
    shown = hit.m;
    const put = (n) => { root.replaceChildren(n); place(hit.rect); };
    if (!host.isConnected) document.documentElement.append(host);
    host.toggleAttribute("dark", isDark());
    host.style.display = "block";
    put(C.wait(t, name));
    const box = await C.load(t, name, signals[t]);
    if (shown === hit.m) put(box);
  }
  function close() {
    clearTimeout(timer);
    shown = over = null;
    host.style.display = "none";
  }

  function onMove(e) {
    if (frame) return;
    const x = e.clientX, y = e.clientY, onCard = e.target === host;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const hit = onCard ? null : markAt(x, y), next = onCard ? shown : hit && hit.m;
      if (next === over) return;
      over = next;
      clearTimeout(timer);
      if (next === shown) return;
      timer = setTimeout(() => (hit ? open(hit) : close()), hit ? 180 : 260);
    });
  }

  /* ---- start ---- */
  function found() {
    const n = {}, page = D.fromUrl(location.href, names);
    marks.forEach((list, node) => {
      if (node.isConnected) list.forEach((m) => { if (m.range.getClientRects().length) n[m.t] = (n[m.t] || 0) + 1; });
    });
    if (page) n[page] = n[page] || 1;
    return { page: page, tickers: Object.keys(n).sort((a, b) => n[b] - n[a]) };
  }

  /* open side panels and the number on the icon follow the stocks on the page */
  const panels = new Map();              // port -> the stocks it was last told
  let count = 0, later = 0;
  const soon = () => { later = later || setTimeout(() => { later = 0; tell(); }, 750); };
  function tell() {
    const now = found(), key = now.page + "|" + now.tickers.slice().sort().join();
    const n = now.tickers.filter((t) => signals[t] && signals[t].hot).length;
    if (n !== count) { count = n; chrome.runtime.sendMessage({ type: "count", n: n }).catch(() => {}); }
    panels.forEach((was, port) => { if (was !== key) { panels.set(port, key); port.postMessage(now); } });
  }

  let ready = null;
  function start() {
    return ready = ready || C.ask({ type: "list" }).then((d) => {
      names = d.names;
      signals = d.signals;
      scan(document.body);
      watch();
      tell();
      document.addEventListener("mousemove", onMove, { passive: true });
      document.addEventListener("scroll", (e) => { if (shown && e.target !== host) close(); }, { passive: true, capture: true });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && shown) close(); });
    }).catch(() => { ready = null; });       // offline: opening the panel tries again
  }
  start();

  chrome.runtime.onConnect.addListener((port) => {
    panels.set(port, null);
    port.onDisconnect.addListener(() => panels.delete(port));
    start().then(() => { if (names) tell(); else port.disconnect(); });
  });
})();
