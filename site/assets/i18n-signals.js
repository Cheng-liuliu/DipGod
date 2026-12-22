/* Screener signal copy. Loaded after the main i18n packs, so these values win.
   A buy/sell signal is an event: setup + confirmation, not a ranked score. */
(function () {
  var E = window.I18N && window.I18N.extra;
  if (!E) return;
  var add = {
    en: {
      "scr.title": "Buy and sell signals",
      "scr.desc": "Listed once the setup is in place and the day's price confirms the turn.",
      "scr.about": "Backtest and data notes",
      "scr.tab.all": "All signals", "scr.buy": "Buy signals", "scr.sell": "Sell signals",
      "scr.col.signal": "Signal",
      "scr.sig.dip": "Pullback", "scr.sig.rev": "Reversal",
      "scr.sig.over": "Overheated", "scr.sig.weak": "Rolling over",
      "scr.sig.none": "No signal today",
      "scr.ev.capture": "Turns caught",
      "scr.ev.buy": "Buy signals, forward excess vs the S&P 500 after a confirmed turn up.",
      "scr.ev.sell": "Sell signals, forward excess vs the S&P 500 after a confirmed turn down.",
      "scr.note": "Descriptive statistics on price only — no fundamentals, no valuation, no position sizing. Backtests are in-sample, use today's constituents (survivorship bias) and exclude costs. Not investment advice.",
      "scr.gateRegime": "Only when the market is above its 200-day average"
    },
    "zh-CN": {
      "scr.title": "买入与卖出信号",
      "scr.desc": "条件成立，且当天价格确认转向后才列出。",
      "scr.about": "回测与数据说明",
      "scr.tab.all": "全部信号", "scr.buy": "买入信号", "scr.sell": "卖出信号",
      "scr.col.signal": "信号",
      "scr.sig.dip": "回调买点", "scr.sig.rev": "反转买点",
      "scr.sig.over": "过热", "scr.sig.weak": "转弱",
      "scr.sig.none": "今日无信号",
      "scr.ev.capture": "抓到的转折点",
      "scr.ev.buy": "买入信号：确认转向后相对标普 500 的后续超额。",
      "scr.ev.sell": "卖出信号：确认转弱后相对标普 500 的后续超额。",
      "scr.note": "只描述价格统计，不含基本面、估值与仓位建议。回测为样本内、使用当前成分股（存在生存偏差）、未扣成本。不构成投资建议。",
      "scr.gateRegime": "仅在大盘站上 200 日线时显示"
    },
    "zh-TW": {
      "scr.title": "買入與賣出訊號",
      "scr.desc": "條件成立，且當天價格確認轉向後才列出。",
      "scr.about": "回測與資料說明",
      "scr.tab.all": "全部訊號", "scr.buy": "買入訊號", "scr.sell": "賣出訊號",
      "scr.col.signal": "訊號",
      "scr.sig.dip": "回檔買點", "scr.sig.rev": "反轉買點",
      "scr.sig.over": "過熱", "scr.sig.weak": "轉弱",
      "scr.sig.none": "今日無訊號",
      "scr.ev.capture": "抓到的轉折點",
      "scr.ev.buy": "買入訊號：確認轉向後相對標普 500 的後續超額。",
      "scr.ev.sell": "賣出訊號：確認轉弱後相對標普 500 的後續超額。",
      "scr.note": "只描述價格統計，不含基本面、估值與倉位建議。回測為樣本內、使用當前成分股（存在生存偏差）、未扣成本。不構成投資建議。",
      "scr.gateRegime": "僅在大盤站上 200 日線時顯示"
    },
    ja: {
      "scr.title": "買い・売りシグナル",
      "scr.desc": "条件が成立し、当日の値動きが転換を確認した銘柄だけを表示します。",
      "scr.about": "バックテストとデータについて",
      "scr.tab.all": "すべて", "scr.buy": "買いシグナル", "scr.sell": "売りシグナル",
      "scr.col.signal": "シグナル",
      "scr.sig.dip": "押し目", "scr.sig.rev": "反転",
      "scr.sig.over": "過熱", "scr.sig.weak": "失速",
      "scr.sig.none": "本日シグナルなし",
      "scr.ev.capture": "捉えた転換点",
      "scr.ev.buy": "買いシグナル：転換確認後の S&P 500 に対する超過リターン。",
      "scr.ev.sell": "売りシグナル：反落確認後の S&P 500 に対する超過リターン。",
      "scr.note": "価格統計のみの記述です。ファンダメンタルズ・バリュエーション・建玉助言は含みません。バックテストはサンプル内、現在の構成銘柄（生存者バイアス）、コスト控除前です。投資助言ではありません。",
      "scr.gateRegime": "市場が 200 日線を上回るときのみ"
    },
    ko: {
      "scr.title": "매수·매도 신호",
      "scr.desc": "조건이 성립하고 당일 가격이 전환을 확인한 종목만 표시합니다.",
      "scr.about": "백테스트 및 데이터 설명",
      "scr.tab.all": "전체", "scr.buy": "매수 신호", "scr.sell": "매도 신호",
      "scr.col.signal": "신호",
      "scr.sig.dip": "눌림목", "scr.sig.rev": "반전",
      "scr.sig.over": "과열", "scr.sig.weak": "약화",
      "scr.sig.none": "오늘 신호 없음",
      "scr.ev.capture": "포착한 전환점",
      "scr.ev.buy": "매수 신호: 전환 확인 후 S&P 500 대비 초과수익.",
      "scr.ev.sell": "매도 신호: 하락 전환 확인 후 S&P 500 대비 초과수익.",
      "scr.note": "가격 통계만 설명합니다. 펀더멘털·밸류에이션·포지션 조언은 없습니다. 백테스트는 표본 내, 현재 구성종목(생존 편향), 비용 미반영입니다. 투자 조언이 아닙니다.",
      "scr.gateRegime": "시장이 200일선 위에 있을 때만"
    },
    de: {
      "scr.title": "Kauf- und Verkaufssignale",
      "scr.desc": "Gelistet, sobald das Setup steht und der Tageskurs die Wende bestätigt.",
      "scr.about": "Hinweise zu Backtest und Daten",
      "scr.tab.all": "Alle", "scr.buy": "Kaufsignale", "scr.sell": "Verkaufssignale",
      "scr.col.signal": "Signal",
      "scr.sig.dip": "Rücksetzer", "scr.sig.rev": "Wende",
      "scr.sig.over": "Überhitzt", "scr.sig.weak": "Dreht ab",
      "scr.sig.none": "Heute kein Signal",
      "scr.ev.capture": "Erkannte Wendepunkte",
      "scr.ev.buy": "Kaufsignale: Überrendite gegenüber dem S&P 500 nach bestätigter Aufwärtswende.",
      "scr.ev.sell": "Verkaufssignale: Überrendite gegenüber dem S&P 500 nach bestätigter Abwärtswende.",
      "scr.note": "Reine Preisstatistik — keine Fundamentaldaten, keine Bewertung, keine Positionsgrößen. Backtests sind in-sample, mit heutigen Konstituenten (Survivorship Bias) und ohne Kosten. Keine Anlageberatung.",
      "scr.gateRegime": "Nur wenn der Markt über seinem 200-Tage-Schnitt liegt"
    },
    fr: {
      "scr.title": "Signaux d'achat et de vente",
      "scr.desc": "Affiché une fois la configuration en place et le retournement confirmé par le cours du jour.",
      "scr.about": "Notes sur le backtest et les données",
      "scr.tab.all": "Tous", "scr.buy": "Signaux d'achat", "scr.sell": "Signaux de vente",
      "scr.col.signal": "Signal",
      "scr.sig.dip": "Repli", "scr.sig.rev": "Retournement",
      "scr.sig.over": "Surchauffe", "scr.sig.weak": "S'essouffle",
      "scr.sig.none": "Aucun signal aujourd'hui",
      "scr.ev.capture": "Retournements captés",
      "scr.ev.buy": "Signaux d'achat : excès de performance vs S&P 500 après un retournement confirmé.",
      "scr.ev.sell": "Signaux de vente : excès de performance vs S&P 500 après un retournement baissier confirmé.",
      "scr.note": "Statistiques de prix uniquement — sans fondamentaux, valorisation ni taille de position. Backtests in-sample, constituents actuels (biais de survie), hors coûts. Pas un conseil en investissement.",
      "scr.gateRegime": "Uniquement si le marché est au-dessus de sa moyenne 200 jours"
    },
    nl: {
      "scr.title": "Koop- en verkoopsignalen",
      "scr.desc": "Getoond zodra de opzet er staat en de dagkoers de ommekeer bevestigt.",
      "scr.about": "Toelichting op backtest en data",
      "scr.tab.all": "Alles", "scr.buy": "Koopssignalen", "scr.sell": "Verkoopsignalen",
      "scr.col.signal": "Signaal",
      "scr.sig.dip": "Terugval", "scr.sig.rev": "Ommekeer",
      "scr.sig.over": "Overhit", "scr.sig.weak": "Verzwakt",
      "scr.sig.none": "Vandaag geen signaal",
      "scr.ev.capture": "Herkende ommekeerpunten",
      "scr.ev.buy": "Koopssignalen: overrendement vs S&P 500 na bevestigde opwaartse ommekeer.",
      "scr.ev.sell": "Verkoopsignalen: overrendement vs S&P 500 na bevestigde neerwaartse ommekeer.",
      "scr.note": "Alleen prijsstatistiek — geen fundamentals, waardering of positiegrootte. Backtests zijn in-sample, met huidige samenstelling (survivorship bias) en zonder kosten. Geen beleggingsadvies.",
      "scr.gateRegime": "Alleen als de markt boven het 200-daags gemiddelde staat"
    },
    es: {
      "scr.title": "Señales de compra y venta",
      "scr.desc": "Aparece cuando la configuración está completa y el precio del día confirma el giro.",
      "scr.about": "Notas sobre el backtest y los datos",
      "scr.tab.all": "Todas", "scr.buy": "Señales de compra", "scr.sell": "Señales de venta",
      "scr.col.signal": "Señal",
      "scr.sig.dip": "Recorte", "scr.sig.rev": "Giro",
      "scr.sig.over": "Sobrecalentado", "scr.sig.weak": "Se agota",
      "scr.sig.none": "Sin señal hoy",
      "scr.ev.capture": "Giros detectados",
      "scr.ev.buy": "Señales de compra: exceso frente al S&P 500 tras un giro al alza confirmado.",
      "scr.ev.sell": "Señales de venta: exceso frente al S&P 500 tras un giro a la baja confirmado.",
      "scr.note": "Solo estadística de precio: sin fundamentales, valoración ni tamaño de posición. Los backtests son in-sample, con los componentes actuales (sesgo de supervivencia) y sin costes. No es asesoramiento de inversión.",
      "scr.gateRegime": "Solo si el mercado está sobre su media de 200 sesiones"
    },
    ar: {
      "scr.title": "إشارات الشراء والبيع",
      "scr.desc": "تُدرج عند اكتمال الشرط وتأكيد سعر اليوم للانعكاس.",
      "scr.about": "ملاحظات الاختبار والبيانات",
      "scr.tab.all": "الكل", "scr.buy": "إشارات الشراء", "scr.sell": "إشارات البيع",
      "scr.col.signal": "الإشارة",
      "scr.sig.dip": "تصحيح", "scr.sig.rev": "انعكاس",
      "scr.sig.over": "سخونة مفرطة", "scr.sig.weak": "ضعف",
      "scr.sig.none": "لا إشارة اليوم",
      "scr.ev.capture": "نقاط الانعكاس المرصودة",
      "scr.ev.buy": "إشارات الشراء: العائد الزائد مقابل S&P 500 بعد انعكاس صاعد مؤكد.",
      "scr.ev.sell": "إشارات البيع: العائد الزائد مقابل S&P 500 بعد انعكاس هابط مؤكد.",
      "scr.note": "إحصاءات سعرية فقط، دون أساسيات أو تقييم أو أحجام مراكز. الاختبارات داخل العينة وبالمكونات الحالية ودون تكاليف. ليست نصيحة استثمارية.",
      "scr.gateRegime": "فقط عندما يكون السوق فوق متوسط 200 يوم"
    }
  };
  Object.keys(add).forEach(function (k) {
    E[k] = Object.assign(E[k] || {}, add[k]);
  });
})();
