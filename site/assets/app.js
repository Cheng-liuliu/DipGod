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
      // the browser extension passes its own language to people who have not chosen one here
      const given = new URLSearchParams(location.search).get("lang");
      if (given && LOCALES.some((l) => l.code === given)) { localStorage.setItem(STORE, given); return given; }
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

  const ZN = window.DIPGOD_ZONES, PG = window.DIPGOD_PAGER;

  /* a company's logo or a holder's picture over the first letter, which stays when there is no image */
  const pic = (src, letter, cls) => `<span class="${cls}" aria-hidden="true">${esc(letter)}` +
    (src ? `<img src="${src}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : "") + "</span>";
  const logo = (tk, big) => pic(tk ? "assets/logos/" + encodeURIComponent(tk) + ".webp" : "", (tk || "·").charAt(0), "logo" + (big ? " big" : ""));
  const avatar = (f, cls) => pic(f.img ? "assets/filers/" + f.id + ".webp" : "",
    f.name.split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join(""), "ava" + (cls ? " " + cls : ""));
  /* flags and coins are drawn files, because Windows has no flag emoji */
  const flag = (id, big) => `<img class="flag${big ? " big" : ""}" src="assets/flags/${id}.svg" alt="" width="${big ? 30 : 18}" height="${big ? 20 : 12}">`;
  const COINS = { btc: ["btc"], btc_dominance: ["btc"], eth: ["eth"], eth_btc: ["eth", "btc"], usdt_dominance: ["usdt"], usdt_supply: ["usdt"] };
  const coin = (id, big) => (COINS[id] || []).map((c) => `<img class="coin${big ? " big" : ""}" src="assets/coins/${c}.svg" alt="" width="${big ? 22 : 16}" height="${big ? 22 : 16}">`).join("");

  /* dates the way the reader's language writes them */
  const dateFmt = {};
  function day(d, opts, key) {
    const k = loc + key;
    try {
      dateFmt[k] = dateFmt[k] || new Intl.DateTimeFormat(loc, Object.assign({ timeZone: "UTC" }, opts));
      return dateFmt[k].format(new Date(d.slice(0, 10) + "T00:00:00Z"));
    } catch (e) { return d; }
  }
  const fullDay = (d) => day(d, { year: "numeric", month: "short", day: "numeric" }, "d");
  const monthDay = (d) => day(d, { year: "numeric", month: "short" }, "m");
  // one address per build, so files of two builds never mix
  const VERSION = "?v=" + String((window.DIPGOD_CATALOG || {}).generated_at || "").replace(/\D/g, "");
  const lazyLoad = (src, cb) => {
    const sc = document.createElement("script");
    sc.src = src + VERSION;
    sc.onload = () => cb(true);
    sc.onerror = () => cb(false);
    document.head.appendChild(sc);
  };
  const zoneTag = (z) => (z ? `<span class="zone-tag ${z.tone}">${ZN.name(z.key, loc)}</span>` : "");

  /* ---------------------------------------------------------------- format */
  // left-to-right mark: in Arabic a leading sign would otherwise jump behind its number
  const LRM = "\u200e";
  const num = (text) => window.DIPGOD_NUM(text, loc);        // in the reader's way of writing figures: numbers.js
  const nf = (v, d) =>
    v == null || !isFinite(v) ? "—"
      : num(v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }));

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

  const subName = (k) => (I18N.subs[loc] || I18N.subs.en)[k];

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
        <td class="g-name">${coin(i.id)}${esc(indName(i))}</td>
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
             <i><u style="width:${p.score}%;background:${BANDS[zoneIdx(p.score)]}"></u></i><b>${p.score.toFixed(0)}</b></button>`;
         }).join("")}
       </div>`).join("");

    renderHist();
    $("#snapshot").innerHTML = KEY_MARKETS.map((id) => BY_ID[id]).filter(Boolean).map((i) =>
      `<button class="cell" data-ind="${i.id}"><span class="cell-k">${coin(i.id)}${esc(indName(i))}</span>
        <span class="cell-v"><b>${fmtValue(i, i.latest.value)}${i.unit === "%" ? "%" : ""}</b>
        <span class="${deltaClass(i, i.latest.chg_1m)}">${fmtDelta(i, i.latest.chg_1m)}</span><small>1M</small></span>
        ${indSpark(i)}</button>`).join("");
    renderDate();
  }

  /* the day of the data with a green dot, and for US prices whether a newer day is on its way; an
     older year is written out, without the dot */
  const dataDate = () => (window.DIPGOD_STATS || {}).as_of || CAT.composite.as_of;
  function freshDay(d, us) {
    const old = d.slice(0, 4) < dataDate().slice(0, 4);
    return `<span title="${esc(t("data.asof", { d: fullDay(d) }))}">${esc(old ? fullDay(d) : shortDay(d))}${us && window.DIPGOD_MARKET_DAY.updating(d, new Date()) ? " · " + esc(t("data.soon")) : ""}${old ? "" : '<i class="fresh" aria-hidden="true"></i>'}</span>`;
  }
  const renderDate = () => { $("#freshness").innerHTML = freshDay(dataDate(), true); };
  document.addEventListener("visibilitychange", () => { if (!document.hidden) renderDate(); });

  /* the file keeps daily points for recent years and monthly ones before that; long
     ranges use one resolution throughout, or the recent years look falsely volatile */
  const lastOf = (key) => (pts) => pts.filter((p, i) => !pts[i + 1] || key(pts[i + 1][0]) !== key(p[0]));
  const monthly = lastOf((d) => d.slice(0, 7));
  const weekly = lastOf((d) => Math.floor((Date.parse(d + "T00:00:00Z") / 864e5 + 3) / 7));      // Monday to Sunday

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
    drawChart($("#comp-chart"), compRange === "1Y" ? pts : compRange === "5Y" ? weekly(pts) : monthly(pts),
      { id: "composite", name: t("comp.name"), dec: 0 },
      { height: 264, lo: 0, hi: 100, lineColor: "neutral", zones: ZN.of("composite") });
  }

  /* the area under a line fades out towards the axis */
  let fadeN = 0;
  function fade(d, color, top) {
    const id = "fd" + (++fadeN);
    return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="${top}"/>` +
      `<stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient><path d="${d}" fill="url(#${id})"/>`;
  }

  /* ---------------------------------------------------------------- sparkline */
  function sparkline(pts, ind) {
    if (!pts || pts.length < 2) return "";
    const W = 240, H = 40, p = 3;
    // values, or one character a point (pipeline/web_data.py)
    const vals = Array.from(pts, (d) => (typeof d === "string" ? parseInt(d, 36) : d));
    let lo = Math.min(...vals), hi = Math.max(...vals);
    if (hi === lo) { hi += 1; lo -= 1; }
    const x = (i) => p + (i * (W - 2 * p)) / (pts.length - 1);
    const y = (v) => H - p - ((v - lo) / (hi - lo)) * (H - 2 * p);
    let d = "";
    vals.forEach((v, i) => { d += (i ? "L" : "M") + x(i).toFixed(1) + "," + y(v).toFixed(1); });
    const C = chartInk();
    const color = ind.tone > 0 ? C.bull : ind.tone < 0 ? C.bear : C.ink;
    const z = ZN.paint(ind.zones || [], { d: d, Y: y, x0: p, x1: W - p, top: 0, bottom: H, spark: true });
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${z.under}
      ${(ind.zones || []).length ? "" : fade(`${d}L${W - p},${H} L${p},${H} Z`, color, ind.tone ? ".36" : ".22")}
      <path d="${d}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>${z.over}
      <path d="M${x(vals.length - 1).toFixed(1)},${y(vals[vals.length - 1]).toFixed(1)}h.01" fill="none" stroke="${color}" stroke-width="4.5" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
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
      <div class="card-name">${zoneTag(ZN.hit(zones, ind.latest.value))}${coin(ind.id)}${indName(ind)}</div>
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
  const state = { cat: null, current: null, range: "5Y", compare: null, full: false, market: null, marketKind: null, globalPeriod: "m", marketRange: "MAX", stock: null, stockRange: "3Y", stockCtx: null, stockSig: null, scrQ: "", scrGroup: "all", scrSort: null };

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
      sec.appendChild(grid);
      host.appendChild(sec);
      const key = "ind-" + cat.id;
      const paint = () => {
        grid.textContent = "";
        PG.cut(key, items, { size: state.cat ? 24 : 12, sig: state.cat, paint: paint }).forEach((i) => grid.appendChild(card(i)));
        PG.put(grid, key);
      };
      paint();
    });
    $("#count").textContent = shown < IND.length ? t("count", { n: shown, total: IND.length }) : "";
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
    const dark = document.documentElement.dataset.theme === "dark", red = redUp();
    const green = dark ? "#1fd13a" : "#00b812", hot = dark ? "#ff5a1f" : "#f74d05";
    return {
      dark: dark,
      ink: dark ? "#c9c9d0" : "#50515b",      // series line, hover rule, needle: softer than text
      grid: dark ? "#424242" : "#dcdce0",     // horizontal rules: barely there
      axis: dark ? "#92929a" : "#75757e",     // tick and date labels
      halo: dark ? "#121212" : "#ffffff",     // marker outline = canvas colour
      legend: dark ? "#d4d4d4" : "#3f3f46",
      alt: dark ? "#a78bfa" : "#8b5cf6",      // second series
      warn: dark ? "#f5a524" : "#c97a00",
      bull: red ? hot : green,
      bear: red ? green : hot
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
    const wide = (u) => Math.ceil(textW(pctLab(u), 11.5)) + 12;
    const m = { l: cmpInd && !rebased ? Math.ceil(textW(nf(Math.max(...cvals.filter((v) => v != null), 0) * 1.08, Math.max(...cvals.filter((v) => v != null), 0) >= 100 ? 0 : 2), 11.5)) + 14 : 2, t: cmpInd ? 34 : 14, b: 30,
                r: rebased ? Math.max(wide(lo), wide(hi)) + 6 : 0 };
    const ph = H - m.t - m.b;
    const room = (opts.markers && opts.markers.length) || (opts.insiders || []).some((r) => r[0] >= pts[0][0]) ? ZN.ROOM / Math.max(80, ph - ZN.ROOM * 2) : 0;
    const pad = (hi - lo) * Math.max(0.08, room) || 1;
    lo -= pad; hi += pad;
    if (zones.length) [lo, hi] = ZN.reach(zones, lo, hi);
    if (opts.lo != null) { lo = opts.lo; hi = opts.hi; }
    /* the axis is as wide as its longest label and ends flush with the panel */
    const dec = ind.dec != null ? ind.dec : 2;
    const yTicks = niceTicks(lo, hi, H < 200 ? 3 : 5), tickT = (v) => (rebased ? nf(v, 0) + "%" : nf(v, Math.abs(v) >= 100 ? 0 : dec));
    m.r = Math.max(m.r, ...yTicks.map((v) => Math.ceil(textW(tickT(v), 11.5)) + 14));
    const pw = W - m.l - m.r;
    /* compact() keeps daily points for the recent years but only MONTHLY
       samples for older history. Spacing points equally by index would give
       30 years the same width as one recent year, so X follows real calendar
       time instead. All hover / drag / label lookups resolve through times[]. */
    const firstD = pts[0][0];
    const T = (d) => Date.parse(d + "T00:00:00Z");
    const times = pts.map((p) => T(p[0]));
    const timeOK = times.every((t) => Number.isFinite(t)) &&
      times[times.length - 1] > times[0] &&
      times.every((t, i) => i === 0 || t >= times[i - 1]);
    const t0 = times[0], tSpan = timeOK ? times[times.length - 1] - t0 : 1;
    // fall back to index spacing if a series ever ships unparseable dates
    const X = timeOK ? (i) => m.l + ((times[i] - t0) / tSpan) * pw
                     : (i) => m.l + (i * pw) / (pts.length - 1);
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
    /* a price line should stay quiet: colour is reserved for signals and for
       the measured range, so callers can force a neutral stroke */
    const C = chartInk();
    const color = opts.lineColor === "neutral" ? C.ink
      : opts.lineColor || (ind.tone > 0 ? C.bull : ind.tone < 0 ? C.bear : C.ink);
    const cColor = C.alt;

    /* what is drawn; opts.soft takes the burrs off within that many pixels, and every figure stays the real one */
    const soft = (v) => (opts.soft ? ZN.soften(v, opts.soft * v.length / pw) : v), dv = soft(vals), cdv = soft(cvals);
    const yAt = (i) => Y(dv[i]), run = (a, b) => ZN.curve(dv.map((v, i) => [X(i), Y(v)]), a, b), thick = opts.soft ? 1.5 : 1.8;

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

    const lastV = vals[vals.length - 1], lastY = Y(lastV);
    const tagT = (txt, y, fill) => `<rect x="${W - Math.ceil(textW(txt, 11.5)) - 12}" y="${(y - 9).toFixed(1)}" width="${Math.ceil(textW(txt, 11.5)) + 12}" height="18" rx="3" fill="${fill}"/>` +
      `<text x="${W - 6}" y="${(y + 3.7).toFixed(1)}" text-anchor="end" font-size="11.5" font-weight="600" fill="${C.halo}">${txt}</text>`;
    const tag = (v, y, fill) => tagT(rebased ? pctLab(rel(v, vals[i0])) : fmtValue(ind, v), y, fill);
    /* the value on the axis takes the colour of the zone it is in */
    const inkAt = (v, base) => { const z = ZN.hit(zones, v); return z ? `var(--${z.tone})` : base; };
    let d = "";
    if (opts.soft) d = run(0, pts.length - 1);
    else pts.forEach((p, i) => { d += (i ? "L" : "M") + X(i).toFixed(1) + "," + Y(p[1]).toFixed(1); });
    const zbox = { d: d, Y: Y, x0: m.l, x1: W - m.r, top: m.t, bottom: m.t + ph, loc: loc, fmt: (v) => nf(v, v % 1 ? 2 : 0) };
    const zp = ZN.paint(zones, zbox);
    s += zp.under;
    yTicks.forEach((tk) => {
      const y = S(tk);
      if (y < m.t - 1 || y > m.t + ph + 1) return;
      s += `<line x1="${m.l}" y1="${y.toFixed(1)}" x2="${W - m.r}" y2="${y.toFixed(1)}" stroke="${C.grid}" stroke-width="1" stroke-dasharray="1 4"/>`;
      if (!rebased || Math.abs(y - lastY) > 14) s += `<text x="${W}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="11.5" fill="${C.axis}">${tickT(tk)}</text>`;
    });
    if (cmpInd && !rebased && cvals.some((v) => v != null)) {
      niceTicks(cLo, cHi, 5).forEach((tk) => {
        const y = CY(tk);
        if (y < m.t - 1 || y > m.t + ph + 1) return;
        s += `<text x="${m.l - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="11.5" fill="${cColor}">${nf(tk, Math.abs(tk) >= 100 ? 0 : (cmpInd.dec != null ? cmpInd.dec : 2))}</text>`;
      });
    }

    const pathOf = (arr, y) => {
      let q = "", on = false;
      arr.forEach((v, i) => { if (v == null) { on = false; return; } q += (on ? "L" : "M") + X(i).toFixed(1) + "," + y(v).toFixed(1); on = true; });
      return q;
    };
    if (!cmpInd && !zones.length) s += fade(`${d}L${X(pts.length - 1).toFixed(1)},${m.t + ph} L${m.l},${m.t + ph} Z`, color, ind.tone && opts.lineColor !== "neutral" ? ".3" : ".22");
    else if (!cmpInd) s += fade(`${d}L${X(pts.length - 1).toFixed(1)},${m.t + ph} L${m.l},${m.t + ph} Z`, color, ".18");

    if (cmpInd) {
      const cd = opts.soft && i0 >= 0 && !cvals.slice(i0).includes(null) ? ZN.curve(cdv.map((v, i) => [X(i), CY(v)]), i0, pts.length - 1) : pathOf(cdv, CY);
      if (cd) s += `<path d="${cd}" fill="none" stroke="${cColor}" stroke-width="${thick}" stroke-linejoin="round" stroke-linecap="round"/>`;
    }
    s += `<path d="${d}" fill="none" stroke="${color}" stroke-width="${thick}" stroke-linejoin="round" stroke-linecap="round"/>` + zp.over + ZN.labels(zones, zbox);

    /* the top and bottom of the range on show */
    if (!cmpInd && !opts.markers && H >= 200) [[vals.indexOf(Math.max(...vals)), -8], [vals.indexOf(Math.min(...vals)), 16]].forEach(([i, dy]) => {
      if (X(i) > W - m.r - 40) return;
      const x = X(i), y = Y(vals[i]), end = x < m.l + 40 ? "start" : "middle";
      s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.8" fill="${C.halo}" stroke="${inkAt(vals[i], color)}" stroke-width="1.6"/>` +
        `<text x="${x.toFixed(1)}" y="${Math.max(m.t + 9, Math.min(m.t + ph - 3, y + dy)).toFixed(1)}" text-anchor="${end}" font-size="11.5" font-weight="600" fill="${C.legend}" stroke="${C.halo}" stroke-width="3" paint-order="stroke">${fmtValue(ind, vals[i])}</text>`;
    });

    const lastC = cvals.length ? cvals[cvals.length - 1] : null;
    let cy1 = lastC == null ? 0 : CY(lastC);
    if (lastC != null) {
      s += `<circle cx="${(W - m.r).toFixed(1)}" cy="${cy1.toFixed(1)}" r="3.4" fill="${cColor}"/>`;
      if (Math.abs(cy1 - lastY) < 19) cy1 = lastY + (cy1 < lastY ? -19 : 19);
      if (rebased) s += tagT(pctLab(rel(lastC, cvals[i0])), cy1, cColor);
    }
    s += `<circle cx="${(W - m.r).toFixed(1)}" cy="${lastY.toFixed(1)}" r="3.4" fill="${inkAt(lastV, color)}"/>`;
    if (rebased) s += tag(lastV, lastY, inkAt(lastV, color));     // the value itself stands above the chart

    const at = (d) => { const i = pts.findIndex((q) => q[0] >= d); return i < 0 ? pts.length - 1 : i; };
    shapes.filter((g) => g.points[0][0] >= firstD).forEach((g) => {
      const p = g.points.map(([d, v]) => [X(at(d)), opts.soft ? yAt(at(d)) : Y(v)]), xy = (q) => q[0].toFixed(1) + "," + q[1].toFixed(1);
      s += `<path d="M${p.map(xy).join("L")}" fill="none" stroke="${C.alt}" stroke-width="2" stroke-linejoin="round"/>` +
        p.map((q) => `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="3.2" fill="${C.halo}" stroke="${C.alt}" stroke-width="1.8"/>`).join("") +
        `<path d="M${g.level.map(([d, v]) => xy([X(at(d)), Y(v)])).join("L")}" fill="none" stroke="${C.alt}" stroke-width="1.6"/>`;
    });

    /* insider trades: a dot on the line for each day, and a see-through tag with the title of each person who
       traded. Buys hang under the line and sales stand over it; tags may cover each other */
    const people = [], TAG = 17;
    [1, -1].forEach((side) => {
      const days = {};
      (opts.insiders || []).filter((r) => r[3] === side && r[0] >= firstD).sort((a, b) => b[4] - a[4]).forEach((r) => {
        const i = at(r[0]), day = days[i] = days[i] || {};
        (day[r[1]] = day[r[1]] || []).push(r);
      });
      Object.entries(days).forEach(([i, day]) => {
        const y = yAt(i), all = Object.values(day);
        s += `<circle cx="${X(i).toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="${side > 0 ? C.bull : C.bear}"/>`;
        const tags = all.map((rows) => {
          const text = t("role." + rows[0][2]), w = textW(text, 10.5) + 6;
          return { side: side, i: +i, rows: rows, text: text, w: w, at: X(i), x: Math.max(m.l + w / 2, Math.min(W - m.r - w / 2, X(i))) };
        });
        // always right at its point, whatever else is there; only the edge of the chart holds it back
        tags.forEach((g) => { g.tip = Math.max(1, Math.min(m.t + ph - TAG - 1, side > 0 ? y + 9 : y - 9 - TAG)); });
        people.push(...tags.reverse());      // the largest trade of the day is drawn last, on top
      });
    });
    s += `<g id="people">`;
    people.forEach((g) => {
      const c = g.side > 0 ? "var(--bull)" : "var(--bear)", x = g.x - g.w / 2, y = g.tip, k = g.side, e = k > 0 ? y : y + TAG, px = Math.max(x + 7, Math.min(x + g.w - 7, g.at)), n = (v) => v.toFixed(1);
      // a box with a small point towards the line
      const box = `M${n(x)},${n(y)}` + (k > 0 ? `H${n(px - 4)}L${n(px)},${n(e - 4)}L${n(px + 4)},${n(e)}` : "") + `H${n(x + g.w)}V${n(y + TAG)}` + (k < 0 ? `H${n(px + 4)}L${n(px)},${n(e + 4)}L${n(px - 4)},${n(e)}` : "") + `H${n(x)}Z`;
      s += `<g class="ins-tag"><path d="${box}" fill="${C.halo}" fill-opacity=".82"/><path d="${box}" fill="${c}" fill-opacity=".2" stroke="${c}" stroke-opacity=".5" stroke-linejoin="round"/>` +
        `<text x="${n(g.x)}" y="${n(y + 12.2)}" text-anchor="middle" font-size="10.5" font-weight="600" style="fill:${c}">${esc(g.text)}</text></g>`;
    });
    s += "</g>";
    const traders = (g) => {
      const by = {}, a = g.rows[0][0];
      g.rows.forEach((r) => { const p = by[r[1]] = by[r[1]] || [r[1], r[2], 0, 0]; p[2] += r[4]; p[3] += r[5]; });
      const all = Object.values(by).sort((p, q) => q[2] - p[2]), cells = (tag, xs) => "<tr>" + xs.map((x) => `<${tag}>${x}</${tag}>`).join("") + "</tr>";
      return `<b>${shortDay(a)}</b> · <b class="${g.side > 0 ? "up" : "down"}">${esc(t(g.side > 0 ? "scr.sig.low" : "scr.sig.over"))}</b>` +
        "<table>" + cells("th", ["ins.shares", "scr.col.price", "ins.value"].map((k) => esc(t(k)))) + all.slice(0, 5).map((p) =>
          `<tr><td colspan="3">${esc(p[0])} · ${esc(t("role." + p[1]))}</td></tr>` + cells("td", [nf(p[3], 0), "$" + nf(p[2] / p[3], 2), window.DIPGOD_COMPANY.cash(p[2])])).join("") +
        "</table>" + (all.length > 5 ? "+" + (all.length - 5) : "");
    };

    // buys sit below the price and sells above it, so a marker never hides the line
    if (opts.markers && opts.markers.length) {
      const byDate = {};
      pts.forEach((q, i) => { byDate[q[0]] = i; });
      s += ZN.pins(opts.markers.filter((mk) => byDate[mk.d] != null).map((mk) => ({
        x: X(byDate[mk.d]), y: yAt(byDate[mk.d]), side: mk.type,
        title: `${fullDay(mk.d)} · ${esc(t(mk.type === "sell" ? "scr.sell" : "scr.buy"))}`
      })), zbox, true);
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
        ticks.push({ x: X(i), label: pts.length > 900 ? pts[i][0].slice(0, 4) : monthDay(pts[i][0]) });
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
      // a new company: with under half a year on the axis, months would repeat
      const name = tSpan < 183 * 864e5 ? shortDay : monthDay;
      const fit = Math.max(2, Math.min(nlab, Math.floor(pw / (textW(name(pts[0][0]), 11.5) + 30)) + 1));
      for (let k = 0; k < fit; k++) {
        const at = t0 + (k * tSpan) / (fit - 1);
        ticks.push({ x: m.l + (k * pw) / (fit - 1),
                     label: name(new Date(at).toISOString().slice(0, 10)) });
      }
    }
    ticks.forEach(({ x, label }) => {
      if (x < m.l - 1 || x > m.l + pw + 1) return;
      const anchor = x < m.l + 26 ? "start" : x > m.l + pw - 26 ? "end" : "middle";
      s += `<text x="${x.toFixed(1)}" y="${H - 8}" text-anchor="${anchor}" font-size="11.5" fill="${C.axis}">${label}</text>`;
    });

    const legend = cmpInd ? [[indName(ind), color], [indName(cmpInd), cColor]] : [];
    let lx = m.l + 1;
    const fits = legend.reduce((w, [n]) => w + textW(n, 13) + 43, 0) - 22 <= W - lx;
    legend.forEach(([n, c]) => {
      const nm = fits ? n : fitText(n, 13, pw * 0.42);
      s += `<line x1="${lx}" y1="${m.t - 16}" x2="${lx + 14}" y2="${m.t - 16}" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>` +
        `<text x="${lx + 21}" y="${m.t - 12}" font-size="13" fill="${C.legend}">${esc(nm)}</text>`;
      lx += 21 + textW(nm, 13) + 22;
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
      if (opts.soft) d = run(a, b);
      else for (let i = a; i <= b; i++) {
        d += (i === a ? "M" : "L") + X(i).toFixed(1) + "," + Y(pts[i][1]).toFixed(1);
      }
      selPath.setAttribute("d", d);
      selPath.setAttribute("stroke", col);
      selD1.setAttribute("cx", x0.toFixed(1)); selD1.setAttribute("cy", yAt(a).toFixed(1));
      selD1.setAttribute("stroke", col);
      selD2.setAttribute("cx", x1.toFixed(1)); selD2.setAttribute("cy", yAt(b).toFixed(1));
      selD2.setAttribute("stroke", col);

      const pct = p0 ? (p1 / p0 - 1) * 100 : 0;
      const tone = pct >= 0 ? "var(--bull-tip)" : "var(--bear-tip)";
      const html = '<b style="color:' + tone + '">' + (pct > 0 ? "+" : "") + nf(pct, 2) + "%</b>" +
        "<br>" + fullDay(pts[a][0]) + " → " + fullDay(pts[b][0]) +
        "<br>" + fmtValue(ind, p0) + " → " + fmtValue(ind, p1);
      const rect = svg.getBoundingClientRect();
      tip.innerHTML = html;
      tip.style.left = Math.min(rect.width - 60, Math.max(60, ((x0 + x1) / 2 / W) * rect.width)) + "px";
      tip.style.top = (Math.min(Y(p0), Y(p1)) / H) * rect.height + "px";
      tip.classList.add("on");
      hov.style.display = "none";
    }

    /* the tag being read comes to the front of the ones it stands among */
    const layer = host.querySelector("#people"), tags = [...layer.children];
    let front = -1;
    function raise(n) {
      if (n === front) return;
      if (front >= 0) { tags[front].classList.remove("on"); layer.insertBefore(tags[front], tags[front + 1] || null); }
      front = n;
      if (n >= 0) { tags[n].classList.add("on"); layer.appendChild(tags[n]); }
    }

    function showHover(ev) {
      const rect = svg.getBoundingClientRect();
      const mx = (ev.clientX - rect.left) * (W / rect.width);
      const my = (ev.clientY - rect.top) * (H / rect.height), over = (g) => Math.abs(g.x - mx) <= g.w / 2 && my > g.tip - 1 && my < g.tip + TAG + 1;
      let n = people.findLastIndex(over), who = people[n];
      const i = who ? who.i : nearestIdx(mx);      // on a tag, the cross goes to the day of its trade
      const x = X(i), y = yAt(i);
      hov.style.display = "";
      hx.setAttribute("x1", x); hx.setAttribute("x2", x);
      hd.setAttribute("cx", x); hd.setAttribute("cy", y);
      hy.setAttribute("y1", y); hy.setAttribute("y2", y);
      hv.innerHTML = tag(pts[i][1], y, inkAt(pts[i][1], C.ink));
      hd.setAttribute("fill", inkAt(pts[i][1], color));
      const dt = fullDay(pts[i][0]), dw = textW(dt, 11.5) + 14, dx = Math.max(m.l, Math.min(W - m.r - dw, x - dw / 2));
      ht.innerHTML = `<rect x="${dx.toFixed(1)}" y="${H - 22}" width="${dw.toFixed(1)}" height="19" rx="3" fill="${C.ink}"/>` +
        `<text x="${(dx + dw / 2).toFixed(1)}" y="${H - 8.6}" text-anchor="middle" font-size="11.5" font-weight="600" fill="${C.halo}">${dt}</text>`;
      if (!who && Math.abs(my - y) < 14) { n = people.findLastIndex((g) => g.i === i); who = people[n]; }      // on the line itself
      // tags of one day lie on top of each other, so the box lists everyone in the pile
      if (who) who = Object.assign({}, who, { rows: people.filter((g) => g.i === who.i && g.side === who.side).reverse().flatMap((g) => g.rows) });
      raise(who ? n : -1);
      if (who) {
        tip.innerHTML = traders(who);
        const half = tip.offsetWidth / 2 + 4;
        tip.style.left = Math.max(half, Math.min(rect.width - half, (who.x / W) * rect.width)) + "px";
        tip.style.top = Math.max(tip.offsetHeight * 1.2, (who.tip / H) * rect.height) + "px";
        tip.classList.add("on");
        if (!cmpInd) hd2.style.display = "none";
        return;
      }
      if (!cmpInd) { hd2.style.display = "none"; tip.classList.remove("on"); return; }   // the axes already say it
      const key = (c) => `<i style="background:${c}"></i>`, chg = (v, base) => (rebased ? " · " + pctLab(rel(v, base)) : "");
      let html = `<b>${fullDay(pts[i][0])}</b><br>${key(C.dark ? color : "#fff")}${indName(ind)} <b>${fmtValue(ind, pts[i][1])}</b> ${unitOf(ind)}${chg(pts[i][1], vals[i0])}`;
      if (cmpInd && cvals[i] != null) {
        hd2.style.display = "";
        hd2.setAttribute("cx", x); hd2.setAttribute("cy", CY(cdv[i]));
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
      if (ev.pointerType && ev.pointerType !== "mouse") { if (people.length) showHover(ev); return; }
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
        raise(-1);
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
    withCompare((c) => drawChart(host, pts, ind, Object.assign({ height: chartHeight(), lineColor: "neutral", zones: zones }, c)));
  }

  /* ---- a second line on the chart: any stock, ETF or indicator, found by typing.
     state.compare is null or {k: "i" | "s", id} and belongs to the open panel */
  function withCompare(draw) {
    const c = state.compare;
    if (!c) { draw({}); return; }
    const got = c.k === "i" ? loadSeries(c.id).then((d) => ({ comparePts: d.points, compareInd: BY_ID[c.id] }))
      : new Promise((res, rej) => loadPx(c.id, (px) => (px ? res({ comparePts: px.d.map((d, i) => [d, px.c[i]]), compareInd: { id: c.id, name: c.id, dec: 2, chg: "pct" } }) : rej(new Error("load " + c.id)))));
    got.then((x) => { if (state.compare === c) draw(x); }).catch(() => { if (state.compare === c) { state.compare = null; paintCompare(); draw({}); } });
  }

  let cmpHits = [], cmpOn = 0, cmpDraw = null;
  /* `first` are the keys offered before anything is typed: "i:vix", "s:NVDA" */
  function compareBar(first, draw) {
    cmpDraw = draw;
    const bar = $("#compare"), row = (r) => ({ k: "s", id: r.t, b: r.t, n: r.n, img: logo(r.t) }), ind = (x) => ({ k: "i", id: x.id, b: indName(x), n: "" });
    const self = (x) => (x.k === "s" ? state.stock && state.stock.t === x.id : state.current === x.id);
    bar._find = (q) => {
      if (!q) return first.map((f) => (f[0] === "i" ? BY_ID[f.slice(2)] && ind(BY_ID[f.slice(2)]) : row(SCR_ROWS.find((r) => "s:" + r.t === f)))).filter((x) => x && !self(x));
      const w = q.toLowerCase(), all = IND.map((x) => [indName(x).toLowerCase(), x])
        .filter(([n, x]) => n.includes(w) || x.id.includes(w) || String(x.src_id).toLowerCase().includes(w))
        .sort((a, b) => b[0].startsWith(w) - a[0].startsWith(w)).map((x) => ind(x[1])).filter((x) => !self(x)).slice(0, 6);
      const stocks = stockHits(q).map(row).filter((x) => !self(x)).slice(0, 6);
      /* an indicator typed in full comes first, then a ticker typed in full, then indicators, which are few */
      return !(all.length && all[0].b.toLowerCase() === w) && stocks.length && stocks[0].id.toLowerCase() === w ? stocks.concat(all) : all.concat(stocks);
    };
    paintCompare();
  }
  function paintCompare(focus) {
    const bar = $("#compare"), c = state.compare;
    if (!bar) return;
    if (c) {
      const name = c.k === "i" ? indName(BY_ID[c.id]) : c.id;
      bar.innerHTML = `<span class="cmp-chip"><i></i>${c.k === "s" ? logo(c.id) : ""}<b>${esc(name)}</b><button type="button" aria-label="${esc(t("r.c.remove") + " " + name)}">&times;</button></span>`;
      const x = bar.querySelector("button");
      x.onclick = () => { state.compare = null; paintCompare(true); cmpDraw(); };
      if (focus) x.focus();
      return;
    }
    bar.innerHTML = `<span class="cmp-add"><span class="scr-q"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.6"/><path d="M10.6 10.6 14 14"/></svg>` +
      `<input type="search" id="cmpQ" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="cmpHits" placeholder="${esc(t("modal.compare"))}" aria-label="${esc(t("modal.compare"))}"></span><span class="cmp-hits" id="cmpHits" role="listbox"></span></span>`;
    const q = $("#cmpQ"), box = $("#cmpHits");
    const mark = () => box.querySelectorAll(".mine-hit").forEach((n, i) => {
      n.setAttribute("aria-selected", String(i === cmpOn));
      if (i === cmpOn) { q.setAttribute("aria-activedescendant", n.id); if (n.offsetTop < box.scrollTop || n.offsetTop + n.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = n.offsetTop - 40; }
    });
    const close = () => { box.innerHTML = ""; cmpHits = []; q.setAttribute("aria-expanded", "false"); q.removeAttribute("aria-activedescendant"); };
    const show = () => {
      const w = q.value.trim();
      cmpHits = bar._find(w); cmpOn = 0;
      box.innerHTML = cmpHits.map((x, i) => (w && (!i || cmpHits[i - 1].k !== x.k) ? `<small role="presentation">${esc(t(x.k === "i" ? "nav.indicators" : "search.stocks"))}</small>` : "") +
        `<button type="button" tabindex="-1" class="mine-hit" role="option" id="cmpHit${i}" data-i="${i}">${x.img || ""}<b>${esc(x.b)}</b><span>${esc(x.n || "")}</span></button>`).join("") || `<small>${esc(t("empty.q", { q: w }))}</small>`;
      box.scrollTop = 0;
      q.setAttribute("aria-expanded", "true");
      mark();
    };
    const pick = (x) => { if (!x) return; state.compare = { k: x.k, id: x.id }; paintCompare(true); cmpDraw(); };
    q.onfocus = q.oninput = show;
    q.onblur = close;
    q.onkeydown = (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (cmpHits.length) { cmpOn = (cmpOn + (e.key === "ArrowDown" ? 1 : -1) + cmpHits.length) % cmpHits.length; mark(); } }
      else if (e.key === "Enter") { e.preventDefault(); pick(cmpHits[cmpOn]); }
      else if (e.key === "Escape" && (q.value || cmpHits.length)) { e.stopPropagation(); q.value = ""; close(); }   // the panel stays open
    };
    box.onmousedown = (e) => e.preventDefault();      // keeps the focus, so the list is still there on click
    box.onclick = (e) => { const b = e.target.closest("[data-i]"); if (b) pick(cmpHits[+b.dataset.i]); };
    if (focus) { q.focus(); close(); }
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
    state.compare = null;
    showSheet("i=" + id);
    renderSheet(ind);
  }

  /* What every panel opens with. First line: value, changes and, at its end, our logo and name.
     Second line: the comparison, the range and the share button. Then the chart. */
  function sheetTop(o) {
    return `<div class="sheet-top"><div class="sheet-val">${o.val}${o.unit ? `<small>${o.unit}</small>` : ""}</div>` +
      `<div class="sheet-chg">${o.chg.map((c) => `<span class="${c[2]}"><em>${c[0]}</em>${c[1]}</span>`).join("")}</div><div class="sheet-side">${o.side || ""}</div>` +
      `<a class="sheet-brand" href="index.html">${document.querySelector(".sb-brand .mark").outerHTML}DipGod</a></div>` +
      `<div class="sheet-tools"><div class="compare-bar" id="compare"></div><div class="ranges" id="${o.ranges}"></div>` +
      (o.marks ? `<div class="mk-pick"><button type="button" class="btn" id="btnMarks" aria-expanded="false" aria-controls="mkMenu" aria-label="${esc(t("mk.t"))}"><svg class="i"><use href="#i-sliders"></use></svg><span>${esc(t("mk.t"))}</span></button><div class="mk-menu" id="mkMenu" hidden></div></div>` : "") +
      `<button type="button" class="btn" id="btnShare" aria-label="${esc(t("share.t"))}"><svg class="i"><use href="#i-share"></use></svg><span>${esc(t("share.t"))}</span></button></div>` +
      `<div class="chart-box" id="chart"></div>`;
  }

  /* the picture is made by share.js, which loads with the first press */
  function openShare() {
    const s = state.stock, box = $("#chart"), c = box && box._chart;
    if (!c || !box.querySelector("svg")) return;
    const g = s && lastSignal(s), z = $("#zone-now"), txt = (n) => (n ? n.textContent.trim() : "");
    const o = {
      id: s ? s.t : (state.market || {}).id || state.current,
      title: s ? s.t : txt($("#sheetTitle")), name: s ? s.n : "",
      pic: (document.querySelector("#sheetLogo img") || {}).src, round: !s,
      val: $(".sheet-val").firstChild.textContent, unit: txt($(".sheet-val small")),
      chg: Array.from(document.querySelectorAll(".sheet-chg span")).map((n) => [n.firstChild.textContent, n.lastChild.textContent, n.className]),
      sig: g ? [t(g.kind === "low" ? "scr.sig.low" : "scr.sig.over"), g.kind === "low" ? "bull" : "bear", shortDay(g.d)]
        : txt(z) ? [txt(z), z.firstChild.classList.contains("hot") ? "hot" : "cold", ""] : null,
      range: txt($(".sheet-tools .range-btn.active")), date: fullDay(s ? SCR.as_of : state.market ? state.market.date : BY_ID[state.current].latest.date),
      url: "https://dipgod.com/app.html" + location.hash,
      draw: (host, h) => drawChart(host, c.args[0], c.args[1], Object.assign({}, c.args[2], { height: h }))
    };
    if (window.DIPGOD_SHARE) window.DIPGOD_SHARE(o);
    else lazyLoad("assets/share.js", (ok) => { if (ok) window.DIPGOD_SHARE(o); });
  }

  function renderSheet(ind) {
    $("#sheetStar").innerHTML = ""; window.DIPGOD_ACCOUNT.onSheet();
    $("#btnFull").style.display = "";
    $("#sheetLogo").innerHTML = coin(ind.id, true);
    $("#sheetTitle").textContent = indName(ind);
    $("#sheetMeta").innerHTML =
      `<span>${catMeta(ind.cat).name}</span><span>${t("freq." + ind.freq)}</span>${freshDay(ind.latest.date)}`;
    const st = ind.latest;

    $("#sheetBody").innerHTML = `
      ${sheetTop({ val: fmtValue(ind, st.value), unit: unitOf(ind), side: '<span id="zone-now"></span>', ranges: "ranges",
        chg: [["1M", st.chg_1m], ["3M", st.chg_3m], ["1Y", st.chg_1y]].map((c) => [c[0], fmtDelta(ind, c[1]), deltaClass(ind, c[1])]) })}
      <div class="stats">
        <div><div class="stat-k">${t("modal.pctlN", { y: st.pct_window || 5 })}</div><div class="stat-v">${st.pct_5y == null ? "—" : st.pct_5y.toFixed(0) + "%"}</div></div>
        <div><div class="stat-k">${t("modal.zN", { y: st.pct_window || 5 })}</div><div class="stat-v">${st.z_5y == null ? "—" : nf(st.z_5y, 2)}</div></div>
        <div><div class="stat-k">${t("modal.rangeN", { y: st.pct_window || 5 })}</div><div class="stat-v">${fmtValue(ind, st.min_5y)} – ${fmtValue(ind, st.max_5y)}</div></div>
        <div><div class="stat-k">${t("modal.start")}</div><div class="stat-v">${fullDay(ind.range[0])}</div></div>
      </div>
      <div id="ind-after"></div><div id="ind-runs"></div><div id="ind-near"></div>`;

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

    compareBar(["i:spx", "i:ndx", "i:vix", "i:dgs10", "i:gold", "i:btc"], paintChart);

    $("#chart").innerHTML = `<div class="chart-empty">${t("modal.loading")}</div>`;
    paintNear(ind);
    loadSeries(ind.id).then((d) => {
      if (state.current !== ind.id) return;
      paintChart(); paintAfter(ind, d.after); paintRuns(ind, d.runs || [], 0);
    }).catch(() => {
      $("#chart").innerHTML = `<div class="chart-empty">${t("modal.error")}</div>`;
    });
  }

  /* ---- under an indicator's chart: what the market did after past readings (pipeline/readings.py) */
  const marketOf = (ind) => (ind.cat === "crypto" ? { "zh-TW": "比特幣", ja: "ビットコイン", ko: "비트코인" }[loc] || "Bitcoin" : loc === "zh-TW" ? "標普 500" : "S&P 500");
  const block = (title, body, bar) => '<div class="block-head"><h2>' + esc(title) + "</h2></div>" + (bar ? '<div class="panel-bar">' + bar + "</div>" : "") + '<div class="table-wrap">' + body + "</div>";
  const heads = (list) => "<thead><tr>" + list.map((h) => "<th>" + esc(h) + "</th>").join("") + "</tr></thead>";

  function paintAfter(ind, a) {
    if (!a) return;
    const v = ind.latest.value, f = (x) => fmtValue(ind, x);
    const cells = (list) => list.map((c) => (c ? `<td><b class="${clsOf(c[0])}">${pctS(c[0], 1)}</b> <small>${esc(t("after.up", { n: c[1] }))}</small></td>` : "<td>—</td>")).join("");
    $("#ind-after").innerHTML = block(t("after.t", { m: marketOf(ind) }), '<table class="data">' + heads([t("after.read")].concat(["3M", "6M", "1Y"].map((p) => t("after.later", { p: p })))) + "<tbody>" +
      a.rows.map(([lo, hi, c]) => {
        const on = (lo == null || v >= lo) && (hi == null || v < hi);
        return `<tr${on ? ' class="row-on"' : ""}><td>${lo == null ? "&lt; " + f(hi) : hi == null ? "≥ " + f(lo) : f(lo) + " – " + f(hi)}${on ? `<small>${esc(t("after.now"))}</small>` : ""}</td>${cells(c)}</tr>`;
      }).join("") + `<tr class="any"><td>${esc(t("after.any"))}</td>${cells(a.any)}</tr></tbody></table>`);
  }

  /* every stay in the chart's red or blue zone, newest first */
  function paintRuns(ind, runs, k) {
    if (!runs.length) return;
    const box = $("#ind-runs"), z = runs[k], DAY = 864e5;
    const long = (a, b) => Math.round((Date.parse(b || ind.latest.date) - Date.parse(a)) / DAY) + 1;
    const slow = ind.freq === "月" || ind.freq === "季";   // one reading stands for the whole month or quarter
    const span = (a, b) => (slow ? Math.round((long(a, b) - 1) / 30.4) + (ind.freq === "月" ? 1 : 3) : long(a, b));
    box.innerHTML = block(t("runs.t", { m: marketOf(ind) }), '<table class="data">' + heads([t("runs.from"), t(slow ? "runs.months" : "runs.days"), t(z.up ? "runs.hi" : "runs.lo")].concat(["3M", "1Y"].map((p) => t("after.later", { p: p })))) + "<tbody>" +
      PG.cut("runs", z.rows, { size: 6, sig: ind.id + k, paint: () => paintRuns(ind, runs, k) }).map(([a, b, x, m3, y1]) => `<tr${b ? "" : ' class="row-on"'}><td class="day">${slow ? monthDay(a) : fullDay(a)}${b ? "" : `<small>${esc(t("after.now"))}</small>`}</td><td>${span(a, b)}</td><td>${fmtValue(ind, x)}</td>` +
        `<td class="${clsOf(m3)}">${pctS(m3, 1)}</td><td class="${clsOf(y1)}">${pctS(y1, 1)}</td></tr>`).join("") + "</tbody></table>",
      '<div class="seg-tabs">' + runs.map((x, i) => `<button type="button" class="${i === k ? "active" : ""}" aria-pressed="${i === k}" data-k="${i}">${esc(ZN.name(x.key, loc))} ${x.up ? "≥" : "≤"} ${nf(x.at, Number.isInteger(x.at) ? 0 : ind.dec)}</button>`).join("") + "</div>") + PG.bar("runs");
    box.onclick = (e) => {
      const b = e.target.closest("[data-k]");
      if (b) paintRuns(ind, runs, +b.dataset.k);
    };
  }

  /* its neighbours in the same group; the list is ordered so that kin sit together */
  function paintNear(ind) {
    const all = IND.filter((x) => x.cat === ind.cat), at = all.indexOf(ind);
    const lo = Math.max(0, Math.min(at - 3, all.length - 7)), rows = all.slice(lo, lo + 7).filter((x) => x !== ind);
    if (rows.length) $("#ind-near").innerHTML = block(t("near.t"), indTable(rows, true));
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
    else history.replaceState(null, "", "#/" + (curRoute || ROUTES[0]));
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
    $("#upColor").value = redUp() ? "red" : "green";      // without a choice it follows the language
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
  /* what only some pages draw loads with the first of them */
  let HOLDINGS = null, PATTERNS = null, CRYPTO = null;
  const FILES = {
    holdings: () => { HOLDINGS = window.DIPGOD_HOLDINGS; },
    patterns: () => { PATTERNS = window.DIPGOD_PATTERNS; PATTERNS.rows.forEach((r) => (patsBy[r.t] = patsBy[r.t] || []).push(r)); },
    crypto: () => { CRYPTO = window.DIPGOD_CRYPTO; },
    holders: () => {}, panic: () => {}, history: () => {}, research: () => {}, fund: () => {}
  };
  const PAGE_FILES = { patterns: ["patterns"], crypto: ["crypto"], holdings: ["holdings"], research: ["panic", "history", "research"] };
  const fileState = {};      // name -> true once loaded, or the callbacks waiting for it
  /* cb(true) once every file is there, at once when they already are; cb(false) if one failed */
  function need(names, cb) {
    let left = names.filter((n) => fileState[n] !== true).length, good = true;
    if (!left) { cb(true); return; }
    const one = (ok) => { good = good && ok; if (!--left) cb(good); };
    names.forEach((n) => {
      if (fileState[n] === true) return;
      if (fileState[n]) { fileState[n].push(one); return; }
      const wait = fileState[n] = [one];
      lazyLoad("data/" + n + ".js", (ok) => {
        if (ok) FILES[n]();
        fileState[n] = ok || null;
        wait.forEach((f) => f(ok));
      });
    });
  }
  const ROUTES = ["screener", "overview", "patterns", "mine", "indicators", "sectors", "global", "crypto", "holdings", "insiders", "research", "account"];
  const rendered = {};
  let filerShown = null;

  const pctS = (v, d) => {
    if (v == null) return "—";
    const s = v.toFixed(d == null ? 1 : d);
    return LRM + num(+s === 0 ? s.replace("-", "") : (v > 0 ? "+" : "") + s) + "%";   // no "-0.0%"
  };
  const clsOf = (v) => (v == null ? "flat" : v > 0 ? "up" : v < 0 ? "down" : "flat");
  function heatBg(v) {
    if (v == null || Math.abs(v) < 0.05) return "transparent";   // reads as 0.0%
    const a = Math.min(0.62, Math.abs(v) / 12 * 0.54 + 0.07);
    return (v >= 0) !== redUp() ? `rgba(0,193,4,${a})` : `rgba(247,77,5,${a})`;
  }
  const ETF_CAT_ZH = (window.DIPGOD_EXTRA && window.DIPGOD_EXTRA.categories) || {};
  const SECTOR_NAMES = window.DIPGOD_SECTOR_NAMES || {};
  const sectorName = (n) => (SECTOR_NAMES[loc] || {})[n] ||
    (n === "Reddit" ? "Reddit 100" : loc === "zh-TW" && ETF_CAT_ZH[n] || n);
  const MARKET_ZH = {
    us: "美國", jp: "日本", de: "德國", gb: "英國", fr: "法國", cn: "中國內地",
    hk: "中國香港", kr: "韓國", in: "印度", au: "澳大利亞", br: "巴西", ca: "加拿大"
  };
  const marketName = (m) => (loc === "zh-TW" ? MARKET_ZH[m.id] || m.name : m.name);

  /* a chart drawn at another width, before a phone was turned or on a page that was hidden then */
  function refitCharts() {
    document.querySelectorAll(".chart-box").forEach((h) => {
      if (h._chart && h.clientWidth && h.clientWidth !== h._chart.w) drawChart(h, ...h._chart.args);
    });
  }

  /* ---------------------------------------------------------------- router */
  function routeFromHash() {
    const h = (location.hash || "").replace(/^#\/?/, "").split("?")[0];
    return ROUTES.includes(h) ? h : h === "settings" ? "account" : ROUTES[0];   // its name until December 2026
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
    document.title = t("nav." + r) + " · DipGod";
    // phones show the short name while the sign-in button takes part of the bar
    $("#pageTitle").innerHTML = '<span class="tt-long">' + esc(t($("#view-" + r).dataset.title)) + '</span><span class="tt-short">' + esc(t("nav." + r)) + "</span>";
    if (moved) { window.scrollTo(0, 0); document.querySelector(".shell-main").scrollTop = 0; }
    need(PAGE_FILES[r] || [], (ok) => { if (ok && curRoute === r) fillRoute(r); });
  }

  function fillRoute(r) {
    if (r === "patterns" && pickPattern()) rendered[r] = false;
    if (!rendered[r]) {
      rendered[r] = true;
      if (r === "overview") { renderHero(); renderCompChart(); renderMovers(); renderTopSignals(); }
      if (r === "sectors") renderSectors();
      if (r === "crypto") renderCrypto();
      if (r === "global") renderGlobal();
      if (r === "holdings") filerShown = null;
      if (r === "patterns") renderPatterns();
      if (r === "screener") renderScreener();
      if (r === "insiders") window.DIPGOD_COMPANY.render();
      if (r === "research") window.DIPGOD_TOOLS.render();
    }
    if (r === "holdings") renderHoldings();
    if (r === "research") window.DIPGOD_TOOLS.sync();
    window.DIPGOD_ACCOUNT.show();          // stars set on other pages, and the button in the bar
    setTimeout(refitCharts, 0);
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

  /* signals of the last n sessions, newest first and larger companies on top */
  const signalsOf = (tab, n) => SCR_ROWS.map((s) => ({ s: s, sig: signalIn(s, tab, n) })).filter((r) => r.sig).sort(bySignal);

  /* one ruled cell: label, figure, and an optional share drawn as a bar */
  const statCell = (label, value, sub, share, color) =>
    `<div class="cell"><span class="cell-k" title="${esc(label)}">${label}</span><span class="cell-v"><b>${value}</b>${sub ? `<small>${sub}</small>` : ""}</span>` +
    (share == null ? "" : `<div class="sub-track"><div class="sub-fill" style="width:${share}%;background:${color || "var(--ink)"}"></div></div>`) + "</div>";

  /* the state of every stock in the pool; ETFs are left out so nothing counts twice */
  function renderBreadth(buys, sells) {
    const all = SCR.stocks, n = all.length;
    const count = (f) => all.filter(f).length;
    const share = (k) => k / n * 100;
    const up = count((s) => s.chg > 0), down = count((s) => s.chg < 0), above = SCR.breadth.above;
    const high = SCR.breadth.high, low = SCR.breadth.low;
    const num = (k) => nf(k, 0), pc = (k) => share(k).toFixed(0) + "%";
    $("#breadth").innerHTML =
      statCell(t("ov.up"), num(up), pc(up), share(up), "var(--bull-fill)") + statCell(t("ov.down"), num(down), pc(down), share(down), "var(--bear-fill)") +
      statCell(t("ov.above"), (above / SCR.breadth.aged * 100).toFixed(0) + "%", num(above), above / SCR.breadth.aged * 100) + statCell(t("ov.high"), num(high), pc(high), share(high)) +
      statCell(t("ov.low"), num(low), pc(low), share(low));
    $("#breadth-t").textContent = catMeta("breadth").name;
    $("#ov-sig-n").innerHTML = `<b class="up">${buys}</b> ${t("scr.buy")}<b class="down">${sells}</b> ${t("scr.sell")}`;

    // one-point steps; everything past five points either way shares the end rows
    const bins = new Array(12).fill(0);
    all.forEach((s) => { if (s.chg != null) bins[Math.max(0, Math.min(11, Math.floor(s.chg) + 6))]++; });
    const mx = Math.max(...bins), step = (i) => {
      const lo = i - 6;
      return i === 11 ? "> +5%" : i === 0 ? "< −5%" : lo >= 0 ? `+${lo} – ${lo + 1}%` : `−${-lo - 1} – ${-lo}%`;
    };
    $("#ov-dist").innerHTML = bins.map((k, i) => `<div class="${i < 6 ? "dn" : "up"}"><span>${step(i)}</span><i><u style="width:${(k / mx * 100).toFixed(1)}%"></u></i><b>${num(k)}</b></div>`).reverse().join("");
  }

  /* sectors and indices side by side on one colour scale */
  function renderHeatStrips() {
    const cols = [["d", "1D"], ["w", "1W"], ["m", "1M"], ["m3", "3M"]];
    const table = (rows) => '<table class="data heat mini"><thead><tr><th></th>' + cols.map((c) => "<th>" + c[1] + "</th>").join("") + "</tr></thead><tbody>" +
      rows.map((r) => `<tr><td class="g-name">${r.f ? flag(r.f) : ""}${esc(r.n)}</td>` + cols.map(([k]) =>
        `<td class="heat-cell" style="background:${heatBg(r.ret[k])}">${pctS(r.ret[k], 1)}</td>`).join("") + "</tr>").join("") + "</tbody></table>";
    const by = (a, b) => (b.ret.m || 0) - (a.ret.m || 0);
    if (SECTORS) $("#ov-sectors").innerHTML = table(SECTORS.sectors.slice().sort(by).map((s) => ({ n: sectorName(s.name), ret: s.ret })));
    if (GLOBAL) $("#ov-global").innerHTML = table(GLOBAL.markets.slice().sort(by).slice(0, 11).map((m) => ({ n: m.index, f: m.id, ret: m.ret })));
  }

  /* the latest few on each side */
  function renderTopSignals() {
    renderHeatStrips();
    if (!SCR) return;
    const buys = signalsOf("buy", 5), sells = signalsOf("sell", 5), rows = buys.slice(0, 5).concat(sells.slice(0, 5));
    renderBreadth(buys.length, sells.length);
    $("#ov-signals").innerHTML = rows.length ? '<table class="scr scr-top"><thead><tr><th>' + t("scr.col.stock") + "</th><th>" +
      t("scr.col.signal") + '</th><th class="c-w">' + t("sig.date") + "</th><th>" + t("scr.col.price") + "</th><th>" + t("scr.col.chg") + '</th><th class="c-y">1Y</th><th class="c-s"></th></tr></thead><tbody>' +
      rows.map((r) => '<tr tabindex="0" data-t="' + r.s.t + '"><td>' + stockCell(r.s) + "</td><td>" +
        sigBadge(r.sig.kind) + '</td><td class="c-w muted">' + shortDay(r.sig.d) + "</td><td>" + nf(r.s.px, 2) +
        '</td><td class="' + clsOf(r.s.chg) + '">' + pctS(r.s.chg, 2) + '</td><td class="c-y ' + clsOf(r.s.r12m) + '">' + pctS(r.s.r12m, 0) + '</td><td class="scr-spark c-s">' +
        sparkline(r.s.spark, { tone: sparkTone(r.s.spark) }) + "</td></tr>").join("") + "</tbody></table>"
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
      <tbody>${PG.cut("sec", rows, { sizes: PG.ROWS, sig: sec.tab, paint: paintSectorTable }).map((s) => `<tr class="clickable${s.etf === sec.etf ? " row-on" : ""}" tabindex="0" data-etf="${s.etf}">
        <td class="g-name">${esc(sectorName(s.name))}<small>${s.etf}</small></td>
        ${["d", "w", "m", "m3", "m6", "y1"].map((k) => `<td class="heat-cell" style="background:${heatBg(s.ret[k])}">${pctS(s.ret[k], 1)}</td>`).join("")}
        <td class="${clsOf(s.rel.m3)}">${pctS(s.rel.m3, 1)}</td>
        <td class="spark-cell">${sparkline(s.spark, { tone: sparkTone(s.spark) })}</td>
      </tr>`).join("")}</tbody></table>`;
    PG.put(host, "sec");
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
    svg += `<text x="${cx + 8}" y="${pad + 16}" font-size="12" fill="${K.axis}">${t("sectors.leading")}</text>`;
    svg += `<text x="${cx + 8}" y="${H - pad - 8}" font-size="12" fill="${K.axis}">${t("sectors.weakening")}</text>`;
    svg += `<text x="${pad + 8}" y="${H - pad - 8}" font-size="12" fill="${K.axis}">${t("sectors.lagging")}</text>`;
    svg += `<text x="${pad + 8}" y="${pad + 16}" font-size="12" fill="${K.axis}">${t("sectors.improving")}</text>`;
    const placed = [];
    pts.forEach((p) => {
      const col = p.x >= 0 ? (p.y >= 0 ? K.bull : K.warn) : (p.y >= 0 ? K.alt : K.bear);
      const tr = trailOf(p.s);
      svg += "<g>";
      if (tr.length > 1) {
        const d = tr.map((q, i) => `${i ? "L" : "M"}${X(q[0]).toFixed(1)},${Y(q[1]).toFixed(1)}`).join("");
        svg += `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>`;
      }
      const px = X(p.x), py = Y(p.y), flip = px > W - 60;
      let ly = py + 4;
      for (let k = 1; k < 7 && placed.some((q) => Math.abs(q[0] - px) < 38 && Math.abs(q[1] - ly) < 12); k++) {
        ly = py + 4 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 12;
      }
      placed.push([px, ly]);
      svg += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5" fill="${col}"><title>${esc(sectorName(p.s.name))}</title></circle>`;
      svg += `<text x="${(px + (flip ? -8 : 8)).toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${flip ? "end" : "start"}" font-size="12" font-weight="500" fill="${K.legend}">${p.s.etf}</text></g>`;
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

  /* a pair such as eurusd shows both sides */
  const FX_FLAG = { eur: "eu", usd: "us", jpy: "jp", cny: "cn" };
  const flags = (m, isFx, big) => (isFx ? [m.id.slice(0, 3), m.id.slice(3)].map((c) => FX_FLAG[c]).filter(Boolean) : [m.id]).map((id) => flag(id, big)).join("");
  const fxDec = (f) => (f.px >= 20 ? 2 : 4);

  function paintGlobal() {
    const p = state.globalPeriod;
    const rows = GLOBAL.markets.slice().sort((x, y) => {
      const xv = x.ret[p], yv = y.ret[p];
      return (yv == null ? -1e9 : yv) - (xv == null ? -1e9 : xv);
    });

    /* both tables share one set of columns, so their figures line up */
    const cols = '<colgroup><col class="n"><col>' + GPERIODS.map(() => "<col>").join("") + '<col class="ma"><col class="sp"></colgroup>';
    const tail = (m) => "<td>" + t(m.above200 ? "col.above" : "col.below") + "</td>" +
      '<td class="spark-cell">' + sparkline(m.spark, { tone: (m.ret.y1 || 0) >= 0 ? 1 : -1 }) + "</td></tr>";

    /* the table is the heatmap: click a period to sort by it */
    $("#global-table").innerHTML = '<table class="data heat pin">' + cols + "<thead><tr><th>" + t("global.market") + "</th><th>" + t("col.last") + "</th>" +
      GPERIODS.map(([k, name]) => "<th" + (k === p ? ' aria-sort="descending"' : "") + '><button data-p="' + k + '">' +
        name + (k === p ? " ↓" : "") + "</button></th>").join("") +
      "<th>" + t("col.ma200") + "</th><th></th></tr></thead><tbody>" +
      rows.map((m) => '<tr class="clickable" tabindex="0" data-id="' + m.id + '">' +
        '<td class="g-name">' + flag(m.id) + esc(marketName(m)) + "<small>" + esc(m.index) + "</small></td><td>" + nf(m.px, m.px >= 1000 ? 0 : 2) + "</td>" +
        GPERIODS.map(([k]) => '<td class="heat-cell" style="background:' + heatBg(m.ret[k]) + '">' +
          pctS(m.ret[k], 1) + "</td>").join("") + tail(m)).join("") +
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

    $("#fx-table").innerHTML = '<table class="data pin">' + cols + "<thead><tr><th>" + t("col.name") + "</th><th>" + t("col.last") + "</th>" +
      GPERIODS.map(([, name]) => "<th>" + name + "</th>").join("") + "<th>" + t("col.ma200") + "</th><th></th></tr></thead><tbody>" +
      GLOBAL.fx.map((f) => '<tr class="clickable" tabindex="0" data-fx="' + f.id + '">' +
        '<td class="g-name">' + flags(f, true) + esc(f.name) + "</td><td>" + nf(f.px, fxDec(f)) + "</td>" +
        GPERIODS.map(([k]) => '<td class="' + clsOf(f.ret[k]) + '">' + pctS(f.ret[k], 2) + "</td>").join("") + tail(f)).join("") +
      "</tbody></table>";
    $("#fx-table").querySelectorAll("tr[data-fx]").forEach((tr) => {
      tr.addEventListener("click", () => {
        const f = GLOBAL.fx.find((x) => x.id === tr.dataset.fx);
        if (f) openMarketModal(f, "fx");
      });
    });
  }

  /* ---------------------------------------------------------------- holdings */
  const hold = { kind: "all", q: "", sort: "value", dir: -1, size: "", act: "" };
  /* change in reported value since the quarter before, when that quarter was reported */
  const quarterNo = (q) => +q.slice(0, 4) * 4 + +q.slice(5);
  const filerChange = (f) => {
    const [a, b] = f.trend.slice(-2);
    return b && a.v > 0 && quarterNo(b.q) - quarterNo(a.q) === 1 ? (b.v / a.v - 1) * 100 : null;
  };
  const HOLD_SORT = { value: (f) => f.value, chg: filerChange, count: (f) => f.count, conc: (f) => (f.top[0] ? f.top[0].weight : null), name: (f) => f.name };
  const HOLD_SIZE = [["", "", 0, Infinity], ["a", "> $100B", 1e11, Infinity], ["b", "$10B – $100B", 1e10, 1e11], ["c", "$1B – $10B", 1e9, 1e10], ["d", "< $1B", 0, 1e9]];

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
      PG.cut("crowd-" + key, rows, { size: 10, paint: paintFilers }).map((r) => `<tr${stockRow(r.t)}><td class="g-name"><span class="who">${logo(r.t)}<b>${esc(r.t)}</b><span class="muted">${esc(r.n)}</span></span></td>` +
        `<td><span class="faces">${r.by.slice(0, 4).map((i) => avatar(F[i], "xs")).join("")}</span>${r.by.length}</td></tr>`).join("") + "</tbody></table></div>" + PG.bar("crowd-" + key) + "</section>";
    holdingsBody().innerHTML = `<div class="three-col card-block">${crowd("h.most", HOLDINGS.most)}${crowd("h.bought", HOLDINGS.bought)}${crowd("h.sold", HOLDINGS.sold)}</div>
      <section class="card-block"><div class="scr-toolbar"><div class="seg-tabs" id="filer-kinds">${kinds.map((k) =>
        `<button type="button" data-k="${k}">${esc(t("h." + k))}<small>${k === "all" ? F.length : F.filter((f) => f.kind === k).length}</small></button>`).join("")}</div>
        <label class="scr-q"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.6"/><path d="M10.6 10.6 14 14"/></svg><input type="search" id="filer-q" autocomplete="off" placeholder="${esc(t("h.search"))}" aria-label="${esc(t("h.search"))}" value="${esc(hold.q)}"></label>
        <div class="filer-sort"><label>${esc(t("h.sort"))}<select id="filer-sort">${Object.keys(HOLD_SORT).map((k) => `<option value="${k}"${k === hold.sort ? " selected" : ""}>${esc(t("h.s." + k))}</option>`).join("")}</select></label>
          <button type="button" class="icon-btn" id="filer-dir"></button>
          <select id="filer-size" aria-label="${esc(t("h.s.value"))}">${HOLD_SIZE.map((z) => `<option value="${z[0]}"${z[0] === hold.size ? " selected" : ""}>${esc(z[1] || t("h.anysize"))}</option>`).join("")}</select></div></div>
      <div class="filers" id="filer-grid"></div></section>`;
    const paint = () => {
      const q = hold.q.trim().toLowerCase();
      $("#filer-kinds").querySelectorAll("button").forEach((b) => { b.classList.toggle("active", b.dataset.k === hold.kind); b.setAttribute("aria-pressed", String(b.dataset.k === hold.kind)); });
      const size = HOLD_SIZE.find((z) => z[0] === hold.size), val = HOLD_SORT[hold.sort];
      const up = hold.dir > 0;
      $("#filer-dir").innerHTML = `<svg class="i i-16"><use href="#i-arrow-${up ? "up" : "down"}"></use></svg>`;
      $("#filer-dir").setAttribute("aria-label", t("h.sort") + " " + (up ? "↑" : "↓"));
      const list = F.filter((f) => f.value >= size[2] && f.value < size[3] && (hold.kind === "all" || f.kind === hold.kind) && (!q || (f.name + " " + f.person).toLowerCase().includes(q) || f.top.some((p) => p.ticker.toLowerCase() === q)))
        .sort((a, b) => { const x = val(a), y = val(b); return (x == null) - (y == null) || hold.dir * (typeof x === "string" ? x.localeCompare(y) : x - y); });
      /* the small figure is the one the list is sorted by */
      const sub = (f) => {
        if (hold.sort === "count") return esc(t("holdings.positions")) + " " + nf(f.count, 0);
        if (hold.sort === "conc") return f.top[0] ? esc(f.top[0].ticker || f.top[0].name) + " " + nf(f.top[0].weight, 1) + "%" : "";
        const c = filerChange(f);
        return c == null ? f.quarter : `<span class="${clsOf(c)}">${pctS(c, 1)}</span>`;
      };
      $("#filer-grid").innerHTML = PG.cut("filers", list, { sizes: PG.CARDS, sig: [hold.kind, hold.q, hold.sort, hold.dir, hold.size].join("|"), paint: paint }).map((f) => `<a class="filer" href="#/holdings?f=${f.id}" data-filer="${f.id}">${avatar(f)}<span class="filer-t"><b>${esc(f.name)}</b><small>${esc(f.person || t("h." + f.kind))}</small></span>` +
        `<span class="filer-v"><b>${money(f.value)}</b><small>${sub(f)}</small></span><span class="filer-top">${f.top.slice(0, 5).map((p) => logo(p.ticker)).join("")}</span></a>`).join("") || `<p class="note">${esc(t("h.nomatch"))}</p>`;
      PG.put($("#filer-grid"), "filers");
    };
    $("#filer-kinds").onclick = (e) => { const b = e.target.closest("[data-k]"); if (b) { hold.kind = b.dataset.k; paint(); } };
    $("#filer-sort").onchange = (e) => { hold.sort = e.target.value; hold.dir = hold.sort === "name" ? 1 : -1; paint(); };
    $("#filer-dir").onclick = () => { hold.dir = -hold.dir; paint(); };
    $("#filer-size").onchange = (e) => { hold.size = e.target.value; paint(); };
    $("#filer-q").oninput = (e) => { hold.q = e.target.value; paint(); };
    paint();
  }

  const money = (v) => {
    const a = Math.abs(v), sign = v < 0 ? "−" : "";
    return LRM + sign + "$" + num(a >= 1e12 ? (a / 1e12).toFixed(2) + "T" : a >= 1e9 ? (a / 1e9).toFixed(1) + "B" : a >= 1e6 ? (a / 1e6).toFixed(0) + "M" : (a / 1e3).toFixed(0) + "K");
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
          <div><span>${t("holdings.positions")}</span><b>${nf(f.count, 0)}</b></div>
        </div>
      </div>
      <div class="two-col card-block">
        <section>
          <div class="block-head"><h2>${t("holdings.top")}</h2></div>
          <div class="table-wrap"><table class="data"><thead><tr><th>${esc(t("scr.col.stock"))}</th><th>${esc(t("holdings.value"))}</th><th>%</th></tr></thead><tbody id="filer-tops"></tbody></table></div>
        </section>
        ${f.changes.length ? `<section>
          <div class="block-head"><h2>${t("holdings.changes")}</h2></div>
          <div class="panel-bar"><div class="seg-tabs mini" id="filer-acts">${[""].concat(["new", "add", "trim", "exit"].filter((k) => f.changes.some((c) => c.action === k))).map((k) =>
            `<button type="button" class="${k ? "" : "active"}" data-act="${k}">${esc(t(k ? "holdings." + k : "h.all"))}</button>`).join("")}</div></div>
          <div class="table-wrap"><table class="data"><tbody id="filer-changes"></tbody></table></div>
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
              <span class="b-val">${num(s.pct)}%</span>
            </div>`).join("")}
        </section>
      </div>`;
    const tops = () => {
      const box = $("#filer-tops");
      box.innerHTML = PG.cut("tops", f.top, { size: 10, sig: f.id, paint: tops }).map((p) => `<tr${stockRow(p.ticker)}>${org(p)}<td>${money(p.value)}</td><td class="barcell"><i><u style="width:${p.weight / f.top[0].weight * 100}%"></u></i>${nf(p.weight, 1)}%</td></tr>`).join("");
      PG.put(box.closest(".table-wrap"), "tops");
    };
    tops();
    let act = "";
    const moves = () => {
      const box = $("#filer-changes");
      box.innerHTML = PG.cut("moves", f.changes.filter((c) => !act || c.action === act), { size: 10, sig: f.id + act, paint: moves }).map((c) => `<tr${stockRow(c.ticker)}>${org(c)}<td class="muted">${t("holdings." + c.action)}</td>
        <td class="${clsOf(c.dval)}">${c.dval > 0 ? LRM + "+" : ""}${money(c.dval * 1e6)}</td></tr>`).join("");
      PG.put(box.closest(".table-wrap"), "moves");
    };
    if (!$("#filer-acts")) return;
    moves();
    $("#filer-acts").onclick = (e) => {
      const b = e.target.closest("[data-act]");
      if (!b) return;
      act = b.dataset.act;
      $("#filer-acts").querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
      moves();
    };
  }

  /* ---------------------------------------------------------------- chart patterns */
  const PAT_UP = ["cup", "ihs", "dbot", "atri", "flag"], PAT_DOWN = ["hs", "dtop", "dtri"];
  const patsBy = {};
  const patternsOf = (tk) => patsBy[tk] || [];
  const patBadge = (p) => `<span class="sig-tag ${PAT_UP.includes(p.k) ? "up" : "down"}">${esc(t("pat." + p.k))}</span>`;
  const pat = { tab: "rows", side: "bull", kind: "" }, PAT_DAYS = 60;

  const patPx = (v) => nf(v, v >= 1000 ? 0 : v >= 1 ? 2 : 4);
  /* the pattern, its break, and the 60 sessions after it: the real price as far as there is one,
     with this stock's own two targets and the price at which the pattern has failed */
  function patSVG(r) {
    const W = 320, H = 178, p = 8, m = 18, K = chartInk(), v = r.c, lvl = r.level[0][1], cut = r.x[r.x.length - 1], aim = r.goal != null;
    const n = cut + PAT_DAYS, all = aim ? v.concat(r.goal, r.fail) : v;
    const lo = Math.min(...all), hi = Math.max(...all), X = (i) => p + i / n * (W - 2 * p), Y = (x) => H - m - (x - lo) / (hi - lo || 1) * (H - 2 * m);
    const xy = (i, x) => X(i).toFixed(1) + "," + Y(x).toFixed(1), last = v.length - 1, tone = r.since >= 0 ? K.bull : K.bear;
    const up = r.goal > r.fail, x0 = X(cut), aimInk = up ? K.bull : K.bear;
    /* one level from the break to the right edge, its name and price on the side away from the break */
    const line = (x, name, ink, above) => `<path d="M${x0.toFixed(1)},${Y(x).toFixed(1)}H${W - p}" stroke="${ink}" stroke-width="1.4" stroke-dasharray="4 3"/>` +
      `<text x="${W - p}" y="${(Y(x) + (above ? -5 : 13)).toFixed(1)}" text-anchor="end" font-size="12" font-weight="600" fill="${ink}" stroke="${K.halo}" stroke-width="3" paint-order="stroke">${esc(name)} ${patPx(x)}</text>`;
    /* the first target's name goes on the near side when the full target's leaves no room beyond it */
    const tight = aim && Math.abs(Y(r.goal) - Y(r.goal1)) < 17;
    return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">` +
      (aim ? `<rect x="${x0.toFixed(1)}" y="${Math.min(Y(r.goal), Y(v[cut])).toFixed(1)}" width="${(W - p - x0).toFixed(1)}" height="${Math.abs(Y(r.goal) - Y(v[cut])).toFixed(1)}" fill="${aimInk}" opacity=".08"/>` : "") +
      `<path d="M${X(r.x[0]).toFixed(1)},${Y(lvl).toFixed(1)}H${x0.toFixed(1)}" stroke="${K.alt}" stroke-width="1.4"/>` +
      `<path d="M${v.slice(0, cut + 1).map((c, i) => xy(i, c)).join("L")}" fill="none" stroke="${K.ink}" stroke-width="1.5" stroke-linejoin="round"/>` +
      `<path d="M${r.x.map((i, k) => xy(i, r.points[k][1])).join("L")}" fill="none" stroke="${K.alt}" stroke-width="2" stroke-linejoin="round"/>` +
      (last > cut ? `<path d="M${v.slice(cut).map((c, i) => xy(cut + i, c)).join("L")}" fill="none" stroke="${tone}" stroke-width="2" stroke-linejoin="round"/>` : "") +
      (aim ? line(r.goal, t("pat.goal") + " 2", aimInk, up) + line(r.goal1, t("pat.goal") + " 1", aimInk, up !== tight) + line(r.fail, t("pat.fail"), K.axis, !up) : "") +
      `<circle cx="${x0.toFixed(1)}" cy="${Y(v[cut]).toFixed(1)}" r="3.4" fill="${K.halo}" stroke="${K.alt}" stroke-width="1.8"/>` +
      `<circle cx="${X(last).toFixed(1)}" cy="${Y(v[last]).toFixed(1)}" r="3.8" fill="${last > cut ? tone : K.alt}"/></svg>`;
  }
  /* what became of a break, or for one still open how often its kind got to the first target */
  const patFate = (r) => {
    const o = PATTERNS.odds[r.k], [one, day] = r.hit1 || [0, 0], full = r.hit || [0, 0];
    if (one > 0) return t("pat.reached", full[0] > 0 ? { k: 2, n: full[1] } : { k: 1, n: day });
    if (one < 0) return t("pat.failed", { n: day });
    if (pat.tab === "done") return t("pat.neither");
    return o ? t("pat.odds", { n: o.hit1.toFixed(0), m: o.any1.toFixed(0) }) : "";
  };

  function renderPatterns() {
    if (!PATTERNS) return;
    const S = SCR_BY || (SCR_BY = Object.fromEntries(SCR_ROWS.map((r) => [r.t, r])));
    if (pat.side === "bull" && !pat.kind && !PATTERNS.rows.some((r) => PAT_UP.includes(r.k))) pat.side = "all";
    const inSide = (r) => pat.side === "all" || (pat.side === "bull" ? PAT_UP : PAT_DOWN).includes(r.k);
    const paint = () => {
      const all = PATTERNS[pat.tab].filter((r) => S[r.t]).sort((a, b) => (b.k === "flag") - (a.k === "flag") || b.d.localeCompare(a.d) || (S[b.t].cap || 0) - (S[a.t].cap || 0));
      $("#pat-tabs").innerHTML = [["rows", "pat.new"], ["done", "pat.done"]].map(([k, n]) => `<button type="button" class="${pat.tab === k ? "active" : ""}" aria-pressed="${pat.tab === k}" data-tab="${k}">${esc(t(n))}</button>`).join("");
      const count = (k) => all.filter((r) => r.k === k).length;
      $("#pat-sides").innerHTML = ["all", "bull", "bear"].map((k) => `<button type="button" class="${pat.side === k ? "active" : ""}" aria-pressed="${pat.side === k}" data-side="${k}">${esc(t("pat." + k))}</button>`).join("");
      $("#pat-kinds").innerHTML = PAT_UP.concat(PAT_DOWN).filter((k) => inSide({ k: k })).map((k) => `<button type="button" class="${pat.kind === k ? "active" : ""}" aria-pressed="${pat.kind === k}" data-kind="${k}">${esc(t("pat." + k))}<small>${count(k)}</small></button>`).join("");
      const list = all.filter((r) => inSide(r) && (!pat.kind || r.k === pat.kind));
      const show = PG.cut("pat", list, { sizes: PG.CARDS, sig: [pat.tab, pat.side, pat.kind].join("|"), paint: paint });
      $("#pat-grid").innerHTML = show.map((r) => `<button type="button" class="pat-card" data-t="${esc(r.t)}"><span class="pat-h">${stockCell(S[r.t])}${patBadge(r)}</span>${patSVG(r)}` +
        `<span class="pat-f"><span>${esc(t("pat.broke"))} ${shortDay(r.d)}<br>${esc(patFate(r))}</span><b class="${clsOf(r.since)}">${pctS(r.since, 1)}</b></span></button>`).join("") || `<p class="note">${esc(t("pat.none"))}</p>`;
      PG.put($("#pat-grid"), "pat");
    };
    $("#pat-tabs").onclick = (e) => { const b = e.target.closest("[data-tab]"); if (b) { pat.tab = b.dataset.tab; paint(); } };
    $("#pat-sides").onclick = (e) => { const b = e.target.closest("[data-side]"); if (b) { pat.side = b.dataset.side; pat.kind = ""; paint(); } };
    $("#pat-kinds").onclick = (e) => { const b = e.target.closest("[data-kind]"); if (b) { pat.kind = pat.kind === b.dataset.kind ? "" : b.dataset.kind; paint(); } };
    $("#pat-grid").onclick = (e) => { const b = e.target.closest("[data-t]"); if (b) { state.stockRange = "1Y"; openStockModal(S[b.dataset.t]); } };
    paint();
  }
  /* #/patterns?k=cup opens the page on one kind, on its past breakouts when none is new */
  function pickPattern() {
    const m = /[?&]k=(\w+)/.exec(location.hash), k = m && m[1];
    if (!PATTERNS || !PAT_UP.concat(PAT_DOWN).includes(k)) return false;
    const has = (tab) => PATTERNS[tab].some((r) => r.k === k);
    Object.assign(pat, { kind: k, side: "all", tab: has("rows") || !has("done") ? "rows" : "done" });
    return true;
  }
  let SCR_BY = null;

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
    return (v >= 0) !== redUp() ? "rgba(0,193,4," + a.toFixed(2) + ")" : "rgba(247,77,5," + a.toFixed(2) + ")";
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
      esc(opts.title || "treemap") + '">';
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
    const pseudo = { id: m.id, name: m.name, dec: dec, chg: "pct", tone: pts && pts.length && pts[pts.length - 1][1] < pts[0][1] ? -1 : 1 };
    if (pts && pts.length > 1) withCompare((c) => drawChart(host, pts, pseudo, Object.assign({ height: 300 }, c)));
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
    $("#sheetStar").innerHTML = ""; window.DIPGOD_ACCOUNT.onSheet();
    $("#sheetLogo").innerHTML = flags(m, isFx, true);
    $("#sheetTitle").textContent = title;
    $("#sheetMeta").innerHTML = "<span>" + esc(m.symbol) + "</span>" +
      (isFx ? "" : "<span>" + (m.above200 ? t("global.above") : t("global.below")) + "</span>") + freshDay(m.date);
    const dec = isFx ? fxDec(m) : (m.px >= 1000 ? 0 : 2);
    $("#sheetBody").innerHTML =
      sheetTop({ val: nf(m.px, dec), ranges: "mkt-ranges",
        chg: [["1D", m.ret.d, 2], ["1W", m.ret.w, 1], ["1M", m.ret.m, 1], ["YTD", m.ret.ytd, 1]].map((c) => [c[0], pctS(c[1], c[2]), clsOf(c[1])]) });
    state.compare = null;
    compareBar(["i:spx", "i:ndx", "i:dxy", "i:gold", "i:oil", "i:btc"], () => { if (m.series) drawMarketChart(m, dec); });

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
    if (m.series) { drawMarketChart(m, dec); return; }
    $("#chart").innerHTML = '<div class="chart-empty">' + t("modal.loading") + "</div>";
    lazyLoad("data/global/" + m.id + ".js", () => {
      m.series = (window.DIPGOD_GLOBAL_SERIES || {})[m.id];
      if (state.market === m) drawMarketChart(m, dec);
    });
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
      W: 520, H: 380, title: t("sectors.map"),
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
      W: 520, H: 320, title: t("holdings.dist"),
      fill: (b) => `color-mix(in srgb, var(--accent) ${Math.round(14 + 70 * (b.weight / mx))}%, var(--bg))`,
      textColor: (b) => (b.weight / mx > 0.5 ? "var(--bg)" : "var(--ink)"),
      tip: (b) => b.name + " $" + nf(b.value / 1e9, 2) + "B",
      label: (b) => [b.ticker || b.name, "$" + nf(b.value / 1e9, 1) + "B", num(b.weight) + "%"]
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
        '" text-anchor="' + anc + '" font-size="12" fill="' + A.legend + '">$' + nf(p.v, 0) + "B</text>";
      s += '<text x="' + X(i).toFixed(1) + '" y="' + (H - 7).toFixed(1) +
        '" text-anchor="' + anc + '" font-size="12" fill="' + A.axis + '">' + esc(p.q) + "</text>";
    });
    s += "</svg>";
    return s;
  }

  /* ---------------------------------------------------------------- fear & greed */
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

  function renderFng() {
    const host = $("#fng-panel");
    if (!CRYPTO || !host) return;
    host.hidden = false;
    const now = CRYPTO.latest.value, key = fngKey(now);
    $("#fng-gauge").innerHTML = gaugeSVG(now, FNG_BANDS, t("fng." + key), t("crypto.fng"));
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
  /* The lists read each ticker's latest signal from here and nowhere else; it is the
     newest marker on that ticker's chart, see pipeline/recent_signals.py. */
  const RECENT = window.DIPGOD_RECENT || null;
  const SIG_WINDOWS = [["today", 1], ["week", 5], ["month", 21], ["all", 0]];
  /* signals older than the month are a file of their own, fetched the first time "All" is picked */
  let allSignals = null, allAsked = false;
  function loadAllSignals() {
    if (allAsked) return;
    allAsked = true;
    fetch("data/last_signals.json" + VERSION).then((r) => { if (!r.ok) throw r; return r.json(); }).then((r) => {
      allSignals = {};
      Object.entries(r.rows).forEach(([tk, x]) => { if (x) allSignals[tk] = [x[0], x[1], x[1] === "buy" ? "low" : "over", x[2]]; });
    }).catch(() => { allAsked = false; scrWin = "month"; }).then(renderScreener);
  }
  // old: whenever it was, else only within the month
  const lastSignal = (s, old) => {
    const r = RECENT && RECENT.rows[s.t] || old && allSignals && allSignals[s.t];
    return r ? { d: r[0], side: r[1], kind: r[2], px: r[3], since: r[3] ? (s.px / r[3] - 1) * 100 : null } : null;
  };
  const signalIn = (s, tab, n) => {
    const g = lastSignal(s, !n);
    return g && (tab === "all" || g.side === tab) && (!n || g.d >= RECENT.days[Math.max(0, RECENT.days.length - n)]) ? g : null;
  };
  const bySignal = (a, b) => (b.sig ? b.sig.d : "").localeCompare(a.sig ? a.sig.d : "") || (b.s.cap || 0) - (a.s.cap || 0);
  const shortDay = (d) => {
    try { return new Intl.DateTimeFormat(loc, { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z")); } catch (e) { return d.slice(5); }
  };
  // a day before the month the lists cover needs its year
  const sigDay = (d) => (RECENT && d < RECENT.days[0] && d.slice(0, 4) !== RECENT.as_of.slice(0, 4) ? fullDay(d) : shortDay(d));
  const SCR_KEY = "dipgod.screener";
  /* how far back to look is kept in this browser */
  let scrWin = "month";
  try {
    const kept = JSON.parse(localStorage.getItem(SCR_KEY) || "{}");
    if (SIG_WINDOWS.some((w) => w[0] === kept.win)) scrWin = kept.win;
  } catch (e) { /* private mode */ }
  const keepScr = () => { try { localStorage.setItem(SCR_KEY, JSON.stringify({ win: scrWin })); } catch (e) { /* private mode */ } };
  let scrTab = "all";

  /* the signal badge: which setup produced this row */
  function sigBadge(kind) {
    const map = {
      low: ["scr.sig.low", "up"], over: ["scr.sig.over", "down"]
    };
    const m = map[kind];
    if (!m) return '<span class="muted">—</span>';
    return '<span class="sig-tag ' + m[1] + '">' + esc(t(m[0])) + "</span>";
  }

  const SCR_GROUPS = [["all", "scr.grp.all"], ["sp500", "scr.grp.sp500"], ["ndx", "scr.grp.ndx"],
                      ["r1000", "scr.grp.r1000"], ["r2000", "scr.grp.r2000"],
                      ["etf", "scr.grp.etf"], ["reddit", "scr.grp.reddit"]];
  const GRP_BADGE = { sp500: "S&P", ndx: "NDX", etf: "ETF", reddit: "Reddit 100" };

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
      const tip = nf(n, 0);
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

    $("#scr-window").innerHTML = SIG_WINDOWS.map((w) => `<button type="button" class="range-btn${w[0] === scrWin ? " active" : ""}" aria-pressed="${w[0] === scrWin}" data-w="${w[0]}">${esc(t("sig." + w[0]))}</button>`).join("");
    $("#scr-window").onclick = (e) => { const b = e.target.closest("[data-w]"); if (b) { scrWin = b.dataset.w; keepScr(); renderScreener(); } };

    renderScrGroups();
    renderFilters();
    renderScrSearch();
    paintScreener();
  }

  /* ---- narrowing the signals by what the companies earn; data/fund.js loads with the first press */
  const over = (n) => [(x) => x > n, () => "> " + nf(n, 0) + "%"], under = (n) => [(x) => x < n, () => "< " + nf(n, 0)];
  const FILTERS = {
    pe: ["key.pe", [under(15), under(25), under(40)]],
    grow: ["key.growth", [over(0), over(10), over(25)]],
    margin: ["key.margin", [over(0), over(10), over(20)]],
    cap: ["key.cap", [[(x) => x < 2, () => "< $" + nf(2, 0) + "B"], [(x) => x >= 2 && x <= 10, () => "$" + nf(2, 0) + "–" + nf(10, 0) + "B"], [(x) => x > 10, () => "> $" + nf(10, 0) + "B"]]]
  };
  const picked = {};
  const pickedKeys = () => Object.keys(picked);

  function fundOf(s) {
    const f = (window.DIPGOD_FUND || {})[s.t] || [], cap = s.cap >= .05 ? s.cap : null;
    return { pe: cap && f[0] > 0 ? cap * 1000 / f[0] : null, margin: f[1], grow: f[2], cap: cap };
  }

  function fits(s) {
    const keys = pickedKeys();
    if (!keys.length) return true;
    if ((s.g || []).includes("etf")) return false;
    const f = fundOf(s);
    return keys.every((k) => f[k] != null && FILTERS[k][1][picked[k]][0](f[k]));
  }

  function renderFilters() {
    const btn = $("#scr-filter"), box = $("#scr-filters"), n = pickedKeys().length, open = !box.hidden;
    btn.innerHTML = '<svg class="i"><use href="#i-sliders"></use></svg><span>' + esc(t("scr.filters")) + "</span>" + (n ? "<b>" + n + "</b>" : "");
    btn.classList.toggle("active", open || n > 0);
    btn.setAttribute("aria-expanded", String(open));
    btn.onclick = () => {
      if (open) { box.hidden = true; renderFilters(); return; }
      need(["fund"], (ok) => { if (ok) { box.hidden = false; renderFilters(); } });
    };
    if (!open) return;
    box.innerHTML = Object.keys(FILTERS).map((k) => '<div role="group" aria-label="' + esc(t(FILTERS[k][0])) + '"><span>' + esc(t(FILTERS[k][0])) + '</span><div class="seg-tabs mini">' +
      FILTERS[k][1].map((o, i) => `<button type="button" class="${picked[k] === i ? "active" : ""}" aria-pressed="${picked[k] === i}" data-f="${k}" data-i="${i}">${o[1]()}</button>`).join("") + "</div></div>").join("") +
      (n ? '<button type="button" class="link-btn" data-clear>' + esc(t("scr.clear")) + "</button>" : "");
    box.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.f) { if (picked[b.dataset.f] === +b.dataset.i) delete picked[b.dataset.f]; else picked[b.dataset.f] = +b.dataset.i; }
      else pickedKeys().forEach((k) => delete picked[k]);
      renderFilters();
      paintScreener();
      (b.dataset.f ? box.querySelector(`[data-f="${b.dataset.f}"][data-i="${b.dataset.i}"]`) : btn).focus({ preventScroll: true });
    };
  }

  function scrMatch(s) {
    if (!fits(s)) return false;
    if (state.scrGroup !== "all" && !(s.g || []).includes(state.scrGroup)) return false;
    if (!state.scrQ) return true;
    const q = state.scrQ.toLowerCase();
    return s.t.toLowerCase().includes(q) || (s.n || "").toLowerCase().includes(q);
  }

  /* the 1Y line is coloured by its own direction, not by today's move */
  function sparkTone(v) {
    if (!v || v.length < 2) return 0;
    return v[v.length - 1] >= v[0] ? 1 : -1;
  }

  function grpBadges(s) {
    return (s.g || []).filter((g) => GRP_BADGE[g])
      .map((g) => '<em class="mb">' + GRP_BADGE[g] + "</em>").join("");
  }

  const stockCell = (s) => '<span class="scr-id">' + logo(s.t) + '<b class="scr-tick">' + esc(s.t) + '</b><span class="scr-name">' +
    esc(s.n) + "</span>" + grpBadges(s) + "</span>";

  /* first click sorts, second reverses, third goes back to signal order */
  const sortHead = (k, label, cls) => {
    const on = state.scrSort && state.scrSort.k === k, d = on ? state.scrSort.d : 0;
    return "<th" + (cls ? ' class="' + cls + '"' : "") + (on ? ' aria-sort="' + (d > 0 ? "ascending" : "descending") + '"' : "") + '><button data-sort="' + k + '">' +
      label + (on ? (d > 0 ? " ↑" : " ↓") : "") + "</button></th>";
  };

  /* the badge, with its date underneath where there is no room for a date column */
  const sigCell = (g) => (g ? sigBadge(g.kind) + '<small class="sig-d">' + sigDay(g.d) + "</small>" : '<span class="muted">—</span>');

  function paintScreener() {
    if (!SCR) return;
    const days = SIG_WINDOWS.find((w) => w[0] === scrWin)[1];
    if (!days && !allSignals) {
      loadAllSignals();
      $("#scr-table").innerHTML = '<p class="note">' + t("modal.loading") + "</p>";
      return;
    }
    const rows = [];
    const looking = !!state.scrQ;
    SCR_ROWS.forEach((s) => {
      if (!scrMatch(s)) return;
      // a search is a lookup, so it also returns names without a signal
      const sig = looking ? lastSignal(s, !days) : signalIn(s, scrTab, days);
      if (looking || sig) rows.push({ s: s, sig: sig });
    });
    rows.sort(bySignal);
    const by = state.scrSort;
    if (by) {
      const v = (r) => (by.k === "d" || by.k === "since" ? r.sig && r.sig[by.k] : r.s[by.k]);
      rows.sort((a, b) => (v(a) == null) - (v(b) == null) ||
        by.d * (by.k === "t" || by.k === "d" ? v(a).localeCompare(v(b)) : v(a) - v(b)));
    }
    const top = PG.cut("scr", rows, { sizes: PG.ROWS, sig: [scrTab, scrWin, state.scrGroup, state.scrQ, JSON.stringify(picked), by && by.k + by.d].join("|"), paint: paintScreener });
    PG.put($("#scr-table"), "scr");

    /* dated list of rule versions, present once the rules are final */
    const log = $("#scr-rules"), ver = SCR.rules || [];
    log.hidden = !ver.length;
    log.innerHTML = ver.length ? '<p class="note"><b>' + esc(t("scr.rules")) + "</b>" + ver.slice().reverse()
      .map((x) => "<br>" + fullDay(x.d) + " · " + esc(x.text[loc] || x.text.en)).join("") + "</p>" : "";

    if (!top.length) {
      $("#scr-table").innerHTML = '<p class="note">' + t("scr.empty") + "</p>";
      return;
    }

    $("#scr-table").innerHTML = '<table class="scr scr-main"><thead><tr>' +
      sortHead("t", t("scr.col.stock")) + "<th>" + t("scr.col.signal") + "</th>" + sortHead("d", t("sig.date"), "c-m") + sortHead("px", t("scr.col.price"), "c-m") +
      sortHead("since", t("sig.since")) + sortHead("chg", t("scr.col.chg")) + sortHead("r12m", "1Y", "c-m c-y") +
      sortHead("pos52", "52W", "c-m") + '<th class="c-sec">' + t("scr.col.sector") + "</th>" +
      '<th class="c-m"></th></tr></thead><tbody>' +
      top.map((r) => {
        const s = r.s;
        return '<tr tabindex="0" data-t="' + s.t + '">' +
          '<td><span class="starred">' + window.DIPGOD_ACCOUNT.star(s.t) + stockCell(s) + "</span></td>" +
          "<td>" + sigCell(r.sig) + "</td>" +
          '<td class="c-m muted">' + (r.sig ? sigDay(r.sig.d) : "") + "</td>" +
          '<td class="c-m">' + nf(s.px, 2) + "</td>" +
          '<td class="' + clsOf(r.sig && r.sig.since) + '">' + (r.sig ? pctS(r.sig.since, 1) : "—") + "</td>" +
          '<td class="' + clsOf(s.chg) + '">' + pctS(s.chg, 2) + "</td>" +
          '<td class="c-m c-y ' + clsOf(s.r12m) + '">' + pctS(s.r12m, 0) + "</td>" +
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
    return { d: d, c: raw.c, v: (raw.v || []).map((x) => x * 1000), s: raw.s };
  }

  function loadPx(t, cb, dir) {
    const got = () => { PX_DECODED[t] = PX_DECODED[t] || decodePx(PX_CACHE[t]); cb(PX_DECODED[t]); };
    if (PX_CACHE[t]) got();
    else lazyLoad("data/" + (dir || "px") + "/" + t + ".js", (ok) => (ok ? got() : cb(null)));
  }

  function buildCtx(px) {
    return { d: px.d, c: px.c, n: px.c.length, s: px.s || [[], []] };
  }

  function stockSignals(ctx) {
    const buy = ctx.s[0], sell = ctx.s[1];   // decided and recorded by pipeline/signal_log.py
    return { hits: buy.map((i) => ({ i: i, type: "buy" })).concat(sell.map((i) => ({ i: i, type: "sell" }))).sort((a, b) => a.i - b.i) };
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
    // a chart without a marker says so, rather than look as if something failed to load
    $("#stk-none").innerHTML = !marksOn.signals || sig.hits.some((h) => h.i >= start) ? "" : '<span class="muted">' + esc(t(sig.hits.length ? "stk.quiet" : "stk.none")) + "</span>";
    /* a stock's price line is neutral: colour marks signals and measured ranges */
    withCompare((c) => drawChart(host, pts, { id: s.t, name: s.t, dec: 2, tone: 1, chg: "pct" }, Object.assign({
      height: 380, lineColor: "neutral", soft: 1,
      markers: marksOn.signals ? sig.hits.filter((h) => h.i >= start).map((h) => ({ d: ctx.d[h.i], type: h.type })) : [],
      insiders: marksOn.insiders ? insiderDays(s.t) : [],
      shapes: state.compare || !marksOn.patterns ? [] : patternsOf(s.t)
    }, c)));
  }

  /* ---- what is drawn on a stock's chart, picked in the toolbar and kept in this browser */
  const MARKS_KEY = "dipgod.marks", marksOn = { signals: true, patterns: true, insiders: false };
  try {
    const kept = JSON.parse(localStorage.getItem(MARKS_KEY) || "{}");
    Object.keys(marksOn).forEach((k) => { if (typeof kept[k] === "boolean") marksOn[k] = kept[k]; });
  } catch (e) { /* private mode */ }

  /* [day, name, role, 1 buy | -1 sale, value, shares], one per person, day and side */
  function insiderDays(tk) {
    const d = (window.DIPGOD_CO || {})[tk], sum = {};
    if (!d) return [];
    d.i.map((r) => [r[1], r[2], r[3], r[4], r[7], r[5]]).concat(d.m || []).forEach((r) => {
      const k = r.slice(0, 4).join("|");
      if (sum[k]) { sum[k][4] += r[4]; sum[k][5] += r[5]; } else sum[k] = r.slice();
    });
    return Object.values(sum);
  }

  function paintMarks() {
    const box = $("#mkMenu"), s = state.stock;
    if (!box || !s) return;
    const at = document.activeElement && document.activeElement.dataset.mk;
    box.innerHTML = [["signals", "mk.signals", true], ["patterns", "nav.patterns", patternsOf(s.t).length], ["insiders", "ins.trades", insiderDays(s.t).length]]
      .filter((r) => r[0] !== "patterns" || r[2])
      .map(([k, label, any]) => `<label><input type="checkbox" data-mk="${k}"${marksOn[k] && any ? " checked" : ""}${any ? "" : " disabled"}><span>${esc(t(label))}</span></label>`).join("");
    if (at) { const n = box.querySelector(`[data-mk="${at}"]`); if (n) n.focus(); }
  }

  function marksMenu(s) {
    const btn = $("#btnMarks"), box = $("#mkMenu"), pick = btn.parentNode;
    paintMarks();
    btn.onclick = () => { if (!closeMarks()) { box.hidden = false; btn.setAttribute("aria-expanded", "true"); } };
    box.onmousedown = (e) => e.preventDefault();      // the focus stays here, or a press on a name would close the menu
    box.onchange = (e) => {
      marksOn[e.target.dataset.mk] = e.target.checked;
      try { localStorage.setItem(MARKS_KEY, JSON.stringify(marksOn)); } catch (err) { /* private mode */ }
      if (state.stockSig) paintStockChart(s, state.stockCtx, state.stockSig);
    };
    pick.addEventListener("focusout", (e) => { if (e.relatedTarget && !pick.contains(e.relatedTarget)) closeMarks(); });
  }
  /* true when it was open */
  function closeMarks() {
    const box = $("#mkMenu");
    if (!box || box.hidden) return false;
    if (box.contains(document.activeElement)) $("#btnMarks").focus();
    box.hidden = true;
    $("#btnMarks").setAttribute("aria-expanded", "false");
    return true;
  }
  document.addEventListener("pointerdown", (e) => { if (!e.target.closest(".mk-pick")) closeMarks(); });

  /* the holders we follow that own this stock; the list loads with the first panel opened */
  function paintHeld(s) {
    const draw = () => {
      const box = $("#stk-held"), rows = (window.DIPGOD_HOLDERS || {})[s.t];
      if (!box || state.stock !== s || !rows || !rows.length || !HOLDINGS) return;
      box.innerHTML = '<div class="block-head"><h2>' + esc(t("stk.held")) + '</h2></div><div class="table-wrap"><table class="data"><thead><tr><th>' + esc(t("h.filer")) +
        "</th><th>" + esc(t("holdings.value")) + "</th><th>" + esc(t("h.weight")) + "</th><th>" + esc(t("h.move")) + "</th></tr></thead><tbody>" +
        PG.cut("held", rows, { size: 8, sig: s.t, paint: draw }).map(([i, v, w, d]) => {
          const f = HOLDINGS.filers[i];
          return `<tr class="clickable" tabindex="0" data-filer="${f.id}"><td class="g-name"><span class="who">${avatar(f, "sm")}<span>${esc(f.name)}</span></span></td><td>${money(v * 1e6)}</td>` +
            `<td>${nf(w, 1)}%</td><td class="${clsOf(d)}">${d ? (d > 0 ? LRM + "+" : "") + money(d * 1e6) : "—"}</td></tr>`;
        }).join("") + "</tbody></table></div>" + PG.bar("held");
      box.querySelectorAll("[data-filer]").forEach((tr) => tr.addEventListener("click", () => { hideSheet(); sheetPushed = false; openFiler(tr.dataset.filer); }));
    };
    need(["holders", "holdings"], draw);
  }

  /* ---- under a stock's chart: its size, price tag and margins */
  /* revenue and profit over the last four quarters, or the last full year */
  function lastYear(d) {
    const age = (r) => (Date.parse(SCR.as_of) - Date.parse(r[0])) / 864e5, sum = (l, i) => l.reduce((a, r) => a + r[i], 0);
    // four quarters in a row end nine months apart
    const four = (l) => l.length === 4 && l.every((r) => r[1] != null && r[2] != null) && Math.abs((Date.parse(l[3][0]) - Date.parse(l[0][0])) / 864e5 - 273) < 20;
    const q = d.q.slice(-4), was = d.q.slice(-8, -4), a = d.a[d.a.length - 1], b = d.a[d.a.length - 2];
    if (four(q) && age(q[3]) < 200) {
      const joined = four(was) && Math.abs((Date.parse(q[0][0]) - Date.parse(was[3][0])) / 864e5 - 91) < 20;
      const before = joined ? sum(was, 1) : null;
      return { rev: sum(q, 1), net: sum(q, 2), was: before };
    }
    return a && a[1] != null && age(a) < 480 ? { rev: a[1], net: a[2], was: b ? b[1] : null } : null;
  }

  /* where a ratio stands between its low and its high of the last five years; equal steps are equal ratios */
  function five(x, v) {
    if (!v || !(v[0] > 0) || v[2] <= v[0]) return "";
    const at = (y) => Math.min(98, Math.max(0, Math.log(y / v[0]) / Math.log(v[2] / v[0]) * 100)).toFixed(1), tip = t("key.five", { v: nf(v[1], 1) });
    return `<div class="pbar two mid ${x <= v[1] ? "low" : "high"}" style="--m:${at(v[1])}%" tabindex="0" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}"><i></i><u style="inset-inline-start:${at(x)}%"></u></div>`;
  }

  /* where a company stands among all of them; zero: the share below nought, which splits the bar in two colours */
  function among(p, zero) {
    if (p == null) return "";
    const tip = t("key.among", { v: nf(p, 0) }), side = zero == null ? "rise" : "two gain " + (p < zero ? "low" : "high");
    return `<div class="pbar mid ${side}" style="--m:${zero || 0}%" tabindex="0" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}"><u style="inset-inline-start:${Math.min(98, p)}%"></u></div>`;
  }

  function capRank(s) {
    const caps = SCR_ROWS.filter((r) => r.cap >= .05 && !(r.g || []).includes("etf"));
    return Math.min(99, Math.floor(caps.filter((r) => r.cap < s.cap).length / caps.length * 100));
  }

  function paintKey(s) {
    const box = $("#stk-key"), d = (window.DIPGOD_CO || {})[s.t], ctx = state.stockCtx, fund = (s.g || []).indexOf("etf") >= 0;
    if (!box || state.stock !== s || !box.dataset.ready) return;
    // d.x: a preferred share or a note, whose price is not the price of the company
    const y = d && lastYear(d), cap = s.cap >= .05 && !(d && d.x) ? s.cap * 1e9 : null, usd = d && (!d.cur || d.cur === "USD");
    const out = [], put = (k, v, c) => out.push(`<div><div class="stat-k">${esc(t(k))}</div><div class="stat-v ${c || ""}">${v}</div></div>`);
    if (cap) put("key.cap", money(cap) + (fund ? "" : among(capRank(s))));
    if (!fund && y) {
      if (cap && usd) {
        put("key.pe", y.net > 0 ? nf(cap / y.net, 1) + five(cap / y.net, d.v && d.v.pe) : "—");
        put("key.ps", y.rev > 0 ? nf(cap / y.rev, 1) + five(cap / y.rev, d.v && d.v.ps) : "—");
      }
      if (y.rev > 0 && y.net != null) put("key.margin", nf(y.net / y.rev * 100, 1) + "%" + (d.r ? among(d.r[0], d.r[1]) : ""));
      if (y.was > 0) put("key.growth", pctS((y.rev / y.was - 1) * 100, 1) + (d.r ? among(d.r[2], d.r[3]) : ""), clsOf(y.rev - y.was));
    }
    if (ctx && ctx.n > 200) {
      const c = ctx.c.slice(-252), lo = Math.min(...c), hi = Math.max(...c);
      put("key.range", `${nf(lo, hi < 100 ? 2 : 0)} – ${nf(hi, hi < 100 ? 2 : 0)}<div class="pbar two ${s.px * 2 <= lo + hi ? "low" : "high"}" style="--m:50%"><u style="inset-inline-start:${Math.min(98, (s.px - lo) / (hi - lo || 1) * 100).toFixed(1)}%"></u></div>`);
    }
    box.innerHTML = out.length ? '<div class="stats">' + out.join("") + "</div>" : "";
  }

  /* the companies of the same industry closest in size, larger ones first */
  function paintPeers(s) {
    if (!s.i) return [];
    const all = SCR_ROWS.filter((r) => r.i === s.i && (r === s || r.n !== s.n)).sort((a, b) => (b.cap || 0) - (a.cap || 0));
    const lo = Math.max(0, Math.min(all.indexOf(s) - 4, all.length - 9)), rows = all.slice(lo, lo + 9).filter((r) => r !== s);
    if (!rows.length) return [];
    const box = $("#stk-peers");
    box.innerHTML = '<div class="block-head"><h2>' + esc(t("stk.peers")) + '</h2></div><div class="table-wrap"><table class="scr"><thead><tr><th>' + esc(t("scr.col.stock")) + "</th><th>" +
      esc(t("scr.col.signal")) + '</th><th class="c-m">' + esc(t("scr.col.price")) + '</th><th class="c-m">1D</th><th>1M</th><th class="c-m">1Y</th></tr></thead><tbody>' +
      rows.map((r) => { const g = lastSignal(r); return '<tr tabindex="0" data-t="' + esc(r.t) + '"><td>' + stockCell(r) + "</td><td>" + (g ? sigBadge(g.kind) : "—") + '</td><td class="c-m">' + nf(r.px, 2) +
        '</td><td class="c-m ' + clsOf(r.chg) + '">' + pctS(r.chg, 2) + '</td><td class="' + clsOf(r.r1m) + '">' + pctS(r.r1m, 1) + '</td><td class="c-m ' + clsOf(r.r12m) + '">' + pctS(r.r12m, 1) + "</td></tr>"; }).join("") + "</tbody></table></div>";
    const open = (e) => { const tr = e.target.closest("[data-t]"); if (tr) openStockModal(rows.find((r) => r.t === tr.dataset.t)); };
    box.onclick = open;
    box.onkeydown = (e) => { if (e.key === "Enter") { e.stopPropagation(); open(e); } };
    return rows;
  }

  function openStockModal(s) {
    state.current = null;
    state.market = null;
    state.marketKind = null;
    state.stock = s;
    state.stockCtx = state.stockSig = null;
    state.compare = null;
    showSheet("s=" + encodeURIComponent(s.t));
    $("#btnFull").style.display = "none";
    $("#sheetStar").innerHTML = window.DIPGOD_ACCOUNT.star(s.t);
    window.DIPGOD_ACCOUNT.onSheet();
    $("#sheetLogo").innerHTML = logo(s.t, true);
    $("#sheetTitle").textContent = s.t + " · " + s.n;
    $("#sheetMeta").innerHTML = "<span>" + esc(sectorName(s.s)) + "</span>" + freshDay(SCR.as_of, true);

    const sig = lastSignal(s), chg = [["1D", s.chg, 2], ["1M", s.r1m, 1], ["3M", s.r3m, 1], ["1Y", s.r12m, 1]];
    $("#sheetBody").innerHTML =
      sheetTop({ val: nf(s.px, 2), unit: "USD", ranges: "stk-ranges", marks: true, chg: chg.map((c) => [c[0], pctS(c[1], c[2]), clsOf(c[1])]),
        side: '<span id="stk-pats"></span><span id="stk-none"></span>' }) +
      `<p class="sheet-nfa">${esc(t("nfa"))}</p>` +
      '<div id="stk-key"></div><div id="stk-fin"></div><div id="stk-ins"></div><div id="stk-held"></div><div id="stk-peers"></div>';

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
    const near = paintPeers(s);
    compareBar(["i:spx", "i:ndx"].concat(near.slice(0, 4).map((r) => "s:" + r.t)), () => { if (state.stockSig) paintStockChart(s, state.stockCtx, state.stockSig); });
    window.DIPGOD_COMPANY.onSheet(s, () => {
      if (state.stock !== s) return;
      $("#stk-key").dataset.ready = 1;
      paintKey(s);
      paintMarks();
      if (marksOn.insiders && state.stockSig && insiderDays(s.t).length) paintStockChart(s, state.stockCtx, state.stockSig);
    });
    marksMenu(s);

    $("#chart").innerHTML = '<div class="chart-empty">' + t("modal.loading") + "</div>";
    const got = {};
    const draw = (k, v) => {
      got[k] = v;
      if (state.stock !== s || !("px" in got && "pats" in got)) return;
      $("#stk-pats").innerHTML = patternsOf(s.t).map((p) => " " + patBadge(p)).join("");
      if (!got.px) { paintStockChart(s, null, null); return; }
      state.stockCtx = buildCtx(got.px);
      state.stockSig = stockSignals(state.stockCtx);
      paintKey(s);
      paintStockChart(s, state.stockCtx, state.stockSig);
    };
    loadPx(s.t, (px) => draw("px", px));
    need(["patterns"], () => draw("pats", true));
  }

  /* ---------------------------------------------------------------- theme */
  const THEME_KEY = "dipgod.theme";
  /* which colour means up: the choice from the settings, else the habit of the language, as in styles.css */
  const UP_KEY = "dipgod.up";
  function setUp(v) {
    document.documentElement.dataset.up = v;
    try { localStorage.setItem(UP_KEY, v); } catch (e) { /* private mode */ }
    $("#upColor").value = v;
    applyTheme(themePref(), true);
    document.dispatchEvent(new Event("dipgod:lang"));      // the buttons on the settings page
  }
  function redUp() {
    const root = document.documentElement;
    return root.dataset.up ? root.dataset.up === "red" : /^(ja|zh)/.test(root.lang);
  }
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
      const sig = lastSignal(r);
      return { b: r.t, n: r.n, img: logo(r.t), html: sig ? sigBadge(sig.kind) : "",
        tag: (r.g || []).includes("etf") ? "ETF" : "", go: () => openStockModal(r) };
    }));
    add(t("nav.indicators"), IND.filter((i) => (indName(i) + " " + i.src_id + " " + i.id + " " + ((TEXT.en[i.id] || {}).desc || "")).toLowerCase().includes(s))
      .sort((a, b) => indName(b).toLowerCase().includes(s) - indName(a).toLowerCase().includes(s)).slice(0, 8).map(ind));
    if (HOLDINGS) add(t("nav.holdings"), HOLDINGS.filers.filter((f) => (f.name + " " + f.person).toLowerCase().includes(s)).slice(0, 6)
      .map((f) => ({ b: f.name, n: f.person, img: avatar(f, "xs"), go: () => openFiler(f.id) })));
    if (GLOBAL) add(t("global.title"), GLOBAL.markets.filter((m) => (marketName(m) + " " + m.name + " " + m.index).toLowerCase().includes(s))
      .map((m) => ({ b: marketName(m), n: m.index, img: flag(m.id), go: () => openMarketModal(m, "market") })));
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
    need(["holdings"], () => { if ($("#search").value.trim()) paintSearch(); });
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
    sel.addEventListener("change", (e) => { setLocale(e.target.value); window.DIPGOD_ACCOUNT.language(e.target.value); });

    renderAll();

    setupSearch();

    $("#stepPrev").addEventListener("click", () => step(-1));
    $("#stepNext").addEventListener("click", () => step(1));
    $("#closeModal").addEventListener("click", closeModal);
    $("#sheetBody").addEventListener("click", (e) => { if (e.target.closest("#btnShare")) openShare(); });
    $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeModal(); });

    $("#btnFull").addEventListener("click", () => {
      state.full = !state.full;
      $("#sheet").classList.toggle("full", state.full);
      $("#btnFull").title = state.full ? t("modal.exit") : t("modal.full");
      $("#btnFull").setAttribute("aria-label", $("#btnFull").title);
      if (state.current) paintChart();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !$("#modal").hidden && !closeMarks()) closeModal();
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "");
      if ((e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) { e.preventDefault(); openSearch(); }
      else if (!typing && !$("#modal").hidden && !e.metaKey && !e.ctrlKey && !e.altKey && (e.key === "j" || e.key === "k")) step(e.key === "j" ? 1 : -1);
    });
    let rz = null;
    window.addEventListener("resize", () => {
      clearTimeout(rz);
      rz = setTimeout(() => {
        if (state.full && state.current) { paintChart(); return; }
        refitCharts();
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
    $("#upColor").addEventListener("change", (e) => { setUp(e.target.value); window.DIPGOD_ACCOUNT.upColor(e.target.value); });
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

  /* what account.js and research.js draw with */
  window.DIPGOD_APP = {
    t: t, rows: () => SCR_ROWS, hits: stockHits, last: lastSignal, sigCell: (g) => sigCell(g),
    logo: (tk) => logo(tk), stockCell: stockCell, nf: nf, pctS: pctS, clsOf: clsOf, spark: (s) => sparkline(s.spark, { tone: sparkTone(s.spark) }),
    esc: esc, lang: () => loc, setLang: (l) => { $("#lang").value = l; setLocale(l); }, setUp: setUp, chartInk: chartInk, isDark: isDark, rangeButtons: rangeButtons, fitText: fitText, textW: textW, heatBg: heatBg, loadPx: loadPx,
    ind: (id) => BY_ID[id], indName: indName, lazyLoad: lazyLoad, shortDay: shortDay, sectorName: sectorName,
    open: (tk) => { const s = SCR_ROWS.find((x) => x.t === tk); if (s) openStockModal(s); }
  };

  boot();
  window.DIPGOD_ACCOUNT.boot();
})();
