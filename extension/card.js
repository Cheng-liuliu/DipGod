/* The stock card, shared by the hover card and the popup. Built node by node:
   sites such as X forbid inline HTML and styles. */
(function (root) {
  "use strict";
  const SVG = "http://www.w3.org/2000/svg", W = 300, H = 112, PAD = 18;
  const LABEL = { buy: "Buy signal", sell: "Sell signal" };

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

  const price = (v) => "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: v < 1 ? 4 : 2 });
  const pct = (v) => { const s = Math.abs(v).toFixed(2); return (+s === 0 ? "" : v > 0 ? "+" : "\u2212") + s + "%"; };
  const tone = (v) => (Math.abs(v) < 0.005 ? "" : v > 0 ? "up" : "down");
  function date(day) {
    const year = day.slice(0, 4) === String(new Date().getFullYear()) ? undefined : "numeric";
    return new Date(day + "T00:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: year });
  }
  const link = (t) => "https://dipgod.com/app.html#/overview?s=" + encodeURIComponent(t);

  function chart(s) {
    const lo = Math.min(...s.line), hi = Math.max(...s.line), n = s.line.length;
    const x = (i) => 6 + (i / Math.max(1, n - 1)) * (W - 12), y = (v) => H - PAD - ((v - lo) / (hi - lo || 1)) * (H - PAD * 2);
    const g = svg("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart", role: "img", "aria-label": `${s.t} price over the past year with buy and sell signals` });
    g.append(svg("path", { d: s.line.map((v, i) => (i ? "L" : "M") + x(i).toFixed(1) + "," + y(v).toFixed(1)).join(""), class: "line" }));
    // same markers as the charts on dipgod.com: buys point up from below, sells down from above
    s.marks.forEach((m) => {
      const k = m.side === "sell" ? -1 : 1, mx = x(m.i), my = y(s.line[m.i]);
      g.append(svg("polygon", { points: `${mx},${my + 5 * k} ${mx - 5},${my + 15 * k} ${mx + 5},${my + 15 * k}`, class: m.side }));
    });
    return g;
  }

  function head(t, name) {
    return el("div", "head", el("b", "", t), el("span", "name", name || ""));
  }

  function card(s, name) {
    const box = el("div", "card", head(s.t, name));
    box.append(el("div", "price", el("b", "", price(s.px)),
      s.chg == null ? null : el("span", tone(s.chg), pct(s.chg)), el("span", "day", date(s.day))));
    if (s.sig) {
      box.append(el("div", "sig", el("b", s.sig.side, LABEL[s.sig.side]), el("span", "", `${date(s.sig.day)} at ${price(s.sig.px)}`),
        s.sig.since == null ? null : el("span", "since " + tone(s.sig.since), pct(s.sig.since) + " since")));
    } else box.append(el("div", "sig", el("span", "", "No signal yet")));
    if (s.line.length > 1) box.append(chart(s), el("div", "axis", el("span", "", date(s.from)), el("span", "", date(s.day))));
    const a = el("a", "open", "Open in DipGod");
    a.href = link(s.t);
    a.target = "_blank";
    a.rel = "noopener";
    box.append(a);
    return box;
  }

  function note(t, name, text) {
    return el("div", "card", head(t, name), el("div", "note", text));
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
.up, .buy { color: var(--bull-text); fill: var(--bull); }
.down, .sell { color: var(--bear-text); fill: var(--bear); }
.chart { display: block; width: 100%; height: auto; margin-top: 6px; }
.line { fill: none; stroke: var(--ink); stroke-width: 1.5; stroke-linejoin: round; }
polygon { stroke: var(--bg); stroke-width: 1.2; }
.axis { display: flex; justify-content: space-between; color: var(--muted); font-size: 12px; }
.open { display: block; margin-top: 10px; padding: 7px 0; border-radius: 3px; background: var(--ink); color: var(--bg); text-align: center; text-decoration: none; font-weight: 600; }
.open:hover { opacity: .88; }
.open:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.note { margin: 8px 0 2px; color: var(--muted); }
`;
  const LIGHT = "--bg:#fff;--ink:#16171a;--muted:#6b6b74;--line:#e6e6e8;--accent:#0b6fd3;--bull:#00b812;--bear:#f74d05;--bull-text:#00800d;--bear-text:#c93c00";
  const DARK = "--bg:#191919;--ink:#ededed;--muted:#9a9aa1;--line:#333;--accent:#5aa9ff;--bull:#1fd13a;--bear:#ff5a1f;--bull-text:#1fd13a;--bear-text:#ff7a48";

  function sheet(text) {
    const s = new CSSStyleSheet();
    s.replaceSync(text);
    return s;
  }

  root.DipGodCard = { el: el, card: card, note: note, ask: ask, date: date, price: price, sheet: sheet, LABEL: LABEL, CSS: CSS, LIGHT: LIGHT, DARK: DARK };
})(globalThis);
