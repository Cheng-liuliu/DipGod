/* Landing page: copy, theme/language menus and live numbers.
   Shared strings (module names, zones, indicator names) come from the workspace
   packs; only copy unique to this page lives here. */
(function () {
  "use strict";
  var CAT = window.SIGNALREGIME_CATALOG || {};
  var SEC = window.SIGNALREGIME_SECTORS || {};
  var GLO = window.SIGNALREGIME_GLOBAL || {};
  var CRY = window.SIGNALREGIME_CRYPTO || {};
  var STATS = window.SIGNALREGIME_STATS || {};
  var I18N = window.I18N;
  var NAMES = window.I18N_NAMES || {};
  var LANG_KEY = "signalregime.lang";
  var THEME_KEY = "signalregime.theme";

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
      "Open SignalRegime",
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
      "We tested the buy and sell signals on {eq} stocks over ten years and found no usable edge. Read them as a description of price, not a recommendation.",
      "Limits",
      "Indices exclude dividends. 13F filings arrive about 45 days late. Stock lists use today's members, so past results carry survivorship bias.",
      "Sources",
      "Institutions"
    ],
    "zh-CN": [
      "美国市场周期走到哪了",
      "用 {p} 个公开指标合成一个 0–100 的读数。点开就能看到每项输入、权重和历史。",
      "打开 SignalRegime",
      "免费，无需注册",
      "最新数据",
      "包含哪些内容",
      "综合读数、五个分项，以及变化最大的指标。",
      "{c} 个分类共 {i} 个指标，每个都写明定义、算法和局限。",
      "11 个 GICS 板块的收益、相对轮动与宽度。",
      "恐惧与贪婪、市值占比、杠杆和稳定币供应。",
      "主要股指与汇率在七个周期上的表现。",
      "{h} 家大型机构的持仓与调仓，来自 SEC 13F 文件。",
      "按买入、卖出条件检查 {n} 只股票与 ETF，条件可以自己改。",
      "类似读数、历次下跌和各个月份之后，市场怎么走。",
      "怎么加权",
      "每项输入先换算成自身近十年的百分位，平均成五个分项，再加权成一个分数。它描述现状，不做预测。",
      "信号测试",
      "我们用 {eq} 只股票、十年数据测试过买卖信号，没有发现可利用的优势。请把它当作价格状态的描述，而不是买卖建议。",
      "局限",
      "指数不含股息；13F 文件约晚 45 天；股票名单用的是当前成分，历史结果带有幸存者偏差。",
      "数据来源",
      "家机构"
    ],
    "zh-TW": [
      "美國市場週期走到哪了",
      "用 {p} 個公開指標合成一個 0–100 的讀數。點開就能看到每項輸入、權重和歷史。",
      "開啟 SignalRegime",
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
      "我們用 {eq} 檔股票、十年資料測試過買賣訊號，沒有發現可利用的優勢。請把它當作價格狀態的描述，而不是買賣建議。",
      "局限",
      "指數不含股息；13F 文件約晚 45 天；股票名單用的是目前成分，歷史結果帶有倖存者偏差。",
      "資料來源",
      "家機構"
    ],
    "ja": [
      "米国市場は今、サイクルのどこにいるか",
      "{p}の公開指標から算出した0〜100の数値です。開けば、すべての入力、重み、履歴を確認できます。",
      "SignalRegimeを開く",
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
      "売買シグナルを{eq}銘柄・10年分で検証しましたが、利用できる優位性はありませんでした。推奨ではなく、価格の状態を示すものとしてご覧ください。",
      "限界",
      "指数は配当を含みません。13Fは約45日遅れです。銘柄リストは現在の構成のため、過去の結果には生存者バイアスがあります。",
      "データ出典",
      "機関"
    ],
    "ko": [
      "미국 시장은 지금 사이클의 어디에 있나",
      "공개 지표 {p}개로 만든 0~100 점수입니다. 열어 보면 모든 입력값과 가중치, 과거 기록을 확인할 수 있습니다.",
      "SignalRegime 열기",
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
      "매수·매도 신호를 {eq}개 종목, 10년 데이터로 검증했지만 활용할 만한 우위는 없었습니다. 추천이 아니라 가격 상태에 대한 설명으로 봐 주세요.",
      "한계",
      "지수에는 배당이 빠져 있습니다. 13F는 약 45일 늦게 나옵니다. 종목 목록은 현재 구성 기준이라 과거 결과에 생존 편향이 있습니다.",
      "데이터 출처",
      "개 기관"
    ],
    "de": [
      "Wo der US-Marktzyklus steht",
      "Ein Wert von 0 bis 100 aus {p} öffentlichen Indikatoren. Öffnen Sie ihn und sehen Sie jede Eingabe, ihr Gewicht und ihren Verlauf.",
      "SignalRegime öffnen",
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
      "Wir haben die Kauf- und Verkaufssignale an {eq} Aktien über zehn Jahre getestet und keinen nutzbaren Vorteil gefunden. Sie beschreiben den Kurs und sind keine Empfehlung.",
      "Grenzen",
      "Indizes ohne Dividenden. 13F-Meldungen kommen rund 45 Tage später. Aktienlisten zeigen die heutigen Mitglieder, frühere Ergebnisse sind daher durch Überlebende verzerrt.",
      "Quellen",
      "Institutionen"
    ],
    "fr": [
      "Où en est le cycle du marché américain",
      "Une note de 0 à 100 tirée de {p} indicateurs publics. Ouvrez-la pour voir chaque donnée, son poids et son historique.",
      "Ouvrir SignalRegime",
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
      "Nous avons testé les signaux d'achat et de vente sur {eq} actions et dix ans, sans trouver d'avantage exploitable. Ils décrivent le cours et ne sont pas une recommandation.",
      "Limites",
      "Indices hors dividendes. Les 13F arrivent avec environ 45 jours de retard. Les listes reprennent les membres actuels : les résultats passés comportent un biais du survivant.",
      "Sources",
      "Institutions"
    ],
    "nl": [
      "Waar de Amerikaanse marktcyclus staat",
      "Eén score van 0 tot 100 uit {p} openbare indicatoren. Open hem om elke invoer, het gewicht en de historie te zien.",
      "SignalRegime openen",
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
      "We testten de koop- en verkoopsignalen op {eq} aandelen over tien jaar en vonden geen bruikbaar voordeel. Ze beschrijven de koers en zijn geen aanbeveling.",
      "Beperkingen",
      "Indices zijn zonder dividend. 13F-meldingen komen zo'n 45 dagen later. Aandelenlijsten tonen de huidige leden, dus oude resultaten bevatten overlevingsbias.",
      "Bronnen",
      "Instellingen"
    ],
    "es": [
      "En qué punto está el ciclo del mercado estadounidense",
      "Una lectura de 0 a 100 con {p} indicadores públicos. Ábrala para ver cada dato, su peso y su historial.",
      "Abrir SignalRegime",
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
      "Probamos las señales de compra y venta en {eq} acciones durante diez años y no hallamos ninguna ventaja aprovechable. Describen el precio y no son una recomendación.",
      "Límites",
      "Los índices excluyen dividendos. Los 13F llegan unos 45 días tarde. Las listas usan los miembros actuales, por lo que los resultados pasados tienen sesgo de supervivencia.",
      "Fuentes",
      "Instituciones"
    ],
    "ar": [
      "أين تقف دورة السوق الأمريكية",
      "قراءة واحدة من 0 إلى 100 مبنية على {p} مؤشرًا عامًا. افتحها لترى كل مدخل ووزنه وتاريخه.",
      "افتح SignalRegime",
      "مجاني، دون حساب",
      "أحدث الأرقام",
      "ماذا ستجد",
      "القراءة المركّبة ومكوّناتها الخمسة وأكبر التحركات.",
      "{i} مؤشرًا في {c} فئات، لكل منها تعريف وطريقة حساب وحدود.",
      "العوائد والدوران النسبي واتساع السوق لقطاعات GICS الأحد عشر.",
      "الخوف والطمع والحصص السوقية والرافعة ومعروض العملات المستقرة.",
      "أبرز مؤشرات الأسهم والعملات على سبع فترات.",
      "ما تملكه {h} مؤسسة كبرى وما غيّرته، من إفصاحات 13F.",
      "{n} سهمًا وصندوقًا وفق شروط شراء وبيع يمكنك تعديلها.",
      "ما الذي تلا القراءات السابقة والهبوطات السابقة وكل شهر من السنة.",
      "الأوزان",
      "يُحوَّل كل مدخل إلى مئين من آخر عشر سنوات له، ثم تُجمع المدخلات في خمسة مكوّنات موزونة في قراءة واحدة. تصف الحاضر ولا تتنبأ.",
      "اختبار الإشارات",
      "اختبرنا إشارات الشراء والبيع على {eq} سهمًا خلال عشر سنوات ولم نجد ميزة قابلة للاستخدام. هي وصف للسعر وليست توصية.",
      "الحدود",
      "المؤشرات لا تشمل التوزيعات. تصل إفصاحات 13F بعد نحو 45 يومًا. قوائم الأسهم تعكس الأعضاء الحاليين، لذا تحمل النتائج السابقة انحياز البقاء.",
      "المصادر",
      "مؤسسات"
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
    return (lang === "zh-TW" && ZH_TW[key]) || pick(lang) || (lang === "zh-TW" && pick("zh-CN")) || pick("en") || key;
  }

  function fill(str) {
    var num = function (v) { return v == null ? "—" : Number(v).toLocaleString("en-US"); };
    var subs = (CAT.composite || {}).subs || {};
    var parts = Object.keys(subs).reduce(function (a, k) { return a + (subs[k].parts || []).length; }, 0);
    return str.replace(/\{i\}/g, num(STATS.indicators)).replace(/\{n\}/g, num(STATS.instruments))
      .replace(/\{h\}/g, num(STATS.holders)).replace(/\{eq\}/g, num(STATS.equities))
      .replace(/\{p\}/g, parts || "—").replace(/\{c\}/g, (CAT.categories || []).length);
  }

  /* shared module titles the workspace converts on the fly */
  var ZH_TW = {
    "comp.name": "綜合牛熊指數", "movers.title": "本月變化最大", "sectors.title": "板塊輪動", "sectors.vs": "相對標普 3M",
    "global.title": "全球市場", "crypto.title": "加密貨幣", "crypto.fng": "恐懼 & 貪婪指數",
    "nav.overview": "概覽", "nav.indicators": "指標", "nav.sectors": "板塊", "nav.crypto": "加密", "nav.global": "全球",
    "nav.holdings": "持倉", "nav.research": "研究", "nav.method": "方法與來源", "search.stocks": "股票與 ETF",
    "data.asof": "資料截至 {d}", "theme.system": "跟隨系統", "theme.light": "淺色", "theme.dark": "深色"
  };

  function indName(i) {
    if (lang === "zh-CN") return i.name;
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
    lists();
    document.dispatchEvent(new Event("signalregime:lang"));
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
    var W = Math.max(280, host.clientWidth), H = window.matchMedia("(max-width: 760px)").matches ? 200 : 260;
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

  /* ------------------------------------------------------------------ live numbers */
  function row(name, value, tone, sub) {
    return '<div class="lp-row"><span>' + esc(name) + (sub ? "<small>" + esc(sub) + "</small>" : "") +
      '</span><b class="' + (tone || "") + '">' + value + "</b></div>";
  }
  var toneOf = function (v) { return v > 0 ? "up" : v < 0 ? "down" : ""; };

  /* same ranking as the workspace: the month's change as a share of the
     series' own five-year range, one per category */
  function moveSize(i) {
    var s = i.latest, span = s.max_5y - s.min_5y;
    if (s.chg_1m == null || !(span > 0) || s.pct_window < 3) return 0;
    var prev = i.chg === "pct" ? s.value / (1 + s.chg_1m / 100) : s.value - s.chg_1m;
    return Math.abs(s.value - prev) / span;
  }

  function lists() {
    var inds = CAT.indicators || [];
    var seen = {};
    $("lpMovers").innerHTML = inds.slice().sort(function (a, b) { return moveSize(b) - moveSize(a); })
      .filter(function (i) { return !seen[i.cat] && (seen[i.cat] = true); }).slice(0, 6)
      .map(function (i) {
        var v = i.latest.chg_1m, unit = i.chg === "pct" ? "%" : i.unit === "%" ? "pp" : "";
        return row(indName(i), signed(v, i.chg === "pct" || i.dec == null ? 2 : i.dec) + unit, toneOf(v));
      }).join("");

    var zh = lang === "zh-CN" || lang === "zh-TW";
    $("lpSectors").innerHTML = (SEC.sectors || []).filter(function (x) { return x.rel && x.rel.m3 != null; })
      .sort(function (a, b) { return b.rel.m3 - a.rel.m3; })
      .filter(function (x, k, all) { return k < 3 || k >= all.length - 3; })
      .map(function (x) { return row(lang === "zh-TW" ? SECTOR_TW[x.name] || x.name : zh ? SECTOR_ZH[x.name] || x.name : x.name, signed(x.rel.m3, 1) + "%", toneOf(x.rel.m3), x.etf); }).join("");

    $("lpGlobal").innerHTML = (GLO.markets || []).filter(function (m) { return m.ret && m.ret.m != null; })
      .sort(function (a, b) { return b.ret.m - a.ret.m; })
      .filter(function (x, k, all) { return k < 3 || k >= all.length - 3; })
      .map(function (m) { return row(m.index, signed(m.ret.m, 1) + "%", toneOf(m.ret.m)); }).join("");

    var html = CRY.latest ? row(t("crypto.fng"), CRY.latest.value) : "";
    ["btc", "btc_dominance", "usdt_dominance", "alt_season", "btc_funding"].forEach(function (id) {
      var i = inds.filter(function (x) { return x.id === id; })[0];
      if (!i) return;
      var v = i.latest.value, dec = i.dec == null ? 2 : i.dec;
      html += row(indName(i), (id === "btc" ? "$" : "") + v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }) +
        (i.unit === "%" ? "%" : ""));
    });
    $("lpCrypto").innerHTML = html;
  }

  var SECTOR_ZH = {
    "Information Technology": "信息技术", "Energy": "能源", "Financials": "金融",
    "Health Care": "医疗保健", "Industrials": "工业", "Materials": "原材料",
    "Real Estate": "房地产", "Utilities": "公用事业", "Consumer Staples": "必需消费",
    "Consumer Discretionary": "可选消费", "Communication Services": "通信服务"
  };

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
    rz = setTimeout(function () { if ($("heroChart").clientWidth !== drawnW) chart(); }, 140);
  });
})();
