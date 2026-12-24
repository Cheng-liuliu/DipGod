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
  /* {i} indicators, {n} instruments, {h} institutions, {eq} backtested stocks and
     {p} index inputs are filled from the data, so the prose cannot drift from it */
  var KEYS = ("hero.h hero.sub cta.open cta.note live.h mod.h " +
    "mod.overview mod.indicators mod.sectors mod.crypto mod.global mod.holdings mod.screener mod.research " +
    "me.1t me.1p me.2t me.2p me.3t me.3p me.4t st.hold").split(" ");
  var COPY = {
    "en": [
      "Where the US market cycle stands",
      "One 0–100 reading from {p} public indicators. Open it to see every input, its weight and its history.",
      "Open DipGod",
      "Free, no account",
      "Latest numbers",
      "What is inside",
      "The composite reading, its five parts and what moved most.",
      "{i} indicators in {c} categories, each with its definition, method and limits.",
      "Returns, relative rotation and breadth for the 11 GICS sectors.",
      "Fear and greed, market share, leverage and stablecoin supply.",
      "Major stock indices and currencies over seven time frames.",
      "What {h} large managers hold and what they changed, from SEC 13F filings.",
      "{n} stocks and ETFs checked against buy and sell conditions you can edit.",
      "What followed past readings, past falls and each calendar month.",
      "Weighting",
      "Each input becomes a percentile of its own last ten years. Inputs are averaged into five parts, and the parts are weighted into one score. It describes the present and does not forecast.",
      "Signal test",
      "We replayed the buy and sell signals on {eq} stocks. On data the rules had not seen, {w}% of trades made money after costs, against {r}% for random entries. The lead over the S&P 500 is small and not certain. This is not a recommendation.",
      "Limits",
      "Indices exclude dividends. 13F filings arrive about 45 days late. Stock lists use today's members, so past results carry survivorship bias.",
      "Sources",
      "Institutions"
    ],
    "zh-TW": [
      "美國市場週期走到哪了",
      "用 {p} 個公開指標合成一個 0–100 的讀數。點開就能看到每項輸入、權重和歷史。",
      "開啟 DipGod",
      "免費，無需註冊",
      "最新數據",
      "包含哪些內容",
      "綜合讀數、五個分項，以及變化最大的指標。",
      "{c} 個分類共 {i} 個指標，每個都寫明定義、算法和局限。",
      "11 個 GICS 板塊的收益、相對輪動與寬度。",
      "恐懼與貪婪、市值占比、槓桿和穩定幣供應。",
      "主要股指與匯率在七個週期上的表現。",
      "{h} 家大型機構的持倉與調倉，來自 SEC 13F 文件。",
      "按買入、賣出條件檢查 {n} 檔股票與 ETF，條件可以自己改。",
      "類似讀數、歷次下跌和各個月份之後，市場怎麼走。",
      "怎麼加權",
      "每項輸入先換算成自身近十年的百分位，平均成五個分項，再加權成一個分數。它描述現狀，不做預測。",
      "訊號測試",
      "我們在 {eq} 檔股票上回放了買賣訊號。在規則沒見過的資料上，扣除成本後 {w}% 的交易賺錢，隨機買入為 {r}%。相對標普 500 的領先幅度不大，也還不能算確定。不構成買賣建議。",
      "局限",
      "指數不含股息；13F 文件約晚 45 天；股票名單用的是目前成分，歷史結果帶有倖存者偏差。",
      "資料來源",
      "家機構"
    ],
    "ja": [
      "米国市場は今、サイクルのどこにいるか",
      "{p}の公開指標から算出した0〜100の数値です。開けば、すべての入力、重み、履歴を確認できます。",
      "DipGodを開く",
      "無料・登録不要",
      "最新の数値",
      "収録内容",
      "総合指数と5つの構成項目、動きの大きかった指標。",
      "{c}分類・{i}指標。それぞれに定義、算出方法、限界を記載。",
      "GICS 11セクターのリターン、相対ローテーション、騰落の広がり。",
      "恐怖・強欲指数、時価総額シェア、レバレッジ、ステーブルコイン供給。",
      "主要株価指数と為替を7つの期間で比較。",
      "大手{h}機関の保有銘柄と売買の変化（SECの13F）。",
      "{n}銘柄の株式・ETFを、編集できる売買条件で確認。",
      "過去の同水準、過去の下落、各月の後に何が起きたか。",
      "重み付け",
      "各入力を過去10年のパーセンタイルに換算し、5項目に平均してから加重して1つの数値にします。現状を示すもので、予測ではありません。",
      "シグナルの検証",
      "売買シグナルを{eq}銘柄で再現しました。ルール作成に使っていないデータでは、コスト控除後に利益が出た取引は{w}%、無作為な買いでは{r}%でした。S&P 500に対する優位は小さく、確実とは言えません。推奨ではありません。",
      "限界",
      "指数は配当を含みません。13Fは約45日遅れです。銘柄リストは現在の構成のため、過去の結果には生存者バイアスがあります。",
      "データ出典",
      "機関"
    ],
    "ko": [
      "미국 시장은 지금 사이클의 어디에 있나",
      "공개 지표 {p}개로 만든 0~100 점수입니다. 열어 보면 모든 입력값과 가중치, 과거 기록을 확인할 수 있습니다.",
      "DipGod 열기",
      "무료, 가입 불필요",
      "최신 수치",
      "담긴 내용",
      "종합 점수와 다섯 구성 항목, 크게 움직인 지표.",
      "{c}개 분류, {i}개 지표. 각각 정의와 산출 방식, 한계를 설명합니다.",
      "GICS 11개 섹터의 수익률, 상대 로테이션, 시장 폭.",
      "공포·탐욕, 시가총액 비중, 레버리지, 스테이블코인 공급.",
      "주요 주가지수와 환율을 일곱 가지 기간으로 비교.",
      "대형 기관 {h}곳의 보유 종목과 변동, SEC 13F 기준.",
      "주식과 ETF {n}개를 직접 수정할 수 있는 매수·매도 조건으로 점검.",
      "과거 비슷한 수치, 하락, 각 달 이후에 무슨 일이 있었는지.",
      "가중 방식",
      "각 입력값을 최근 10년 백분위로 바꾸고 다섯 항목으로 평균한 뒤 가중해 하나의 점수로 만듭니다. 현재를 설명할 뿐 예측하지 않습니다.",
      "신호 검증",
      "매수·매도 신호를 {eq}개 종목에서 재현했습니다. 규칙을 만들 때 쓰지 않은 데이터에서 비용 차감 후 수익이 난 거래는 {w}%, 무작위 매수는 {r}%였습니다. S&P 500 대비 우위는 작고 확실하지 않습니다. 추천이 아닙니다.",
      "한계",
      "지수에는 배당이 빠져 있습니다. 13F는 약 45일 늦게 나옵니다. 종목 목록은 현재 구성 기준이라 과거 결과에 생존 편향이 있습니다.",
      "데이터 출처",
      "개 기관"
    ],
    "de": [
      "Wo der US-Marktzyklus steht",
      "Ein Wert von 0 bis 100 aus {p} öffentlichen Indikatoren. Öffnen Sie ihn und sehen Sie jede Eingabe, ihr Gewicht und ihren Verlauf.",
      "DipGod öffnen",
      "Kostenlos, ohne Konto",
      "Aktuelle Zahlen",
      "Was enthalten ist",
      "Der Gesamtwert, seine fünf Teile und die größten Bewegungen.",
      "{i} Indikatoren in {c} Kategorien, jeweils mit Definition, Berechnung und Grenzen.",
      "Renditen, relative Rotation und Marktbreite der 11 GICS-Sektoren.",
      "Angst und Gier, Marktanteile, Hebel und Stablecoin-Angebot.",
      "Wichtige Aktienindizes und Währungen über sieben Zeiträume.",
      "Was {h} große Verwalter halten und geändert haben, aus SEC-13F-Meldungen.",
      "{n} Aktien und ETFs, geprüft anhand anpassbarer Kauf- und Verkaufsbedingungen.",
      "Was auf frühere Werte, frühere Rückschläge und jeden Kalendermonat folgte.",
      "Gewichtung",
      "Jede Eingabe wird zum Perzentil ihrer letzten zehn Jahre. Daraus entstehen fünf Teile, die gewichtet einen Wert ergeben. Er beschreibt die Gegenwart und sagt nichts voraus.",
      "Signaltest",
      "Wir haben die Kauf- und Verkaufssignale an {eq} Aktien nachgespielt. Auf Daten, die die Regeln nicht kannten, waren {w}% der Trades nach Kosten im Gewinn, bei zufälligen Käufen {r}%. Der Vorsprung vor dem S&P 500 ist klein und nicht gesichert. Keine Empfehlung.",
      "Grenzen",
      "Indizes ohne Dividenden. 13F-Meldungen kommen rund 45 Tage später. Aktienlisten zeigen die heutigen Mitglieder, frühere Ergebnisse sind daher durch Überlebende verzerrt.",
      "Quellen",
      "Institutionen"
    ],
    "fr": [
      "Où en est le cycle du marché américain",
      "Une note de 0 à 100 tirée de {p} indicateurs publics. Ouvrez-la pour voir chaque donnée, son poids et son historique.",
      "Ouvrir DipGod",
      "Gratuit, sans compte",
      "Derniers chiffres",
      "Ce que vous y trouverez",
      "La note composite, ses cinq composantes et les plus fortes variations.",
      "{i} indicateurs en {c} catégories, chacun avec sa définition, son calcul et ses limites.",
      "Rendements, rotation relative et ampleur des 11 secteurs GICS.",
      "Peur et avidité, parts de marché, levier et offre de stablecoins.",
      "Grands indices boursiers et devises sur sept périodes.",
      "Ce que détiennent et modifient {h} grands gérants, d'après les déclarations 13F de la SEC.",
      "{n} actions et ETF passés au crible de conditions d'achat et de vente modifiables.",
      "Ce qui a suivi les niveaux passés, les baisses passées et chaque mois de l'année.",
      "Pondération",
      "Chaque donnée devient un percentile de ses dix dernières années. Elles forment cinq composantes, pondérées en une seule note. Elle décrit le présent et ne prévoit rien.",
      "Test des signaux",
      "Nous avons rejoué les signaux d'achat et de vente sur {eq} actions. Sur des données que les règles n'avaient pas vues, {w}% des opérations ont été gagnantes après frais, contre {r}% pour des achats au hasard. L'avance sur le S&P 500 est faible et incertaine. Ce n'est pas une recommandation.",
      "Limites",
      "Indices hors dividendes. Les 13F arrivent avec environ 45 jours de retard. Les listes reprennent les membres actuels : les résultats passés comportent un biais du survivant.",
      "Sources",
      "Institutions"
    ],
    "nl": [
      "Waar de Amerikaanse marktcyclus staat",
      "Eén score van 0 tot 100 uit {p} openbare indicatoren. Open hem om elke invoer, het gewicht en de historie te zien.",
      "DipGod openen",
      "Gratis, zonder account",
      "Laatste cijfers",
      "Wat erin zit",
      "De totaalscore, de vijf onderdelen en de grootste bewegingen.",
      "{i} indicatoren in {c} categorieën, elk met definitie, berekening en beperkingen.",
      "Rendement, relatieve rotatie en marktbreedte van de 11 GICS-sectoren.",
      "Angst en hebzucht, marktaandeel, hefboom en aanbod van stablecoins.",
      "Belangrijke aandelenindices en valuta over zeven periodes.",
      "Wat {h} grote beheerders bezitten en wijzigden, uit 13F-meldingen bij de SEC.",
      "{n} aandelen en ETF's getoetst aan koop- en verkoopvoorwaarden die je zelf aanpast.",
      "Wat volgde op eerdere standen, eerdere dalingen en elke kalendermaand.",
      "Weging",
      "Elke invoer wordt een percentiel van de eigen laatste tien jaar. Die vormen vijf onderdelen, gewogen tot één score. Hij beschrijft het heden en voorspelt niets.",
      "Signaaltest",
      "We speelden de koop- en verkoopsignalen na op {eq} aandelen. Op data die de regels niet kenden, was {w}% van de transacties na kosten winstgevend, tegen {r}% bij willekeurige aankopen. De voorsprong op de S&P 500 is klein en niet zeker. Dit is geen aanbeveling.",
      "Beperkingen",
      "Indices zijn zonder dividend. 13F-meldingen komen zo'n 45 dagen later. Aandelenlijsten tonen de huidige leden, dus oude resultaten bevatten overlevingsbias.",
      "Bronnen",
      "Instellingen"
    ],
    "es": [
      "En qué punto está el ciclo del mercado estadounidense",
      "Una lectura de 0 a 100 con {p} indicadores públicos. Ábrala para ver cada dato, su peso y su historial.",
      "Abrir DipGod",
      "Gratis, sin cuenta",
      "Últimas cifras",
      "Qué incluye",
      "La lectura compuesta, sus cinco partes y lo que más se movió.",
      "{i} indicadores en {c} categorías, cada uno con su definición, cálculo y límites.",
      "Rentabilidad, rotación relativa y amplitud de los 11 sectores GICS.",
      "Miedo y codicia, cuota de mercado, apalancamiento y oferta de stablecoins.",
      "Principales índices bursátiles y divisas en siete plazos.",
      "Qué tienen y qué cambiaron {h} grandes gestores, según los 13F de la SEC.",
      "{n} acciones y ETF contrastados con condiciones de compra y venta editables.",
      "Qué siguió a lecturas pasadas, caídas pasadas y cada mes del año.",
      "Ponderación",
      "Cada dato se convierte en un percentil de sus últimos diez años. Se agrupan en cinco partes, ponderadas en una sola lectura. Describe el presente y no predice.",
      "Prueba de señales",
      "Reprodujimos las señales de compra y venta en {eq} acciones. Con datos que las reglas no habían visto, el {w}% de las operaciones ganó dinero tras costes, frente al {r}% de las compras al azar. La ventaja sobre el S&P 500 es pequeña y no es segura. No es una recomendación.",
      "Límites",
      "Los índices excluyen dividendos. Los 13F llegan unos 45 días tarde. Las listas usan los miembros actuales, por lo que los resultados pasados tienen sesgo de supervivencia.",
      "Fuentes",
      "Instituciones"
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
    var subs = (CAT.composite || {}).subs || {};
    var parts = Object.keys(subs).reduce(function (a, k) { return a + (subs[k].parts || []).length; }, 0);
    return str.replace(/\{i\}/g, num(STATS.indicators)).replace(/\{n\}/g, num(STATS.instruments))
      .replace(/\{h\}/g, num(STATS.holders)).replace(/\{eq\}/g, num(STATS.equities))
      .replace(/\{w\}/g, num(STATS.win)).replace(/\{r\}/g, num(STATS.win_random))
      .replace(/\{p\}/g, parts || "—").replace(/\{c\}/g, (CAT.categories || []).length);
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
    $("footStamp").textContent = t("data.asof").replace("{d}", day);
    buildLangMenu();
    buildThemeMenu();
    hero();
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

  /* ------------------------------------------------------------------ hero */
  /* the real index history since 1975, not an illustration */
  function hero() {
    var comp = CAT.composite;
    if (!comp) return;
    var zone = Math.min(4, Math.max(0, Math.floor(comp.score / 20)));
    $("heroScore").textContent = Math.round(comp.score);
    $("heroRegime").textContent = t("z" + zone);
    $("heroRegime").style.color = "var(--z" + zone + ")";
    $("heroDate").textContent = comp.as_of;
    chart();
  }

  /* the file keeps daily points for recent years and monthly ones before that;
     one resolution throughout, or the recent years look falsely volatile */
  function monthly(pts) {
    return pts.filter(function (p, k) { return !pts[k + 1] || pts[k + 1][0].slice(0, 7) !== p[0].slice(0, 7); });
  }

  var drawnW = 0;
  function chart() {
    var host = $("heroChart"), pts = monthly((CAT.composite || {}).series || []);
    if (pts.length < 2) return;
    var W = Math.max(280, host.clientWidth), H = window.matchMedia("(max-width: 760px)").matches ? 200 : 252;
    var B = 24, T = 8, R = 8, L = W < 560 ? 74 : 92;   // zone names sit in the left gutter
    drawnW = W;
    var ms = function (p) { return Date.parse(p[0] + "T00:00:00Z"); };
    var t0 = ms(pts[0]), t1 = ms(pts[pts.length - 1]);
    var X = function (m) { return (m - t0) / (t1 - t0) * (W - R - L) + L; };
    var Y = function (v) { return T + (100 - v) / 100 * (H - T - B); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(t("comp.name")) + '">';
    [0, 20, 40, 60, 80, 100].forEach(function (v) {
      s += '<line class="rule" x1="0" x2="' + W + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '"/>';
    });
    for (var i = 0; i < 5; i++) {
      s += '<text x="0" y="' + (Y(i * 20 + 10) + 4).toFixed(1) + '">' + esc(t("z" + i)) + "</text>";
    }
    for (var y = 1980; y <= new Date(t1).getUTCFullYear(); y += 10) {
      s += '<text x="' + X(Date.UTC(y, 0, 1)).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + y + "</text>";
    }
    var d = pts.map(function (p, k) { return (k ? "L" : "M") + X(ms(p)).toFixed(1) + "," + Y(p[1]).toFixed(1); }).join("");
    var last = pts[pts.length - 1];
    s += '<path class="ln" pathLength="1" d="' + d + '"/>';
    s += '<circle class="dot" cx="' + X(t1).toFixed(1) + '" cy="' + Y(last[1]).toFixed(1) + '" r="5"/></svg>';
    host.innerHTML = s;
  }

  /* ------------------------------------------------------------------ previews */
  /* every card shows the page it opens, drawn from the same day's data */
  var toneOf = function (v) { return v > 0 ? "up" : v < 0 ? "down" : ""; };
  var vals = function (pts) { return (pts || []).map(function (p) { return Array.isArray(p) ? p[1] : p; }); };

  function line(pts, w, h, cls) {
    var v = vals(pts), lo = Math.min.apply(null, v), hi = Math.max.apply(null, v);
    if (v.length < 2) return "";
    var d = v.map(function (y, k) {
      return (k ? "L" : "M") + (k / (v.length - 1) * w).toFixed(1) + "," + (h - 1.5 - (y - lo) / (hi - lo || 1) * (h - 3)).toFixed(1);
    }).join("");
    return '<svg class="sp ' + (cls || "") + '" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="none" aria-hidden="true"><path d="' + d + '"/></svg>';
  }

  function heat(v) {
    if (v == null) return "transparent";
    return "color-mix(in srgb, var(--" + (v >= 0 ? "bull" : "bear") + ") " + Math.round(Math.min(46, Math.abs(v) / 12 * 38 + 6)) + "%, transparent)";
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

  /* same ranking as the workspace: the month's change as a share of the
     series' own five-year range, one per category */
  function moveSize(i) {
    var s = i.latest, span = s.max_5y - s.min_5y;
    if (s.chg_1m == null || !(span > 0) || s.pct_window < 3) return 0;
    var prev = i.chg === "pct" ? s.value / (1 + s.chg_1m / 100) : s.value - s.chg_1m;
    return Math.abs(s.value - prev) / span;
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
    var inds = CAT.indicators || [], seen = {};

    $("lpStrip").innerHTML = ["spx", "ndx", "vix", "dgs10", "gold", "btc"].map(byId).filter(Boolean).map(function (i) {
      return '<a href="app.html#/indicators?i=' + i.id + '"><span>' + esc(indName(i)) + "</span><strong>" + value(i) + "</strong>" +
        '<small>' + delta(i, "chg_1m") + " 1M</small>" + line(i.spark, 160, 30) + "</a>";
    }).join("");

    $("lpMovers").innerHTML = inds.slice().sort(function (a, b) { return moveSize(b) - moveSize(a); })
      .filter(function (i) { return !seen[i.cat] && (seen[i.cat] = true); }).slice(0, 8)
      .map(function (i) { return '<div class="lp-row"><span>' + esc(indName(i)) + "</span>" + delta(i, "chg_1m") + "</div>"; }).join("");

    if (LAND.top) {
      $("pvSignals").innerHTML = '<div class="pv-h"><b class="up">' + LAND.buy + "</b> " + esc(t("scr.buy")) + '<b class="down">' + LAND.sell + "</b> " + esc(t("scr.sell")) +
        "<small>" + LAND.as_of + "</small></div><table><tbody>" + LAND.top.map(function (r) {
          return "<tr><td><strong>" + esc(r.t) + "</strong> <small>" + esc(r.n) + "</small></td><td>" + r.k.map(function (k) {
            return '<em class="sig-tag ' + (k === "strong" ? "up" : "down") + '">' + esc(t("scr.sig." + k)) + "</em>";
          }).join("") + "</td><td>" + r.px.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) +
            '</td><td class="' + toneOf(r.chg) + '">' + signed(r.chg, 2) + "%</td><td>" +
            line(r.spark, 90, 22, r.spark[r.spark.length - 1] >= r.spark[0] ? "up" : "down") + "</td></tr>";
        }).join("") + "</tbody></table>";
      $("pvHoldings").innerHTML = '<div class="pv-h"><strong>' + esc(LAND.filer.name) + "</strong><small>" + LAND.filer.quarter + "</small></div>" +
        bars(LAND.filer.top.map(function (p) { return { n: p.t, v: p.w, c: "var(--blue)", t: p.w.toFixed(1) + "%" }; }), LAND.filer.top[0].w);
      falls();
      var a = LAND.test.oos, r = LAND.test.random;
      $("pvTest").innerHTML = '<div class="pv-h"><strong>' + esc(t("ev.win")) + "</strong></div>" + bars([
        { n: t("nav.screener"), v: a.win, c: "var(--bull)", t: a.win.toFixed(1) + "%" },
        { n: t("ev.rand"), v: r.win, c: "var(--border-strong)", t: r.win.toFixed(1) + "%" }], 100);
    }

    var subs = (CAT.composite || {}).subs || {};
    $("pvOverview").innerHTML = '<div class="pv-parts">' + ["trend", "vol", "sentiment", "macro", "liquidity"].filter(function (k) { return subs[k]; }).map(function (k) {
      var z = Math.min(4, Math.floor(subs[k].score / 20));
      return "<div><span>" + esc((PARTS[lang] || PARTS.en).split("|")[ORDER.indexOf(k)]) + "</span><strong>" + Math.round(subs[k].score) +
        '</strong><small style="color:var(--z' + z + ')">' + esc(t("z" + z)) + '</small><i><u style="width:' + subs[k].score + "%;background:var(--z" + z + ')"></u></i></div>';
    }).join("") + "</div>";

    $("pvIndicators").innerHTML = '<div class="pv-tiles">' + ["cpi_yoy", "unrate", "netliq", "hy_oas", "breadth_200", "oil"].map(byId).filter(Boolean).map(function (i) {
      return "<div><span>" + esc(indName(i)) + "</span><strong>" + value(i) + "</strong>" + line(i.spark, 100, 26) + "</div>";
    }).join("") + "</div>";

    var secs = (SEC.sectors || []).filter(function (x) { return x.rel && x.rel.m3 != null; }).sort(function (a, b) { return b.rel.m3 - a.rel.m3; });
    $("pvSectors").innerHTML = '<div class="pv-h"><strong>' + esc(t("sectors.vs")) + "</strong></div>" + bars(secs.map(function (x) {
      return { n: sector(x.name), v: x.rel.m3, c: x.rel.m3 < 0 ? "var(--bear)" : "var(--bull)", t: signed(x.rel.m3, 1) + "%" };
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
    rz = setTimeout(function () { if ($("heroChart").clientWidth !== drawnW) { chart(); previews(); } }, 140);
  });
})();
