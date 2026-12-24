/* Screener signal copy. Loaded after the main i18n packs, so these values win.
   A buy or sell signal is one event on one day, not a ranked score. */
(function () {
  var E = window.I18N && window.I18N.extra;
  if (!E) return;
  var add = {
    en: {
      "scr.title": "Buy and sell signals",
      "scr.rules": "Rule changes",
      "scr.about": "Backtest and data notes",
      "scr.tab.all": "All signals", "scr.buy": "Buy signals", "scr.sell": "Sell signals",
      "scr.col.signal": "Signal",
      "scr.sig.low": "Oversold",
      "scr.sig.over": "Overheated",
      "scr.sig.none": "No signal today",
      "scr.note": "Price rules only: no fundamentals, valuation or position sizing. Results come from a backtest on today's index members, which flatters them. Not investment advice.",
      "scr.gateRegime": "Only when the market is above its 200-day average"
    },
    "zh-TW": {
      "scr.title": "買入與賣出訊號",
      "scr.rules": "規則變更",
      "scr.about": "回測與資料說明",
      "scr.tab.all": "全部訊號", "scr.buy": "買入訊號", "scr.sell": "賣出訊號",
      "scr.col.signal": "訊號",
      "scr.sig.low": "超跌",
      "scr.sig.over": "過熱",
      "scr.sig.none": "今日無訊號",
      "scr.note": "只看價格，不含基本面、估值與倉位建議。結果來自回測，且只用當前成分股，偏樂觀。不構成投資建議。",
      "scr.gateRegime": "僅在大盤站上 200 日線時顯示"
    },
    ja: {
      "scr.title": "買い・売りシグナル",
      "scr.rules": "ルールの変更",
      "scr.about": "バックテストとデータについて",
      "scr.tab.all": "すべて", "scr.buy": "買いシグナル", "scr.sell": "売りシグナル",
      "scr.col.signal": "シグナル",
      "scr.sig.low": "売られすぎ",
      "scr.sig.over": "過熱",
      "scr.sig.none": "本日シグナルなし",
      "scr.note": "価格だけのルールです。ファンダメンタルズ、バリュエーション、建玉の助言は含みません。結果は現在の構成銘柄によるバックテストで、実際より良く見えます。投資助言ではありません。",
      "scr.gateRegime": "市場が 200 日線を上回るときのみ"
    },
    ko: {
      "scr.title": "매수·매도 신호",
      "scr.rules": "규칙 변경",
      "scr.about": "백테스트 및 데이터 설명",
      "scr.tab.all": "전체", "scr.buy": "매수 신호", "scr.sell": "매도 신호",
      "scr.col.signal": "신호",
      "scr.sig.low": "과매도",
      "scr.sig.over": "과열",
      "scr.sig.none": "오늘 신호 없음",
      "scr.note": "가격 규칙만 사용하며 펀더멘털, 밸류에이션, 포지션 조언은 없습니다. 결과는 현재 구성종목으로 한 백테스트라 실제보다 좋게 보입니다. 투자 조언이 아닙니다.",
      "scr.gateRegime": "시장이 200일선 위에 있을 때만"
    },
    de: {
      "scr.title": "Kauf- und Verkaufssignale",
      "scr.rules": "Regeländerungen",
      "scr.about": "Hinweise zu Backtest und Daten",
      "scr.tab.all": "Alle", "scr.buy": "Kaufsignale", "scr.sell": "Verkaufssignale",
      "scr.col.signal": "Signal",
      "scr.sig.low": "Überverkauft",
      "scr.sig.over": "Überhitzt",
      "scr.sig.none": "Heute kein Signal",
      "scr.note": "Reine Kursregeln, ohne Fundamentaldaten, Bewertung oder Positionsgrößen. Die Ergebnisse stammen aus einem Backtest mit heutigen Indexmitgliedern und fallen dadurch zu gut aus. Keine Anlageberatung.",
      "scr.gateRegime": "Nur wenn der Markt über seinem 200-Tage-Schnitt liegt"
    },
    fr: {
      "scr.title": "Signaux d'achat et de vente",
      "scr.rules": "Modifications des règles",
      "scr.about": "Notes sur le backtest et les données",
      "scr.tab.all": "Tous", "scr.buy": "Signaux d'achat", "scr.sell": "Signaux de vente",
      "scr.col.signal": "Signal",
      "scr.sig.low": "Survendu",
      "scr.sig.over": "Surchauffe",
      "scr.sig.none": "Aucun signal aujourd'hui",
      "scr.note": "Règles de prix uniquement, sans fondamentaux, valorisation ni taille de position. Résultats issus d’un backtest sur les membres actuels des indices, ce qui les embellit. Pas un conseil en investissement.",
      "scr.gateRegime": "Uniquement si le marché est au-dessus de sa moyenne 200 jours"
    },
    nl: {
      "scr.title": "Koop- en verkoopsignalen",
      "scr.rules": "Regelwijzigingen",
      "scr.about": "Toelichting op backtest en data",
      "scr.tab.all": "Alles", "scr.buy": "Koopssignalen", "scr.sell": "Verkoopsignalen",
      "scr.col.signal": "Signaal",
      "scr.sig.low": "Oververkocht",
      "scr.sig.over": "Overhit",
      "scr.sig.none": "Vandaag geen signaal",
      "scr.note": "Alleen koersregels, zonder fundamentals, waardering of positiegrootte. De resultaten komen uit een backtest met de huidige indexleden en vallen daardoor te gunstig uit. Geen beleggingsadvies.",
      "scr.gateRegime": "Alleen als de markt boven het 200-daags gemiddelde staat"
    },
    es: {
      "scr.title": "Señales de compra y venta",
      "scr.rules": "Cambios de reglas",
      "scr.about": "Notas sobre el backtest y los datos",
      "scr.tab.all": "Todas", "scr.buy": "Señales de compra", "scr.sell": "Señales de venta",
      "scr.col.signal": "Señal",
      "scr.sig.low": "Sobrevendido",
      "scr.sig.over": "Sobrecalentado",
      "scr.sig.none": "Sin señal hoy",
      "scr.note": "Solo reglas de precio, sin fundamentales, valoración ni tamaño de posición. Los resultados proceden de un backtest con los componentes actuales, lo que los favorece. No es asesoramiento de inversión.",
      "scr.gateRegime": "Solo si el mercado está sobre su media de 200 sesiones"
    }
  };
  Object.keys(add).forEach(function (k) {
    E[k] = Object.assign(E[k] || {}, add[k]);
  });
})();
