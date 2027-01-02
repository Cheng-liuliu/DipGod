/* What insiders trade and what a company earns: the insiders page, the two blocks on a
   stock's sheet, and the figures the comparison tool shows.
   Draws with the helpers app.js hands over as window.DIPGOD_APP. */
(function () {
  "use strict";
  const A = () => window.DIPGOD_APP, $ = (id) => document.getElementById(id), PG = window.DIPGOD_PAGER;
  const t = (k, v) => A().t(k, v), esc = (s) => A().esc(s), pctS = (v, d) => A().pctS(v, d), cls = (v) => A().clsOf(v);
  const WINS = [["1W", "w"], ["1M", "m"], ["3M", "q"], ["1Y", "y"]], SORTS = ["people", "value", "last"];
  const S = { side: 0, win: "1M", sector: "", people: 1, sort: "people", q: "" };
  const stock = (tk) => A().rows().find((r) => r.t === tk);

  /* a figure in the currency the company reports in */
  function cash(v, cur) {
    if (v == null) return "—";
    const a = Math.abs(v), n = window.DIPGOD_NUM(a >= 1e12 ? (a / 1e12).toFixed(2) + "T" : a >= 1e9 ? (a / 1e9).toFixed(1) + "B" : a >= 1e6 ? (a / 1e6).toFixed(a < 1e7 ? 1 : 0) + "M" : (a / 1e3).toFixed(0) + "K");
    return "\u200e" + (v < 0 ? "−" : "") + (!cur || cur === "USD" ? "$" : cur + " ") + n;
  }
  const growth = (now, was) => (now == null || !(was > 0) ? null : (now / was - 1) * 100);

  /* ---------------------------------------------------------------- one company's file */
  function load(tk, cb) {
    const got = () => cb((window.DIPGOD_CO || {})[tk] || null);
    if ((window.DIPGOD_CO || {})[tk]) got(); else A().lazyLoad("data/co/" + tk + ".js", got);
  }

  /* ---------------------------------------------------------------- insiders page */
  function render() {
    const host = $("insiders-body");
    if (!window.DIPGOD_INSIDERS) { A().lazyLoad("data/insiders.js", (ok) => { if (ok !== false && window.DIPGOD_INSIDERS) render(); }); return; }
    const D = window.DIPGOD_INSIDERS, sectors = Array.from(new Set(A().rows().filter((r) => D.win.y[r.t]).map((r) => r.s))).filter(Boolean).sort();
    host.innerHTML = `<div class="two-col"><section><div class="block-head"><h2>${esc(t("ins.big"))}</h2></div><div class="table-wrap" id="ins-big"></div></section>
      <section><div class="block-head"><h2>${esc(t("ins.share"))}</h2></div><div class="chart-box" id="ins-share"></div></section></div>
      <section class="card-block"><div class="scr-toolbar"><div class="seg-tabs" id="ins-side"></div><div class="ranges" id="ins-win"></div></div>
      <div class="scr-toolbar"><label class="scr-q"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.6"/><path d="M10.6 10.6 14 14"/></svg><input type="search" id="ins-q" autocomplete="off" placeholder="${esc(t("scr.search"))}" aria-label="${esc(t("scr.search"))}" value="${esc(S.q)}"></label>
        <div class="filer-sort"><select id="ins-sector" aria-label="${esc(t("ins.sectors"))}"><option value="">${esc(t("ins.sectors"))}</option>${sectors.map((x) => `<option value="${esc(x)}"${x === S.sector ? " selected" : ""}>${esc(A().sectorName(x))}</option>`).join("")}</select>
          <select id="ins-people" aria-label="${esc(t("ins.people"))}">${[1, 2, 3, 5].map((n) => `<option value="${n}"${n === S.people ? " selected" : ""}>${esc(n === 1 ? t("ins.any") : t("ins.n", { n: n }))}</option>`).join("")}</select>
          <label>${esc(t("h.sort"))}<select id="ins-sort">${SORTS.map((k) => `<option value="${k}"${k === S.sort ? " selected" : ""}>${esc(t("ins." + k))}</option>`).join("")}</select></label></div></div>
      <div class="table-wrap" id="ins-table"></div></section>`;
    host.onclick = (e) => {
      const r = e.target.closest("[data-t]");
      if (r) A().open(r.dataset.t);
    };
    host.onkeydown = (e) => { const r = e.target.closest("tr[data-t]"); if (r && e.key === "Enter") A().open(r.dataset.t); };
    $("ins-side").onclick = (e) => { const b = e.target.closest("[data-s]"); if (b) { S.side = +b.dataset.s; paintTable(); } };
    A().rangeButtons($("ins-win"), WINS.map((w) => w[0]), S.win, (w) => { S.win = w; paintTable(); });
    $("ins-q").oninput = (e) => { S.q = e.target.value; paintTable(); };
    $("ins-sector").onchange = (e) => { S.sector = e.target.value; paintTable(); };
    $("ins-people").onchange = (e) => { S.people = +e.target.value; paintTable(); };
    $("ins-sort").onchange = (e) => { S.sort = e.target.value; paintTable(); };
    paintBig(); paintTable(); paintShare();
  }

  function paintBig() {
    const rows = window.DIPGOD_INSIDERS.big.filter((r) => stock(r[1]));
    $("ins-big").innerHTML = `<table class="data"><tbody>` + PG.cut("ins-big", rows, { size: 8, paint: paintBig }).map((r) => `<tr class="clickable" tabindex="0" data-t="${esc(r[1])}"><td class="g-name"><span class="who">${A().logo(r[1])}<b>${esc(r[1])}</b>` +
      `<span class="muted">${esc(r[2])} · ${esc(t("role." + r[3]))}</span></span></td><td><b>${cash(r[4])}</b></td><td class="muted day">${A().shortDay(r[0])}</td></tr>`).join("") + "</tbody></table>";
    PG.put($("ins-big"), "ins-big");
  }

  function paintTable() {
    const D = window.DIPGOD_INSIDERS, W = D.win[WINS.find((w) => w[0] === S.win)[1]], i = S.side * 2, q = S.q.trim().toLowerCase();
    $("ins-side").innerHTML = ["ins.buy", "ins.sell"].map((k, n) => `<button type="button" class="${n === S.side ? "active" : ""}" aria-pressed="${n === S.side}" data-s="${n}">${esc(t(k))}<small>${Object.values(W).filter((r) => r[n * 2]).length}</small></button>`).join("");
    const at = { people: i, value: i + 1, last: 4 + S.side }[S.sort];
    const rows = Object.keys(W).map((tk) => ({ s: stock(tk), r: W[tk] })).filter((x) => x.s && x.r[i] >= S.people && (!S.sector || x.s.s === S.sector) && (!q || (x.s.t + " " + x.s.n).toLowerCase().includes(q)))
      .sort((a, b) => (at > 3 ? b.r[at].localeCompare(a.r[at]) : b.r[at] - a.r[at]) || b.r[i + 1] - a.r[i + 1]);
    const shown = PG.cut("ins", rows, { sizes: PG.ROWS, sig: [S.side, S.win, S.sector, S.people, S.sort, q].join("|"), paint: paintTable });
    $("ins-table").innerHTML = !rows.length ? `<p class="note">${esc(t("ins.none"))}</p>` : `<table class="data"><thead><tr><th>${esc(t("scr.col.stock"))}</th><th>${esc(t("ins.people"))}</th><th>${esc(t("ins.value"))}</th><th class="c-w">${esc(t("ins.last"))}</th>
      <th class="c-m">${esc(t("scr.col.price"))}</th><th class="c-m">1M</th><th class="c-m">1Y</th><th class="c-w">${esc(t("scr.col.signal"))}</th><th class="c-w"></th></tr></thead><tbody>` +
      shown.map(({ s, r }) => `<tr class="clickable" tabindex="0" data-t="${esc(s.t)}"><td class="g-name"><span class="who">${A().logo(s.t)}<b>${esc(s.t)}</b><span class="muted">${esc(s.n)}</span></span></td><td>${r[i]}</td><td>${cash(r[i + 1])}</td>
        <td class="c-w muted day">${A().shortDay(r[4 + S.side])}</td><td class="c-m">${A().nf(s.px, 2)}</td><td class="c-m ${cls(s.r1m)}">${pctS(s.r1m, 1)}</td><td class="c-m ${cls(s.r12m)}">${pctS(s.r12m, 1)}</td><td class="c-w">${A().sigCell(A().last(s))}</td><td class="c-w spark-cell">${s.spark ? A().spark(s) : ""}</td></tr>`).join("") +
      "</tbody></table>";
    PG.put($("ins-table"), "ins");
  }

  /* of the companies whose insiders traded in a month, the share where someone bought */
  function paintShare() {
    const host = $("ins-share");
    if (!host) return;
    const pts = window.DIPGOD_INSIDERS.months.filter((m) => m[1] + m[2] > 100).map((m) => [m[0], m[1] / (m[1] + m[2]) * 100]);
    const C = A().chartInk(), W = Math.max(280, host.clientWidth || 560), H = 300, m = { l: 38, r: 8, t: 12, b: 24 }, hi = Math.max(...pts.map((p) => p[1])) * 1.08;
    const bw = (W - m.l - m.r) / pts.length, X = (i) => m.l + i * bw, Y = (v) => m.t + (1 - v / hi) * (H - m.t - m.b);
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t("ins.share"))}">`;
    for (let v = 0; v < hi; v += 20) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${C.grid}" stroke-dasharray="1 4"/><text x="${m.l - 6}" y="${Y(v) + 3.5}" font-size="11.5" fill="${C.axis}" text-anchor="end">${v}%</text>`;
    const mid = pts.map((p) => p[1]).sort((a, b) => a - b)[pts.length >> 1];
    pts.forEach((p, i) => {
      s += `<rect x="${(X(i) + bw * .12).toFixed(1)}" y="${Y(p[1]).toFixed(1)}" width="${(bw * .76).toFixed(1)}" height="${(H - m.b - Y(p[1])).toFixed(1)}" fill="${C.alt}" opacity="${p[1] > mid * 1.35 ? 1 : .45}"/>`;
      if (p[0].slice(5) === "01" && (W > 420 || +p[0].slice(0, 4) % 2 === 0)) s += `<text x="${X(i).toFixed(1)}" y="${H - 6}" font-size="11.5" fill="${C.axis}">${p[0].slice(0, 4)}</text>`;
    });
    host.innerHTML = s + `<rect id="ins-on" y="${m.t}" height="${H - m.t - m.b}" width="${bw}" fill="${C.ink}" opacity="0"/></svg><div class="tip"></div>`;
    hover(host, W, (x) => {
      const i = Math.floor((x - m.l) / bw), p = pts[i], on = host.querySelector("#ins-on");
      on.setAttribute("opacity", p ? ".1" : "0");
      if (!p) return null;
      on.setAttribute("x", X(i));
      return [X(i) + bw / 2, Y(p[1]), `<b>${p[0]}</b><br>${esc(t("ins.buy"))} <b>${p[1].toFixed(0)}%</b>`];
    });
  }

  /* at(x) gives [x, y, html] of the mark under the pointer, or null */
  function hover(host, W, at) {
    const tip = host.querySelector(".tip");
    const move = (e) => {
      const r = host.querySelector("svg").getBoundingClientRect(), k = r.width / W, hit = at((e.clientX - r.left) / k);
      tip.classList.toggle("on", !!hit);
      if (!hit) return;
      tip.innerHTML = hit[2];
      const half = tip.offsetWidth / 2 + 4;
      tip.style.left = Math.max(half, Math.min(host.clientWidth - half, hit[0] * k)) + "px";
      tip.style.top = Math.max(tip.offsetHeight * 1.2 + 4, hit[1] * k - 8) + "px";
    };
    host.style.touchAction = "pan-y";
    host.onpointermove = move; host.onpointerdown = move;
    host.onpointerleave = () => { at(-1); tip.classList.remove("on"); };
  }

  /* ---------------------------------------------------------------- a stock's sheet */
  let per = "a", sheet = null;
  function onSheet(s, done) {
    sheet = s.t;
    load(s.t, (d) => {
      done();
      if (sheet !== s.t || !d || !$("stk-fin")) return;
      paintFin(d);
      paintTrades(d, false);
    });
  }

  function paintFin(d) {
    const host = $("stk-fin"), has = ["a", "q"].filter((k) => d[k].length > 1);
    if (!host || !has.length) return;
    const p = has.includes(per) ? per : has[0], rows = d[p], back = p === "a" ? 1 : 4;
    const sets = [["fin.rev", 1], ["fin.net", 2], ["fin.fcf", 3]].filter((x) => rows.filter((r) => r[x[1]] != null).length > 1);
    host.innerHTML = `<div class="block-head"><h2>${esc(t("fin.title"))}</h2></div>${has.length > 1 ? `<div class="panel-bar"><div class="seg-tabs mini" id="fin-per">${has.map((k) => `<button type="button" class="${k === p ? "active" : ""}" aria-pressed="${k === p}" data-p="${k}">${esc(t("fin." + k))}</button>`).join("")}</div>` : ""}</div>
      <div class="fin-grid" data-n="${sets.length}">${sets.map(([k, i]) => {
        const n = rows.length - 1, g = growth(rows[n][i], n >= back ? rows[n - back][i] : null);
        return `<section><h3>${esc(t(k))}</h3><p><b>${cash(rows[n][i], d.cur)}</b> <span class="${cls(g)}">${g == null ? "" : pctS(g, 1)}</span></p><div class="chart-box" data-i="${i}"></div></section>`;
      }).join("")}</div>`;
    if ($("fin-per")) $("fin-per").onclick = (e) => { const b = e.target.closest("[data-p]"); if (b) { per = b.dataset.p; paintFin(d); } };
    host.querySelectorAll("[data-i]").forEach((box) => bars(box, rows, +box.dataset.i, back, d.cur, p));
  }

  function bars(host, rows, k, back, cur, p) {
    const C = A().chartInk(), W = Math.max(180, host.clientWidth || 260), H = 150, b = 20, v = rows.map((r) => r[k]).filter((x) => x != null);
    const hi = Math.max(0, ...v), lo = Math.min(0, ...v), bw = W / rows.length, Y = (x) => 6 + (hi - x) / (hi - lo || 1) * (H - b - 6);
    const name = (d) => (p === "a" ? d.slice(0, 4) : d.slice(0, 7));
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t("fin.title"))}">`;
    rows.forEach((r, i) => {
      if (r[k] != null) s += `<rect data-b="${i}" x="${(i * bw + bw * .14).toFixed(1)}" y="${Math.min(Y(0), Y(r[k])).toFixed(1)}" width="${(bw * .72).toFixed(1)}" height="${Math.max(1, Math.abs(Y(0) - Y(r[k]))).toFixed(1)}" fill="${C.alt}" opacity="${i === rows.length - 1 ? 1 : .45}"/>`;
    });
    s += `<line x1="0" x2="${W}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="${C.axis}" stroke-width=".8"/>` +
      `<text x="0" y="${H - 4}" font-size="11.5" fill="${C.axis}">${name(rows[0][0])}</text><text x="${W}" y="${H - 4}" font-size="11.5" fill="${C.axis}" text-anchor="end">${name(rows[rows.length - 1][0])}</text>`;
    host.innerHTML = s + `</svg><div class="tip"></div>`;
    hover(host, W, (x) => {
      const i = Math.floor(x / bw), r = rows[i];
      host.querySelectorAll("[data-b]").forEach((n) => { n.style.opacity = +n.dataset.b === i ? 1 : ""; });
      if (!r || r[k] == null) return null;
      const g = growth(r[k], i >= back ? rows[i - back][k] : null);
      return [i * bw + bw / 2, Y(Math.max(0, r[k])), `<b>${r[0]}</b><br>${cash(r[k], cur)}${g == null ? "" : " <b>" + pctS(g, 1) + "</b>"}`];
    });
  }

  /* what insiders bought and sold, month by month; sales planned long before are pale */
  function paintMonths(d) {
    const host = $("ins-months");
    if (!host || !d.b) return;
    const C = A().chartInk(), R = d.b, W = Math.max(260, host.clientWidth || 600), H = 190, b = 22, hi = Math.max(...R.map((r) => r[1])), lo = Math.max(...R.map((r) => r[3] + r[5]));
    const k = (H - b - 12) / (hi + lo || 1), zero = 6 + hi * k, bw = W / R.length, w = Math.min(44, bw * .62);
    const month = (m, full) => new Intl.DateTimeFormat(document.documentElement.lang, full ? { year: "numeric", month: "short", timeZone: "UTC" } : { month: "short", timeZone: "UTC" }).format(new Date(m + "-01T00:00:00Z"));
    const step = bw < 44 ? 2 : 1;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t("ins.trades"))}">`;
    R.forEach((r, i) => {
      const x = (i * bw + (bw - w) / 2).toFixed(1), bar = (y, v, c, o) => (v ? `<rect x="${x}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(1.5, v * k).toFixed(1)}" fill="${c}" opacity="${o}"/>` : "");
      s += `<g data-b="${i}">` + bar(Math.min(zero - 1.5, zero - r[1] * k), r[1], C.bull, 1) + bar(zero, r[3], C.bear, 1) + bar(zero + (r[3] ? Math.max(1.5, r[3] * k) : 0), r[5], C.bear, .38) + "</g>";
      if ((R.length - 1 - i) % step === 0) s += `<text x="${(i * bw + bw / 2).toFixed(1)}" y="${H - 4}" font-size="11.5" fill="${C.axis}" text-anchor="middle">${esc(month(r[0]))}</text>`;
    });
    host.innerHTML = s + `<line x1="0" x2="${W}" y1="${zero.toFixed(1)}" y2="${zero.toFixed(1)}" stroke="${C.axis}" stroke-width=".8"/></svg><div class="tip"></div>`;
    hover(host, W, (x) => {
      const i = Math.floor(x / bw), r = R[i];
      host.querySelectorAll("[data-b]").forEach((g) => { g.style.opacity = !r || x < 0 || +g.dataset.b === i ? "" : .45; });
      if (!r || !(r[2] + r[4] + r[6])) return null;
      const line = (key, v, n, c, plan) => (n ? `<tr><th>${esc(t(key))}${plan ? " · " + esc(t("ins.plan")) : ""}</th><td class="${c}">${cash(v)}</td><td>×${n}</td></tr>` : "");
      return [i * bw + bw / 2, zero - r[1] * k, `<b>${esc(month(r[0], true))}</b><table>${line("ins.bought", r[1], r[2], "up")}${line("ins.sold", r[3], r[4], "down")}${line("ins.sold", r[5], r[6], "down", 1)}</table>`];
    });
  }

  function paintTrades(d) {
    const host = $("stk-ins");
    if (!host || !d.i.length) return;
    host.innerHTML = `<div class="block-head"><h2>${esc(t("ins.trades"))}</h2></div>${d.b ? '<div class="chart-box" id="ins-months"></div>' : ""}<div class="table-wrap"><table class="data"><thead><tr><th>${esc(t("h.s.name"))}</th><th>${esc(t("ins.type"))}</th><th class="c-m">${esc(t("ins.shares"))}</th><th class="c-m">${esc(t("scr.col.price"))}</th><th>${esc(t("ins.value"))}</th><th>${esc(t("ins.date"))}</th></tr></thead><tbody>` +
      PG.cut("stk-ins", d.i, { size: 8, sig: d.i[0][2] + d.i[0][1] + d.i.length, paint: () => paintTrades(d) }).map((r) => `<tr><td class="g-name"><span class="who"><b>${esc(r[2])}</b><span class="muted">${esc(t("role." + r[3]))}</span></span></td><td class="${r[4] > 0 ? "up" : "down"}">${esc(t(r[4] > 0 ? "ins.bought" : "ins.sold"))}${r[8] ? ` <small>${esc(t("ins.plan"))}</small>` : ""}</td>
        <td class="c-m">${A().nf(r[5], 0)}</td><td class="c-m">${A().nf(r[6], 2)}</td><td>${cash(r[7])}</td><td class="muted day">${A().shortDay(r[1])}</td></tr>`).join("") + "</tbody></table></div>" + PG.bar("stk-ins");
    paintMonths(d);
  }

  /* ---------------------------------------------------------------- the comparison tool */
  function compare(host, list) {
    const got = {};
    let left = list.length;
    host.innerHTML = "";
    list.forEach((tk) => load(tk, (d) => {
      got[tk] = d;
      if (--left || !document.contains(host)) return;
      const rows = list.filter((x) => got[x] && got[x].a.length);
      if (!rows.length) return;
      host.innerHTML = `<div class="block-head"><h2>${esc(t("fin.title"))}</h2></div><div class="table-wrap"><table class="data"><thead><tr><th>${esc(t("scr.col.stock"))}</th><th class="c-m">${esc(t("fin.year"))}</th><th>${esc(t("fin.rev"))}</th><th>${esc(t("fin.grow"))}</th><th class="c-m">${esc(t("fin.five"))}</th><th>${esc(t("fin.margin"))}</th><th class="c-m">${esc(t("fin.fcf"))}</th></tr></thead><tbody>` +
        rows.map((x) => {
          const a = got[x].a, n = a[a.length - 1], b = a[a.length - 2], f = a[a.length - 6], g = growth(n[1], b && b[1]), five = f && f[1] > 0 && n[1] > 0 ? (Math.pow(n[1] / f[1], .2) - 1) * 100 : null, m = n[1] > 0 && n[2] != null ? n[2] / n[1] * 100 : null;
          return `<tr class="clickable" tabindex="0" data-t="${esc(x)}"><td class="g-name"><span class="who">${A().logo(x)}<b>${esc(x)}</b></span></td><td class="c-m muted">${n[0].slice(0, 7)}</td><td>${cash(n[1], got[x].cur)}</td><td class="${cls(g)}">${pctS(g, 1)}</td><td class="c-m ${cls(five)}">${pctS(five, 1)}</td><td>${m == null ? "—" : A().nf(m, 1) + "%"}</td><td class="c-m">${cash(n[3], got[x].cur)}</td></tr>`;
        }).join("") + "</tbody></table></div>";
      host.querySelectorAll("[data-t]").forEach((tr) => tr.addEventListener("click", () => A().open(tr.dataset.t)));
    }));
  }

  let rz = null;
  window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => {
    if (window.DIPGOD_INSIDERS && $("ins-share") && !$("view-insiders").hidden) paintShare();
    const d = sheet && (window.DIPGOD_CO || {})[sheet];
    if (d && $("stk-fin")) { paintFin(d); paintMonths(d); }
  }, 120); });
  window.DIPGOD_COMPANY = { render: render, onSheet: onSheet, compare: compare, cash: cash };
})();
