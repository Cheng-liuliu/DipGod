/* Names + English copy for the indicators added in the second and third batch.
   Merged into window.I18N_NAMES / window.I18N_TEXT before app.js runs. */
(function () {
  const add = {
    term_premium: {
      en: "10-year term premium", "zh-TW": "10 年期期限溢價",
      ja: "10年タームプレミアム", ko: "10년 기간프리미엄", de: "10-Jahres-Laufzeitprämie",
      fr: "Prime de terme 10 ans", nl: "10-jaars termijnpremie", es: "Prima de plazo 10 años"
    },
    move: {
      en: "MOVE bond volatility", "zh-TW": "MOVE 債券波動率",
      ja: "MOVE 債券ボラティリティ", ko: "MOVE 채권 변동성", de: "MOVE-Bond-Volatilität",
      fr: "Volatilité obligataire MOVE", nl: "MOVE-obligatievolatiliteit",
      es: "Volatilidad MOVE"
    },
    nfp_chg: {
      en: "Nonfarm payrolls (3m avg)", 
      "zh-TW": "非農新增就業（3 個月均值）", ja: "非農業雇用者数（3か月平均）",
      ko: "비농업 고용 (3개월 평균)", de: "Beschäftigung (3-Monats-Schnitt)",
      fr: "Emploi non agricole (moy. 3 mois)", nl: "Banengroei (3 mnd gem.)",
      es: "Empleo no agrícola (media 3m)"
    },
    recession_prob: {
      en: "Recession probability", "zh-TW": "衰退機率模型",
      ja: "景気後退確率", ko: "침체 확률", de: "Rezessionswahrscheinlichkeit",
      fr: "Probabilité de récession", nl: "Recessiekans", es: "Probabilidad de recesión"
    },
    capex_orders: {
      en: "Core capex orders YoY", "zh-TW": "核心資本財訂單年增率",
      ja: "コア資本財受注 前年比", ko: "핵심 자본재 주문 전년비",
      de: "Investitionsgüteraufträge ggü. VJ", fr: "Commandes de biens d'équipement",
      nl: "Investeringsgoederen jo/j", es: "Pedidos de bienes de equipo"
    },
    housing_starts: {
      en: "Housing starts", "zh-TW": "新屋開工",
      ja: "住宅着工件数", ko: "주택착공", de: "Baubeginne", fr: "Mises en chantier",
      nl: "Woningbouwstarts", es: "Inicios de vivienda"
    },
    mich_exp: {
      en: "Michigan 1y inflation expectation", 
      "zh-TW": "密西根 1 年通膨預期", ja: "ミシガン1年インフレ期待",
      ko: "미시간 1년 기대인플레이션", de: "Michigan 1J-Inflationserwartung",
      fr: "Inflation attendue 1 an (Michigan)", nl: "Michigan 1j-inflatieverwachting",
      es: "Inflación esperada 1 año"
    },
    cc_delinq: {
      en: "Credit card delinquency rate", "zh-TW": "信用卡違約率",
      ja: "クレジットカード延滞率", ko: "신용카드 연체율", de: "Kreditkarten-Ausfallrate",
      fr: "Défauts de cartes de crédit", nl: "Kredietkaart-achterstand",
      es: "Morosidad de tarjetas"
    },
    buffett: {
      en: "Buffett indicator (mkt cap/GDP)", 
      "zh-TW": "巴菲特指標（市值/GDP）", ja: "バフェット指標（時価総額/GDP）",
      ko: "버핏 지표 (시총/GDP)", de: "Buffett-Indikator (Marktkap./BIP)",
      fr: "Indicateur Buffett (capitalisation/PIB)", nl: "Buffett-indicator (beurswaarde/bbp)",
      es: "Indicador Buffett (cap./PIB)"
    },
    /* third batch: headline growth, factories, housing, household budgets, lending and valuation */
    gdp_qoq: { en: "Real GDP growth, annualised", "zh-TW": "實際 GDP 季增年率", ja: "実質GDP成長率（前期比年率）", ko: "실질 GDP 성장률 (연율)", de: "Reales BIP-Wachstum (annualisiert)", fr: "Croissance du PIB réel (annualisée)", nl: "Reële bbp-groei (op jaarbasis)", es: "Crecimiento del PIB real (anualizado)" },
    gdpnow: { en: "GDPNow estimate", "zh-TW": "GDPNow 當季估計", ja: "GDPNow 予測", ko: "GDPNow 추정치", de: "GDPNow-Schätzung", fr: "Estimation GDPNow", nl: "GDPNow-raming", es: "Estimación GDPNow" },
    u6rate: { en: "U-6 unemployment rate", "zh-TW": "U-6 廣義失業率", ja: "U-6 失業率", ko: "U-6 실업률", de: "U-6-Arbeitslosenquote", fr: "Taux de chômage U-6", nl: "U-6-werkloosheid", es: "Tasa de desempleo U-6" },
    savings_rate: { en: "Personal saving rate", "zh-TW": "個人儲蓄率", ja: "個人貯蓄率", ko: "개인 저축률", de: "Sparquote der Haushalte", fr: "Taux d'épargne des ménages", nl: "Spaarquote huishoudens", es: "Tasa de ahorro personal" },
    durable_yoy: { en: "Durable goods orders YoY", "zh-TW": "耐久財訂單年增率", ja: "耐久財受注 前年比", ko: "내구재 주문 전년비", de: "Aufträge langlebiger Güter ggü. VJ", fr: "Commandes de biens durables (1 an)", nl: "Orders duurzame goederen jo/j", es: "Pedidos de bienes duraderos (1 año)" },
    capacity_util: { en: "Capacity utilization", "zh-TW": "產能利用率", ja: "設備稼働率", ko: "설비가동률", de: "Kapazitätsauslastung", fr: "Taux d'utilisation des capacités", nl: "Bezettingsgraad industrie", es: "Utilización de la capacidad" },
    empire_mfg: { en: "Empire State Manufacturing Index", "zh-TW": "紐約聯儲製造業指數", ja: "NY連銀製造業景気指数", ko: "뉴욕 제조업지수", de: "Empire-State-Index", fr: "Indice Empire State", nl: "Empire State-index", es: "Índice Empire State" },
    philly_mfg: { en: "Philadelphia Fed Manufacturing Index", "zh-TW": "費城聯儲製造業指數", ja: "フィラデルフィア連銀製造業指数", ko: "필라델피아 연은 제조업지수", de: "Philly-Fed-Index", fr: "Indice de la Fed de Philadelphie", nl: "Philly Fed-index", es: "Índice de la Fed de Filadelfia" },
    building_permits: { en: "Building permits", "zh-TW": "營建許可", ja: "住宅建設許可件数", ko: "건축허가", de: "Baugenehmigungen", fr: "Permis de construire", nl: "Bouwvergunningen", es: "Permisos de construcción" },
    new_home_sales: { en: "New home sales", "zh-TW": "新屋銷售", ja: "新築住宅販売件数", ko: "신규 주택판매", de: "Neubauverkäufe", fr: "Ventes de logements neufs", nl: "Verkoop nieuwe woningen", es: "Ventas de vivienda nueva" },
    home_price_yoy: { en: "US home prices YoY", "zh-TW": "美國房價年增率", ja: "米住宅価格 前年比", ko: "미국 주택가격 전년비", de: "US-Hauspreise ggü. VJ", fr: "Prix immobiliers US (1 an)", nl: "Amerikaanse huizenprijzen jo/j", es: "Precio de la vivienda en EE. UU. (1 año)" },
    corp_profits_yoy: { en: "Corporate profits YoY", "zh-TW": "企業稅後利潤年增率", ja: "企業利益 前年比", ko: "기업이익 전년비", de: "Unternehmensgewinne ggü. VJ", fr: "Bénéfices des entreprises (1 an)", nl: "Bedrijfswinsten jo/j", es: "Beneficios empresariales (1 año)" },
    food_cpi_yoy: { en: "Food inflation YoY", "zh-TW": "食品 CPI 年增率", ja: "食品CPI 前年比", ko: "식품 물가 전년비", de: "Lebensmittelpreise ggü. VJ", fr: "Inflation alimentaire (1 an)", nl: "Voedselinflatie jo/j", es: "Inflación de alimentos (1 año)" },
    gas_price: { en: "US gasoline price", "zh-TW": "美國汽油價格", ja: "米ガソリン価格", ko: "미국 휘발유 가격", de: "US-Benzinpreis", fr: "Prix de l'essence aux États-Unis", nl: "Amerikaanse benzineprijs", es: "Precio de la gasolina en EE. UU." },
    sofr: { en: "SOFR", "zh-TW": "SOFR 擔保隔夜融資利率", ja: "SOFR", ko: "SOFR", de: "SOFR", fr: "SOFR", nl: "SOFR", es: "SOFR" },
    lending_standards: { en: "Banks tightening loan standards", "zh-TW": "銀行收緊貸款的比例", ja: "銀行の貸出基準（厳格化）", ko: "은행 대출기준 강화", de: "Banken mit strengeren Kreditregeln", fr: "Durcissement du crédit bancaire", nl: "Banken met strengere kredieteisen", es: "Bancos que endurecen el crédito" },
    brent: { en: "Brent crude", "zh-TW": "布蘭特原油", ja: "ブレント原油", ko: "브렌트유", de: "Brent-Öl", fr: "Pétrole Brent", nl: "Brent-olie", es: "Petróleo Brent" },
    debt_gdp: { en: "Federal debt / GDP", "zh-TW": "聯邦債務/GDP", ja: "連邦債務 / GDP", ko: "연방부채 / GDP", de: "Staatsschulden / BIP", fr: "Dette fédérale / PIB", nl: "Staatsschuld / bbp", es: "Deuda federal / PIB" },
    cape: { en: "Shiller PE (CAPE)", "zh-TW": "席勒本益比（CAPE）", ja: "シラーPER（CAPE）", ko: "실러 PER (CAPE)", de: "Shiller-KGV (CAPE)", fr: "PER de Shiller (CAPE)", nl: "Shiller-k/w (CAPE)", es: "PER de Shiller (CAPE)" },
    spx_pe: { en: "S&P 500 P/E ratio", "zh-TW": "標普500 本益比", ja: "S&P 500 PER", ko: "S&P 500 PER", de: "S&P 500 KGV", fr: "PER du S&P 500", nl: "K/w S&P 500", es: "PER del S&P 500" },
    margin_debt: { en: "Margin debt", "zh-TW": "融資餘額", ja: "信用取引残高（米国）", ko: "미국 신용융자 잔고", de: "Wertpapierkredite", fr: "Dette sur marge", nl: "Margeschuld", es: "Deuda de margen" }
  };

  const names = window.I18N_NAMES = window.I18N_NAMES || {};
  Object.keys(add).forEach((id) => {
    Object.keys(add[id]).forEach((code) => {
      names[code] = names[code] || {};
      names[code][id] = add[id][code];
    });
  });

  const text = window.I18N_TEXT = window.I18N_TEXT || {};
  text.en = text.en || {};
  Object.assign(text.en, {
    term_premium: {
      desc: "The part of the 10-year yield that cannot be explained by expected future short rates: the compensation investors demand for duration risk (Kim-Wright model).",
      read: "A rising term premium means long yields are pricing fiscal and inflation risk, which hurts valuations more than a policy-rate rise alone."
    },
    move: {
      desc: "ICE BofA MOVE index: bond-market implied volatility derived from Treasury options.",
      read: "Above 120 means violent rates markets and usually a rising stock-bond correlation — the bond market's VIX."
    },
    nfp_chg: {
      desc: "Monthly change in nonfarm payrolls, three-month average, in thousands.",
      read: "Above 150k is healthy, below 50k is stalling; consecutive negative prints usually mean a recession has begun."
    },
    recession_prob: {
      desc: "Smoothed recession probability from a yield-curve and leading-indicator model (Chauvet-Piger).",
      read: "Above 50% means the model puts better-than-even odds on a recession within 12 months; timely at turns, lagging in level."
    },
    capex_orders: {
      desc: "Year-over-year change in new orders for nondefense capital goods excluding aircraft.",
      read: "Leads equipment spending and GDP by one to two quarters; negative readings mean firms are cutting investment."
    },
    housing_starts: {
      desc: "Annualised US housing starts, in thousands of units.",
      read: "Housing is the most rate-sensitive sector; sustained declines usually lead the broader economy."
    },
    mich_exp: {
      desc: "University of Michigan survey of expected inflation one year ahead.",
      read: "Compare with 5–10 year expectations to judge anchoring; short-end spikes usually follow energy shocks."
    },
    cc_delinq: {
      desc: "Share of bank credit-card loans 30+ days past due.",
      read: "The most direct read on consumer credit quality; above 3% usually means household cash flow is tightening."
    },
    buffett: {
      desc: "Market value of nonfinancial corporate equities (Fed Z.1) divided by nominal GDP — a Buffett-indicator proxy.",
      read: "Long-run median is 70–80%; above 150% is historically expensive. It measures valuation extremes, not timing."
    },
    gdp_qoq: { desc: "The quarterly growth rate of the US economy after inflation, stated as an annual rate.", read: "About 2% is the economy's long-run pace. Above 3% is strong. Two negative quarters in a row are often called a recession, although the official call also looks at jobs and income." },
    gdpnow: { desc: "The Atlanta Fed's running estimate of real GDP growth in the current quarter.", read: "Compare it with what economists expected. An estimate that keeps falling through the quarter is a warning about earnings and jobs. Below zero means the model sees the economy shrinking." },
    u6rate: { desc: "Unemployment including people who gave up looking and those stuck in part-time work.", read: "Watch the direction. When U-6 rises faster than the headline rate, companies are cutting hours before they cut jobs, which is often an early sign of a weaker job market." },
    savings_rate: { desc: "The share of take-home income that Americans do not spend.", read: "A low rate means people are spending almost everything they earn, which supports company sales now but leaves little cushion. A jump means households have become careful, often because they fear for their jobs." },
    durable_yoy: { desc: "New orders for goods built to last at least three years, compared with a year earlier.", read: "Companies and families buy big items when they feel secure, so orders tend to turn before the wider economy. Several negative months in a row point to weaker factory output ahead." },
    capacity_util: { desc: "How much of what US industry could produce it is producing now.", read: "Above 80% there is little slack, and companies tend to raise prices and invest in new plants. A steady fall means demand is weak and equipment stands idle." },
    empire_mfg: { desc: "The New York Fed's monthly survey of manufacturers. Above zero means growth.", read: "It comes out in the middle of the same month, before almost any other factory data, so traders read it as an early hint of the national picture. Readings below −20 are rare outside downturns." },
    philly_mfg: { desc: "The Philadelphia Fed's monthly survey of manufacturers, running since 1968.", read: "With data since 1968 it has been through every modern recession. A drop below −20 has usually come with one. A return above zero has often marked the start of recovery." },
    building_permits: { desc: "New homes approved for construction, at an annual rate in thousands.", read: "A permit comes before the first shovel, so permits turn earlier than housing starts, jobs in construction and sales of furniture and appliances. Long slides have come before most recessions." },
    new_home_sales: { desc: "Newly built houses sold, at an annual rate in thousands.", read: "Because the contract is what counts, this series reacts quickly to mortgage rates. It matters for homebuilder stocks and for everything people buy for a new house." },
    home_price_yoy: { desc: "US house prices compared with a year earlier, from the government's FHFA index.", read: "Home equity is the largest asset for many families, so rising prices support spending. Falling prices are rare. The long decline from 2007 to 2011 went with the worst financial crisis in decades." },
    corp_profits_yoy: { desc: "Profits of all US companies after tax, compared with a year earlier.", read: "Share prices follow profits over the long run. Growth above 10% usually comes with strong markets. When profits start to shrink, companies cut hiring and investment, and a recession has often been close." },
    food_cpi_yoy: { desc: "Food prices in shops and restaurants, compared with a year earlier.", read: "People notice food prices more than any other. High food inflation hurts consumer confidence and leaves less for other spending. The Fed looks past it at first, since weather and energy cause much of it." },
    gas_price: { desc: "The average US pump price for a gallon of regular gasoline, every week.", read: "Rising prices act like a tax on drivers and feed into inflation within weeks. A sharp fall leaves people more to spend and usually helps retail and travel stocks." },
    sofr: { desc: "The rate for borrowing dollars overnight against US Treasuries.", read: "It normally stays close to the Fed's policy rate. A sudden jump above that range means cash is short somewhere in the system, as in September 2019, when the Fed had to step in." },
    lending_standards: { desc: "The share of banks making business loans harder to get, minus the share making them easier.", read: "When it rises above 20%, credit is drying up. Companies then invest and hire less over the following quarters. Peaks came around each recession since 1990." },
    brent: { desc: "The world's reference price for crude oil, in dollars a barrel.", read: "Higher oil prices lift energy stocks and squeeze airlines, transport and consumers. Fast rises have come before several recessions because they push up inflation at the same time." },
    debt_gdp: { desc: "Total US federal debt compared with the size of the economy.", read: "A rising ratio means more bonds to sell and more interest to pay, which can push long-term yields up and weigh on share prices. It passed 100% in 2013 on a lasting basis and jumped in 2020." },
    cape: { desc: "The S&P 500's price divided by its average inflation-adjusted earnings of the past ten years.", read: "The long-run average is about 17. Above 30 has been rare: 1929, the late 1990s and most of the years since 2017. High readings have gone with weak returns over the next ten years, low ones with strong returns." },
    spx_pe: { desc: "The S&P 500's price divided by its earnings over the past 12 months.", read: "The long-run average is about 16. Above 25 is expensive by history, below 12 is cheap. Low interest rates usually allow higher ratios." },
    margin_debt: { desc: "Money investors have borrowed from brokers against their shares.", read: "It grows when investors feel confident. Very fast growth has come near several market tops, including 2000, 2007 and 2021. When prices fall, brokers ask for cash and forced selling can deepen the drop." }
  });
})();
