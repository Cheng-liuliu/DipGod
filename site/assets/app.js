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

  const ZN = window.DIPGOD_ZONES;

  /* a company's logo or a holder's picture over the first letter, which stays when there is no image */
  const pic = (src, letter, cls) => `<span class="${cls}" aria-hidden="true">${esc(letter)}` +
    (src ? `<img src="${src}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : "") + "</span>";
  const logo = (tk, big) => pic(tk ? "assets/logos/" + encodeURIComponent(tk) + ".webp" : "", (tk || "·").charAt(0), "logo" + (big ? " big" : ""));
  const avatar = (f, cls) => pic(f.img ? "assets/filers/" + f.id + ".webp" : "",
    f.name.split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join(""), "ava" + (cls ? " " + cls : ""));
  const lazyLoad = (src, cb) => {
    const sc = document.createElement("script");
    sc.src = src;
    sc.onload = () => cb(true);
    sc.onerror = () => cb(false);
    document.head.appendChild(sc);
  };
  const zoneTag = (z) => (z ? `<span class="zone-tag ${z.tone}">${ZN.name(z.key, loc)}</span>` : "");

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

  // five zones, cold blue to hot red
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

  // prices are green or red by direction; a gauge such as the VIX lights up in its zones instead
  const indSpark = (i) => sparkline(i.spark, { zones: ZN.of(i.id), tone: i.chg === "pct" ? sparkTone(i.spark) : 0 });

  /* one row per indicator, used wherever a short list of them is shown */
  function indTable(list, spark) {
    return `<table class="data move-list"><thead><tr><th>${t("col.name")}</th><th>${t("col.last")}</th>` +
      `<th>1M</th><th class="c-opt">1Y</th>${spark ? "<th></th>" : ""}</tr></thead><tbody>` +
      list.map((i) => `<tr class="clickable" tabindex="0" data-ind="${i.id}">
        <td class="g-name">${esc(indName(i))}</td>
        <td>${fmtValue(i, i.latest.value)} <small>${unitOf(i)}</small></td>
        <td class="${deltaClass(i, i.latest.chg_1m)}">${fmtDelta(i, i.latest.chg_1m)}</td>
        <td class="c-opt ${deltaClass(i, i.latest.chg_1y)}">${fmtDelta(i, i.latest.chg_1y)}</td>
        ${spark ? `<td class="spark-cell">${indSpark(i)}</td>` : ""}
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

    renderHist();
    $("#snapshot").innerHTML = KEY_MARKETS.map((id) => BY_ID[id]).filter(Boolean).map((i) =>
      `<button class="cell" data-ind="${i.id}"><span class="cell-k">${esc(indName(i))}</span>
        <span class="cell-v"><b>${fmtValue(i, i.latest.value)}${i.unit === "%" ? "%" : ""}</b>
        <span class="${deltaClass(i, i.latest.chg_1m)}">${fmtDelta(i, i.latest.chg_1m)}</span><small>1M</small></span>
        ${indSpark(i)}</button>`).join("");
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
      { height: 236, lo: 0, hi: 100, lineColor: "neutral", zones: ZN.of("composite") });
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
    const color = ind.tone > 0 ? C.bull : ind.tone < 0 ? C.bear : C.legend;
    const z = ZN.paint(ind.zones || [], { d: d, Y: y, x0: p, x1: W - p, top: 0, bottom: H, spark: true });
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${z.under}
      ${ind.tone ? `<path d="${d}L${W - p},${H} L${p},${H} Z" fill="${color}" opacity=".12"/>` : ""}
      <path d="${d}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>${z.over}
    </svg>`;
  }

  /* ---------------------------------------------------------------- cards */
  function card(ind) {
    const c = el("article", "card");
    c.tabIndex = 0;
    c.setAttribute("role", "button");
    c.dataset.id = ind.id;
    const pct = ind.latest.pct_5y, zones = ZN.of(ind.id);
    c.innerHTML = `
      <div class="card-name">${zoneTag(ZN.hit(zones, ind.latest.value))}${indName(ind)}</div>
      <div class="card-val"><b>${fmtValue(ind, ind.latest.value)}</b><span>${unitOf(ind)}</span>
        ${pct == null ? "" : `<span class="pctl">${t("card.pctl")} ${pct.toFixed(0)}%</span>`}</div>
      <div class="spark">${sparkline(ind.spark, { zones: zones, tone: ind.chg === "pct" ? sparkTone(ind.spark) : 0 })}</div>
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
  const state = { cat: null, current: null, range: "5Y", compare: "", full: false, market: null, marketKind: null, globalPeriod: "m", marketRange: "MAX", stock: null, stockRange: "3Y", stockCtx: null, stockSig: null, scrQ: "", scrGroup: "all", scrSort: null };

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
      sec.innerHTML = `<div class="section-head"><h2>${catMeta(cat.id).name}<span class="num">${items.length}</span></h2></div>`;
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
      alt: dark ? "#a78bfa" : "#8b5cf6",      // second series
      warn: dark ? "#f5a524" : "#c97a00",
      bull: dark ? "#1fd13a" : "#00b812",
      bear: dark ? "#ff5a1f" : "#f74d05"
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
    const zones = opts.zones || [], shapes = opts.shapes || [];
    const narrow = W < 560;
    const vals = pts.map((p) => p[1]);
    let lo = Math.min(...vals), hi = Math.max(...vals);
    /* two prices are compared from a common start on one scale of percent change;
       series that do not grow from a base keep an axis each */
    const cvals = cmpPts ? pts.map((p) => asofArr(cmpPts, p[0])) : [];
    const i0 = cvals.findIndex((v) => v != null);
    const rebased = !!cmpInd && i0 >= 0 && ind.chg === "pct" && cmpInd.chg === "pct" &&
      vals.every((v) => v > 0) && cvals.every((v) => v == null || v > 0);
    const rel = (v, base) => (v / base - 1) * 100;
    if (rebased) {
      const all = vals.map((v) => rel(v, vals[i0])).concat(cvals.filter((v) => v != null).map((v) => rel(v, cvals[i0])));
      lo = Math.min(...all); hi = Math.max(...all);
    }
    const pctLab = (u) => (u > 0 ? "+" : "") + nf(u, 1) + "%";
    const tagW = (v) => Math.ceil(textW(fmtValue(ind, v), 10.5)) + 12;
    const wide = (u) => Math.ceil(textW(pctLab(u), 10.5)) + 12;
    const m = { l: cmpInd && !rebased ? Math.ceil(textW(nf(Math.max(...cvals.filter((v) => v != null), 0) * 1.08, Math.max(...cvals.filter((v) => v != null), 0) >= 100 ? 0 : 2), 10.5)) + 14 : 2, t: cmpInd ? 34 : 14, b: 30,
                r: (rebased ? Math.max(wide(lo), wide(hi)) : Math.max(40, tagW(lo), tagW(hi), tagW(vals[vals.length - 1]))) + 6 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const pad = (hi - lo) * 0.08 || 1;
    lo -= pad; hi += pad;
    if (zones.length) [lo, hi] = ZN.reach(zones, lo, hi);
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
    const S = (u) => m.t + ph - ((u - lo) / (hi - lo)) * ph;
    const Y = rebased ? (v) => S(rel(v, vals[i0])) : S;
    const dec = ind.dec != null ? ind.dec : 2;
    /* a price line should stay quiet: colour is reserved for signals and for
       the measured range, so callers can force a neutral stroke */
    const C = chartInk();
    const color = opts.lineColor === "neutral" ? C.ink
      : opts.lineColor || (ind.tone > 0 ? C.bull : ind.tone < 0 ? C.bear : C.ink);
    const cColor = C.alt;

    let cLo = 0, cHi = 1;
    const CY = rebased ? (v) => S(rel(v, cvals[i0])) : (v) => m.t + ph - ((v - cLo) / (cHi - cLo)) * ph;
    if (cmpPts) {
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
      s += `<rect x="${x0.toFixed(1)}" y="${m.t}" width="${Math.max(1, x1 - x0).toFixed(1)}" height="${ph}" fill="${C.band}" opacity=".07"/>`;
      const nm = ZN.name("recession", loc);
      if (x1 - x0 > textW(nm, 10.5) + 8) s += `<text x="${((x0 + x1) / 2).toFixed(1)}" y="${m.t + ph - 7}" text-anchor="middle" font-size="10.5" fill="${C.axis}">${nm}</text>`;
    });

    s += ZN.mark(m.l, W - m.r, m.t, m.t + ph);

    const lastV = vals[vals.length - 1], lastY = Y(lastV);
    const tagT = (txt, y, fill) => `<rect x="${W - m.r + 3}" y="${(y - 9).toFixed(1)}" width="${Math.ceil(textW(txt, 10.5)) + 12}" height="18" rx="3" fill="${fill}"/>` +
      `<text x="${W - m.r + 9}" y="${(y + 3.7).toFixed(1)}" font-size="10.5" font-weight="600" fill="${C.halo}">${txt}</text>`;
    const tag = (v, y, fill) => tagT(rebased ? pctLab(rel(v, vals[i0])) : fmtValue(ind, v), y, fill);
    /* the value on the axis takes the colour of the zone it is in */
    const inkAt = (v, base) => { const z = ZN.hit(zones, v); return z ? `var(--${z.tone})` : base; };
    let d = "";
    pts.forEach((p, i) => { d += (i ? "L" : "M") + X(i).toFixed(1) + "," + Y(p[1]).toFixed(1); });
    const zbox = { d: d, Y: Y, x0: m.l, x1: W - m.r, top: m.t, bottom: m.t + ph, loc: loc, fmt: (v) => nf(v, v % 1 ? 2 : 0) };
    const zp = ZN.paint(zones, zbox);
    s += zp.under;
    niceTicks(lo, hi, H < 200 ? 3 : 5).forEach((tk) => {
      const y = S(tk);
      if (y < m.t - 1 || y > m.t + ph + 1) return;
      s += `<line x1="${m.l}" y1="${y.toFixed(1)}" x2="${W - m.r}" y2="${y.toFixed(1)}" stroke="${C.grid}" stroke-width="1" stroke-dasharray="1 4"/>`;
      if (Math.abs(y - lastY) > 14) s += `<text x="${W - m.r + 9}" y="${(y + 3.5).toFixed(1)}" font-size="10.5" fill="${C.axis}">${rebased ? nf(tk, 0) + "%" : nf(tk, Math.abs(tk) >= 100 ? 0 : dec)}</text>`;
    });
    if (cmpInd && !rebased && cvals.some((v) => v != null)) {
      niceTicks(cLo, cHi, 5).forEach((tk) => {
        const y = CY(tk);
        if (y < m.t - 1 || y > m.t + ph + 1) return;
        s += `<text x="${m.l - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10.5" fill="${cColor}">${nf(tk, Math.abs(tk) >= 100 ? 0 : (cmpInd.dec != null ? cmpInd.dec : 2))}</text>`;
      });
    }

    const pathOf = (arr, y) => {
      let q = "", on = false;
      arr.forEach((v, i) => { if (v == null) { on = false; return; } q += (on ? "L" : "M") + X(i).toFixed(1) + "," + y(v).toFixed(1); on = true; });
      return q;
    };
    if (!cmpInd && !zones.length) s += `<path d="${d}L${X(pts.length - 1).toFixed(1)},${m.t + ph} L${m.l},${m.t + ph} Z" fill="${color}" fill-opacity="${ind.tone && opts.lineColor !== "neutral" ? ".1" : ".05"}"/>`;

    if (cmpInd) {
      const cd = pathOf(cvals, CY);
      if (cd) s += `<path d="${cd}" fill="none" stroke="${cColor}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>`;
    }
    s += `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>` + zp.over + ZN.labels(zones, zbox);

    /* the top and bottom of the range on show */
    if (!cmpInd && !opts.markers && H >= 200) [[vals.indexOf(Math.max(...vals)), -8], [vals.indexOf(Math.min(...vals)), 16]].forEach(([i, dy]) => {
      if (X(i) > W - m.r - 40) return;
      const x = X(i), y = Y(vals[i]), end = x < m.l + 40 ? "start" : "middle";
      s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.8" fill="${C.halo}" stroke="${inkAt(vals[i], color)}" stroke-width="1.6"/>` +
        `<text x="${x.toFixed(1)}" y="${Math.max(m.t + 9, Math.min(m.t + ph - 3, y + dy)).toFixed(1)}" text-anchor="${end}" font-size="10.5" font-weight="600" fill="${C.legend}" stroke="${C.halo}" stroke-width="3" paint-order="stroke">${fmtValue(ind, vals[i])}</text>`;
    });

    const lastC = cvals.length ? cvals[cvals.length - 1] : null;
    let cy1 = lastC == null ? 0 : CY(lastC);
    if (lastC != null) {
      s += `<circle cx="${(W - m.r).toFixed(1)}" cy="${cy1.toFixed(1)}" r="3.4" fill="${cColor}"/>`;
      if (Math.abs(cy1 - lastY) < 19) cy1 = lastY + (cy1 < lastY ? -19 : 19);
      if (rebased) s += tagT(pctLab(rel(lastC, cvals[i0])), cy1, cColor);
    }
    s += `<circle cx="${(W - m.r).toFixed(1)}" cy="${lastY.toFixed(1)}" r="3.4" fill="${inkAt(lastV, color)}"/>`;
    s += tag(lastV, lastY, inkAt(lastV, color));

    const at = (d) => { const i = pts.findIndex((q) => q[0] >= d); return i < 0 ? pts.length - 1 : i; };
    shapes.filter((g) => g.points[0][0] >= firstD).forEach((g) => {
      const p = g.points.map(([d, v]) => [X(at(d)), Y(v)]), xy = (q) => q[0].toFixed(1) + "," + q[1].toFixed(1);
      s += `<path d="M${p.map(xy).join("L")}" fill="none" stroke="${C.alt}" stroke-width="2" stroke-linejoin="round"/>` +
        p.map((q) => `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="3.2" fill="${C.halo}" stroke="${C.alt}" stroke-width="1.8"/>`).join("") +
        `<path d="M${g.level.map(([d, v]) => xy([X(at(d)), Y(v)])).join("L")}" fill="none" stroke="${C.alt}" stroke-width="1.6"/>`;
    });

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
          `stroke-linejoin="round" opacity=".95"><title>${mk.d} · ${esc(t(sell ? "scr.sell" : "scr.buy"))}</title></polygon>`;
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

    const legend = cmpInd ? [[indName(ind), color], [indName(cmpInd), cColor]] : [];
    let lx = m.l + 1;
    legend.forEach(([n, c]) => {
      const nm = fitText(n, 12, pw * 0.42);
      s += `<line x1="${lx}" y1="${m.t - 16}" x2="${lx + 14}" y2="${m.t - 16}" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>` +
        `<text x="${lx + 21}" y="${m.t - 12}" font-size="12" fill="${C.legend}">${esc(nm)}</text>`;
      lx += 21 + textW(nm, 12) + 22;
    });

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
      const tone = pct >= 0 ? "#2bd94a" : "#ff7a45";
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
      hv.innerHTML = tag(pts[i][1], y, inkAt(pts[i][1], C.ink));
      hd.setAttribute("fill", inkAt(pts[i][1], color));
      const dw = textW(pts[i][0], 10.5) + 14, dx = Math.max(m.l, Math.min(W - m.r - dw, x - dw / 2));
      ht.innerHTML = `<rect x="${dx.toFixed(1)}" y="${H - 22}" width="${dw.toFixed(1)}" height="19" rx="3" fill="${C.ink}"/>` +
        `<text x="${(dx + dw / 2).toFixed(1)}" y="${H - 8.6}" text-anchor="middle" font-size="10.5" font-weight="600" fill="${C.halo}">${pts[i][0]}</text>`;
      if (!cmpInd) { hd2.style.display = "none"; tip.classList.remove("on"); return; }   // the axes already say it
      const key = (c) => `<i style="background:${c}"></i>`, chg = (v, base) => (rebased ? " · " + pctLab(rel(v, base)) : "");
      let html = `<b>${pts[i][0]}</b><br>${key(C.dark ? color : "#fff")}${indName(ind)} <b>${fmtValue(ind, pts[i][1])}</b> ${unitOf(ind)}${chg(pts[i][1], vals[i0])}`;
      if (cmpInd && cvals[i] != null) {
        hd2.style.display = "";
        hd2.setAttribute("cx", x); hd2.setAttribute("cy", CY(cvals[i]));
        html += `<br>${key(cColor)}${indName(cmpInd)} <b>${fmtValue(cmpInd, cvals[i])}</b> ${unitOf(cmpInd)}${chg(cvals[i], cvals[i0])}`;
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

  const chartHeight = () => (state.full ? Math.max(400, Math.round(window.innerHeight * 0.48)) : 400);

  function paintChart() {
    const host = $("#chart");
    const ind = BY_ID[state.current];
    if (!host || !ind) return;
    const data = seriesCache[ind.id];
    if (!data) {
      host.innerHTML = `<div class="chart-empty">${t("modal.loading")}</div>`;
      return;
    }
    const pts = filterRange(data.points, state.range), zones = ZN.of(ind.id, data.points);
    $("#zone-now").innerHTML = zoneTag(ZN.hit(zones, ind.latest.value));
    const cid = state.compare;
    if (!cid) {
      drawChart(host, pts, ind, { height: chartHeight(), lineColor: "neutral", zones: zones });
      return;
    }
    loadSeries(cid).then(() => {
      drawChart(host, pts, ind, {
        height: chartHeight(), lineColor: "neutral", zones: zones,
        comparePts: filterRange(seriesCache[cid].points, state.range),
        compareInd: BY_ID[cid]
      });
    }).catch(() => drawChart(host, pts, ind, { height: chartHeight(), lineColor: "neutral", zones: zones }));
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
    const kind = state.stock ? "tr[data-t], .pat-card" : state.market ? (state.marketKind === "fx" ? "tr[data-fx]" : "tr[data-id]")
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
        <div class="sheet-val">${fmtValue(ind, st.value)}<small>${unitOf(ind)}</small><span id="zone-now"></span></div>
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
      </div>
      <div class="stats">
        <div><div class="stat-k">${t("modal.pctlN", { y: st.pct_window || 5 })}</div><div class="stat-v">${st.pct_5y == null ? "—" : st.pct_5y.toFixed(0) + "%"}</div></div>
        <div><div class="stat-k">${t("modal.zN", { y: st.pct_window || 5 })}</div><div class="stat-v">${st.z_5y == null ? "—" : st.z_5y.toFixed(2)}</div></div>
        <div><div class="stat-k">${t("modal.rangeN", { y: st.pct_window || 5 })}</div><div class="stat-v">${fmtValue(ind, st.min_5y)} – ${fmtValue(ind, st.max_5y)}</div></div>
        <div><div class="stat-k">${t("modal.start")}</div><div class="stat-v">${ind.range[0]}</div></div>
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
    $("#compare").addEventListener("change", (e) => {
      state.compare = e.target.value;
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
    else if (state.stock && state.stockSig) paintStockChart(state.stock, state.stockCtx, state.stockSig);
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
    // the shell menus translate themselves
    window.DIPGOD_T = t;
    document.dispatchEvent(new Event("dipgod:lang"));
  }

  function renderAll() {
    applyStatic();
    renderHero();
    renderChips();
    renderSections();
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
  const PATTERNS = window.DIPGOD_PATTERNS || null;
  const ROUTES = ["overview", "screener", "patterns", "mine", "indicators", "sectors", "global", "crypto", "holdings", "research"];
  const rendered = {};
  let filerShown = null;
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
    const a = Math.min(0.62, Math.abs(v) / 12 * 0.54 + 0.07);
    return v >= 0 ? `rgba(0,193,4,${a})` : `rgba(247,77,5,${a})`;
  }
  const ETF_CAT_ZH = (window.DIPGOD_EXTRA && window.DIPGOD_EXTRA.categories) || {};
  const SECTOR_NAMES = window.DIPGOD_SECTOR_NAMES || {};
  const sectorName = (n) => (SECTOR_NAMES[loc] || {})[n] ||
    (loc === "zh-TW" ? ETF_CAT_ZH[n] || (n === "Reddit" ? "Reddit 熱議" : n) : n);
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
      if (r === "holdings") filerShown = null;
      if (r === "patterns") renderPatterns();
      if (r === "screener") renderScreener();
      if (r === "mine") window.DIPGOD_ACCOUNT.render();
      if (r === "research") renderResearch();
    }
    if (r === "holdings") renderHoldings();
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
      statCell(t("ov.up"), num(up), pc(up), share(up), "var(--bull-fill)") + statCell(t("ov.down"), num(down), pc(down), share(down), "var(--bear-fill)") +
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
  /* one fund per sector, industry or theme: pick a row and the chart follows it against the index */
  const SEC_RANGES = [["6M", 0.5], ["1Y", 1], ["3Y", 3], ["5Y", 5], ["10Y", 0]];
  const sec = { tab: "sectors", etf: null, range: "1Y" };

  function rangeButtons(host, ranges, now, pick) {
    host.innerHTML = ranges.map((r) => `<button class="range-btn${r === now ? " active" : ""}" data-r="${r}">${r}</button>`).join("");
    host.onclick = (e) => {
      const b = e.target.closest("[data-r]");
      if (!b) return;
      host.querySelectorAll(".range-btn").forEach((x) => x.classList.toggle("active", x === b));
      pick(b.dataset.r);
    };
  }

  function paintSectorChart() {
    const row = SECTORS[sec.tab].find((r) => r.etf === sec.etf), host = $("#sec-chart");
    $("#sec-name").innerHTML = logo(row.etf) + `<span>${esc(sectorName(row.name))}</span><small>${row.etf}</small>`;
    loadPx("SPY", (spy) => loadPx(row.etf, (px) => {
      if (sec.etf !== row.etf) return;
      const y = SEC_RANGES.find((r) => r[0] === sec.range)[1];
      const cut = px && y ? dateCutoff(px.d[px.d.length - 1], y * 365.25) : "";
      const pts = px ? px.d.map((d, i) => [d, px.c[i]]).filter((p) => p[0] >= cut) : [];
      drawChart(host, pts, { id: row.etf, name: sectorName(row.name), chg: "pct", dec: 2 }, spy ? {
        height: 340, compareInd: { id: "SPY", name: "S&P 500", chg: "pct", dec: 2 }, comparePts: spy.d.map((d, i) => [d, spy.c[i]])
      } : { height: 340 });
    }, "sector_px"), "sector_px");
  }

  function paintSectorTable() {
    const rows = SECTORS[sec.tab].slice().sort((a, b) => (b.ret.m3 || 0) - (a.ret.m3 || 0));
    if (!rows.some((r) => r.etf === sec.etf)) sec.etf = rows[0].etf;
    const tabs = $("#sec-tabs");
    tabs.innerHTML = ["sectors", "industries"].map((k) => `<button type="button" class="${k === sec.tab ? "active" : ""}" aria-pressed="${k === sec.tab}" data-k="${k}">${esc(t("sec." + k))}<small>${SECTORS[k].length}</small></button>`).join("");
    tabs.onclick = (e) => { const b = e.target.closest("[data-k]"); if (b) { sec.tab = b.dataset.k; paintSectorTable(); paintSectorChart(); } };
    const host = $("#sec-heat");
    host.innerHTML = `<table class="data heat pin">
      <thead><tr><th>${t(sec.tab === "sectors" ? "sectors.sector" : "sec.industry")}</th><th>1D</th><th>1W</th><th>1M</th><th>3M</th><th>6M</th><th>1Y</th>
      <th>${t("sectors.vs")}</th><th></th></tr></thead>
      <tbody>${rows.map((s) => `<tr class="clickable${s.etf === sec.etf ? " row-on" : ""}" tabindex="0" data-etf="${s.etf}">
        <td class="g-name">${esc(sectorName(s.name))}<small>${s.etf}</small></td>
        ${["d", "w", "m", "m3", "m6", "y1"].map((k) => `<td class="heat-cell" style="background:${heatBg(s.ret[k])}">${pctS(s.ret[k], 1)}</td>`).join("")}
        <td class="${clsOf(s.rel.m3)}">${pctS(s.rel.m3, 1)}</td>
        <td class="spark-cell">${sparkline(s.spark, { tone: sparkTone(s.spark) })}</td>
      </tr>`).join("")}</tbody></table>`;
    host.onclick = (e) => {
      const tr = e.target.closest("[data-etf]");
      if (!tr) return;
      sec.etf = tr.dataset.etf;
      host.querySelectorAll("[data-etf]").forEach((x) => x.classList.toggle("row-on", x === tr));
      paintSectorChart();
      if ($("#sec-chart").getBoundingClientRect().top < 0) $("#sec-name").scrollIntoView({ block: "center" });
    };
  }

  function renderSectors() {
    if (!SECTORS) return;
    paintSectorTable();
    rangeButtons($("#sec-ranges"), SEC_RANGES.map((r) => r[0]), sec.range, (r) => { sec.range = r; paintSectorChart(); });
    paintSectorChart();
    renderSectorMap();
    const rows = SECTORS.sectors;

    // RRG
    const pts = rows.map((s) => ({ s, x: s.rel.m3, y: s.rel.m }));
    // the last few steps of each trail are enough to show direction
    const trailOf = (s) => (s.trail || []).slice(-4);
    const lim = Math.max(6, ...pts.map((p) => Math.max(Math.abs(p.x), Math.abs(p.y),
      ...trailOf(p.s).map((q) => Math.max(Math.abs(q[0]), Math.abs(q[1])))) * 1.08));
    const W = 520, H = 380, cx = W / 2, cy = H / 2, pad = 4;
    const X = (v) => cx + (v / lim) * (W / 2 - pad);
    const Y = (v) => cy - (v / lim) * (H / 2 - pad);
    const K = chartInk();
    let svg = `<svg viewBox="0 0 ${W} ${H}" class="rrg" role="img" aria-label="RRG">`;
    [[cx, pad, K.bull], [cx, cy, K.warn], [pad, cy, K.bear], [pad, pad, K.alt]].forEach(([x, y, c]) => {
      svg += `<rect x="${x}" y="${y}" width="${cx - pad}" height="${cy - pad}" fill="${c}" opacity=".06"/>`;
    });
    svg += `<line x1="${cx}" y1="${pad}" x2="${cx}" y2="${H - pad}" stroke="var(--line)"/>`;
    svg += `<line x1="${pad}" y1="${cy}" x2="${W - pad}" y2="${cy}" stroke="var(--line)"/>`;
    svg += `<text x="${cx + 8}" y="${pad + 16}" font-size="11" fill="${K.axis}">${t("sectors.leading")}</text>`;
    svg += `<text x="${cx + 8}" y="${H - pad - 8}" font-size="11" fill="${K.axis}">${t("sectors.weakening")}</text>`;
    svg += `<text x="${pad + 8}" y="${H - pad - 8}" font-size="11" fill="${K.axis}">${t("sectors.lagging")}</text>`;
    svg += `<text x="${pad + 8}" y="${pad + 16}" font-size="11" fill="${K.axis}">${t("sectors.improving")}</text>`;
    const placed = [];
    pts.forEach((p) => {
      const col = p.x >= 0 ? (p.y >= 0 ? K.bull : K.warn) : (p.y >= 0 ? K.alt : K.bear);
      const tr = trailOf(p.s);
      if (tr.length > 1) {
        const d = tr.map((q, i) => `${i ? "L" : "M"}${X(q[0]).toFixed(1)},${Y(q[1]).toFixed(1)}`).join("");
        svg += `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.8" opacity=".45"/>`;
      }
      const px = X(p.x), py = Y(p.y), flip = px > W - 60;
      let ly = py + 4;
      for (let k = 1; k < 7 && placed.some((q) => Math.abs(q[0] - px) < 38 && Math.abs(q[1] - ly) < 12); k++) {
        ly = py + 4 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 12;
      }
      placed.push([px, ly]);
      svg += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5" fill="${col}"><title>${esc(sectorName(p.s.name))}</title></circle>`;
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
  const hold = { kind: "all", q: "" };

  function openFiler(id) { location.hash = "#/holdings?f=" + encodeURIComponent(id); }

  function renderHoldings() {
    if (!HOLDINGS || /[?&][igs]=/.test(location.hash) && filerShown !== null) return;
    const m = /[?&]f=([^&]+)/.exec(location.hash), f = m && HOLDINGS.filers.find((x) => x.id === decodeURIComponent(m[1])), id = f ? f.id : "";
    if (id === filerShown) return;
    const moved = filerShown !== null;
    filerShown = id;
    if (f) paintFiler(f); else paintFilers();
    if (moved) { window.scrollTo(0, 0); document.querySelector(".shell-main").scrollTop = 0; }
  }

  const stockRow = (tk) => (SCR_ROWS.some((r) => r.t === tk) ? ` class="clickable" tabindex="0" data-t="${esc(tk)}"` : "");
  const holdingsBody = () => {
    const body = $("#holdings-body");
    body.onclick = (e) => {
      const b = e.target.closest("[data-filer], [data-t]");
      if (!b) return;
      if (b.dataset.filer) { if (b.tagName !== "A") openFiler(b.dataset.filer); } else openStockModal(SCR_ROWS.find((r) => r.t === b.dataset.t));
    };
    return body;
  };

  /* every holder we follow, and what the stock pickers among them did last quarter */
  function paintFilers() {
    const F = HOLDINGS.filers, kinds = ["all"].concat(["investor", "hedge", "activist", "state", "manager", "company"].filter((k) => F.some((f) => f.kind === k)));
    const crowd = (key, rows) => `<section><div class="block-head"><h2>${esc(t(key))}</h2><span class="muted">${HOLDINGS.quarter}</span></div><div class="table-wrap"><table class="data"><tbody>` +
      rows.slice(0, 8).map((r) => `<tr${stockRow(r.t)}><td class="g-name"><span class="who">${logo(r.t)}<b>${esc(r.t)}</b><span class="muted">${esc(r.n)}</span></span></td>` +
        `<td><span class="faces">${r.by.slice(0, 4).map((i) => avatar(F[i], "xs")).join("")}</span>${r.by.length}</td></tr>`).join("") + "</tbody></table></div></section>";
    holdingsBody().innerHTML = `<div class="three-col card-block">${crowd("h.most", HOLDINGS.most)}${crowd("h.bought", HOLDINGS.bought)}${crowd("h.sold", HOLDINGS.sold)}</div>
      <section class="card-block"><div class="scr-toolbar"><div class="seg-tabs" id="filer-kinds">${kinds.map((k) =>
        `<button type="button" data-k="${k}">${esc(t("h." + k))}<small>${k === "all" ? F.length : F.filter((f) => f.kind === k).length}</small></button>`).join("")}</div>
        <label class="scr-q"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.6"/><path d="M10.6 10.6 14 14"/></svg><input type="search" id="filer-q" autocomplete="off" placeholder="${esc(t("h.search"))}" aria-label="${esc(t("h.search"))}" value="${esc(hold.q)}"></label></div>
      <div class="filers" id="filer-grid"></div></section>`;
    const paint = () => {
      const q = hold.q.trim().toLowerCase();
      $("#filer-kinds").querySelectorAll("button").forEach((b) => { b.classList.toggle("active", b.dataset.k === hold.kind); b.setAttribute("aria-pressed", String(b.dataset.k === hold.kind)); });
      const list = F.filter((f) => (hold.kind === "all" || f.kind === hold.kind) && (!q || (f.name + " " + f.person).toLowerCase().includes(q) || f.top.some((p) => p.ticker.toLowerCase() === q)));
      $("#filer-grid").innerHTML = list.map((f) => `<a class="filer" href="#/holdings?f=${f.id}" data-filer="${f.id}">${avatar(f)}<span class="filer-t"><b>${esc(f.name)}</b><small>${esc(f.person || t("h." + f.kind))}</small></span>` +
        `<span class="filer-v">${money(f.value)}</span><span class="filer-top">${f.top.slice(0, 5).map((p) => logo(p.ticker)).join("")}</span></a>`).join("") || `<p class="note">${esc(t("empty.q", { q: hold.q }))}</p>`;
    };
    $("#filer-kinds").onclick = (e) => { const b = e.target.closest("[data-k]"); if (b) { hold.kind = b.dataset.k; paint(); } };
    $("#filer-q").oninput = (e) => { hold.q = e.target.value; paint(); };
    paint();
  }

  const money = (v) => {
    const a = Math.abs(v), sign = v < 0 ? "−" : "";
    return LRM + sign + "$" + (a >= 1e12 ? (a / 1e12).toFixed(2) + "T" : a >= 1e9 ? (a / 1e9).toFixed(1) + "B" : a >= 1e6 ? (a / 1e6).toFixed(0) + "M" : (a / 1e3).toFixed(0) + "K");
  };

  function paintFiler(f) {
    const body = holdingsBody();
    const tmSvg = holdingsTreemap(f);
    const trendSvg = aumTrendSVG(f.trend, body.clientWidth);
    const org = (p) => `<td class="g-name"><span class="who">${logo(p.ticker)}${p.ticker ? `<b>${esc(p.ticker)}</b>` : ""}<span class="muted">${esc(p.name)}</span></span></td>`;
    body.innerHTML = `
      <a class="back" href="#/holdings"><svg class="i i-14"><use href="#i-arrow-left"></use></svg>${esc(t("h.back"))}</a>
      <div class="filer-head">
        <div class="filer-id">${avatar(f, "lg")}<div><h2>${esc(f.name)}</h2><p>${f.person ? esc(f.person) + " · " : ""}${f.quarter}</p></div></div>
        <div class="filer-stats">
          <div><span>${t("holdings.value")}</span><b>${money(f.value)}</b></div>
          <div><span>${t("holdings.positions")}</span><b>${f.count.toLocaleString("en-US")}</b></div>
        </div>
      </div>
      <div class="two-col card-block">
        <section>
          <div class="block-head"><h2>${t("holdings.top")}</h2></div>
          <div class="table-wrap"><table class="data"><tbody>
            ${f.top.map((p) => `<tr${stockRow(p.ticker)}>${org(p)}<td>${money(p.value)}</td><td class="barcell"><i><u style="width:${p.weight / f.top[0].weight * 100}%"></u></i>${p.weight.toFixed(1)}%</td></tr>`).join("")}
          </tbody></table></div>
        </section>
        ${f.changes.length ? `<section>
          <div class="block-head"><h2>${t("holdings.changes")}</h2></div>
          <div class="table-wrap"><table class="data"><tbody>
            ${f.changes.map((c) => `<tr${stockRow(c.ticker)}>${org(c)}<td class="muted">${t("holdings." + c.action)}</td>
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
  }

  /* ---------------------------------------------------------------- chart patterns */
  const PAT_UP = ["cup", "ihs", "dbot", "atri", "flag"], PAT_DOWN = ["hs", "dtop", "dtri"];
  const patsBy = {};
  if (PATTERNS) PATTERNS.rows.forEach((r) => (patsBy[r.t] = patsBy[r.t] || []).push(r));
  const patternsOf = (tk) => patsBy[tk] || [];
  const patBadge = (p) => `<span class="sig-tag ${PAT_UP.includes(p.k) ? "up" : "down"}">${esc(t("pat." + p.k))}</span>`;
  const pat = { side: "all", kind: "", all: false };

  function patSVG(r) {
    const W = 320, H = 132, p = 8, K = chartInk(), up = PAT_UP.includes(r.k), v = r.c, lvl = r.level[0][1];
    const lo = Math.min(...v), hi = Math.max(...v), X = (i) => p + i / (v.length - 1) * (W - 2 * p), Y = (x) => H - p - (x - lo) / (hi - lo || 1) * (H - 2 * p);
    const pts = r.x.map((i, k) => X(i).toFixed(1) + "," + Y(r.points[k][1]).toFixed(1));
    return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${ZN.mark(0, W, 0, H)}<path d="M${X(r.x[0]).toFixed(1)},${Y(lvl).toFixed(1)}H${W - p}" stroke="${K.alt}" stroke-width="1.4"/>` +
      `<path d="M${v.map((c, i) => X(i).toFixed(1) + "," + Y(c).toFixed(1)).join("L")}" fill="none" stroke="${K.ink}" stroke-width="1.5" stroke-linejoin="round"/>` +
      `<path d="M${pts.join("L")}" fill="none" stroke="${K.alt}" stroke-width="2" stroke-linejoin="round"/>` +
      `<circle cx="${X(v.length - 1).toFixed(1)}" cy="${Y(v[v.length - 1]).toFixed(1)}" r="4" fill="${up ? K.bull : K.bear}"/></svg>`;
  }

  function renderPatterns() {
    if (!PATTERNS) return;
    const S = SCR_BY || (SCR_BY = Object.fromEntries(SCR_ROWS.map((r) => [r.t, r])));
    const all = PATTERNS.rows.filter((r) => S[r.t]).sort((a, b) => b.d.localeCompare(a.d) || (S[b.t].cap || 0) - (S[a.t].cap || 0));
    const inSide = (r) => pat.side === "all" || (pat.side === "bull" ? PAT_UP : PAT_DOWN).includes(r.k);
    const paint = () => {
      const count = (k) => all.filter((r) => r.k === k).length;
      $("#pat-sides").innerHTML = ["all", "bull", "bear"].map((k) => `<button type="button" class="${pat.side === k ? "active" : ""}" aria-pressed="${pat.side === k}" data-side="${k}">${esc(t("pat." + k))}</button>`).join("");
      $("#pat-kinds").innerHTML = PAT_UP.concat(PAT_DOWN).filter((k) => inSide({ k: k })).map((k) => `<button type="button" class="${pat.kind === k ? "active" : ""}" aria-pressed="${pat.kind === k}" data-kind="${k}">${esc(t("pat." + k))}<small>${count(k)}</small></button>`).join("");
      const list = all.filter((r) => inSide(r) && (!pat.kind || r.k === pat.kind)), show = pat.all ? list : list.slice(0, 24);
      $("#pat-grid").innerHTML = show.map((r) => `<button type="button" class="pat-card" data-t="${esc(r.t)}"><span class="pat-h">${stockCell(S[r.t])}${patBadge(r)}</span>${patSVG(r)}` +
        `<span class="pat-f"><span>${esc(t("pat.broke"))} ${r.d}</span><b class="${clsOf(r.since)}">${pctS(r.since, 1)}</b></span></button>`).join("") || `<p class="note">${esc(t("pat.none"))}</p>`;
      $("#pat-more").hidden = pat.all || list.length <= 24;
      $("#pat-more").textContent = t("dd.all", { n: list.length });
    };
    $("#pat-sides").onclick = (e) => { const b = e.target.closest("[data-side]"); if (b) { pat.side = b.dataset.side; pat.kind = ""; pat.all = false; paint(); } };
    $("#pat-kinds").onclick = (e) => { const b = e.target.closest("[data-kind]"); if (b) { pat.kind = pat.kind === b.dataset.kind ? "" : b.dataset.kind; pat.all = false; paint(); } };
    $("#pat-more").onclick = () => { pat.all = true; paint(); };
    $("#pat-grid").onclick = (e) => { const b = e.target.closest("[data-t]"); if (b) { state.stockRange = "1Y"; openStockModal(S[b.dataset.t]); } };
    paint();
    /* stored from the side each pattern bets on; shown from the stock's side, next to an ordinary day */
    const rows = PAT_UP.concat(PAT_DOWN, "any").filter((k) => PATTERNS.stats[k]).map((k) => {
      const s = PATTERNS.stats[k]["60"], dn = PAT_DOWN.includes(k);
      return { k: k, n: s.n, win: dn ? 100 - s.win : s.win, beat: dn ? 100 - s.beat : s.beat, avg: dn ? -s.avg : s.avg, ci: dn ? [-s.ci[1], -s.ci[0]] : s.ci };
    });
    $("#pat-stats").innerHTML = `<table class="data pin"><thead><tr><th>${esc(t("pat.kind"))}</th><th>${esc(t("pat.n"))}</th><th>${esc(t("pat.rose"))}</th><th>${esc(t("pat.beat"))}</th><th>${esc(t("pat.avg"))}</th></tr></thead><tbody>` +
      rows.map((r) => `<tr${r.k === "any" ? ' class="hit"' : ""}><td class="g-name">${esc(t("pat." + r.k))}</td><td>${r.n.toLocaleString("en-US")}</td><td>${r.win.toFixed(0)}%</td><td>${r.beat.toFixed(0)}%</td>` +
        `<td><span class="${clsOf(r.avg)}">${pctS(r.avg, 1)}</span> <small>${pctS(r.ci[0], 1)} … ${pctS(r.ci[1], 1)}</small></td></tr>`).join("") + "</tbody></table>";
  }
  let SCR_BY = null;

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
    const line = C.alt;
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
    s += ZN.mark(m.l, W - m.r, m.t, m.t + ph);
    s += `<rect x="${m.l}" y="${Y(-20).toFixed(1)}" width="${pw}" height="${(Y(yBot) - Y(-20)).toFixed(1)}" fill="${C.bear}" opacity=".06"/>`;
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
    s += `<g clip-path="url(#pclip)" fill="none" stroke="${C.axis}" stroke-width="1" opacity=".34">`;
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
      s += `<path d="${pathD(cur.path)}" fill="none" stroke="${line}" stroke-width="2.8" ` +
        `stroke-linejoin="round" stroke-linecap="round"/>`;
      const ld = cur.path[cur.path.length - 1];
      const cx = X(ld[0]), cy = Y(ld[1]);
      s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.6" fill="${line}" ` +
        `stroke="${C.halo}" stroke-width="1.5"/>`;
      const label = t("panic.now") + " " + pctS(ld[1], 1) + ", " +
        t("panic.dayN", { n: cur.days });
      const flip = cx > m.l + pw * 0.6;
      s += `<text x="${(cx + (flip ? -10 : 10)).toFixed(1)}" y="${(cy + 4).toFixed(1)}" ` +
        `text-anchor="${flip ? "end" : "start"}" font-size="11.5" font-weight="650" fill="${line}">${esc(label)}</text>`;
    }
    s += "</svg>";
    $("#panic-chart").innerHTML = s;

    $("#panic-legend").innerHTML =
      `<span><i style="border-color:${line}"></i>${esc(t("panic.now"))}</span>` +
      `<span><i style="border-color:${C.axis};opacity:.6"></i>${esc(t("panic.legend.past", { n: st.n }))}</span>` +
      `<span><span class="dot" style="border-color:${C.axis}"></span>${esc(t("panic.legend.low"))}</span>`;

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
    return v >= 0 ? "rgba(0,193,4," + a.toFixed(2) + ")" : "rgba(247,77,5," + a.toFixed(2) + ")";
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
    const pseudo = { id: m.id, name: m.name, dec: dec, tone: pts && pts.length && pts[pts.length - 1][1] < pts[0][1] ? -1 : 1 };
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
      '<div class="chart-box" id="chart"></div>';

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
      textColor: (b) => (isDark() ? "#ffffff" : "#16171a"),
      tip: (b) => b.name + " " + pctS(b.pct, 1),
      label: (b) => [textW(b.name, 12.5) < b.w - 12 ? b.name : b.etf, pctS(b.pct, 1)]
    });
  }

  /* ---------------------------------------------------------------- holdings charts */
  function holdingsTreemap(f) {
    const items = (f.top || []).map((p) => ({
      name: p.name, ticker: p.ticker, value: Math.max(1, p.value), weight: p.weight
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
      " L" + m.l + "," + (m.t + ph) + ' Z" fill="' + A.alt + '" fill-opacity=".12"/>';
    s += '<path d="' + d + '" fill="none" stroke="' + A.alt + '" stroke-width="2"/>';
    pts.forEach((p, i) => {
      s += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(p.v).toFixed(1) + '" r="3.4" fill="' + A.alt + '"/>';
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
      { height: 300, lo: 0, hi: 100, lineColor: "neutral", zones: ZN.of("crypto_fng"), comparePts: bpts, compareInd: btcInd });
  }

  /* parts of one whole: a ring and its key, whole percentages that add up to 100 */
  function donutSVG(parts, label) {
    const sum = parts.reduce((a, p) => a + p.v, 0) || 1, pc = parts.map((p) => p.v / sum * 100), n = pc.map(Math.floor);
    pc.map((v, i) => [v - n[i], i]).sort((a, b) => b[0] - a[0]).slice(0, 100 - n.reduce((a, b) => a + b, 0)).forEach((x) => { n[x[1]]++; });
    const r = 62, C = 2 * Math.PI * r, on = parts.findIndex((p) => p.on);
    let at = 0;
    const ring = parts.map((p, i) => {
      const len = pc[i] / 100 * C, seg = `<circle cx="80" cy="80" r="${r}" fill="none" stroke="${p.c}" stroke-width="${p.on ? 24 : 18}" stroke-dasharray="${Math.max(1, len - 2).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-at).toFixed(2)}" transform="rotate(-90 80 80)"><title>${esc(p.n)} ${n[i]}%</title></circle>`;
      at += len;
      return seg;
    }).join("");
    return `<svg class="donut" viewBox="0 0 160 160" role="img" aria-label="${esc(label)}">${ring}` +
      (on < 0 ? "" : `<text x="80" y="88" text-anchor="middle" class="donut-n">${n[on]}%</text>`) + '</svg><ul class="donut-key">' +
      parts.map((p, i) => `<li${p.on ? ' class="on"' : ""}><i style="background:${p.c}"></i><span>${esc(p.n)}</span><b>${n[i]}%</b></li>`).join("") + "</ul>";
  }
  function renderFng() {
    const host = $("#fng-panel");
    if (!CRYPTO || !host) return;
    host.hidden = false;
    const now = CRYPTO.latest.value, key = fngKey(now);
    $("#fng-gauge").innerHTML = gaugeSVG(now, FNG_BANDS, t("fng." + key), t("crypto.fng"));
    $("#fng-regimes").innerHTML = `<h3>${t("fng.share", { y: CRYPTO.fng_series[0][0].slice(0, 4) })}</h3><div class="donut-row">` +
      donutSVG(CRYPTO.regimes.map((r, i) => ({ v: r.pct, c: `var(--z${i})`, n: t("fng." + r.key), on: r.key === key })), t("fng.share", { y: CRYPTO.fng_series[0][0].slice(0, 4) })) + "</div>";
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
    return cfg;
  }
  let scrActive = null;
  const L2 = (zh, en) => (loc === "zh-TW" ? zh : en);

  /* The rules' limits. pipeline/signal_rules.py holds the same rules and limits
     for the backtest and the static pages; change both together. */
  const SCR_DEFAULTS = {
    buy: { rsMin: 40, dipMax: -5, d200Min: 0 },
    sell: { rsiP: 73, pos52: 78, d200Min: 5, exhRsi: 58, exhDD: -12, d5Max: 0, exitRs: 0, exitD200: 0 }
  };

  /* how many rows to list is the one thing kept in this browser */
  let scrLimit = 50;
  try { scrLimit = +JSON.parse(localStorage.getItem(SCR_KEY) || "{}").limit || 50; } catch (e) { /* keep 50 */ }
  let scrTab = "all";

  /* Rule definitions: setup test and same-day turn.
     `pass` is the setup; `turn` is what must happen in the session itself. */
  const COOL_TREND = 20;
  function scrRules(tab) {
    const c = scrActive || SCR_DEFAULTS;
    if (tab === "buy") return [
      { kind: "strong", cool: COOL_TREND,
        pass: (s) => s.rs12 != null && s.rs12 > c.buy.rsMin && s.offHigh != null && s.offHigh <= c.buy.dipMax &&
          s.d200 != null && s.d200 > c.buy.d200Min,
        turn: (s) => s.d5 != null && s.d5 > 0 && s.d5p != null && s.d5p <= 0 }
    ];
    const down = (s) => s.chg != null && s.chg < 0 && s.d5 != null && s.d5 <= c.sell.d5Max;
    const gone = (rs, d200) => rs != null && rs < c.sell.exitRs && d200 != null && d200 < c.sell.exitD200;
    return [
      { kind: "exit", cool: COOL_TREND,
        pass: (s) => gone(s.rs12, s.d200),
        turn: (s) => !gone(s.rs12p, s.d200p) },
      { kind: "over",
        pass: (s) => s.rsiP != null && s.rsiP >= c.sell.rsiP &&
          s.pos52 != null && s.pos52 >= c.sell.pos52 &&
          s.d200 != null && s.d200 >= c.sell.d200Min,
        turn: down },
      { kind: "weak",
        pass: (s) => s.rsi != null && s.rsi >= c.sell.exhRsi &&
          s.dd52 != null && s.dd52 >= c.sell.exhDD,
        turn: down }
    ];
  }

  /* A setup alone is not a signal: the session has to turn as well. */
  function scrScore(s, tab) {
    // daySnap() has no ticker; keep the rule set already chosen by the caller
    if (s && s.t) scrActive = cfgFor(s.t);
    const rules = tab === "all" ? scrRules("buy").concat(scrRules("sell")) : scrRules(tab);
    const passed = rules.filter((r) => r.pass(s) && r.turn(s));
    return { score: passed.length ? 100 : 0, passed: passed };
  }

  /* the signal badge: which setup produced this row */
  function sigBadge(kind) {
    const map = {
      strong: ["scr.sig.strong", "up"], exit: ["scr.sig.exit", "down"],
      over: ["scr.sig.over", "down"], weak: ["scr.sig.weak", "down"]
    };
    const m = map[kind];
    if (!m) return '<span class="muted">—</span>';
    return '<span class="sig-tag ' + m[1] + '">' + esc(t(m[0])) + "</span>";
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

  function renderScreener() {
    if (!SCR) return;
    const tabs = [["all", "scr.tab.all"], ["buy", "scr.buy"], ["sell", "scr.sell"]];
    const tb = $("#scr-tabs");
    tb.innerHTML = tabs.map((x) => '<button data-tab="' + x[0] + '" class="' + (x[0] === scrTab ? "active" : "") + '">' + t(x[1]) + "</button>").join("");
    tb.querySelectorAll("button").forEach((b) => {
      b.addEventListener("click", () => { scrTab = b.dataset.tab; renderScreener(); });
    });

    if (SCR_EV && SCR_EV.groups) {
      const a = SCR_EV.groups.oos, r = SCR_EV.groups.random;
      $("#scr-strip").innerHTML =
        statCell(t("scr.buy"), '<span class="up">' + signalsOf("buy").length + "</span>", SCR.as_of) +
        statCell(t("scr.sell"), '<span class="down">' + signalsOf("sell").length + "</span>", SCR.as_of) +
        statCell(t("ev.win"), a.win.toFixed(1) + "%", "n=" + a.n.toLocaleString("en-US"), a.win, "var(--bull-fill)") +
        statCell(t("ev.rand"), r.win.toFixed(1) + "%", "n=" + r.n.toLocaleString("en-US"), r.win, "var(--border-strong)") +
        statCell(t("ev.days"), a.days);
    }

    const lim = $("#scr-limit");
    lim.value = String(scrLimit);
    lim.onchange = () => {
      scrLimit = +lim.value;
      try { localStorage.setItem(SCR_KEY, JSON.stringify({ limit: scrLimit })); } catch (e) { /* private mode */ }
      paintScreener();
    };

    renderScrGroups();
    renderScrSearch();
    paintScreener();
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

  const stockCell = (s) => '<span class="scr-id">' + logo(s.t) + '<b class="scr-tick">' + esc(s.t) + '</b><span class="scr-name">' +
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
    const cap = state.scrQ ? Math.max(scrLimit, 200) : scrLimit;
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
      sortHead("pos52", "52W", "c-m") + '<th class="c-sec">' + t("scr.col.sector") + "</th>" +
      '<th class="c-m"></th></tr></thead><tbody>' +
      top.map((r) => {
        const s = r.s;
        return '<tr tabindex="0" data-t="' + s.t + '">' +
          '<td><span class="starred">' + window.DIPGOD_ACCOUNT.star(s.t) + stockCell(s) + "</span></td>" +
          "<td>" + r.passed
            .map((x) => sigBadge(x.kind)).join(" ") + "</td>" +
          "<td>" + nf(s.px, 2) + "</td>" +
          '<td class="' + clsOf(s.chg) + '">' + pctS(s.chg, 2) + "</td>" +
          '<td class="c-m ' + clsOf(s.r1m) + '">' + pctS(s.r1m, 1) + "</td>" +
          '<td class="c-m ' + clsOf(s.r12m) + '">' + pctS(s.r12m, 0) + "</td>" +
          '<td class="c-m barcell">' + (s.pos52 == null ? "—" : '<i class="pin"><u style="inset-inline-start:' + Math.min(96, s.pos52) + '%"></u></i>' + s.pos52.toFixed(0) + "%") + "</td>" +
          '<td class="scr-sector c-sec">' + esc(sectorName(s.s)) + "</td>" +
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
        if (s) openStockModal(s);
      });
    });
  }

  /* ------------------------------------------------------- stock detail + backtest */
  const PX_CACHE = window.DIPGOD_PX || (window.DIPGOD_PX = {});
  const STK_RANGES = [["1Y", 1], ["3Y", 3], ["5Y", 5], ["MAX", 0]];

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

  function loadPx(t, cb, dir) {
    const got = () => { PX_DECODED[t] = PX_DECODED[t] || decodePx(PX_CACHE[t]); cb(PX_DECODED[t]); };
    if (PX_CACHE[t]) got();
    else lazyLoad("data/" + (dir || "px") + "/" + t + ".js", (ok) => (ok ? got() : cb(null)));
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

  /* Replay the live rule over one stock's history. A signal is the session
     where the setup is in place AND the price turns; one per episode, so a
     long move cannot spam the chart. */
  function stockSignals(ctx) {
    const buy = backtest(ctx, "buy").hits, sell = backtest(ctx, "sell").hits;
    return { hits: buy.map((i) => ({ i: i, type: "buy" })).concat(sell.map((i) => ({ i: i, type: "sell" }))).sort((a, b) => a.i - b.i),
             pairs: pairTrades(ctx, buy, sell) };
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
      if (m0 && m1) out.push({ e: e, x: x, open: s == null || s + 1 > stop, r: r - 0.3, vs: r - 0.3 - (m1 / m0 - 1) * 100 });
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
    return { hits: hits };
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

  function paintStockChart(s, ctx, sig) {
    const host = $("#chart");
    if (!host) return;
    if (!ctx) {
      host.innerHTML = '<div class="chart-empty">' + esc(t("stk.nodata")) + "</div>";
      return;
    }
    const start = stockRangeCut(ctx.d, state.stockRange), pts = [];
    for (let i = start; i < ctx.n; i++) pts.push([ctx.d[i], ctx.c[i]]);
    /* a stock's price line is neutral: colour marks signals and measured ranges */
    drawChart(host, pts, { id: s.t, name: s.t, dec: 2, tone: 1 }, {
      height: 380, lineColor: "neutral",
      markers: sig.hits.filter((h) => h.i >= start).map((h) => ({ d: ctx.d[h.i], type: h.type })),
      shapes: patternsOf(s.t)
    });
  }

  /* the holders we follow that own this stock; the list loads with the first panel opened */
  function paintHeld(s) {
    const draw = () => {
      const box = $("#stk-held"), rows = (window.DIPGOD_HOLDERS || {})[s.t];
      if (!box || state.stock !== s || !rows || !rows.length || !HOLDINGS) return;
      box.innerHTML = '<div class="block-head"><h2>' + esc(t("stk.held")) + '</h2></div><div class="table-wrap"><table class="data"><thead><tr><th>' + esc(t("h.filer")) +
        "</th><th>" + esc(t("holdings.value")) + "</th><th>" + esc(t("h.weight")) + "</th><th>" + esc(t("h.move")) + "</th></tr></thead><tbody>" +
        rows.map(([i, v, w, d]) => {
          const f = HOLDINGS.filers[i];
          return `<tr class="clickable" tabindex="0" data-filer="${f.id}"><td class="g-name"><span class="who">${avatar(f, "sm")}<span>${esc(f.name)}</span></span></td><td>${money(v * 1e6)}</td>` +
            `<td>${w.toFixed(1)}%</td><td class="${clsOf(d)}">${d ? (d > 0 ? LRM + "+" : "") + money(d * 1e6) : "—"}</td></tr>`;
        }).join("") + "</tbody></table></div>";
      box.querySelectorAll("[data-filer]").forEach((tr) => tr.addEventListener("click", () => { hideSheet(); sheetPushed = false; openFiler(tr.dataset.filer); }));
    };
    if (window.DIPGOD_HOLDERS) draw(); else lazyLoad("data/holders.js", draw);
  }

  /* what following this stock's signals would have done, trade by trade */
  function renderStockTrades(ctx, sig) {
    const box = $("#stk-trades"), ps = sig.pairs;
    if (!box) return;
    if (!ps.length) { box.innerHTML = ""; return; }
    const mean = (k) => ps.reduce((a, p) => a + p[k], 0) / ps.length;
    const cell = (k, v, c) => '<div><span class="cell-k">' + esc(k) + '</span><span class="cell-v"><b class="' + (c || "") + '">' + v + "</b></span></div>";
    box.innerHTML = '<div class="stats">' + cell(t("stk.trades"), ps.length) +
      cell(t("ev.win"), (ps.filter((p) => p.r > 0).length / ps.length * 100).toFixed(0) + "%") +
      cell(t("stk.avg"), pctS(mean("r"), 1), clsOf(mean("r"))) + cell(t("stk.vs"), pctS(mean("vs"), 1), clsOf(mean("vs"))) + "</div>" +
      '<div class="table-wrap"><table class="scr"><thead><tr><th>' + esc(t("scr.buy")) + "</th><th>" + esc(t("scr.col.price")) + "</th><th>" + esc(t("scr.sell")) + "</th><th>" +
      esc(t("scr.col.price")) + "</th><th>" + esc(t("stk.result")) + '</th><th class="c-m">' + esc(t("stk.vs")) + "</th></tr></thead><tbody>" +
      ps.slice(-8).reverse().map((p) => "<tr><td>" + ctx.d[p.e] + "</td><td>" + nf(ctx.c[p.e], 2) + "</td><td>" +
        (p.open ? '<span class="muted">' + esc(t("stk.open")) + "</span>" : ctx.d[p.x]) + "</td><td>" + nf(ctx.c[p.x], 2) + '</td><td class="' + clsOf(p.r) + '">' + pctS(p.r, 1) +
        '</td><td class="c-m ' + clsOf(p.vs) + '">' + pctS(p.vs, 1) + "</td></tr>").join("") + "</tbody></table></div>";
  }

  function openStockModal(s) {
    state.current = null;
    state.market = null;
    state.marketKind = null;
    state.stock = s;
    state.stockCtx = state.stockSig = null;
    showSheet("s=" + encodeURIComponent(s.t));
    $("#btnFull").style.display = "none";
    $("#sheetTitle").innerHTML = logo(s.t, true) + "<span>" + esc(s.t + " · " + s.n) + "</span>";
    $("#sheetMeta").innerHTML = "<span>" + esc(sectorName(s.s)) + "</span><span>" + esc(SCR.as_of) + "</span>";

    const now = scrScore(s, "all").passed, chg = [["1D", s.chg, 2], ["1M", s.r1m, 1], ["3M", s.r3m, 1], ["1Y", s.r12m, 1]];
    $("#sheetBody").innerHTML =
      '<div class="sheet-top">' +
        '<div class="sheet-val">' + nf(s.px, 2) + "<small>USD</small></div>" + window.DIPGOD_ACCOUNT.star(s.t) +
        '<div class="sheet-chg">' + chg.map((c) => '<span class="' + clsOf(c[1]) + '"><em>' + c[0] + "</em>" + pctS(c[1], c[2]) + "</span>").join("") + "</div>" +
        '<div id="stk-score">' + (now.map((x) => sigBadge(x.kind)).join(" ") || '<span class="sig-none">' + esc(t("scr.sig.none")) + "</span>") +
          patternsOf(s.t).map((p) => " " + patBadge(p)).join("") + "</div>" +
        '<div class="ranges" id="stk-ranges"></div>' +
      "</div>" +
      '<div class="chart-box" id="chart"></div><div id="stk-trades"></div><div id="stk-held"></div>';

    const rb = $("#stk-ranges");
    rb.innerHTML = STK_RANGES.map((r) => '<button class="range-btn' +
      (r[0] === state.stockRange ? " active" : "") + '" data-r="' + r[0] + '">' + r[0] + "</button>").join("");
    rb.querySelectorAll(".range-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.stockRange = btn.dataset.r;
        rb.querySelectorAll(".range-btn").forEach((x) => x.classList.toggle("active", x === btn));
        if (state.stockSig) paintStockChart(s, state.stockCtx, state.stockSig);
      });
    });
    paintHeld(s);

    $("#chart").innerHTML = '<div class="chart-empty">' + t("modal.loading") + "</div>";
    loadPx(s.t, (px) => {
      if (state.stock !== s) return;
      if (!px) { paintStockChart(s, null, null); return; }
      state.stockCtx = buildCtx(px, SCR.bench);
      state.stockSig = stockSignals(state.stockCtx);
      paintStockChart(s, state.stockCtx, state.stockSig);
      renderStockTrades(state.stockCtx, state.stockSig);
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
      return { b: r.t, n: r.n, img: logo(r.t), html: sig.length ? sig.map((x) => sigBadge(x.kind)).join(" ") : "",
        tag: (r.g || []).includes("etf") ? "ETF" : "", go: () => openStockModal(r) };
    }));
    add(t("nav.indicators"), IND.filter((i) => (indName(i) + " " + i.src_id + " " + i.id + " " + ((TEXT.en[i.id] || {}).desc || "")).toLowerCase().includes(s))
      .sort((a, b) => indName(b).toLowerCase().includes(s) - indName(a).toLowerCase().includes(s)).slice(0, 8).map(ind));
    if (HOLDINGS) add(t("nav.holdings"), HOLDINGS.filers.filter((f) => (f.name + " " + f.person).toLowerCase().includes(s)).slice(0, 6)
      .map((f) => ({ b: f.name, n: f.person, img: avatar(f, "xs"), go: () => openFiler(f.id) })));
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
      return head + '<div class="cmd-i" role="option" id="cmd-' + i + '" data-i="' + i + '">' + (x.img || "") + "<b>" + esc(x.b) + "</b><span>" + esc(x.n || "") +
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
    logo: (tk) => logo(tk), stockCell: stockCell, nf: nf, pctS: pctS, clsOf: clsOf, spark: (s) => sparkline(s.spark, { tone: sparkTone(s.spark) }),
    open: (tk) => { const s = SCR_ROWS.find((x) => x.t === tk); if (s) openStockModal(s); }
  };

  boot();
  window.DIPGOD_ACCOUNT.boot();
})();
