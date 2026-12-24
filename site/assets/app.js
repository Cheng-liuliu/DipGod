/* DipGod dashboard — vanilla JS, no dependencies */
(function () {
  "use strict";

  const CAT = window.DIPGOD_CATALOG;
  const I18N = window.I18N || { locales: [{ code: "en", label: "English", dir: "ltr" }], ui: { en: {} }, cats: {} };
  const NAMES = window.I18N_NAMES || {};
  const TEXT = window.I18N_TEXT || {};
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };

  if (!CAT) {
    document.body.innerHTML =
      '<div style="padding:60px;font-family:sans-serif">資料文件缺失：請先運行 <code>python3 pipeline/build.py</code>。</div>';
    return;
  }

  const IND = CAT.indicators;
  const BY_ID = Object.fromEntries(IND.map((i) => [i.id, i]));
  const LOCALES = I18N.locales;
  const STORE = "dipgod.lang";

  /* ---------------------------------------------------------------- i18n */
  let loc = detectLocale();

  function detectLocale() {
    try {
      const saved = localStorage.getItem(STORE);
      if (saved && LOCALES.some((l) => l.code === saved)) return saved;
    } catch (e) { /* private mode */ }
    // English is the product default; the browser locale is not used so that
    // every visitor sees the same first-run experience.
    return "en";
  }

  function t(key, vars) {
    const pack = I18N.ui[loc] || I18N.ui.en || {};
    const extra = I18N.extra || {};
    let s = pack[key];
    if (s == null && extra[loc]) s = extra[loc][key];
    if (s == null) s = (I18N.ui.en || {})[key];
    if (s == null && extra.en) s = extra.en[key];
    if (s == null) return key;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        s = s.replace(new RegExp("\\{" + k + "\\}", "g"), vars[k]);
      });
    }
    return s;
  }

  function catMeta(id) {
    const c = (I18N.cats[loc] || I18N.cats.en || {})[id] || (I18N.cats.en || {})[id] || ["", ""];
    return { name: c[0], desc: c[1] };
  }

  function indName(ind) {
    return (NAMES[loc] && NAMES[loc][ind.id]) || (NAMES.en && NAMES.en[ind.id]) || ind.name;
  }

  function longText(ind) {
    const L = window.I18N_LONG || {};
    const zh = (L.zh && L.zh[ind.id]) || {};
    const en = (L.en && L.en[ind.id]) || {};
    return { zh: zh, en: en };
  }
  function indDesc(ind) {
    const L = longText(ind);
    if (loc === "zh-TW" && L.zh.d) return L.zh.d;
    return L.en.d || (TEXT.en[ind.id] || {}).desc || ind.desc;
  }
  function deep(ind, field) {
    const D = window.I18N_DEEP || {};
    let e = null;
    if (loc === "zh-TW") e = (D.zh || {})[ind.id];
    else e = (D[loc] || D.en || {})[ind.id];
    if (!e || !e[field]) return "";
    return e[field];
  }

  function indRead(ind) {
    const L = longText(ind);
    if (loc === "zh-TW" && L.zh.r) return L.zh.r;
    return L.en.r || (TEXT.en[ind.id] || {}).read || ind.read;
  }

  /* ---------------------------------------------------------------- format */
  // left-to-right mark: in Arabic a leading sign would otherwise jump behind its number
  const LRM = "\u200e";
  const nf = (v, d) =>
    v == null || !isFinite(v) ? "—"
      : v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

  const UNIT_KEY = {
    "点": "unit.point", "张": "unit.contract", "十亿美元": "unit.bn", "美元": "unit.usd",
    "家": "unit.co", "人": "unit.person", "千人": "unit.kperson", "指数": "unit.index",
    "倍": "unit.mult", "%": "unit.pct", "千套": "unit.kunit",
    "万亿美元": "unit.tn", "万枚": "unit.kbtc", "枚": "unit.btc",
    "天": "unit.day", "σ": "unit.sigma"
  };

  function unitOf(ind) {
    if (!ind.unit) return "";
    const k = UNIT_KEY[ind.unit];
    return k ? t(k) : ind.unit;
  }

  function fmtValue(ind, v) {
    if (v == null) return "—";
    const dec = ind.dec != null ? ind.dec : 2;
    if (Math.abs(v) >= 100000 && dec === 0) return LRM + nf(v / 1000, 1) + "k";
    return (v < 0 ? LRM : "") + nf(v, dec);
  }

  function fmtDelta(ind, v) {
    if (v == null || !isFinite(v)) return "—";
    const s = LRM + (v > 0 ? "+" : "");
    if (ind.chg === "pct") return s + nf(v, 2) + "%";
    const suffix = ind.unit === "%" ? "pp" : "";
    return s + nf(v, ind.dec != null ? ind.dec : 2) + suffix;
  }

  // one rule everywhere: green rose, red fell. Whether that is good news is for the text to say
  function deltaClass(ind, v) {
    return v == null || Math.abs(v) < 1e-9 ? "flat" : v > 0 ? "up" : "down";
  }

  // five zones, very weak to overheated; colours follow the site-wide red = down, green = up
  const BANDS = ["var(--z0)", "var(--z1)", "var(--z2)", "var(--z3)", "var(--z4)"];
  const zoneIdx = (s) => Math.min(4, Math.max(0, Math.floor(s / 20)));
  const zoneName = (s) => t("z" + zoneIdx(s));

  /* ---------------------------------------------------------------- gauge */
  function polar(cx, cy, r, deg) {
    const a = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
  }
  function arc(cx, cy, r, a0, a1) {
    const [x0, y0] = polar(cx, cy, r, a0);
    const [x1, y1] = polar(cx, cy, r, a1);
    const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
    return `M${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 ${large} 1 ${x1.toFixed(2)},${y1.toFixed(2)}`;
  }

  /* five-segment dial shared by the composite and the crypto fear & greed index;
     only the segment the reading sits in is coloured */
  function gaugeSVG(value, bands, label, aria) {
    const cx = 150, cy = 146, r = 132;
    const ang = (v) => 180 - Math.max(0, Math.min(100, v)) * 1.8;
    let color = "var(--ink)";
    let s = `<svg class="gauge-svg" viewBox="0 0 300 168" role="img" aria-label="${esc(aria)}: ${Math.round(value)}, ${esc(label)}">`;
    bands.forEach(([a, b, c]) => {
      const on = value >= a && (value < b || b === 100);
      if (on) color = c;
      s += `<path d="${arc(cx, cy, r, ang(a) - (a ? 0.8 : 0), ang(b) + (b < 100 ? 0.8 : 0))}" fill="none"` +
        ` stroke="${on ? c : "var(--track)"}" stroke-width="10"/>`;
    });
    const [mx, my] = polar(cx, cy, r, ang(value));
    s += `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="8" fill="var(--bg)" stroke="var(--ink)" stroke-width="3"/>`;
    s += `<text class="gauge-n" x="${cx}" y="${cy - 28}" text-anchor="middle">${Math.round(value)}</text>`;
    s += `<text class="gauge-l" x="${cx}" y="${cy - 2}" text-anchor="middle" fill="${color}">${esc(label)}</text>`;
    s += `<text class="gauge-t" x="${cx - r}" y="${cy + 18}" text-anchor="middle">0</text>`;
    s += `<text class="gauge-t" x="${cx + r}" y="${cy + 18}" text-anchor="middle">100</text>`;
    return s + "</svg>";
  }

  const SUB_LABEL = {
    en: { trend: "Trend", vol: "Volatility", sentiment: "Positioning", macro: "Macro", liquidity: "Liquidity" },
    "zh-TW": { trend: "趨勢", vol: "波動率", sentiment: "情緒倉位", macro: "宏觀信用", liquidity: "流動性" },
    ja: { trend: "トレンド", vol: "ボラティリティ", sentiment: "ポジション", macro: "マクロ信用", liquidity: "流動性" },
    ko: { trend: "추세", vol: "변동성", sentiment: "포지션", macro: "거시 신용", liquidity: "유동성" },
    de: { trend: "Trend", vol: "Volatilität", sentiment: "Positionierung", macro: "Makro-Kredit", liquidity: "Liquidität" },
    fr: { trend: "Tendance", vol: "Volatilité", sentiment: "Positionnement", macro: "Crédit macro", liquidity: "Liquidité" },
    nl: { trend: "Trend", vol: "Volatiliteit", sentiment: "Positionering", macro: "Macrokrediet", liquidity: "Liquiditeit" },
    es: { trend: "Tendencia", vol: "Volatilidad", sentiment: "Posicionamiento", macro: "Crédito macro", liquidity: "Liquidez" }
  };
  const subName = (k) => (SUB_LABEL[loc] || SUB_LABEL.en)[k];

  function renderHist() {
    const h = (CAT.composite || {}).history || {};
    const rows = [["hist.prev", h.prev], ["hist.w1", h.w1], ["hist.m1", h.m1], ["hist.y1", h.y1]];
    $("#hist").innerHTML = rows.filter((r) => r[1]).map(([k, v]) =>
      `<div><div class="h-k">${t(k)}</div><div class="h-v">${v[1].toFixed(0)}<small>${zoneName(v[1])}</small></div></div>`
    ).join("");
  }

  /* one row per indicator, used wherever a short list of them is shown */
  function indTable(list, spark) {
    return `<table class="data move-list"><thead><tr><th>${t("col.name")}</th><th>${t("col.last")}</th>` +
      `<th>1M</th><th class="c-opt">1Y</th>${spark ? "<th></th>" : ""}</tr></thead><tbody>` +
      list.map((i) => `<tr class="clickable" tabindex="0" data-ind="${i.id}">
        <td class="g-name">${esc(indName(i))}</td>
        <td>${fmtValue(i, i.latest.value)} <small>${unitOf(i)}</small></td>
        <td class="${deltaClass(i, i.latest.chg_1m)}">${fmtDelta(i, i.latest.chg_1m)}</td>
        <td class="c-opt ${deltaClass(i, i.latest.chg_1y)}">${fmtDelta(i, i.latest.chg_1y)}</td>
        ${spark ? `<td class="spark-cell">${sparkline(i.spark, {})}</td>` : ""}
      </tr>`).join("") + "</tbody></table>";
  }

  const KEY_MARKETS = ["spx", "ndx", "rut", "vix", "dgs10", "dxy", "gold", "oil", "hy_oas", "btc"];

  function renderHero() {
    const comp = CAT.composite;
    if (!comp) return;
    $("#gauge").innerHTML = gaugeSVG(comp.score, BANDS.map((c, i) => [i * 20, i * 20 + 20, c]),
      zoneName(comp.score), t("comp.name"));

    const subs = comp.subs || {};
    const order = ["trend", "vol", "sentiment", "macro", "liquidity"].filter((k) => subs[k]);
    $("#subs").innerHTML = order.map((k) =>
      `<div class="cell">
         <div class="cell-k">${subName(k)}<small>${subs[k].weight}%</small></div>
         <div class="cell-v"><b>${subs[k].score.toFixed(0)}</b><span style="color:${BANDS[zoneIdx(subs[k].score)]}">${zoneName(subs[k].score)}</span></div>
         <div class="sub-track"><div class="sub-fill" style="width:${subs[k].score}%;background:${BANDS[zoneIdx(subs[k].score)]}"></div></div>
         ${subs[k].parts.map((p) => {
           const name = esc(indName(BY_ID[p.id] || { id: p.id, name: p.id }));
           return `<button class="part" data-ind="${p.id}" title="${name}"><span>${name}</span>
             <i><u style="inset-inline-start:${Math.min(98, p.score)}%;background:${BANDS[zoneIdx(p.score)]}"></u></i><b>${p.score.toFixed(0)}</b></button>`;
         }).join("")}
       </div>`).join("");

    const ranked = order.slice().sort((a, b) => subs[b].score - subs[a].score);
    const best = ranked[0], worst = ranked[ranked.length - 1];
    $("#heroNote").textContent = best && best !== worst ? t("note.parts", {
      best: subName(best), bv: subs[best].score.toFixed(0),
      worst: subName(worst), wv: subs[worst].score.toFixed(0)
    }) : "";

    renderHist();
    $("#snapshot").innerHTML = KEY_MARKETS.map((id) => BY_ID[id]).filter(Boolean).map((i) =>
      `<button class="cell" data-ind="${i.id}"><span class="cell-k">${esc(indName(i))}</span>
        <span class="cell-v"><b>${fmtValue(i, i.latest.value)}${i.unit === "%" ? "%" : ""}</b>
        <span class="${deltaClass(i, i.latest.chg_1m)}">${fmtDelta(i, i.latest.chg_1m)}</span><small>1M</small></span>
        ${sparkline(i.spark, {})}</button>`).join("");
    const st = window.DIPGOD_STATS || {};
    $("#freshness").textContent = t("data.asof", { d: st.as_of || comp.as_of });
  }

  /* the file keeps daily points for recent years and monthly ones before that; long
     ranges use one resolution throughout, or the recent years look falsely volatile */
  const monthly = (pts) => pts.filter((p, i) => !pts[i + 1] || pts[i + 1][0].slice(0, 7) !== p[0].slice(0, 7));

  let compRange = "5Y";
  function renderCompChart() {
    const comp = CAT.composite;
    if (!comp || !comp.series) return;
    const box = $("#comp-ranges");
    box.innerHTML = ["1Y", "5Y", "MAX"].map((k) =>
      `<button class="range-btn${k === compRange ? " active" : ""}" data-k="${k}">${k}</button>`).join("");
    box.querySelectorAll("button").forEach((b) => {
      b.addEventListener("click", () => { compRange = b.dataset.k; renderCompChart(); });
    });
    const pts = filterRange(comp.series, compRange);
    drawChart($("#comp-chart"), compRange === "1Y" ? pts : monthly(pts),
      { id: "composite", name: t("comp.name"), dec: 0 },
      { height: 236, lo: 0, hi: 100, lineColor: "neutral" });
  }

  /* ---------------------------------------------------------------- sparkline */
  function sparkline(pts, ind) {
    if (!pts || pts.length < 2) return "";
    const W = 240, H = 40, p = 3;
    // accepts [[date, value]] pairs or a bare value array
    const vals = pts.map((d) => (Array.isArray(d) ? d[1] : d));
    let lo = Math.min(...vals), hi = Math.max(...vals);
    if (hi === lo) { hi += 1; lo -= 1; }
    const x = (i) => p + (i * (W - 2 * p)) / (pts.length - 1);
    const y = (v) => H - p - ((v - lo) / (hi - lo)) * (H - 2 * p);
    let d = "";
    vals.forEach((v, i) => { d += (i ? "L" : "M") + x(i).toFixed(1) + "," + y(v).toFixed(1); });
    const C = chartInk();
    const color = ind.tone > 0 ? C.bull : ind.tone < 0 ? C.bear : C.axis;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <path d="${d}" fill="none" stroke="${color}" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
    </svg>`;
  }

  /* ---------------------------------------------------------------- cards */
  function card(ind) {
    const c = el("article", "card");
    c.tabIndex = 0;
    c.setAttribute("role", "button");
    c.dataset.id = ind.id;
    const pct = ind.latest.pct_5y;
    c.innerHTML = `
      <div class="card-name">${indName(ind)}</div>
      <div class="card-val"><b>${fmtValue(ind, ind.latest.value)}</b><span>${unitOf(ind)}</span>
        ${pct == null ? "" : `<span class="pctl">${t("card.pctl")} ${pct.toFixed(0)}%</span>`}</div>
      <div class="spark">${sparkline(ind.spark, {})}</div>
      ${pct == null ? "" : `<div class="pbar"><u style="inset-inline-start:${Math.min(99, pct)}%"></u></div>`}
      <div class="card-delta">
        <span class="${deltaClass(ind, ind.latest.chg_1m)}"><em>1M</em>${fmtDelta(ind, ind.latest.chg_1m)}</span>
        <span class="${deltaClass(ind, ind.latest.chg_1y)}"><em>1Y</em>${fmtDelta(ind, ind.latest.chg_1y)}</span>
      </div>`;
    c.addEventListener("click", () => openModal(ind.id));
    c.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openModal(ind.id); }
    });
    return c;
  }

  /* ---------------------------------------------------------------- sections */
  const state = { cat: null, current: null, range: "5Y", compare: "", full: false, market: null, marketKind: null, globalPeriod: "m", marketRange: "MAX", stock: null, stockTab: null, stockRange: "3Y", stockCtx: null, stockBt: null, stockSig: null, scrQ: "", scrGroup: "all", scrSort: null };

  /* the search panel finds tickers and company names: exact ticker first,
     then ticker prefix, then a word in the name */
  function stockHits(q) {
    if (!q || !SCR) return [];
    const s = q.toLowerCase();
    const rank = (r) => {
      const k = r.t.toLowerCase(), n = (r.n || "").toLowerCase();
      return k === s ? 0 : k.startsWith(s) ? 1 : n.startsWith(s) ? 2 : s.length > 2 && n.includes(" " + s) ? 3 : 9;
    };
    return SCR_ROWS.map((r) => [rank(r), r]).filter((x) => x[0] < 9)
      .sort((a, b) => a[0] - b[0] || a[1].t.localeCompare(b[1].t)).slice(0, 9).map((x) => x[1]);
  }

  function renderSections() {
    const host = $("#sections");
    host.innerHTML = "";
    let shown = 0;
    CAT.categories.forEach((cat) => {
      if (state.cat && state.cat !== cat.id) return;
      const items = IND.filter((i) => i.cat === cat.id);
      if (!items.length) return;
      shown += items.length;
      const sec = el("section", "section");
      sec.id = "cat-" + cat.id;
      sec.innerHTML = `<div class="section-head"><h2>${catMeta(cat.id).name}<span class="num">${items.length}</span></h2>
        <p>${catMeta(cat.id).desc}</p></div>`;
      const grid = el("div", "grid");
      items.forEach((i) => grid.appendChild(card(i)));
      sec.appendChild(grid);
      host.appendChild(sec);
    });
    $("#count").textContent = t("count", { n: shown, total: IND.length });
  }

  function renderChips() {
    const box = $("#chips");
    box.innerHTML = "";
    const mk = (id, name) => {
      const b = el("button", "chip" + (id === state.cat || (!id && !state.cat) ? " active" : ""), name);
      b.addEventListener("click", () => {
        box.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
        b.classList.add("active");
        state.cat = id;
        renderSections();
      });
      return b;
    };
    box.appendChild(mk(null, t("filter.all")));
    CAT.categories.forEach((c) => {
      const meta = catMeta(c.id);
      const label = (meta && meta.name) || c.name || c.id;
      box.appendChild(mk(c.id, label));
    });
  }

  /* ---------------------------------------------------------------- chart */
  const RANGES = [
    { k: "1Y", y: 1 }, { k: "3Y", y: 3 }, { k: "5Y", y: 5 },
    { k: "10Y", y: 10 }, { k: "MAX", y: 0 }
  ];

  function niceTicks(lo, hi, n) {
    const span = hi - lo;
    if (span <= 0) return [lo];
    const raw = span / n;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    const step = (norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1) * mag;
    const out = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Math.abs(v) < step * 1e-6 ? 0 : v);
    return out;
  }

  function asofArr(points, d) {
    let lo = 0, hi = points.length - 1, res = null;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (points[mid][0] <= d) { res = points[mid][1]; lo = mid + 1; } else hi = mid - 1;
    }
    return res;
  }

  /* SVG paint is written as literal attributes, so every chart resolves its own
     palette. Without this a fixed dark stroke disappears on the dark canvas and
     a fixed light grid glares on it. */
  function chartInk() {
    const dark = document.documentElement.dataset.theme === "dark";
    return {
      dark: dark,
      ink: dark ? "#ededed" : "#16171a",      // series line, hover rule, needle
      grid: dark ? "#424242" : "#dcdce0",     // horizontal rules: barely there
      axis: dark ? "#92929a" : "#75757e",     // tick and date labels
      halo: dark ? "#121212" : "#ffffff",     // marker outline = canvas colour
      band: dark ? "#ffffff" : "#16171a",     // recession / reference shading
      legend: dark ? "#d4d4d4" : "#3f3f46",
      bull: dark ? "#34c46a" : "#15803d",
      bear: dark ? "#ff6a45" : "#d1381c"
    };
  }

  function drawChart(host, pts, ind, opts) {
    opts = opts || {};
    if (!pts || pts.length < 2) {
      host.innerHTML = `<div class="chart-empty">${t("modal.error")}</div>`;
      return;
    }
    const cmpInd = opts.compareInd || null;
    const cmpPts = opts.comparePts || null;
    /* drawn at the size it is shown, so labels stay legible on a phone */
    const W = Math.max(300, Math.min(1400, host.clientWidth || 920)), H = opts.height || 330;
    host._chart = { args: [pts, ind, opts], w: host.clientWidth };
    const narrow = W < 560;
    const vals = pts.map((p) => p[1]);
    let lo = Math.min(...vals), hi = Math.max(...vals);
    const tagW = (v) => Math.ceil(textW(fmtValue(ind, v), 10.5)) + 12;
    const m = { l: cmpInd ? (narrow ? 46 : 58) : 2, t: cmpInd ? 34 : 12, b: 30,
                r: Math.max(40, tagW(lo), tagW(hi), tagW(vals[vals.length - 1])) + 6 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const pad = (hi - lo) * 0.08 || 1;
    lo -= pad; hi += pad;
    if (opts.lo != null) { lo = opts.lo; hi = opts.hi; }
    /* compact() keeps daily points for the recent years but only MONTHLY
       samples for older history. Spacing points equally by index would give
       30 years the same width as one recent year, so X follows real calendar
       time instead. All hover / drag / label lookups resolve through times[]. */
    const firstD = pts[0][0], lastD = pts[pts.length - 1][0];
    const T = (d) => Date.parse(d + "T00:00:00Z");
    const times = pts.map((p) => T(p[0]));
    const timeOK = times.every((t) => Number.isFinite(t)) &&
      times[times.length - 1] > times[0] &&
      times.every((t, i) => i === 0 || t >= times[i - 1]);
    const t0 = times[0], tSpan = timeOK ? times[times.length - 1] - t0 : 1;
    // fall back to index spacing if a series ever ships unparseable dates
    const X = timeOK ? (i) => m.l + ((times[i] - t0) / tSpan) * pw
                     : (i) => m.l + (i * pw) / (pts.length - 1);
    const Xd = (d) => m.l + ((T(d) - t0) / tSpan) * pw;
    const nearestIdx = (x) => {
      if (!timeOK) return Math.max(0, Math.min(pts.length - 1,
        Math.round(((x - m.l) / pw) * (pts.length - 1))));
      const want = t0 + ((x - m.l) / pw) * tSpan;
      let a = 0, b = times.length - 1;
      while (a < b) { const mid = (a + b) >> 1; if (times[mid] < want) a = mid + 1; else b = mid; }
      if (a > 0 && Math.abs(times[a - 1] - want) < Math.abs(times[a] - want)) a--;
      return a;
    };
    const Y = (v) => m.t + ph - ((v - lo) / (hi - lo)) * ph;
    const dec = ind.dec != null ? ind.dec : 2;
    /* a price line should stay quiet: colour is reserved for signals and for
       the measured range, so callers can force a neutral stroke */
    const C = chartInk();
    const color = opts.lineColor === "neutral" ? C.ink
      : opts.lineColor || (ind.tone > 0 ? C.bull : ind.tone < 0 ? C.bear : C.ink);
    const cColor = C.dark ? "#dfae52" : "#b07d1e";

    let cvals = [], cLo = 0, cHi = 1;
    const CY = (v) => m.t + ph - ((v - cLo) / (cHi - cLo)) * ph;
    if (cmpPts) {
      cvals = pts.map((p) => asofArr(cmpPts, p[0]));
      const nums = cvals.filter((v) => v != null);
      if (nums.length) {
        cLo = Math.min(...nums); cHi = Math.max(...nums);
        const cp = (cHi - cLo) * 0.08 || 1;
        cLo -= cp; cHi += cp;
      }
    }

    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${indName(ind)}">`;

    if (timeOK) (CAT.recessions || []).forEach(([a, b]) => {
      if (b < firstD || a > lastD) return;
      const x0 = Xd(a < firstD ? firstD : a);
      const x1 = Xd(b > lastD ? lastD : b);
      s += `<rect x="${x0.toFixed(1)}" y="${m.t}" width="${Math.max(1, x1 - x0).toFixed(1)}" height="${ph}" fill="${C.band}" opacity=".05"/>`;
    });

    // one small mark in the corner, so a shared screenshot names its source
    if (!opts.noWatermark) {
      s += `<text x="${W - m.r - 6}" y="${m.t + ph - 8}" text-anchor="end" font-size="11" fill="${C.axis}" opacity=".6">DipGod</text>`;
    }

    const lastV = vals[vals.length - 1], lastY = Y(lastV);
    const tag = (v, y, fill) => `<rect x="${W - m.r + 3}" y="${(y - 9).toFixed(1)}" width="${tagW(v)}" height="18" rx="3" fill="${fill}"/>` +
      `<text x="${W - m.r + 9}" y="${(y + 3.7).toFixed(1)}" font-size="10.5" font-weight="600" fill="${C.halo}">${fmtValue(ind, v)}</text>`;
    niceTicks(lo, hi, 5).forEach((tk) => {
      const y = Y(tk);
      if (y < m.t - 1 || y > m.t + ph + 1) return;
      s += `<line x1="${m.l}" y1="${y.toFixed(1)}" x2="${W - m.r}" y2="${y.toFixed(1)}" stroke="${C.grid}" stroke-width="1" stroke-dasharray="1 4"/>`;
      if (Math.abs(y - lastY) > 14) s += `<text x="${W - m.r + 9}" y="${(y + 3.5).toFixed(1)}" font-size="10.5" fill="${C.axis}">${nf(tk, Math.abs(tk) >= 100 ? 0 : dec)}</text>`;
    });
    if (cmpInd && cvals.some((v) => v != null)) {
      niceTicks(cLo, cHi, 5).forEach((tk) => {
        const y = CY(tk);
        if (y < m.t - 1 || y > m.t + ph + 1) return;
        s += `<text x="${m.l - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10.5" fill="${cColor}">${nf(tk, Math.abs(tk) >= 100 ? 0 : (cmpInd.dec != null ? cmpInd.dec : 2))}</text>`;
      });
    }

    let d = "";
    pts.forEach((p, i) => { d += (i ? "L" : "M") + X(i).toFixed(1) + "," + Y(p[1]).toFixed(1); });
    s += `<path d="${d}L${X(pts.length - 1).toFixed(1)},${m.t + ph} L${m.l},${m.t + ph} Z" fill="${color}" fill-opacity=".045"/>`;
    s += `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>`;

    s += tag(lastV, lastY, color);

    if (cmpInd) {
      let cd = "", started = false;
      cvals.forEach((v, i) => {
        if (v == null) { started = false; return; }
        cd += (started ? "L" : "M") + X(i).toFixed(1) + "," + CY(v).toFixed(1);
        started = true;
      });
      if (cd) s += `<path d="${cd}" fill="none" stroke="${cColor}" stroke-width="1.5" stroke-dasharray="4 3" opacity=".95"/>`;
    }

    // signals are triangles, not dots: buy points up from below the price,
    // sell points down from above it, so the marker never hides the candle
    if (opts.markers && opts.markers.length) {
      const byDate = {};
      pts.forEach((q, i) => { byDate[q[0]] = i; });
      opts.markers.forEach((mk) => {
        const i = byDate[mk.d];
        if (i == null) return;
        const mx = X(i), my = Y(pts[i][1]);
        const sell = mk.type === "sell";
        const col = sell ? C.bear : C.bull;
        const apex = Math.max(m.t + 2, Math.min(m.t + ph - 2, my + (sell ? -7 : 7)));
        const base = Math.max(m.t + 2, Math.min(m.t + ph - 2, my + (sell ? -17 : 17)));
        s += `<polygon points="${mx.toFixed(1)},${apex.toFixed(1)} ${(mx - 5).toFixed(1)},${base.toFixed(1)} ` +
          `${(mx + 5).toFixed(1)},${base.toFixed(1)}" fill="${col}" stroke="${C.halo}" stroke-width="1.2" ` +
          `stroke-linejoin="round" opacity=".95"><title>${mk.d} · ${sell ? "sell" : "buy"}</title></polygon>`;
      });
    }

    /* ticks are evenly spaced in TIME, not in point count. Long ranges get
       round calendar years at their true position; short ranges get month
       marks at equal time intervals. */
    const nlab = narrow ? 4 : 6;
    const spanYears = tSpan / (365.2425 * 86400000);
    const ticks = [];
    if (!timeOK) {
      for (let k = 0; k < nlab; k++) {
        const i = Math.round((k * (pts.length - 1)) / (nlab - 1));
        ticks.push({ x: X(i), label: pts[i][0].slice(0, pts.length > 900 ? 4 : 7) });
      }
    } else if (spanYears > 4) {
      const yr0 = new Date(t0).getUTCFullYear();
      const yr1 = new Date(t0 + tSpan).getUTCFullYear();
      let step = spanYears > 30 ? 10 : spanYears > 14 ? 5 : spanYears > 7 ? 2 : 1;
      let ys = [];
      for (let y = Math.ceil(yr0 / step) * step; y <= yr1; y += step) ys.push(y);
      while (ys.length > nlab) {
        step *= 2; ys = [];
        for (let y = Math.ceil(yr0 / step) * step; y <= yr1; y += step) ys.push(y);
      }
      ys.forEach((y) => ticks.push({
        x: m.l + ((Date.UTC(y, 0, 1) - t0) / tSpan) * pw, label: String(y)
      }));
    } else {
      for (let k = 0; k < nlab; k++) {
        const at = t0 + (k * tSpan) / (nlab - 1);
        ticks.push({ x: m.l + (k * pw) / (nlab - 1),
                     label: new Date(at).toISOString().slice(0, 7) });
      }
    }
    ticks.forEach(({ x, label }) => {
      if (x < m.l - 1 || x > m.l + pw + 1) return;
      const anchor = x < m.l + 26 ? "start" : x > m.l + pw - 26 ? "end" : "middle";
      s += `<text x="${x.toFixed(1)}" y="${H - 8}" text-anchor="${anchor}" font-size="10.5" fill="${C.axis}">${label}</text>`;
    });

    if (cmpInd) {
      const n0 = fitText(indName(ind), 11, pw * 0.42), n1 = fitText(indName(cmpInd), 11, pw * 0.42);
      const lx = m.l + 11 + textW(n0, 11) + 22;
      s += `<circle cx="${m.l + 3}" cy="${m.t - 14}" r="3.2" fill="${color}"/>`;
      s += `<text x="${m.l + 11}" y="${m.t - 10}" font-size="11" fill="${C.legend}">${esc(n0)}</text>`;
      s += `<line x1="${lx}" y1="${m.t - 14}" x2="${lx + 14}" y2="${m.t - 14}" stroke="${cColor}" stroke-width="1.5" stroke-dasharray="4 3"/>`;
      s += `<text x="${lx + 20}" y="${m.t - 10}" font-size="11" fill="${C.legend}">${esc(n1)}</text>`;
    }

    s += `<g id="sel" style="display:none">
      <rect id="selRect" y="${m.t}" height="${ph}" fill="${C.bull}" fill-opacity=".10"/>
      <path id="selPath" fill="none" stroke="${C.bull}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
      <line id="selL1" y1="${m.t}" y2="${m.t + ph}" stroke="${C.axis}" stroke-width="1" stroke-dasharray="3 3"/>
      <line id="selL2" y1="${m.t}" y2="${m.t + ph}" stroke="${C.axis}" stroke-width="1" stroke-dasharray="3 3"/>
      <circle id="selD1" r="3.8" fill="${C.halo}" stroke="${C.bull}" stroke-width="2"/>
      <circle id="selD2" r="3.8" fill="${C.halo}" stroke="${C.bull}" stroke-width="2"/>
    </g>`;
    s += `<g id="hover" style="display:none"><line id="hx" y1="${m.t}" y2="${m.t + ph}" stroke="${C.axis}" stroke-width="1" stroke-dasharray="2 3"/>
      <line id="hy" x1="${m.l}" x2="${W - m.r}" stroke="${C.axis}" stroke-width="1" stroke-dasharray="2 3"/>
      <circle id="hd" r="3.6" fill="${color}" stroke="${C.halo}" stroke-width="1.6"/>
      <circle id="hd2" r="3.2" fill="${cColor}" stroke="${C.halo}" stroke-width="1.4"/><g id="hv"></g><g id="ht"></g></g>`;
    s += `<rect id="hit" x="${m.l}" y="${m.t}" width="${pw}" height="${ph}" fill="transparent" style="cursor:crosshair"/>`;
    s += "</svg>";

    host.innerHTML = s + '<div class="tip" id="tip"></div>';
    const svg = host.querySelector("svg");
    const hit = host.querySelector("#hit");
    const tip = host.querySelector("#tip");
    const hx = host.querySelector("#hx");
    const hd = host.querySelector("#hd");
    const hd2 = host.querySelector("#hd2");
    const hy = host.querySelector("#hy"), hv = host.querySelector("#hv"), ht = host.querySelector("#ht");
    const hov = host.querySelector("#hover");
    const selG = host.querySelector("#sel");
    const selRect = host.querySelector("#selRect");
    const selPath = host.querySelector("#selPath");
    const selL1 = host.querySelector("#selL1"), selL2 = host.querySelector("#selL2");
    const selD1 = host.querySelector("#selD1"), selD2 = host.querySelector("#selD2");

    /* ---- measure tool: drag across the plot to read the change over a range */
    let selA = null, selB = null, dragging = false;

    const idxAt = (ev) => {
      const rect = svg.getBoundingClientRect();
      const mx = (ev.clientX - rect.left) * (W / rect.width);
      return nearestIdx(mx);
    };

    function clearSel() {
      selA = null; selB = null; dragging = false;
      if (selG) selG.style.display = "none";
      tip.classList.remove("on");
    }

    function drawSel() {
      if (selA == null || selB == null || !selG) return;
      const a = Math.min(selA, selB), b = Math.max(selA, selB);
      const x0 = X(a), x1 = X(b);
      const p0 = pts[a][1], p1 = pts[b][1];
      const up = p1 >= p0;
      const ink = chartInk();
      const col = up ? ink.bull : ink.bear;
      selG.style.display = "";
      selRect.setAttribute("x", x0.toFixed(1));
      selRect.setAttribute("width", Math.max(1, x1 - x0).toFixed(1));
      selRect.setAttribute("fill", col);
      selRect.setAttribute("fill-opacity", ink.dark ? ".18" : ".10");
      selL1.setAttribute("x1", x0.toFixed(1)); selL1.setAttribute("x2", x0.toFixed(1));
      selL2.setAttribute("x1", x1.toFixed(1)); selL2.setAttribute("x2", x1.toFixed(1));
      let d = "";
      for (let i = a; i <= b; i++) {
        d += (i === a ? "M" : "L") + X(i).toFixed(1) + "," + Y(pts[i][1]).toFixed(1);
      }
      selPath.setAttribute("d", d);
      selPath.setAttribute("stroke", col);
      selD1.setAttribute("cx", x0.toFixed(1)); selD1.setAttribute("cy", Y(p0).toFixed(1));
      selD1.setAttribute("stroke", col);
      selD2.setAttribute("cx", x1.toFixed(1)); selD2.setAttribute("cy", Y(p1).toFixed(1));
      selD2.setAttribute("stroke", col);

      const pct = p0 ? (p1 / p0 - 1) * 100 : 0;
      const tone = pct >= 0 ? "#4ade80" : "#ff7a6b";
      const html = '<b style="color:' + tone + '">' + (pct > 0 ? "+" : "") + pct.toFixed(2) + "%</b>" +
        "<br>" + pts[a][0] + " → " + pts[b][0] +
        "<br>" + fmtValue(ind, p0) + " → " + fmtValue(ind, p1);
      const rect = svg.getBoundingClientRect();
      tip.innerHTML = html;
      tip.style.left = Math.min(rect.width - 60, Math.max(60, ((x0 + x1) / 2 / W) * rect.width)) + "px";
      tip.style.top = (Math.min(Y(p0), Y(p1)) / H) * rect.height + "px";
      tip.classList.add("on");
      hov.style.display = "none";
    }

    function showHover(ev) {
      const rect = svg.getBoundingClientRect();
      const mx = (ev.clientX - rect.left) * (W / rect.width);
      const i = nearestIdx(mx);
      const x = X(i), y = Y(pts[i][1]);
      hov.style.display = "";
      hx.setAttribute("x1", x); hx.setAttribute("x2", x);
      hd.setAttribute("cx", x); hd.setAttribute("cy", y);
      hy.setAttribute("y1", y); hy.setAttribute("y2", y);
      hv.innerHTML = tag(pts[i][1], y, C.ink);
      const dw = textW(pts[i][0], 10.5) + 14, dx = Math.max(m.l, Math.min(W - m.r - dw, x - dw / 2));
      ht.innerHTML = `<rect x="${dx.toFixed(1)}" y="${H - 22}" width="${dw.toFixed(1)}" height="19" rx="3" fill="${C.ink}"/>` +
        `<text x="${(dx + dw / 2).toFixed(1)}" y="${H - 8.6}" text-anchor="middle" font-size="10.5" font-weight="600" fill="${C.halo}">${pts[i][0]}</text>`;
      if (!cmpInd) { hd2.style.display = "none"; tip.classList.remove("on"); return; }   // the axes already say it
      let html = `<b>${pts[i][0]}</b><br>${indName(ind)} <b>${fmtValue(ind, pts[i][1])}</b> ${unitOf(ind)}`;
      if (cmpInd && cvals[i] != null) {
        hd2.style.display = "";
        hd2.setAttribute("cx", x); hd2.setAttribute("cy", CY(cvals[i]));
        html += `<br>${indName(cmpInd)} <b>${fmtValue(cmpInd, cvals[i])}</b> ${unitOf(cmpInd)}`;
      } else {
        hd2.style.display = "none";
      }
      tip.innerHTML = html;
      tip.style.left = (x / W) * rect.width + "px";
      tip.style.top = (y / H) * rect.height + "px";
      tip.classList.add("on");
    }

    hit.addEventListener("pointerdown", (ev) => {
      /* touch keeps scrolling; the measure tool is a pointer device affordance */
      if (ev.pointerType && ev.pointerType !== "mouse") return;
      ev.preventDefault();
      dragging = true;
      selA = selB = idxAt(ev);
      try { hit.setPointerCapture(ev.pointerId); } catch (e) { /* older engines */ }
      drawSel();
    });

    hit.addEventListener("pointermove", (ev) => {
      if (dragging) { selB = idxAt(ev); drawSel(); return; }
      if (selA != null) return;              // a measured range is pinned
      showHover(ev);
    });

    hit.addEventListener("pointerup", (ev) => {
      if (!dragging) return;
      dragging = false;
      selB = idxAt(ev);
      if (selA === selB) clearSel(); else drawSel();
    });

    hit.addEventListener("pointerleave", () => {
      if (dragging) {
        dragging = false;
        if (selA === selB) clearSel(); else drawSel();
      } else if (selA == null) {
        tip.classList.remove("on");
        hov.style.display = "none";
      }
    });

    /* a second click anywhere on the plot clears the pinned range */
    hit.addEventListener("click", () => {
      if (!dragging && selA != null && selA === selB) clearSel();
    });
  }

  /* ---------------------------------------------------------------- modal */
  const seriesCache = {};
  function loadSeries(id) {
    if (seriesCache[id]) return Promise.resolve(seriesCache[id]);
    if (window.DIPGOD_SERIES && window.DIPGOD_SERIES[id]) {
      seriesCache[id] = window.DIPGOD_SERIES[id];
      return Promise.resolve(seriesCache[id]);
    }
    return new Promise((res, rej) => {
      const sc = document.createElement("script");
      sc.src = "data/series/" + id + ".js";
      sc.onload = () => {
        const d = window.DIPGOD_SERIES && window.DIPGOD_SERIES[id];
        if (d) { seriesCache[id] = d; res(d); } else rej(new Error("empty"));
      };
      sc.onerror = () => rej(new Error("load " + id));
      document.head.appendChild(sc);
    });
  }

  function filterRange(points, key) {
    const years = (RANGES.find((r) => r.k === key) || {}).y;
    if (!years) return points;
    const last = new Date(points[points.length - 1][0]);
    last.setFullYear(last.getFullYear() - years);
    const iso = last.toISOString().slice(0, 10);
    return points.filter((p) => p[0] >= iso);
  }

  const chartHeight = () => (state.full ? Math.max(400, Math.round(window.innerHeight * 0.48)) : 330);

  function paintChart() {
    const host = $("#chart");
    const ind = BY_ID[state.current];
    if (!host || !ind) return;
    const data = seriesCache[ind.id];
    if (!data) {
      host.innerHTML = `<div class="chart-empty">${t("modal.loading")}</div>`;
      return;
    }
    const pts = filterRange(data.points, state.range);
    const cid = state.compare;
    if (!cid) {
      drawChart(host, pts, ind, { height: chartHeight(), lineColor: "neutral" });
      return;
    }
    loadSeries(cid).then(() => {
      drawChart(host, pts, ind, {
        height: chartHeight(), lineColor: "neutral",
        comparePts: filterRange(seriesCache[cid].points, state.range),
        compareInd: BY_ID[cid]
      });
    }).catch(() => drawChart(host, pts, ind, { height: chartHeight(), lineColor: "neutral" }));
  }

  /* ---- dialog state lives in the URL (#/screener?s=AAPL), so refresh, sharing and
     the browser's back button all behave; ?i= indicator, ?g= market, ?s= stock */
  let sheetPushed = false, sheetFocus = null, restoring = false;

  function showSheet(param) {
    const box = $("#modal"), wasOpen = !box.hidden;
    if (!wasOpen) sheetFocus = document.activeElement;
    box.hidden = false;
    document.body.style.overflow = "hidden";
    const url = "#/" + (curRoute || routeFromHash()) + (param ? "?" + param : "");
    if (param && location.hash !== url) {
      if (wasOpen || restoring) history.replaceState(null, "", url);
      else { history.pushState(null, "", url); sheetPushed = true; }
    }
    $("#sheet").scrollTop = 0;
    paintStep();
    if (!wasOpen) $("#sheet").focus({ preventScroll: true });
  }

  /* the panel steps through whatever list it was opened from: signals, markets
     or indicators, in the order shown on the page behind it */
  const rowKey = (n) => n.dataset.t || n.dataset.fx || n.dataset.ind || n.dataset.id;
  function stepRows() {
    const kind = state.stock ? "tr[data-t]" : state.market ? (state.marketKind === "fx" ? "tr[data-fx]" : "tr[data-id]")
      : state.current ? ".card, [data-ind]" : "";
    const seen = new Set();
    return kind ? Array.from(document.querySelectorAll(kind)).filter((n) =>
      n.offsetParent && n.closest(".view") && !seen.has(rowKey(n)) && seen.add(rowKey(n))) : [];
  }
  function stepAt(rows) {
    const key = state.stock ? state.stock.t : state.market ? state.market.id : state.current;
    return rows.findIndex((n) => rowKey(n) === key);
  }
  function paintStep() {
    const rows = stepRows(), at = stepAt(rows);
    document.querySelectorAll(".row-on").forEach((n) => n.classList.remove("row-on"));
    if (at >= 0) rows[at].classList.add("row-on");
    $("#stepPrev").hidden = $("#stepNext").hidden = at < 0 || rows.length < 2;
    $("#stepPrev").disabled = at <= 0;
    $("#stepNext").disabled = at >= rows.length - 1;
  }
  function step(d) {
    const rows = stepRows(), at = stepAt(rows), n = at < 0 ? null : rows[at + d];
    if (!n) return;
    n.scrollIntoView({ block: "nearest" });
    sheetFocus = n;
    n.click();
    if ((document.activeElement || {}).disabled) $("#sheet").focus({ preventScroll: true });
  }

  function openFromHash() {
    const raw = (location.hash || "").replace(/^#\/?/, "");
    const m = /(?:\?|&)([igs])=([^&]+)/.exec(raw);
    const key = m ? m[1] : "i", id = decodeURIComponent(m ? m[2] : raw);
    restoring = true;
    if (key === "i" && BY_ID[id]) openModal(id);
    else if (key === "s" && SCR) {
      const row = SCR_ROWS.find((r) => r.t === id);
      if (row) openStockModal(row);
    } else if (key === "g" && GLOBAL) {
      const mk = GLOBAL.markets.find((x) => x.id === id), fx = GLOBAL.fx.find((x) => x.id === id);
      if (mk || fx) openMarketModal(mk || fx, mk ? "market" : "fx");
    }
    restoring = false;
  }

  function onHashChange() {
    // a bare #vix is the old link format
    const has = /[?&][igs]=/.test(location.hash) || !!BY_ID[location.hash.slice(1)];
    if (!has && !$("#modal").hidden) { sheetPushed = false; hideSheet(); }
    showRoute(routeFromHash());
    if (has) openFromHash();
  }

  function openModal(id) {
    const ind = BY_ID[id];
    if (!ind) return;
    state.stock = null;
    state.current = id;
    state.market = null;
    state.marketKind = null;
    if ($("#modal").hidden) state.range = "5Y";   // stepping keeps the range you picked
    state.compare = "";
    showSheet("i=" + id);
    renderSheet(ind);
  }

  const noteHTML = (rows) => rows.filter((x) => x[1])
    .map((x) => `<div><h4>${t(x[0])}</h4><p>${x[1]}</p></div>`).join("");

  function renderSheet(ind) {
    $("#btnFull").style.display = "";
    $("#sheetTitle").textContent = indName(ind);
    $("#sheetMeta").innerHTML =
      `<span>${catMeta(ind.cat).name}</span><span>${t("freq." + ind.freq)}</span><span>${ind.latest.date}</span>`;
    const st = ind.latest;
    const opts = IND.filter((x) => x.id !== ind.id)
      .sort((a, b) => indName(a).localeCompare(indName(b)))
      .map((x) => `<option value="${x.id}">${indName(x)}</option>`).join("");

    $("#sheetBody").innerHTML = `
      <div class="sheet-top">
        <div class="sheet-val">${fmtValue(ind, st.value)}<small>${unitOf(ind)}</small></div>
        <div class="sheet-chg">
          <span class="${deltaClass(ind, st.chg_1m)}"><em>1M</em>${fmtDelta(ind, st.chg_1m)}</span>
          <span class="${deltaClass(ind, st.chg_3m)}"><em>3M</em>${fmtDelta(ind, st.chg_3m)}</span>
          <span class="${deltaClass(ind, st.chg_1y)}"><em>1Y</em>${fmtDelta(ind, st.chg_1y)}</span>
        </div>
        <div class="ranges" id="ranges"></div>
      </div>
      <div class="chart-box" id="chart"></div>
      <div class="compare-bar">
        <label for="compare">${t("modal.compare")}</label>
        <select id="compare"><option value="">${t("modal.none")}</option>${opts}</select>
        <span id="cmp-note" hidden>${t("modal.compareNote")}</span>
      </div>
      <div class="stats">
        <div><div class="stat-k">${t("modal.pctlN", { y: st.pct_window || 5 })}</div><div class="stat-v">${st.pct_5y == null ? "—" : st.pct_5y.toFixed(0) + "%"}</div></div>
        <div><div class="stat-k">${t("modal.zN", { y: st.pct_window || 5 })}</div><div class="stat-v">${st.z_5y == null ? "—" : st.z_5y.toFixed(2)}</div></div>
        <div><div class="stat-k">${t("modal.rangeN", { y: st.pct_window || 5 })}</div><div class="stat-v">${fmtValue(ind, st.min_5y)} – ${fmtValue(ind, st.max_5y)}</div></div>
        <div><div class="stat-k">${t("modal.start")}</div><div class="stat-v">${ind.range[0]}</div></div>
      </div>
      <div class="notes">${noteHTML([["modal.def", deep(ind, "def")], ["modal.read", deep(ind, "read") || indRead(ind)]])}</div>
      ${deep(ind, "calc") || deep(ind, "caveat") ? `<details class="more"><summary>${t("notes.more")}</summary>
        <div class="notes">${noteHTML([["modal.calc", deep(ind, "calc")], ["modal.caveat", deep(ind, "caveat")]])}</div></details>` : ""}
      <div class="sheet-foot">
        <span>${t("modal.source")}: <a href="${ind.url}" target="_blank" rel="noopener">${ind.source} · ${ind.src_id}</a></span>
        <span>${t("modal.recession")}</span>
      </div>`;

    const rbox = $("#ranges");
    RANGES.forEach((r) => {
      const b = el("button", "range-btn" + (r.k === state.range ? " active" : ""), r.k);
      b.addEventListener("click", () => {
        state.range = r.k;
        rbox.querySelectorAll(".range-btn").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        paintChart();
      });
      rbox.appendChild(b);
    });

    $("#compare").value = state.compare;
    $("#cmp-note").hidden = !state.compare;
    $("#compare").addEventListener("change", (e) => {
      state.compare = e.target.value;
      $("#cmp-note").hidden = !state.compare;
      paintChart();
    });

    $("#chart").innerHTML = `<div class="chart-empty">${t("modal.loading")}</div>`;
    loadSeries(ind.id).then(paintChart).catch(() => {
      $("#chart").innerHTML = `<div class="chart-empty">${t("modal.error")}</div>`;
    });
  }

  function hideSheet() {
    const wasStock = state.stock;
    $("#modal").hidden = true;
    document.body.style.overflow = "";
    state.stock = state.stockCtx = state.stockBt = state.stockSig = null;
    state.current = state.market = state.marketKind = null;
    state.watch = false;
    state.full = false;
    $("#sheet").classList.remove("full");
    // rule edits made in the stock dialog also change the table behind it
    if (wasStock && rendered.screener) {
      paintScreener();   // the row that opened the dialog is a new element now
      if (!document.contains(sheetFocus)) sheetFocus = document.querySelector(`#scr-table tr[data-t="${wasStock.t}"]`);
    }
    document.querySelectorAll(".row-on").forEach((n) => n.classList.remove("row-on"));
    if (sheetFocus && document.contains(sheetFocus)) sheetFocus.focus({ preventScroll: true });
    sheetFocus = null;
  }

  function closeModal() {
    hideSheet();
    if (sheetPushed) { sheetPushed = false; history.back(); }
    else history.replaceState(null, "", "#/" + (curRoute || "overview"));
  }

  /* redraw whatever dialog is open after a language or theme change */
  function repaintSheet(lang) {
    if ($("#modal").hidden) return;
    if (state.current) renderSheet(BY_ID[state.current]);
    else if (state.market) openMarketModal(state.market, state.marketKind);
    else if (state.stock && lang) openStockModal(state.stock);
    /* the chart paints its own colours, so it has to be redrawn; rebuilding
       the whole sheet would throw away the tab and the range the user picked */
    else if (state.stock && state.stockSig) paintStockChart(state.stock, state.stockTab, state.stockCtx, state.stockSig);
    else if (state.watch) openWatchPanel();
  }

  /* ---------------------------------------------------------------- composite method */
  function renderMethod() {
    const comp = CAT.composite;
    if (!comp) return;
    const rows = ["trend", "vol", "sentiment", "macro", "liquidity"].filter((k) => comp.subs[k]).map((k) => {
      const names = comp.subs[k].parts.map((p) =>
        `${indName(BY_ID[p.id] || { id: p.id, name: p.id })} ${p.score.toFixed(0)}`).join(" · ");
      return `<tr><td>${subName(k)}</td><td>${names}</td></tr>`;
    }).join("");
    $("#method").innerHTML = `
      <summary>${t("method.title")}</summary>
      <p>${t("method.intro")}</p>
      <table class="mtable">
        <thead><tr><th>${t("method.th1")}</th><th>${t("method.th4")}</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p>${t("method.zones")}</p>`;
  }

  /* ---------------------------------------------------------------- locale apply */
  function applyStatic() {
    document.documentElement.lang = loc;
    document.documentElement.dir = (LOCALES.find((l) => l.code === loc) || {}).dir || "ltr";
    document.querySelectorAll("[data-i18n]").forEach((n) => {
      n.textContent = t(n.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-ph]").forEach((n) => {
      n.setAttribute("placeholder", t(n.getAttribute("data-i18n-ph")));
    });
    document.querySelectorAll("[data-i18n-title]").forEach((n) => {
      n.setAttribute("title", t(n.getAttribute("data-i18n-title")));
    });
    document.querySelectorAll("[data-i18n-label]").forEach((n) => {
      n.setAttribute("aria-label", t(n.getAttribute("data-i18n-label")));
    });
    $("#btnFull").title = t("modal.full");
    // the shell menus and the stale-data notice translate themselves
    window.DIPGOD_T = t;
    document.dispatchEvent(new Event("dipgod:lang"));
  }

  function renderAll() {
    applyStatic();
    renderHero();
    renderChips();
    renderSections();
    renderMethod();
  }

  function setLocale(code) {
    loc = code;
    try { localStorage.setItem(STORE, code); } catch (e) { /* ignore */ }
    renderAll();
    Object.keys(rendered).forEach((k) => { delete rendered[k]; });
    showRoute(curRoute);
    repaintSheet(true);
  }

  /* ---------------------------------------------------------------- modules */
  const SECTORS = window.DIPGOD_SECTORS || null;
  const GLOBAL = window.DIPGOD_GLOBAL || null;
  const RESEARCH = window.DIPGOD_RESEARCH || null;
  const PANIC = window.DIPGOD_PANIC || null;
  const HOLDINGS = window.DIPGOD_HOLDINGS || null;
  const ROUTES = ["overview", "screener", "mine", "indicators", "sectors", "global", "crypto", "holdings", "research"];
  const rendered = {};
  let filerIdx = 0;
  let baseIdx = 0;
  let panicKey = "spx";

  const pctS = (v, d) => {
    if (v == null) return "—";
    const s = v.toFixed(d == null ? 1 : d);
    return LRM + (+s === 0 ? s.replace("-", "") : (v > 0 ? "+" : "") + s) + "%";   // no "-0.0%"
  };
  const clsOf = (v) => (v == null ? "flat" : v > 0 ? "up" : v < 0 ? "down" : "flat");
  function heatBg(v) {
    if (v == null) return "transparent";
    const a = Math.min(0.4, Math.abs(v) / 12 * 0.34 + 0.05);
    return v >= 0 ? `rgba(21,128,61,${a})` : `rgba(209,56,28,${a})`;
  }
  const SECTOR_ZH = {
    "Information Technology": "資訊科技", "Energy": "能源", "Financials": "金融",
    "Health Care": "醫療保健", "Industrials": "工業", "Materials": "原材料",
    "Real Estate": "房地產", "Utilities": "公用事業", "Consumer Staples": "必需消費",
    "Consumer Discretionary": "可選消費", "Communication Services": "通訊服務",
    // the all-market list uses Nasdaq's sector names
    "Technology": "科技", "Finance": "金融", "Telecommunications": "電信",
    "Basic Materials": "基礎材料", "Miscellaneous": "其他", "Other": "其他"
  };
  const ETF_CAT_ZH = (window.DIPGOD_EXTRA && window.DIPGOD_EXTRA.categories) || {};
  const sectorName = (n) => loc === "zh-TW"
    ? (SECTOR_ZH[n] || ETF_CAT_ZH[n] || (n === "Reddit" ? "Reddit 熱議" : n)) : n;
  const MARKET_ZH = {
    us: "美國", jp: "日本", de: "德國", gb: "英國", fr: "法國", cn: "中國內地",
    hk: "中國香港", kr: "韓國", in: "印度", au: "澳大利亞", br: "巴西", ca: "加拿大"
  };
  const marketName = (m) => (loc === "zh-TW" ? MARKET_ZH[m.id] || m.name : m.name);

  /* ---------------------------------------------------------------- router */
  function routeFromHash() {
    const h = (location.hash || "").replace(/^#\/?/, "").split("?")[0];
    return ROUTES.includes(h) ? h : "overview";
  }

  let curRoute = null;

  function showRoute(r) {
    const moved = r !== curRoute;
    curRoute = r;
    ROUTES.forEach((k) => {
      const v = document.getElementById("view-" + k);
      if (v) v.hidden = k !== r;
    });
    document.querySelectorAll("[data-route]").forEach((a) => {
      a.classList.toggle("active", a.dataset.route === r);
      if (a.dataset.route === r) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
      // nine tabs do not fit a phone: bring the current one into view
      const bar = a.closest(".tabbar");
      if (bar && a.dataset.route === r) {
        const x = a.getBoundingClientRect(), y = bar.getBoundingClientRect();
        bar.scrollLeft += x.left < y.left ? x.left - y.left - 12 : x.right > y.right ? x.right - y.right + 12 : 0;
      }
    });
    if (!rendered[r]) {
      rendered[r] = true;
      if (r === "overview") { renderHero(); renderCompChart(); renderMovers(); renderTopSignals(); }
      if (r === "sectors") renderSectors();
      if (r === "crypto") renderCrypto();
      if (r === "global") renderGlobal();
      if (r === "holdings") renderHoldings();
      if (r === "screener") renderScreener();
      if (r === "mine") window.DIPGOD_ACCOUNT.render();
      if (r === "research") renderResearch();
    }
    document.title = t("nav." + r) + " · DipGod";
    $("#pageTitle").textContent = t($("#view-" + r).dataset.title);
    if (moved) { window.scrollTo(0, 0); document.querySelector(".shell-main").scrollTop = 0; }
  }

  /* ---------------------------------------------------------------- overview extras */
  /* how far a series moved in a month, as a share of its own five-year range:
     a percentage alone would put a near-zero balance or a small index on top */
  function moveSize(i) {
    const s = i.latest, span = s.max_5y - s.min_5y;
    if (s.chg_1m == null || !(span > 0) || s.pct_window < 3) return 0;
    const prev = i.chg === "pct" ? s.value / (1 + s.chg_1m / 100) : s.value - s.chg_1m;
    return Math.abs(s.value - prev) / span;
  }

  const signalsOf = (tab) => SCR_ROWS.map((s) => ({ s: s, score: 0, passed: scrScore(s, tab).passed }))
    .filter((r) => r.passed.length).sort(scrOrder(tab));

  /* one ruled cell: label, figure, and an optional share drawn as a bar */
  const statCell = (label, value, sub, share, color) =>
    `<div class="cell"><span class="cell-k" title="${esc(label)}">${label}</span><span class="cell-v"><b>${value}</b>${sub ? `<small>${sub}</small>` : ""}</span>` +
    (share == null ? "" : `<div class="sub-track"><div class="sub-fill" style="width:${share}%;background:${color || "var(--ink)"}"></div></div>`) + "</div>";

  /* the state of every stock in the pool; ETFs are left out so nothing counts twice */
  function renderBreadth(buys, sells) {
    const all = SCR.stocks, n = all.length;
    const count = (f) => all.filter(f).length;
    const share = (k) => k / n * 100;
    const up = count((s) => s.chg > 0), down = count((s) => s.chg < 0), above = count((s) => s.d200 > 0);
    const high = count((s) => s.dd52 != null && s.dd52 >= -5), low = count((s) => s.rsi != null && s.rsi < 30);
    const num = (k) => k.toLocaleString("en-US"), pc = (k) => share(k).toFixed(0) + "%";
    $("#breadth").innerHTML =
      statCell(t("ov.up"), num(up), pc(up), share(up), "var(--bull)") + statCell(t("ov.down"), num(down), pc(down), share(down), "var(--bear)") +
      statCell(t("ov.above"), pc(above), num(above), share(above)) + statCell(t("ov.high"), num(high), pc(high), share(high)) +
      statCell(t("ov.low"), num(low), pc(low), share(low)) +
      `<a class="cell" href="#/screener"><span class="cell-k">${t("scr.title")}</span><span class="cell-v"><b class="up">${buys}</b><small>${t("scr.buy")}</small></span>
        <span class="cell-v"><b class="down">${sells}</b><small>${t("scr.sell")}</small></span></a>`;

    // one-point bins; everything past five points either way shares the end bars
    const bins = new Array(12).fill(0);
    all.forEach((s) => { if (s.chg != null) bins[Math.max(0, Math.min(11, Math.floor(s.chg) + 6))]++; });
    const W = 420, H = 312, top = 18, base = H - 20, mx = Math.max(...bins), w = W / 12, C = chartInk();
    $("#ov-dist").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t("ov.dist"))}">` + bins.map((k, i) => {
      const h = k / mx * (base - top), x = i * w;
      return `<rect x="${(x + 1).toFixed(1)}" y="${(base - h).toFixed(1)}" width="${(w - 2).toFixed(1)}" height="${h.toFixed(1)}" fill="${i < 6 ? C.bear : C.bull}"/>` +
        `<text x="${(x + w / 2).toFixed(1)}" y="${(base - h - 5).toFixed(1)}" text-anchor="middle" font-size="11" fill="${C.legend}">${k}</text>`;
    }).join("") + [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((v, i) =>
      `<text x="${((i + 1) * w).toFixed(1)}" y="${H - 5}" text-anchor="middle" font-size="11" fill="${C.axis}">${v > 0 ? "+" : ""}${v}${v ? "%" : ""}</text>`).join("") + "</svg>";
  }

  /* sectors and indices side by side on one colour scale */
  function renderHeatStrips() {
    const cols = [["d", "1D"], ["w", "1W"], ["m", "1M"], ["m3", "3M"]];
    const table = (rows) => '<table class="data heat mini"><thead><tr><th></th>' + cols.map((c) => "<th>" + c[1] + "</th>").join("") + "</tr></thead><tbody>" +
      rows.map((r) => `<tr><td class="g-name">${esc(r.n)}</td>` + cols.map(([k]) =>
        `<td class="heat-cell" style="background:${heatBg(r.ret[k])}">${pctS(r.ret[k], 1)}</td>`).join("") + "</tr>").join("") + "</tbody></table>";
    const by = (a, b) => (b.ret.m || 0) - (a.ret.m || 0);
    if (SECTORS) $("#ov-sectors").innerHTML = table(SECTORS.sectors.slice().sort(by).map((s) => ({ n: sectorName(s.name), ret: s.ret })));
    if (GLOBAL) $("#ov-global").innerHTML = table(GLOBAL.markets.slice().sort(by).slice(0, 11).map((m) => ({ n: m.index, ret: m.ret })));
  }

  /* the strongest few on each side, ranked as on the signals page */
  function renderTopSignals() {
    renderHeatStrips();
    if (!SCR) return;
    const buys = signalsOf("buy"), sells = signalsOf("sell");
    renderBreadth(buys.length, sells.length);
    const rows = buys.slice(0, 5).concat(sells.slice(0, 5));
    $("#ov-signals").innerHTML = rows.length ? '<table class="scr scr-top"><thead><tr><th>' + t("scr.col.stock") + "</th><th>" +
      t("scr.col.signal") + "</th><th>" + t("scr.col.price") + "</th><th>" + t("scr.col.chg") + '</th><th class="c-w">1M</th></tr></thead><tbody>' +
      rows.map((r) => '<tr tabindex="0" data-t="' + r.s.t + '"><td>' + stockCell(r.s) + "</td><td>" +
        r.passed.map((x) => sigBadge(x.kind)).join(" ") + "</td><td>" + nf(r.s.px, 2) +
        '</td><td class="' + clsOf(r.s.chg) + '">' + pctS(r.s.chg, 2) + '</td><td class="c-w ' + clsOf(r.s.r1m) + '">' + pctS(r.s.r1m, 1) + "</td></tr>").join("") + "</tbody></table>"
      : '<p class="note">' + t("scr.empty") + "</p>";
    $("#ov-signals").querySelectorAll("tr[data-t]").forEach((tr) => {
      tr.addEventListener("click", () => openStockModal(SCR_ROWS.find((x) => x.t === tr.dataset.t)));
    });
  }

  function renderMovers() {
    // one per category, or a single volatility spike fills the list with VIX variants
    const seen = new Set();
    $("#movers").innerHTML = indTable(IND.slice().sort((a, b) => moveSize(b) - moveSize(a))
      .filter((i) => !seen.has(i.cat) && seen.add(i.cat)).slice(0, 10), true);
  }

  /* ---------------------------------------------------------------- sectors */
  function renderSectors() {
    if (!SECTORS) return;
    renderSectorMap();
    const rows = SECTORS.sectors.slice().sort((a, b) => (b.ret.m3 || 0) - (a.ret.m3 || 0));
    $("#sec-heat").innerHTML = `<table class="data heat pin">
      <thead><tr><th>${t("sectors.sector")}</th><th>1D</th><th>1W</th><th>1M</th><th>3M</th><th>6M</th>
      <th>${t("sectors.vs")}</th><th>${t("sectors.breadth")}</th><th></th></tr></thead>
      <tbody>${rows.map((s) => `<tr>
        <td class="g-name">${sectorName(s.name)}<small>${s.etf}</small></td>
        ${["d", "w", "m", "m3", "m6"].map((k) => `<td class="heat-cell" style="background:${heatBg(s.ret[k])}">${pctS(s.ret[k], 1)}</td>`).join("")}
        <td class="${clsOf(s.rel.m3)}">${pctS(s.rel.m3, 1)}</td>
        <td class="barcell">${s.breadth == null ? "—" : `<i><u style="width:${s.breadth}%"></u></i>${s.breadth.toFixed(0)}%`}</td>
        <td class="spark-cell">${sparkline(s.spark, { tone: s.ret.m3 > 0 ? 1 : -1 })}</td>
      </tr>`).join("")}</tbody></table>`;

    // RRG
    const pts = rows.map((s) => ({ s, x: s.rrg.x, y: s.rrg.y }));
    // the last few steps of each trail are enough to show direction
    const trailOf = (s) => (s.trail || []).slice(-4);
    const lim = Math.max(6, ...pts.map((p) => Math.max(Math.abs(p.x), Math.abs(p.y),
      ...trailOf(p.s).map((q) => Math.max(Math.abs(q[0]), Math.abs(q[1])))) * 1.08));
    const W = 520, H = 380, cx = W / 2, cy = H / 2, pad = 4;
    const X = (v) => cx + (v / lim) * (W / 2 - pad);
    const Y = (v) => cy - (v / lim) * (H / 2 - pad);
    const K = chartInk();
    let svg = `<svg viewBox="0 0 ${W} ${H}" class="rrg" role="img" aria-label="RRG">`;
    svg += `<line x1="${cx}" y1="${pad}" x2="${cx}" y2="${H - pad}" stroke="var(--line)"/>`;
    svg += `<line x1="${pad}" y1="${cy}" x2="${W - pad}" y2="${cy}" stroke="var(--line)"/>`;
    svg += `<text x="${cx + 8}" y="${pad + 16}" font-size="11" fill="${K.axis}">${t("sectors.leading")}</text>`;
    svg += `<text x="${cx + 8}" y="${H - pad - 8}" font-size="11" fill="${K.axis}">${t("sectors.weakening")}</text>`;
    svg += `<text x="${pad + 8}" y="${H - pad - 8}" font-size="11" fill="${K.axis}">${t("sectors.lagging")}</text>`;
    svg += `<text x="${pad + 8}" y="${pad + 16}" font-size="11" fill="${K.axis}">${t("sectors.improving")}</text>`;
    const placed = [];
    pts.forEach((p) => {
      const col = p.x >= 0 ? (p.y >= 0 ? "var(--bull)" : "var(--warn)") : (p.y >= 0 ? "var(--blue)" : "var(--bear)");
      const tr = trailOf(p.s);
      if (tr.length > 1) {
        const d = tr.map((q, i) => `${i ? "L" : "M"}${X(q[0]).toFixed(1)},${Y(q[1]).toFixed(1)}`).join("");
        svg += `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.2" opacity=".3"/>`;
      }
      const px = X(p.x), py = Y(p.y), flip = px > W - 60;
      let ly = py + 4;
      for (let k = 1; k < 7 && placed.some((q) => Math.abs(q[0] - px) < 38 && Math.abs(q[1] - ly) < 12); k++) {
        ly = py + 4 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 12;
      }
      placed.push([px, ly]);
      svg += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4.5" fill="${col}"><title>${esc(sectorName(p.s.name))}</title></circle>`;
      svg += `<text x="${(px + (flip ? -8 : 8)).toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${flip ? "end" : "start"}" font-size="11" fill="${K.legend}">${p.s.etf}</text>`;
    });
    svg += "</svg>";
    $("#sec-rrg").innerHTML = svg;

  }

  /* ---------------------------------------------------------------- crypto */
  function renderCrypto() {
    renderFng();
    const first = ["btc", "btc_dominance", "usdt_dominance", "alt_season"];
    const at = (i) => (first.indexOf(i.id) + 1) || 99;
    const grid = $("#crypto-grid");
    grid.innerHTML = "";
    IND.filter((i) => i.cat === "crypto").sort((a, b) => at(a) - at(b)).forEach((i) => grid.appendChild(card(i)));
  }

  /* ---------------------------------------------------------------- global */
  const GPERIODS = [["d", "1D"], ["w", "1W"], ["m", "1M"], ["m3", "3M"],
                    ["m6", "6M"], ["ytd", "YTD"], ["y1", "1Y"]];

  function renderGlobal() {
    if (GLOBAL) paintGlobal();
  }

  function paintGlobal() {
    const p = state.globalPeriod;
    const rows = GLOBAL.markets.slice().sort((x, y) => {
      const xv = x.ret[p], yv = y.ret[p];
      return (yv == null ? -1e9 : yv) - (xv == null ? -1e9 : xv);
    });

    /* the table is the heatmap: click a period to sort by it */
    $("#global-table").innerHTML = '<table class="data heat pin"><thead><tr><th>' + t("global.market") + "</th>" +
      GPERIODS.map(([k, name]) => "<th" + (k === p ? ' aria-sort="descending"' : "") + '><button data-p="' + k + '">' +
        name + (k === p ? " ↓" : "") + "</button></th>").join("") +
      "<th>" + t("col.ma200") + "</th><th></th></tr></thead><tbody>" +
      rows.map((m) => '<tr class="clickable" tabindex="0" data-id="' + m.id + '">' +
        '<td class="g-name">' + esc(marketName(m)) + "<small>" + esc(m.index) + "</small></td>" +
        GPERIODS.map(([k]) => '<td class="heat-cell" style="background:' + heatBg(m.ret[k]) + '">' +
          pctS(m.ret[k], 1) + "</td>").join("") +
        "<td>" + t(m.above200 ? "col.above" : "col.below") + "</td>" +
        '<td class="spark-cell">' + sparkline(m.spark, { tone: (m.ret[p] || 0) > 0 ? 1 : -1 }) + "</td></tr>").join("") +
      "</tbody></table>";
    $("#global-table").querySelectorAll("button[data-p]").forEach((b) => {
      b.addEventListener("click", () => { state.globalPeriod = b.dataset.p; paintGlobal(); });
    });
    $("#global-table").querySelectorAll("tr[data-id]").forEach((tr) => {
      tr.addEventListener("click", () => {
        const m = GLOBAL.markets.find((x) => x.id === tr.dataset.id);
        if (m) openMarketModal(m, "market");
      });
    });

    $("#fx-table").innerHTML = '<table class="data pin"><thead><tr>' +
      "<th>" + t("col.name") + "</th><th>" + t("global.rate") + "</th>" +
      "<th>1D</th><th>1W</th><th>1M</th><th>3M</th><th>YTD</th></tr></thead><tbody>" +
      GLOBAL.fx.map((f) => '<tr class="clickable" tabindex="0" data-fx="' + f.id + '">' +
        '<td class="g-name">' + esc(f.name) + "</td><td>" + f.px.toFixed(4) + "</td>" +
        ["d", "w", "m", "m3", "ytd"].map((k) => '<td class="' + clsOf(f.ret[k]) + '">' +
          pctS(f.ret[k], 2) + "</td>").join("") + "</tr>").join("") +
      "</tbody></table>";
    $("#fx-table").querySelectorAll("tr[data-fx]").forEach((tr) => {
      tr.addEventListener("click", () => {
        const f = GLOBAL.fx.find((x) => x.id === tr.dataset.fx);
        if (f) openMarketModal(f, "fx");
      });
    });
  }

  /* ---------------------------------------------------------------- holdings */
  function renderHoldings() {
    if (!HOLDINGS) return;
    paintFiler();
  }

  /* 13F names arrive in capitals: prefer the listing's own company name, and
     otherwise restore normal casing */
  let nameByTicker = null;
  const KEEP_CAPS = /^(ETF|ETN|SPDR|S&P|QQQ|ADR|ADS|PLC|LLC|LP|NV|SA|AG|SE|USA|US|UK|REIT|II|III|IV|AI|IBM|AT&T|MSCI|NYSE)$/;
  function orgName(p) {
    if (!nameByTicker) nameByTicker = Object.fromEntries(SCR_ROWS.map((r) => [r.t, r.n]));
    const raw = String(p.name || "").replace(/&amp;/g, "&");
    return (p.ticker && nameByTicker[p.ticker]) || raw.split(/\s+/).map((w) =>
      w === "ISHARES" ? "iShares" : KEEP_CAPS.test(w) ? w : w.charAt(0) + w.slice(1).toLowerCase()).join(" ");
  }
  const money = (v) => {
    const a = Math.abs(v), sign = v < 0 ? "−" : "";
    return LRM + sign + "$" + (a >= 1e12 ? (a / 1e12).toFixed(2) + "T" : a >= 1e9 ? (a / 1e9).toFixed(1) + "B" : (a / 1e6).toFixed(0) + "M");
  };

  function paintFiler() {
    const f = HOLDINGS.filers[filerIdx];
    const body = $("#holdings-body");
    if (!f) return;
    const tmSvg = holdingsTreemap(f);
    const trendSvg = aumTrendSVG(f.trend, body.clientWidth);
    const org = (p) => `<td class="g-name">${esc(orgName(p))}${p.ticker ? `<small>${p.ticker}</small>` : ""}</td>`;
    body.innerHTML = `
      <div class="filer-head">
        <div>
          <select id="filer-select" aria-label="${t("holdings.title")}">${HOLDINGS.filers.map((x, i) =>
            `<option value="${i}"${i === filerIdx ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</select>
          <p class="filer-person">${esc(f.person)} · ${f.quarter}</p>
        </div>
        <div class="filer-stats">
          <div><span>${t("holdings.value")}</span><b>${money(f.value)}</b></div>
          <div><span>${t("holdings.positions")}</span><b>${f.count.toLocaleString("en-US")}</b></div>
        </div>
      </div>
      <div class="two-col card-block">
        <section>
          <div class="block-head"><h2>${t("holdings.top")}</h2></div>
          <div class="table-wrap"><table class="data"><tbody>
            ${f.top.map((p) => `<tr>${org(p)}<td>${money(p.value)}</td><td class="barcell"><i><u style="width:${p.weight / f.top[0].weight * 100}%"></u></i>${p.weight.toFixed(1)}%</td></tr>`).join("")}
          </tbody></table></div>
        </section>
        ${f.changes.length ? `<section>
          <div class="block-head"><h2>${t("holdings.changes")}</h2></div>
          <div class="table-wrap"><table class="data"><tbody>
            ${f.changes.map((c) => `<tr>${org(c)}<td class="muted">${t("holdings." + c.action)}</td>
              <td class="${clsOf(c.dval)}">${c.dval > 0 ? LRM + "+" : ""}${money(c.dval * 1e6)}</td></tr>`).join("")}
          </tbody></table></div>
        </section>` : ""}
      </div>
      ${trendSvg ? `<section class="card-block"><div class="block-head"><h2>${t("holdings.trend")}</h2></div>${trendSvg}</section>` : ""}
      <div class="two-col card-block">
        ${tmSvg ? `<section><div class="block-head"><h2>${t("holdings.dist")}</h2></div>${tmSvg}</section>` : ""}
        <section>
          <div class="block-head"><h2>${t("holdings.mix")}</h2></div>
          ${f.sectors.map((s) => `
            <div class="bar-row">
              <span>${sectorName(s.name)}</span>
              <div class="b-track"><i style="width:${s.pct}%"></i></div>
              <span class="b-val">${s.pct}%</span>
            </div>`).join("")}
        </section>
      </div>`;
    $("#filer-select").addEventListener("change", (e) => {
      filerIdx = +e.target.value;
      paintFiler();
      $("#filer-select").focus();
    });
  }

  /* ---------------------------------------------------------------- research */
  /* ---------------------------------------------------------------- drawdown paths */
  /* x is trading days since the peak, not calendar time: every past fall is
     stacked on the same clock, so "day 33" means the same thing in 1929 and now. */

  function panicMY(d) {
    try {
      return new Intl.DateTimeFormat(loc, { month: "short", year: "numeric", timeZone: "UTC" })
        .format(new Date(d + "T00:00:00Z"));
    } catch (e) { return d.slice(0, 7); }
  }

  function panicDate(d) {
    try {
      return new Intl.DateTimeFormat(loc, { month: "short", day: "numeric", year: "numeric",
        timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
    } catch (e) { return d; }
  }

  function renderPanic() {
    const box = $("#panic-stats");
    if (!box || !PANIC || !PANIC.markets || !PANIC.markets.length) return;
    /* #/research?m=ndx deep-links a market, so a specific chart can be shared */
    const qs = (location.hash.split("?")[1] || "");
    const want = /(?:^|&)m=([a-z]+)/.exec(qs);
    if (want && PANIC.markets.some((m) => m.k === want[1])) panicKey = want[1];
    const tabs = $("#panic-tabs");
    tabs.innerHTML = PANIC.markets.map((m) =>
      `<button class="chip${m.k === panicKey ? " active" : ""}" data-k="${m.k}">${esc(m.name)}</button>`
    ).join("");
    tabs.querySelectorAll("button").forEach((b) => {
      b.addEventListener("click", () => { panicKey = b.dataset.k; renderPanic(); });
    });
    paintPanic();
  }

  function paintPanic() {
    const mk = PANIC.markets.find((m) => m.k === panicKey) || PANIC.markets[0];
    const st = mk.stats, cur = mk.current, C = chartInk();
    const blue = C.dark ? "#5aa9ff" : "#1668c7";
    const ofFalls = t("panic.ofFalls", { n: st.n });

    const cards = [];
    if (cur) {
      cards.push([t("panic.card.now"), pctS(cur.depth, 1),
        t("panic.card.highOn", { d: panicDate(cur.peak) })]);
      cards.push([t("panic.card.since"), String(cur.days),
        t("panic.sessions")]);
    }
    cards.push([t("panic.card.median"), pctS(st.medDepth, 1),
      t("panic.medianSub", { n: st.medDays })]);
    cards.push([t("panic.card.worst20"), st.worst20 + " / " + st.n, ofFalls]);
    cards.push([t("panic.card.bottomed", { n: st.nowDays }),
      st.bottomedBy + " / " + st.n, ofFalls]);

    $("#panic-stats").innerHTML = cards.map(([k, v, sub]) =>
      `<div class="pstat"><span class="k">${esc(k)}</span>` +
      `<span class="v">${v}</span><span class="s">${sub}</span></div>`).join("");

    /* ---- chart */
    const maxDay = PANIC.maxDay || 150;
    const W = 1000, H = 392;
    const m = { l: 50, r: 104, t: 20, b: 38 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const yTop = 2, yBot = -40;
    const X = (d) => m.l + Math.min(d, maxDay) / maxDay * pw;
    const Y = (v) => m.t + (yTop - v) / (yTop - yBot) * ph;
    const pathD = (p, stop) => {
      let d = "";
      for (let i = 0; i < p.length; i++) {
        if (stop != null && p[i][0] > stop) break;
        d += (i ? "L" : "M") + X(p[i][0]).toFixed(1) + "," + Y(p[i][1]).toFixed(1);
      }
      return d;
    };

    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(mk.name)}">`;
    [0, -10, -20, -30, -40].forEach((v) => {
      const y = Y(v);
      s += `<line x1="${m.l}" y1="${y.toFixed(1)}" x2="${W - m.r}" y2="${y.toFixed(1)}" stroke="${C.grid}" stroke-width="1" stroke-dasharray="1 4"/>`;
      s += `<text x="${m.l - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10.5" fill="${C.axis}">${v}%</text>`;
    });
    s += `<text x="${W - m.r + 10}" y="${(Y(-10) + 3.5).toFixed(1)}" font-size="10" fill="${C.axis}">${esc(t("panic.correction"))}</text>`;
    s += `<text x="${W - m.r + 10}" y="${(Y(-20) + 3.5).toFixed(1)}" font-size="10" fill="${C.axis}">${esc(t("panic.bear"))}</text>`;
    [0, 25, 50, 75, 100, 125, 150].forEach((d) => {
      if (d > maxDay) return;
      s += `<text x="${X(d).toFixed(1)}" y="${H - 16}" text-anchor="middle" font-size="10.5" fill="${C.axis}">${d}</text>`;
    });
    s += `<text x="${(m.l + pw / 2).toFixed(0)}" y="${H - 2}" text-anchor="middle" font-size="10.5" fill="${C.axis}">${esc(t("panic.xaxis"))}</text>`;
    s += `<defs><clipPath id="pclip"><rect x="${m.l}" y="${m.t - 6}" width="${pw}" height="${ph + 12}"/></clipPath></defs>`;

    /* stop each past line a little past its own low: the long crawl back to the
       old high is the least informative part and turns the plot into a hairball */
    s += `<g clip-path="url(#pclip)" fill="none" stroke="${C.axis}" stroke-width="1" opacity=".26">`;
    mk.past.forEach((e) => { s += `<path d="${pathD(e.path, e.days + 12)}"/>`; });
    s += "</g>";

    mk.past.forEach((e) => {
      if (e.days > maxDay || e.depth < yBot) return;
      s += `<circle cx="${X(e.days).toFixed(1)}" cy="${Y(e.depth).toFixed(1)}" r="3.1" fill="${C.halo}" ` +
        `stroke="${C.axis}" stroke-width="1.2" opacity=".8"/>`;
    });

    /* label the deepest visible falls plus the two most recent: enough to orient
       the eye without turning the plot into a word cloud */
    const visible = mk.past.filter((e) => e.days <= maxDay && e.depth >= yBot);
    const picks = [];
    visible.slice().sort((a, b) => a.depth - b.depth).slice(0, 3).forEach((e) => picks.push(e));
    visible.slice(-2).forEach((e) => { if (picks.indexOf(e) < 0) picks.push(e); });
    const placed = [];
    picks.forEach((e) => {
      if (e.days > maxDay || e.depth < yBot) return;
      const x = X(e.days) + 7, y0 = Y(e.depth) + 3.5;
      let y = y0;
      for (let k = 0; k < 5; k++) {
        if (!placed.some((p) => Math.abs(p.x - x) < 78 && Math.abs(p.y - y) < 12)) break;
        y += (k % 2 ? -1 : 1) * 13;
      }
      placed.push({ x: x, y: y });
      s += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="10.5" fill="${C.axis}">${esc(panicMY(e.low))}</text>`;
    });

    if (cur && cur.path.length) {
      s += `<path d="${pathD(cur.path)}" fill="none" stroke="${blue}" stroke-width="2.2" ` +
        `stroke-linejoin="round" stroke-linecap="round"/>`;
      const ld = cur.path[cur.path.length - 1];
      const cx = X(ld[0]), cy = Y(ld[1]);
      s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.6" fill="${blue}" ` +
        `stroke="${C.halo}" stroke-width="1.5"/>`;
      const label = t("panic.now") + " " + pctS(ld[1], 1) + ", " +
        t("panic.dayN", { n: cur.days });
      const flip = cx > m.l + pw * 0.6;
      s += `<text x="${(cx + (flip ? -10 : 10)).toFixed(1)}" y="${(cy + 4).toFixed(1)}" ` +
        `text-anchor="${flip ? "end" : "start"}" font-size="11.5" font-weight="650" fill="${blue}">${esc(label)}</text>`;
    }
    s += "</svg>";
    $("#panic-chart").innerHTML = s;

    $("#panic-legend").innerHTML =
      `<span><i style="border-color:${blue}"></i>${esc(t("panic.now"))}</span>` +
      `<span><i style="border-color:${C.axis};opacity:.6"></i>${esc(t("panic.legend.past", { n: st.n }))}</span>` +
      `<span><span class="dot" style="border-color:${C.axis}"></span>${esc(t("panic.legend.low"))}</span>`;

    const extra = (st.deeperNow != null && cur)
      ? " " + t("panic.deeper", { d: st.nowDays, a: st.deeperNow, b: st.n }) : "";
    $("#panic-note").textContent = t("panic.note", { n: st.n, from: mk.from.slice(0, 4) }) + extra;
  }

  function renderResearch() {
    if (!RESEARCH) return;
    renderPanic();
    const sel = $("#base-select");
    sel.innerHTML = RESEARCH.base.map((b, i) => {
      const ind = BY_ID[b.id];
      return `<option value="${i}">${ind ? indName(ind) : b.id}</option>`;
    }).join("");
    sel.value = String(baseIdx);
    sel.onchange = () => { baseIdx = +sel.value; paintBase(); };
    paintBase();
    paintDrawdowns();

    const month = (n) => new Intl.DateTimeFormat(loc, { month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2024, n - 1, 1)));
    const mx = Math.max(...RESEARCH.seasonality.map((s) => Math.abs(s.avg || 0)));
    $("#season").innerHTML = `<div class="season">${RESEARCH.seasonality.map((s) => `
      <div class="season-col">
        <div class="s-bars"><i class="${s.avg >= 0 ? "pos" : "neg"}" style="height:${(Math.abs(s.avg || 0) / mx * (s.avg >= 0 ? 64 : 40) + 1).toFixed(0)}px"></i></div>
        <div class="s-m">${month(s.m)}</div>
        <div class="${clsOf(s.avg)}">${pctS(s.avg, 1)}</div>
        <div class="s-win">${s.win == null ? "" : s.win.toFixed(0) + "%"}</div>
      </div>`).join("")}</div>`;
  }

  /* same episodes as the chart above, so table and plot agree on how many falls
     there have been; lengths are trading days, 252 to a year */
  let ddAll = false;
  function paintDrawdowns() {
    const mk = PANIC && PANIC.markets ? (PANIC.markets.find((m) => m.k === "spx") || PANIC.markets[0]) : null;
    const rows = mk
      ? (mk.current ? [Object.assign({ now: true }, mk.current)] : []).concat(mk.past.slice().reverse())
      : RESEARCH.drawdowns.slice().reverse().map((d) => ({ peak: d.peak, low: d.trough, depth: d.depth, days: d.days, rec: d.recover_days }));
    const span = (n) => (n >= 252 ? t("u.yr", { n: (n / 252).toFixed(1) }) : t("u.d", { n: n }));
    $("#dd-list").innerHTML = `<table class="data">
      <thead><tr><th>${t("research.peak")}</th><th>${t("research.trough")}</th><th>${t("research.depth")}</th>
      <th>${t("research.days")}</th><th>${t("research.recover")}</th></tr></thead>
      <tbody>${rows.slice(0, ddAll ? rows.length : 8).map((d) => `<tr>
        <td class="g-name">${panicDate(d.peak)}</td><td>${panicDate(d.low)}</td>
        <td class="down">${d.depth.toFixed(1)}%</td><td>${span(d.days)}</td>
        <td>${d.now ? t("research.ongoing") : d.rec == null ? "—" : span(d.rec)}</td>
      </tr>`).join("")}</tbody></table>`;
    const more = $("#dd-more");
    more.hidden = rows.length <= 8;
    more.textContent = ddAll ? t("dd.less") : t("dd.all", { n: rows.length });
    more.onclick = () => { ddAll = !ddAll; paintDrawdowns(); };
  }

  function paintBase() {
    const b = RESEARCH.base[baseIdx];
    if (!b) return;
    const ind = BY_ID[b.id];
    const cur = ind ? ind.latest.value : null;
    const fmtB = (x) => (x == null ? "—" : x.toFixed(1));
    $("#base-table").innerHTML = `<table class="data base">
      <thead><tr><th>${t("research.bucket")}</th><th>N</th>
      <th>1M</th><th>3M</th><th>6M</th><th>12M</th></tr></thead>
      <tbody>${b.buckets.map((k) => {
        const hit = cur != null && (k.i === 0 ? cur < k.hi : k.i === 9 ? cur >= k.lo : cur >= k.lo && cur < k.hi);
        const cell = (f) => f ? `<span class="${clsOf(f.med)}">${pctS(f.med, 1)}</span> <small>${f.win}%</small>` : "—";
        return `<tr class="${hit ? "hit" : ""}">
          <td>${k.lo == null ? "≤ " + fmtB(k.hi) : k.hi == null ? "≥ " + fmtB(k.lo) : fmtB(k.lo) + " – " + fmtB(k.hi)}${hit ? " <small>" + t("panic.now") + "</small>" : ""}</td>
          <td class="muted">${k.n}</td>
          <td>${cell(k.fwd["1m"])}</td><td>${cell(k.fwd["3m"])}</td>
          <td>${cell(k.fwd["6m"])}</td><td>${cell(k.fwd["12m"])}</td>
        </tr>`;
      }).join("")}</tbody></table>`;
  }

  /* ---------------------------------------------------------------- treemap */
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

  /* Rough advance width: CJK glyphs are about 1em, latin about 0.55em. */
  const CJK = /[\u3400-\u9fff\uf900-\ufaff\u3000-\u303f\uff00-\uffef]/;
  const charW = (ch, fs) => (CJK.test(ch) ? fs : fs * 0.6);
  const textW = (str, fs) => {
    let w = 0;
    for (const ch of String(str)) w += charW(ch, fs);
    return w;
  };
  const fitText = (str, fs, maxW) => {
    str = String(str == null ? "" : str);
    if (textW(str, fs) <= maxW) return str;
    const ellW = charW("\u2026", fs);
    let out = "", w = 0;
    for (const ch of str) {
      const cw = charW(ch, fs);
      if (w + cw + ellW > maxW) break;
      out += ch; w += cw;
    }
    return out + "\u2026";
  };

  function treemapFill(v) {
    if (v == null) return chartInk().grid;
    const a = Math.min(0.86, 0.16 + Math.abs(v) / 10 * 0.62);
    return v >= 0 ? "rgba(21,128,61," + a.toFixed(2) + ")" : "rgba(209,56,28," + a.toFixed(2) + ")";
  }

  /* Squarified treemap: lays out `value` as area inside a W x H box. */
  function squarify(items, x0, y0, w0, h0) {
    const out = [];
    let rest = items.map((it) => Object.assign({}, it, { area: Math.max(1e-6, it.value) }));
    const total = rest.reduce((a, b) => a + b.area, 0);
    if (!total || w0 <= 0 || h0 <= 0) return out;
    const scale = (w0 * h0) / total;
    rest.forEach((r) => { r.area *= scale; });
    const worst = (row, len) => {
      const s = row.reduce((a, b) => a + b.area, 0);
      const mx = Math.max.apply(null, row.map((r) => r.area));
      const mn = Math.min.apply(null, row.map((r) => r.area));
      const l2 = len * len, s2 = s * s;
      return Math.max((l2 * mx) / s2, s2 / (l2 * mn));
    };
    let rect = { x: x0, y: y0, w: w0, h: h0 };
    let guard = 0;
    while (rest.length && rect.w > 0.5 && rect.h > 0.5 && guard++ < 400) {
      const short = Math.min(rect.w, rect.h);
      let row = [rest[0]];
      let best = worst(row, short);
      let i = 1;
      while (i < rest.length) {
        const cand = row.concat([rest[i]]);
        const wv = worst(cand, short);
        if (wv > best) break;
        row = cand; best = wv; i++;
      }
      const rsum = row.reduce((a, b) => a + b.area, 0);
      let cx = rect.x, cy = rect.y;
      if (rect.w >= rect.h) {
        const rw = rsum / rect.h;
        row.forEach((r) => {
          const rh = r.area / rw;
          out.push(Object.assign({}, r, { x: cx, y: cy, w: rw, h: rh }));
          cy += rh;
        });
        rect = { x: rect.x + rw, y: rect.y, w: rect.w - rw, h: rect.h };
      } else {
        const rh = rsum / rect.w;
        row.forEach((r) => {
          const rw = r.area / rh;
          out.push(Object.assign({}, r, { x: cx, y: cy, w: rw, h: rh }));
          cx += rw;
        });
        rect = { x: rect.x, y: rect.y + rh, w: rect.w, h: rect.h - rh };
      }
      rest = rest.slice(row.length);
    }
    return out;
  }

  let tmSeq = 0;

  function treemapSVG(items, opts) {
    opts = opts || {};
    const W = opts.W || 900, H = opts.H || 260;
    const uid = "tm" + (++tmSeq);
    const sorted = items.slice().sort((a, b) => b.value - a.value);
    const boxes = squarify(sorted, 0, 0, W, H);

    /* Clip text to its own rectangle so labels can never bleed into neighbours,
       whatever the real font metrics turn out to be. */
    let defs = "";
    boxes.forEach((b, i) => {
      defs += '<clipPath id="' + uid + "c" + i + '"><rect x="' + b.x.toFixed(1) +
        '" y="' + b.y.toFixed(1) + '" width="' + Math.max(0, b.w).toFixed(1) +
        '" height="' + Math.max(0, b.h).toFixed(1) + '"/></clipPath>';
    });

    let s = '<svg viewBox="0 0 ' + W + " " + H + '" class="tm" role="img" aria-label="' +
      esc(opts.label || "treemap") + '">';
    s += "<defs>" + defs + "</defs>";

    boxes.forEach((b, i) => {
      const fill = opts.fill ? opts.fill(b) : "#16171a";
      const tc = opts.textColor ? opts.textColor(b) : "#fff";
      s += '<rect x="' + b.x.toFixed(1) + '" y="' + b.y.toFixed(1) +
        '" width="' + Math.max(0, b.w - 1.5).toFixed(1) +
        '" height="' + Math.max(0, b.h - 1.5).toFixed(1) + '" rx="3" fill="' + fill + '">' +
        "<title>" + esc(b.tip || b.name) + "</title></rect>";

      const maxL0 = Math.max(1, Math.floor((b.h - 6) / 13));
      const maxL = b.w < 66 ? 1 : maxL0;
      const L = ((opts.label ? opts.label(b) : [b.name]) || []).slice(0, maxL);
      if (b.w > 34 && b.h > 18 && L.length) {
        const fs = Math.min(12.5, Math.max(10, Math.min(b.w / 9, b.h / (L.length + 0.7))));
        const maxW = Math.max(8, b.w - 11);
        let g = '<g clip-path="url(#' + uid + "c" + i + ')">';
        L.forEach((ln, k) => {
          const y = b.y + b.h / 2 + (k - (L.length - 1) / 2) * (fs + 2.5) + fs * 0.34;
          g += '<text x="' + (b.x + 5).toFixed(1) + '" y="' + y.toFixed(1) +
            '" font-size="' + fs.toFixed(1) + '" fill="' + tc +
            '" font-weight="' + (k === 0 ? 600 : 500) + '">' +
            esc(fitText(ln, fs, maxW)) + "</text>";
        });
        s += g + "</g>";
      }
    });
    s += "</svg>";
    return s;
  }

  /* ---------------------------------------------------------------- market modal */
  function marketSeriesFor(m, key) {
    const yrs = { "1Y": 1, "3Y": 3, "5Y": 5, "MAX": 0 }[key] || 0;
    if (!yrs || !m.series) return m.series;
    const last = m.series[m.series.length - 1][0];
    const cut = dateCutoff(last, Math.round(yrs * 365));
    const f = m.series.filter((q) => q[0] >= cut);
    return f.length > 1 ? f : m.series.slice(-260);
  }

  function drawMarketChart(m, dec) {
    const host = $("#chart");
    if (!host) return;
    const pts = marketSeriesFor(m, state.marketRange);
    const pseudo = { id: m.id, name: m.name, dec: dec, tone: (m.ret.m || 0) > 0 ? 1 : -1 };
    if (pts && pts.length > 1) drawChart(host, pts, pseudo, { height: 300 });
    else host.innerHTML = '<div class="chart-empty">' + t("modal.error") + "</div>";
  }

  function openMarketModal(m, kind) {
    const isFx = kind === "fx";
    const title = isFx ? m.name : marketName(m) + " · " + m.index;
    state.current = null;
    state.market = m;
    state.marketKind = kind;
    state.stock = null;
    showSheet("g=" + m.id);
    $("#btnFull").style.display = "none";
    $("#sheetTitle").textContent = title;
    $("#sheetMeta").innerHTML = "<span>" + esc(m.symbol) + "</span><span>" + esc(m.date) + "</span>" +
      (isFx ? "" : "<span>" + (m.above200 ? t("global.above") : t("global.below")) + "</span>");
    const dec = isFx ? 4 : (m.px >= 1000 ? 0 : 2);
    $("#sheetBody").innerHTML =
      '<div class="sheet-top">' +
        '<div class="sheet-val">' + nf(m.px, dec) + "</div>" +
        '<div class="sheet-chg">' +
          '<span class="' + clsOf(m.ret.d) + '"><em>1D</em>' + pctS(m.ret.d, 2) + "</span>" +
          '<span class="' + clsOf(m.ret.w) + '"><em>1W</em>' + pctS(m.ret.w, 1) + "</span>" +
          '<span class="' + clsOf(m.ret.m) + '"><em>1M</em>' + pctS(m.ret.m, 1) + "</span>" +
          '<span class="' + clsOf(m.ret.ytd) + '"><em>YTD</em>' + pctS(m.ret.ytd, 1) + "</span>" +
        "</div>" +
        '<div class="ranges" id="mkt-ranges"></div>' +
      "</div>" +
      '<div class="chart-box" id="chart"></div>' +
      '<div class="sheet-foot"><span>' + t("modal.source") + ": Yahoo Finance · " +
        esc(m.symbol) + "</span><span>" + t("global.note") + "</span></div>";

    const keys = ["1Y", "3Y", "5Y", "MAX"];
    const rb = $("#mkt-ranges");
    rb.innerHTML = keys.map((k) => '<button class="range-btn' +
      (k === state.marketRange ? " active" : "") + '" data-r="' + k + '">' + k + "</button>").join("");
    rb.querySelectorAll(".range-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.marketRange = btn.dataset.r;
        rb.querySelectorAll(".range-btn").forEach((x) => x.classList.remove("active"));
        btn.classList.add("active");
        drawMarketChart(m, dec);
      });
    });
    drawMarketChart(m, dec);
  }

  /* ---------------------------------------------------------------- sector treemap */
  function renderSectorMap() {
    const host = $("#sec-map");
    if (!host || !SECTORS) return;
    const items = SECTORS.sectors.map((x) => ({
      name: sectorName(x.name), etf: x.etf,
      value: Math.max(1, x.members || 1), pct: x.ret.m
    }));
    host.innerHTML = treemapSVG(items, {
      W: 520, H: 380, label: t("sectors.map"),
      fill: (b) => treemapFill(b.pct),
      textColor: (b) => (Math.abs(b.pct || 0) > 10.5 ? "#fff" : (isDark() ? "#ededed" : "#16171a")),
      tip: (b) => b.name + " " + pctS(b.pct, 1),
      label: (b) => [textW(b.name, 12.5) < b.w - 12 ? b.name : b.etf, pctS(b.pct, 1)]
    });
  }

  /* ---------------------------------------------------------------- holdings charts */
  function holdingsTreemap(f) {
    const items = (f.top || []).map((p) => ({
      name: orgName(p), ticker: p.ticker, value: Math.max(1, p.value), weight: p.weight
    }));
    if (!items.length) return "";
    const mx = Math.max.apply(null, items.map((i) => i.weight)) || 1;
    return treemapSVG(items, {
      W: 520, H: 320, label: t("holdings.dist"),
      fill: (b) => `color-mix(in srgb, var(--accent) ${Math.round(14 + 70 * (b.weight / mx))}%, var(--bg))`,
      textColor: (b) => (b.weight / mx > 0.5 ? "var(--bg)" : "var(--ink)"),
      tip: (b) => b.name + " $" + (b.value / 1e9).toFixed(2) + "B",
      label: (b) => [b.ticker || b.name, "$" + (b.value / 1e9).toFixed(1) + "B", b.weight + "%"]
    });
  }

  function aumTrendSVG(trend, width) {
    const pts = (trend || []).filter((d) => d.v > 0);
    if (pts.length < 2) return "";
    const W = Math.max(300, width || 900), H = 140, m = { l: 4, r: 4, t: 26, b: 24 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const vs = pts.map((d) => d.v);
    let lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs);
    const pad = (hi - lo) * 0.18 || 1;
    lo -= pad; hi += pad;
    const X = (i) => m.l + (i * pw) / (pts.length - 1);
    const Y = (v) => m.t + ph - ((v - lo) / (hi - lo)) * ph;
    const A = chartInk();
    let s = '<svg viewBox="0 0 ' + W + " " + H + '" class="aum" role="img" aria-label="AUM trend">';
    let d = "";
    pts.forEach((p, i) => { d += (i ? "L" : "M") + X(i).toFixed(1) + "," + Y(p.v).toFixed(1); });
    s += '<path d="' + d + "L" + X(pts.length - 1).toFixed(1) + "," + (m.t + ph) +
      " L" + m.l + "," + (m.t + ph) + ' Z" fill="' + A.ink + '" fill-opacity=".08"/>';
    s += '<path d="' + d + '" fill="none" stroke="' + A.ink + '" stroke-width="1.8"/>';
    pts.forEach((p, i) => {
      s += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(p.v).toFixed(1) + '" r="3.4" fill="' + A.ink + '"/>';
      const anc = i === 0 ? "start" : (i === pts.length - 1 ? "end" : "middle");
      s += '<text x="' + X(i).toFixed(1) + '" y="' + (Y(p.v) - 9).toFixed(1) +
        '" text-anchor="' + anc + '" font-size="11" fill="' + A.legend + '">$' + p.v.toFixed(0) + "B</text>";
      s += '<text x="' + X(i).toFixed(1) + '" y="' + (H - 7).toFixed(1) +
        '" text-anchor="' + anc + '" font-size="11" fill="' + A.axis + '">' + esc(p.q) + "</text>";
    });
    s += "</svg>";
    return s;
  }

  /* ---------------------------------------------------------------- fear & greed */
  const CRYPTO = window.DIPGOD_CRYPTO || null;
  const FNG_RANGES = [["1Y", 365], ["3Y", 1095], ["5Y", 1825], ["10Y", 3650], ["MAX", 0]];
  const FNG_BANDS = [[0, 25, "var(--z0)", "extreme_fear"], [25, 45, "var(--z1)", "fear"], [45, 55, "var(--z2)", "neutral"],
                     [55, 75, "var(--z3)", "greed"], [75, 100, "var(--z4)", "extreme_greed"]];
  let fngRange = "1Y";

  const fngKey = (v) => FNG_BANDS.find((b) => v < b[1] || b[1] === 100)[3];

  function dateCutoff(lastDate, days) {
    const ms = Date.parse(lastDate + "T00:00:00Z") - days * 86400000;
    return new Date(ms).toISOString().slice(0, 10);
  }

  function paintFngChart() {
    if (!CRYPTO) return;
    const days = (FNG_RANGES.find((r) => r[0] === fngRange) || FNG_RANGES[0])[1];
    let fpts = CRYPTO.fng_series, bpts = CRYPTO.btc_series;
    if (days) {
      const cut = dateCutoff(fpts[fpts.length - 1][0], days);
      fpts = fpts.filter((p) => p[0] >= cut);
      bpts = bpts.filter((p) => p[0] >= cut);
      if (fpts.length < 2) fpts = CRYPTO.fng_series.slice(-30);
      if (bpts.length < 2) bpts = CRYPTO.btc_series.slice(-30);
    }
    const fngInd = { id: "crypto_fng", name: t("crypto.fng"), dec: 0, tone: 0 };
    const btcInd = { id: "btc", name: "BTC (USD)", dec: 0, tone: 1 };
    drawChart($("#fng-chart"), fpts, fngInd,
      { height: 300, lo: 0, hi: 100, lineColor: "neutral", comparePts: bpts, compareInd: btcInd });
  }

  function renderFng() {
    const host = $("#fng-panel");
    if (!CRYPTO || !host) return;
    host.hidden = false;
    const now = CRYPTO.latest.value, key = fngKey(now);
    $("#fng-gauge").innerHTML = gaugeSVG(now, FNG_BANDS, t("fng." + key), t("crypto.fng"));
    const mx = Math.max.apply(null, CRYPTO.regimes.map((r) => r.pct)) || 1;
    $("#fng-regimes").innerHTML = CRYPTO.regimes.map((r) =>
      `<div class="rg-row${r.key === key ? " on" : ""}"><span>${esc(t("fng." + r.key))}</span>` +
      `<div class="rg-track"><i style="width:${(r.pct / mx * 100).toFixed(1)}%"></i></div>` +
      `<span>${r.pct.toFixed(0)}%</span></div>`).join("") +
      `<p class="note">${t("fng.share", { y: CRYPTO.fng_series[0][0].slice(0, 4) })}</p>`;
    const rb = $("#fng-ranges");
    rb.innerHTML = FNG_RANGES.map((r) =>
      '<button class="range-btn' + (r[0] === fngRange ? " active" : "") +
      '" data-k="' + r[0] + '">' + esc(t("fng.r." + r[0])) + "</button>").join("");
    rb.querySelectorAll(".range-btn").forEach((b) => {
      b.addEventListener("click", () => {
        fngRange = b.dataset.k;
        rb.querySelectorAll(".range-btn").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        paintFngChart();
      });
    });
    paintFngChart();
  }

  /* ---------------------------------------------------------------- screener */
  const SCR = window.DIPGOD_SCREENER || null;
  const EXTRA = window.DIPGOD_EXTRA || null;
  /* One deduplicated pool: individual stocks, mainstream ETFs and the Reddit
     top-100 share a ticker key. ETFs bring their own full metric row (same
     shape as a stock row, so every screen and the detail modal just work);
     a Reddit mention only adds a tag to an existing row instead of duplicating
     it. Only ~130 size-verified ETFs are shipped, not Nasdaq's 5,532 ETPs. */
  const SCR_ROWS = (() => {
    const pool = (SCR ? SCR.stocks : []).slice();
    const seen = new Set(pool.map((s) => s.t));
    ((EXTRA && EXTRA.rows) || []).forEach((r) => {
      if (!seen.has(r.t)) { pool.push(r); seen.add(r.t); }
    });
    const reddit = new Set((EXTRA && EXTRA.reddit) || []);
    return pool.map((s) => {
      const g = (s.g || []).slice();
      if (reddit.has(s.t) && g.indexOf("reddit") < 0) g.push("reddit");
      return g.length === (s.g || []).length ? s : Object.assign({}, s, { g: g });
    });
  })();
  const SCR_EV = window.DIPGOD_EVIDENCE || null;
  const SCR_KEY = "dipgod.screener";
  /* Per-stock sell thresholds are FROZEN in site/data/signal_params.js: fitted once on a
     fixed training window, never regenerated by the daily pipeline. That is
     what keeps historical markers from moving between visits. */
  const SCR_PARAMS = window.DIPGOD_PARAMS || null;
  const PARAM_PATHS = {
    rsiP: "sell.rsiP", pos52: "sell.pos52", d200: "sell.d200Min",
    exRsi: "sell.exhRsi", exDD: "sell.exhDD", sellD5: "sell.d5Max"
  };
  function setPath(obj, path, v) {
    const p = path.split(".");
    let o = obj;
    for (let i = 0; i < p.length - 1; i++) o = o[p[i]];
    o[p[p.length - 1]] = v;
  }
  function cfgFor(t) {
    const cfg = JSON.parse(JSON.stringify(SCR_DEFAULTS));
    cfg.cooldown = 10;
    if (SCR_PARAMS) {
      const rec = t ? SCR_PARAMS.stocks[t] : null;
      const name = rec ? SCR_PARAMS.preset_names[rec[0]] : SCR_PARAMS.defaults.preset;
      const p = SCR_PARAMS.presets[name];
      if (p) {
        Object.keys(PARAM_PATHS).forEach((k) => {
          const v = p.sell[k];
          if (v != null) setPath(cfg, PARAM_PATHS[k], v);
        });
        cfg.cooldown = rec ? rec[1] : (p.cooldown || 10);
      }
    }
    // thresholds the user edited in this browser still take precedence
    SCR_DEFS.forEach((d) => { if (scrDirty([d.k])) setPath(cfg, d.k, scrGet(d.k)); });
    return cfg;
  }
  let scrActive = null;
  const L2 = (zh, en) => (loc === "zh-TW" ? zh : en);

  /* Every adjustable threshold. pipeline/signal_rules.py holds the same rules
     and defaults for the backtest and the static pages; change both together. */
  const SCR_DEFS = [
    { tab: "buy", k: "buy.rsMin", zh: "一年跑贏標普 ≥ 點", en: "1Y lead over S&P ≥ pts", min: 0, max: 200, step: 5 },
    { tab: "buy", k: "buy.dipMax", zh: "距 20 日高點 ≤ %", en: "From 20d high ≤ %", min: -40, max: 0, step: 1 },
    { tab: "buy", k: "buy.d200Min", zh: "高於 200 日線 ≥ %", en: "Above 200DMA ≥ %", min: -20, max: 80, step: 1 },

    { tab: "sell", k: "sell.rsiP", zh: "RSI 分位 ≥", en: "RSI percentile ≥", min: 50, max: 100, step: 1 },
    { tab: "sell", k: "sell.pos52", zh: "52 週區間位置 ≥", en: "52w range ≥", min: 50, max: 100, step: 1 },
    { tab: "sell", k: "sell.d200Min", zh: "高於 200 日線 ≥ %", en: "Above 200DMA ≥ %", min: 0, max: 80, step: 1 },
    { tab: "sell", k: "sell.exhRsi", zh: "轉弱 RSI ≥", en: "Exhaustion RSI ≥", min: 40, max: 90, step: 1 },
    { tab: "sell", k: "sell.exhDD", zh: "距 52 週高點 ≤ %", en: "From 52w high ≤ %", min: -30, max: 0, step: 1 },
    { tab: "sell", k: "sell.d5Max", zh: "距 5 日線 ≤ %", en: "Below 5DMA ≤ %", min: -5, max: 3, step: 0.5 },
    { tab: "sell", k: "sell.exitRs", zh: "一年相對標普 < 點", en: "1Y lead over S&P < pts", min: -100, max: 100, step: 5 },
    { tab: "sell", k: "sell.exitD200", zh: "距 200 日線 < %", en: "vs 200DMA < %", min: -40, max: 20, step: 1 }
  ];

  const SCR_DEFAULTS = {
    buy: { rsMin: 40, dipMax: -5, d200Min: 0 },
    sell: { rsiP: 73, pos52: 78, d200Min: 5, exhRsi: 58, exhDD: -12, d5Max: 0, exitRs: 0, exitD200: 0 },
    gate: {},
    limit: 50
  };

  function scrLoad() {
    try {
      const raw = localStorage.getItem(SCR_KEY);
      if (raw) {
        const o = JSON.parse(raw);
        return {
          buy: Object.assign({}, SCR_DEFAULTS.buy, o.buy || {}),
          sell: Object.assign({}, SCR_DEFAULTS.sell, o.sell || {}),
          gate: Object.assign({}, SCR_DEFAULTS.gate, o.gate || {}),
          limit: o.limit || SCR_DEFAULTS.limit
        };
      }
    } catch (e) { /* ignore */ }
    return JSON.parse(JSON.stringify(SCR_DEFAULTS));
  }
  let scrCfg = scrLoad();
  let scrTab = "all";

  function scrSave() {
    try { localStorage.setItem(SCR_KEY, JSON.stringify(scrCfg)); } catch (e) { /* ignore */ }
  }
  function scrGet(path) { return path.split(".").reduce((o, k) => (o == null ? o : o[k]), scrCfg); }
  function scrSet(path, v) {
    const p = path.split(".");
    let o = scrCfg;
    for (let i = 0; i < p.length - 1; i++) o = o[p[i]];
    o[p[p.length - 1]] = v;
  }
  function scrDef(k) { return SCR_DEFS.find((d) => d.k === k) || { min: 0, max: 100, step: 1, zh: k, en: k }; }

  function scrDefaultOf(k) {
    return k.split(".").reduce((o, p) => (o == null ? o : o[p]), SCR_DEFAULTS);
  }
  function scrResetPaths(paths) {
    paths.forEach((k) => {
      const dv = scrDefaultOf(k);
      if (dv !== undefined) scrSet(k, dv);
    });
    scrSave();
  }
  /* true when any of the given paths differ from the shipped default */
  function scrDirty(paths) {
    return paths.some((k) => scrGet(k) !== scrDefaultOf(k));
  }

  const RESET_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true">' +
    '<path d="M3.2 6.4A5.2 5.2 0 1 1 3 9.4"/><path d="M3 2.9v3.7h3.7"/></svg>';

  function scrParams(tab) {
    return SCR_DEFS.filter((d) => d.tab === tab);
  }

  /* Rule definitions: chip text, config paths, setup test, same-day turn.
     `pass` is the setup; `turn` is what must happen in the session itself. */
  const COOL_TREND = 20;
  const lead = (s) => (s.rs12 == null ? "—" : (s.rs12 > 0 ? "+" : "") + Math.round(s.rs12));
  function scrRules(tab) {
    const c = scrActive || scrCfg;
    if (tab === "buy") return [
      { kind: "strong", p: ["buy.rsMin", "buy.dipMax", "buy.d200Min"], cool: COOL_TREND,
        chip: (s) => L2("一年相對標普 ", "1Y vs S&P ") + lead(s) + L2(" 點 · 距 20 日高點 ", " pts · from 20d high ") + pctS(s.offHigh, 1),
        pass: (s) => s.rs12 != null && s.rs12 > c.buy.rsMin && s.offHigh != null && s.offHigh <= c.buy.dipMax &&
          s.d200 != null && s.d200 > c.buy.d200Min,
        turn: (s) => s.d5 != null && s.d5 > 0 && s.d5p != null && s.d5p <= 0 }
    ];
    const down = (s) => s.chg != null && s.chg < 0 && s.d5 != null && s.d5 <= c.sell.d5Max;
    const gone = (rs, d200) => rs != null && rs < c.sell.exitRs && d200 != null && d200 < c.sell.exitD200;
    return [
      { kind: "exit", p: ["sell.exitRs", "sell.exitD200"], cool: COOL_TREND,
        chip: (s) => L2("一年相對標普 ", "1Y vs S&P ") + lead(s) + L2(" 點 · ", " pts · ") + pctS(s.d200, 1) + " " + L2("對 200 日線", "vs 200D"),
        pass: (s) => gone(s.rs12, s.d200),
        turn: (s) => !gone(s.rs12p, s.d200p) },
      { kind: "over", p: ["sell.rsiP", "sell.pos52", "sell.d200Min"],
        chip: (s) => "RSI " + s.rsi + " · " + pctS(s.d200, 1) + " " + L2("對 200 日線", "vs 200D"),
        pass: (s) => s.rsiP != null && s.rsiP >= c.sell.rsiP &&
          s.pos52 != null && s.pos52 >= c.sell.pos52 &&
          s.d200 != null && s.d200 >= c.sell.d200Min,
        turn: down },
      { kind: "weak", p: ["sell.exhRsi", "sell.exhDD"],
        chip: (s) => L2("距高點 ", "from high ") + pctS(s.dd52, 1),
        pass: (s) => s.rsi != null && s.rsi >= c.sell.exhRsi &&
          s.dd52 != null && s.dd52 >= c.sell.exhDD,
        turn: down }
    ];
  }

  /* A setup alone is not a signal: the session has to turn as well. */
  function scrScore(s, tab) {
    // daySnap() has no ticker; keep the rule set already chosen by the caller
    if (s && s.t) scrActive = cfgFor(s.t);
    const passed = scrRulesFor(tab).filter((r) => r.pass(s) && r.turn(s));
    return { score: passed.length ? 100 : 0, passed: passed };
  }

  /* the signal badge: which setup produced this row */
  function sigBadge(kind, tab) {
    const map = {
      strong: ["scr.sig.strong", "up"], exit: ["scr.sig.exit", "down"],
      over: ["scr.sig.over", "down"], weak: ["scr.sig.weak", "down"]
    };
    const m = map[kind];
    if (!m) return '<span class="muted">—</span>';
    return '<span class="sig-tag ' + m[1] + '">' + esc(t(m[0])) + "</span>";
  }

  /* In the modal the score is binary now, so show the signal instead of a bar. */
  function sigStateHTML(sc, tab) {
    if (!sc || sc.score < MARKER_MIN) return '<span class="sig-none">' + esc(t("scr.sig.none")) + "</span>";
    return sc.passed
      .map((x) => sigBadge(x.kind, tab)).join(" ");
  }

  const SCR_GROUPS = [["all", "scr.grp.all"], ["sp500", "scr.grp.sp500"], ["ndx", "scr.grp.ndx"],
                      ["r1000", "scr.grp.r1000"], ["r2000", "scr.grp.r2000"],
                      ["etf", "scr.grp.etf"], ["reddit", "scr.grp.reddit"]];
  const GRP_BADGE = { sp500: "S&P", ndx: "NDX", etf: "ETF", reddit: "Reddit" };

  function renderScrGroups() {
    const box = $("#scr-groups");
    if (!box) return;
    // count from the merged pool so a stock in two groups is counted once
    // per group, and ETF / Reddit chips get their real numbers too
    const counts = { all: SCR_ROWS.length };
    SCR_ROWS.forEach((s) => new Set(s.g || []).forEach((g) => {
      if (g !== "all") counts[g] = (counts[g] || 0) + 1;
    }));
    box.innerHTML = SCR_GROUPS.map((g) => {
      const n = g[0] === "all" ? SCR_ROWS.length : (counts[g[0]] || 0);
      const tip = n.toLocaleString() + " " + L2("檔", "instruments");
      return '<button data-g="' + g[0] + '" class="' + (g[0] === state.scrGroup ? "active" : "") +
        '" data-tip="' + tip + '" aria-label="' + esc(t(g[1])) + ", " + tip + '">' + esc(t(g[1])) + "</button>";
    }).join("");
    box.querySelectorAll("button").forEach((b) => {
      b.addEventListener("click", () => {
        state.scrGroup = b.dataset.g;
        box.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
        renderScrEvidence();
        renderWatchStrip();
        paintScreener();
      });
    });
  }

  function renderScrSearch() {
    const inp = $("#scr-search");
    if (!inp || inp.dataset.bound) return;
    inp.dataset.bound = "1";
    const clear = $("#scr-search-clear");
    inp.value = state.scrQ;
    const sync = () => {
      state.scrQ = inp.value.trim();
      if (clear) clear.hidden = !state.scrQ;
      paintScreener();
    };
    inp.addEventListener("input", sync);
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { inp.value = ""; sync(); inp.blur(); }
    });
    if (clear) {
      clear.addEventListener("click", () => { inp.value = ""; sync(); inp.focus(); });
    }
  }

  /* Backtest evidence, shown inside the collapsed notes under the table.
     Rows are buy / sell / baseline so figures line up in columns. Values stay
     uncoloured: the gaps are not significant, and green/red would imply an edge. */
  const evPct = (v, d) => (v == null ? "—" : (v > 0 ? "+" : "") + v.toFixed(d == null ? 2 : d) + "%");

  function evidenceHTML(title, cols, rows, note) {
    return '<h4>' + esc(title) + '</h4><div class="table-wrap"><table class="ev-table"><thead><tr><th></th>' +
      cols.map((c) => "<th>" + esc(c) + "</th>").join("") + "</tr></thead><tbody>" +
      rows.map((r) => "<tr>" + r.map((c, i) => (i ? "<td>" : '<th scope="row">') + esc(c) +
        (i ? "</td>" : "</th>")).join("") + "</tr>").join("") +
      "</tbody></table></div><p>" + esc(note) + "</p>";
  }
  const evSides = () => (scrTab === "all" ? ["buy", "sell"] : [scrTab]);
  const evSideName = (k) => t(k === "buy" ? "scr.buy" : "scr.sell");

  /* ETF rows replay the same rules but have their own pooled track record;
     showing the individual-stock evidence under the ETF chip would be wrong. */
  function renderExtEvidence(box) {
    const ev = EXTRA && EXTRA.evidence;
    box.hidden = false;
    if (state.scrGroup === "reddit" || !ev || !ev.summary) {
      box.innerHTML = "<h4>" + t(state.scrGroup === "reddit" ? "scr.grp.reddit" : "scr.grp.etf") +
        "</h4><p>" +
        L2("沿用個股的凍結參數與買賣規則；回測口徑見「全部」分組，訊號僅作狀態標注，不構成買賣建議。",
           "Same frozen rules as individual stocks; see the All tab for the backtest. "
           + "Signals are status labels, not recommendations.") + "</p>";
      return;
    }
    const b = ev.baseline || {};
    const win = (v) => (v == null ? "—" : v + "%");
    const rows = evSides().filter((k) => ev.summary[k]).map((k) => {
      const s = ev.summary[k];
      return [evSideName(k), s.signals.toLocaleString(), win(s.win20), evPct(s.med20)];
    });
    if (!rows.length) { box.hidden = true; return; }
    rows.push([L2("隨機日", "Random day"), "—", win(b.win20), evPct(b.med20)]);
    box.innerHTML = evidenceHTML(
      L2("ETF 歷史回測（合併口徑，樣本內）", "ETF backtest (pooled, in-sample)"),
      [t("scr.ev.n"), L2("20 日勝率", "20d win"), L2("20 日中位", "20d median")], rows,
      L2("把每檔 ETF 的每次訊號合在一起統計；按 ETF 逐個平均會把小樣本放大。規則按個股制定，沒有在 ETF 上單獨驗證，僅供參考。",
         "Pooled across every signal; averaging per-ETF inflates small samples. "
         + "The rules were built on stocks and not validated on ETFs."));
  }

  function renderScrEvidence() {
    const box = $("#scr-evidence");
    if (!box) return;
    if (state.scrGroup === "etf" || state.scrGroup === "reddit") {
      renderExtEvidence(box);
      return;
    }
    const g = SCR_EV && SCR_EV.groups;
    if (!g || !g.oos) { box.hidden = true; return; }
    const row = (name, x) => [name, x.n.toLocaleString(), x.win.toFixed(0) + "%", x.beat.toFixed(0) + "%",
      evPct(x.avg, 1), evPct(x.exc, 1), String(x.days)];
    const rows = [row(L2("2023-11 起（規則沒見過的資料）", "Since Nov 2023 (unseen data)"), g.oos)];
    if (g.random) rows.push(row(L2("同期隨機買入，同樣賣點", "Random buys, same exits"), g.random));
    if (g.train) rows.push(row(L2("2023-10 以前（用來定規則）", "To Oct 2023 (used to set the rules)"), g.train));
    box.hidden = false;
    box.innerHTML = evidenceHTML(L2("買入訊號到賣出訊號的歷史結果", "Results from buy signal to sell signal"),
      [L2("筆數", "Trades"), L2("勝率", "Win rate"), L2("跑贏標普", "Beat S&P"), L2("每筆平均", "Average"),
        L2("相對標普", "vs S&P"), L2("持有交易日", "Sessions held")], rows,
      L2("訊號次日收盤成交，每筆扣 0.30% 成本，未賣出的按最新價計。相對標普的 95% 區間為 " + evPct(g.oos.ci[0], 1) + " 至 " +
           evPct(g.oos.ci[1], 1) + (g.oos.ci[0] < 0 ? "，跑贏指數還不能算確定" : "") + "。只含目前仍上市的公司，結果偏樂觀。",
         "Filled at the next close, 0.30% cost per trade, open positions at the last price. The 95% range against the S&P is " +
           evPct(g.oos.ci[0], 1) + " to " + evPct(g.oos.ci[1], 1) +
           (g.oos.ci[0] < 0 ? ", so the lead over the index is not certain" : "") +
           ". Only companies still listed today are included, which flatters the results."));
  }

  /* One deduplicated universe: individual stocks, ETFs and the Reddit top-100
     share a ticker key, so SPY (Reddit + ETF) is one row, not two. ETF buy/sell
     marks reuse the stock rules, which were not validated on ETFs. */
  let ETF_LIST = null, ETF_SIG = null, WATCH = null, EXT_LOADING = false;
  /* ~1 MB of external data is injected only when the screener page opens. */
  function ensureExtData(cb) {
    if (WATCH) { cb(); return; }
    if (EXT_LOADING) return;
    EXT_LOADING = true;
    const files = ["watchlist.js", "etf_list.js", "etf_signals.js"];
    let left = files.length;
    const done = () => {
      if (--left) return;
      WATCH = window.DIPGOD_WATCH || null;
      ETF_LIST = window.DIPGOD_ETFLIST || null;
      ETF_SIG = window.DIPGOD_ETF || null;
      EXT_LOADING = false;
      cb();
    };
    files.forEach((f) => {
      const sc = document.createElement("script");
      sc.src = "data/" + f;
      sc.onload = done;
      sc.onerror = done;     // a missing file must not leave the panel stuck
      document.head.appendChild(sc);
    });
  }

  function renderWatchStrip() {
    const box = $("#scr-etf");
    if (!box) return;
    if (!WATCH) { box.hidden = true; return; }
    box.hidden = false;
    const o = WATCH.overlap || {};
    const buys = (WATCH.etf_today || {}).buy || [];
    const sells = (WATCH.etf_today || {}).sell || [];
    const base = ETF_SIG && ETF_SIG.baseline ? ETF_SIG.baseline.win20 : null;
    const buyWin = ETF_SIG && ETF_SIG.summary && ETF_SIG.summary.buy
      ? ETF_SIG.summary.buy.win20 : null;
    const redditRows = SCR_ROWS.filter((x) => (x.g || []).includes("reddit")).length;
    const etfRows = SCR_ROWS.filter((x) => (x.g || []).includes("etf")).length;
    const listed = (ETF_LIST && ETF_LIST.listed_count) || 0;
    box.innerHTML =
      "<h4>" + L2("外部清單與訊號", "External lists & signals") + "</h4><p>" +
        L2("Reddit 熱議 100 檔，其中 " + redditRows + " 檔有行情可出訊號；主流 ETF " + etfRows +
             " 檔，今日買入" + (buys.length ? " " + buys.join("、") : "無") + "，賣出" + (sells.length ? " " + sells.join("、") : "無") +
             "。合併去重後共 " + (o.dedup_total || 0).toLocaleString() + " 檔。",
           "Reddit top 100, " + redditRows + " with enough price history for signals. " + etfRows +
             " mainstream ETFs; today's buys: " + (buys.join(", ") || "none") + "; sells: " +
             (sells.join(", ") || "none") + ". " + (o.dedup_total || 0).toLocaleString() +
             " instruments after removing duplicates.") + "</p><p>" +
        L2("Nasdaq 接口返回 " + listed.toLocaleString() + " 條「交易所交易產品」，混有 ETN、單股槓桿與結構化票據；" +
             "本站只保留按淨資產與成交量核驗過的 " + etfRows + " 檔。ETF 買入訊號合併勝率 " +
             (buyWin == null ? "—" : buyWin + "%") + "，隨機日 " + (base == null ? "—" : base + "%") +
             "；規則按個股制定，沒有在 ETF 上單獨驗證。",
           "Nasdaq's screener returns " + listed.toLocaleString() + " exchange-traded products, including ETNs, " +
             "single-stock leverage and structured notes; only " + etfRows + " funds verified by size and volume " +
             "are kept. ETF buy signals won " + (buyWin == null ? "—" : buyWin + "%") + " of the time vs " +
             (base == null ? "—" : base + "%") + " on a random day; the rules were built on stocks and not validated on ETFs.") + "</p>" +
      '<button type="button" class="link-btn" id="etf-open">' +
        L2("查看清單與訊號", "Open lists & signals") + "</button>";
    const btn = $("#etf-open");
    if (btn) btn.onclick = openWatchPanel;
  }

  function openWatchPanel() {
    state.watch = true;
    showSheet("");
    $("#btnFull").style.display = "none";
    $("#sheetTitle").textContent = L2("清單與訊號（已去重）", "Lists & signals (deduped)");
    $("#sheetMeta").innerHTML = "<span>" + esc(WATCH.as_of || "") + "</span><span>" +
      (WATCH.count || 0).toLocaleString() + L2(" 檔", " tickers") + "</span>";
    const tabs = [["all", L2("全部（去重）", "All (deduped)")],
                  ["reddit", L2("Reddit 100", "Reddit 100")],
                  ["etf", L2("ETF 訊號", "ETF signals")]];
    $("#sheetBody").innerHTML =
      '<div class="stk-bar">' +
        '<div class="seg-tabs mini" id="watch-tabs"></div>' +
        '<label class="scr-q"><input type="search" id="watch-q" autocomplete="off" placeholder="' +
          L2("搜尋代碼或名稱", "Search ticker or name") + '"></label>' +
        '<span class="muted" id="watch-count"></span>' +
      '</div>' +
      '<div class="table-wrap" id="watch-table"></div>' +
      '<p class="note">' +
        L2("三個來源按代碼合併去重：同一檔股票只占一行，來源列標明它出現在哪里。"
           + "ETF 的買入/賣出沿用個股那套規則試跑；沒有在 ETF 上單獨驗證，"
           + "不構成買賣建議。",
           "Sources are merged by ticker; each instrument appears once, with source badges. "
           + "ETF marks reuse the stock rules, which were not validated on ETFs. "
           + "They are not recommendations.") +
      '</p>';
    let view = "all";
    const tb = $("#watch-tabs");
    const paintTabs = () => {
      tb.innerHTML = tabs.map((x) => '<button data-v="' + x[0] + '" class="' +
        (x[0] === view ? "active" : "") + '">' + esc(x[1]) + '</button>').join("");
      tb.querySelectorAll("button").forEach((b) => {
        b.onclick = () => { view = b.dataset.v; paintTabs(); paint(); };
      });
    };
    const badge = (src) => {
      const parts = [];
      if (src & 1) parts.push(L2("個股", "Stock"));
      if (src & 2) parts.push("ETF");
      if (src & 4) parts.push("Reddit");
      return parts.map((p) => '<em class="mb">' + esc(p) + '</em>').join("");
    };
    const sigTag = (v) => v === "b"
      ? '<span class="sig-tag up">' + L2("買入", "Buy") + '</span>'
      : v === "s" ? '<span class="sig-tag down">' + L2("賣出", "Sell") + '</span>' : "—";
    const stats = WATCH.etf_stats || {};
    const paint = () => {
      const q = (($("#watch-q") || {}).value || "").trim().toLowerCase();
      let list = (WATCH.items || []).filter((e) => !q ||
        e[0].toLowerCase().indexOf(q) >= 0 || (e[1] || "").toLowerCase().indexOf(q) >= 0);
      if (view === "reddit") {
        list = list.filter((e) => e[2] & 4)
          .sort((a, b) => (a[3] == null ? 9999 : a[3]) - (b[3] == null ? 9999 : b[3]));
      } else if (view === "etf") {
        list = list.filter((e) => e[2] & 2).sort((a, b) => {
          const sa = stats[a[0]] || {}, sb = stats[b[0]] || {};
          return (b[6] ? 1 : 0) - (a[6] ? 1 : 0) ||
            (sb.trig || 0) - (sa.trig || 0);
        });
      }
      const top = list.slice(0, 100);
      $("#watch-count").textContent = L2("顯示 ", "showing ") + top.length + " / " +
        list.length.toLocaleString();
      $("#watch-table").innerHTML = '<table class="scr scr-watch"><thead><tr>' +
        '<th>' + L2("代碼", "Ticker") + '</th><th>' + L2("名稱", "Name") + '</th>' +
        '<th>' + L2("來源", "Sources") + '</th><th>' + L2("今日訊號", "Today") + '</th>' +
        '<th>' + L2("Reddit 排名", "Reddit #") + '</th><th>' + L2("提及", "Mentions") + '</th>' +
        '<th>' + L2("24h 前", "24h ago") + '</th>' +
        '<th>' + L2("ETF 20 日勝率", "ETF 20d win") + '</th>' +
        '</tr></thead><tbody>' + top.map((e) => {
          const st = stats[e[0]];
          return '<tr><td><span class="scr-tick">' + esc(e[0]) + '</span></td>' +
            '<td class="scr-name">' + esc(e[1] || "") + '</td>' +
            '<td>' + badge(e[2]) + '</td>' +
            '<td>' + sigTag(e[6]) + '</td>' +
            '<td>' + (e[3] == null ? "—" : e[3]) + '</td>' +
            '<td>' + (e[4] == null ? "—" : e[4]) + '</td>' +
            '<td>' + (e[5] == null ? "—" : e[5]) + '</td>' +
            '<td>' + (st && st.win != null ? st.win.toFixed(0) + "%" : "—") + '</td></tr>';
        }).join("") + '</tbody></table>';
    };
    const inp = $("#watch-q");
    if (inp) inp.addEventListener("input", paint);
    paintTabs();
    paint();
  }

  function renderScreener() {
    if (!SCR) return;
    const tabs = [["all", "scr.tab.all"], ["buy", "scr.buy"], ["sell", "scr.sell"]];
    const tb = $("#scr-tabs");
    tb.innerHTML = tabs.map((x) => '<button data-tab="' + x[0] + '" class="' + (x[0] === scrTab ? "active" : "") + '">' + t(x[1]) + "</button>").join("");
    tb.querySelectorAll("button").forEach((b) => {
      b.addEventListener("click", () => { scrTab = b.dataset.tab; renderScreener(); });
    });

    $("#scr-settings-btn").onclick = () => {
      const box = $("#scr-settings");
      box.hidden = !box.hidden;
      $("#scr-settings-btn").setAttribute("aria-expanded", String(!box.hidden));
      if (!box.hidden) renderScrParams();
    };
    renderScrParams();

    const gate2 = $("#scr-gate2-wrap");
    if (scrTab === "buy") {
      gate2.style.display = "";
      const g2 = $("#scr-gate2");
      g2.checked = !!scrCfg.gate.regime;
      g2.onchange = () => { scrCfg.gate.regime = g2.checked; scrSave(); paintScreener(); };
    } else {
      gate2.style.display = "none";
    }

    if (SCR_EV && SCR_EV.groups) {
      const a = SCR_EV.groups.oos, r = SCR_EV.groups.random;
      $("#scr-strip").innerHTML =
        statCell(t("scr.buy"), '<span class="up">' + signalsOf("buy").length + "</span>", SCR.as_of) +
        statCell(t("scr.sell"), '<span class="down">' + signalsOf("sell").length + "</span>", SCR.as_of) +
        statCell(t("ev.win"), a.win.toFixed(1) + "%", "n=" + a.n.toLocaleString("en-US"), a.win, "var(--bull)") +
        statCell(t("ev.rand"), r.win.toFixed(1) + "%", "n=" + r.n.toLocaleString("en-US"), r.win, "var(--border-strong)") +
        statCell(t("ev.exc"), pctS(a.exc, 1), "95% " + pctS(a.ci[0], 1) + " – " + pctS(a.ci[1], 1)) +
        statCell(t("ev.days"), a.days);
    }
    renderScrEvidence();
    ensureExtData(renderWatchStrip);

    /* the old per-tab gate no longer exists: confirmation is part of the rule */
    const gateWrap = $("#scr-gate-wrap");
    if (gateWrap) gateWrap.style.display = "none";

    const lim = $("#scr-limit");
    lim.value = String(scrCfg.limit);
    lim.onchange = () => { scrCfg.limit = +lim.value; scrSave(); paintScreener(); };

    renderScrGroups();
    renderScrSearch();
    paintScreener();
  }

  function renderScrParams() {
    const box = $("#scr-params");
    if (!box) return;
    // the combined list uses both rule sets, so it shows both
    box.innerHTML = (scrTab === "all" ? ["buy", "sell"] : [scrTab]).map((side) =>
      '<h3 class="scr-side">' + esc(t("scr." + side)) + "</h3>" + scrParams(side).map((p) =>
      '<label class="scr-field"><span>' + esc(L2(p.zh, p.en)) + "</span>" +
      '<input type="number" data-k="' + p.k + '" min="' + p.min + '" max="' + p.max +
      '" step="' + p.step + '" value="' + scrGet(p.k) + '"></label>').join("")).join("");
    box.querySelectorAll("input").forEach((inp) => {
      inp.onchange = () => {
        const v = parseFloat(inp.value);
        if (!isNaN(v)) { scrSet(inp.dataset.k, v); scrSave(); paintScreener(); }
      };
    });
    $("#scr-reset").onclick = () => {
      scrCfg = JSON.parse(JSON.stringify(SCR_DEFAULTS));
      scrSave(); renderScrParams(); renderScreener();
    };
  }

  function scrMatch(s) {
    if (state.scrGroup !== "all" && !(s.g || []).includes(state.scrGroup)) return false;
    if (!state.scrQ) return true;
    const q = state.scrQ.toLowerCase();
    return s.t.toLowerCase().includes(q) || (s.n || "").toLowerCase().includes(q);
  }

  /* the 1Y line is coloured by its own direction, not by today's move */
  function sparkTone(v) {
    if (!v || v.length < 2) return 0;
    const at = (d) => (Array.isArray(d) ? d[1] : d);
    return at(v[v.length - 1]) >= at(v[0]) ? 1 : -1;
  }

  function grpBadges(s) {
    return (s.g || []).filter((g) => GRP_BADGE[g])
      .map((g) => '<em class="mb">' + GRP_BADGE[g] + "</em>").join("");
  }

  const scrOrder = (tab) => (a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (tab === "sell") return (b.s.dd52 || 0) - (a.s.dd52 || 0);
    const side = (x) => (x.passed.some((r) => r.kind === "strong") ? 0 : 1);
    return side(a) - side(b) || (b.s.rs12 || 0) - (a.s.rs12 || 0);   // buys first, strongest on top
  };

  const stockCell = (s) => '<span class="scr-id"><b class="scr-tick">' + esc(s.t) + '</b><span class="scr-name">' +
    esc(s.n) + "</span>" + grpBadges(s) + "</span>";

  /* first click sorts, second reverses, third goes back to signal order */
  const sortHead = (k, label, cls) => {
    const on = state.scrSort && state.scrSort.k === k, d = on ? state.scrSort.d : 0;
    return "<th" + (cls ? ' class="' + cls + '"' : "") + (on ? ' aria-sort="' + (d > 0 ? "ascending" : "descending") + '"' : "") + '><button data-sort="' + k + '">' +
      label + (on ? (d > 0 ? " ↑" : " ↓") : "") + "</button></th>";
  };

  function paintScreener() {
    if (!SCR) return;
    const tab = scrTab;
    const rows = [];
    const looking = !!state.scrQ;
    SCR_ROWS.forEach((s) => {
      if (!scrMatch(s)) return;
      const r = scrScore(s, tab);
      // a search is a lookup, so it also returns names that fail the current screen
      if (!looking && !r.passed.length) return;
      rows.push({ s: s, score: r.score, passed: r.passed });
    });
    rows.sort(scrOrder(tab));
    const by = state.scrSort;
    if (by) {
      const v = (r) => r.s[by.k];
      rows.sort((a, b) => (v(a) == null) - (v(b) == null) ||
        by.d * (by.k === "t" ? v(a).localeCompare(v(b)) : v(a) - v(b)));
    }
    // a search is an explicit request for specific names, so do not truncate it hard
    const cap = state.scrQ ? Math.max(scrCfg.limit, 200) : scrCfg.limit;
    const top = rows.slice(0, cap);

    const asof = $("#scr-asof");
    if (asof) {
      const inGroup = state.scrGroup === "all" ? SCR_ROWS.length :
        SCR_ROWS.filter((s) => (s.g || []).includes(state.scrGroup)).length;
      asof.textContent = rows.length.toLocaleString() + " " + L2("檔", "matches") + " · " + SCR.as_of;
      asof.title = rows.length.toLocaleString() + " / " + inGroup.toLocaleString() + " " +
        L2("檔", "instruments");
    }

    if (!top.length) {
      $("#scr-table").innerHTML = '<p class="note">' + t("scr.empty") + "</p>";
      return;
    }

    $("#scr-table").innerHTML = '<table class="scr scr-main"><thead><tr>' +
      sortHead("t", t("scr.col.stock")) + "<th>" + t("scr.col.signal") + "</th>" +
      sortHead("px", t("scr.col.price")) + sortHead("chg", t("scr.col.chg")) + sortHead("r1m", "1M", "c-m") + sortHead("r12m", "1Y", "c-m") +
      sortHead("rsi", "RSI", "c-m") + sortHead("d200", "200D", "c-m") + sortHead("pos52", "52W", "c-m") + '<th class="c-sec">' + t("scr.col.sector") + "</th>" +
      '<th class="c-trig">' + t("scr.col.signals") + "</th><th class=\"c-m\"></th></tr></thead><tbody>" +
      top.map((r) => {
        const s = r.s;
        const chips = r.passed.slice(0, 4).map((x) => '<span class="scr-chip on">' + esc(x.chip(s)) + "</span>").join("");
        return '<tr tabindex="0" data-t="' + s.t + '">' +
          '<td><span class="starred">' + window.DIPGOD_ACCOUNT.star(s.t) + stockCell(s) + "</span></td>" +
          "<td>" + r.passed
            .map((x) => sigBadge(x.kind, tab)).join(" ") + "</td>" +
          "<td>" + nf(s.px, 2) + "</td>" +
          '<td class="' + clsOf(s.chg) + '">' + pctS(s.chg, 2) + "</td>" +
          '<td class="c-m ' + clsOf(s.r1m) + '">' + pctS(s.r1m, 1) + "</td>" +
          '<td class="c-m ' + clsOf(s.r12m) + '">' + pctS(s.r12m, 0) + "</td>" +
          '<td class="c-m">' + nf(s.rsi, 0) + "</td>" +
          '<td class="c-m ' + clsOf(s.d200) + '">' + pctS(s.d200, 0) + "</td>" +
          '<td class="c-m barcell">' + (s.pos52 == null ? "—" : '<i class="pin"><u style="inset-inline-start:' + Math.min(96, s.pos52) + '%"></u></i>' + s.pos52.toFixed(0) + "%") + "</td>" +
          '<td class="scr-sector c-sec">' + esc(sectorName(s.s)) + "</td>" +
          '<td class="c-trig"><div class="scr-chips">' + chips + "</div></td>" +
          '<td class="scr-spark c-m">' + sparkline(s.spark, { tone: sparkTone(s.spark) }) + "</td></tr>";
      }).join("") + "</tbody></table>";

    $("#scr-table").querySelectorAll("[data-sort]").forEach((b) => {
      b.addEventListener("click", () => {
        const k = b.dataset.sort, by = state.scrSort, first = k === "t" ? 1 : -1;
        state.scrSort = !by || by.k !== k ? { k: k, d: first } : by.d === first ? { k: k, d: -first } : null;
        paintScreener();
        $('#scr-table [data-sort="' + k + '"]').focus();
      });
    });
    $("#scr-table").querySelectorAll("tr[data-t]").forEach((tr) => {
      tr.addEventListener("click", () => {
        const s = SCR_ROWS.find((x) => x.t === tr.dataset.t);
        if (s) openStockModal(s, tab);
      });
    });
  }

  /* ------------------------------------------------------- stock detail + backtest */
  const PX_CACHE = window.DIPGOD_PX || (window.DIPGOD_PX = {});
  const STK_RANGES = [["1Y", 1], ["3Y", 3], ["5Y", 5], ["MAX", 0]];
  const MARKER_MIN = 50;

  const PX_DECODED = {};

  /* Price files store dates as day offsets from a base date (see pxstore.py). */
  function decodePx(raw) {
    if (!raw) return null;
    if (raw.d && typeof raw.d[0] === "string") return raw;   // legacy ISO form
    if (!raw.b || !raw.d) return null;
    const base = Date.parse(raw.b + "T00:00:00Z");
    const d = raw.d.map((o) => new Date(base + o * 86400000).toISOString().slice(0, 10));
    return { d: d, c: raw.c, v: (raw.v || []).map((x) => x * 1000) };
  }

  function loadPx(t, cb) {
    if (PX_DECODED[t]) { cb(PX_DECODED[t]); return; }
    if (PX_CACHE[t]) {
      PX_DECODED[t] = decodePx(PX_CACHE[t]);
      cb(PX_DECODED[t]);
      return;
    }
    const sc = document.createElement("script");
    sc.src = "data/px/" + t + ".js";
    sc.onload = () => {
      PX_DECODED[t] = decodePx(PX_CACHE[t]);
      cb(PX_DECODED[t]);
    };
    sc.onerror = () => cb(null);
    document.head.appendChild(sc);
  }

  function smaArr(v, n) {
    const out = new Array(v.length).fill(null);
    let s = 0;
    for (let i = 0; i < v.length; i++) {
      s += v[i];
      if (i >= n) s -= v[i - n];
      if (i >= n - 1) out[i] = s / n;
    }
    return out;
  }

  function rsiArr(v, n) {
    const out = new Array(v.length).fill(null);
    if (v.length <= n) return out;
    let g = 0, l = 0;
    for (let i = 1; i <= n; i++) {
      const ch = v[i] - v[i - 1];
      g += Math.max(ch, 0); l += Math.max(-ch, 0);
    }
    let ag = g / n, al = l / n;
    out[n] = al === 0 ? 100 : 100 - 100 / (1 + ag / al);
    for (let i = n + 1; i < v.length; i++) {
      const ch = v[i] - v[i - 1];
      ag = (ag * (n - 1) + Math.max(ch, 0)) / n;
      al = (al * (n - 1) + Math.max(-ch, 0)) / n;
      out[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al);
    }
    return out;
  }

  function volArr(v, n) {
    const out = new Array(v.length).fill(null);
    const r = [null];
    for (let i = 1; i < v.length; i++) r.push(v[i - 1] ? Math.log(v[i] / v[i - 1]) : 0);
    for (let i = n; i < v.length; i++) {
      let s = 0, k = 0;
      for (let j = i - n + 1; j <= i; j++) { if (r[j] != null) { s += r[j] * r[j]; k++; } }
      if (k >= n - 2) out[i] = Math.sqrt(s / k) * Math.sqrt(252) * 100;
    }
    return out;
  }

  function expandingPct(vals) {
    const sorted = [], out = new Array(vals.length).fill(null);
    for (let i = 0; i < vals.length; i++) {
      const v = vals[i];
      if (v == null) continue;
      let lo = 0, hi = sorted.length;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (sorted[mid] < v) lo = mid + 1; else hi = mid; }
      sorted.splice(lo, 0, v);
      out[i] = sorted.length > 1 ? Math.round((lo / (sorted.length - 1)) * 1000) / 10 : 50;
    }
    return out;
  }

  function buildCtx(px, bench) {
    const d = px.d, c = px.c, v = px.v || [];
    const ma5 = smaArr(c, 5), ma20 = smaArr(c, 20), ma50 = smaArr(c, 50), ma200 = smaArr(c, 200);
    const rsi = rsiArr(c, 14), vol = volArr(c, 20);
    const n = c.length;
    const d20 = new Array(n).fill(null), d200 = new Array(n).fill(null);
    const d5 = new Array(n).fill(null), offLow = new Array(n).fill(null);
    const dd52 = new Array(n).fill(null), pos52 = new Array(n).fill(null);
    const vr = new Array(n).fill(null), slope200 = new Array(n).fill(null);

    for (let i = 0; i < n; i++) {
      if (ma20[i]) d20[i] = (c[i] / ma20[i] - 1) * 100;
      if (ma5[i]) d5[i] = (c[i] / ma5[i] - 1) * 100;
      if (ma200[i]) d200[i] = (c[i] / ma200[i] - 1) * 100;
      const j0 = Math.max(0, i - 251);
      let hi = -Infinity, lo = Infinity;
      for (let j = j0; j <= i; j++) { if (c[j] > hi) hi = c[j]; if (c[j] < lo) lo = c[j]; }
      let lo20 = Infinity;
      for (let j = Math.max(0, i - 19); j <= i; j++) if (c[j] < lo20) lo20 = c[j];
      if (isFinite(lo20) && lo20 > 0) offLow[i] = (c[i] / lo20 - 1) * 100;
      dd52[i] = (c[i] / hi - 1) * 100;
      pos52[i] = hi > lo ? (c[i] - lo) / (hi - lo) * 100 : 50;
      if (i >= 49) {
        let a5 = 0, a50 = 0;
        for (let j = i - 4; j <= i; j++) a5 += v[j];
        for (let j = i - 49; j <= i; j++) a50 += v[j];
        if (a50 > 0) vr[i] = (a5 / 5) / (a50 / 50);
      }
      if (i >= 20 && ma200[i] && ma200[i - 20]) slope200[i] = (ma200[i] / ma200[i - 20] - 1) * 100;
    }

    const bmap = {};
    (bench || []).forEach((x) => { bmap[x[0]] = x[1]; });
    const rs12 = new Array(n).fill(null), offHigh = new Array(n).fill(null);
    for (let i = 0; i < n; i++) {
      let hi20 = -Infinity;
      for (let j = Math.max(0, i - 19); j <= i; j++) if (c[j] > hi20) hi20 = c[j];
      offHigh[i] = (c[i] / hi20 - 1) * 100;
      const a = bmap[d[i - 252]], b = bmap[d[i - 21]];
      if (a && b) rs12[i] = (c[i - 21] / c[i - 252] - b / a) * 100;
    }
    const rs3m = new Array(n).fill(null);
    for (let i = 63; i < n; i++) {
      const d0 = d[i - 63];
      if (!bmap[d[i]] || !bmap[d0]) continue;
      rs3m[i] = (c[i] / c[i - 63] - 1) * 100 - (bmap[d[i]] / bmap[d0] - 1) * 100;
    }

    return {
      d: d, c: c, v: v, n: n, ma5: ma5, ma20: ma20, ma50: ma50, ma200: ma200,
      rsi: rsi, vol: vol, d20: d20, d5: d5, offLow: offLow,
      d200: d200, dd52: dd52, pos52: pos52,
      vr: vr, slope200: slope200, rs3m: rs3m, rs12: rs12, offHigh: offHigh, bmap: bmap,
      pct: { rsi: expandingPct(rsi), d20: expandingPct(d20), d200: expandingPct(d200), vol: expandingPct(vol) }
    };
  }

  function daySnap(ctx, i) {
    return {
      rsi: ctx.rsi[i] == null ? null : Math.round(ctx.rsi[i] * 10) / 10,
      rsiP: ctx.pct.rsi[i],
      d20: ctx.d20[i], d20P: ctx.pct.d20[i],
      d5: ctx.d5[i], offLow: ctx.offLow[i], offHigh: ctx.offHigh[i],
      rs12: ctx.rs12[i], rs12p: ctx.rs12[i - 1], d5p: ctx.d5[i - 1], d200p: ctx.d200[i - 1],
      chg: i ? (ctx.c[i] / ctx.c[i - 1] - 1) * 100 : null,
      d200: ctx.d200[i], d200P: ctx.pct.d200[i],
      dd52: ctx.dd52[i], pos52: ctx.pos52[i],
      rs3m: ctx.rs3m[i], vr: ctx.vr[i],
      vol: ctx.vol[i] == null ? null : Math.round(ctx.vol[i] * 10) / 10,
      volP: ctx.pct.vol[i],
      slope200: ctx.slope200[i],
      ma50gt200: (ctx.ma50[i] && ctx.ma200[i] && ctx.ma50[i] > ctx.ma200[i]) ? 1 : 0
    };
  }

  const BENCH_IDX = {};
  (function () {
    (SCR && SCR.bench ? SCR.bench : []).forEach((b, i) => { BENCH_IDX[b[0]] = i; });
  })();

  /* Replay the live rule over one stock's history. A signal is the session
     where the setup is in place AND the price turns; one per episode, so a
     long move cannot spam the chart. */
  /* one entry point for the three tabs: "all" merges both sides */
  function stockSignals(ctx, tab) {
    const res = { buy: null, sell: null, hits: [] };
    if (tab === "all" || tab === "buy") res.buy = backtest(ctx, "buy");
    if (tab === "all" || tab === "sell") res.sell = backtest(ctx, "sell");
    if (res.buy) res.buy.hits.forEach((i) => res.hits.push({ i: i, type: "buy" }));
    if (res.sell) res.sell.hits.forEach((i) => res.hits.push({ i: i, type: "sell" }));
    if (res.buy && res.sell) res.pairs = pairTrades(ctx, res.buy.hits, res.sell.hits);
    res.hits.sort((a, b) => a.i - b.i);
    return res;
  }

  /* Same accounting as trades() in pipeline/signal_rules.py: act at the close
     after each signal, one position at a time, 0.30% per round trip, and an
     unsold position is valued at the last close. */
  function pairTrades(ctx, buys, sells) {
    const c = ctx.c, stop = ctx.n - 1, out = [];
    let free = 0;
    buys.forEach((b) => {
      const e = b + 1;
      if (b < free || e >= stop) return;
      const s = sells.find((x) => x > b);
      const x = Math.min(s == null ? stop : s + 1, stop);
      if (x <= e) return;
      const m0 = ctx.bmap[ctx.d[e]], m1 = ctx.bmap[ctx.d[x]];
      const r = (c[x] / c[e] - 1) * 100;
      if (m0 && m1) out.push([r - 0.3, r - 0.3 - (m1 / m0 - 1) * 100]);
      free = x;
    });
    return out;
  }

  function backtest(ctx, tab) {
    const hits = [];
    // daySnap() carries no ticker, so pin the frozen rule set for this stock
    // before replaying its history.
    scrActive = cfgFor(state.stock ? state.stock.t : "");
    const last = {};
    for (let i = 253; i < ctx.n; i++) {
      // trend rules keep their own cooldown; the two overheat rules share one
      const fired = scrScore(daySnap(ctx, i), tab).passed.filter((r) =>
        i - (last[r.cool ? r.kind : "sell"] || -99) > (r.cool || scrActive.cooldown || 10));
      if (!fired.length) continue;
      fired.forEach((r) => { last[r.cool ? r.kind : "sell"] = i; });
      hits.push(i);
    }
    const bench = (SCR && SCR.bench) || [];
    // excess over the index: what the stock did that the market did not
    const excess = (h, k) => {
      if (h + k >= ctx.n) return null;
      const bi = BENCH_IDX[ctx.d[h]];
      if (bi == null || bi + k >= bench.length) return null;
      const s = (ctx.c[h + k] / ctx.c[h] - 1) * 100;
      const m = (bench[bi + k][1] / bench[bi][1] - 1) * 100;
      const v = s - m;
      return (v < -90 || v > 300) ? null : v;
    };
    const stat = (k) => {
      const rs = hits.map((h) => excess(h, k)).filter((x) => x != null);
      if (!rs.length) return null;
      rs.sort((a, b) => a - b);
      const med = rs.length % 2 ? rs[(rs.length - 1) / 2]
        : (rs[rs.length / 2 - 1] + rs[rs.length / 2]) / 2;
      return { n: rs.length, med: med, win: (rs.filter((x) => x > 0).length / rs.length) * 100 };
    };
    return { hits: hits, s20: stat(20), s60: stat(60) };
  }

  function stockRangeCut(dates, key) {
    const yrs = (STK_RANGES.find((r) => r[0] === key) || STK_RANGES[1])[1];
    if (!yrs) return 0;
    const last = Date.parse(dates[dates.length - 1] + "T00:00:00Z");
    const cut = new Date(last - yrs * 365 * 86400000).toISOString().slice(0, 10);
    let i = 0;
    while (i < dates.length && dates[i] < cut) i++;
    return Math.max(0, i);
  }

  function paintStockChart(s, tab, ctx, sig) {
    const host = $("#chart");
    if (!host) return;
    if (!ctx) {
      host.innerHTML = '<div class="chart-empty">' +
        L2("這檔股票沒有可用的歷史資料（可能已退市或代碼變更）。",
           "No price history available for this ticker.") + "</div>";
      return;
    }
    const start = stockRangeCut(ctx.d, state.stockRange);
    const pts = [];
    for (let i = start; i < ctx.n; i++) pts.push([ctx.d[i], ctx.c[i]]);
    const markers = sig.hits.filter((h) => h.i >= start)
      .map((h) => ({ d: ctx.d[h.i], type: h.type }));
    /* a stock's price line is neutral: colour only marks signals and ranges */
    drawChart(host, pts, { id: s.t, name: s.t, dec: 2, tone: 1 },
      { height: 300, markers: markers, noWatermark: true, lineColor: "neutral" });
  }

  function renderBtStats(s, tab, sig) {
    const box = $("#bt-stats");
    if (!box) return;
    const fmt = (x) => (x == null ? "—" : (x.med > 0 ? "+" : "") + x.med.toFixed(1) + "%");
    const col = (x) => (x == null ? "" : x.med > 0 ? "up" : "down");
    const seg = (label, st) => st
      ? '<span class="bt-seg"><em>' + label + '</em><b class="' + col(st) + '">' + fmt(st) +
        "</b><small>" + st.win.toFixed(0) + "% · n=" + st.n + "</small></span>"
      : "";
    const row = (label, bt) => {
      if (!bt) return "";
      if (!bt.hits.length) {
        return '<div class="bt-row"><span class="bt-label">' + label + "</span>" +
          '<span class="muted">' + L2("該參數下歷史沒有觸發點。", "No historical triggers under these parameters.") +
          "</span></div>";
      }
      return '<div class="bt-row"><span class="bt-label">' + label + "</span>" +
        '<span class="bt-count">' + L2("觸發 ", "Triggers ") + bt.hits.length + L2(" 次", "") + "</span>" +
        seg(L2("之後 20 日超額", "20d excess"), bt.s20) +
        seg(L2("之後 60 日超額", "60d excess"), bt.s60) + "</div>";
    };
    const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const pairRow = (ps) => (!ps || !ps.length ? "" :
      '<div class="bt-row"><span class="bt-label">' + L2("買入→賣出", "Buy to sell") + "</span>" +
      '<span class="bt-count">' + ps.length + L2(" 筆", ps.length > 1 ? " trades" : " trade") + "</span>" +
      '<span class="bt-seg"><em>' + L2("勝率", "Win rate") + "</em><b>" +
        (ps.filter((p) => p[0] > 0).length / ps.length * 100).toFixed(0) + "%</b></span>" +
      '<span class="bt-seg"><em>' + L2("每筆平均", "Average") + '</em><b class="' + clsOf(mean(ps.map((p) => p[0]))) + '">' +
        pctS(mean(ps.map((p) => p[0])), 1) + "</b></span>" +
      '<span class="bt-seg"><em>' + L2("相對標普", "vs S&P") + '</em><b class="' + clsOf(mean(ps.map((p) => p[1]))) + '">' +
        pctS(mean(ps.map((p) => p[1])), 1) + "</b></span></div>");
    const body = tab === "all"
      ? row(t("scr.buy"), sig.buy) + row(t("scr.sell"), sig.sell) + pairRow(sig.pairs)
      : row("", tab === "sell" ? sig.sell : sig.buy);
    box.innerHTML = body +
      '<span class="bt-note">' + L2("超額 = 相對標普 500。“買入→賣出”按訊號次日收盤成交，每筆扣 0.30% 成本，未賣出的按最新價計。▲ = 買入，▼ = 賣出",
        "Excess is vs the S&P 500. Buy to sell fills at the next close, takes off 0.30% per trade and values open positions at the last price. Up triangle = buy, down = sell") + "</span>";
  }

  /* "all" is a view, not a rule set: it shows both sides stacked */
  function scrRulesFor(tab) {
    return tab === "all" ? scrRules("buy").concat(scrRules("sell")) : scrRules(tab);
  }

  function renderStockRules(s, tab) {
    const box = $("#stk-rules");
    if (!box) return;
    scrActive = cfgFor(s.t);
    const rules = scrRulesFor(tab);
    const rows = rules.map((r, i) => {
      const ok = r.pass(s) && r.turn(s);
      const inputs = r.p.map((k) => {
        const d = scrDef(k);
        return '<label class="rk-f"><span>' + esc(L2(d.zh, d.en)) + "</span>" +
          '<input type="number" data-k="' + k + '" min="' + d.min + '" max="' + d.max +
          '" step="' + d.step + '" value="' + scrGet(k) + '"></label>';
      }).join("");
      const dirty = scrDirty(r.p);
      return '<tr data-i="' + i + '">' +
        '<td class="rk-chip">' + esc(r.chip(s)) + "</td>" +
        '<td class="rk-param">' + inputs + "</td>" +
        '<td class="rk-state ' + (ok ? "scr-ok" : "scr-no") + '">' + (ok ? "✓" : "✗") + "</td>" +
        '<td class="rk-reset"><button type="button" class="icon-btn sm' + (dirty ? " dirty" : "") +
          '" data-i="' + i + '" title="' + esc(t("scr.resetOne")) + '"' +
          (dirty ? "" : " disabled") + ">" + RESET_ICON + "</button></td></tr>";
    }).join("");
    box.innerHTML = '<table class="scr-rule-tbl rk"><thead><tr><th>' + t("scr.col.signals") +
      "</th><th>" + t("scr.threshold") + "</th><th></th><th></th></tr></thead><tbody>" + rows + "</tbody></table>";
    box.querySelectorAll("input").forEach((inp) => {
      inp.addEventListener("input", () => {
        const v = parseFloat(inp.value);
        if (isNaN(v)) return;
        scrSet(inp.dataset.k, v);
        scrSave();
        markDirtyRow(inp.closest("tr"), rules[+inp.closest("tr").dataset.i].p);
        refreshStock(s);
      });
    });
    box.querySelectorAll(".rk-reset button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = +btn.dataset.i;
        scrResetPaths(rules[i].p);
        renderStockRules(s, state.stockTab);
        renderStockResetState();
        refreshStock(s);
      });
    });
  }

  function markDirtyRow(tr, paths) {
    if (!tr) return;
    const btn = tr.querySelector(".rk-reset button");
    if (!btn) return;
    const dirty = scrDirty(paths);
    btn.disabled = !dirty;
    btn.classList.toggle("dirty", dirty);
  }

  /* enable/disable the modal-wide reset icon */
  function renderStockResetState() {
    const btn = $("#stk-reset");
    if (!btn) return;
    const keys = SCR_DEFS.filter((d) => state.stockTab === "all" || d.tab === state.stockTab)
      .map((d) => d.k);
    const dirty = scrDirty(keys);
    btn.disabled = !dirty;
    btn.classList.toggle("dirty", dirty);
  }

  function renderStockMode(s) {
    const box = $("#stk-mode");
    if (!box) return;
    /* the percentile/absolute switch is gone: every threshold is now explicit */
    box.style.display = "none";
    return;
    const ad = scrCfg.mode === "adaptive";
    box.innerHTML = '<button data-m="adaptive" class="' + (ad ? "active" : "") + '">' + L2("分位", "pct") + "</button>" +
      '<button data-m="absolute" class="' + (!ad ? "active" : "") + '">' + L2("絕對", "abs") + "</button>";
    box.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        scrCfg.mode = btn.dataset.m;
        scrSave();
        renderStockMode(s);
        renderStockRules(s, state.stockTab);
        renderStockResetState();
        refreshStock(s);
      });
    });
  }

  function renderStockTabs(s) {
    const tb = $("#stk-tabs");
    if (!tb) return;
    const tabs = [["all", "scr.tab.all"], ["buy", "scr.buy"], ["sell", "scr.sell"]];
    tb.innerHTML = tabs.map((x) => '<button data-tab="' + x[0] + '" class="' +
      (x[0] === state.stockTab ? "active" : "") + '">' + t(x[1]) + "</button>").join("");
    tb.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.stockTab = btn.dataset.tab;
        tb.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === btn));
        renderStockRules(s, state.stockTab);
        renderStockResetState();
        refreshStock(s);
      });
    });
  }

  /* recompute score / ticks / chart / stats without rebuilding the inputs */
  function refreshStock(s) {
    const tab = state.stockTab;
    scrActive = cfgFor(s.t);
    const rules = scrRulesFor(tab);
    const rows = document.querySelectorAll("#stk-rules tbody tr");
    rules.forEach((r, i) => {
      const tr = rows[i];
      if (!tr) return;
      const chip = tr.querySelector(".rk-chip");
      if (chip) chip.textContent = r.chip(s);
      const st = tr.querySelector(".rk-state");
      const ok = r.pass(s) && r.turn(s);
      if (st) { st.className = "rk-state " + (ok ? "scr-ok" : "scr-no"); st.textContent = ok ? "✓" : "✗"; }
    });
    const box = $("#stk-score");
    if (box) {
      const sides = (tab === "all" ? ["buy", "sell"] : [tab])
        .map((k) => sigStateHTML(scrScore(s, k), k)).filter((h) => h.indexOf("sig-none") < 0);
      box.innerHTML = sides.length ? sides.join(" ")
        : '<span class="sig-none">' + esc(t("scr.sig.none")) + "</span>";
    }
    renderStockResetState();
    if (state.stockCtx) {
      const sig = stockSignals(state.stockCtx, tab);
      state.stockSig = sig;
      paintStockChart(s, tab, state.stockCtx, sig);
      renderBtStats(s, tab, sig);
    }
  }

  function openStockModal(s, tab) {
    state.current = null;
    state.market = null;
    state.marketKind = null;
    state.stock = s;
    state.stockTab = "all";        /* both sides by default, as asked */
    if (!state.stockRange) state.stockRange = "3Y";
    showSheet("s=" + encodeURIComponent(s.t));
    $("#btnFull").style.display = "none";
    $("#sheetTitle").textContent = s.t + " · " + s.n;
    $("#sheetMeta").innerHTML = "<span>" + esc(sectorName(s.s)) + "</span><span>" + esc(SCR.as_of) + "</span>";

    const sc = scrScore(s, state.stockTab);
    $("#sheetBody").innerHTML =
      '<div class="sheet-top">' +
        '<div class="sheet-val">' + nf(s.px, 2) + "<small>USD</small></div>" + window.DIPGOD_ACCOUNT.star(s.t) +
        '<div class="sheet-chg">' +
          '<span class="' + clsOf(s.chg) + '"><em>1D</em>' + pctS(s.chg, 2) + "</span>" +
          '<span class="' + clsOf(s.r1m) + '"><em>1M</em>' + pctS(s.r1m, 1) + "</span>" +
          '<span class="' + clsOf(s.r3m) + '"><em>3M</em>' + pctS(s.r3m, 1) + "</span>" +
          '<span class="' + clsOf(s.r12m) + '"><em>1Y</em>' + pctS(s.r12m, 1) + "</span>" +
        "</div>" +
        '<div id="stk-score">' + sigStateHTML(sc, state.stockTab) + "</div>" +
        '<div class="ranges" id="stk-ranges"></div>' +
      "</div>" +
      '<div class="stk-bar">' +
        '<div class="seg-tabs" id="stk-tabs"></div>' +
        '<div class="stk-tools">' +
          '<div class="rk-mode" id="stk-mode"></div>' +
          '<button type="button" class="icon-btn" id="stk-reset" title="' + esc(t("scr.resetAll")) + '">' +
            RESET_ICON + "</button>" +
        "</div>" +
      "</div>" +
      '<div class="chart-box" id="chart"></div>' +
      '<div class="bt-stats" id="bt-stats"></div>' +
      '<div class="rk-head"><h4 class="sub-h">' + t("scr.detail") + "</h4>" +
        '<span class="muted">' + L2("改參數即時生效，並同步到篩選表", "Edits apply instantly and sync to the screener") + "</span></div>" +
      '<div id="stk-rules"></div>' +
      '<div class="sheet-foot"><span>' +
      L2("歷史 ", "history ") + s.hist + L2(" 個交易日", " sessions") + "</span></div>";

    const rb = $("#stk-ranges");
    rb.innerHTML = STK_RANGES.map((r) => '<button class="range-btn' +
      (r[0] === state.stockRange ? " active" : "") + '" data-r="' + r[0] + '">' + r[0] + "</button>").join("");
    rb.querySelectorAll(".range-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.stockRange = btn.dataset.r;
        rb.querySelectorAll(".range-btn").forEach((x) => x.classList.remove("active"));
        btn.classList.add("active");
        if (state.stockSig) paintStockChart(s, state.stockTab, state.stockCtx, state.stockSig);
      });
    });

    renderStockTabs(s);
    renderStockMode(s);
    renderStockRules(s, state.stockTab);
    renderStockResetState();

    const resetBtn = $("#stk-reset");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        scrResetPaths(SCR_DEFS.filter((d) => state.stockTab === "all" || d.tab === state.stockTab)
          .map((d) => d.k));
        renderStockRules(s, state.stockTab);
        renderStockResetState();
        refreshStock(s);
      });
    }

    $("#chart").innerHTML = '<div class="chart-empty">' + t("modal.loading") + "</div>";
    loadPx(s.t, (px) => {
      if (!px) { paintStockChart(s, state.stockTab, null, null); return; }
      state.stockCtx = buildCtx(px, SCR.bench);
      refreshStock(s);
    });
  }

  /* ---------------------------------------------------------------- theme */
  const THEME_KEY = "dipgod.theme";
  const isDark = () => document.documentElement.dataset.theme === "dark";

  function themePref() {
    try { return localStorage.getItem(THEME_KEY) || "system"; } catch (e) { return "system"; }
  }
  function resolvedTheme(pref) {
    if (pref === "light" || pref === "dark") return pref;
    return (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches)
      ? "dark" : "light";
  }
  function applyTheme(pref, rerender) {
    document.documentElement.dataset.theme = resolvedTheme(pref);
    const sel = $("#theme");
    if (sel && sel.value !== pref) sel.value = pref;
    if (!rerender) return;
    Object.keys(rendered).forEach((k) => { delete rendered[k]; });
    renderSections();
    showRoute(curRoute);
    repaintSheet(false);
  }

  /* ---------------------------------------------------------------- search panel */
  /* one box for pages, stocks, indicators and markets, opened with Cmd/Ctrl+K or "/" */
  let cmdItems = [], cmdAt = 0, cmdFocus = null;

  function searchItems(q) {
    const s = q.toLowerCase(), out = [];
    const add = (group, list) => list.forEach((x) => out.push(Object.assign({ group: group }, x)));
    const ind = (i) => ({ b: indName(i), tag: fmtValue(i, i.latest.value) + " " + unitOf(i), go: () => openModal(i.id) });
    const pages = ROUTES.map((r) => ({ b: t("nav." + r), n: t($("#view-" + r).dataset.title), go: () => { location.hash = "#/" + r; } }));
    if (!s) {
      add(t("search.pages"), pages.map((p) => (p.b === p.n ? Object.assign(p, { n: "" }) : p)));
      add(t("snap.title"), KEY_MARKETS.map((id) => BY_ID[id]).filter(Boolean).map(ind));
      return out;
    }
    add(t("search.stocks"), stockHits(q).map((r) => {
      const sig = scrScore(r, "all").passed;
      return { b: r.t, n: r.n, html: sig.length ? sig.map((x) => sigBadge(x.kind)).join(" ") : "",
        tag: (r.g || []).includes("etf") ? "ETF" : "", go: () => openStockModal(r) };
    }));
    add(t("nav.indicators"), IND.filter((i) => (indName(i) + " " + i.src_id + " " + i.id + " " + indDesc(i)).toLowerCase().includes(s))
      .sort((a, b) => indName(b).toLowerCase().includes(s) - indName(a).toLowerCase().includes(s)).slice(0, 8).map(ind));
    if (GLOBAL) add(t("global.title"), GLOBAL.markets.filter((m) => (marketName(m) + " " + m.name + " " + m.index).toLowerCase().includes(s))
      .map((m) => ({ b: marketName(m), n: m.index, go: () => openMarketModal(m, "market") })));
    add(t("search.pages"), pages.filter((p) => (p.b + " " + p.n).toLowerCase().includes(s)));
    return out;
  }

  function paintSearch() {
    const q = $("#search").value.trim(), list = $("#cmdList");
    cmdItems = searchItems(q);
    cmdAt = 0;
    let group = null;
    list.innerHTML = cmdItems.map((x, i) => {
      const head = x.group === group ? "" : '<div class="cmd-g" role="presentation">' + esc(group = x.group) + "</div>";
      return head + '<div class="cmd-i" role="option" id="cmd-' + i + '" data-i="' + i + '"><b>' + esc(x.b) + "</b><span>" + esc(x.n || "") +
        "</span>" + (x.html || "") + (x.tag ? "<small>" + esc(x.tag) + "</small>" : "") + "</div>";
    }).join("") || '<p class="cmd-none">' + esc(t("empty.q", { q: q })) + "</p>";
    list.scrollTop = 0;
    markSearch();
  }
  function markSearch(scroll) {
    $("#cmdList").querySelectorAll(".cmd-i").forEach((n, i) => {
      n.setAttribute("aria-selected", String(i === cmdAt));
      if (i === cmdAt && scroll) n.scrollIntoView({ block: "nearest" });
    });
    if (cmdItems.length) $("#search").setAttribute("aria-activedescendant", "cmd-" + cmdAt);
    else $("#search").removeAttribute("aria-activedescendant");
  }
  function openSearch() {
    if (!$("#cmd").hidden) return;
    cmdFocus = document.activeElement;
    $("#cmd").hidden = false;
    $("#search").value = "";
    paintSearch();
    $("#search").focus();
  }
  function closeSearch(go) {
    const item = go ? cmdItems[cmdAt] : null;
    if (go && !item) return;
    $("#cmd").hidden = true;
    if (cmdFocus && document.contains(cmdFocus)) cmdFocus.focus({ preventScroll: true });
    if (item) item.go();
  }
  function setupSearch() {
    if (!/Mac|iP(hone|ad)/.test(navigator.platform || "")) $("#searchKey").textContent = "Ctrl K";
    $("#searchBtn").addEventListener("click", openSearch);
    $("#search").addEventListener("input", paintSearch);
    $("#cmd").addEventListener("keydown", (e) => {
      e.stopPropagation();   // the dialog underneath has its own Escape and Tab handling
      if (e.isComposing) return;
      const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
      if (d && cmdItems.length) { cmdAt = (cmdAt + d + cmdItems.length) % cmdItems.length; markSearch(true); }
      else if (e.key === "Enter") closeSearch(true);
      else if (e.key === "Escape" || (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey))) closeSearch();
      else if (e.key !== "Tab") return;
      e.preventDefault();
    });
    $("#cmd").addEventListener("click", (e) => {
      const n = e.target.closest(".cmd-i");
      if (n) { cmdAt = +n.dataset.i; closeSearch(true); }
      else if (e.target.id === "cmd") closeSearch();
    });
    $("#cmdList").addEventListener("pointermove", (e) => {
      const n = e.target.closest(".cmd-i");
      if (n && +n.dataset.i !== cmdAt) { cmdAt = +n.dataset.i; markSearch(); }
    });
  }

  /* ---------------------------------------------------------------- boot */
  function boot() {
    const sel = $("#lang");
    LOCALES.forEach((l) => {
      const o = document.createElement("option");
      o.value = l.code;
      o.textContent = l.label;
      if (l.code === loc) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener("change", (e) => setLocale(e.target.value));

    renderAll();

    setupSearch();

    $("#stepPrev").addEventListener("click", () => step(-1));
    $("#stepNext").addEventListener("click", () => step(1));
    $("#closeModal").addEventListener("click", closeModal);
    $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeModal(); });

    $("#btnFull").addEventListener("click", () => {
      state.full = !state.full;
      $("#sheet").classList.toggle("full", state.full);
      $("#btnFull").title = state.full ? t("modal.exit") : t("modal.full");
      $("#btnFull").setAttribute("aria-label", $("#btnFull").title);
      if (state.current) paintChart();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !$("#modal").hidden) closeModal();
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "");
      if ((e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) { e.preventDefault(); openSearch(); }
      else if (!typing && !$("#modal").hidden && !e.metaKey && !e.ctrlKey && !e.altKey && (e.key === "j" || e.key === "k")) step(e.key === "j" ? 1 : -1);
    });
    let rz = null;
    window.addEventListener("resize", () => {
      clearTimeout(rz);
      rz = setTimeout(() => {
        if (state.full && state.current) { paintChart(); return; }
        document.querySelectorAll(".chart-box").forEach((h) => {
          if (h._chart && h.clientWidth && h.clientWidth !== h._chart.w) drawChart(h, ...h._chart.args);
        });
      }, 120);
    });
    // indicator rows open from the mouse and the keyboard alike
    document.addEventListener("click", (e) => {
      const tr = e.target.closest("[data-ind]");
      if (tr) openModal(tr.dataset.ind);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.matches && e.target.matches("tr[tabindex]")) e.target.click();
      if (e.key !== "Tab" || $("#modal").hidden) return;
      // keep Tab inside the open dialog
      const f = Array.from($("#sheet").querySelectorAll("a[href], button, input, select, summary, [tabindex='0']"))
        .filter((n) => !n.disabled && n.offsetParent);
      const first = f[0], last = f[f.length - 1], at = document.activeElement;
      if (e.shiftKey && (at === first || at === $("#sheet"))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
    });

    const pref = themePref();
    applyTheme(pref, false);
    const themeSel = $("#theme");
    if (themeSel) {
      themeSel.value = pref;
      themeSel.addEventListener("change", (e) => {
        const v = e.target.value;
        try { localStorage.setItem(THEME_KEY, v); } catch (err) { /* ignore */ }
        applyTheme(v, true);
      });
    }
    if (window.matchMedia) {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      const onSys = () => { if (themePref() === "system") applyTheme("system", true); };
      if (mq.addEventListener) mq.addEventListener("change", onSys);
      else if (mq.addListener) mq.addListener(onSys);
    }

    showRoute(routeFromHash());
    window.addEventListener("hashchange", onHashChange);
    openFromHash();
  }

  /* what account.js draws its tables with */
  window.DIPGOD_APP = {
    t: t, rows: () => SCR_ROWS, hits: stockHits, passed: (s) => scrScore(s, "all").passed, sigBadge: (k) => sigBadge(k),
    stockCell: stockCell, nf: nf, pctS: pctS, clsOf: clsOf, spark: (s) => sparkline(s.spark, { tone: sparkTone(s.spark) }),
    open: (tk) => { const s = SCR_ROWS.find((x) => x.t === tk); if (s) openStockModal(s); }
  };

  boot();
  window.DIPGOD_ACCOUNT.boot();
})();
