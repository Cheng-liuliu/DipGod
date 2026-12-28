/* Sectors and industries, chart patterns, holders and the stock panel, in every language. */
(function () {
  var I = window.I18N;
  var KEYS = ("nav.patterns pat.all pat.bull pat.bear pat.cup pat.ihs pat.dbot pat.atri pat.flag pat.hs pat.dtop pat.dtri pat.any pat.broke pat.none " +
    "pat.record pat.kind pat.n pat.rose pat.beat pat.avg " +
    "stk.nodata stk.none stk.quiet stk.trades stk.avg stk.vs stk.result stk.open stk.held stk.peers h.filer h.weight h.move " +
    "holdings.title holdings.top h.all h.investor h.hedge h.activist h.state h.manager h.company h.most h.bought h.sold h.search h.back " +
    "sectors.title sec.sectors sec.industries sec.industry pat.goal pat.fail").split(" ");
  var L = {
    en: `Chart patterns|All|Bullish|Bearish|Cup with handle|Inverse head and shoulders|Double bottom|Ascending triangle|Bull flag|Head and shoulders|Double top|Descending triangle|Any day|Breakout|No stock fits right now.
60 trading days after the breakout|Pattern|Past cases|Rose|Beat the S&P 500|Average vs S&P 500
No price history for this one.|No signals yet|No signals in this period|Trades|Average result|vs S&P 500|Result|Still open|Held by|Stocks in the same industry|Holder|Share of portfolio|Quarter change
Who owns what|Top holdings|All|Famous investors|Hedge funds|Activists|Sovereign and public funds|Asset managers|Companies|Most held|Most bought|Most sold|Name or ticker|All holders
Sectors|Sectors|Industries and themes|Industry
Target|Fails at`,
    "zh-TW": `型態選股|全部|看漲|看跌|杯柄型態|頭肩底|雙重底|上升三角形|多頭旗形|頭肩頂|雙重頂|下降三角形|任意一天|突破日|目前沒有符合的股票。
突破後 60 個交易日|型態|歷史次數|上漲比例|跑贏標普 500|平均相對標普 500
這檔沒有歷史價格。|尚未出現訊號|此期間沒有訊號|交易次數|平均報酬|相對標普 500|報酬|尚未賣出|誰持有|同產業股票|持有人|占其組合|季度變動
名人與機構持倉|主要持股|全部|知名投資人|對沖基金|激進投資人|主權與公共基金|資產管理公司|上市公司|最多人持有|最多人買進|最多人賣出|名稱或股票代號|全部持有人
板塊|板塊|行業與主題|行業
目標|失效`,
    ja: `チャートパターン|すべて|強気|弱気|カップウィズハンドル|逆三尊|ダブルボトム|上昇三角形|強気フラッグ|三尊|ダブルトップ|下降三角形|任意の日|ブレイク|現在該当する銘柄はありません。
ブレイクから60営業日後|パターン|過去の件数|上昇した割合|S&P 500を上回った割合|平均（対S&P 500）
株価データがありません。|まだシグナルはありません|この期間のシグナルはありません|取引回数|平均リターン|対S&P 500|リターン|保有中|保有者|同業種の銘柄|保有者|ポートフォリオ比率|四半期の増減
著名投資家と機関の保有銘柄|上位銘柄|すべて|著名投資家|ヘッジファンド|アクティビスト|政府系・公的ファンド|資産運用会社|事業会社|保有者が多い|買い越しが多い|売り越しが多い|名前またはティッカー|保有者一覧
セクター|セクター|業種とテーマ|業種
目標|失敗ライン`,
    ko: `차트 패턴|전체|상승형|하락형|컵 앤 핸들|역헤드앤숄더|쌍바닥|상승 삼각형|상승 깃발형|헤드앤숄더|쌍봉|하락 삼각형|임의의 날|돌파일|현재 해당하는 종목이 없습니다.
돌파 후 60거래일|패턴|과거 사례|상승 비율|S&P 500 초과 비율|S&P 500 대비 평균
가격 기록이 없습니다.|아직 신호가 없습니다|이 기간에는 신호가 없습니다|거래 횟수|평균 수익률|S&P 500 대비|수익률|보유 중|보유 기관|같은 업종 종목|보유자|포트폴리오 비중|분기 변동
유명 투자자와 기관의 보유 종목|상위 보유 종목|전체|유명 투자자|헤지펀드|행동주의|국부·공적 기금|자산운용사|기업|가장 많이 보유|가장 많이 매수|가장 많이 매도|이름 또는 종목 코드|전체 보유자
섹터|섹터|업종과 테마|업종
목표|실패선`,
    de: `Chartmuster|Alle|Bullisch|Bärisch|Tasse mit Henkel|Umgekehrte Schulter-Kopf-Schulter|Doppelboden|Steigendes Dreieck|Bullenflagge|Schulter-Kopf-Schulter|Doppeltop|Fallendes Dreieck|Beliebiger Tag|Ausbruch|Derzeit passt keine Aktie.
60 Handelstage nach dem Ausbruch|Muster|Frühere Fälle|Gestiegen|Besser als S&P 500|Ø ggü. S&P 500
Keine Kurshistorie vorhanden.|Noch keine Signale|Keine Signale in diesem Zeitraum|Trades|Ø Ergebnis|ggü. S&P 500|Ergebnis|Noch offen|Gehalten von|Aktien derselben Branche|Halter|Anteil am Depot|Veränderung im Quartal
Wer hält was|Größte Positionen|Alle|Bekannte Investoren|Hedgefonds|Aktivisten|Staats- und Pensionsfonds|Vermögensverwalter|Unternehmen|Am häufigsten gehalten|Am häufigsten gekauft|Am häufigsten verkauft|Name oder Ticker|Alle Halter
Sektoren|Sektoren|Branchen und Themen|Branche
Ziel|Gescheitert bei`,
    fr: `Figures chartistes|Toutes|Haussières|Baissières|Tasse avec anse|Tête-épaules inversée|Double creux|Triangle ascendant|Drapeau haussier|Tête-épaules|Double sommet|Triangle descendant|Jour quelconque|Cassure|Aucune action ne correspond actuellement.
60 séances après la cassure|Figure|Cas passés|En hausse|Mieux que le S&P 500|Moyenne vs S&P 500
Aucun historique de cours.|Pas encore de signal|Aucun signal sur cette période|Trades|Résultat moyen|vs S&P 500|Résultat|En cours|Détenue par|Actions du même secteur|Détenteur|Part du portefeuille|Variation trimestrielle
Qui détient quoi|Principales positions|Tous|Investisseurs célèbres|Hedge funds|Activistes|Fonds souverains et publics|Sociétés de gestion|Entreprises|Les plus détenues|Les plus achetées|Les plus vendues|Nom ou symbole|Tous les détenteurs
Secteurs|Secteurs|Industries et thèmes|Industrie
Objectif|Échec à`,
    nl: `Grafiekpatronen|Alle|Stijgend|Dalend|Cup and handle|Omgekeerd kop-schouderpatroon|Dubbele bodem|Stijgende driehoek|Bullflag|Kop-schouderpatroon|Dubbele top|Dalende driehoek|Willekeurige dag|Uitbraak|Op dit moment past geen aandeel.
60 handelsdagen na de uitbraak|Patroon|Eerdere gevallen|Gestegen|Beter dan S&P 500|Gemiddeld vs S&P 500
Geen koersgeschiedenis.|Nog geen signalen|Geen signalen in deze periode|Trades|Gemiddeld resultaat|vs S&P 500|Resultaat|Nog open|In bezit van|Aandelen uit dezelfde branche|Houder|Aandeel in portefeuille|Kwartaalmutatie
Wie bezit wat|Grootste posities|Alle|Bekende beleggers|Hedgefondsen|Activisten|Staats- en pensioenfondsen|Vermogensbeheerders|Bedrijven|Meest in bezit|Meest gekocht|Meest verkocht|Naam of ticker|Alle houders
Sectoren|Sectoren|Branches en thema's|Branche
Doel|Mislukt bij`,
    es: `Patrones gráficos|Todos|Alcistas|Bajistas|Taza con asa|Hombro-cabeza-hombro invertido|Doble suelo|Triángulo ascendente|Bandera alcista|Hombro-cabeza-hombro|Doble techo|Triángulo descendente|Cualquier día|Ruptura|Ninguna acción encaja ahora mismo.
60 sesiones después de la ruptura|Patrón|Casos pasados|Subieron|Superaron al S&P 500|Media vs S&P 500
Sin historial de precios.|Aún no hay señales|Sin señales en este periodo|Operaciones|Resultado medio|vs S&P 500|Resultado|Aún abierta|En manos de|Acciones del mismo sector|Titular|Peso en cartera|Cambio trimestral
Quién tiene qué|Mayores posiciones|Todos|Inversores famosos|Fondos de cobertura|Activistas|Fondos soberanos y públicos|Gestoras de activos|Empresas|Más presentes|Más compradas|Más vendidas|Nombre o símbolo|Todos los titulares
Sectores|Sectores|Industrias y temas|Industria
Objetivo|Falla en`
  };
  Object.keys(L).forEach(function (loc) {
    var v = L[loc].split(/[|\n]/), ui = I.ui[loc] || (I.ui[loc] = {}), ex = I.extra[loc] || (I.extra[loc] = {});
    if (v.length !== KEYS.length) throw new Error("i18n-pages " + loc + ": " + v.length + " of " + KEYS.length);
    KEYS.forEach(function (k, i) { (ui[k] != null ? ui : ex)[k] = v[i]; });
  });

  /* sector and industry names; the data files carry the English ones */
  var EN = ("Information Technology|Energy|Financials|Health Care|Industrials|Materials|Real Estate|Utilities|Consumer Staples|Consumer Discretionary|Communication Services|" +
    "Technology|Finance|Telecommunications|Basic Materials|Miscellaneous|Other|" +
    "Semiconductors|Software|Cybersecurity|Cloud computing|Internet|AI and robotics|Quantum computing|Data centers|Blockchain|Video games|" +
    "Biotech|Pharmaceuticals|Medical devices|Health insurers and hospitals|Genomics|Banks|Regional banks|Insurance|Brokers and exchanges|" +
    "Aerospace and defense|Space|Airlines|Transportation|Infrastructure|Power grid|Homebuilders|Retail|Travel and leisure|Food and beverage|Agriculture|" +
    "Oil and gas producers|Oil services|Refiners|Pipelines|Natural gas|Uranium and nuclear|Solar|Clean energy|Lithium and batteries|" +
    "Gold miners|Silver miners|Copper miners|Metals and mining|Steel|Water|Timber|Residential real estate|Telecom|China internet").split("|");
  var N = {
    "zh-TW": "資訊科技|能源|金融|醫療保健|工業|原材料|房地產|公用事業|必需消費|非必需消費|通訊服務|科技|金融|電信|基礎材料|其他|其他|" +
      "半導體|軟體|網路安全|雲端運算|網際網路|AI 與機器人|量子運算|資料中心|區塊鏈|電玩遊戲|生技|製藥|醫療器材|醫療保險與醫院|基因體|銀行|區域銀行|保險|券商與交易所|" +
      "航太與國防|太空|航空公司|運輸|基礎建設|電網|住宅建商|零售|旅遊休閒|食品飲料|農業|油氣生產|油田服務|煉油|油氣管線|天然氣|鈾與核能|太陽能|潔淨能源|鋰與電池|" +
      "金礦|銀礦|銅礦|金屬與採礦|鋼鐵|水資源|木材|住宅房地產|電信|中國網路股",
    ja: "情報技術|エネルギー|金融|ヘルスケア|資本財|素材|不動産|公益事業|生活必需品|一般消費財|通信サービス|テクノロジー|金融|通信|基礎素材|その他|その他|" +
      "半導体|ソフトウェア|サイバーセキュリティ|クラウド|インターネット|AI・ロボット|量子コンピューター|データセンター|ブロックチェーン|ゲーム|バイオ|製薬|医療機器|医療保険・病院|ゲノム|銀行|地方銀行|保険|証券・取引所|" +
      "航空宇宙・防衛|宇宙|航空会社|運輸|インフラ|送配電網|住宅建設|小売|旅行・レジャー|食品・飲料|農業|石油・ガス生産|油田サービス|石油精製|パイプライン|天然ガス|ウラン・原子力|太陽光|クリーンエネルギー|リチウム・電池|" +
      "金鉱株|銀鉱株|銅鉱株|金属・鉱業|鉄鋼|水|木材|住宅不動産|通信|中国ネット株",
    ko: "정보기술|에너지|금융|헬스케어|산업재|소재|부동산|유틸리티|필수소비재|임의소비재|커뮤니케이션 서비스|기술|금융|통신|기초소재|기타|기타|" +
      "반도체|소프트웨어|사이버보안|클라우드|인터넷|AI·로봇|양자컴퓨팅|데이터센터|블록체인|게임|바이오|제약|의료기기|의료보험·병원|유전체|은행|지역은행|보험|증권·거래소|" +
      "항공우주·방위|우주|항공사|운송|인프라|전력망|주택건설|소매|여행·레저|식음료|농업|석유·가스 생산|유전 서비스|정유|파이프라인|천연가스|우라늄·원자력|태양광|청정에너지|리튬·배터리|" +
      "금광|은광|구리 광산|금속·광업|철강|물|목재|주거용 부동산|통신|중국 인터넷",
    de: "Informationstechnologie|Energie|Finanzen|Gesundheit|Industrie|Grundstoffe|Immobilien|Versorger|Basiskonsumgüter|Zyklische Konsumgüter|Kommunikationsdienste|Technologie|Finanzen|Telekommunikation|Grundstoffe|Sonstige|Sonstige|" +
      "Halbleiter|Software|Cybersicherheit|Cloud-Computing|Internet|KI und Robotik|Quantencomputing|Rechenzentren|Blockchain|Videospiele|Biotech|Pharma|Medizintechnik|Krankenversicherer und Kliniken|Genomik|Banken|Regionalbanken|Versicherungen|Broker und Börsen|" +
      "Luftfahrt und Verteidigung|Raumfahrt|Fluggesellschaften|Transport|Infrastruktur|Stromnetz|Hausbau|Einzelhandel|Reise und Freizeit|Lebensmittel und Getränke|Landwirtschaft|Öl- und Gasförderer|Ölservice|Raffinerien|Pipelines|Erdgas|Uran und Kernkraft|Solar|Saubere Energie|Lithium und Batterien|" +
      "Goldminen|Silberminen|Kupferminen|Metalle und Bergbau|Stahl|Wasser|Holz|Wohnimmobilien|Telekom|China-Internet",
    fr: "Technologies de l'information|Énergie|Finance|Santé|Industrie|Matériaux|Immobilier|Services publics|Consommation de base|Consommation discrétionnaire|Services de communication|Technologie|Finance|Télécommunications|Matériaux de base|Divers|Autres|" +
      "Semi-conducteurs|Logiciels|Cybersécurité|Cloud|Internet|IA et robotique|Informatique quantique|Centres de données|Blockchain|Jeux vidéo|Biotech|Pharmacie|Dispositifs médicaux|Assureurs santé et hôpitaux|Génomique|Banques|Banques régionales|Assurance|Courtiers et bourses|" +
      "Aérospatiale et défense|Espace|Compagnies aériennes|Transport|Infrastructures|Réseau électrique|Construction de maisons|Distribution|Voyages et loisirs|Alimentation et boissons|Agriculture|Producteurs de pétrole et gaz|Services pétroliers|Raffineurs|Pipelines|Gaz naturel|Uranium et nucléaire|Solaire|Énergie propre|Lithium et batteries|" +
      "Mines d'or|Mines d'argent|Mines de cuivre|Métaux et mines|Acier|Eau|Bois|Immobilier résidentiel|Télécoms|Internet chinois",
    nl: "Informatietechnologie|Energie|Financiële waarden|Gezondheidszorg|Industrie|Materialen|Vastgoed|Nutsbedrijven|Basisconsumptiegoederen|Luxe consumptiegoederen|Communicatiediensten|Technologie|Financiën|Telecommunicatie|Basismaterialen|Diversen|Overig|" +
      "Halfgeleiders|Software|Cyberbeveiliging|Cloudcomputing|Internet|AI en robotica|Kwantumcomputing|Datacenters|Blockchain|Videogames|Biotech|Farmacie|Medische apparatuur|Zorgverzekeraars en ziekenhuizen|Genomica|Banken|Regionale banken|Verzekeraars|Brokers en beurzen|" +
      "Lucht- en ruimtevaart en defensie|Ruimtevaart|Luchtvaartmaatschappijen|Transport|Infrastructuur|Stroomnet|Woningbouw|Detailhandel|Reizen en vrije tijd|Voeding en dranken|Landbouw|Olie- en gasproducenten|Oliediensten|Raffinaderijen|Pijpleidingen|Aardgas|Uranium en kernenergie|Zonne-energie|Schone energie|Lithium en batterijen|" +
      "Goudmijnen|Zilvermijnen|Kopermijnen|Metalen en mijnbouw|Staal|Water|Hout|Woningvastgoed|Telecom|Chinees internet",
    es: "Tecnología de la información|Energía|Finanzas|Salud|Industria|Materiales|Inmobiliario|Servicios públicos|Consumo básico|Consumo discrecional|Servicios de comunicación|Tecnología|Finanzas|Telecomunicaciones|Materiales básicos|Varios|Otros|" +
      "Semiconductores|Software|Ciberseguridad|Computación en la nube|Internet|IA y robótica|Computación cuántica|Centros de datos|Blockchain|Videojuegos|Biotecnología|Farmacéuticas|Dispositivos médicos|Aseguradoras de salud y hospitales|Genómica|Bancos|Bancos regionales|Seguros|Brókeres y bolsas|" +
      "Aeroespacial y defensa|Espacio|Aerolíneas|Transporte|Infraestructuras|Red eléctrica|Construcción de viviendas|Comercio minorista|Viajes y ocio|Alimentos y bebidas|Agricultura|Productores de petróleo y gas|Servicios petroleros|Refinerías|Oleoductos y gasoductos|Gas natural|Uranio y nuclear|Solar|Energía limpia|Litio y baterías|" +
      "Mineras de oro|Mineras de plata|Mineras de cobre|Metales y minería|Acero|Agua|Madera|Inmobiliario residencial|Telecomunicaciones|Internet de China"
  };
  var out = window.DIPGOD_SECTOR_NAMES = {};
  Object.keys(N).forEach(function (loc) {
    var v = N[loc].split("|"), d = out[loc] = {};
    if (v.length !== EN.length) throw new Error("sector names " + loc + ": " + v.length + " of " + EN.length);
    EN.forEach(function (k, i) { d[k] = v[i]; });
  });
})();
