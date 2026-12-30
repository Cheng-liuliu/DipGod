/* Interface strings added or rewritten in the 2026-12 redesign, plus the module
   strings that used to exist only in English and Chinese. Loaded after every
   other pack, so these win. */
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
    "u.yr": "{n} yr", "u.d": "{n} d",
    "notes.more": "How it is built, and its limits",
    "research.seasonNote": "Average S&P 500 return by month, with the share of years that rose. Price only.",
    "research.recover": "Recovery", "research.days": "Fall lasted",
    "col.name": "Name", "col.last": "Last", "col.ma200": "200-day average", "col.above": "Above", "col.below": "Below",
    "sectors.breadth": "Members above 200-day", "sectors.map": "Size and 1-month return",
    "nav.method": "Method and sources", "holdings.trend": "Reported value by quarter",
    "footer.disc": "For research and learning only. Not investment advice."
  });
  put("zh-TW", {
    "nav.overview": "概覽",
    "nav.indicators": "指標",
    "nav.sectors": "板塊",
    "nav.crypto": "加密",
    "nav.global": "全球",
    "nav.holdings": "持倉",
    "nav.home": "首頁",
    "unit.tn": "萬億美元",
    "unit.kbtc": "萬枚",
    "unit.btc": "枚",
    "unit.day": "天",
    "unit.sigma": "σ",
    "nav.research": "研究",
    "scr.settings": "參數",
    "scr.mode": "閾值模式",
    "scr.adaptive": "自適應（個股歷史分位）",
    "scr.absolute": "絕對閾值",
    "scr.reset": "恢復預設",
    "scr.persist": "參數保存在本地",
    "scr.gateTrend": "只在上升趨勢中篩選（價格在上升的 200 日線上方）",
    "scr.gateMa": "只保留 50 日線在 200 日線上方",
    "scr.col.stock": "股票",
    "scr.col.sector": "行業",
    "scr.col.price": "現價",
    "scr.col.chg": "1D",
    "scr.col.score": "評分",
    "scr.col.signals": "觸發項",
    "scr.col.trend": "近一年",
    "scr.empty": "沒有符合條件的股票，試著放寬參數。",
    "scr.detail": "條件拆解",
    "scr.rule": "規則",
    "scr.value": "當前值",
    "scr.state": "結果",
    "scr.threshold": "閾值",
    "scr.above": "高於",
    "scr.below": "低於",
    "scr.search": "搜尋代碼或公司名",
    "scr.grp.all": "全部",
    "scr.grp.sp500": "標普500",
    "scr.grp.ndx": "納指100",
    "scr.grp.r1000": "羅素1000",
    "scr.grp.r2000": "羅素2000",
    "scr.grp.etf": "ETF",
    "scr.grp.reddit": "Reddit 100",
    "scr.ev.n": "觸發次數",
    "scr.ev.a20": "20 日超額",
    "scr.ev.a60": "60 日超額",
    "scr.ev.mdd": "60 日內最大回撤",
    "scr.ev.base": "隨機個股",
    "scr.resetOne": "恢復這條規則的預設值",
    "scr.resetAll": "恢復全部預設參數",
    "scr.matched": "檔符合",
    "quick.sectors": "板塊輪動",
    "quick.crypto": "加密貨幣",
    "quick.global": "全球市場",
    "quick.holdings": "機構持倉",
    "quick.research": "歷史基準率",
    "quick.dd": "次回撤",
    "movers.title": "本月變化最大",
    "movers.sub": "每個分類各取一個，按近 1 個月變化占自身 5 年區間的比例排序。",
    "sectors.title": "板塊輪動",
    "sectors.desc": "11 個 GICS 板塊的收益、相對強弱與寬度。",
    "sectors.heat": "板塊熱力圖",
    "sectors.rrg": "相對輪動（RRG）",
    "sectors.rrgNote": "橫軸：3 個月相對標普的超額收益；縱軸：近 1 個月超額收益。",
    "sectors.breadth": "站上 200 日線的成分股",
    "sectors.breadthNote": "板塊內成分股站上 200 日均線的比例。",
    "sectors.sector": "板塊",
    "sectors.vs": "相對標普 3M",
    "sectors.leading": "領先",
    "sectors.weakening": "轉弱",
    "sectors.lagging": "落後",
    "sectors.improving": "改善",
    "crypto.title": "加密貨幣",
    "crypto.desc": "價格、槓桿與鏈上流動性，與美股用同一套框架對比。",
    "crypto.fng": "恐懼 & 貪婪指數",
    "fng.extreme_fear": "極度恐慌",
    "fng.fear": "恐慌",
    "fng.neutral": "中性",
    "fng.greed": "貪婪",
    "fng.extreme_greed": "極度貪婪",
    "fng.days": "天",
    "fng.total": "天歷史",
    "fng.r.1Y": "1年",
    "fng.r.3Y": "3年",
    "fng.r.5Y": "5年",
    "fng.r.10Y": "10年",
    "fng.r.MAX": "全部",
    "global.title": "全球市場",
    "global.desc": "主要股指與匯率的近期表現，按 1 個月收益排序。",
    "global.market": "市場",
    "global.index": "指數",
    "global.trend": "走勢",
    "global.fx": "主要匯率",
    "global.rate": "匯率",
    "global.heat": "全球熱力圖",
    "global.table": "市場明細",
    "global.heatNote": "按所選週期著色：綠 = 上漲，紅 = 下跌；點擊任一市場查看完整走勢。",
    "global.p.d": "1D",
    "global.p.w": "1W",
    "global.p.m": "1M",
    "global.p.m3": "3M",
    "global.p.m6": "6M",
    "global.p.ytd": "YTD",
    "global.p.y1": "1Y",
    "global.above": "站上 200 日均線",
    "global.below": "跌破 200 日均線",
    "global.note": "本幣計價 · 價格指數（不含股息）",
    "sectors.map": "規模與 1 個月收益",
    "sectors.mapNote": "面積 = 成分股數量；顏色 = 近 1 個月收益。",
    "holdings.dist": "持倉分布",
    "holdings.trend": "持倉市值變化",
    "holdings.title": "機構持倉（13F）",
    "holdings.desc": "來自 SEC 13F 的公開持倉，季度披露，滯後約 45 天。",
    "holdings.quarter": "季度",
    "holdings.value": "持倉市值",
    "holdings.positions": "持倉數",
    "holdings.top": "前十大持倉",
    "holdings.changes": "季度變動",
    "holdings.mix": "行業分布",
    "holdings.note": "13F 只含美股多頭，不含空頭、選擇權與海外持倉；資料滯後約 45 天。",
    "holdings.new": "新建",
    "holdings.add": "加倉",
    "holdings.trim": "減倉",
    "holdings.exit": "清倉",
    "research.title": "歷史基準率",
    "research.desc": "把「現在這個讀數」放回歷史：同樣的位置，之後發生了什麼。",
    "research.base": "條件基準率",
    "research.dd": "回撤登記",
    "research.season": "季節性",
    "modal.def": "定義",
    "modal.calc": "構造方式",
    "modal.caveat": "局限與陷阱",
    "research.bucket": "分位區間",
    "research.peak": "高點",
    "research.trough": "低點",
    "research.depth": "跌幅",
    "research.days": "下跌用時",
    "research.recover": "收復用時",
    "research.d": "天",
    "comp.name": "綜合牛熊指數",
    "snap.title": "主要市場",
    "data.asof": "資料截至 {d}",
    "search.stocks": "股票與 ETF",
    "empty.q": "沒有找到“{q}”。",
    "theme.system": "跟隨系統",
    "theme.light": "淺色",
    "theme.dark": "深色",
    "u.yr": "{n} 年",
    "u.d": "{n} 天",
    "notes.more": "構造方式與局限",
    "research.seasonNote": "標普 500 各月平均漲跌幅，下方為上漲年份占比。價格指數，不含股息。",
    "col.name": "名稱",
    "col.last": "現值",
    "col.ma200": "200 日均線",
    "col.above": "上方",
    "col.below": "下方",
    "nav.method": "方法與來源"
  });
  put("zh-TW", {
    "note.parts": "最強分項：{best}（{bv}）。最弱：{worst}（{wv}）。",
    "search.ph": "搜尋指標、股票、ETF", "footer.disc": "僅供研究與學習，不構成投資建議。"
  });

  put("en", { "a11y.skip": "Skip to content" });
  put("zh-TW", { "a11y.skip": "跳到主要內容" });
  put("ja", { "a11y.skip": "本文へ移動" });
  put("ko", { "a11y.skip": "본문으로 이동" });
  put("de", { "a11y.skip": "Zum Inhalt" });
  put("fr", { "a11y.skip": "Aller au contenu" });
  put("nl", { "a11y.skip": "Naar de inhoud" });
  put("es", { "a11y.skip": "Ir al contenido" });

  /* after the day of the data, once a newer day has closed (market-day.js) */
  put("en", { "data.soon": "Updating" });
  put("zh-TW", { "data.soon": "更新中" });
  put("ja", { "data.soon": "更新中" });
  put("ko", { "data.soon": "업데이트 중" });
  put("de", { "data.soon": "Wird aktualisiert" });
  put("fr", { "data.soon": "Mise à jour en cours" });
  put("nl", { "data.soon": "Wordt bijgewerkt" });
  put("es", { "data.soon": "Actualizando" });

  /* the short line under a stock's chart */
  put("en", { "nfa": "Not investment advice" });
  put("zh-TW", { "nfa": "不構成投資建議" });
  put("ja", { "nfa": "投資助言ではありません" });
  put("ko", { "nfa": "투자 조언이 아닙니다" });
  put("de", { "nfa": "Keine Anlageberatung" });
  put("fr", { "nfa": "Pas un conseil en investissement" });
  put("nl", { "nfa": "Geen beleggingsadvies" });
  put("es", { "nfa": "No es asesoramiento de inversión" });

  var KEYS = ("nav.overview nav.indicators nav.sectors nav.crypto nav.global nav.holdings nav.research nav.home nav.method " +
    "unit.tn unit.kbtc unit.day " +
    "scr.settings scr.reset scr.persist scr.empty scr.detail scr.search scr.grp.all scr.resetOne scr.resetAll scr.threshold " +
    "scr.col.stock scr.col.sector scr.col.price scr.col.signals " +
    "comp.name note.parts movers.title movers.sub snap.title data.asof search.ph search.stocks empty.q " +
    "theme.system theme.light theme.dark u.yr u.d notes.more " +
    "col.name col.last col.ma200 col.above col.below " +
    "sectors.title sectors.sector sectors.vs sectors.breadth sectors.rrg sectors.rrgNote sectors.leading sectors.weakening sectors.lagging sectors.improving sectors.map sectors.mapNote " +
    "crypto.title crypto.fng fng.extreme_fear fng.fear fng.neutral fng.greed fng.extreme_greed " +
    "global.title global.market global.trend global.fx global.rate global.above global.below global.note " +
    "holdings.title holdings.quarter holdings.value holdings.positions holdings.top holdings.changes holdings.mix holdings.note holdings.new holdings.add holdings.trim holdings.exit holdings.dist holdings.trend " +
    "research.title research.base research.dd research.season research.seasonNote research.bucket research.peak research.trough research.depth research.days research.recover " +
    "modal.def modal.calc modal.caveat footer.disc").split(" ");

  var L = {};
  L.ja = `概要|指標|セクター|暗号資産|世界|保有銘柄|リサーチ|ホーム|算出方法と出典
兆ドル|千BTC|日
条件設定|既定値に戻す|このブラウザに保存されます|該当なし。条件を緩めてください。|条件の内訳|銘柄コード・企業名で検索|すべて|この条件を既定値に戻す|すべての条件を既定値に戻す|しきい値
銘柄|セクター|株価|成立条件
総合ブル/ベア指数|最も強い項目：{best}（{bv}）。最も弱い項目：{worst}（{wv}）。|今月の大きな動き|分類ごとに1つ、過去1か月の変化を自身の5年レンジに対する比率で比較しています。|主要市場|データ基準日 {d}|指標・株式・ETFを検索|株式とETF|「{q}」に一致する項目はありません。
システム|ライト|ダーク|{n}年|{n}日|算出方法と限界
名称|直近値|200日平均|上|下
セクターローテーション|セクター|S&P比 3M|200日線を上回る銘柄|相対ローテーション（RRG）|横軸：S&P 500に対する3か月超過リターン。縦軸：1か月超過リターン。|先行|鈍化|遅行|改善|規模と1か月リターン|面積は構成銘柄数、色は1か月リターン。
暗号資産|恐怖・強欲指数|極度の恐怖|恐怖|中立|強欲|極度の強欲
世界の市場|市場|推移|為替|レート|200日平均を上回る|200日平均を下回る|現地通貨建て、配当を含まない価格指数。
機関投資家の保有（13F）|四半期|評価額|銘柄数|上位10銘柄|四半期の変化|業種構成|13Fは米国株の買い持ちのみが対象で、空売り、オプション、海外株は含みません。約45日遅れで公表されます。|新規|買い増し|削減|売却|保有の内訳|保有額の推移
過去の基準率|条件別の基準率|下落の記録|季節性|S&P 500の月別平均リターンと、上昇した年の割合。配当は含みません。|区間|高値|安値|下落率|下落期間|回復期間
定義|算出方法|注意点|調査・学習用です。投資助言ではありません。`;
  L.ko = `개요|지표|섹터|암호화폐|글로벌|보유 종목|리서치|홈|산출 방식과 출처
조 달러|천 BTC|일
조건 설정|기본값으로|이 브라우저에 저장됩니다|일치하는 종목이 없습니다. 조건을 완화해 보세요.|조건별 결과|종목 코드 또는 회사명 검색|전체|이 조건 초기화|모든 조건 초기화|기준값
종목|섹터|가격|충족 조건
종합 강세/약세 지수|가장 강한 항목: {best} ({bv}). 가장 약한 항목: {worst} ({wv}).|이번 달 큰 변동|분류마다 하나씩, 최근 1개월 변화를 해당 지표의 5년 범위와 비교해 골랐습니다.|주요 시장|데이터 기준일 {d}|지표, 주식, ETF 검색|주식과 ETF|“{q}”에 대한 결과가 없습니다.
시스템|라이트|다크|{n}년|{n}일|산출 방식과 한계
이름|현재 값|200일 평균|위|아래
섹터 로테이션|섹터|S&P 대비 3M|200일선 위 종목|상대 로테이션(RRG)|가로축: S&P 500 대비 3개월 초과수익. 세로축: 1개월 초과수익.|선도|약화|부진|개선|규모와 1개월 수익률|면적은 구성 종목 수, 색은 1개월 수익률입니다.
암호화폐|공포·탐욕 지수|극단적 공포|공포|중립|탐욕|극단적 탐욕
글로벌 시장|시장|추이|환율|환율|200일 평균 위|200일 평균 아래|현지 통화 기준, 배당을 제외한 가격 지수입니다.
기관 보유 종목(13F)|분기|평가액|종목 수|상위 10개 종목|분기 변동|업종 구성|13F는 미국 주식 매수 포지션만 포함하며 공매도, 옵션, 해외 주식은 빠져 있습니다. 약 45일 늦게 공개됩니다.|신규|확대|축소|청산|보유 분포|보유액 추이
과거 기준율|조건별 기준율|하락 기록|계절성|S&P 500의 월별 평균 수익률과 상승한 해의 비율입니다. 배당은 제외됩니다.|구간|고점|저점|하락폭|하락 기간|회복 기간
정의|산출 방식|주의점|연구와 학습용이며 투자 조언이 아닙니다.`;
  L.de = `Überblick|Indikatoren|Sektoren|Krypto|Global|Bestände|Research|Startseite|Methode und Quellen
Bio. $|Tsd. BTC|Tage
Parameter|Zurücksetzen|In diesem Browser gespeichert|Keine Treffer. Lockern Sie die Parameter.|Bedingungen im Einzelnen|Ticker oder Firma suchen|Alle|Diese Regel zurücksetzen|Alle Parameter zurücksetzen|Schwelle
Aktie|Sektor|Kurs|Auslöser
Zusammengesetzter Bullen-/Bären-Index|Stärkster Teil: {best} ({bv}). Schwächster: {worst} ({wv}).|Größte Bewegungen des Monats|Je Kategorie die größte Einmonatsänderung im Verhältnis zur eigenen Fünfjahresspanne.|Wichtige Märkte|Datenstand {d}|Indikatoren, Aktien, ETFs suchen|Aktien und ETFs|Keine Treffer für „{q}“.
System|Hell|Dunkel|{n} J.|{n} T.|Berechnung und Grenzen
Name|Aktuell|200-Tage-Schnitt|Darüber|Darunter
Sektorrotation|Sektor|ggü. S&P 3M|Titel über 200 Tagen|Relative Rotation (RRG)|Waagerecht: Mehrrendite zum S&P 500 über 3 Monate. Senkrecht: über 1 Monat.|Führend|Nachlassend|Zurückliegend|Aufholend|Größe und 1-Monats-Rendite|Fläche: Zahl der Titel. Farbe: Rendite über 1 Monat.
Krypto|Fear-&-Greed-Index|Extreme Angst|Angst|Neutral|Gier|Extreme Gier
Weltmärkte|Markt|Verlauf|Währungen|Kurs|Über dem 200-Tage-Schnitt|Unter dem 200-Tage-Schnitt|Kursindizes in Landeswährung, ohne Dividenden.
Institutionelle Bestände (13F)|Quartal|Wert|Positionen|Top 10|Änderungen im Quartal|Sektoren|13F umfasst nur US-Aktien im Bestand, keine Leerverkäufe, Optionen oder Auslandstitel, und erscheint rund 45 Tage später.|Neu|Aufgestockt|Reduziert|Verkauft|Verteilung|Entwicklung des Bestandswerts
Historische Basisraten|Bedingte Basisraten|Rückschläge|Saisonalität|Durchschnittliche Monatsrendite des S&P 500 und Anteil der Jahre mit Anstieg. Ohne Dividenden.|Bereich|Hoch|Tief|Rückgang|Dauer des Falls|Erholung
Definition|Berechnung|Vorbehalte|Nur für Forschung und Lehre. Keine Anlageberatung.`;
  L.fr = `Vue d'ensemble|Indicateurs|Secteurs|Crypto|Monde|Portefeuilles|Recherche|Accueil|Méthode et sources
bill. $|k BTC|jours
Paramètres|Réinitialiser|Enregistré dans ce navigateur|Aucun résultat. Assouplissez les paramètres.|Détail des conditions|Rechercher un code ou une société|Tous|Réinitialiser cette règle|Réinitialiser tous les paramètres|Seuil
Action|Secteur|Cours|Conditions remplies
Indice composite haussier/baissier|Composante la plus forte : {best} ({bv}). La plus faible : {worst} ({wv}).|Plus fortes variations du mois|La plus forte variation sur un mois de chaque catégorie, rapportée à son amplitude sur cinq ans.|Marchés clés|Données au {d}|Rechercher indicateurs, actions, ETF|Actions et ETF|Aucun résultat pour « {q} ».
Système|Clair|Sombre|{n} ans|{n} j|Méthode de calcul et limites
Nom|Dernier|Moyenne 200 jours|Au-dessus|En dessous
Rotation sectorielle|Secteur|vs S&P 3M|Titres au-dessus de 200 j|Rotation relative (RRG)|Horizontal : surperformance sur 3 mois face au S&P 500. Vertical : sur 1 mois.|En tête|En repli|À la traîne|En progrès|Taille et rendement sur 1 mois|Surface : nombre de titres. Couleur : rendement sur 1 mois.
Crypto|Indice peur et avidité|Peur extrême|Peur|Neutre|Avidité|Avidité extrême
Marchés mondiaux|Marché|Évolution|Devises|Taux|Au-dessus de la moyenne 200 jours|Sous la moyenne 200 jours|Indices de prix en monnaie locale, hors dividendes.
Portefeuilles institutionnels (13F)|Trimestre|Valeur|Positions|10 premières positions|Changements du trimestre|Répartition sectorielle|Le 13F couvre seulement les actions américaines détenues, sans ventes à découvert, options ni titres étrangers, avec environ 45 jours de retard.|Nouveau|Renforcé|Allégé|Soldé|Répartition|Évolution de la valeur détenue
Taux de base historiques|Taux de base conditionnels|Historique des baisses|Saisonnalité|Rendement mensuel moyen du S&P 500 et part des années en hausse. Hors dividendes.|Tranche|Sommet|Creux|Baisse|Durée de la baisse|Reprise
Définition|Calcul|Limites|À but de recherche et d'apprentissage. Pas un conseil en investissement.`;
  L.nl = `Overzicht|Indicatoren|Sectoren|Crypto|Wereld|Posities|Onderzoek|Startpagina|Methode en bronnen
bln $|dzd. BTC|dagen
Parameters|Herstellen|Opgeslagen in deze browser|Geen resultaten. Versoepel de parameters.|Voorwaarden in detail|Zoek ticker of bedrijf|Alles|Deze regel herstellen|Alle parameters herstellen|Drempel
Aandeel|Sector|Koers|Voldane voorwaarden
Samengestelde bull/bear-index|Sterkste onderdeel: {best} ({bv}). Zwakste: {worst} ({wv}).|Grootste bewegingen deze maand|Per categorie de grootste verandering in één maand, afgezet tegen de eigen vijfjaarsbandbreedte.|Belangrijke markten|Gegevens t/m {d}|Zoek indicatoren, aandelen, ETF's|Aandelen en ETF's|Niets gevonden voor “{q}”.
Systeem|Licht|Donker|{n} jr|{n} d|Berekening en beperkingen
Naam|Laatste|200-daags gemiddelde|Erboven|Eronder
Sectorrotatie|Sector|vs S&P 3M|Aandelen boven 200 dagen|Relatieve rotatie (RRG)|Horizontaal: extra rendement op 3 maanden t.o.v. de S&P 500. Verticaal: op 1 maand.|Leidend|Verzwakkend|Achterblijvend|Verbeterend|Omvang en rendement op 1 maand|Oppervlak: aantal aandelen. Kleur: rendement op 1 maand.
Crypto|Angst- en hebzuchtindex|Extreme angst|Angst|Neutraal|Hebzucht|Extreme hebzucht
Wereldmarkten|Markt|Verloop|Valuta|Koers|Boven het 200-daags gemiddelde|Onder het 200-daags gemiddelde|Prijsindices in lokale valuta, zonder dividend.
Institutionele posities (13F)|Kwartaal|Waarde|Posities|Top 10|Wijzigingen dit kwartaal|Sectorverdeling|13F omvat alleen gekochte Amerikaanse aandelen, geen shorts, opties of buitenlandse posities, en verschijnt circa 45 dagen later.|Nieuw|Uitgebreid|Afgebouwd|Verkocht|Verdeling|Verloop van de waarde
Historische basiskansen|Voorwaardelijke basiskansen|Koersdalingen|Seizoenspatroon|Gemiddeld maandrendement van de S&P 500 en het aandeel jaren met winst. Zonder dividend.|Bereik|Top|Dal|Daling|Duur van de daling|Herstel
Definitie|Berekening|Kanttekeningen|Alleen voor onderzoek en leren. Geen beleggingsadvies.`;
  L.es = `Resumen|Indicadores|Sectores|Cripto|Global|Carteras|Análisis|Inicio|Método y fuentes
bill. $|mil BTC|días
Parámetros|Restablecer|Guardado en este navegador|Sin resultados. Relaje los parámetros.|Detalle de condiciones|Buscar símbolo o empresa|Todos|Restablecer esta regla|Restablecer todos los parámetros|Umbral
Acción|Sector|Precio|Condiciones cumplidas
Índice compuesto alcista/bajista|Componente más fuerte: {best} ({bv}). Más débil: {worst} ({wv}).|Mayores movimientos del mes|El mayor cambio en un mes de cada categoría, respecto a su propio rango de cinco años.|Mercados clave|Datos al {d}|Buscar indicadores, acciones, ETF|Acciones y ETF|Sin resultados para «{q}».
Sistema|Claro|Oscuro|{n} años|{n} d|Cómo se calcula y sus límites
Nombre|Último|Media de 200 días|Por encima|Por debajo
Rotación sectorial|Sector|vs S&P 3M|Valores sobre 200 días|Rotación relativa (RRG)|Horizontal: exceso de rentabilidad a 3 meses frente al S&P 500. Vertical: a 1 mes.|Líder|Perdiendo fuerza|Rezagado|Mejorando|Tamaño y rentabilidad a 1 mes|Área: número de valores. Color: rentabilidad a 1 mes.
Cripto|Índice de miedo y codicia|Miedo extremo|Miedo|Neutral|Codicia|Codicia extrema
Mercados globales|Mercado|Evolución|Divisas|Cambio|Sobre la media de 200 días|Bajo la media de 200 días|Índices de precios en moneda local, sin dividendos.
Carteras institucionales (13F)|Trimestre|Valor|Posiciones|10 mayores posiciones|Cambios del trimestre|Distribución sectorial|El 13F solo incluye acciones de EE. UU. compradas, sin cortos, opciones ni valores extranjeros, y llega unos 45 días después.|Nueva|Ampliada|Reducida|Cerrada|Distribución|Evolución del valor
Tasas base históricas|Tasas base condicionales|Registro de caídas|Estacionalidad|Rentabilidad mensual media del S&P 500 y porcentaje de años con subida. Sin dividendos.|Tramo|Máximo|Mínimo|Caída|Duración de la caída|Recuperación
Definición|Cálculo|Limitaciones|Solo para investigación y aprendizaje. No es asesoramiento de inversión.`;

  Object.keys(L).forEach(function (loc) {
    var vals = L[loc].split(/[|\n]/), dict = {};
    if (vals.length !== KEYS.length) throw new Error("i18n-ui " + loc + ": " + vals.length + " / " + KEYS.length);
    KEYS.forEach(function (k, i) { dict[k] = vals[i]; });
    put(loc, dict);
  });

  /* shell and search strings, in the order below */
  var SHELL = "nav.screener nav.g.market nav.g.ref nav.collapse search.pages sheet.prev sheet.next".split(" ");
  var M = {
    en: "Signals|Market|Reference|Collapse sidebar|Pages|Previous (K)|Next (J)",
    "zh-TW": "訊號|市場|資料|收起側欄|頁面|上一個 (K)|下一個 (J)",
    ja: "シグナル|市場|資料|サイドバーを折りたたむ|ページ|前へ (K)|次へ (J)",
    ko: "신호|시장|자료|사이드바 접기|페이지|이전 (K)|다음 (J)",
    de: "Signale|Markt|Hintergrund|Seitenleiste einklappen|Seiten|Zurück (K)|Weiter (J)",
    fr: "Signaux|Marché|Références|Réduire le menu|Pages|Précédent (K)|Suivant (J)",
    nl: "Signalen|Markt|Achtergrond|Zijbalk inklappen|Pagina's|Vorige (K)|Volgende (J)",
    es: "Señales|Mercado|Referencia|Contraer menú|Páginas|Anterior (K)|Siguiente (J)"
  };
  Object.keys(M).forEach(function (loc) {
    var vals = M[loc].split("|"), dict = {};
    SHELL.forEach(function (k, i) { dict[k] = vals[i]; });
    put(loc, dict);
  });

  /* market breadth on the overview, test results on the signals page and the landing page */
  var STAT = ("ov.up ov.down ov.above ov.high ov.low ov.dist ev.win ev.rand ev.exc ev.days").split(" ");
  var S = {
    en: "Advancing|Declining|Above 200-day average|Within 5% of 52-week high|RSI below 30|One-day moves, all stocks|Win rate|Random entries|Per trade vs S&P 500|Days held",
    "zh-TW": "上漲|下跌|高於 200 日均線|距 52 週高點 5% 以內|RSI 低於 30|全部個股單日漲跌分布|歷史勝率|隨機買入|每筆相對標普 500|持有天數",
    ja: "値上がり|値下がり|200日線より上|52週高値から5%以内|RSI 30未満|全銘柄の1日騰落分布|勝率|ランダム買い|1取引あたり対S&P 500|保有日数",
    ko: "상승|하락|200일선 위|52주 고점 5% 이내|RSI 30 미만|전 종목 하루 등락 분포|승률|무작위 매수|거래당 S&P 500 대비|보유 일수",
    de: "Gestiegen|Gefallen|Über 200-Tage-Linie|Höchstens 5 % unter 52-Wochen-Hoch|RSI unter 30|Tagesbewegungen aller Aktien|Trefferquote|Zufällige Einstiege|Pro Trade ggü. S&P 500|Haltedauer in Tagen",
    fr: "En hausse|En baisse|Au-dessus de la moyenne 200 j|À moins de 5 % du plus haut 52 sem.|RSI sous 30|Variations du jour, toutes actions|Taux de réussite|Entrées aléatoires|Par trade vs S&P 500|Jours en position",
    nl: "Gestegen|Gedaald|Boven 200-daags gemiddelde|Binnen 5% van 52-weekse top|RSI onder 30|Dagbewegingen, alle aandelen|Winstpercentage|Willekeurige instap|Per trade vs S&P 500|Dagen in bezit",
    es: "Al alza|A la baja|Sobre la media de 200 días|A menos del 5 % del máximo anual|RSI por debajo de 30|Movimientos del día, todas las acciones|Tasa de acierto|Entradas al azar|Por operación vs S&P 500|Días en cartera"
  };
  Object.keys(S).forEach(function (loc) {
    var vals = S[loc].split("|"), dict = {};
    STAT.forEach(function (k, i) { dict[k] = vals[i]; });
    put(loc, dict);
  });
  /* what sits under the chart of an indicator and of a stock */
  var PANEL = ("after.t after.read after.later after.up after.any after.now runs.t runs.from runs.hi runs.lo runs.days runs.months near.t " +
    "key.cap key.pe key.ps key.margin key.growth key.range").split(" ");
  var P = {
    en: "Median {m} return after each reading|Reading|{p} later|{n}% up|Any month|now|Past extremes and {m} returns after them|Started|Peak|Low|Days|Months|Related indicators|Market cap|P/E|P/S|Net margin|Revenue growth|52-week range",
    "zh-TW": "各讀數之後，{m}的報酬中位數|讀數|{p} 後|{n}% 上漲|任意月份|目前|歷次極端，以及{m}之後的漲跌|開始|最高|最低|天數|月數|相關指標|市值|本益比|股價營收比|淨利率|營收成長|52 週區間",
    ja: "各水準のあとの{m}リターン（中央値）|水準|{p}後|{n}%が上昇|全期間|現在|過去の極端な局面とその後の{m}|開始|最高|最低|日数|月数|関連指標|時価総額|PER|PSR|純利益率|売上成長率|52週レンジ",
    ko: "수치별 이후 {m} 수익률 중앙값|수치|{p} 후|{n}% 상승|전체 기간|현재|과거 극단 구간과 이후 {m}|시작|최고|최저|일수|개월 수|관련 지표|시가총액|PER|PSR|순이익률|매출 성장률|52주 범위",
    de: "{m}: mittlere Rendite nach jedem Stand (Median)|Stand|{p} später|{n} % gestiegen|Alle Monate|jetzt|Frühere Extreme und der {m} danach|Beginn|Hoch|Tief|Tage|Monate|Verwandte Indikatoren|Marktwert|KGV|KUV|Nettomarge|Umsatzwachstum|52-Wochen-Spanne",
    fr: "Rendement médian du {m} après chaque niveau|Niveau|{p} après|{n} % en hausse|Tous les mois|actuel|Extrêmes passés et {m} ensuite|Début|Plus haut|Plus bas|Jours|Mois|Indicateurs liés|Capitalisation|PER|Cours/ventes|Marge nette|Croissance du CA|Fourchette 52 sem.",
    nl: "Mediaan rendement van {m} na elke stand|Stand|{p} later|{n}% gestegen|Alle maanden|nu|Eerdere uitersten en {m} daarna|Begin|Piek|Dal|Dagen|Maanden|Verwante indicatoren|Beurswaarde|K/W|K/O|Nettomarge|Omzetgroei|52-weeks bereik",
    es: "Rentabilidad mediana del {m} tras cada nivel|Nivel|Tras {p}|{n} % al alza|Todos los meses|ahora|Extremos pasados y el {m} después|Inicio|Máximo|Mínimo|Días|Meses|Indicadores relacionados|Capitalización|PER|Precio/ventas|Margen neto|Crecimiento de ingresos|Rango de 52 semanas"
  };
  Object.keys(P).forEach(function (loc) {
    var vals = P[loc].split("|"), dict = {};
    PANEL.forEach(function (k, i) { dict[k] = vals[i]; });
    put(loc, dict);
  });
  /* the account page */
  [["en", "Account", "Google account", "Email alerts", "Language", "Appearance"],
   ["zh-TW", "個人中心", "Google 帳號", "郵件提醒", "語言", "外觀"],
   ["ja", "マイページ", "Google アカウント", "メール通知", "言語", "外観"],
   ["ko", "마이페이지", "Google 계정", "이메일 알림", "언어", "화면 모드"],
   ["de", "Mein Konto", "Google-Konto", "E-Mail-Hinweise", "Sprache", "Darstellung"],
   ["fr", "Mon compte", "Compte Google", "Alertes e-mail", "Langue", "Apparence"],
   ["nl", "Mijn account", "Google-account", "E-mailmeldingen", "Taal", "Weergave"],
   ["es", "Mi cuenta", "Cuenta de Google", "Avisos por correo", "Idioma", "Apariencia"]].forEach(function (r) {
    put(r[0], { "nav.account": r[1], "set.google": r[2], "set.alerts": r[3], "set.lang": r[4], "set.theme": r[5] });
  });
  [["en", "Up and down colors", "Green up", "Red up"], ["zh-TW", "漲跌顏色", "綠漲紅跌", "紅漲綠跌"], ["ja", "値動きの色", "緑が上昇", "赤が上昇"], ["ko", "등락 색상", "상승은 초록", "상승은 빨강"],
   ["de", "Farben für Kurse", "Grün steigt", "Rot steigt"], ["fr", "Couleurs des cours", "Hausse en vert", "Hausse en rouge"], ["nl", "Koerskleuren", "Stijging groen", "Stijging rood"],
   ["es", "Colores de los precios", "Subida en verde", "Subida en rojo"]].forEach(function (r) { put(r[0], { "set.up": r[1], "up.green": r[2], "up.red": r[3] }); });
  [["en", "Share"], ["zh-TW", "分享"], ["ja", "シェア"], ["ko", "공유"], ["de", "Teilen"], ["fr", "Partager"], ["nl", "Delen"], ["es", "Compartir"]]
    .forEach(function (r) { put(r[0], { "share.t": r[1] }); });
  [["en", "Markers", "Buy and sell signals"], ["zh-TW", "標記", "買賣訊號"], ["ja", "マーカー", "売買シグナル"], ["ko", "표시", "매수·매도 신호"], ["de", "Marker", "Kauf- und Verkaufssignale"],
   ["fr", "Repères", "Signaux d'achat et de vente"], ["nl", "Markeringen", "Koop- en verkoopsignalen"], ["es", "Marcas", "Señales de compra y venta"]]
    .forEach(function (r) { put(r[0], { "mk.t": r[1], "mk.signals": r[2] }); });
  [["en", "Key markets"], ["zh-TW", "主要市場"], ["ja", "主要市場"], ["ko", "주요 시장"], ["de", "Wichtige Märkte"], ["fr", "Marchés clés"], ["nl", "Belangrijke markten"], ["es", "Mercados clave"]]
    .forEach(function (r) { put(r[0], { "ov.markets": r[1] }); });
  [["en", "Per page", "Previous page", "Next page", "Pages"], ["zh-TW", "每頁", "上一頁", "下一頁", "分頁"], ["ja", "表示件数", "前のページ", "次のページ", "ページ"],
   ["ko", "페이지당", "이전 페이지", "다음 페이지", "페이지"], ["de", "Pro Seite", "Vorherige Seite", "Nächste Seite", "Seiten"], ["fr", "Par page", "Page précédente", "Page suivante", "Pages"],
   ["nl", "Per pagina", "Vorige pagina", "Volgende pagina", "Pagina's"], ["es", "Por página", "Página anterior", "Página siguiente", "Páginas"]]
    .forEach(function (r) { put(r[0], { "page.size": r[1], "page.prev": r[2], "page.next": r[3], "page.nav": r[4] }); });
})();

/* the five parts of the market score */
(function () {
  window.I18N.subs = {
    en: { trend: "Trend", vol: "Volatility", sentiment: "Positioning", macro: "Macro", liquidity: "Liquidity" },
    "zh-TW": { trend: "趨勢", vol: "波動率", sentiment: "情緒倉位", macro: "宏觀信用", liquidity: "流動性" },
    ja: { trend: "トレンド", vol: "ボラティリティ", sentiment: "ポジション", macro: "マクロ信用", liquidity: "流動性" },
    ko: { trend: "추세", vol: "변동성", sentiment: "포지션", macro: "거시 신용", liquidity: "유동성" },
    de: { trend: "Trend", vol: "Volatilität", sentiment: "Positionierung", macro: "Makro-Kredit", liquidity: "Liquidität" },
    fr: { trend: "Tendance", vol: "Volatilité", sentiment: "Positionnement", macro: "Crédit macro", liquidity: "Liquidité" },
    nl: { trend: "Trend", vol: "Volatiliteit", sentiment: "Positionering", macro: "Macrokrediet", liquidity: "Liquiditeit" },
    es: { trend: "Tendencia", vol: "Volatilidad", sentiment: "Posicionamiento", macro: "Crédito macro", liquidity: "Liquidez" }
  };
})();
