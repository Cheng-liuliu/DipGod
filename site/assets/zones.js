/* Too-high and too-low zones for a series, shared by the workspace and the
   landing page: the levels, their names, and the paint that lights up the part
   of a line inside them. Red is weak or under stress, green is calm, strong or
   cheap, purple is overheated or expensive. */
(function () {
  "use strict";
  var S = ["stress", "bear"], C = ["calm", "bull"], HOT = ["hot", "heat"], COLD = ["cold", "bear"], WEAK = ["weak", "bear"],
    STRONG = ["strong", "bull"], RICH = ["rich", "heat"], CHEAP = ["cheap", "bull"], REC = ["rec", "bear"], INV = ["inv", "bear"];
  /* id: [high level, its name and tone, low level, its name and tone] */
  var FIXED = {
    composite: [80, ["z4", "heat"], 20, ["z0", "bear"]],
    rsi: [70, HOT, 30, COLD], spx_rsi: [70, HOT, 30, COLD], spx_ma200_dev: [10, HOT, -10, COLD], spx_dd: [null, null, -20, ["bearm", "bear"]],
    vix: [25, S, 15, C], vix_pctl: [80, S, 20, C], vix_term: [1, S, null, null], move: [120, S, null, null], skew: [140, S, null, null],
    breadth_200: [70, STRONG, 30, WEAK], breadth_50: [80, HOT, 20, COLD],
    cot_es_z: [2, ["long", "heat"], -2, ["short", "bear"]],
    t10y2y: [null, null, 0, INV], t10y3m: [null, null, 0, INV],
    recession_prob: [30, REC, null, null], sahm: [.5, REC, null, null], cfnai: [null, null, -.35, REC],
    gdp_yoy: [null, null, 0, WEAK], indpro_yoy: [null, null, 0, WEAK], rsafs_yoy: [null, null, 0, WEAK], pce_real_yoy: [null, null, 1, WEAK],
    nfp_chg: [null, null, 50, WEAK], icsa: [300000, WEAK, null, null], nfci: [0, ["tight", "bear"], null, null], stlfsi: [1, S, null, null],
    buffett: [150, RICH, 80, CHEAP],
    crypto_fng: [75, ["fng.extreme_greed", "heat"], 25, ["fng.extreme_fear", "bear"]], btc_nupl: [75, RICH, 0, CHEAP], btc_mvrv_z: [7, RICH, 0, CHEAP],
    btc_puell: [4, RICH, .5, CHEAP], btc_mayer: [2.4, RICH, .8, CHEAP], btc_ahr999: [5, RICH, .45, CHEAP],
    btc_sth_profit: [90, HOT, 10, COLD], btc_funding: [20, ["long", "heat"], 0, ["short", "bear"]], btc_vol: [60, S, null, null]
  };
  /* no agreed level: the top and bottom tenth of the series' own history */
  var OWN = {
    rv20: ["bear", "bull"], vvix: ["bear", "bull"], vix9d: ["bear", "bull"], vix1d: ["bear", "bull"], vol_premium: ["bull", "bear"],
    hy_oas: ["bear", "bull"], ig_oas: ["bear", "bull"], bbb_oas: ["bear", "bull"], hy_ig: ["bear", "bull"], cc_delinq: ["bear", "bull"],
    ad_net: ["bull", "bear"], nh_nl: ["bull", "bear"], umcsent: ["bull", "bear"],
    cot_es_net: ["heat", "bear"], cot_nq_net: ["heat", "bear"], cot_vix_net: ["bear", "heat"], cot_zn_net: ["heat", "bear"]
  };
  var KEYS = "stress calm hot cold weak strong rich cheap rec inv bearm long short tight high low recession".split(" ");
  var NAMES = {
    en: "Stress|Calm|Overbought|Oversold|Weak|Strong|Expensive|Cheap|Recession risk|Inverted|Bear market|Crowded long|Crowded short|Tight|High|Low|Recession",
    "zh-TW": "緊張|平靜|超買|超賣|偏弱|強勢|偏貴|便宜|衰退風險|倒掛|熊市|多頭擁擠|空頭擁擠|偏緊|偏高|偏低|經濟衰退",
    ja: "緊張|平穏|買われすぎ|売られすぎ|弱い|強い|割高|割安|景気後退リスク|逆イールド|弱気相場|買い過密|売り過密|引き締まり|高い|低い|景気後退",
    ko: "긴장|안정|과매수|과매도|약세|강세|고평가|저평가|침체 위험|역전|약세장|매수 쏠림|매도 쏠림|긴축|높음|낮음|경기 침체",
    de: "Stress|Ruhig|Überkauft|Überverkauft|Schwach|Stark|Teuer|Günstig|Rezessionsrisiko|Invertiert|Bärenmarkt|Viele Käufer|Viele Verkäufer|Straff|Hoch|Niedrig|Rezession",
    fr: "Tension|Calme|Suracheté|Survendu|Faible|Fort|Cher|Bon marché|Risque de récession|Inversée|Marché baissier|Excès d'acheteurs|Excès de vendeurs|Tendu|Élevé|Bas|Récession",
    nl: "Stress|Rustig|Overbought|Oversold|Zwak|Sterk|Duur|Goedkoop|Recessierisico|Omgekeerd|Bearmarkt|Veel longs|Veel shorts|Krap|Hoog|Laag|Recessie",
    es: "Tensión|Calma|Sobrecompra|Sobreventa|Débil|Fuerte|Caro|Barato|Riesgo de recesión|Invertida|Mercado bajista|Exceso de largos|Exceso de cortos|Restrictivo|Alto|Bajo|Recesión"
  };
  // the composite and the crypto gauge use the names their dials use
  function name(key, loc) {
    var I = window.I18N || {}, at = function (l) { return ((I.ui || {})[l] || {})[key] || ((I.extra || {})[l] || {})[key]; };
    return KEYS.indexOf(key) < 0 ? at(loc) || at("en") || "" : (NAMES[loc] || NAMES.en).split("|")[KEYS.indexOf(key)];
  }
  var zone = function (at, def, up) { return at == null ? null : { at: at, key: def[0], tone: def[1], up: up }; };

  /* the zones of one series, [] when it has none; `pts` is its whole history */
  function of(id, pts) {
    var f = FIXED[id], o = OWN[id];
    if (f) return [zone(f[0], f[1], true), zone(f[2], f[3], false)].filter(Boolean);
    if (!o || !pts) return [];
    // recent years are daily and older ones monthly: one point a month weighs them alike
    var v = pts.filter(function (p, i) { return !pts[i + 1] || pts[i + 1][0].slice(0, 7) !== p[0].slice(0, 7); })
      .map(function (p) { return p[1]; }).sort(function (a, b) { return a - b; });
    if (v.length < 24) return [];
    return [zone(v[Math.floor(v.length * .9)], ["high", o[0]], true), zone(v[Math.floor(v.length * .1)], ["low", o[1]], false)];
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
      return '<text x="' + (o.x0 + 6) + '" y="' + (z.up ? o.top + 13 : o.bottom - 5).toFixed(1) + '" font-size="11" font-weight="600" fill="var(--' + z.tone +
        ')" stroke="var(--bg)" stroke-width="3" paint-order="stroke">' + name(z.key, o.loc) + " " + (z.up ? "≥ " : "≤ ") + o.fmt(z.at) + "</text>";
    }).join("");
  }
  window.DIPGOD_ZONES = { of: of, hit: hit, name: name, reach: reach, paint: paint, labels: labels };
})();
