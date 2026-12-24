/* Landing page: copy, theme/language menus and live numbers.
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
  var LANG_KEY = "dipgod.lang";
  var THEME_KEY = "dipgod.theme";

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
  var KEYS = ("hero.h hero.sub cta.signals cta.open cta.note nav.market nav.tools nav.alerts st.hold st.day mk.h mk.sub mk.cta zn.h zn.sub zn.cta al.h al.sub al.1 al.2 al.3 al.cta em.subject em.intro mod.h mod.sectors mod.global mod.holdings mod.crypto mod.research mod.indicators end.h f.product f.markets f.browse f.company f.contact").split(" ");
  var COPY = {
    "en": [
      "Buy and sell signals for US stocks, every trading day",
      "{n} stocks and ETFs checked after each close. Open any of them to see where the signals fell on its chart.",
      "See today's signals",
      "Open DipGod",
      "Free to use",
      "Market",
      "Tools",
      "Alerts",
      "Institutions tracked",
      "Updated after the close",
      "Know what kind of market you are buying into",
      "One score from 0 to 100 for the whole US market, back to 1975.",
      "Open the market overview",
      "See when an indicator has gone too far",
      "Every gauge marks its own danger and calm zones, and the line lights up when it enters one.",
      "Browse all {i} indicators",
      "Follow your stocks. Get one email when they signal.",
      "Star the stocks you own or want to own.",
      "Your list on every device",
      "One email a day at most, only when there is a new signal",
      "Your holdings next to today's signals",
      "Start a watchlist",
      "New signals: {names}",
      "Stocks on your watchlist with a new signal at the close:",
      "Everything around the trade",
      "Which sectors lead, which fade.",
      "World indices and currencies side by side.",
      "What {h} large managers hold and what they changed.",
      "Fear and greed, market share and leverage.",
      "How past falls played out, day by day.",
      "Rates, inflation, credit, breadth and volatility.",
      "See which stocks turned today",
      "Product",
      "Markets",
      "Browse",
      "Company",
      "Contact"
    ],
    "zh-TW": [
      "美股買賣訊號，每個交易日更新",
      "每天收盤後檢查 {n} 檔股票與 ETF，點開就能在走勢圖上看到每一次買點和賣點。",
      "查看今日訊號",
      "開啟 DipGod",
      "免費使用",
      "市場",
      "工具",
      "提醒",
      "追蹤機構",
      "收盤後更新",
      "買之前，先看清市場",
      "整個美股市場濃縮成 0 到 100 的一個分數，資料回溯至 1975 年。",
      "查看市場總覽",
      "指標過高過低，一眼看出",
      "每個指標都標出過熱與低迷區間，曲線一進入就亮起。",
      "瀏覽全部 {i} 個指標",
      "關注你的股票，有訊號就收到郵件",
      "把持有的、想買的股票加上星號。",
      "自選股在所有裝置同步",
      "每天最多一封，有新訊號才寄",
      "持股旁邊直接看到今日訊號",
      "建立自選股",
      "新訊號：{names}",
      "你的自選股在收盤時出現新訊號：",
      "交易需要的，都在這裡",
      "哪些板塊領漲，哪些轉弱。",
      "全球股指與匯率並排比較。",
      "{h} 家大型機構持有什麼、換了什麼。",
      "恐懼與貪婪、市值占比與槓桿。",
      "歷次下跌怎麼走，逐日對照。",
      "利率、通膨、信用、市場寬度與波動率。",
      "看看今天哪些股票轉向",
      "產品",
      "市場",
      "瀏覽",
      "公司",
      "聯絡我們"
    ],
    "ja": [
      "米国株の売買シグナルを毎営業日お届け",
      "毎日の引け後に {n} 銘柄の株式と ETF をチェック。チャート上で過去の売買ポイントも確認できます。",
      "今日のシグナルを見る",
      "DipGod を開く",
      "無料で使えます",
      "市場",
      "ツール",
      "通知",
      "追跡中の機関投資家",
      "引け後に更新",
      "買う前に、相場の状態を知る",
      "米国市場全体を 0〜100 のスコアで表示。1975 年からの推移も見られます。",
      "市場の概要を開く",
      "行きすぎた指標がひと目でわかる",
      "各指標に過熱と低迷のゾーンを表示。ラインが入ると色が変わります。",
      "全 {i} 指標を見る",
      "気になる銘柄にシグナルが出たらメールで通知",
      "保有銘柄や狙っている銘柄に星をつけるだけ。",
      "リストはすべての端末で同期",
      "メールは 1 日最大 1 通、新しいシグナルがある日だけ",
      "保有銘柄の横に今日のシグナルを表示",
      "ウォッチリストを作る",
      "新しいシグナル：{names}",
      "ウォッチリストの銘柄に新しいシグナルが出ました。",
      "取引に必要な情報をひとつに",
      "強いセクターと弱いセクターがわかる。",
      "世界の株価指数と為替を並べて比較。",
      "大手 {h} 社の保有銘柄と売買の変化。",
      "恐怖・強欲指数、市場シェア、レバレッジ。",
      "過去の下落を日ごとに比較。",
      "金利、インフレ、信用、騰落、ボラティリティ。",
      "今日転換した銘柄を見る",
      "製品",
      "市場",
      "一覧",
      "会社情報",
      "お問い合わせ"
    ],
    "ko": [
      "미국 주식 매수·매도 신호, 매 거래일 업데이트",
      "장 마감 후 {n}개 주식과 ETF를 점검합니다. 종목을 열면 차트에서 과거 신호를 모두 볼 수 있습니다.",
      "오늘의 신호 보기",
      "DipGod 열기",
      "무료로 이용",
      "시장",
      "도구",
      "알림",
      "추적 기관",
      "장 마감 후 업데이트",
      "사기 전에 시장부터 확인하세요",
      "미국 시장 전체를 0에서 100까지 한 점수로. 1975년부터의 기록을 볼 수 있습니다.",
      "시장 개요 열기",
      "지나치게 오르거나 내린 지표를 한눈에",
      "지표마다 과열과 침체 구간이 표시되고, 선이 들어가면 색이 바뀝니다.",
      "지표 {i}개 모두 보기",
      "관심 종목에 신호가 뜨면 이메일로 받으세요",
      "보유 중이거나 사고 싶은 종목에 별표를 누르세요.",
      "모든 기기에서 목록 동기화",
      "하루 최대 한 통, 새 신호가 있을 때만",
      "보유 종목 옆에 오늘의 신호 표시",
      "관심 목록 만들기",
      "새 신호: {names}",
      "관심 종목에 새 신호가 나왔습니다:",
      "거래에 필요한 모든 것",
      "강한 섹터와 약해지는 섹터.",
      "세계 지수와 환율을 나란히 비교.",
      "대형 기관 {h}곳의 보유 종목과 변화.",
      "공포와 탐욕, 점유율, 레버리지.",
      "과거 하락장을 하루 단위로 비교.",
      "금리, 물가, 신용, 시장 폭, 변동성.",
      "오늘 방향을 바꾼 종목 보기",
      "제품",
      "시장",
      "둘러보기",
      "회사",
      "문의"
    ],
    "de": [
      "Kauf- und Verkaufssignale für US-Aktien, an jedem Handelstag",
      "{n} Aktien und ETFs, geprüft nach jedem Börsenschluss. Im Chart siehst du, wo die Signale lagen.",
      "Signale von heute",
      "DipGod öffnen",
      "Kostenlos nutzbar",
      "Markt",
      "Werkzeuge",
      "Hinweise",
      "Institutionen im Blick",
      "Update nach Börsenschluss",
      "Wisse, in welchen Markt du kaufst",
      "Ein Wert von 0 bis 100 für den gesamten US-Markt, zurück bis 1975.",
      "Marktüberblick öffnen",
      "Sieh sofort, wann ein Indikator zu weit läuft",
      "Jeder Indikator zeigt seine Stress- und Ruhezonen. Die Linie leuchtet auf, sobald sie eine erreicht.",
      "Alle {i} Indikatoren ansehen",
      "Folge deinen Aktien. Eine E-Mail, wenn es ein Signal gibt.",
      "Markiere Aktien, die du hast oder haben willst.",
      "Deine Liste auf jedem Gerät",
      "Höchstens eine E-Mail am Tag, nur bei neuen Signalen",
      "Deine Bestände neben den Signalen von heute",
      "Watchlist anlegen",
      "Neue Signale: {names}",
      "Aktien auf deiner Watchlist mit neuem Signal zum Schluss:",
      "Alles rund um den Trade",
      "Welche Sektoren führen, welche nachlassen.",
      "Weltindizes und Währungen im Vergleich.",
      "Was {h} große Verwalter halten und ändern.",
      "Angst und Gier, Marktanteile und Hebel.",
      "Frühere Einbrüche, Tag für Tag.",
      "Zinsen, Inflation, Kredit, Breite und Volatilität.",
      "Sieh, welche Aktien heute gedreht haben",
      "Produkt",
      "Märkte",
      "Stöbern",
      "Unternehmen",
      "Kontakt"
    ],
    "fr": [
      "Signaux d'achat et de vente sur les actions US, chaque jour de bourse",
      "{n} actions et ETF analysés après chaque clôture. Ouvrez une valeur pour voir ses signaux sur le graphique.",
      "Voir les signaux du jour",
      "Ouvrir DipGod",
      "Gratuit",
      "Marché",
      "Outils",
      "Alertes",
      "Institutions suivies",
      "Mis à jour après la clôture",
      "Sachez dans quel marché vous achetez",
      "Un score de 0 à 100 pour tout le marché américain, depuis 1975.",
      "Ouvrir la vue du marché",
      "Repérez un indicateur allé trop loin",
      "Chaque indicateur affiche ses zones de tension et de calme. La courbe s'illumine dès qu'elle y entre.",
      "Parcourir les {i} indicateurs",
      "Suivez vos actions. Un e-mail dès qu'un signal apparaît.",
      "Marquez d'une étoile les actions que vous avez ou visez.",
      "Votre liste sur tous vos appareils",
      "Un e-mail par jour au plus, seulement en cas de nouveau signal",
      "Vos positions à côté des signaux du jour",
      "Créer ma liste",
      "Nouveaux signaux : {names}",
      "Valeurs de votre liste avec un nouveau signal à la clôture :",
      "Tout ce qui entoure le trade",
      "Les secteurs qui mènent, ceux qui faiblissent.",
      "Indices mondiaux et devises côte à côte.",
      "Ce que détiennent {h} grands gérants, et ce qu'ils changent.",
      "Peur et avidité, parts de marché et levier.",
      "Les baisses passées, jour par jour.",
      "Taux, inflation, crédit, largeur et volatilité.",
      "Voyez quelles actions ont tourné aujourd'hui",
      "Produit",
      "Marchés",
      "Parcourir",
      "Société",
      "Contact"
    ],
    "nl": [
      "Koop- en verkoopsignalen voor Amerikaanse aandelen, elke handelsdag",
      "{n} aandelen en ETF's, gecontroleerd na elk slot. Open er een en zie waar de signalen in de grafiek vielen.",
      "Bekijk de signalen van vandaag",
      "Open DipGod",
      "Gratis te gebruiken",
      "Markt",
      "Hulpmiddelen",
      "Meldingen",
      "Instellingen gevolgd",
      "Bijgewerkt na het slot",
      "Weet in wat voor markt je koopt",
      "Eén score van 0 tot 100 voor de hele Amerikaanse markt, terug tot 1975.",
      "Open het marktoverzicht",
      "Zie wanneer een indicator te ver is gegaan",
      "Elke indicator toont zijn stress- en rustzone. De lijn licht op zodra hij er een bereikt.",
      "Bekijk alle {i} indicatoren",
      "Volg je aandelen. Eén e-mail zodra er een signaal is.",
      "Geef een ster aan aandelen die je hebt of wilt kopen.",
      "Je lijst op elk apparaat",
      "Hooguit één e-mail per dag, alleen bij een nieuw signaal",
      "Je posities naast de signalen van vandaag",
      "Maak een watchlist",
      "Nieuwe signalen: {names}",
      "Aandelen op je watchlist met een nieuw signaal bij het slot:",
      "Alles rond de trade",
      "Welke sectoren leiden en welke verzwakken.",
      "Wereldindices en valuta naast elkaar.",
      "Wat {h} grote beheerders bezitten en wijzigen.",
      "Angst en hebzucht, marktaandeel en hefboom.",
      "Eerdere dalingen, dag voor dag.",
      "Rente, inflatie, krediet, breedte en volatiliteit.",
      "Zie welke aandelen vandaag zijn gedraaid",
      "Product",
      "Markten",
      "Bladeren",
      "Bedrijf",
      "Contact"
    ],
    "es": [
      "Señales de compra y venta para acciones de EE. UU., cada día de mercado",
      "{n} acciones y ETF revisados tras cada cierre. Abre cualquiera y mira en su gráfico dónde cayeron las señales.",
      "Ver las señales de hoy",
      "Abrir DipGod",
      "Uso gratuito",
      "Mercado",
      "Herramientas",
      "Alertas",
      "Instituciones seguidas",
      "Actualizado tras el cierre",
      "Conoce el mercado en el que compras",
      "Una puntuación de 0 a 100 para todo el mercado de EE. UU., desde 1975.",
      "Abrir el resumen del mercado",
      "Detecta cuándo un indicador ha ido demasiado lejos",
      "Cada indicador marca sus zonas de tensión y de calma. La línea se ilumina al entrar en una.",
      "Ver los {i} indicadores",
      "Sigue tus acciones. Un correo cuando haya señal.",
      "Marca con una estrella las que tienes o quieres comprar.",
      "Tu lista en todos tus dispositivos",
      "Un correo al día como máximo, solo si hay señal nueva",
      "Tus posiciones junto a las señales de hoy",
      "Crear mi lista",
      "Nuevas señales: {names}",
      "Acciones de tu lista con una señal nueva al cierre:",
      "Todo lo que rodea a la operación",
      "Qué sectores lideran y cuáles flojean.",
      "Índices mundiales y divisas, lado a lado.",
      "Qué tienen {h} grandes gestoras y qué cambiaron.",
      "Miedo y codicia, cuota de mercado y apalancamiento.",
      "Las caídas pasadas, día a día.",
      "Tipos, inflación, crédito, amplitud y volatilidad.",
      "Mira qué acciones giraron hoy",
      "Producto",
      "Mercados",
      "Explorar",
      "Empresa",
      "Contacto"
    ]
  };

  var LOCALES = I18N.locales;
  var lang = "en";
  try { lang = localStorage.getItem(LANG_KEY) || "en"; } catch (e) {}
  if (!COPY[lang]) lang = "en";

  function t(key) {
    var at = KEYS.indexOf(key);
    if (at >= 0) return fill(COPY[lang][at]);
    var pick = function (l) { return ((I18N.ui || {})[l] || {})[key] || ((I18N.extra || {})[l] || {})[key]; };
    return pick(lang) || pick("en") || key;
  }

  function fill(str) {
    var num = function (v) { return v == null ? "—" : Number(v).toLocaleString("en-US"); };
    return str.replace(/\{i\}/g, num(STATS.indicators)).replace(/\{n\}/g, num(STATS.instruments)).replace(/\{h\}/g, num(STATS.holders));
  }

  function indName(i) {
    return (NAMES[lang] || {})[i.id] || (NAMES.en || {})[i.id] || i.name;
  }

  function applyLang(code) {
    lang = COPY[code] ? code : "en";
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    paint();
  }

  // counts in the HTML are placeholders; the pipeline's figures replace them
  function applyStats() {
    document.querySelectorAll("[data-stat]").forEach(function (el) {
      var v = STATS[el.getAttribute("data-stat")];
      if (typeof v === "number") el.textContent = v.toLocaleString("en-US");
    });
  }

  function paint() {
    var meta = LOCALES.filter(function (l) { return l.code === lang; })[0] || {};
    document.documentElement.lang = lang;
    document.documentElement.dir = meta.dir || "ltr";
    document.querySelectorAll("[data-l]").forEach(function (el) { el.textContent = t(el.getAttribute("data-l")); });
    applyStats();
    var day = STATS.as_of || String(CAT.generated_at || "").slice(0, 10);
    $("footStamp").textContent = day;
    buildLangMenu();
    buildThemeMenu();
    signals();
    market();
    zones();
    mail();
    previews();
    document.dispatchEvent(new Event("dipgod:lang"));
  }

  /* ------------------------------------------------------------------ menus */
  function closeAll() {
    document.querySelectorAll(".pop.open").forEach(function (p) { p.classList.remove("open"); });
    document.querySelectorAll("[aria-expanded='true']").forEach(function (b) {
      b.setAttribute("aria-expanded", "false");
    });
  }

  function wireMenu(btnId, menuId, build) {
    var btn = $(btnId), menu = $(menuId);
    if (!btn || !menu) return;
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = menu.classList.contains("open");
      closeAll();
      if (!open) {
        build();
        menu.classList.add("open");
        btn.setAttribute("aria-expanded", "true");
      }
    });
    menu.addEventListener("click", function (e) { e.stopPropagation(); });
  }

  document.addEventListener("click", closeAll);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeAll(); });

  function tick() { return '<svg class="i i-14 tick"><use href="#i-check"></use></svg>'; }

  function buildLangMenu() {
    var menu = $("lpLangMenu");
    if (!menu) return;
    menu.innerHTML = LOCALES.map(function (l) {
      return '<button class="pop-item" role="menuitemradio" aria-checked="' +
        (l.code === lang) + '" data-code="' + l.code + '">' +
        "<span>" + esc(l.label) + "</span>" + tick() + "</button>";
    }).join("");
    menu.querySelectorAll("[data-code]").forEach(function (b) {
      b.addEventListener("click", function () { applyLang(b.dataset.code); closeAll(); });
    });
  }

  function themePref() {
    try { return localStorage.getItem(THEME_KEY) || "system"; } catch (e) { return "system"; }
  }
  function resolved(pref) {
    if (pref === "light" || pref === "dark") return pref;
    return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function applyTheme(pref) {
    document.documentElement.dataset.theme = resolved(pref);
    try { localStorage.setItem(THEME_KEY, pref); } catch (e) {}
    var btn = $("lpThemeBtn");
    if (btn) {
      var ico = pref === "light" ? "sun" : pref === "dark" ? "moon" : "monitor";
      btn.innerHTML = '<svg class="i"><use href="#i-' + ico + '"></use></svg>';
    }
  }
  function buildThemeMenu() {
    var menu = $("lpThemeMenu");
    if (!menu) return;
    var cur = themePref();
    var opts = [["system", t("theme.system"), "monitor"], ["light", t("theme.light"), "sun"], ["dark", t("theme.dark"), "moon"]];
    menu.innerHTML = opts.map(function (o) {
      return '<button class="pop-item" role="menuitemradio" aria-checked="' + (o[0] === cur) +
        '" data-theme-pref="' + o[0] + '"><svg class="i i-14"><use href="#i-' + o[2] +
        '"></use></svg><span>' + o[1] + "</span>" + tick() + "</button>";
    }).join("");
    menu.querySelectorAll("[data-theme-pref]").forEach(function (b) {
      b.addEventListener("click", function () {
        applyTheme(b.dataset.themePref);
        buildThemeMenu();
        closeAll();
      });
    });
  }

  /* ------------------------------------------------------------------ charts */
  /* `o`: d dates, v values, h height, zones, ma a second line, marks [[index, side]],
     lo/hi fixed scale, tone "up" or "down", fmt. Redrawn when the width changes. */
  var Z = window.DIPGOD_ZONES, drawn = [];
  function plot(id, o) {
    var host = $(id), W = Math.max(280, host.clientWidth), H = o.h, T = 14, B = 24, R = 52, n = o.v.length;
    drawn = drawn.filter(function (x) { return x.id !== id; }).concat({ id: id, o: o, w: host.clientWidth });
    var zs = o.zones || [], all = o.v.concat((o.ma || []).filter(function (x) { return x != null; }));
    var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), pad = (hi - lo) * .08 || 1, r = Z.reach(zs, lo - pad, hi + pad);
    lo = o.lo == null ? r[0] : o.lo; hi = o.hi == null ? r[1] : o.hi;
    var ms = o.d.map(function (x) { return Date.parse(x + "T00:00:00Z"); }), t0 = ms[0], t1 = ms[n - 1];
    var X = function (k) { return (ms[k] - t0) / (t1 - t0) * (W - R); }, Y = function (v) { return T + (hi - v) / (hi - lo) * (H - T - B); };
    var path = function (v) { var on = false; return v.map(function (y, k) { if (y == null) { on = false; return ""; } var s = (on ? "L" : "M") + X(k).toFixed(1) + "," + Y(y).toFixed(1); on = true; return s; }).join(""); };
    var d = path(o.v), f = o.fmt || function (v) { return v.toFixed(0); }, box = { d: d, Y: Y, x0: 0, x1: W - R, top: T, bottom: H - B, loc: lang, fmt: function (v) { return String(v); } };
    var zp = Z.paint(zs, box), last = o.v[n - 1], z = Z.hit(zs, last), ink = z ? "var(--" + z.tone + ")" : o.tone ? "var(--" + (o.tone === "up" ? "bull" : "bear") + ")" : "var(--ink)";
    var stroke = o.tone ? "var(--" + (o.tone === "up" ? "bull" : "bear") + "-fill)" : "var(--ink)";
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
      var mf = new Intl.DateTimeFormat(lang, { month: "short", timeZone: "UTC" }), gap = W < 520 ? 3 : 2;
      o.d.forEach(function (x, k) {
        var key = x.slice(0, 7);
        if (seen[key]) return;
        seen[key] = 1;
        if (k && +x.slice(5, 7) % gap === 0 && X(k) > 14 && X(k) < W - R - 14) s += '<text x="' + X(k).toFixed(1) + '" y="' + (H - 5) + '" text-anchor="middle">' + mf.format(ms[k]) + "</text>";
      });
    }
    if (!zs.length) s += '<path d="' + d + "L" + (W - R) + "," + (H - B) + "L0," + (H - B) + 'Z" fill="' + stroke + '" opacity=".1"/>';
    if (o.ma) s += '<path class="ma" d="' + path(o.ma) + '"/>';
    s += '<path class="ln" d="' + d + '" stroke="' + stroke + '"/>' + zp.over + Z.labels(zs, box);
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
  function tabs(id, rows, now, pick) {
    $(id).innerHTML = rows.map(function (r) { return '<button type="button" data-k="' + r[0] + '" aria-pressed="' + (r[0] === now) + '">' + r[1] + "</button>"; }).join("");
    $(id).querySelectorAll("button").forEach(function (b) { b.onclick = function () { pick(b.dataset.k); }; });
  }

  /* ------------------------------------------------------------------ signals */
  var side = "buy", at = null;
  var kindTags = function (r) {
    return r.k.map(function (k) { return '<em class="sig-tag ' + (k === "strong" ? "up" : "down") + '">' + esc(t("scr.sig." + k)) + "</em>"; }).join("");
  };
  function signals() {
    if (!LAND.top) return;
    var isBuy = function (r) { return r.k[0] === "strong"; };
    var rows = LAND.top.filter(function (r) { return isBuy(r) === (side === "buy"); });
    if (!rows.length) { side = side === "buy" ? "sell" : "buy"; rows = LAND.top; }
    var r = rows.filter(function (x) { return x.t === at; })[0] || rows[0];
    $("sigDate").textContent = LAND.as_of;
    tabs("sigTabs", [["buy", esc(t("scr.buy")) + ' <i class="up">' + LAND.buy + "</i>"], ["sell", esc(t("scr.sell")) + ' <i class="down">' + LAND.sell + "</i>"]], side, function (k) { side = k; at = null; signals(); });
    $("sigList").innerHTML = rows.map(function (x) {
      return '<button type="button" data-t="' + esc(x.t) + '" aria-pressed="' + (x === r) + '"><span><strong>' + esc(x.t) + "</strong><small>" + esc(x.n) + "</small></span>" +
        line(x.spark, 90, 26, x.spark[x.spark.length - 1] >= x.spark[0] ? "up" : "down") + "<span><b>" + money(x.px) + '</b><small class="' + toneOf(x.chg) + '">' + signed(x.chg, 2) + "%</small></span></button>";
    }).join("") + '<a href="app.html#/screener">' + esc(t("scr.tab.all")) + "</a>";
    $("sigList").querySelectorAll("button").forEach(function (b) { b.onclick = function () { at = b.dataset.t; signals(); }; });
    $("sigHead").innerHTML = "<strong>" + esc(r.t) + "</strong><span>" + esc(r.n) + "</span>" + kindTags(r) + "<b>" + money(r.px) + '</b><b class="' + toneOf(r.chg) + '">' + signed(r.chg, 2) + "%</b>";
    var dates = r.d || LAND.days, lead = r.c.length - dates.length, ma = [];
    for (var i = lead; i < r.c.length; i++) ma.push(r.c.slice(i - 49, i + 1).reduce(function (a, b) { return a + b; }, 0) / 50);
    plot("sigChart", { name: r.t, d: dates, v: r.c.slice(lead), ma: ma, marks: r.m, h: tall(344, 240), fmt: money });
  }

  /* ------------------------------------------------------------------ market */
  /* the file keeps daily points for recent years and monthly ones before that;
     one resolution throughout, or the recent years look falsely volatile */
  function monthly(pts) {
    return pts.filter(function (p, k) { return !pts[k + 1] || pts[k + 1][0].slice(0, 7) !== p[0].slice(0, 7); });
  }
  var ends = function (pts, k) { return pts.map(function (p) { return p[k]; }); };
  function market() {
    var comp = CAT.composite;
    if (!comp) return;
    var zone = Math.min(4, Math.max(0, Math.floor(comp.score / 20))), pts = monthly(comp.series);
    $("heroScore").textContent = Math.round(comp.score);
    $("heroRegime").textContent = t("z" + zone);
    $("heroRegime").style.color = "var(--z" + zone + ")";
    plot("heroChart", { name: t("comp.name"), d: ends(pts, 0), v: ends(pts, 1), zones: Z.of("composite"), lo: 0, hi: 100, h: tall(400, 260) });
  }

  /* ------------------------------------------------------------------ zones */
  /* the whole series is fetched only when its tab is opened */
  var GAUGES = ["vix", "spx_rsi", "breadth_200", "t10y2y", "crypto_fng"], gauge = "vix";
  function zones() {
    var i = byId(gauge);
    if (!i) return;
    tabs("znTabs", GAUGES.map(byId).filter(Boolean).map(function (x) { return [x.id, esc(indName(x))]; }), gauge, function (k) { gauge = k; zones(); });
    var ser = (window.DIPGOD_SERIES || {})[gauge], id = gauge;
    var z = Z.hit(Z.of(id), i.latest.value);
    $("znHead").innerHTML = "<strong>" + esc(indName(i)) + "</strong>" + (z ? '<em class="zone-tag ' + z.tone + '">' + esc(Z.name(z.key, lang)) + "</em>" : "") + "<b>" + value(i) + "</b>" + delta(i, "chg_1m").replace(/ class="\w+"/, "") + "<small>1M</small>";
    if (!ser) {
      $("znChart").style.minHeight = tall(380, 260) + "px";
      var sc = document.createElement("script");
      sc.src = "data/series/" + id + ".js";
      sc.onload = function () { if (gauge === id && (window.DIPGOD_SERIES || {})[id]) zones(); };
      document.head.appendChild(sc);
      return;
    }
    var from = String(+i.latest.date.slice(0, 4) - 5) + i.latest.date.slice(4), pts = ser.points.filter(function (p) { return p[0] >= from; });
    plot("znChart", { name: indName(i), d: ends(pts, 0), v: ends(pts, 1), zones: Z.of(id, ser.points), h: tall(380, 260), fmt: function (v) { return v.toFixed(Math.abs(v) < 10 ? 2 : 0); } });
  }

  /* ------------------------------------------------------------------ alerts */
  function mail() {
    if (!LAND.top) return;
    var rows = [LAND.top[0], LAND.top[1], LAND.top[LAND.top.length - 1]].filter(Boolean);
    $("pvMail").innerHTML = '<div class="ml-h"><svg class="mark" viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M0 0h40v40H0z" fill="var(--ink)"/><path d="M7 11l11 17" stroke="var(--bg)" stroke-width="4.4"/><path d="M16.2 30L33 10" stroke="#00c104" stroke-width="4.4"/></svg><span><strong>' +
      esc(t("em.subject").replace("{names}", rows.map(function (r) { return r.t; }).join(", "))) + "</strong><small>DipGod · " + LAND.as_of + "</small></span></div><p>" + esc(t("em.intro")) + "</p>" + rows.map(function (r) {
        return '<div class="ml-r"><span><strong>' + esc(r.t) + "</strong><small>" + esc(r.n) + "</small></span>" + kindTags({ k: r.k.slice(0, 1) }) + "<span><b>" + money(r.px) + '</b><small class="' + toneOf(r.chg) + '">' + signed(r.chg, 2) + "%</small></span></div>";
      }).join("");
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
    return lang === "zh-TW" ? SECTOR_TW[name] || name : name;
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
    $("lpStrip").innerHTML = ["spx", "ndx", "vix", "dgs10", "gold", "btc"].map(byId).filter(Boolean).map(function (i) {
      return '<a href="app.html#/indicators?i=' + i.id + '"><span>' + esc(indName(i)) + "</span><strong>" + value(i) + "</strong>" +
        '<small>' + delta(i, "chg_1m") + " 1M</small>" + line(i.spark, 160, 30, i.chg === "pct" ? dir(i.spark) : "", Z.of(i.id)) + "</a>";
    }).join("");

    if (LAND.top) {
      $("pvHoldings").innerHTML = '<div class="pv-h"><strong>' + esc(LAND.filer.name) + "</strong><small>" + LAND.filer.quarter + "</small></div>" +
        bars(LAND.filer.top.map(function (p) { return { n: p.t, v: p.w, c: "var(--blue)", t: p.w.toFixed(1) + "%" }; }), LAND.filer.top[0].w);
      falls();
    }

    var subs = (CAT.composite || {}).subs || {};
    $("pvOverview").innerHTML = '<div class="pv-parts">' + ["trend", "vol", "sentiment", "macro", "liquidity"].filter(function (k) { return subs[k]; }).map(function (k) {
      var z = Math.min(4, Math.floor(subs[k].score / 20));
      return "<div><span>" + esc((PARTS[lang] || PARTS.en).split("|")[ORDER.indexOf(k)]) + "</span><strong>" + Math.round(subs[k].score) +
        '</strong><small style="color:var(--z' + z + ')">' + esc(t("z" + z)) + '</small><i><u style="width:' + subs[k].score + "%;background:var(--z" + z + ')"></u></i></div>';
    }).join("") + "</div>";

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
  }

  var ORDER = ["trend", "vol", "sentiment", "macro", "liquidity"];
  var PARTS = {
    en: "Trend|Volatility|Positioning|Macro|Liquidity", "zh-TW": "趨勢|波動率|情緒倉位|宏觀信用|流動性",
    ja: "トレンド|ボラティリティ|ポジション|マクロ信用|流動性", ko: "추세|변동성|포지션|거시 신용|유동성",
    de: "Trend|Volatilität|Positionierung|Makro-Kredit|Liquidität", fr: "Tendance|Volatilité|Positionnement|Crédit macro|Liquidité",
    nl: "Trend|Volatiliteit|Positionering|Macrokrediet|Liquiditeit", es: "Tendencia|Volatilidad|Posicionamiento|Crédito macro|Liquidez"
  };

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
    var path = function (v, step) { return v.map(function (y, k) { return (k ? "L" : "M") + X(k * step).toFixed(1) + "," + Y(y).toFixed(1); }).join(""); };
    var s = '<svg class="pv-svg tall" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" aria-hidden="true">';
    [0, 10, 20, 30, 40].forEach(function (v) { s += '<line x1="0" x2="' + W + '" y1="' + Y(-v) + '" y2="' + Y(-v) + '"/>'; });
    LAND.falls.past.forEach(function (p) { s += '<path class="old" d="' + path(p, 2) + '"/>'; });
    s += '<path class="now" d="' + path(now, 1) + '"/></svg>';
    $("pvResearch").innerHTML = '<div class="pv-h"><strong>S&amp;P 500</strong><b class="down">' + signed(now[now.length - 1], 1) + "%</b></div>" + s +
      '<div class="pv-x"><span>0</span><span>' + t("u.d").replace("{n}", 60) + "</span><span>" + t("u.d").replace("{n}", 120) + '</span></div>';
  }

  var SECTOR_TW = {
    "Information Technology": "資訊科技", "Energy": "能源", "Financials": "金融",
    "Health Care": "醫療保健", "Industrials": "工業", "Materials": "原材料",
    "Real Estate": "房地產", "Utilities": "公用事業", "Consumer Staples": "必需消費",
    "Consumer Discretionary": "非必需消費", "Communication Services": "通訊服務"
  };

  /* ------------------------------------------------------------------ boot */
  wireMenu("lpLangBtn", "lpLangMenu", buildLangMenu);
  wireMenu("lpThemeBtn", "lpThemeMenu", buildThemeMenu);
  applyTheme(themePref());
  if (window.matchMedia) {
    try {
      matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
        if (themePref() === "system") applyTheme("system");
      });
    } catch (e) { /* older engines */ }
  }
  paint();
  var rz = 0;
  window.addEventListener("resize", function () {
    clearTimeout(rz);
    rz = setTimeout(function () { drawn.slice().forEach(function (x) { if ($(x.id).clientWidth !== x.w) { x.o.h = { sigChart: tall(344, 240), heroChart: tall(400, 260), znChart: tall(380, 260) }[x.id]; plot(x.id, x.o); } }); }, 140);
  });
})();
