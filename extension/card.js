/* The stock card, shared by the hover card and the side panel. Built node by node:
   sites such as X forbid inline HTML and styles. */
(function (root) {
  "use strict";
  const SVG = "http://www.w3.org/2000/svg", W = 300, H = 142, PAD = 30, R = 8;      // PAD leaves room for a marker above and below

  /* the words of the interface, from _locales, in the browser's language. The ones a
     page needs after an update has cut it off are read while they still can be. */
  const kept = {};
  function t(key, ...fill) {
    const s = kept[key] || chrome.i18n.getMessage(key);
    return fill.length ? s.replace(/\{(\d)\}/g, (all, i) => fill[i]) : s;
  }
  ["lang", "buy", "sell", "loading", "updated"].forEach((k) => { kept[k] = t(k); });

  function el(tag, cls, ...kids) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    n.append(...kids.filter((k) => k != null));
    return n;
  }
  function svg(tag, attrs) {
    const n = document.createElementNS(SVG, tag);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    return n;
  }

  /* 1.234,56 in German, Dutch and Spanish, 1 234,56 in French */
  const MARKS = { de: ".,", nl: ".,", es: ".,", fr: "\u202f," };
  const num = (s) => { const m = MARKS[t("lang")]; return m ? s.replace(/(\d)([.,])(?=\d)/g, (x, d, c) => d + m[c === "," ? 0 : 1]) : s; };
  const price = (v) => "$" + num(v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: v < 1 ? 4 : 2 }));
  const pct = (v) => { const s = Math.abs(v).toFixed(2); return (+s === 0 ? "" : v > 0 ? "+" : "\u2212") + num(s) + "%"; };
  const tone = (v) => (Math.abs(v) < 0.005 ? "" : v > 0 ? "up" : "down");
  function date(day) {
    const year = day.slice(0, 4) === String(new Date().getFullYear()) ? undefined : "numeric";
    return new Date(day + "T00:00:00Z").toLocaleDateString(t("lang"), { timeZone: "UTC", month: "short", day: "numeric", year: year });
  }
  /* a page of the workspace, in the language of the extension; a language chosen on the site stays */
  const app = (route) => "https://dipgod.com/app.html" + (t("lang") === "en" ? "" : "?lang=" + t("lang")) + "#/" + route;

  function chart(s) {
    const lo = Math.min(...s.line), hi = Math.max(...s.line), n = s.line.length;
    const x = (i) => R + 2 + (i / Math.max(1, n - 1)) * (W - R * 2 - 4), y = (v) => H - PAD - ((v - lo) / (hi - lo || 1)) * (H - PAD * 2);
    const g = svg("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart", role: "img", "aria-label": t("chart", s.t) });
    g.append(svg("path", { d: s.line.map((v, i) => (i ? "L" : "M") + x(i).toFixed(1) + "," + y(v).toFixed(1)).join(""), class: "line" }));
    g.append(...pins(s.marks.map((m) => ({ x: x(m.i), y: y(s.line[m.i]), side: m.side }))));
    return g;
  }

  /* same markers as the charts on dipgod.com (pins() in its zones.js): a round B below the
     price or S above it, on a stem; two that would overlap stand at different heights */
  function pins(marks) {
    const last = {}, stems = [], heads = [];
    marks.forEach((m) => {
      const k = m.side === "sell" ? -1 : 1, p = last[m.side];
      let cy = m.y + k * (R + 9);
      if (p && m.x - p.x < R * 2 + 1 && Math.abs(cy - p.y) < R * 2 + 1) cy = p.y + k * (R * 2 + 2);
      if (k > 0 ? cy > H - R - 1 : cy < R + 1) cy = m.y + k * (R + 9);
      last[m.side] = { x: m.x, y: cy };
      stems.push(svg("path", { d: `M${m.x},${m.y}V${cy}`, class: "stem " + m.side }), svg("circle", { cx: m.x, cy: m.y, r: 3, class: "pin dip " + m.side }));
      const text = svg("text", { x: m.x, y: cy + R * 0.42, "text-anchor": "middle" });
      text.textContent = k < 0 ? "S" : "B";
      heads.push(svg("circle", { cx: m.x, cy: cy, r: R, class: "pin " + m.side }), text);
    });
    return [...stems, ...heads];
  }

  /* the dot pulses while the signal is from the past month */
  function signal(s) {
    return el("span", "signal " + (s.hot ? s.side : "old"), el("i", "dot"), el("b", "", t(s.side)));
  }

  /* company logos come from dipgod.com; only the panel shows them, sites such as X block them */
  function logo(t) {
    const box = el("span", "logo", t[0]), img = new Image();
    img.alt = "";
    img.onload = () => box.replaceChildren(img);
    img.src = "https://dipgod.com/assets/logos/" + encodeURIComponent(t) + ".webp";
    return box;
  }

  function head(ticker, name) {
    return el("div", "head", el("b", "", ticker), el("span", "name", name || ""));
  }

  function card(s, name, known) {
    const box = el("div", "card", head(s.t, name));
    box.append(el("div", "price", el("b", "", price(s.px)),
      s.chg == null ? null : el("span", tone(s.chg), pct(s.chg)), el("span", "day", date(s.day))));
    if (s.sig) {
      box.append(el("div", "sig", signal({ side: s.sig.side, hot: !!known && known.hot && known.day === s.sig.day }), el("span", "", t("at", date(s.sig.day), price(s.sig.px))),
        s.sig.since == null ? el("span", "since", t("fresh")) : el("span", "since " + tone(s.sig.since), t("since", pct(s.sig.since)))));
    } else box.append(el("div", "sig", el("span", "", t("noSignal"))));
    if (s.line.length > 1) box.append(chart(s), el("div", "axis", el("span", "", date(s.from)), el("span", "", date(s.day))));
    const a = el("a", "open", t("details"));
    a.href = app("overview?s=" + encodeURIComponent(s.t));
    a.target = "_blank";
    a.rel = "noopener";
    box.append(a, el("div", "nfa", t("nfa")));
    return box;
  }

  function note(ticker, name, text) {
    return el("div", "card", head(ticker, name), el("div", "note", text));
  }

  const wait = (ticker, name) => { const n = note(ticker, name, t("loading")); n.classList.add("wait"); return n; };

  async function load(ticker, name, known) {
    try { return card(await ask({ type: "stock", t: ticker }), name, known); }
    catch (e) {      // an update of the extension cuts off the pages that were open
      return note(ticker, name, t(chrome.runtime?.id ? "failed" : "updated"));
    }
  }

  async function ask(msg) {
    const r = await chrome.runtime.sendMessage(msg);
    if (!r || r.error) throw new Error(r ? r.error : "no answer");
    return r.data;
  }

  const CSS = `
.card { font: 13px/1.45 Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-variant-numeric: tabular-nums; color: var(--ink); text-align: left; }
.card, .card * { box-sizing: border-box; }
.head { display: flex; align-items: baseline; gap: 8px; }
.head b { font-size: 15px; }
.name { color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.price { display: flex; align-items: baseline; gap: 8px; margin-top: 2px; }
.price b { font-size: 20px; font-weight: 600; letter-spacing: -.012em; }
.day { margin-left: auto; color: var(--muted); font-size: 12px; }
.sig { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 8px; margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--line); }
.since { margin-left: auto; }
.wait { min-height: 348px; }
.signal { display: inline-flex; align-items: center; gap: 7px; }
.dot { position: relative; flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--muted); }
.buy .dot { background: var(--bull); }
.sell .dot { background: var(--bear); }
.buy .dot::after, .sell .dot::after { content: ""; position: absolute; inset: 0; border-radius: 50%; background: inherit; animation: dipgod-pulse 1.4s ease-out infinite; }
@keyframes dipgod-pulse { from { transform: scale(1); opacity: .75; } to { transform: scale(2.9); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .dot::after { animation: none !important; } }
.logo { display: grid; place-items: center; overflow: hidden; border-radius: 3px; background: var(--hover); color: var(--muted); font-weight: 600; }
.logo img { display: block; width: 100%; height: 100%; object-fit: contain; }
.up, .buy { color: var(--bull-text); }
.down, .sell { color: var(--bear-text); }
.chart { display: block; width: 100%; height: auto; margin-top: 6px; }
.line { fill: none; stroke: var(--ink); stroke-width: 1.5; stroke-linejoin: round; }
.stem { stroke: currentColor; stroke-width: 1.8; }
.pin { fill: currentColor; stroke: var(--bg); stroke-width: 1.6; }
.dip { stroke-width: 1; }
.chart text { font-size: 10px; font-weight: 700; fill: var(--pin); }
.axis { display: flex; justify-content: space-between; color: var(--muted); font-size: 12px; }
.open { display: block; width: 100%; margin-top: 10px; padding: 8px 0; border: 0; border-radius: 3px; font: inherit; cursor: pointer; background: var(--ink); color: var(--bg); text-align: center; text-decoration: none; font-weight: 600; }
.open:hover { opacity: .88; }
.open:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.note { margin: 8px 0 2px; color: var(--muted); }
.nfa { margin-top: 6px; color: var(--muted); font-size: 11px; text-align: center; }
`;
  const LIGHT = "--bg:#fff;--ink:#16171a;--muted:#6b6b74;--line:#e6e6e8;--hover:#f3f3f4;--accent:#0b6fd3;--bull:#00b812;--bear:#f74d05;--bull-text:#00871c;--bear-text:#d93a00;--pin:#fff";
  const DARK = "--bg:#191919;--ink:#ededed;--muted:#9a9aa1;--line:#333;--hover:#262626;--accent:#5aa9ff;--bull:#1fd13a;--bear:#ff5a1f;--bull-text:#1fd13a;--bear-text:#ff6a2b;--pin:#0b0b0b";

  function sheet(text) {
    const s = new CSSStyleSheet();
    s.replaceSync(text);
    return s;
  }

  root.DipGodCard = { t: t, app: app, el: el, card: card, wait: wait, load: load, signal: signal, logo: logo, ask: ask, date: date, pct: pct, tone: tone, sheet: sheet, CSS: CSS, LIGHT: LIGHT, DARK: DARK };
})(globalThis);
