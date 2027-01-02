/* Too-high and too-low zones for a series, shared by the workspace and the
   landing page: the levels, their names, and the paint that lights up the part
   of a line inside them. One rule for every gauge: above the upper level is
   red, below the lower level is blue. */
(function () {
  "use strict";
  /* id: [high level, its name, low level, its name] */
  var FIXED = {
    composite: [80, "z4", 20, "z0"],
    rsi: [70, "hot", 30, "cold"], spx_rsi: [70, "hot", 30, "cold"], spx_ma200_dev: [10, "hot", -10, "cold"], spx_dd: [null, null, -20, "bearm"],
    vix: [25, "stress", 15, "calm"], vix_pctl: [80, "stress", 20, "calm"], vix_term: [1, "stress", null, null], move: [120, "stress", null, null], skew: [140, "stress", null, null],
    breadth_200: [70, "hot", 30, "cold"], breadth_50: [80, "hot", 20, "cold"],
    cot_es_z: [2, "long", -2, "short"],
    t10y2y: [null, null, 0, "inv"], t10y3m: [null, null, 0, "inv"],
    recession_prob: [30, "rec", null, null], sahm: [.5, "rec", null, null], cfnai: [null, null, -.35, "rec"],
    gdp_yoy: [null, null, 0, "weak"], gdp_qoq: [null, null, 0, "weak"], gdpnow: [null, null, 0, "weak"], empire_mfg: [null, null, 0, "weak"], philly_mfg: [null, null, 0, "weak"], indpro_yoy: [null, null, 0, "weak"], rsafs_yoy: [null, null, 0, "weak"], pce_real_yoy: [null, null, 1, "weak"],
    nfp_chg: [null, null, 50, "weak"], icsa: [300000, "high", null, null], nfci: [0, "tight", null, null], stlfsi: [1, "stress", null, null],
    buffett: [150, "rich", 80, "cheap"], cape: [30, "rich", 15, "cheap"], spx_pe: [25, "rich", 12, "cheap"], lending_standards: [20, "tight", null, null],
    crypto_fng: [75, "fng.extreme_greed", 25, "fng.extreme_fear"], btc_nupl: [75, "rich", 0, "cheap"], btc_mvrv_z: [7, "rich", 0, "cheap"],
    btc_puell: [4, "rich", .5, "cheap"], btc_mayer: [2.4, "rich", .8, "cheap"], btc_ahr999: [5, "rich", .45, "cheap"],
    btc_sth_profit: [90, "hot", 10, "cold"], btc_funding: [20, "long", 0, "short"], btc_vol: [60, "stress", null, null]
  };
  /* no agreed level: the top and bottom tenth of the series' own history */
  var OWN = ("rv20 vvix vix9d vix1d vol_premium hy_oas ig_oas bbb_oas hy_ig cc_delinq u6rate savings_rate ad_net nh_nl umcsent " +
    "cot_es_net cot_nq_net cot_vix_net cot_zn_net").split(" ");
  var KEYS = "stress calm hot cold weak rich cheap rec inv bearm long short tight high low".split(" ");
  var NAMES = {
    en: "Stress|Calm|Overbought|Oversold|Weak|Expensive|Cheap|Recession risk|Inverted|Bear market|Crowded long|Crowded short|Tight|High|Low",
    "zh-TW": "緊張|平靜|超買|超賣|偏弱|偏貴|便宜|衰退風險|倒掛|熊市|多頭擁擠|空頭擁擠|偏緊|偏高|偏低",
    ja: "緊張|平穏|買われすぎ|売られすぎ|弱い|割高|割安|景気後退リスク|逆イールド|弱気相場|買い過密|売り過密|引き締まり|高い|低い",
    ko: "긴장|안정|과매수|과매도|약세|고평가|저평가|침체 위험|역전|약세장|매수 쏠림|매도 쏠림|긴축|높음|낮음",
    de: "Stress|Ruhig|Überkauft|Überverkauft|Schwach|Teuer|Günstig|Rezessionsrisiko|Invertiert|Bärenmarkt|Viele Käufer|Viele Verkäufer|Straff|Hoch|Niedrig",
    fr: "Tension|Calme|Suracheté|Survendu|Faible|Cher|Bon marché|Risque de récession|Inversée|Marché baissier|Excès d'acheteurs|Excès de vendeurs|Tendu|Élevé|Bas",
    nl: "Stress|Rustig|Overbought|Oversold|Zwak|Duur|Goedkoop|Recessierisico|Omgekeerd|Bearmarkt|Veel longs|Veel shorts|Krap|Hoog|Laag",
    es: "Tensión|Calma|Sobrecompra|Sobreventa|Débil|Caro|Barato|Riesgo de recesión|Invertida|Mercado bajista|Exceso de largos|Exceso de cortos|Restrictivo|Alto|Bajo"
  };
  // the composite and the crypto gauge use the names their dials use
  function name(key, loc) {
    var I = window.I18N || {}, at = function (l) { return ((I.ui || {})[l] || {})[key] || ((I.extra || {})[l] || {})[key]; };
    return KEYS.indexOf(key) < 0 ? at(loc) || at("en") || "" : (NAMES[loc] || NAMES.en).split("|")[KEYS.indexOf(key)];
  }
  var zone = function (at, def, up) { return at == null ? null : { at: at, key: def, tone: up ? "hot" : "cold", up: up }; };

  /* the zones of one series, [] when it has none; `pts` is its whole history */
  function of(id, pts) {
    var f = FIXED[id];
    if (f) return [zone(f[0], f[1], true), zone(f[2], f[3], false)].filter(Boolean);
    if (OWN.indexOf(id) < 0 || !pts) return [];
    // recent years are daily and older ones monthly: one point a month weighs them alike
    var v = pts.filter(function (p, i) { return !pts[i + 1] || pts[i + 1][0].slice(0, 7) !== p[0].slice(0, 7); })
      .map(function (p) { return p[1]; }).sort(function (a, b) { return a - b; });
    if (v.length < 24) return [];
    return [zone(v[Math.floor(v.length * .9)], "high", true), zone(v[Math.floor(v.length * .1)], "low", false)];
  }
  function hit(zones, v) {
    return v == null ? null : zones.filter(function (z) { return z.up ? v >= z.at : v <= z.at; })[0] || null;
  }
  /* widens a scale so that a zone the line nearly reaches is on the chart */
  function reach(zones, lo, hi) {
    var span = hi - lo || 1, a = lo, b = hi;
    zones.forEach(function (z) {
      if (z.up && z.at > hi - span * .06 && z.at < hi + span * .3) b = Math.max(b, z.at + span * .1);
      if (!z.up && z.at < lo + span * .06 && z.at > lo - span * .3) a = Math.min(a, z.at - span * .1);
    });
    return [a, b];
  }
  /* `d` is the line's own path. Returns what goes under it and what goes over it. */
  var seq = 0;
  function paint(zones, o) {
    var under = "", over = "", n = function (x) { return x.toFixed(1); };
    zones.forEach(function (z) {
      var y = o.Y(z.at), y0 = z.up ? o.top : Math.max(o.top, y), y1 = z.up ? Math.min(o.bottom, y) : o.bottom;
      if (y1 - y0 < 1) return;
      var c = "var(--" + z.tone + "-fill)", id = "zn" + (++seq), w = n(o.x1 - o.x0);
      under += '<rect x="' + n(o.x0) + '" y="' + n(y0) + '" width="' + w + '" height="' + n(y1 - y0) + '" fill="' + c + '" opacity=".07"/>';
      if (y > o.top && y < o.bottom && !o.spark) under += '<line x1="' + n(o.x0) + '" x2="' + n(o.x1) + '" y1="' + n(y) + '" y2="' + n(y) + '" stroke="' + c + '" stroke-width="1" opacity=".55"/>';
      over += '<clipPath id="' + id + '"><rect x="' + n(o.x0 - 3) + '" y="' + n(y0 - (z.up ? 4 : 0)) + '" width="' + n(o.x1 - o.x0 + 6) + '" height="' + n(y1 - y0 + 4) + '"/></clipPath>' +
        '<g clip-path="url(#' + id + ')"><path d="' + o.d + "L" + n(o.x1) + "," + n(y) + "L" + n(o.x0) + "," + n(y) + 'Z" fill="' + c + '" opacity=".22"/>' +
        '<path d="' + o.d + '" fill="none" stroke="' + c + '" stroke-width="' + (o.spark ? 2 : 2.4) + '" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></g>';
    });
    return { under: under, over: over };
  }
  /* names sit at the outer edge of the band, where the line seldom goes */
  function labels(zones, o) {
    return zones.map(function (z) {
      var y = o.Y(z.at), inside = z.up ? y - o.top : o.bottom - y;
      if (inside < 15) return "";
      return '<text x="' + (o.x0 + 6) + '" y="' + (z.up ? o.top + 13 : o.bottom - 5).toFixed(1) + '" font-size="12" font-weight="600" fill="var(--' + z.tone +
        ')" stroke="var(--bg)" stroke-width="3" paint-order="stroke">' + name(z.key, o.loc) + " " + (z.up ? "≥ " : "≤ ") + o.fmt(z.at) + "</text>";
    }).join("");
  }
  /* Buy and sell signals: a round B below the price or S above it, on a stem that ends in a dot at the
     price. marks: [{x, y, side, title}]; `live` lets the newest one send out a ring. Two that would overlap stand at different heights. */
  var ROOM = 38;               // pixels a scale leaves free above and below for them
  function pins(marks, o, live) {
    var each = (o.x1 - o.x0) / Math.max(1, marks.length), r = each >= 15 ? 9.5 : each >= 9 ? 8 : 6.5, n = function (v) { return v.toFixed(1); };
    var last = {}, stems = "", heads = "";
    marks.slice().sort(function (a, b) { return a.x - b.x; }).forEach(function (m, i) {
      var k = m.side === "sell" ? -1 : 1, c = "var(--" + (k < 0 ? "bear" : "bull") + ")", y = m.y + k * (r + 9), p = last[m.side];
      if (p && m.x - p.x < r * 2 + 1 && Math.abs(y - p.y) < r * 2 + 1) y = p.y + k * (r * 2 + 2);
      if (k > 0 ? y > o.bottom - r : y < o.top + r) y = m.y + k * (r + 9);
      y = Math.max(o.top + r - 6, Math.min(o.bottom - r + 6, y));
      last[m.side] = { x: m.x, y: y };
      stems += '<path d="M' + n(m.x) + "," + n(m.y) + "V" + n(y) + '" stroke="' + c + '" stroke-width="2"/><circle cx="' + n(m.x) + '" cy="' + n(m.y) + '" r="3.4" fill="' + c + '" stroke="var(--bg)" stroke-width="1.5"/>';
      if (live && i === marks.length - 1) heads += '<circle class="ping" cx="' + n(m.x) + '" cy="' + n(y) + '" r="' + r + '" fill="' + c + '" opacity="0"/>';
      heads += "<g>" + (m.title ? "<title>" + m.title + "</title>" : "") + '<circle cx="' + n(m.x) + '" cy="' + n(y) + '" r="' + r + '" fill="' + c + '" stroke="var(--bg)" stroke-width="2"/>' +
        '<text x="' + n(m.x) + '" y="' + n(y + r * .42) + '" text-anchor="middle" style="font-size:' + n(r * 1.2) + 'px;font-weight:700;fill:var(--pin)">' + (k < 0 ? "S" : "B") + "</text></g>";
    });
    return '<g class="mk">' + stems + heads + "</g>";
  }
  /* A price line with its burrs taken off: each day is averaged with its neighbours, near ones counting most.
     `reach` is in days; both ends stay on the real price. Only the drawing uses it, never a figure. */
  function soften(v, reach) {
    var from = v.findIndex(function (x) { return x != null; }), c = from > 0 ? v.slice(from) : v, n = c.length, r = Math.min(n - 1, Math.ceil(reach * 3)), w = [];
    if (from < 0 || reach < .3 || r < 1 || c.some(function (x) { return x == null; })) return v;
    for (var j = -r; j <= r; j++) w.push(Math.exp(-j * j / (2 * reach * reach)));
    return v.slice(0, from).concat(c.map(function (x, i) {
      var sum = 0, all = 0;
      for (var j = -r; j <= r; j++) {
        var k = i + j;
        sum += w[j + r] * (k < 0 ? 2 * c[0] - c[-k] : k >= n ? 2 * c[n - 1] - c[2 * n - 2 - k] : c[k]);
        all += w[j + r];
      }
      return sum / all;
    }));
  }
  /* a curve through points a to b of [[x, y]] */
  function curve(p, a, b) {
    var n = function (v) { return v.toFixed(1); }, d = "M" + n(p[a][0]) + "," + n(p[a][1]);
    for (var i = a; i < b; i++) {
      var o = p[i - 1] || p[i], q = p[i], r = p[i + 1], s = p[i + 2] || r, h = (r[0] - q[0]) / 3;
      var up = r[0] > o[0] ? (r[1] - o[1]) / (r[0] - o[0]) : 0, on = s[0] > q[0] ? (s[1] - q[1]) / (s[0] - q[0]) : 0;
      d += "C" + [q[0] + h, q[1] + up * h, r[0] - h, r[1] - on * h, r[0], r[1]].map(n).join(",");
    }
    return d;
  }
  window.DIPGOD_ZONES = { soften: soften, curve: curve, pins: pins, ROOM: ROOM, of: of, hit: hit, name: name, reach: reach, paint: paint, labels: labels };
})();
