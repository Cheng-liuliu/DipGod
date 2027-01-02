/* Modules that any page outside the workspace can show; an element asks for one by data-mod:
     calls  past stretches of a few stocks with every signal on the chart, one after another (data/landing.js, zones.js)
     wins   twelve past signals that take turns (data/wins.js)
     wall   a wall of company logos with a scan passing over it (data/landing.js)
   Load it after site.js and find.js; site.js paints it with the rest of the page. */
(function () {
  "use strict";
  var LAND = window.DIPGOD_LANDING || {}, Z = window.DIPGOD_ZONES;
  var root = new URL(".", document.currentScript.src).href, app = new URL("../app.html", root).href;
  var lang = document.documentElement.lang, num = window.DIPGOD_NUM;
  var esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };
  var signed = function (v, d) {
    return v == null ? "—" : "\u200e" + (v > 0 ? "+" : "") + num(v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }));
  };

  /* a company's logo over the first letter, which stays when there is no image */
  var logo = function (x) {
    return '<i class="logo" aria-hidden="true">' + esc(x.charAt(0)) + '<img src="' + root + 'logos/' + encodeURIComponent(x) + '.webp" alt="" loading="lazy" onerror="this.remove()"></i>';
  };

  function longDay(d) {
    return new Intl.DateTimeFormat(lang, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
  }

  var toneOf = function (v) { return v > 0 ? "up" : v < 0 ? "down" : ""; };
  var vals = function (pts) { return (pts || []).map(function (p) { return Array.isArray(p) ? p[1] : p; }); };

  var dir = function (pts) { var v = vals(pts); return v[v.length - 1] >= v[0] ? "up" : "down"; };
  function line(pts, w, h, cls, zs) {
    var v = vals(pts), lo = Math.min.apply(null, v), hi = Math.max.apply(null, v);
    if (v.length < 2) return "";
    var Y = function (y) { return h - 1.5 - (y - lo) / (hi - lo || 1) * (h - 3); };
    var d = v.map(function (y, k) { return (k ? "L" : "M") + (k / (v.length - 1) * w).toFixed(1) + "," + Y(y).toFixed(1); }).join("");
    var z = Z.paint(zs || [], { d: d, Y: Y, x0: 0, x1: w, top: 0, bottom: h, spark: true });
    return '<svg class="sp ' + (cls || "") + '" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="none" aria-hidden="true">' + z.under +
      (cls ? '<path class="ar" d="' + d + "L" + w + "," + h + "L0," + h + 'Z"/>' : "") + '<path class="sl" d="' + d + '"/>' + z.over + "</svg>";
  }

  /* ------------------------------------------------------------------ charts */
  /* `o`: d dates, v values, h height, zones, marks [[index, side]],
     lo/hi fixed scale, tone "up" or "down", fmt. Redrawn when the width changes. */
  var drawn = [];
  var fades = 0;
  function plot(host, o) {
    var W = Math.max(240, host.clientWidth), H = o.h, T = 14, B = 24, R = 58, n = o.v.length;
    drawn = drawn.filter(function (x) { return x.host !== host; }).concat({ host: host, o: o, w: host.clientWidth });
    var zs = o.zones || [], all = o.v;
    var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), pad = (hi - lo) * Math.max(.08, (o.marks || []).length ? Z.ROOM / Math.max(80, H - T - B - Z.ROOM * 2) : 0) || 1, r = Z.reach(zs, lo - pad, hi + pad);
    lo = o.lo == null ? r[0] : o.lo; hi = o.hi == null ? r[1] : o.hi;
    var ms = o.d.map(function (x) { return Date.parse(x + "T00:00:00Z"); }), t0 = ms[0], t1 = ms[n - 1];
    var X = function (k) { return (ms[k] - t0) / (t1 - t0) * (W - R); }, Y = function (v) { return T + (hi - v) / (hi - lo) * (H - T - B); };
    var path = function (v) { var on = false; return v.map(function (y, k) { if (y == null) { on = false; return ""; } var s = (on ? "L" : "M") + X(k).toFixed(1) + "," + Y(y).toFixed(1); on = true; return s; }).join(""); };
    // a stock's line goes without its burrs, as on its own chart; the figures stay real
    var dv = o.marks ? Z.soften(o.v, n / (W - R)) : o.v;
    var d = o.marks ? Z.curve(dv.map(function (v, k) { return [X(k), Y(v)]; }), 0, n - 1) : path(o.v), f = o.fmt || function (v) { return v.toFixed(0); }, box = { d: d, Y: Y, x0: 0, x1: W - R, top: T, bottom: H - B, loc: lang, fmt: num };
    var zp = Z.paint(zs, box), last = o.v[n - 1], z = Z.hit(zs, last), ink = z ? "var(--" + z.tone + ")" : o.tone ? "var(--" + (o.tone === "up" ? "bull" : "bear") + ")" : "var(--plot)";
    var stroke = o.tone ? "var(--" + (o.tone === "up" ? "bull" : "bear") + "-fill)" : "var(--plot)";
    var s = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(o.name) + '">' + zp.under;
    for (var i = 0; i < 5; i++) {
      var v = lo + (hi - lo) * (i + .5) / 5, y = Y(v);
      if (o.lo != null) { v = lo + (hi - lo) * i / 4; y = Y(v); }
      s += '<line class="rule" x1="0" x2="' + (W - R) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '"/>';
      if (Math.abs(y - Y(last)) > 15) s += '<text x="' + (W - R + 8) + '" y="' + (y + 4).toFixed(1) + '">' + f(v) + "</text>";
    }
    var years = (t1 - t0) / 31557600000, seen = {};
    if (years > 4) {
      var step = [1, 2, 5, 10, 20].filter(function (q) { return years / q <= W / 90; })[0] || 20;
      for (var yr = Math.ceil(new Date(t0).getUTCFullYear() / step) * step; yr <= new Date(t1).getUTCFullYear(); yr += step) {
        var x = (Date.UTC(yr, 0, 1) - t0) / (t1 - t0) * (W - R);
        if (x > 14 && x < W - R - 14) s += '<text x="' + x.toFixed(1) + '" y="' + (H - 5) + '" text-anchor="middle">' + yr + "</text>";
      }
    } else {
      var mf = new Intl.DateTimeFormat(lang, { month: "short", timeZone: "UTC" }), yf = new Intl.DateTimeFormat(lang, { month: "short", year: "numeric", timeZone: "UTC" }), gap = [W < 520 ? 4 : 3, 6, 12].filter(function (q) { return years * 12 / q <= (W - R) / (W < 520 ? 62 : 50); })[0] || 12, shown = 0;
      o.d.forEach(function (x, k) {
        var key = x.slice(0, 7);
        if (seen[key]) return;
        seen[key] = 1;
        if (k && (+x.slice(5, 7) - 1) % gap === 0 && X(k) > 26 && X(k) < W - R - 26) s += '<text x="' + X(k).toFixed(1) + '" y="' + (H - 5) + '" text-anchor="middle">' + (x.slice(5, 7) === "01" || !shown++ ? yf : mf).format(ms[k]) + "</text>";
      });
    }
    if (!zs.length) {
      var fd = "pf" + (++fades);
      s += '<linearGradient id="' + fd + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + stroke + '" stop-opacity=".24"/><stop offset="1" stop-color="' + stroke + '" stop-opacity="0"/></linearGradient>' +
        '<path d="' + d + "L" + (W - R) + "," + (H - B) + "L0," + (H - B) + 'Z" fill="url(#' + fd + ')"/>';
    }
    s += '<path class="ln' + (o.marks ? " thin" : "") + '" pathLength="1" d="' + d + '" stroke="' + stroke + '"/>' + zp.over + Z.labels(zs, box);
    if ((o.marks || []).length) s += Z.pins(o.marks.map(function (m) { return { x: X(m[0]), y: Y(dv[m[0]]), side: m[1] }; }), box);
    s += '<circle cx="' + (W - R) + '" cy="' + Y(last).toFixed(1) + '" r="4" fill="' + ink + '"/>' + tag(Y(last), f(last), ink) + '<g class="hv"></g></svg>';
    host.innerHTML = s;
    function tag(y, txt, c) {
      return '<rect x="' + (W - R + 4) + '" y="' + (y - 10).toFixed(1) + '" width="' + (R - 4) + '" height="20" rx="2" fill="' + c + '"/><text class="tg" x="' + (W - R / 2 + 2) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="middle">' + txt + "</text>";
    }
    var g = host.querySelector(".hv");
    host.onpointermove = function (e) {
      var px = e.clientX - host.getBoundingClientRect().left, want = t0 + px / (W - R) * (t1 - t0), a = 0, b = n - 1;
      if (px > W - R) { g.innerHTML = ""; return; }
      while (a < b) { var mid = (a + b) >> 1; if (ms[mid] < want) a = mid + 1; else b = mid; }
      var y = Y(dv[a]), q = Z.hit(zs, o.v[a]), c = q ? "var(--" + q.tone + ")" : "var(--plot)", dx = Math.max(38, Math.min(W - R - 38, X(a)));
      g.innerHTML = '<line x1="' + X(a) + '" x2="' + X(a) + '" y1="' + T + '" y2="' + (H - B) + '"/><circle cx="' + X(a) + '" cy="' + y + '" r="4" fill="' + c + '"/>' + tag(y, f(o.v[a]), c) +
        '<rect x="' + (dx - 38) + '" y="' + (H - 19) + '" width="76" height="19" rx="2" fill="var(--plot)"/><text class="tg" x="' + dx + '" y="' + (H - 5) + '" text-anchor="middle">' + o.d[a] + "</text>";
    };
    host.onpointerleave = function () { g.innerHTML = ""; };
  }
  var tall = function (a, b) { return window.matchMedia("(max-width: 760px)").matches ? b : a; };
  var money = function (v) { return num(v.toLocaleString("en-US", v >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 })); };

  /* ------------------------------------------------------------------ signals */
  var at = null;
  /* Past stretches with every signal that fell in them; the figure is the move between two signals.
     The rows take turns: a bar runs along the row on show, and the next one follows when it is full
     (landing.css). It waits under the pointer, under the keyboard and out of sight. */
  function signals(box) {
    var $ = function (c) { return box.querySelector(c); };
    var rows = LAND.examples || [], r = rows.filter(function (x) { return x.t === at; })[0] || rows[0], list = $(".lw-list");
    if (!r) return;
    if (!box.find) {
      seen($(".lw-main"), function (on) { box.classList.toggle("on", on); });
      list.addEventListener("animationend", function (e) { if (e.animationName === "lw-turn") { var b = e.target.nextElementSibling || list.firstElementChild; show(b.dataset.t); } });
      box.find = window.DIPGOD_FIND(box.querySelector(".tl-find"), LAND.as_of, function (t) { location.href = app + "#/overview?s=" + encodeURIComponent(t); });
    }
    var move = function (x) { return '<b class="' + toneOf(x.move) + '">' + signed(x.move, 0) + "%</b>"; };
    var daysOf = function (x) { var day = Date.parse(x.d0); return [x.d0].concat(x.gaps.split("").map(function (g) { day += g * 864e5; return new Date(day).toISOString().slice(0, 10); })); };
    // the small line covers the same days as the figure beside it
    var leg = function (x) { var d = daysOf(x), a = d.indexOf(x.from), b = d.indexOf(x.to), step = Math.max(1, Math.round((b - a) / 40)); return x.c.slice(a, b + 1).filter(function (v, k) { return (b - a - k) % step === 0; }); };
    list.innerHTML = rows.map(function (x) {
      return '<button type="button" data-t="' + esc(x.t) + '" aria-pressed="' + (x === r) + '">' + logo(x.t) + "<span><strong>" + esc(x.t) + "</strong><small>" + esc(x.n) + "</small></span>" +
        line(leg(x), 90, 26, x.move > 0 ? "up" : "down") + "<span>" + move(x) + "</span></button>";
    }).join("");
    list.querySelectorAll("button").forEach(function (b) { b.onclick = function () { show(b.dataset.t); }; });
    show(r.t);
    function show(t) {
      at = t;
      r = rows.filter(function (x) { return x.t === t; })[0];
      list.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.t === t); });
      $(".lw-head").innerHTML = logo(r.t) + "<strong>" + esc(r.t) + "</strong><span>" + esc(r.n) + "</span><small>" + longDay(r.from) + " → " + longDay(r.to) + "</small>" + move(r);
      plot($(".plot"), { name: r.t, d: daysOf(r), v: r.c, marks: r.m, h: tall(400, 240), fmt: money });
    }
  }

  /* ------------------------------------------------------------------ results */
  /* twelve past signals; every so often one card shrinks away and another company grows in */
  var WINS = window.DIPGOD_WINS || [], wall = null, calm = window.matchMedia("(prefers-reduced-motion: reduce)"), shown = [], hold = false;
  /* the price around one signal: grey before it, in colour from the signal to the opposite one, with both marked */
  var LEAD = 10, LEG = 40, SPAN = 54;          // as in build_landing.py
  function trace(r) {
    var v = r[5] || [], up = r[2] > 0;
    if (v.length <= LEAD + LEG) return "";
    var path = function (a, b) { return v.slice(a, b + 1).map(function (y, k) { return (k ? "L" : "M") + (a + k) + "," + (99 - y); }).join(""); };
    var leg = path(LEAD, LEAD + LEG), id = "wt" + (++fades), ink = "var(--" + (up ? "bull" : "bear") + "-fill)";
    var pin = function (k, buy) { return '<i class="' + (buy ? "b" : "s") + '" style="left:' + (k / SPAN * 100).toFixed(1) + "%;top:" + ((99 - v[k]) / 99 * 100).toFixed(1) + '%"><em>' + (buy ? "B" : "S") + "</em></i>"; };
    return '<svg viewBox="0 0 ' + SPAN + ' 99" preserveAspectRatio="none"><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + ink + '" stop-opacity=".3"/><stop offset="1" stop-color="' + ink + '" stop-opacity="0"/></linearGradient>' +
      '<path d="' + leg + "V99H" + LEAD + 'Z" fill="url(#' + id + ')"/><path class="q" d="' + path(0, LEAD) + path(LEAD + LEG, SPAN) + '"/><path class="l" d="' + leg + '"/></svg>' + pin(LEAD, r[1] === "buy") + pin(LEAD + LEG, r[1] !== "buy");
  }
  function tile(r) {
    var up = r[2] > 0;
    return '<a class="win ' + (up ? "up" : "down") + '" href="' + app + '#/overview?s=' + encodeURIComponent(r[0]) + '" title="' + longDay(r[3]) + " → " + longDay(r[4]) + '"><div><span>' + logo(r[0]) + "<strong>" + esc(r[0]) +
      "</strong></span><b>" + (up ? "+" : "−") + num(Math.abs(r[2])) + "%</b><small>" + esc(T("after " + r[1] + " signal")) + '</small><div class="win-c" aria-hidden="true">' + trace(r) + "</div></div></a>";
  }
  function results(box) {
    wall = box;
    if (WINS.length < 12) { box.closest("section").hidden = true; return; }
    if (!shown.length) {
      shown = WINS.slice(0, 12);
      seen(box, function (on) { box.live = on; });
      ["pointerenter", "focusin"].forEach(function (e) { box.addEventListener(e, function () { hold = true; }); });
      ["pointerleave", "focusout"].forEach(function (e) { box.addEventListener(e, function () { hold = false; }); });
      setInterval(swap, 2000);
    }
    box.innerHTML = shown.map(tile).join("");
  }
  function swap() {
    var box = wall, rest = WINS.filter(function (r) { return shown.indexOf(r) < 0; });
    if (!box.live || hold || calm.matches || document.hidden || !rest.length) return;
    var next = rest[Math.floor(Math.random() * rest.length)], old = box.children, k;
    do { k = Math.floor(Math.random() * 12); } while (k === swap.last);
    swap.last = k;
    var img = new Image(), put = function () {
      if (hold || shown.indexOf(next) >= 0) return;
      shown[k] = next;
      old[k].classList.add("out");
      setTimeout(function () { old[k].outerHTML = tile(shown[k]); old[k].classList.add("in"); }, 220);
    };
    img.onload = img.onerror = put;          // the new logo is there when the tile changes
    img.src = root + "logos/" + encodeURIComponent(next[0]) + ".webp";
  }
  function seen(el, fn) { new IntersectionObserver(function (e) { fn(e[e.length - 1].isIntersecting); }).observe(el); }

  /* ------------------------------------------------------------------ watch */
  /* a wall of company logos that runs off every edge, the largest in the middle; a scan passes over it */
  function watch(box) {
    var cols0 = 0;
    function draw() {
      var css = getComputedStyle(box), cols = +css.getPropertyValue("--cols"), rows = +css.getPropertyValue("--rows");
      if (cols === cols0) return;
      cols0 = cols;
      var cells = [];
      for (var k = 0; k < cols * rows; k++) {
        // equal steps out from the centre: the wall is wider than high, so a column counts for less than a row
        var x = (k % cols - (cols - 1) / 2) / (cols / 2), y = (Math.floor(k / cols) - (rows - 1) / 2) / (rows / 2);
        cells.push([x * x + y * y, k]);
      }
      var put = [];
      cells.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).forEach(function (c, n) { put[c[1]] = (LAND.wall || [])[n]; });
      box.innerHTML = put.map(function (t, k) { return '<span style="--c:' + k % cols + '">' + (t ? logo(t) : "") + "</span>"; }).join("");
    }
    if (box.firstChild) return;
    draw();
    addEventListener("resize", draw);
    seen(box, function (on) { box.classList.toggle("on", on); });
  }

  var KINDS = { calls: signals, wins: results, wall: watch };
  window.DIPGOD_MODULES = {
    root: root, esc: esc, signed: signed, logo: logo, longDay: longDay, line: line, dir: dir, toneOf: toneOf, money: money,
    paint: function () {
      document.querySelectorAll("[data-mod]").forEach(function (el) { KINDS[el.dataset.mod](el); });
    }
  };

  var rz = 0;
  window.addEventListener("resize", function () {
    clearTimeout(rz);
    rz = setTimeout(function () { drawn.slice().forEach(function (x) { if (x.host.clientWidth !== x.w) { x.o.h = tall(400, 240); plot(x.host, x.o); } }); }, 140);
  });
})();
