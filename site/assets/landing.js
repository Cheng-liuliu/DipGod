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
  var esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };
  var signed = function (v, d) {
    return v == null ? "—" : "\u200e" + (v > 0 ? "+" : "") + v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  };

  /* ------------------------------------------------------------------ copy */
  /* {i} indicators, {n} instruments and {h} institutions are filled from the data */
  var KEYS = ("hero.h hero.sub cta.signals cta.open nav.tools nav.alerts st.hold st.day al.h al.sub al.1 al.2 al.3 al.cta em.subject em.intro mod.h mod.sectors mod.global mod.holdings mod.crypto mod.research mod.indicators end.h f.product f.markets f.browse f.company cta.all nav.results res.h wt.h wt.sub wt.cta em.inbox em.me em.open em.reply em.fwd em.unsub").split(" ");
  var COPY = {
    "en": [
      "Know when to buy and when to sell",
      "DipGod watches thousands of stocks and ETFs every trading day and marks good times to buy and sell right on the chart. Free.",
      "See the latest signals",
      "Open DipGod",
      "Tools",
      "Alerts",
      "Institutions tracked",
      "Market history since",
      "Follow your stocks. Get one email when they signal.",
      "You live your life. We watch the market.",
      "Your list on every device",
      "One email a day at most, only when there is a new signal",
      "Your holdings next to the latest signals",
      "Start a watchlist",
      "New signals: {names}",
      "Stocks on your watchlist with a new signal at the close:",
      "Everything around the trade",
      "Follow the money as it moves.",
      "The whole world on one screen.",
      "See what {h} of the biggest investors own.",
      "Fear, greed and everything in between.",
      "Every crash has a precedent.",
      "The pulse of the economy.",
      "Don’t miss the next turn",
      "Product",
      "Markets",
      "Browse",
      "Company",
      "All signals",
      "Results",
      "Our best calls",
      "We watch {n}. You look at {k}.",
      "Only the stocks and ETFs that gave a signal this past week.",
      "See which ones",
      "Inbox",
      "to me",
      "Open your watchlist",
      "Reply",
      "Forward",
      "Unsubscribe"
    ],
    "zh-TW": [
      "買點賣點，一眼看清",
      "DipGod 每個交易日追蹤數千檔股票和 ETF，直接在走勢圖上標出較好的買點和賣點，完全免費。",
      "查看最新訊號",
      "開啟 DipGod",
      "工具",
      "提醒",
      "追蹤機構",
      "市場歷史始於",
      "關注你的股票，有訊號就收到郵件",
      "你過你的生活，市場交給我們盯。",
      "自選股在所有裝置同步",
      "每天最多一封，有新訊號才寄",
      "持股旁邊直接看到最新訊號",
      "建立自選股",
      "新訊號：{names}",
      "你的自選股在收盤時出現新訊號：",
      "交易需要的，都在這裡",
      "資金流向哪裡，一看就懂。",
      "全世界的市場，盡在一個畫面。",
      "看看 {h} 家頂級投資機構買了什麼。",
      "恐懼、貪婪，以及兩者之間。",
      "每一次崩跌，都有前例可循。",
      "掌握經濟的脈動。",
      "別錯過下一次轉折",
      "產品",
      "市場",
      "瀏覽",
      "公司",
      "全部訊號",
      "戰績",
      "抓得最準的幾次",
      "我們盯 {n} 檔，你只看 {k} 檔",
      "只留下最近一週出現訊號的股票和 ETF。",
      "看看是哪些",
      "收件匣",
      "寄給我",
      "打開自選股",
      "回覆",
      "轉寄",
      "取消訂閱"
    ],
    "ja": [
      "買い時も売り時も、ひと目でわかる",
      "数千の株式と ETF を取引日ごとに追い、買いどきと売りどきをチャートに表示します。無料で使えます。",
      "最新のシグナルを見る",
      "DipGod を開く",
      "ツール",
      "通知",
      "追跡中の機関投資家",
      "市場データの起点",
      "気になる銘柄にシグナルが出たらメールで通知",
      "相場は私たちが見ています。あなたは自分の時間を。",
      "リストはすべての端末で同期",
      "メールは 1 日最大 1 通、新しいシグナルがある日だけ",
      "保有銘柄の横に最新のシグナル",
      "ウォッチリストを作る",
      "新しいシグナル：{names}",
      "ウォッチリストの銘柄に新しいシグナルが出ました。",
      "取引に必要な情報をひとつに",
      "お金の流れを追いかける。",
      "世界の市場を一画面で。",
      "一流投資家 {h} 社の中身をのぞく。",
      "恐怖と強欲、そのすべて。",
      "どの暴落にも、前例がある。",
      "経済の鼓動をつかむ。",
      "次の転換点を逃さない",
      "製品",
      "市場",
      "一覧",
      "会社情報",
      "すべてのシグナル",
      "実績",
      "とくに的中したシグナル",
      "{n} 銘柄は私たちが。あなたは {k} 銘柄だけ",
      "この 1 週間にシグナルが出た株式と ETF だけを。",
      "銘柄を見る",
      "受信トレイ",
      "自分宛て",
      "ウォッチリストを開く",
      "返信",
      "転送",
      "配信停止"
    ],
    "ko": [
      "언제 사고 언제 팔지, 한눈에",
      "DipGod은 거래일마다 수천 개의 주식과 ETF를 살펴 사기 좋은 때와 팔기 좋은 때를 차트에 표시합니다. 무료입니다.",
      "최신 신호 보기",
      "DipGod 열기",
      "도구",
      "알림",
      "추적 기관",
      "시장 기록의 시작",
      "관심 종목에 신호가 뜨면 이메일로 받으세요",
      "시장은 저희가 지켜볼게요. 일상을 즐기세요.",
      "모든 기기에서 목록 동기화",
      "하루 최대 한 통, 새 신호가 있을 때만",
      "보유 종목 옆에 최신 신호 표시",
      "관심 목록 만들기",
      "새 신호: {names}",
      "관심 종목에 새 신호가 나왔습니다:",
      "거래에 필요한 모든 것",
      "돈이 움직이는 곳을 따라가세요.",
      "전 세계 시장을 한 화면에.",
      "최고의 투자 기관 {h}곳이 가진 종목.",
      "공포와 탐욕, 그 사이의 모든 것.",
      "모든 폭락에는 전례가 있습니다.",
      "경제의 맥박을 읽으세요.",
      "다음 전환점을 놓치지 마세요",
      "제품",
      "시장",
      "둘러보기",
      "회사",
      "모든 신호",
      "성과",
      "가장 잘 맞힌 신호들",
      "{n}개는 저희가, {k}개만 보세요",
      "최근 1주일 동안 신호가 나온 주식과 ETF만.",
      "어떤 종목인지 보기",
      "받은편지함",
      "나에게",
      "관심 종목 열기",
      "답장",
      "전달",
      "수신 거부"
    ],
    "de": [
      "Wissen, wann kaufen und wann verkaufen",
      "DipGod beobachtet an jedem Handelstag Tausende Aktien und ETFs und zeigt dir gute Kauf- und Verkaufszeitpunkte direkt im Chart. Kostenlos.",
      "Aktuelle Signale ansehen",
      "DipGod öffnen",
      "Werkzeuge",
      "Hinweise",
      "Institutionen im Blick",
      "Marktgeschichte seit",
      "Folge deinen Aktien. Eine E-Mail, wenn es ein Signal gibt.",
      "Du lebst dein Leben. Wir beobachten den Markt.",
      "Deine Liste auf jedem Gerät",
      "Höchstens eine E-Mail am Tag, nur bei neuen Signalen",
      "Deine Bestände neben den neuesten Signalen",
      "Watchlist anlegen",
      "Neue Signale: {names}",
      "Aktien auf deiner Watchlist mit neuem Signal zum Schluss:",
      "Alles rund um den Trade",
      "Folge dem Geld.",
      "Die ganze Welt auf einem Bildschirm.",
      "Sieh, was {h} der größten Investoren besitzen.",
      "Angst, Gier und alles dazwischen.",
      "Jeder Crash hat ein Vorbild.",
      "Der Puls der Wirtschaft.",
      "Verpasse die nächste Wende nicht",
      "Produkt",
      "Märkte",
      "Stöbern",
      "Unternehmen",
      "Alle Signale",
      "Bilanz",
      "Unsere besten Treffer",
      "Wir beobachten {n}. Du siehst dir {k} an.",
      "Nur Aktien und ETFs, die in der letzten Woche ein Signal hatten.",
      "Welche das sind",
      "Posteingang",
      "an mich",
      "Watchlist öffnen",
      "Antworten",
      "Weiterleiten",
      "Abmelden"
    ],
    "fr": [
      "Savoir quand acheter et quand vendre",
      "DipGod suit des milliers d'actions et d'ETF chaque jour de bourse et marque sur le graphique les bons moments pour acheter et vendre. Gratuit.",
      "Voir les derniers signaux",
      "Ouvrir DipGod",
      "Outils",
      "Alertes",
      "Institutions suivies",
      "Historique du marché depuis",
      "Suivez vos actions. Un e-mail dès qu'un signal apparaît.",
      "Vivez votre vie. Nous surveillons le marché.",
      "Votre liste sur tous vos appareils",
      "Un e-mail par jour au plus, seulement en cas de nouveau signal",
      "Vos positions à côté des derniers signaux",
      "Créer ma liste",
      "Nouveaux signaux : {names}",
      "Valeurs de votre liste avec un nouveau signal à la clôture :",
      "Tout ce qui entoure le trade",
      "Suivez l'argent à la trace.",
      "Le monde entier sur un seul écran.",
      "Découvrez ce que détiennent {h} des plus grands investisseurs.",
      "La peur, l'avidité et tout ce qui les sépare.",
      "Chaque krach a un précédent.",
      "Le pouls de l'économie.",
      "Ne manquez pas le prochain retournement",
      "Produit",
      "Marchés",
      "Parcourir",
      "Société",
      "Tous les signaux",
      "Résultats",
      "Nos plus beaux coups",
      "Nous en suivons {n}. Vous en regardez {k}.",
      "Seulement les actions et ETF ayant donné un signal ces sept derniers jours.",
      "Voir lesquels",
      "Boîte de réception",
      "à moi",
      "Ouvrir votre liste",
      "Répondre",
      "Transférer",
      "Se désabonner"
    ],
    "nl": [
      "Weet wanneer je koopt en wanneer je verkoopt",
      "DipGod volgt elke handelsdag duizenden aandelen en ETF's en zet goede koop- en verkoopmomenten direct in de grafiek. Gratis.",
      "Bekijk de nieuwste signalen",
      "Open DipGod",
      "Hulpmiddelen",
      "Meldingen",
      "Instellingen gevolgd",
      "Marktgeschiedenis sinds",
      "Volg je aandelen. Eén e-mail zodra er een signaal is.",
      "Jij leeft je leven. Wij letten op de markt.",
      "Je lijst op elk apparaat",
      "Hooguit één e-mail per dag, alleen bij een nieuw signaal",
      "Je posities naast de nieuwste signalen",
      "Maak een watchlist",
      "Nieuwe signalen: {names}",
      "Aandelen op je watchlist met een nieuw signaal bij het slot:",
      "Alles rond de trade",
      "Volg het geld.",
      "De hele wereld op één scherm.",
      "Zie wat {h} van de grootste beleggers bezitten.",
      "Angst, hebzucht en alles ertussen.",
      "Elke crash heeft een voorganger.",
      "De hartslag van de economie.",
      "Mis de volgende omslag niet",
      "Product",
      "Markten",
      "Bladeren",
      "Bedrijf",
      "Alle signalen",
      "Resultaten",
      "Onze beste signalen",
      "Wij volgen er {n}. Jij bekijkt er {k}.",
      "Alleen aandelen en ETF's met een signaal in de afgelopen week.",
      "Bekijk welke",
      "Postvak IN",
      "aan mij",
      "Volglijst openen",
      "Beantwoorden",
      "Doorsturen",
      "Afmelden"
    ],
    "es": [
      "Sepa cuándo comprar y cuándo vender",
      "DipGod sigue miles de acciones y ETF cada día de bolsa y marca en el gráfico los buenos momentos para comprar y vender. Gratis.",
      "Ver las últimas señales",
      "Abrir DipGod",
      "Herramientas",
      "Alertas",
      "Instituciones seguidas",
      "Historia del mercado desde",
      "Sigue tus acciones. Un correo cuando haya señal.",
      "Tú vive tu vida. Nosotros vigilamos el mercado.",
      "Tu lista en todos tus dispositivos",
      "Un correo al día como máximo, solo si hay señal nueva",
      "Tus posiciones junto a las últimas señales",
      "Crear mi lista",
      "Nuevas señales: {names}",
      "Acciones de tu lista con una señal nueva al cierre:",
      "Todo lo que rodea a la operación",
      "Sigue el rastro del dinero.",
      "El mundo entero en una pantalla.",
      "Mira qué tienen {h} de los mayores inversores.",
      "Miedo, codicia y todo lo que hay en medio.",
      "Toda caída tiene un precedente.",
      "El pulso de la economía.",
      "No te pierdas el próximo giro",
      "Producto",
      "Mercados",
      "Explorar",
      "Empresa",
      "Todas las señales",
      "Resultados",
      "Nuestros mejores aciertos",
      "Vigilamos {n}. Tú miras {k}.",
      "Solo las acciones y ETF que dieron señal en la última semana.",
      "Ver cuáles",
      "Recibidos",
      "para mí",
      "Abrir tu lista",
      "Responder",
      "Reenviar",
      "Cancelar suscripción"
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
    return str.replace(/\{i\}/g, num(STATS.indicators)).replace(/\{n\}/g, num(STATS.instruments)).replace(/\{h\}/g, num(STATS.holders)).replace(/\{k\}/g, num((LAND.week || {}).k));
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
    signals();
    results();
    watch();
    mail();
    previews();
  }

  /* a company's logo over the first letter, which stays when there is no image */
  var logo = function (x) {
    return '<i class="logo" aria-hidden="true">' + esc(x.charAt(0)) + '<img src="assets/logos/' + encodeURIComponent(x) + '.webp" alt="" loading="lazy" onerror="this.remove()"></i>';
  };

  /* ------------------------------------------------------------------ charts */
  /* `o`: d dates, v values, h height, zones, marks [[index, side]],
     lo/hi fixed scale, tone "up" or "down", fmt. Redrawn when the width changes. */
  var Z = window.DIPGOD_ZONES, drawn = [];
  function plot(id, o) {
    var host = $(id), W = Math.max(240, host.clientWidth), H = o.h, T = 14, B = 24, R = 52, n = o.v.length;
    drawn = drawn.filter(function (x) { return x.id !== id; }).concat({ id: id, o: o, w: host.clientWidth });
    var zs = o.zones || [], all = o.v;
    var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), pad = (hi - lo) * .08 || 1, r = Z.reach(zs, lo - pad, hi + pad);
    lo = o.lo == null ? r[0] : o.lo; hi = o.hi == null ? r[1] : o.hi;
    var ms = o.d.map(function (x) { return Date.parse(x + "T00:00:00Z"); }), t0 = ms[0], t1 = ms[n - 1];
    var X = function (k) { return (ms[k] - t0) / (t1 - t0) * (W - R); }, Y = function (v) { return T + (hi - v) / (hi - lo) * (H - T - B); };
    var path = function (v) { var on = false; return v.map(function (y, k) { if (y == null) { on = false; return ""; } var s = (on ? "L" : "M") + X(k).toFixed(1) + "," + Y(y).toFixed(1); on = true; return s; }).join(""); };
    var d = path(o.v), f = o.fmt || function (v) { return v.toFixed(0); }, box = { d: d, Y: Y, x0: 0, x1: W - R, top: T, bottom: H - B, loc: lang, fmt: function (v) { return String(v); } };
    var zp = Z.paint(zs, box), last = o.v[n - 1], z = Z.hit(zs, last), ink = z ? "var(--" + z.tone + ")" : o.tone ? "var(--" + (o.tone === "up" ? "bull" : "bear") + ")" : "var(--ink)";
    var stroke = o.tone ? "var(--" + (o.tone === "up" ? "bull" : "bear") + "-fill)" : "var(--ink)";
    var s = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(o.name) + '">' + Z.mark(0, W - R, T, H - B) + zp.under;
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
      var mf = new Intl.DateTimeFormat(lang, { month: "short", timeZone: "UTC" }), yf = new Intl.DateTimeFormat(lang, { month: "short", year: "numeric", timeZone: "UTC" }), gap = W < 520 ? 4 : 3, shown = 0;
      o.d.forEach(function (x, k) {
        var key = x.slice(0, 7);
        if (seen[key]) return;
        seen[key] = 1;
        if (k && (+x.slice(5, 7) - 1) % gap === 0 && X(k) > 26 && X(k) < W - R - 26) s += '<text x="' + X(k).toFixed(1) + '" y="' + (H - 5) + '" text-anchor="middle">' + (x.slice(5, 7) === "01" || !shown++ ? yf : mf).format(ms[k]) + "</text>";
      });
    }
    if (!zs.length) s += '<path d="' + d + "L" + (W - R) + "," + (H - B) + "L0," + (H - B) + 'Z" fill="' + stroke + '" opacity=".1"/>';
    s += '<path class="ln" pathLength="1" d="' + d + '" stroke="' + stroke + '"/>' + zp.over + Z.labels(zs, box);
    (o.marks || []).forEach(function (m) {
      var up = m[1] === "buy", a = X(m[0]), b = Y(o.v[m[0]]) + (up ? 8 : -8), c = up ? 11 : -11;
      s += '<path class="mk" d="M' + a.toFixed(1) + "," + b.toFixed(1) + "l-6.5," + c + 'h13z" fill="var(--' + (up ? "bull" : "bear") + '-fill)"/>';
    });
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
      var y = Y(o.v[a]), q = Z.hit(zs, o.v[a]), c = q ? "var(--" + q.tone + ")" : "var(--ink)", dx = Math.max(38, Math.min(W - R - 38, X(a)));
      g.innerHTML = '<line x1="' + X(a) + '" x2="' + X(a) + '" y1="' + T + '" y2="' + (H - B) + '"/><circle cx="' + X(a) + '" cy="' + y + '" r="4" fill="' + c + '"/>' + tag(y, f(o.v[a]), c) +
        '<rect x="' + (dx - 38) + '" y="' + (H - 19) + '" width="76" height="19" rx="2" fill="var(--ink)"/><text class="tg" x="' + dx + '" y="' + (H - 5) + '" text-anchor="middle">' + o.d[a] + "</text>";
    };
    host.onpointerleave = function () { g.innerHTML = ""; };
  }
  var tall = function (a, b) { return window.matchMedia("(max-width: 760px)").matches ? b : a; };
  var money = function (v) { return v.toLocaleString("en-US", v >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };

  /* ------------------------------------------------------------------ signals */
  var at = null;
  /* past stretches with every signal that fell in them; the figure is the move between two signals */
  function signals() {
    var rows = LAND.examples || [], r = rows.filter(function (x) { return x.t === at; })[0] || rows[0];
    if (!r) return;
    var move = function (x) { return '<b class="' + toneOf(x.move) + '">' + signed(x.move, 0) + "%</b>"; };
    $("sigList").innerHTML = rows.map(function (x) {
      return '<button type="button" data-t="' + esc(x.t) + '" aria-pressed="' + (x === r) + '">' + logo(x.t) + "<span><strong>" + esc(x.t) + "</strong><small>" + esc(x.n) + "</small></span>" +
        line(x.c.filter(function (v, k) { return k % 9 === 0; }), 90, 26, x.move > 0 ? "up" : "down") + "<span>" + move(x) + "</span></button>";
    }).join("");
    $("sigList").querySelectorAll("button").forEach(function (b) { b.onclick = function () { at = b.dataset.t; signals(); }; });
    $("sigHead").innerHTML = logo(r.t) + "<strong>" + esc(r.t) + "</strong><span>" + esc(r.n) + "</span><small>" + r.from + " → " + r.to + "</small>" + move(r);
    var day = Date.parse(r.d0), days = [r.d0].concat(r.gaps.split("").map(function (g) { day += g * 864e5; return new Date(day).toISOString().slice(0, 10); }));
    plot("sigChart", { name: r.t, d: days, v: r.c, marks: r.m, h: tall(400, 240), fmt: money });
  }

  /* ------------------------------------------------------------------ results */
  /* twelve past signals; every so often one tile flashes and shows another company */
  var WINS = window.DIPGOD_WINS || [], calm = window.matchMedia("(prefers-reduced-motion: reduce)"), shown = [], hold = false;
  function tile(r) {
    var up = r[2] > 0;
    return '<a class="win ' + (up ? "up" : "down") + '" href="app.html#/overview?s=' + encodeURIComponent(r[0]) + '" title="' + r[3] + " → " + r[4] + '"><span>' + logo(r[0]) + "<strong>" + esc(r[0]) +
      "</strong></span><b>" + (up ? "+" : "−") + Math.abs(r[2]) + "%</b><small>" + esc(t("w." + r[1])) + "</small></a>";
  }
  function results() {
    var box = $("resGrid");
    if (WINS.length < 12) { $("results").hidden = true; return; }
    if (!shown.length) {
      shown = WINS.slice(0, 12);
      seen(box, function (on) { box.live = on; });
      ["pointerenter", "focusin"].forEach(function (e) { box.addEventListener(e, function () { hold = true; }); });
      ["pointerleave", "focusout"].forEach(function (e) { box.addEventListener(e, function () { hold = false; }); });
      setInterval(swap, 1500);
    }
    box.innerHTML = shown.map(tile).join("");
  }
  function swap() {
    var box = $("resGrid"), rest = WINS.filter(function (r) { return shown.indexOf(r) < 0; });
    if (!box.live || hold || calm.matches || document.hidden || !rest.length) return;
    var next = rest[Math.floor(Math.random() * rest.length)], old = box.children, k;
    do { k = Math.floor(Math.random() * 12); } while (k === swap.last);
    swap.last = k;
    var img = new Image(), put = function () {
      if (hold || shown.indexOf(next) >= 0) return;
      shown[k] = next;
      old[k].outerHTML = tile(next);
      old[k].classList.add("new");
    };
    img.onload = img.onerror = put;          // the new logo is there when the tile changes
    img.src = "assets/logos/" + encodeURIComponent(next[0]) + ".webp";
  }
  function seen(el, fn) { new IntersectionObserver(function (e) { fn(e[e.length - 1].isIntersecting); }).observe(el); }

  /* ------------------------------------------------------------------ watch */
  /* one dot for every stock and ETF followed; the ones with a signal this week stand out by logo */
  function watch() {
    var w = LAND.week, box = $("wtField");
    if (!w || !w.k) { $("watch").hidden = true; return; }
    if (box.firstChild) return;
    box.innerHTML = '<canvas aria-hidden="true"></canvas>' + w.top.map(function (r) {
      return '<a class="' + (r[1] === "buy" ? "up" : "down") + '" href="app.html#/overview?s=' + encodeURIComponent(r[0]) + '" aria-label="' + esc(r[0]) + '" title="' + esc(r[0]) + '">' + logo(r[0]) + "</a>";
    }).join("");
    var cv = box.firstChild, c = cv.getContext("2d"), all = STATS.instruments, gap, cols, W, H, on = false, last = 0;
    /* a fixed scatter: the logos take cells of a coarse grid, in an order that looks random */
    var rnd = function (k) { var x = Math.sin(k * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
    function size() {
      W = box.clientWidth;
      var small = W < 600, n = w.top.length, gx = small ? 6 : 12;
      gap = Math.sqrt(W * (small ? W * 1.15 : W * .32) / all);
      cols = Math.floor(W / gap); gap = W / cols;
      H = Math.ceil(all / cols) * gap;
      box.style.height = H + "px";
      var gy = Math.max(Math.ceil(n / gx), small ? 7 : 4), cells = [];
      for (var i = 0; i < gx * gy; i++) cells.push(i);
      cells.sort(function (a, b) { return rnd(a) - rnd(b); });
      var cw = W / gx, ch = H / gy, d = small ? 26 : 34;
      box.querySelectorAll("a").forEach(function (a, k) {
        var q = cells[k];
        a.style.left = ((q % gx) * cw + d / 2 + 5 + rnd(k + 90) * Math.max(0, cw - d - 10)).toFixed(1) + "px";
        a.style.top = (Math.floor(q / gx) * ch + d / 2 + 5 + rnd(k + 300) * Math.max(0, ch - d - 10)).toFixed(1) + "px";
        a.style.animationDelay = (.2 + rnd(k + 50) * 1.4).toFixed(2) + "s";
      });
      var r = Math.min(2, window.devicePixelRatio || 1);
      cv.width = W * r; cv.height = H * r;
      c.setTransform(r, 0, 0, r, 0, 0);
      draw(last);
    }
    /* a band of light passes over the dots, like a scan */
    function draw(ms) {
      var at = ms / 4200 % 1.4 * W - W * .2, s = Math.max(1.6, gap * .2);
      c.clearRect(0, 0, W, H);
      c.fillStyle = getComputedStyle(box).color;
      for (var k = 0; k < all; k++) {
        var x = (k % cols + .5) * gap, y = (Math.floor(k / cols) + .5) * gap, near = calm.matches ? 0 : Math.max(0, 1 - Math.abs(x + y * .25 - at) / (W * .12));
        c.globalAlpha = .4 + near * .6;
        c.fillRect(x - s / 2, y - s / 2, s, s);
      }
    }
    function tick(ms) {
      if (!on || calm.matches) return;
      if (ms - last > 40) { last = ms; draw(ms); }
      requestAnimationFrame(tick);
    }
    new ResizeObserver(function () { if (box.clientWidth !== W) size(); }).observe(box);
    new MutationObserver(function () { draw(last); }).observe(document.documentElement, { attributeFilter: ["data-theme"] });
    seen(box, function (v) { var was = on; on = v; if (on) box.classList.add("on"); if (on && !was) requestAnimationFrame(tick); });
    size();
  }

  /* ------------------------------------------------------------------ alerts */
  function mail() {
    var rows = LAND.mail || [];
    if (!rows.length) return;
    var ico = function (n) { return '<svg class="i" aria-hidden="true"><use href="#i-' + n + '"></use></svg>'; };
    var day = new Intl.DateTimeFormat(lang, { month: "short", day: "numeric", timeZone: "UTC" }).format(Date.parse(LAND.as_of));
    var group = function (kind, key, cls) {
      var xs = rows.filter(function (r) { return r.k[0] === kind; });
      return xs.length ? '<h4 class="' + cls + '">' + esc(t(key)) + "</h4>" + xs.map(function (r) {
        return '<div class="ml-r">' + logo(r.t) + "<span><strong>" + esc(r.t) + "</strong><small>" + esc(r.n) + "</small></span><span><b>" + money(r.px) + '</b><small class="' + toneOf(r.chg) + '">' + signed(r.chg, 2) + "%</small></span></div>";
      }).join("") : "";
    };
    $("pvMail").innerHTML = '<div class="ml-bar">' + ico("envelope") + "<b>" + esc(t("em.inbox")) + "</b><em>1</em><span>" + ico("archive") + ico("trash") + "</span></div>" +
      '<div class="ml-in"><h3>' + esc(t("em.subject").replace("{names}", rows.map(function (r) { return r.t; }).join(", "))) + "</h3>" +
      '<div class="ml-from"><svg class="mark" viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M0 0h40v40H0z" fill="#16171a"/><path d="M11 14l8 12" stroke="#fff" stroke-width="3.4"/><path d="M17.8 27.4L30 13" stroke="#00c104" stroke-width="3.4"/></svg><span><strong>DipGod</strong> <small>&lt;alerts@dipgod.com&gt;</small><small>' + esc(t("em.me")) + "</small></span><time>" + day + "</time></div>" +
      "<p>" + esc(t("em.intro")) + "</p>" + group("low", "scr.buy", "up") + group("over", "scr.sell", "down") +
      '<p class="ml-foot"><u>' + esc(t("em.open")) + "</u><small><u>" + esc(t("em.unsub")) + '</u></small></p><div class="ml-act"><span>' + ico("reply") + esc(t("em.reply")) + "</span><span>" + ico("forward") + esc(t("em.fwd")) + "</span></div></div>";
  }

  /* ------------------------------------------------------------------ previews */
  /* every card shows the page it opens, drawn from the same day's data */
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

  function heat(v) {
    if (v == null) return "transparent";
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

  function previews() {
    if (LAND.filer) {
      $("pvHoldings").innerHTML = '<div class="pv-h"><strong>' + esc(LAND.filer.name) + "</strong><small>" + LAND.filer.quarter + "</small></div>" +
        bars(LAND.filer.top.map(function (p) { return { n: p.t, v: p.w, c: "var(--alt)", t: p.w.toFixed(1) + "%" }; }), LAND.filer.top[0].w);
      falls();
    }

    $("pvIndicators").innerHTML = '<div class="pv-tiles">' + ["cpi_yoy", "unrate", "netliq", "hy_oas", "breadth_200", "oil"].map(byId).filter(Boolean).map(function (i) {
      return "<div><span>" + esc(indName(i)) + "</span><strong>" + value(i) + "</strong>" + line(i.spark, 100, 26, i.chg === "pct" ? dir(i.spark) : "", Z.of(i.id)) + "</div>";
    }).join("") + "</div>";

    var secs = (SEC.sectors || []).filter(function (x) { return x.rel && x.rel.m3 != null; }).sort(function (a, b) { return b.rel.m3 - a.rel.m3; });
    $("pvSectors").innerHTML = '<div class="pv-h"><strong>' + esc(t("sectors.vs")) + "</strong></div>" + bars(secs.map(function (x) {
      return { n: sector(x.name), v: x.rel.m3, c: x.rel.m3 < 0 ? "var(--bear-fill)" : "var(--bull-fill)", t: signed(x.rel.m3, 1) + "%" };
    }), Math.max.apply(null, secs.map(function (x) { return Math.abs(x.rel.m3); })), true);

    var cols = [["d", "1D"], ["w", "1W"], ["m", "1M"], ["m3", "3M"]];
    $("pvGlobal").innerHTML = '<table class="pv-heat"><thead><tr><th></th>' + cols.map(function (c) { return "<th>" + c[1] + "</th>"; }).join("") + "</tr></thead><tbody>" +
      (GLO.markets || []).slice().sort(function (a, b) { return b.ret.m - a.ret.m; }).slice(0, 10).map(function (m) {
        return "<tr><td>" + esc(m.index) + "</td>" + cols.map(function (c) {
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
      }).join("") + '</svg><div class="pv-x"><span>' + pts[0][0] + "</span><span>" + pts[pts.length - 1][0] + "</span></div>" +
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
  var rz = 0;
  window.addEventListener("resize", function () {
    clearTimeout(rz);
    rz = setTimeout(function () { drawn.slice().forEach(function (x) { if ($(x.id).clientWidth !== x.w) { x.o.h = tall(400, 240); plot(x.id, x.o); } }); }, 140);
  });
})();
