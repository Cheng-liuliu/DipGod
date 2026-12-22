/* Interface strings added or rewritten in the 2026-12 redesign, plus the module
   strings that used to exist only in English and Chinese. Loaded after every
   other pack, so these win. zh-TW falls back to the converted zh-CN text. */
(function () {
  var I = window.I18N;
  I.extra = I.extra || {};

  function put(loc, dict) {
    var ui = I.ui[loc] || (I.ui[loc] = {}), ex = I.extra[loc] || (I.extra[loc] = {});
    Object.keys(dict).forEach(function (k) {
      if (ui[k] != null) ui[k] = dict[k]; else ex[k] = dict[k];
    });
  }

  put("en", {
    "comp.name": "Composite bull/bear index",
    "note.parts": "Strongest part: {best} ({bv}). Weakest: {worst} ({wv}).",
    "movers.title": "Biggest moves this month",
    "movers.sub": "The largest mover in each category, measured against its own five-year range.",
    "snap.title": "Key markets", "data.asof": "Data as of {d}",
    "search.ph": "Search indicators, stocks, ETFs", "search.stocks": "Stocks and ETFs",
    "empty.q": "Nothing matches “{q}”.",
    "theme.system": "System", "theme.light": "Light", "theme.dark": "Dark",
    "dd.all": "Show all {n}", "dd.less": "Show fewer", "u.yr": "{n} yr", "u.d": "{n} d",
    "notes.more": "How it is built, and its limits",
    "fng.share": "Share of days since {y}",
    "research.seasonNote": "Average S&P 500 return by month, with the share of years that rose. Price only.",
    "research.recover": "Recovery", "research.days": "Fall lasted",
    "col.name": "Name", "col.last": "Last", "col.ma200": "200-day average", "col.above": "Above", "col.below": "Below",
    "sectors.breadth": "Members above 200-day", "sectors.map": "Size and 1-month return",
    "nav.method": "Method and sources", "holdings.trend": "Reported value by quarter",
    "footer.disc": "For research and learning only. Not investment advice.",
    "stale.market": "Prices are from {d}. Newer data has not arrived yet.",
    "stale.macro": "Interest-rate and credit data is from {d}. Market prices are up to date."
  });
  put("zh-CN", {
    "comp.name": "综合牛熊指数",
    "note.parts": "最强分项：{best}（{bv}）。最弱：{worst}（{wv}）。",
    "movers.title": "本月变化最大", "movers.sub": "每个分类各取一个，按近 1 个月变化占自身 5 年区间的比例排序。",
    "snap.title": "主要市场", "data.asof": "数据截至 {d}",
    "search.ph": "搜索指标、股票、ETF", "search.stocks": "股票与 ETF", "empty.q": "没有找到“{q}”。",
    "theme.system": "跟随系统", "theme.light": "浅色", "theme.dark": "深色",
    "dd.all": "显示全部 {n} 次", "dd.less": "收起", "u.yr": "{n} 年", "u.d": "{n} 天",
    "notes.more": "构造方式与局限", "fng.share": "{y} 年以来的天数占比",
    "research.seasonNote": "标普 500 各月平均涨跌幅，下方为上涨年份占比。价格指数，不含股息。",
    "research.recover": "收复用时", "research.days": "下跌用时",
    "col.name": "名称", "col.last": "现值", "col.ma200": "200 日均线", "col.above": "上方", "col.below": "下方",
    "sectors.breadth": "站上 200 日线的成分股", "sectors.map": "规模与 1 个月收益",
    "nav.home": "首页", "nav.method": "方法与来源",
    "footer.disc": "仅供研究与学习，不构成投资建议。",
    "stale.market": "行情截至 {d}，更新的数据尚未到达。",
    "stale.macro": "利率与信用数据截至 {d}。市场行情为最新。"
  });
  put("zh-TW", {
    "note.parts": "最強分項：{best}（{bv}）。最弱：{worst}（{wv}）。",
    "search.ph": "搜尋指標、股票、ETF", "footer.disc": "僅供研究與學習，不構成投資建議。",
    "stale.market": "行情截至 {d}，更新的資料尚未到達。",
    "stale.macro": "利率與信用資料截至 {d}。市場行情為最新。"
  });

  var KEYS = ("nav.overview nav.indicators nav.sectors nav.crypto nav.global nav.holdings nav.research nav.home nav.method " +
    "unit.tn unit.kbtc unit.day " +
    "scr.settings scr.reset scr.persist scr.show scr.empty scr.detail scr.search scr.grp.all scr.resetOne scr.resetAll scr.threshold " +
    "scr.col.stock scr.col.sector scr.col.price scr.col.signals " +
    "comp.name note.parts movers.title movers.sub snap.title data.asof search.ph search.stocks empty.q " +
    "theme.system theme.light theme.dark dd.all dd.less u.yr u.d notes.more " +
    "col.name col.last col.ma200 col.above col.below " +
    "sectors.title sectors.sector sectors.vs sectors.breadth sectors.rrg sectors.rrgNote sectors.leading sectors.weakening sectors.lagging sectors.improving sectors.map sectors.mapNote " +
    "crypto.title crypto.fng fng.extreme_fear fng.fear fng.neutral fng.greed fng.extreme_greed fng.share " +
    "global.title global.market global.trend global.fx global.rate global.above global.below global.note " +
    "holdings.title holdings.quarter holdings.value holdings.positions holdings.top holdings.changes holdings.mix holdings.note holdings.new holdings.add holdings.trim holdings.exit holdings.dist holdings.trend " +
    "research.title research.base research.dd research.season research.seasonNote research.bucket research.peak research.trough research.depth research.days research.recover " +
    "modal.def modal.calc modal.caveat footer.disc stale.market stale.macro").split(" ");

  var L = {};
  L.ja = `概要|指標|セクター|暗号資産|世界|保有銘柄|リサーチ|ホーム|算出方法と出典
兆ドル|千BTC|日
条件設定|既定値に戻す|このブラウザに保存されます|表示件数|該当なし。条件を緩めてください。|条件の内訳|銘柄コード・企業名で検索|すべて|この条件を既定値に戻す|すべての条件を既定値に戻す|しきい値
銘柄|セクター|株価|成立条件
総合ブル/ベア指数|最も強い項目：{best}（{bv}）。最も弱い項目：{worst}（{wv}）。|今月の大きな動き|分類ごとに1つ、過去1か月の変化を自身の5年レンジに対する比率で比較しています。|主要市場|データ基準日 {d}|指標・株式・ETFを検索|株式とETF|「{q}」に一致する項目はありません。
システム|ライト|ダーク|全{n}件を表示|折りたたむ|{n}年|{n}日|算出方法と限界
名称|直近値|200日平均|上|下
セクターローテーション|セクター|S&P比 3M|200日線を上回る銘柄|相対ローテーション（RRG）|横軸：S&P 500に対する3か月超過リターン。縦軸：1か月超過リターン。|先行|鈍化|遅行|改善|規模と1か月リターン|面積は構成銘柄数、色は1か月リターン。
暗号資産|恐怖・強欲指数|極度の恐怖|恐怖|中立|強欲|極度の強欲|{y}年以降の日数の割合
世界の市場|市場|推移|為替|レート|200日平均を上回る|200日平均を下回る|現地通貨建て、配当を含まない価格指数。
機関投資家の保有（13F）|四半期|評価額|銘柄数|上位10銘柄|四半期の変化|業種構成|13Fは米国株の買い持ちのみが対象で、空売り、オプション、海外株は含みません。約45日遅れで公表されます。|新規|買い増し|削減|売却|保有の内訳|保有額の推移
過去の基準率|条件別の基準率|下落の記録|季節性|S&P 500の月別平均リターンと、上昇した年の割合。配当は含みません。|区間|高値|安値|下落率|下落期間|回復期間
定義|算出方法|注意点|調査・学習用です。投資助言ではありません。|価格は{d}時点です。新しいデータはまだ届いていません。|金利・信用データは{d}時点です。市場価格は最新です。`;
  L.ko = `개요|지표|섹터|암호화폐|글로벌|보유 종목|리서치|홈|산출 방식과 출처
조 달러|천 BTC|일
조건 설정|기본값으로|이 브라우저에 저장됩니다|표시 개수|일치하는 종목이 없습니다. 조건을 완화해 보세요.|조건별 결과|종목 코드 또는 회사명 검색|전체|이 조건 초기화|모든 조건 초기화|기준값
종목|섹터|가격|충족 조건
종합 강세/약세 지수|가장 강한 항목: {best} ({bv}). 가장 약한 항목: {worst} ({wv}).|이번 달 큰 변동|분류마다 하나씩, 최근 1개월 변화를 해당 지표의 5년 범위와 비교해 골랐습니다.|주요 시장|데이터 기준일 {d}|지표, 주식, ETF 검색|주식과 ETF|“{q}”에 대한 결과가 없습니다.
시스템|라이트|다크|전체 {n}건 보기|접기|{n}년|{n}일|산출 방식과 한계
이름|현재 값|200일 평균|위|아래
섹터 로테이션|섹터|S&P 대비 3M|200일선 위 종목|상대 로테이션(RRG)|가로축: S&P 500 대비 3개월 초과수익. 세로축: 1개월 초과수익.|선도|약화|부진|개선|규모와 1개월 수익률|면적은 구성 종목 수, 색은 1개월 수익률입니다.
암호화폐|공포·탐욕 지수|극단적 공포|공포|중립|탐욕|극단적 탐욕|{y}년 이후 일수 비중
글로벌 시장|시장|추이|환율|환율|200일 평균 위|200일 평균 아래|현지 통화 기준, 배당을 제외한 가격 지수입니다.
기관 보유 종목(13F)|분기|평가액|종목 수|상위 10개 종목|분기 변동|업종 구성|13F는 미국 주식 매수 포지션만 포함하며 공매도, 옵션, 해외 주식은 빠져 있습니다. 약 45일 늦게 공개됩니다.|신규|확대|축소|청산|보유 분포|보유액 추이
과거 기준율|조건별 기준율|하락 기록|계절성|S&P 500의 월별 평균 수익률과 상승한 해의 비율입니다. 배당은 제외됩니다.|구간|고점|저점|하락폭|하락 기간|회복 기간
정의|산출 방식|주의점|연구와 학습용이며 투자 조언이 아닙니다.|가격은 {d} 기준입니다. 새 데이터가 아직 도착하지 않았습니다.|금리와 신용 데이터는 {d} 기준입니다. 시장 가격은 최신입니다.`;
  L.de = `Überblick|Indikatoren|Sektoren|Krypto|Global|Bestände|Research|Startseite|Methode und Quellen
Bio. $|Tsd. BTC|Tage
Parameter|Zurücksetzen|In diesem Browser gespeichert|Anzeigen|Keine Treffer. Lockern Sie die Parameter.|Bedingungen im Einzelnen|Ticker oder Firma suchen|Alle|Diese Regel zurücksetzen|Alle Parameter zurücksetzen|Schwelle
Aktie|Sektor|Kurs|Auslöser
Zusammengesetzter Bullen-/Bären-Index|Stärkster Teil: {best} ({bv}). Schwächster: {worst} ({wv}).|Größte Bewegungen des Monats|Je Kategorie die größte Einmonatsänderung im Verhältnis zur eigenen Fünfjahresspanne.|Wichtige Märkte|Datenstand {d}|Indikatoren, Aktien, ETFs suchen|Aktien und ETFs|Keine Treffer für „{q}“.
System|Hell|Dunkel|Alle {n} anzeigen|Weniger anzeigen|{n} J.|{n} T.|Berechnung und Grenzen
Name|Aktuell|200-Tage-Schnitt|Darüber|Darunter
Sektorrotation|Sektor|ggü. S&P 3M|Titel über 200 Tagen|Relative Rotation (RRG)|Waagerecht: Mehrrendite zum S&P 500 über 3 Monate. Senkrecht: über 1 Monat.|Führend|Nachlassend|Zurückliegend|Aufholend|Größe und 1-Monats-Rendite|Fläche: Zahl der Titel. Farbe: Rendite über 1 Monat.
Krypto|Fear-&-Greed-Index|Extreme Angst|Angst|Neutral|Gier|Extreme Gier|Anteil der Tage seit {y}
Weltmärkte|Markt|Verlauf|Währungen|Kurs|Über dem 200-Tage-Schnitt|Unter dem 200-Tage-Schnitt|Kursindizes in Landeswährung, ohne Dividenden.
Institutionelle Bestände (13F)|Quartal|Wert|Positionen|Top 10|Änderungen im Quartal|Sektoren|13F umfasst nur US-Aktien im Bestand, keine Leerverkäufe, Optionen oder Auslandstitel, und erscheint rund 45 Tage später.|Neu|Aufgestockt|Reduziert|Verkauft|Verteilung|Entwicklung des Bestandswerts
Historische Basisraten|Bedingte Basisraten|Rückschläge|Saisonalität|Durchschnittliche Monatsrendite des S&P 500 und Anteil der Jahre mit Anstieg. Ohne Dividenden.|Bereich|Hoch|Tief|Rückgang|Dauer des Falls|Erholung
Definition|Berechnung|Vorbehalte|Nur für Forschung und Lehre. Keine Anlageberatung.|Kurse vom {d}. Neuere Daten sind noch nicht eingetroffen.|Zins- und Kreditdaten vom {d}. Die Marktkurse sind aktuell.`;
  L.fr = `Vue d'ensemble|Indicateurs|Secteurs|Crypto|Monde|Portefeuilles|Recherche|Accueil|Méthode et sources
bill. $|k BTC|jours
Paramètres|Réinitialiser|Enregistré dans ce navigateur|Afficher|Aucun résultat. Assouplissez les paramètres.|Détail des conditions|Rechercher un code ou une société|Tous|Réinitialiser cette règle|Réinitialiser tous les paramètres|Seuil
Action|Secteur|Cours|Conditions remplies
Indice composite haussier/baissier|Composante la plus forte : {best} ({bv}). La plus faible : {worst} ({wv}).|Plus fortes variations du mois|La plus forte variation sur un mois de chaque catégorie, rapportée à son amplitude sur cinq ans.|Marchés clés|Données au {d}|Rechercher indicateurs, actions, ETF|Actions et ETF|Aucun résultat pour « {q} ».
Système|Clair|Sombre|Tout afficher ({n})|Réduire|{n} ans|{n} j|Méthode de calcul et limites
Nom|Dernier|Moyenne 200 jours|Au-dessus|En dessous
Rotation sectorielle|Secteur|vs S&P 3M|Titres au-dessus de 200 j|Rotation relative (RRG)|Horizontal : surperformance sur 3 mois face au S&P 500. Vertical : sur 1 mois.|En tête|En repli|À la traîne|En progrès|Taille et rendement sur 1 mois|Surface : nombre de titres. Couleur : rendement sur 1 mois.
Crypto|Indice peur et avidité|Peur extrême|Peur|Neutre|Avidité|Avidité extrême|Part des jours depuis {y}
Marchés mondiaux|Marché|Évolution|Devises|Taux|Au-dessus de la moyenne 200 jours|Sous la moyenne 200 jours|Indices de prix en monnaie locale, hors dividendes.
Portefeuilles institutionnels (13F)|Trimestre|Valeur|Positions|10 premières positions|Changements du trimestre|Répartition sectorielle|Le 13F couvre seulement les actions américaines détenues, sans ventes à découvert, options ni titres étrangers, avec environ 45 jours de retard.|Nouveau|Renforcé|Allégé|Soldé|Répartition|Évolution de la valeur détenue
Taux de base historiques|Taux de base conditionnels|Historique des baisses|Saisonnalité|Rendement mensuel moyen du S&P 500 et part des années en hausse. Hors dividendes.|Tranche|Sommet|Creux|Baisse|Durée de la baisse|Reprise
Définition|Calcul|Limites|À but de recherche et d'apprentissage. Pas un conseil en investissement.|Cours au {d}. Les données plus récentes ne sont pas encore arrivées.|Données de taux et de crédit au {d}. Les cours de marché sont à jour.`;
  L.nl = `Overzicht|Indicatoren|Sectoren|Crypto|Wereld|Posities|Onderzoek|Startpagina|Methode en bronnen
bln $|dzd. BTC|dagen
Parameters|Herstellen|Opgeslagen in deze browser|Toon|Geen resultaten. Versoepel de parameters.|Voorwaarden in detail|Zoek ticker of bedrijf|Alles|Deze regel herstellen|Alle parameters herstellen|Drempel
Aandeel|Sector|Koers|Voldane voorwaarden
Samengestelde bull/bear-index|Sterkste onderdeel: {best} ({bv}). Zwakste: {worst} ({wv}).|Grootste bewegingen deze maand|Per categorie de grootste verandering in één maand, afgezet tegen de eigen vijfjaarsbandbreedte.|Belangrijke markten|Gegevens t/m {d}|Zoek indicatoren, aandelen, ETF's|Aandelen en ETF's|Niets gevonden voor “{q}”.
Systeem|Licht|Donker|Toon alle {n}|Toon minder|{n} jr|{n} d|Berekening en beperkingen
Naam|Laatste|200-daags gemiddelde|Erboven|Eronder
Sectorrotatie|Sector|vs S&P 3M|Aandelen boven 200 dagen|Relatieve rotatie (RRG)|Horizontaal: extra rendement op 3 maanden t.o.v. de S&P 500. Verticaal: op 1 maand.|Leidend|Verzwakkend|Achterblijvend|Verbeterend|Omvang en rendement op 1 maand|Oppervlak: aantal aandelen. Kleur: rendement op 1 maand.
Crypto|Angst- en hebzuchtindex|Extreme angst|Angst|Neutraal|Hebzucht|Extreme hebzucht|Aandeel van de dagen sinds {y}
Wereldmarkten|Markt|Verloop|Valuta|Koers|Boven het 200-daags gemiddelde|Onder het 200-daags gemiddelde|Prijsindices in lokale valuta, zonder dividend.
Institutionele posities (13F)|Kwartaal|Waarde|Posities|Top 10|Wijzigingen dit kwartaal|Sectorverdeling|13F omvat alleen gekochte Amerikaanse aandelen, geen shorts, opties of buitenlandse posities, en verschijnt circa 45 dagen later.|Nieuw|Uitgebreid|Afgebouwd|Verkocht|Verdeling|Verloop van de waarde
Historische basiskansen|Voorwaardelijke basiskansen|Koersdalingen|Seizoenspatroon|Gemiddeld maandrendement van de S&P 500 en het aandeel jaren met winst. Zonder dividend.|Bereik|Top|Dal|Daling|Duur van de daling|Herstel
Definitie|Berekening|Kanttekeningen|Alleen voor onderzoek en leren. Geen beleggingsadvies.|Koersen van {d}. Nieuwere gegevens zijn nog niet binnen.|Rente- en kredietgegevens van {d}. Marktkoersen zijn actueel.`;
  L.es = `Resumen|Indicadores|Sectores|Cripto|Global|Carteras|Análisis|Inicio|Método y fuentes
bill. $|mil BTC|días
Parámetros|Restablecer|Guardado en este navegador|Mostrar|Sin resultados. Relaje los parámetros.|Detalle de condiciones|Buscar símbolo o empresa|Todos|Restablecer esta regla|Restablecer todos los parámetros|Umbral
Acción|Sector|Precio|Condiciones cumplidas
Índice compuesto alcista/bajista|Componente más fuerte: {best} ({bv}). Más débil: {worst} ({wv}).|Mayores movimientos del mes|El mayor cambio en un mes de cada categoría, respecto a su propio rango de cinco años.|Mercados clave|Datos al {d}|Buscar indicadores, acciones, ETF|Acciones y ETF|Sin resultados para «{q}».
Sistema|Claro|Oscuro|Mostrar los {n}|Mostrar menos|{n} años|{n} d|Cómo se calcula y sus límites
Nombre|Último|Media de 200 días|Por encima|Por debajo
Rotación sectorial|Sector|vs S&P 3M|Valores sobre 200 días|Rotación relativa (RRG)|Horizontal: exceso de rentabilidad a 3 meses frente al S&P 500. Vertical: a 1 mes.|Líder|Perdiendo fuerza|Rezagado|Mejorando|Tamaño y rentabilidad a 1 mes|Área: número de valores. Color: rentabilidad a 1 mes.
Cripto|Índice de miedo y codicia|Miedo extremo|Miedo|Neutral|Codicia|Codicia extrema|Porcentaje de días desde {y}
Mercados globales|Mercado|Evolución|Divisas|Cambio|Sobre la media de 200 días|Bajo la media de 200 días|Índices de precios en moneda local, sin dividendos.
Carteras institucionales (13F)|Trimestre|Valor|Posiciones|10 mayores posiciones|Cambios del trimestre|Distribución sectorial|El 13F solo incluye acciones de EE. UU. compradas, sin cortos, opciones ni valores extranjeros, y llega unos 45 días después.|Nueva|Ampliada|Reducida|Cerrada|Distribución|Evolución del valor
Tasas base históricas|Tasas base condicionales|Registro de caídas|Estacionalidad|Rentabilidad mensual media del S&P 500 y porcentaje de años con subida. Sin dividendos.|Tramo|Máximo|Mínimo|Caída|Duración de la caída|Recuperación
Definición|Cálculo|Limitaciones|Solo para investigación y aprendizaje. No es asesoramiento de inversión.|Precios del {d}. Aún no han llegado datos más recientes.|Datos de tipos y crédito del {d}. Los precios de mercado están al día.`;
  L.ar = `نظرة عامة|المؤشرات|القطاعات|العملات الرقمية|العالم|الحيازات|الأبحاث|الرئيسية|المنهجية والمصادر
تريليون $|ألف BTC|يوم
الإعدادات|استعادة الافتراضي|محفوظ في هذا المتصفح|عرض|لا توجد نتائج. خفّف الشروط.|تفاصيل الشروط|ابحث عن رمز أو شركة|الكل|استعادة هذا الشرط|استعادة كل الشروط|الحد
السهم|القطاع|السعر|الشروط المتحققة
المؤشر المركّب للصعود والهبوط|أقوى مكوّن: {best} ({bv}). أضعف مكوّن: {worst} ({wv}).|أكبر التحركات هذا الشهر|أكبر تغير خلال شهر في كل فئة، نسبةً إلى نطاقه في خمس سنوات.|الأسواق الرئيسية|البيانات حتى {d}|ابحث عن مؤشرات وأسهم وصناديق|الأسهم والصناديق|لا نتائج لـ «{q}».
النظام|فاتح|داكن|عرض الكل ({n})|عرض أقل|{n} سنة|{n} يوم|طريقة الحساب وحدودها
الاسم|الأخير|متوسط 200 يوم|فوقه|تحته
دوران القطاعات|القطاع|مقابل S&P 3M|أسهم فوق متوسط 200 يوم|الدوران النسبي (RRG)|أفقيًا: العائد الزائد على S&P 500 خلال 3 أشهر. عموديًا: خلال شهر.|متصدر|يضعف|متأخر|يتحسن|الحجم وعائد شهر|المساحة: عدد الأسهم. اللون: العائد خلال شهر.
العملات الرقمية|مؤشر الخوف والطمع|خوف شديد|خوف|محايد|طمع|طمع شديد|نسبة الأيام منذ {y}
الأسواق العالمية|السوق|المسار|العملات|السعر|فوق متوسط 200 يوم|تحت متوسط 200 يوم|مؤشرات أسعار بالعملة المحلية دون توزيعات.
حيازات المؤسسات (13F)|الربع|القيمة|المراكز|أكبر 10 مراكز|تغيرات الربع|توزيع القطاعات|يشمل 13F الأسهم الأمريكية المشتراة فقط، دون البيع على المكشوف والخيارات والأسهم الأجنبية، ويصدر بعد نحو 45 يومًا.|جديد|زيادة|خفض|خروج|التوزيع|تطور قيمة الحيازات
المعدلات التاريخية|المعدلات المشروطة|سجل الهبوط|الموسمية|متوسط عائد S&P 500 لكل شهر ونسبة السنوات الصاعدة. دون توزيعات.|النطاق|القمة|القاع|الهبوط|مدة الهبوط|التعافي
التعريف|طريقة الحساب|محاذير|لأغراض البحث والتعلم فقط. ليست نصيحة استثمارية.|الأسعار بتاريخ {d}. لم تصل بيانات أحدث بعد.|بيانات الفائدة والائتمان بتاريخ {d}. أسعار السوق محدّثة.`;

  Object.keys(L).forEach(function (loc) {
    var vals = L[loc].split(/[|\n]/), dict = {};
    if (vals.length !== KEYS.length) throw new Error("i18n-ui " + loc + ": " + vals.length + " / " + KEYS.length);
    KEYS.forEach(function (k, i) { dict[k] = vals[i]; });
    put(loc, dict);
  });
})();
