/* Landing page: live numbers. The menu is in site.js; the text is in the HTML. */
(function () {
  "use strict";
  var CAT = window.DIPGOD_CATALOG || {};
  var SEC = window.DIPGOD_SECTORS || {};
  var GLO = window.DIPGOD_GLOBAL || {};
  var CRY = window.DIPGOD_CRYPTO || {};
  var STATS = window.DIPGOD_STATS || {};
  var LAND = window.DIPGOD_LANDING || {};
  var Site = window.Site;

  var $ = function (id) { return document.getElementById(id); };
  /* helpers shared with the feature pages: modules.js */
  var M = window.DIPGOD_MODULES, esc = M.esc, signed = M.signed, logo = M.logo, longDay = M.longDay, line = M.line, dir = M.dir, toneOf = M.toneOf, money = M.money, root = M.root, Z = window.DIPGOD_ZONES;

  /* names and labels in the page's language: data/words/<language>.js, written by pipeline/localize.py */
  var lang = document.documentElement.lang, WORDS = window.DIPGOD_LABELS || { t: {}, names: {}, cats: {}, subs: {}, sectors: {} };
  var num = window.DIPGOD_NUM;
  var t = function (key) { return WORDS.t[key] || key; };

  function indName(i) {
    return WORDS.names[i.id] || i.name;
  }

  function count(k) { return STATS[k] == null ? "—" : num(STATS[k].toLocaleString("en-US")); }

  // counts in the HTML are placeholders; the pipeline's figures replace them
  function applyStats() {
    document.querySelectorAll("[data-stat]").forEach(function (el) {
      var v = STATS[el.getAttribute("data-stat")];
      if (typeof v === "number") el.textContent = num(v.toLocaleString("en-US"));
    });
  }

  function paint() {
    applyStats();
    // these two headings carry a count; pages in other languages are built with it
    ["wt.h", "mac.h"].forEach(function (k) {
      var el = document.querySelector('[data-l="' + k + '"]');
      if (el) el.textContent = t(k).replace("{n}", count("instruments")).replace("{i}", count("indicators"));
    });
    mail();
    macro();
    previews();
  }

  /* ------------------------------------------------------------------ alerts */
  function mail() {
    var rows = LAND.mail || [];
    if (!rows.length) return;
    $("pvMail").innerHTML = '<div class="ml-letter"><div class="ml-h"><svg class="mark" viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M0 0h40v40H0z" fill="var(--ink)"/><path d="M7 11l11 17" stroke="var(--bg)" stroke-width="4.4"/><path d="M16.2 30L33 10" stroke="#00c104" stroke-width="4.4"/></svg><strong>' + esc(t("em.new")) + "</strong></div>" +
      rows.map(function (r) {
        return '<div class="ml-r">' + logo(r.t) + "<span><strong>" + esc(r.t) + "</strong><small>" + esc(r.n) + '</small></span><em class="' + (r.k[0] === "low" ? "up" : "down") + '">' + esc(t("scr.sig." + r.k[0])) + "</em></div>";
      }).join("") + '<b class="ml-n">' + rows.length + '</b></div><svg class="ml-env" viewBox="0 0 400 170" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0L200 96L400 0V170H0Z"/><path class="fold" d="M0 170L162 78M400 170L238 78"/></svg>';
  }

  /* ------------------------------------------------------------------ previews */
  /* every card shows the page it opens, drawn from the same day's data */
  function heat(v) {
    if (v == null || Math.abs(v) < 0.05) return "transparent";
    return "color-mix(in srgb, var(--" + (v >= 0 ? "bull" : "bear") + "-fill) " + Math.round(Math.min(62, Math.abs(v) / 12 * 54 + 7)) + "%, transparent)";
  }

  function byId(id) { return (CAT.indicators || []).filter(function (x) { return x.id === id; })[0]; }
  function value(i) {
    var dec = i.dec == null ? 2 : i.dec;
    return num(i.latest.value.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec })) + (i.unit === "%" ? "%" : "");
  }
  function delta(i, k) {
    var v = i.latest[k], unit = i.chg === "pct" ? "%" : i.unit === "%" ? "pp" : "";
    return '<b class="' + toneOf(v) + '">' + signed(v, i.chg === "pct" || i.dec == null ? 2 : i.dec) + unit + "</b>";
  }
  function sector(name) {
    return WORDS.sectors[name] || name;
  }

  /* rows of label, bar and figure; a signed scale grows both ways from the middle */
  function bars(rows, max, both) {
    return '<div class="bars' + (both ? " both" : "") + '">' + rows.map(function (r) {
      var w = Math.min(100, Math.abs(r.v) / max * 100) / (both ? 2 : 1);
      return "<span>" + esc(r.n) + '</span><i><u style="width:' + w.toFixed(1) + "%;" +
        (both ? (r.v < 0 ? "inset-inline-end" : "inset-inline-start") + ":50%;" : "") + "background:" + r.c + '"></u></i><b>' + r.t + "</b>";
    }).join("") + "</div>";
  }

  /* twelve indicators, each opening its own page, then every category with its count */
  function figure(i) {
    var v = i.latest.value, k = i.unit === "千人" || i.unit === "千套" ? 1000 : 1, usd = /美元$/.test(i.unit || ""), dec = k > 1 ? 0 : i.dec == null ? 2 : i.dec;
    return (usd ? "$" : "") + num((v * k).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec })) + (i.unit === "%" ? "%" : i.unit === "十亿美元" ? "B" : i.unit === "万亿美元" ? "T" : "");
  }
  function macro() {
    document.querySelectorAll("[data-ind]").forEach(function (a) {
      var i = byId(a.dataset.ind);
      if (!i) { a.hidden = true; return; }
      a.innerHTML = "<span>" + esc(indName(i)) + "</span><strong>" + figure(i) + "</strong>" + line(i.spark, 200, 44, i.chg === "pct" ? dir(i.spark) : "", Z.of(i.id));
    });
    $("macCats").innerHTML = (CAT.categories || []).map(function (c) {
      var n = CAT.indicators.filter(function (i) { return i.cat === c.id; }).length;
      return '<a href="' + (lang === "en" ? "indicators/index.html#" + c.id : root + "../app.html#/indicators") + '">' + esc(WORDS.cats[c.id] || c.id) + "<b>" + n + "</b></a>";
    }).join("");
  }

  /* the 0 to 100 score and what it is made of */
  function score() {
    var c = CAT.composite;
    if (!c) return;
    var col = function (v) { return "var(--z" + (v <= 20 ? 0 : v <= 40 ? 1 : v < 60 ? 2 : v < 80 ? 3 : 4) + ")"; };
    $("pvScore").innerHTML = '<div class="pv-h"><strong>' + longDay(c.as_of) + '</strong><b style="color:' + col(c.score) + '">' + Math.round(c.score) + "</b></div>" +
      line(c.series.slice(-120), 300, 90, "", Z.of("composite")) +
      bars(["trend", "vol", "sentiment", "macro", "liquidity"].filter(function (k) { return c.subs[k]; }).map(function (k) {
        return { n: WORDS.subs[k], v: c.subs[k].score, c: col(c.subs[k].score), t: Math.round(c.subs[k].score) };
      }), 100);
  }

  function previews() {
    if (LAND.filer) {
      $("pvHoldings").innerHTML = '<div class="pv-h"><strong>' + esc(LAND.filer.name) + "</strong><small>" + LAND.filer.quarter + "</small></div>" +
        bars(LAND.filer.top.map(function (p) { return { n: p.t, v: p.w, c: "var(--alt)", t: num(p.w.toFixed(1)) + "%" }; }), LAND.filer.top[0].w);
      falls();
    }

    score();

    var secs = (SEC.sectors || []).filter(function (x) { return x.rel && x.rel.m3 != null; }).sort(function (a, b) { return b.rel.m3 - a.rel.m3; });
    $("pvSectors").innerHTML = '<div class="pv-h"><strong>' + esc(t("sectors.vs")) + "</strong></div>" + bars(secs.map(function (x) {
      return { n: sector(x.name), v: x.rel.m3, c: x.rel.m3 < 0 ? "var(--bear-fill)" : "var(--bull-fill)", t: signed(x.rel.m3, 1) + "%" };
    }), Math.max.apply(null, secs.map(function (x) { return Math.abs(x.rel.m3); })), true);

    var cols = [["d", "1D"], ["w", "1W"], ["m", "1M"], ["m3", "3M"]];
    $("pvGlobal").innerHTML = '<table class="pv-heat"><thead><tr><th></th>' + cols.map(function (c) { return "<th>" + c[1] + "</th>"; }).join("") + "</tr></thead><tbody>" +
      (GLO.markets || []).slice().sort(function (a, b) { return b.ret.m - a.ret.m; }).slice(0, 10).map(function (m) {
        return '<tr><td><img class="flag" src="' + root + 'flags/' + m.id + '.svg" alt="" width="15" height="10" loading="lazy">' + esc(m.index) + "</td>" + cols.map(function (c) {
          return '<td style="background:' + heat(m.ret[c[0]]) + '">' + signed(m.ret[c[0]], 1) + "</td>";
        }).join("") + "</tr>";
      }).join("") + "</tbody></table>";

    crypto();
    if (LAND.pattern) pattern();
    if (LAND.insiders) insiders();
    if (LAND.fin) fin();
  }

  var cash = function (v) { return "$" + num(v >= 1e9 ? (v / 1e9).toFixed(1) + "B" : (v / 1e6).toFixed(v >= 1e8 ? 0 : 1) + "M"); };
  var head = function (r, right) { return '<div class="pv-s">' + logo(r.t) + "<span><strong>" + esc(r.t) + "</strong><small>" + esc(r.n) + "</small></span>" + right + "</div>"; };

  /* the shape, its breakout, and the two targets and the failure price to its right */
  function pattern() {
    var p = LAND.pattern, up = p.goal > p.fail, all = p.c.concat(p.goal, p.fail), W = 300, H = 190, n = p.c.length - 1;
    var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), edge = 236, cut = p.x[p.x.length - 1];
    var X = function (k) { return (k / n * edge).toFixed(1); }, Y = function (v) { return (6 + (hi - v) / (hi - lo) * (H - 12)).toFixed(1); };
    var path = function (v) { return v.map(function (q, k) { return (k ? "L" : "M") + X(q[0]) + "," + Y(q[1]); }).join(""); };
    var aim = function (v, name, cls) { return '<span class="' + cls + '" style="top:' + (Y(v) / H * 100).toFixed(1) + '%">' + esc(name) + "<b>" + money(v) + "</b></span>"; };
    $("pvPatterns").innerHTML = head(p, '<em class="sig-tag ' + (up ? "up" : "down") + '">' + esc(t("pat." + p.k)) + "</em>") +
      '<div class="pv-aim"><svg class="pv-svg tall" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      [p.goal, p.goal1, p.fail].map(function (v) { return '<line x1="' + X(cut) + '" x2="' + W + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/>'; }).join("") +
      '<path class="px" d="' + path(p.c.map(function (v, k) { return [k, v]; })) + '"/><path class="shape" d="' + path(p.x.map(function (k, i) { return [k, p.y[i]]; })) + '"/></svg>' +
      aim(p.goal, t("pat.goal") + " 2", up ? "up" : "down") + aim(p.goal1, t("pat.goal") + " 1", up ? "up" : "down") + aim(p.fail, t("pat.fail"), "") + "</div>";
  }

  function insiders() {
    $("pvInsiders").innerHTML = '<div class="pv-h"><strong>' + esc(t("ins.big")) + "</strong></div>" + LAND.insiders.map(function (r) {
      return '<div class="pv-s">' + logo(r[0]) + "<span><strong>" + esc(r[0]) + "</strong><small>" + esc(r[1]) + " · " + esc(t("role." + r[2])) + "</small></span><b>" + cash(r[3]) + "</b></div>";
    }).join("");
  }

  function fin() {
    var f = LAND.fin, max = Math.max.apply(null, f.rows.map(function (r) { return r[1]; })), last = f.rows[f.rows.length - 1];
    var keys = [["fin.rev", 1], ["fin.net", 2], ["fin.fcf", 3]];
    $("pvFin").innerHTML = head(f, "<small>" + last[0] + "</small>") + '<div class="pv-cols">' + f.rows.map(function (r) {
      return "<div><span>" + keys.map(function (k) { return '<i class="c' + k[1] + '" style="height:' + Math.max(1, r[k[1]] / max * 100).toFixed(1) + '%"></i>'; }).join("") + "</span><small>" + r[0] + "</small></div>";
    }).join("") + '</div><div class="pv-key">' + keys.map(function (k) { return '<span><i class="c' + k[1] + '"></i>' + esc(t(k[0])) + "<b>" + cash(last[k[1]]) + "</b></span>"; }).join("") + "</div>";
  }

  /* the last 60 readings, coloured by the index's own five zones */
  function crypto() {
    var pts = (CRY.fng_series || []).slice(-60), btc = byId("btc");
    if (!pts.length || !CRY.latest) return;
    var zone = function (v) { return v < 25 ? 0 : v < 45 ? 1 : v <= 55 ? 2 : v <= 75 ? 3 : 4; };
    var W = 300, H = 150, w = W / pts.length;
    $("pvCrypto").innerHTML = '<div class="pv-h"><strong>' + esc(t("crypto.fng")) + '</strong><b style="color:var(--z' + zone(CRY.latest.value) + ')">' + CRY.latest.value + "</b></div>" +
      '<svg class="pv-svg" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" aria-hidden="true">' + pts.map(function (p, k) {
        var h = Math.max(2, p[1] / 100 * H);
        return '<rect x="' + (k * w).toFixed(1) + '" y="' + (H - h).toFixed(1) + '" width="' + (w * .72).toFixed(1) + '" height="' + h.toFixed(1) + '" fill="var(--z' + zone(p[1]) + ')"/>';
      }).join("") + '</svg><div class="pv-x"><span>' + longDay(pts[0][0]) + "</span><span>" + longDay(pts[pts.length - 1][0]) + "</span></div>" +
      (btc ? '<div class="lp-row"><span>' + esc(indName(btc)) + "</span><strong>$" + value(btc) + "</strong>" + delta(btc, "chg_1m") + "</div>" : "");
  }

  /* the present fall over the last eight, by trading days since the peak */
  function falls() {
    var W = 300, H = 190, now = LAND.falls.now;
    var X = function (d) { return d / 120 * W; }, Y = function (v) { return 4 + Math.min(40, -v) / 40 * (H - 8); };
    var path = function (v) { return v.map(function (q, k) { return (k ? "L" : "M") + X(q[0]).toFixed(1) + "," + Y(q[1]).toFixed(1); }).join(""); };
    var s = '<svg class="pv-svg tall" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" aria-hidden="true">';
    [0, 10, 20, 30, 40].forEach(function (v) { s += '<line x1="0" x2="' + W + '" y1="' + Y(-v) + '" y2="' + Y(-v) + '"/>'; });
    LAND.falls.past.forEach(function (p) { s += '<path class="old" d="' + path(p) + '"/>'; });
    s += '<path class="now" d="' + path(now) + '"/></svg>';
    $("pvResearch").innerHTML = '<div class="pv-h"><strong>S&amp;P 500</strong><b class="down">' + (now.length ? signed(now[now.length - 1][1], 1) + "%" : "") + "</b></div>" + s +
      '<div class="pv-x"><span>0</span><span>' + t("u.d").replace("{n}", 60) + "</span><span>" + t("u.d").replace("{n}", 120) + '</span></div>';
  }

  /* ------------------------------------------------------------------ boot */
  Site.start(paint);
  /* the way back up appears once the first screen is out of view */
  new IntersectionObserver(function (e) { $("toTop").classList.toggle("on", !e[e.length - 1].isIntersecting); }).observe(document.querySelector(".lp-hero"));
  $("toTop").addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    document.querySelector(".lp-brand").focus({ preventScroll: true });
  });
})();
