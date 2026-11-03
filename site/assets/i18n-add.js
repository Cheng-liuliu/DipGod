/* Names + English copy for the 9 indicators added in the second batch.
   Merged into window.I18N_NAMES / window.I18N_TEXT before app.js runs. */
(function () {
  const add = {
    term_premium: {
      en: "10-year term premium", "zh-CN": "10 年期期限溢价", "zh-TW": "10 年期期限溢價",
      ja: "10年タームプレミアム", ko: "10년 기간프리미엄", de: "10-Jahres-Laufzeitprämie",
      fr: "Prime de terme 10 ans", nl: "10-jaars termijnpremie", es: "Prima de plazo 10 años",
      ar: "علاوة أجل 10 سنوات"
    },
    move: {
      en: "MOVE bond volatility", "zh-CN": "MOVE 债券波动率", "zh-TW": "MOVE 債券波動率",
      ja: "MOVE 債券ボラティリティ", ko: "MOVE 채권 변동성", de: "MOVE-Bond-Volatilität",
      fr: "Volatilité obligataire MOVE", nl: "MOVE-obligatievolatiliteit",
      es: "Volatilidad MOVE", ar: "تقلب سندات MOVE"
    },
    nfp_chg: {
      en: "Nonfarm payrolls (3m avg)", "zh-CN": "非农新增就业（3 个月均值）",
      "zh-TW": "非農新增就業（3 個月均值）", ja: "非農業雇用者数（3か月平均）",
      ko: "비농업 고용 (3개월 평균)", de: "Beschäftigung (3-Monats-Schnitt)",
      fr: "Emploi non agricole (moy. 3 mois)", nl: "Banengroei (3 mnd gem.)",
      es: "Empleo no agrícola (media 3m)", ar: "الوظائف غير الزراعية (متوسط 3 أشهر)"
    },
    recession_prob: {
      en: "Recession probability", "zh-CN": "衰退概率模型", "zh-TW": "衰退機率模型",
      ja: "景気後退確率", ko: "침체 확률", de: "Rezessionswahrscheinlichkeit",
      fr: "Probabilité de récession", nl: "Recessiekans", es: "Probabilidad de recesión",
      ar: "احتمال الركود"
    },
    capex_orders: {
      en: "Core capex orders YoY", "zh-CN": "核心资本品订单同比", "zh-TW": "核心資本財訂單年增率",
      ja: "コア資本財受注 前年比", ko: "핵심 자본재 주문 전년비",
      de: "Investitionsgüteraufträge ggü. VJ", fr: "Commandes de biens d'équipement",
      nl: "Investeringsgoederen jo/j", es: "Pedidos de bienes de equipo",
      ar: "طلبات السلع الرأسمالية"
    },
    housing_starts: {
      en: "Housing starts", "zh-CN": "新屋开工", "zh-TW": "新屋開工",
      ja: "住宅着工件数", ko: "주택착공", de: "Baubeginne", fr: "Mises en chantier",
      nl: "Woningbouwstarts", es: "Inicios de vivienda", ar: "بدء الإسكان"
    },
    mich_exp: {
      en: "Michigan 1y inflation expectation", "zh-CN": "密歇根 1 年通胀预期",
      "zh-TW": "密西根 1 年通膨預期", ja: "ミシガン1年インフレ期待",
      ko: "미시간 1년 기대인플레이션", de: "Michigan 1J-Inflationserwartung",
      fr: "Inflation attendue 1 an (Michigan)", nl: "Michigan 1j-inflatieverwachting",
      es: "Inflación esperada 1 año", ar: "توقع التضخم لسنة"
    },
    cc_delinq: {
      en: "Credit card delinquency rate", "zh-CN": "信用卡违约率", "zh-TW": "信用卡違約率",
      ja: "クレジットカード延滞率", ko: "신용카드 연체율", de: "Kreditkarten-Ausfallrate",
      fr: "Défauts de cartes de crédit", nl: "Kredietkaart-achterstand",
      es: "Morosidad de tarjetas", ar: "معدل تعثر البطاقات"
    },
    buffett: {
      en: "Buffett indicator (mkt cap/GDP)", "zh-CN": "巴菲特指标（市值/GDP）",
      "zh-TW": "巴菲特指標（市值/GDP）", ja: "バフェット指標（時価総額/GDP）",
      ko: "버핏 지표 (시총/GDP)", de: "Buffett-Indikator (Marktkap./BIP)",
      fr: "Indicateur Buffett (capitalisation/PIB)", nl: "Buffett-indicator (beurswaarde/bbp)",
      es: "Indicador Buffett (cap./PIB)", ar: "مؤشر بافيت"
    }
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
    }
  });
})();
