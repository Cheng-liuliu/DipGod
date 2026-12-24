/* The research page: past falls, every year, buying and holding, what followed notable
   days, indicator levels, months, and a comparison of up to four stocks.
   Draws with the helpers app.js hands over as window.DIPGOD_APP. */
(function () {
  "use strict";
  const PANIC = window.DIPGOD_PANIC, HIST = window.DIPGOD_HISTORY, BASE = (window.DIPGOD_RESEARCH || {}).base || [], ZN = window.DIPGOD_ZONES;
  const A = () => window.DIPGOD_APP, $ = (id) => document.getElementById(id);
  const t = (k, v) => A().t(k, v), esc = (s) => A().esc(s), pctS = (v, d) => A().pctS(v, d), cls = (v) => A().clsOf(v);
  const VIEWS = ["falls", "years", "hold", "events", "levels", "season", "compare"], MARKETS = HIST ? HIST.markets : [];
  const KEY = "dipgod.compare";
  const S = { v: "falls", m: "spx", fallRange: "MAX", all: {}, event: "drop3", base: 0, amount: 10000, add: 0, from: 0, to: 0, list: null, range: "3Y" };
  const market = () => MARKETS.find((x) => x.k === S.m) || MARKETS[0];

  const day = (d, opts) => {
    try { return new Intl.DateTimeFormat(A().lang(), Object.assign({ timeZone: "UTC" }, opts)).format(new Date(d + "T00:00:00Z")); } catch (e) { return d; }
  };
  const full = (d) => day(d, { year: "numeric", month: "short", day: "numeric" }), my = (d) => day(d, { year: "numeric", month: "short" });
  const monthName = (n) => day("2024-" + String(n).padStart(2, "0") + "-01", { month: "short" });
  const span = (n) => (n >= 252 ? t("u.yr", { n: (n / 252).toFixed(1) }) : t("u.d", { n: n }));
  const cell = (k, v, sub) => `<div class="pstat"><span class="k">${esc(k)}</span><span class="v">${v}</span><span class="s">${sub || ""}</span></div>`;
  const tone = (v, d) => `<span class="${cls(v)}">${pctS(v, d)}</span>`;
  const median = (a) => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const block = (title, body, side) => `<section class="card-block"><div class="block-head"><h2>${esc(title)}</h2>${side || ""}</div>${body}</section>`;
  const priceOnly = () => `<span class="muted">${esc(t("r.price"))}</span>`;
  const more = (key, n, cap) => (n > cap ? `<button type="button" class="link-btn" data-all="${key}">${S.all[key] ? t("dd.less") : t("dd.all", { n: n })}</button>` : "");

  /* round steps for an axis */
  function ticks(lo, hi, n) {
    const raw = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log10(raw))), s = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= raw), out = [];
    for (let v = Math.ceil(lo / s) * s; v <= hi + 1e-9; v += s) out.push(+v.toFixed(6));
    return out;
  }
  const txt = (x, y, s, fill, more2) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="10.5" fill="${fill}" ${more2 || ""}>${s}</text>`;
  const rule = (x0, x1, y, C) => `<line x1="${x0}" x2="${x1}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${C.grid}" stroke-dasharray="1 4"/>`;
  function placeTip(tip, host, x, y) {
    const w = host.clientWidth, half = tip.offsetWidth / 2 + 4;
    tip.style.left = Math.max(half, Math.min(w - half, x)) + "px";
    tip.style.top = Math.max(tip.offsetHeight * 1.2 + 4, y - 8) + "px";
    tip.classList.add("on");
  }

  /* ---------------------------------------------------------------- past falls */
  /* x is trading days since the peak, so every fall runs on the same clock. A past fall
     ends at its low, so a shorter range holds only the falls that were over within it;
     the one under way has no low yet and runs to today. */
  const FALLS = [["6M", 126], ["1Y", 252], ["MAX", 0]];
  function falls(host) {
    const mk = PANIC.markets.find((x) => x.k === S.m) || PANIC.markets[0], cur = mk.current, st = mk.stats;
    const rows = (cur ? [Object.assign({ now: true }, cur)] : []).concat(mk.past.slice().reverse());
    const shown = S.all.falls ? rows : rows.slice(0, 8);
    host.innerHTML = `<section class="card-block"><div class="block-head"><h2>${esc(t("panic.title"))}</h2><div class="ranges" id="fall-ranges"></div></div>
      <div class="panic-stats" id="panic-stats">${(cur ? cell(t("panic.card.now"), pctS(cur.depth, 1), t("panic.card.highOn", { d: full(cur.peak) })) +
        cell(t("panic.card.since"), cur.days, t("panic.sessions")) : "") + cell(t("panic.card.median"), pctS(st.medDepth, 1), t("panic.medianSub", { n: st.medDays })) +
        cell(t("panic.card.worst20"), st.worst20 + " / " + st.n, t("panic.ofFalls", { n: st.n })) +
        (cur ? cell(t("panic.card.bottomed", { n: st.nowDays }), st.bottomedBy + " / " + st.n, t("panic.ofFalls", { n: st.n })) : "")}</div>
      <div class="chart-box" id="panic-chart"></div><div class="panic-legend" id="panic-legend"></div></section>` +
      block(t("research.dd"), `<div class="table-wrap"><table class="data rows" id="dd-list"><thead><tr><th>${t("research.peak")}</th><th>${t("research.trough")}</th><th>${t("research.depth")}</th>
        <th>${t("research.days")}</th><th>${t("research.recover")}</th></tr></thead><tbody>${shown.map((d) => `<tr tabindex="0" data-peak="${d.peak}"><td class="g-name">${full(d.peak)}</td><td>${d.now ? full(d.low) + ` <small>${t("r.y.sofar")}</small>` : full(d.low)}</td>
        <td class="down">${(d.now ? d.trough : d.depth).toFixed(1)}%</td><td>${span(d.now ? d.daysToLow : d.days)}</td><td>${d.now ? t("research.ongoing") : d.rec == null ? "—" : span(d.rec)}</td></tr>`).join("")}</tbody></table></div>` + more("falls", rows.length, 8));
    A().rangeButtons($("fall-ranges"), FALLS.map((r) => r[0]), S.fallRange, (r) => { S.fallRange = r; draw(); });
    let mark = null;
    const draw = () => { mark = fallChart($("panic-chart"), mk); };
    draw();
    /* a row in the table lights up its line, and the other way round */
    const list = $("dd-list");
    const over = (e) => { const tr = e.target.closest("tr[data-peak]"); mark(tr ? tr.dataset.peak : null); };
    list.onpointerover = over; list.onfocusin = over;
    list.onclick = (e) => {
      const tr = e.target.closest("tr[data-peak]");
      if (!tr) return;
      if (!mark(tr.dataset.peak)) { S.fallRange = "MAX"; $("fall-ranges").querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.r === "MAX")); draw(); mark(tr.dataset.peak); }
      $("panic-chart").scrollIntoView({ block: "nearest" });
    };
    list.onpointerleave = list.onfocusout = () => mark(null);
    redraw = draw;
  }

  function fallChart(host, mk) {
    const C = A().chartInk(), W = Math.max(300, host.clientWidth || 900), H = W < 560 ? 320 : 430, m = { l: 42, r: W < 560 ? 12 : 84, t: 16, b: 38 };
    const cap = FALLS.find((r) => r[0] === S.fallRange)[1] || Infinity, past = mk.past.filter((e) => e.days <= cap);
    const maxDay = Math.ceil(Math.max(...past.map((e) => e.days), mk.current ? mk.current.days : 0) / 10) * 10;
    const all = past.map((e) => Object.assign({ id: e.peak }, e)).concat(mk.current ? [Object.assign({ id: mk.current.peak, now: true }, mk.current)] : []);
    const low = Math.min(...all.map((e) => Math.min(...e.path.map((q) => q[1])))), bot = low * 1.05 - 1;
    const X = (d) => m.l + d / maxDay * (W - m.l - m.r), Y = (v) => m.t + (1 - v) / (1 - bot) * (H - m.t - m.b);
    const d = (e) => "M" + e.path.map((q) => X(q[0]).toFixed(1) + "," + Y(q[1]).toFixed(1)).join("L");
    const end = (e) => e.path[e.path.length - 1];
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(mk.name)}">` + ZN.mark(m.l, W - m.r, m.t, H - m.b) +
      `<rect x="${m.l}" y="${Y(-20).toFixed(1)}" width="${W - m.l - m.r}" height="${Math.max(0, H - m.b - Y(-20)).toFixed(1)}" fill="${C.bear}" opacity=".05"/>`;
    ticks(bot, 0, 5).forEach((v) => { s += rule(m.l, W - m.r, Y(v), C) + txt(m.l - 8, Y(v) + 3.5, v + "%", C.axis, 'text-anchor="end"'); });
    if (m.r > 40) s += txt(W - m.r + 10, Y(-20) + 14, esc(t("panic.bear")), C.axis);
    ticks(0, maxDay, W < 560 ? 4 : 7).forEach((v) => { s += txt(X(v), H - 20, v, C.axis, 'text-anchor="middle"'); });
    s += txt((m.l + W - m.r) / 2, H - 4, esc(t("panic.xaxis")), C.axis, 'text-anchor="middle"');
    s += `<g id="fall-past">` + all.filter((e) => !e.now).map((e) => `<path d="${d(e)}" fill="none" stroke="${C.axis}" stroke-width="1.1" opacity=".5" stroke-linejoin="round"/>` +
      `<circle cx="${X(e.days).toFixed(1)}" cy="${Y(e.depth).toFixed(1)}" r="3.2" fill="${C.halo}" stroke="${C.axis}" stroke-width="1.3"/>`).join("");
    /* names for the deepest few, enough to find one's way */
    const placed = [];
    all.filter((e) => !e.now).sort((a, b) => a.depth - b.depth).slice(0, W < 560 ? 3 : 6).forEach((e) => {
      const x = X(e.days), y = Y(e.depth) + 15, w = 60;
      if (placed.some((p) => Math.abs(p[0] - x) < w && Math.abs(p[1] - y) < 12)) return;
      placed.push([x, y]);
      s += txt(Math.min(W - 30, Math.max(m.l + 28, x)), Math.min(H - m.b - 3, y), esc(my(e.low)), C.axis, 'text-anchor="middle"');
    });
    s += "</g>";
    const now = all.find((e) => e.now);
    if (now) {
      const q = end(now), flip = X(q[0]) > W * .62;
      s += `<g id="fall-now"><path d="${d(now)}" fill="none" stroke="${C.alt}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(q[0]).toFixed(1)}" cy="${Y(q[1]).toFixed(1)}" r="4" fill="${C.alt}" stroke="${C.halo}" stroke-width="1.5"/>` +
        txt(X(q[0]) + (flip ? -10 : 10), Y(q[1]) + 4, esc(t("panic.now") + " " + pctS(q[1], 1)), C.alt, `text-anchor="${flip ? "end" : "start"}" font-weight="650" style="font-size:12px" stroke="${C.halo}" stroke-width="3" paint-order="stroke"`) + "</g>";
    }
    host.innerHTML = s + '<g id="fall-on"></g></svg><div class="tip"></div>';
    host.style.touchAction = "pan-y";
    $("panic-legend").innerHTML = `<span><i style="border-color:${C.alt}"></i>${esc(t("panic.now"))}</span><span><i style="border-color:${C.axis};opacity:.6"></i>${esc(t("panic.legend.past", { n: past.length }))}</span>` +
      `<span><span class="dot" style="border-color:${C.axis}"></span>${esc(t("panic.legend.low"))}</span>`;
    const tip = host.querySelector(".tip"), on = host.querySelector("#fall-on"), faded = host.querySelector("#fall-past");
    let shown = null;
    function mark(id, at) {
      const e = all.find((x) => x.id === id);
      if (id !== shown) {
        shown = id;
        faded.style.opacity = e ? .32 : 1;
        document.querySelectorAll("#dd-list tr[data-peak]").forEach((tr) => tr.classList.toggle("row-on", tr.dataset.peak === id));
        const col = e && e.now ? C.alt : C.ink;
        on.innerHTML = e ? `<path d="${d(e)}" fill="none" stroke="${col}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(end(e)[0]).toFixed(1)}" cy="${Y(end(e)[1]).toFixed(1)}" r="4.4" fill="${col}" stroke="${C.halo}" stroke-width="1.6"/>` : "";
        if (e) tip.innerHTML = `<b>${full(e.peak)} → ${e.now ? esc(t("panic.now")) : full(e.low)}</b><br>${esc(t("research.depth"))} <b>${pctS(e.depth, 1)}</b> · ${esc(t("research.days"))} ${span(e.days)}` +
          (e.now ? "" : `<br>${esc(t("research.recover"))} ${e.rec == null ? "—" : span(e.rec)}`);
      }
      if (!e) { tip.classList.remove("on"); return false; }
      const q = at || [X(end(e)[0]), Y(end(e)[1])], k = host.clientWidth / W;
      placeTip(tip, host, q[0] * k, q[1] * k);
      return true;
    }
    /* the nearest line within reach of the pointer */
    const seg = (px, py, a, b) => {
      const ax = X(a[0]), ay = Y(a[1]), bx = X(b[0]) - ax, by = Y(b[1]) - ay, u = Math.max(0, Math.min(1, ((px - ax) * bx + (py - ay) * by) / (bx * bx + by * by || 1)));
      return Math.hypot(px - ax - u * bx, py - ay - u * by);
    };
    const move = (ev) => {
      const r = host.querySelector("svg").getBoundingClientRect(), x = (ev.clientX - r.left) * W / r.width, y = (ev.clientY - r.top) * H / r.height;
      let best = 28, hit = null;
      all.forEach((e) => { for (let i = 1; i < e.path.length; i++) { const k = seg(x, y, e.path[i - 1], e.path[i]); if (k < best) { best = k; hit = e.id; } } });
      mark(hit, [x, y]);
    };
    host.onpointermove = move; host.onpointerdown = move;
    host.onpointerleave = (ev) => { if (ev.pointerType === "mouse") mark(null); };
    return mark;
  }

  /* ---------------------------------------------------------------- year by year */
  function years(host) {
    const mk = market(), ys = mk.years, done = ys.slice(0, -1), now = ys[ys.length - 1], best = done.reduce((a, b) => (b[1] > a[1] ? b : a)), worst = done.reduce((a, b) => (b[1] < a[1] ? b : a));
    const up = done.filter((y) => y[1] > 0).length;
    host.innerHTML = `<section class="card-block"><div class="block-head"><h2>${esc(t("r.years"))}</h2>${priceOnly()}</div><div class="panic-stats">` +
      cell(now[0] + " " + t("r.y.sofar"), tone(now[1], 1), esc(t("r.y.low")) + " " + pctS(now[2], 1)) + cell(t("r.y.rose"), (up / done.length * 100).toFixed(0) + "%", up + " / " + done.length) +
      cell(t("r.y.avg"), tone(mean(done.map((y) => y[1])), 1)) + cell(t("r.y.avgdd"), pctS(mean(done.map((y) => y[2])), 1)) +
      cell(t("r.y.best"), tone(best[1], 1), best[0]) + cell(t("r.y.worst"), tone(worst[1], 1), worst[0]) +
      `</div><div class="chart-box" id="yr-chart"></div><div class="panic-legend"><span><span class="sq up-bg"></span><span class="sq down-bg"></span>${esc(t("r.y.ret"))}</span><span><span class="dash"></span>${esc(t("r.y.low"))}</span></div></section>`;
    redraw = () => yearChart($("yr-chart"), ys);
    redraw();
  }

  function yearChart(host, ys) {
    const C = A().chartInk(), W = Math.max(300, host.clientWidth || 900), H = W < 560 ? 300 : 380, m = { l: 42, r: 6, t: 16, b: 26 };
    const hi = Math.max(...ys.map((y) => y[1])) * 1.06, lo = Math.min(...ys.map((y) => Math.min(y[1], y[2]))) * 1.06, bw = (W - m.l - m.r) / ys.length;
    const Y = (v) => m.t + (hi - v) / (hi - lo) * (H - m.t - m.b), X = (i) => m.l + i * bw;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t("r.years"))}">` + ZN.mark(m.l, W - m.r, m.t, H - m.b);
    ticks(lo, hi, 6).forEach((v) => { s += rule(m.l, W - m.r, Y(v), C) + txt(m.l - 8, Y(v) + 3.5, v + "%", C.axis, 'text-anchor="end"'); });
    const gap = Math.min(3, bw * .28), every = Math.max(1, Math.ceil(46 / bw / 5) * 5);
    ys.forEach((y, i) => {
      const a = Y(Math.max(0, y[1])), b = Y(Math.min(0, y[1]));
      s += `<rect x="${(X(i) + gap / 2).toFixed(1)}" y="${a.toFixed(1)}" width="${(bw - gap).toFixed(1)}" height="${Math.max(1, b - a).toFixed(1)}" fill="${y[1] >= 0 ? C.bull : C.bear}"/>` +
        `<rect x="${(X(i) + gap / 2).toFixed(1)}" y="${(Y(y[2]) - 1).toFixed(1)}" width="${(bw - gap).toFixed(1)}" height="2" fill="${C.ink}"/>`;
      if (y[0] % every === 0) s += txt(X(i) + bw / 2, H - 6, y[0], C.axis, 'text-anchor="middle"');
    });
    host.innerHTML = s + `<rect id="yr-on" y="${m.t}" height="${H - m.t - m.b}" width="${bw.toFixed(1)}" fill="${C.ink}" opacity="0"/></svg><div class="tip"></div>`;
    const tip = host.querySelector(".tip"), on = host.querySelector("#yr-on");
    const move = (ev) => {
      const r = host.querySelector("svg").getBoundingClientRect(), i = Math.floor(((ev.clientX - r.left) * W / r.width - m.l) / bw), y = ys[i];
      if (!y) return leave();
      on.setAttribute("x", X(i).toFixed(1)); on.setAttribute("opacity", ".1");
      tip.innerHTML = `<b>${y[0]}</b>${i === ys.length - 1 ? " " + esc(t("r.y.sofar")) : ""}<br>${esc(t("r.y.ret"))} <b>${pctS(y[1], 1)}</b><br>${esc(t("r.y.low"))} <b>${pctS(y[2], 1)}</b>`;
      placeTip(tip, host, (X(i) + bw / 2) * r.width / W, Y(Math.max(0, y[1])) * r.height / H);
    };
    const leave = () => { on.setAttribute("opacity", "0"); tip.classList.remove("on"); };
    host.style.touchAction = "pan-y";
    host.onpointermove = move; host.onpointerdown = move; host.onpointerleave = leave;
  }

  /* ---------------------------------------------------------------- lines on one time axis */
  function lines(host, series, o) {
    const C = A().chartInk(), W = Math.max(300, host.clientWidth || 900), H = W < 560 ? 280 : 340;
    const tag = series.map((x) => A().fitText(x.name, 11, 90)), m = { l: 58, r: W < 560 ? 12 : Math.max(...tag.map((x) => A().textW(x, 11))) + 18, t: 14, b: 26 };
    const T = (d) => Date.parse(d + "T00:00:00Z"), ref = series[0].pts, t0 = T(ref[0][0]), t1 = T(ref[ref.length - 1][0]);
    const v = series.flatMap((x) => x.pts.map((p) => p[1]));
    let lo = Math.min(...v, o.floor == null ? Infinity : o.floor), hi = Math.max(...v);
    const pad = (hi - lo) * .05 || 1; hi += pad; if (lo !== o.floor) lo -= pad;
    const X = (d) => m.l + (T(d) - t0) / (t1 - t0 || 1) * (W - m.l - m.r), Y = (x) => m.t + (hi - x) / (hi - lo) * (H - m.t - m.b);
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(series.map((x) => x.name).join(", "))}">` + ZN.mark(m.l, W - m.r, m.t, H - m.b);
    ticks(lo, hi, 5).forEach((k) => { s += rule(m.l, W - m.r, Y(k), C) + txt(m.l - 8, Y(k) + 3.5, o.axis(k), C.axis, 'text-anchor="end"'); });
    const n = W < 560 ? 3 : 6, long = (t1 - t0) / 31557600000 > 4;
    for (let k = 0; k <= n; k++) { const d = new Date(t0 + (t1 - t0) * k / n).toISOString().slice(0, long ? 4 : 7); s += txt(m.l + (W - m.l - m.r) * k / n, H - 6, d, C.axis, `text-anchor="${k ? (k === n ? "end" : "middle") : "start"}"`); }
    const ends = series.map((x, i) => [i, Y(x.pts[x.pts.length - 1][1])]).sort((a, b) => a[1] - b[1]);
    ends.forEach((e, i) => { if (i && e[1] - ends[i - 1][1] < 14) e[1] = ends[i - 1][1] + 14; });
    series.slice().reverse().forEach((x) => { s += `<path d="M${x.pts.map((p) => X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1)).join("L")}" fill="none" stroke="${x.color}" stroke-width="1.8" stroke-linejoin="round"/>`; });
    if (m.r > 12) ends.forEach(([i, y]) => { s += txt(W - m.r + 8, y + 4, esc(tag[i]), series[i].color, 'font-weight="600" style="font-size:11px"'); });
    host.innerHTML = s + `<g id="ln-on"></g></svg><div class="tip"></div>`;
    const tip = host.querySelector(".tip"), on = host.querySelector("#ln-on");
    const move = (ev) => {
      const r = host.querySelector("svg").getBoundingClientRect(), want = t0 + ((ev.clientX - r.left) * W / r.width - m.l) / (W - m.l - m.r) * (t1 - t0);
      let a = 0, b = ref.length - 1;
      while (a < b) { const k = (a + b) >> 1; if (T(ref[k][0]) < want) a = k + 1; else b = k; }
      const d = ref[a][0], x = X(d), at = series.map((q) => { let i = Math.min(a, q.pts.length - 1); while (i > 0 && q.pts[i][0] > d) i--; while (i < q.pts.length - 1 && q.pts[i + 1][0] <= d) i++; return q.pts[i][1]; });
      on.innerHTML = `<line x1="${x}" x2="${x}" y1="${m.t}" y2="${H - m.b}" stroke="${C.axis}" stroke-dasharray="2 3"/>` + at.map((k, i) => `<circle cx="${x}" cy="${Y(k)}" r="3.6" fill="${series[i].color}" stroke="${C.halo}" stroke-width="1.5"/>`).join("");
      tip.innerHTML = `<b>${o.month ? my(d) : d}</b>` + series.map((q, i) => `<br><i style="background:${q.color === "#16171a" ? "#fff" : q.color}"></i>${esc(q.name)} <b>${o.fmt(at[i])}</b>`).join("");
      placeTip(tip, host, x * r.width / W, Math.min(...at.map(Y)) * r.height / H);
    };
    host.style.touchAction = "pan-y";
    host.onpointermove = move; host.onpointerdown = move;
    host.onpointerleave = () => { on.innerHTML = ""; tip.classList.remove("on"); };
  }

  /* ---------------------------------------------------------------- buy and hold */
  const monthAt = (mk, i) => { const y = +mk.start.slice(0, 4), k = +mk.start.slice(5) - 1 + i; return y + Math.floor(k / 12) + "-" + String(k % 12 + 1).padStart(2, "0"); };
  const usd = (v) => "$" + Math.round(v).toLocaleString("en-US");
  /* put in once and then every month, at month-end closes */
  function invest(mk, i0, i1, once, add) {
    let units = once / mk.m[i0], paid = once, top = 0, fall = 0;
    const flow = [once], pts = [[once, once]];
    for (let i = i0 + 1; i <= i1; i++) {
      const buy = i < i1 ? add : 0;
      units += buy / mk.m[i]; paid += buy; flow.push(buy);
      pts.push([units * mk.m[i], paid]);
    }
    for (let i = i0; i <= i1; i++) { top = Math.max(top, mk.m[i]); fall = Math.min(fall, mk.m[i] / top - 1); }
    const value = units * mk.m[i1], n = i1 - i0;
    /* the steady yearly rate that turns the payments into the final value */
    let lo = -.5, hi = 1;
    for (let k = 0; k < 80; k++) { const r = (lo + hi) / 2, end = flow.reduce((a, f) => a * (1 + r) + f, 0); if (end > value) hi = r; else lo = r; }
    return { value: value, paid: paid, rate: (Math.pow(1 + (lo + hi) / 2, 12) - 1) * 100, fall: fall * 100, pts: pts, n: n };
  }

  function hold(host) {
    const mk = market(), y0 = +mk.years[0][0], y1 = mk.years[mk.years.length - 1][0];
    if (!(S.from >= y0 && S.from <= y1)) S.from = Math.max(y0, y1 - 20);
    if (!(S.to >= S.from && S.to <= y1)) S.to = y1;
    const opts = (now) => { let s = ""; for (let y = y1; y >= y0; y--) s += `<option${y === now ? " selected" : ""}>${y}</option>`; return s; };
    const rows = [1, 3, 5, 10, 20, 30].map((n) => {
      const r = [];
      for (let i = 0; i + n * 12 < mk.m.length; i++) r.push([(Math.pow(mk.m[i + n * 12] / mk.m[i], 1 / n) - 1) * 100, monthAt(mk, i)]);
      if (r.length < 24) return "";
      const v = r.map((x) => x[0]), lo = r.reduce((a, b) => (b[0] < a[0] ? b : a)), hi = r.reduce((a, b) => (b[0] > a[0] ? b : a)), up = v.filter((x) => x > 0).length / v.length * 100;
      return `<tr><td class="g-name">${t("u.yr", { n: n })}</td><td class="barcell"><i><u style="width:${up}%"></u></i>${up.toFixed(0)}%</td><td>${tone(lo[0], 1)} <small class="c-m">${my(lo[1] + "-01")}</small></td><td>${tone(median(v), 1)}</td><td>${tone(hi[0], 1)} <small class="c-m">${my(hi[1] + "-01")}</small></td></tr>`;
    }).join("");
    host.innerHTML = `<section class="card-block"><div class="block-head"><h2>${esc(t("r.hold"))}</h2>${priceOnly()}</div>
      <form class="calc" id="calc" novalidate><label>${esc(t("r.h.once"))}<span class="money"><input name="amount" type="number" inputmode="numeric" min="0" step="1000" value="${S.amount}"></span></label>
        <label>${esc(t("r.h.monthly"))}<span class="money"><input name="add" type="number" inputmode="numeric" min="0" step="100" value="${S.add}"></span></label>
        <label>${esc(t("r.h.from"))}<select name="from">${opts(S.from)}</select></label><label>${esc(t("r.h.to"))}<select name="to">${opts(S.to)}</select></label></form>
      <div class="panic-stats" id="calc-out"></div><div class="chart-box" id="calc-chart"></div></section>` +
      block(t("r.h.held"), `<div class="table-wrap"><table class="data"><thead><tr><th>${esc(t("r.h.held"))}</th><th>${esc(t("r.h.up"))}</th><th>${esc(t("r.h.worst"))}</th><th>${esc(t("r.h.mid"))}</th><th>${esc(t("r.h.best"))}</th></tr></thead><tbody>${rows}</tbody></table></div>`,
        `<span class="muted">${esc(t("r.h.any", { y: mk.start.slice(0, 4) }))}</span>`);
    const paint = () => {
      const at = (y) => Math.min(mk.m.length - 1, (y - y0) * 12 + mk.m.length - 1 - lastMonths(mk, y0)), i0 = Math.max(0, at(S.from) - 12 + (S.from === y1 ? shortBy(mk) : 0)), i1 = at(S.to);
      const once = S.amount || 0, add = S.add || 0;
      if (once + add <= 0 || i1 <= i0) { $("calc-out").innerHTML = ""; $("calc-chart").innerHTML = ""; return; }
      const r = invest(mk, i0, i1, once, add), C = A().chartInk(), dates = r.pts.map((_, k) => (k ? monthAt(mk, i0 + k) + "-28" : monthAt(mk, i0 + 1) + "-01"));
      $("calc-out").innerHTML = cell(t("r.h.put"), usd(r.paid)) + cell(t("r.h.final"), usd(r.value)) + cell(t("r.h.gain"), `<span class="${cls(r.value - r.paid)}">${r.value >= r.paid ? "+" : "−"}${usd(Math.abs(r.value - r.paid))}</span>`, pctS((r.value / r.paid - 1) * 100, 0)) +
        (r.n >= 12 ? cell(t("r.h.ann"), tone(r.rate, 1)) : "") + cell(t("r.h.fall"), pctS(r.fall, 1));
      lines($("calc-chart"), [{ name: t("r.h.value"), color: C.ink, pts: r.pts.map((p, k) => [dates[k], p[0]]) }, { name: t("r.h.put"), color: C.alt, pts: r.pts.map((p, k) => [dates[k], p[1]]) }],
        { floor: 0, month: true, fmt: usd, axis: (v) => (v >= 1e6 ? "$" + +(v / 1e6).toFixed(2) + "M" : v >= 1e3 ? "$" + +(v / 1e3).toFixed(1) + "K" : "$" + v) });
    };
    $("calc").oninput = (e) => {
      const f = e.target;
      S[f.name] = Math.max(0, Math.min(1e9, +f.value || 0));
      if (S.from > S.to) { if (f.name === "from") S.to = S.from; else S.from = S.to; $("calc").elements.from.value = S.from; $("calc").elements.to.value = S.to; }
      paint();
    };
    $("calc").onsubmit = (e) => e.preventDefault();
    redraw = paint;
    paint();
  }
  /* index of the last close of a year: `lastMonths` counts from the end of the first full year */
  const shortBy = (mk) => 12 - +monthAt(mk, mk.m.length - 1).slice(5);
  const lastMonths = (mk, y0) => { let i = 0; while (monthAt(mk, i) !== y0 + "-12") i++; return mk.m.length - 1 - i; };

  /* ---------------------------------------------------------------- what came next */
  const COLS = ["1m", "3m", "6m", "12m"];
  function events(host) {
    const mk = market(), ev = mk.events, fresh = new Date(Date.parse(mk.as_of) - 31 * 864e5).toISOString().slice(0, 10);
    const row = (e) => `<tr${e.k === "any" ? "" : ` class="clickable${e.k === S.event ? " row-on" : ""}" tabindex="0" data-ev="${e.k}"`}><td class="g-name">${esc(t("r.e." + e.k))}</td><td class="muted">${e.n.toLocaleString("en-US")}</td>` +
      `<td>${e.last ? (e.last >= fresh ? `<span class="sig-tag">${esc(t("panic.now"))}</span> ` : "") + e.last : ""}</td>` + COLS.map((c) => `<td>${e.fwd[c] ? tone(e.fwd[c][0], 1) + ` <small>${e.fwd[c][1]}%</small>` : "—"}</td>`).join("") + "</tr>";
    const now = ev.find((e) => e.k === S.event), list = now.list.slice(0, S.all.ev ? undefined : 10);
    host.innerHTML = block(t("r.events"), `<div class="table-wrap"><table class="data pin rows ev"><thead><tr><th>${esc(t("r.e.event"))}</th><th>${esc(t("r.e.n"))}</th><th>${esc(t("r.e.last"))}</th>${COLS.map((c) => `<th>${c.toUpperCase()}</th>`).join("")}</tr></thead>
      <tbody>${ev.slice(1).map(row).join("")}</tbody><tfoot>${row(ev[0])}</tfoot></table></div>
      <div class="panic-legend"><span>${esc(t("r.h.mid"))}</span><span class="muted">% ${esc(t("r.h.up"))}</span></div>`, priceOnly()) +
      block(t("r.e." + S.event), `<div class="table-wrap"><table class="data heat pin"><thead><tr><th>${esc(t("r.e.date"))}</th>${COLS.map((c) => `<th>${c.toUpperCase()}</th>`).join("")}</tr></thead><tbody>` +
        list.map((r) => `<tr><td class="g-name">${full(r[0])}</td>${r.slice(1).map((v) => `<td class="heat-cell" style="background:${A().heatBg(v)}">${pctS(v, 1)}</td>`).join("")}</tr>`).join("") + "</tbody></table></div>" + more("ev", now.list.length, 10));
    host.querySelectorAll("[data-ev]").forEach((tr) => tr.addEventListener("click", () => { S.event = tr.dataset.ev; S.all.ev = false; paint(); document.querySelector(`[data-ev="${S.event}"]`).focus({ preventScroll: true }); }));
  }

  /* ---------------------------------------------------------------- by indicator level */
  function levels(host) {
    const b = BASE[S.base], ind = A().ind(b.id), cur = ind ? ind.latest.value : null, f = (x) => (x == null ? "—" : x.toFixed(1));
    host.innerHTML = block(t("r.levels"), `<div class="table-wrap"><table class="data base"><thead><tr><th>${t("research.bucket")}</th><th>N</th>${COLS.map((c) => `<th>${c.toUpperCase()}</th>`).join("")}</tr></thead><tbody>${b.buckets.map((k) => {
      const hit = cur != null && (k.i === 0 ? cur < k.hi : k.i === 9 ? cur >= k.lo : cur >= k.lo && cur < k.hi);
      return `<tr class="${hit ? "hit" : ""}"><td>${k.lo == null ? "≤ " + f(k.hi) : k.hi == null ? "≥ " + f(k.lo) : f(k.lo) + " – " + f(k.hi)}${hit ? " <small>" + t("panic.now") + "</small>" : ""}</td><td class="muted">${k.n}</td>` +
        COLS.map((c) => `<td>${k.fwd[c] ? tone(k.fwd[c].med, 1) + ` <small>${k.fwd[c].win}%</small>` : "—"}</td>`).join("") + "</tr>";
    }).join("")}</tbody></table></div><div class="panic-legend"><span>S&amp;P 500</span><span>${esc(t("r.h.mid"))}</span><span class="muted">% ${esc(t("r.h.up"))}</span></div>`,
      `<select id="base-select" aria-label="${esc(t("nav.indicators"))}">${BASE.map((x, i) => `<option value="${i}"${i === S.base ? " selected" : ""}>${esc(A().ind(x.id) ? A().indName(A().ind(x.id)) : x.id)}</option>`).join("")}</select>`);
    $("base-select").onchange = (e) => { S.base = +e.target.value; paint(); $("base-select").focus(); };
  }

  /* ---------------------------------------------------------------- months */
  function season(host) {
    const mk = market(), by = {}, cols = Array.from({ length: 12 }, () => []);
    mk.m.forEach((c, i) => { if (i) { const d = monthAt(mk, i), r = (c / mk.m[i - 1] - 1) * 100; (by[d.slice(0, 4)] = by[d.slice(0, 4)] || [])[+d.slice(5) - 1] = r; if (i < mk.m.length - 1) cols[+d.slice(5) - 1].push(r); } });
    const avg = cols.map(mean), win = cols.map((c) => c.filter((x) => x > 0).length / c.length * 100), mx = Math.max(...avg.map(Math.abs)), now = +mk.as_of.slice(5, 7) - 1;
    const ys = Object.keys(by).reverse(), shown = S.all.season ? ys : ys.slice(0, 15), full2 = Object.fromEntries(mk.years.map((y) => [y[0], y[1]]));
    const heat = (v) => `<td class="heat-cell" style="background:${A().heatBg(v)}">${v == null ? "" : pctS(v, 1)}</td>`;
    host.innerHTML = block(t("research.season"), `<div class="season">${avg.map((v, i) => `<div class="season-col${i === now ? " now" : ""}"><div class="s-bars"><i class="${v >= 0 ? "pos" : "neg"}" style="height:${(Math.abs(v) / mx * (v >= 0 ? 64 : 40) + 1).toFixed(0)}px"></i></div>
      <div class="s-m">${monthName(i + 1)}</div><div class="${cls(v)}">${pctS(v, 1)}</div><div class="s-win">${win[i].toFixed(0)}%</div></div>`).join("")}</div>
      <div class="panic-legend"><span>${esc(t("r.y.avgrow"))}</span><span class="muted">% ${esc(t("r.h.up"))}</span></div>`, priceOnly()) +
      block(t("r.y.grid"), `<div class="table-wrap"><table class="data heat pin mgrid"><thead><tr><th>${esc(t("r.y.year"))}</th>${avg.map((_, i) => `<th>${monthName(i + 1)}</th>`).join("")}<th>${esc(t("r.y.ret"))}</th></tr></thead><tbody>` +
        shown.map((y) => `<tr><td class="g-name">${y}</td>${avg.map((_, i) => heat(by[y][i])).join("")}<td class="${cls(full2[y])}"><b>${pctS(full2[y], 1)}</b></td></tr>`).join("") + "</tbody></table></div>" + more("season", ys.length, 15));
  }

  /* ---------------------------------------------------------------- compare */
  const RANGES = [["6M", .5], ["1Y", 1], ["3Y", 3], ["5Y", 5], ["MAX", 0]];
  const known = (tk) => A().rows().find((r) => r.t === tk);
  function compare(host) {
    if (!S.list) {
      try { S.list = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* private mode */ }
      S.list = (Array.isArray(S.list) ? S.list : ["NVDA", "AAPL", "SPY"]).filter(known).slice(0, 4);
    }
    const C = A().chartInk(), colors = [C.ink, C.alt, C.warn, C.dark ? "#3d9dff" : "#168eff"];
    host.innerHTML = `<section class="card-block"><div class="block-head"><h2>${esc(t("r.compare"))}</h2><div class="ranges" id="cmp-ranges"></div></div>
      <div class="cmp-bar">${S.list.map((x, i) => `<span class="cmp-chip"><i style="background:${colors[i]}"></i>${A().logo(x)}<b>${esc(x)}</b><button type="button" data-drop="${esc(x)}" aria-label="${esc(t("r.c.remove") + " " + x)}">&times;</button></span>`).join("")}
        ${S.list.length < 4 ? `<span class="cmp-add"><label class="scr-q"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.6"/><path d="M10.6 10.6 14 14"/></svg><input type="search" id="cmp-q" autocomplete="off" placeholder="${esc(t("r.c.add"))}" aria-label="${esc(t("r.c.add"))}"></label><span class="cmp-hits" id="cmp-hits"></span></span>` : ""}</div>
<<<<<<< HEAD
      <div class="chart-box" id="cmp-chart"></div><div class="table-wrap" id="cmp-table"></div></section><section class="card-block" id="cmp-fin"></section>`;
    window.DIPGOD_COMPANY.compare($("cmp-fin"), S.list);
=======
      <div class="chart-box" id="cmp-chart"></div><div class="table-wrap" id="cmp-table"></div></section>`;
>>>>>>> origin/main
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S.list)); } catch (e) { /* private mode */ } link(); paint(); };
    const add = (x) => { if (x && !S.list.includes(x) && S.list.length < 4) { S.list.push(x); save(); if ($("cmp-q")) $("cmp-q").focus(); } };
    host.querySelectorAll("[data-drop]").forEach((b) => b.addEventListener("click", () => { S.list = S.list.filter((x) => x !== b.dataset.drop); save(); }));
    if ($("cmp-q")) {
      const hits = () => A().hits($("cmp-q").value.trim()).filter((r) => !S.list.includes(r.t)).slice(0, 7);
      $("cmp-q").oninput = () => { $("cmp-hits").innerHTML = hits().map((r) => `<button type="button" class="mine-hit" data-add="${esc(r.t)}">${A().logo(r.t)}<b>${esc(r.t)}</b><span>${esc(r.n)}</span></button>`).join(""); };
      $("cmp-q").onkeydown = (e) => { if (e.key === "Enter" && hits()[0]) add(hits()[0].t); if (e.key === "Escape") { $("cmp-q").value = ""; $("cmp-hits").innerHTML = ""; } };
      $("cmp-hits").onclick = (e) => { const b = e.target.closest("[data-add]"); if (b) add(b.dataset.add); };
    }
    A().rangeButtons($("cmp-ranges"), RANGES.map((r) => r[0]), S.range, (r) => { S.range = r; load(); });
    const want = S.list.join();
    const load = () => {
      let left = S.list.length;
      const px = {};
      if (!left) { $("cmp-chart").innerHTML = $("cmp-table").innerHTML = ""; return; }
      S.list.forEach((x) => A().loadPx(x, (p) => { px[x] = p; if (!--left && S.v === "compare" && S.list.join() === want && $("cmp-chart")) show(px); }));
    };
    const show = (px) => {
      const live = S.list.filter((x) => px[x]);
      if (!live.length) { $("cmp-chart").innerHTML = `<div class="chart-empty">${esc(t("stk.nodata"))}</div>`; return; }
      const y = RANGES.find((r) => r[0] === S.range)[1], last = live.map((x) => px[x].d[px[x].d.length - 1]).sort().pop();
      /* everyone starts on the first day all of them traded */
      const cut = [y ? new Date(Date.parse(last) - y * 365.25 * 864e5).toISOString().slice(0, 10) : ""].concat(live.map((x) => px[x].d[0])).sort().pop();
      const rows = live.map((x) => {
        const p = px[x], i = p.d.findIndex((d) => d >= cut), c = p.c.slice(i), lr = c.slice(1).map((v, k) => Math.log(v / c[k])), mu = mean(lr);
        let top = 0, fall = 0;
        c.forEach((v) => { top = Math.max(top, v); fall = Math.min(fall, v / top - 1); });
        return { t: x, c: c, pts: c.map((v, k) => [p.d[i + k], (v / c[0] - 1) * 100]), ret: (c[c.length - 1] / c[0] - 1) * 100, vol: Math.sqrt(mean(lr.map((v) => (v - mu) * (v - mu))) * 252) * 100, fall: fall * 100 };
      });
      lines($("cmp-chart"), rows.map((r) => ({ name: r.t, color: colors[S.list.indexOf(r.t)], pts: r.pts })), { fmt: (v) => pctS(v, 1), axis: (v) => v + "%" });
      $("cmp-table").innerHTML = `<table class="data"><thead><tr><th>${esc(t("scr.col.stock"))}</th><th>${esc(t("r.c.now"))}</th><th>${esc(t("r.c.ret"))}</th><th>${esc(t("r.c.vol"))}</th><th>${esc(t("r.c.fall"))}</th></tr></thead><tbody>` +
        rows.map((r) => `<tr class="clickable" tabindex="0" data-t="${esc(r.t)}"><td class="g-name"><span class="who">${A().logo(r.t)}<b>${esc(r.t)}</b><span class="muted">${esc(known(r.t).n)}</span></span></td><td>${A().nf(r.c[r.c.length - 1], 2)}</td><td>${tone(r.ret, 1)}</td><td>${r.vol.toFixed(0)}%</td><td>${pctS(r.fall, 1)}</td></tr>`).join("") + "</tbody></table>";
      $("cmp-table").querySelectorAll("[data-t]").forEach((tr) => tr.addEventListener("click", () => A().open(tr.dataset.t)));
      redraw = () => show(px);
    };
    load();
  }

  /* ---------------------------------------------------------------- page */
  const DRAW = { falls: falls, years: years, hold: hold, events: events, levels: levels, season: season, compare: compare };
  let redraw = null;
  /* the address names the tool, the index and the stocks, so any of them can be shared */
  function link() {
    const q = ["v=" + S.v].concat(S.v === "compare" ? (S.list ? ["c=" + S.list.map(encodeURIComponent).join(",")] : []) : S.v === "levels" ? [] : ["m=" + S.m]);
    history.replaceState(null, "", "#/research?" + q.join("&"));
  }
  function paint() {
    redraw = null;
    const tabs = $("res-tabs"), chips = $("res-markets");
    tabs.innerHTML = VIEWS.map((k) => `<button type="button" class="${k === S.v ? "active" : ""}" aria-pressed="${k === S.v}" data-v="${k}">${esc(t("r." + k))}</button>`).join("");
    chips.innerHTML = S.v === "compare" || S.v === "levels" ? "" : MARKETS.map((m) => `<button type="button" class="chip${m.k === S.m ? " active" : ""}" aria-pressed="${m.k === S.m}" data-m="${m.k}">${esc(m.name)}</button>`).join("");
    const on = tabs.querySelector(".active");
    tabs.scrollLeft = on.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - on.offsetWidth) / 2;   // on a phone the row scrolls
    DRAW[S.v]($("res-body"));
  }
  const get = (k) => {
    const m = new RegExp("(?:^|&)" + k + "=([^&]*)").exec(location.hash.split("?")[1] || "");
    try { return m && decodeURIComponent(m[1]); } catch (e) { return null; }
  };
  /* back, forward or an edited address while the page is already up */
  function sync() {
    const v = get("v"), m = get("m"), c = get("c");
    if ((v && v !== S.v) || (m && m !== S.m) || (c != null && S.list && c !== S.list.join())) render();
  }
  function render() {
    if (!HIST || !PANIC) return;
    if (VIEWS.includes(get("v"))) S.v = get("v");
    if (MARKETS.some((m) => m.k === get("m"))) S.m = get("m");
    if (get("c") != null) S.list = get("c").split(",").filter((x, i, a) => known(x) && a.indexOf(x) === i).slice(0, 4);
    $("res-tabs").onclick = (e) => { const b = e.target.closest("[data-v]"); if (b) { S.v = b.dataset.v; paint(); link(); $("res-tabs").querySelector(".active").focus({ preventScroll: true }); } };
    $("res-markets").onclick = (e) => { const b = e.target.closest("[data-m]"); if (b) { S.m = b.dataset.m; paint(); link(); } };
    $("res-body").onclick = (e) => { const b = e.target.closest("[data-all]"); if (b) { S.all[b.dataset.all] = !S.all[b.dataset.all]; paint(); } };
    paint();
  }
  let rz = null;
  window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (redraw && !$("view-research").hidden) redraw(); }, 120); });
  window.DIPGOD_TOOLS = { render: render, sync: sync };
})();
