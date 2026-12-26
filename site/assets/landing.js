/* Landing page: copy and live numbers. Menus and shared copy are in site.js.
   Shared strings (module names, zones, indicator names) come from the workspace
   packs; only copy unique to this page lives here. */
(function () {
  "use strict";
  var CAT = window.DIPGOD_CATALOG || {};
  var SEC = window.DIPGOD_SECTORS || {};
  var GLO = window.DIPGOD_GLOBAL || {};
  var CRY = window.DIPGOD_CRYPTO || {};
  var STATS = window.DIPGOD_STATS || {};
  var LAND = window.DIPGOD_LANDING || {};
  var I18N = window.I18N;
  var NAMES = window.I18N_NAMES || {};
  var Site = window.Site;

  var $ = function (id) { return document.getElementById(id); };
  /* helpers shared with the feature pages: modules.js */
  var M = window.DIPGOD_MODULES, esc = M.esc, signed = M.signed, logo = M.logo, longDay = M.longDay, line = M.line, dir = M.dir, toneOf = M.toneOf, money = M.money, Z = window.DIPGOD_ZONES;

  /* ------------------------------------------------------------------ copy */
  /* {i} indicators, {n} instruments and {h} institutions are filled from the data */
  var KEYS = ("hero.h hero.sub cta.signals st.hold st.day al.h al.sub al.1 al.2 al.3 al.cta mod.h end.h cta.all res.h wt.h em.new top mac.h mac.sub mac.all").split(" ");
  var COPY = {
    "en": [
      "Know when to buy and when to sell",
      "DipGod watches thousands of stocks and ETFs every trading day and marks good times to buy and sell right on the chart. Free.",
      "See the latest signals",
      "Institutions tracked",
      "Market history since",
      "Follow your stocks. Get one email when they signal.",
      "You live your life. We watch the market.",
      "Your list on every device",
      "One email a day at most, only when there is a new signal",
      "Your holdings next to the latest signals",
      "Start a watchlist",
      "More stock and market data",
      "Don’t miss the next turn",
      "All signals",
      "Some of our calls",
      "We scan {n} stocks and ETFs every trading day",
      "New signals",
      "Back to top",
      "{i} indicators that move the market",
      "Inflation, rates, jobs, housing, credit and valuation, with decades of history.",
      "All indicators"
    ],
    "zh-TW": [
      "買點賣點，一眼看清",
      "DipGod 每個交易日追蹤數千檔股票和 ETF，直接在走勢圖上標出較好的買點和賣點，完全免費。",
      "查看最新訊號",
      "追蹤機構",
      "市場歷史始於",
      "關注你的股票，有訊號就收到郵件",
      "你過你的生活，市場交給我們盯。",
      "自選股在所有裝置同步",
      "每天最多一封，有新訊號才寄",
      "持股旁邊直接看到最新訊號",
      "建立自選股",
      "更多個股與市場數據",
      "別錯過下一次轉折",
      "全部訊號",
      "我們抓到的一些買賣點",
      "每個交易日掃描 {n} 檔股票和 ETF",
      "新訊號",
      "回到頂部",
      "影響大盤的 {i} 個指標",
      "通膨、利率、就業、房市、信用與估值，附數十年歷史走勢。",
      "全部指標"
    ],
    "ja": [
      "買い時も売り時も、ひと目でわかる",
      "数千の株式と ETF を取引日ごとに追い、買いどきと売りどきをチャートに表示します。無料で使えます。",
      "最新のシグナルを見る",
      "追跡中の機関投資家",
      "市場データの起点",
      "気になる銘柄にシグナルが出たらメールで通知",
      "相場は私たちが見ています。あなたは自分の時間を。",
      "リストはすべての端末で同期",
      "メールは 1 日最大 1 通、新しいシグナルがある日だけ",
      "保有銘柄の横に最新のシグナル",
      "ウォッチリストを作る",
      "株と市場のデータをもっと",
      "次の転換点を逃さない",
      "すべてのシグナル",
      "これまでのシグナルの一例",
      "取引日ごとに {n} 銘柄をスキャン",
      "新しいシグナル",
      "トップへ戻る",
      "相場を動かす {i} の指標",
      "物価、金利、雇用、住宅、信用、バリュエーション。数十年分の推移を見られます。",
      "すべての指標"
    ],
    "ko": [
      "언제 사고 언제 팔지, 한눈에",
      "DipGod은 거래일마다 수천 개의 주식과 ETF를 살펴 사기 좋은 때와 팔기 좋은 때를 차트에 표시합니다. 무료입니다.",
      "최신 신호 보기",
      "추적 기관",
      "시장 기록의 시작",
      "관심 종목에 신호가 뜨면 이메일로 받으세요",
      "시장은 저희가 지켜볼게요. 일상을 즐기세요.",
      "모든 기기에서 목록 동기화",
      "하루 최대 한 통, 새 신호가 있을 때만",
      "보유 종목 옆에 최신 신호 표시",
      "관심 목록 만들기",
      "더 많은 주식·시장 데이터",
      "다음 전환점을 놓치지 마세요",
      "모든 신호",
      "우리가 포착한 신호들",
      "거래일마다 주식과 ETF {n}개를 스캔합니다",
      "새 신호",
      "맨 위로",
      "시장을 움직이는 {i}개 지표",
      "물가, 금리, 고용, 주택, 신용, 밸류에이션을 수십 년 기록과 함께 봅니다.",
      "모든 지표"
    ],
    "de": [
      "Wissen, wann kaufen und wann verkaufen",
      "DipGod beobachtet an jedem Handelstag Tausende Aktien und ETFs und zeigt dir gute Kauf- und Verkaufszeitpunkte direkt im Chart. Kostenlos.",
      "Aktuelle Signale ansehen",
      "Institutionen im Blick",
      "Marktgeschichte seit",
      "Folge deinen Aktien. Eine E-Mail, wenn es ein Signal gibt.",
      "Du lebst dein Leben. Wir beobachten den Markt.",
      "Deine Liste auf jedem Gerät",
      "Höchstens eine E-Mail am Tag, nur bei neuen Signalen",
      "Deine Bestände neben den neuesten Signalen",
      "Watchlist anlegen",
      "Weitere Aktien- und Marktdaten",
      "Verpasse die nächste Wende nicht",
      "Alle Signale",
      "Einige unserer Signale",
      "Wir scannen {n} Aktien und ETFs an jedem Handelstag",
      "Neue Signale",
      "Nach oben",
      "{i} Indikatoren, die den Markt bewegen",
      "Inflation, Zinsen, Arbeitsmarkt, Immobilien, Kredit und Bewertung, mit Jahrzehnten an Daten.",
      "Alle Indikatoren"
    ],
    "fr": [
      "Savoir quand acheter et quand vendre",
      "DipGod suit des milliers d'actions et d'ETF chaque jour de bourse et marque sur le graphique les bons moments pour acheter et vendre. Gratuit.",
      "Voir les derniers signaux",
      "Institutions suivies",
      "Historique du marché depuis",
      "Suivez vos actions. Un e-mail dès qu'un signal apparaît.",
      "Vivez votre vie. Nous surveillons le marché.",
      "Votre liste sur tous vos appareils",
      "Un e-mail par jour au plus, seulement en cas de nouveau signal",
      "Vos positions à côté des derniers signaux",
      "Créer ma liste",
      "Plus de données sur les actions et les marchés",
      "Ne manquez pas le prochain retournement",
      "Tous les signaux",
      "Quelques-uns de nos signaux",
      "Nous scannons {n} actions et ETF chaque jour de bourse",
      "Nouveaux signaux",
      "Haut de page",
      "{i} indicateurs qui font bouger le marché",
      "Inflation, taux, emploi, immobilier, crédit et valorisation, avec des décennies d'historique.",
      "Tous les indicateurs"
    ],
    "nl": [
      "Weet wanneer je koopt en wanneer je verkoopt",
      "DipGod volgt elke handelsdag duizenden aandelen en ETF's en zet goede koop- en verkoopmomenten direct in de grafiek. Gratis.",
      "Bekijk de nieuwste signalen",
      "Instellingen gevolgd",
      "Marktgeschiedenis sinds",
      "Volg je aandelen. Eén e-mail zodra er een signaal is.",
      "Jij leeft je leven. Wij letten op de markt.",
      "Je lijst op elk apparaat",
      "Hooguit één e-mail per dag, alleen bij een nieuw signaal",
      "Je posities naast de nieuwste signalen",
      "Maak een watchlist",
      "Meer aandelen- en marktdata",
      "Mis de volgende omslag niet",
      "Alle signalen",
      "Enkele van onze signalen",
      "We scannen elke handelsdag {n} aandelen en ETF's",
      "Nieuwe signalen",
      "Naar boven",
      "{i} indicatoren die de markt bewegen",
      "Inflatie, rente, banen, huizenmarkt, krediet en waardering, met tientallen jaren historie.",
      "Alle indicatoren"
    ],
    "es": [
      "Sepa cuándo comprar y cuándo vender",
      "DipGod sigue miles de acciones y ETF cada día de bolsa y marca en el gráfico los buenos momentos para comprar y vender. Gratis.",
      "Ver las últimas señales",
      "Instituciones seguidas",
      "Historia del mercado desde",
      "Sigue tus acciones. Un correo cuando haya señal.",
      "Tú vive tu vida. Nosotros vigilamos el mercado.",
      "Tu lista en todos tus dispositivos",
      "Un correo al día como máximo, solo si hay señal nueva",
      "Tus posiciones junto a las últimas señales",
      "Crear mi lista",
      "Más datos de acciones y mercados",
      "No te pierdas el próximo giro",
      "Todas las señales",
      "Algunas de nuestras señales",
      "Escaneamos {n} acciones y ETF cada día de bolsa",
      "Nuevas señales",
      "Volver arriba",
      "{i} indicadores que mueven el mercado",
      "Inflación, tipos, empleo, vivienda, crédito y valoración, con décadas de historia.",
      "Todos los indicadores"
    ]
  };

  /* copy of this page first, then the workspace packs; site.js falls back to its own */
  var lang = "en", t = Site.t;
  Site.copy = function (key, l) {
    var at = KEYS.indexOf(key);
    return at >= 0 ? fill(COPY[l][at]) : ((I18N.ui || {})[l] || {})[key] || ((I18N.extra || {})[l] || {})[key];
  };

  function fill(str) {
    var num = function (v) { return v == null ? "—" : Number(v).toLocaleString("en-US"); };
    return str.replace(/\{i\}/g, num(STATS.indicators)).replace(/\{n\}/g, num(STATS.instruments)).replace(/\{h\}/g, num(STATS.holders));
  }

  function indName(i) {
    return (NAMES[lang] || {})[i.id] || (NAMES.en || {})[i.id] || i.name;
  }

  // counts in the HTML are placeholders; the pipeline's figures replace them
  function applyStats() {
    document.querySelectorAll("[data-stat]").forEach(function (el) {
      var v = STATS[el.getAttribute("data-stat")];
      if (typeof v === "number") el.textContent = v.toLocaleString("en-US");
    });
  }

  function paint() {
    lang = Site.lang();
    applyStats();
    headline();
    $("toTop").setAttribute("aria-label", t("top"));
    $("toTop").title = t("top");
    mail();
    macro();
    previews();
  }

  /* the headline's buy and sell in their colours; the first match is the word on its own in every language */
  var SIDES = { en: ["buy", "sell"], "zh-TW": ["買點", "賣點"], ja: ["買い時", "売り時"], ko: ["사고", "팔지"], de: ["kaufen", "verkaufen"], fr: ["acheter", "vendre"], nl: ["koopt", "verkoopt"], es: ["comprar", "vender"] };
  function headline() {
    var w = SIDES[lang] || SIDES.en, h = document.querySelector("h1[data-l]");
    h.innerHTML = esc(h.textContent).replace(w[0], '<span class="up">' + w[0] + "</span>").replace(w[1], '<span class="down">' + w[1] + "</span>");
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
    return i.latest.value.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (i.unit === "%" ? "%" : "");
  }
  function delta(i, k) {
    var v = i.latest[k], unit = i.chg === "pct" ? "%" : i.unit === "%" ? "pp" : "";
    return '<b class="' + toneOf(v) + '">' + signed(v, i.chg === "pct" || i.dec == null ? 2 : i.dec) + unit + "</b>";
  }
  function sector(name) {
    return ((window.DIPGOD_SECTOR_NAMES || {})[lang] || {})[name] || name;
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
    return (usd ? "$" : "") + (v * k).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (i.unit === "%" ? "%" : i.unit === "十亿美元" ? "B" : i.unit === "万亿美元" ? "T" : "");
  }
  function macro() {
    document.querySelectorAll("[data-ind]").forEach(function (a) {
      var i = byId(a.dataset.ind);
      if (!i) { a.hidden = true; return; }
      a.innerHTML = "<span>" + esc(indName(i)) + "</span><strong>" + figure(i) + "</strong>" + line(i.spark, 200, 44, i.chg === "pct" ? dir(i.spark) : "", Z.of(i.id));
    });
    var names = I18N.cats[lang] || I18N.cats.en;
    $("macCats").innerHTML = (CAT.categories || []).map(function (c) {
      var n = CAT.indicators.filter(function (i) { return i.cat === c.id; }).length;
      return '<a href="indicators/index.html#' + c.id + '">' + esc((names[c.id] || [c.name])[0]) + "<b>" + n + "</b></a>";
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
        return { n: (I18N.subs[lang] || I18N.subs.en)[k], v: c.subs[k].score, c: col(c.subs[k].score), t: Math.round(c.subs[k].score) };
      }), 100);
  }

  function previews() {
    if (LAND.filer) {
      $("pvHoldings").innerHTML = '<div class="pv-h"><strong>' + esc(LAND.filer.name) + "</strong><small>" + LAND.filer.quarter + "</small></div>" +
        bars(LAND.filer.top.map(function (p) { return { n: p.t, v: p.w, c: "var(--alt)", t: p.w.toFixed(1) + "%" }; }), LAND.filer.top[0].w);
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
        return '<tr><td><img class="flag" src="assets/flags/' + m.id + '.svg" alt="" width="15" height="10" loading="lazy">' + esc(m.index) + "</td>" + cols.map(function (c) {
          return '<td style="background:' + heat(m.ret[c[0]]) + '">' + signed(m.ret[c[0]], 1) + "</td>";
        }).join("") + "</tr>";
      }).join("") + "</tbody></table>";

    crypto();
    if (LAND.pattern) pattern();
    if (LAND.insiders) insiders();
    if (LAND.fin) fin();
  }

  var cash = function (v) { return "$" + (v >= 1e9 ? (v / 1e9).toFixed(1) + "B" : (v / 1e6).toFixed(v >= 1e8 ? 0 : 1) + "M"); };
  var head = function (r, right) { return '<div class="pv-s">' + logo(r.t) + "<span><strong>" + esc(r.t) + "</strong><small>" + esc(r.n) + "</small></span>" + right + "</div>"; };

  /* the shape, its breakout, and the target and failure prices to its right */
  function pattern() {
    var p = LAND.pattern, up = p.goal > p.fail, all = p.c.concat(p.goal, p.fail), W = 300, H = 190, n = p.c.length - 1;
    var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), edge = 236, cut = p.x[p.x.length - 1];
    var X = function (k) { return (k / n * edge).toFixed(1); }, Y = function (v) { return (6 + (hi - v) / (hi - lo) * (H - 12)).toFixed(1); };
    var path = function (v) { return v.map(function (q, k) { return (k ? "L" : "M") + X(q[0]) + "," + Y(q[1]); }).join(""); };
    var aim = function (v, key, cls) { return '<span class="' + cls + '" style="top:' + (Y(v) / H * 100).toFixed(1) + '%">' + esc(t(key)) + "<b>" + money(v) + "</b></span>"; };
    $("pvPatterns").innerHTML = head(p, '<em class="sig-tag ' + (up ? "up" : "down") + '">' + esc(t("pat." + p.k)) + "</em>") +
      '<div class="pv-aim"><svg class="pv-svg tall" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      [p.goal, p.fail].map(function (v) { return '<line x1="' + X(cut) + '" x2="' + W + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/>'; }).join("") +
      '<path class="px" d="' + path(p.c.map(function (v, k) { return [k, v]; })) + '"/><path class="shape" d="' + path(p.x.map(function (k, i) { return [k, p.y[i]]; })) + '"/></svg>' +
      aim(p.goal, "pat.goal", up ? "up" : "down") + aim(p.fail, "pat.fail", "") + "</div>";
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
