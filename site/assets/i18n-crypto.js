/* Names of the crypto indicators in all 8 languages. */
(function () {
  const names = window.I18N_NAMES = window.I18N_NAMES || {};
  const en = names.en = names.en || {};
  Object.assign(en, {
    eth: "Ethereum",
    eth_btc: "ETH / BTC",
    btc_funding: "BTC perp funding (annualised)",
    stable_supply: "Stablecoin supply",
    crypto_fng: "Crypto Fear & Greed",
    btc_vol: "BTC 30-day realised vol",
    btc_ndx_corr: "BTC vs Nasdaq 60-day correlation",
    alt_season: "Altcoin Season Index",
    usdt_supply: "USDT supply",
    btc_dominance: "BTC dominance",
    usdt_dominance: "USDT dominance",
    crypto_mcap: "Total crypto market cap",
    btc_ahr999: "Ahr999 DCA index",
    btc_sth_profit: "Short-term holder supply in profit (proxy)",
    btc_nupl: "NUPL (net unrealised profit / loss)",
    btc_mvrv_z: "MVRV Z-score",
    btc_puell: "Puell multiple",
    btc_ex_reserve: "Exchange BTC balance",
    btc_ex_netflow: "30-day exchange net flow",
    btc_adr_act: "Active addresses, 30-day change",
    btc_mayer: "Mayer multiple",
    btc_ssr: "Stablecoin supply ratio (SSR)"
  });
  var IDS = "crypto_fng eth_btc btc_funding stable_supply btc_vol btc_ndx_corr alt_season usdt_supply btc_dominance usdt_dominance crypto_mcap btc_ahr999 btc_sth_profit btc_nupl btc_mvrv_z btc_puell btc_ex_reserve btc_ex_netflow btc_adr_act btc_mayer btc_ssr".split(" ");
  var MORE = {
    "zh-TW": "加密貨幣恐懼與貪婪指數|ETH / BTC|比特幣永續合約資金費率（年化）|穩定幣總供給量|比特幣 30 日實現波動率|比特幣與那斯達克 60 日相關性|山寨幣季節指數|USDT 供給量|比特幣市占率|USDT 市占率|加密貨幣總市值|AHR999 定投指數|短期持有者獲利比例（估算）|NUPL 未實現淨損益|MVRV Z-Score|普爾倍數|交易所比特幣餘額|交易所 30 日淨流量|活躍地址 30 日變化|梅耶倍數|穩定幣供給比率（SSR）",
    "ja": "仮想通貨の恐怖と強欲指数|ETH / BTC|BTC無期限先物の資金調達率（年率）|ステーブルコイン供給量|BTCの30日実現ボラティリティ|BTCとナスダックの60日相関|アルトコインシーズン指数|USDT供給量|ビットコインドミナンス|USDTドミナンス|仮想通貨の時価総額合計|AHR999積立指数|短期保有者の含み益比率（推計）|NUPL（未実現純損益）|MVRV Zスコア|Puell Multiple|取引所のBTC残高|取引所の30日純流入|アクティブアドレスの30日変化|Mayer Multiple|ステーブルコイン供給比率（SSR）",
    "ko": "암호화폐 공포와 탐욕 지수|ETH / BTC|BTC 무기한 선물 펀딩비 (연율)|스테이블코인 공급량|BTC 30일 실현 변동성|BTC·나스닥 60일 상관관계|알트코인 시즌 지수|USDT 공급량|비트코인 도미넌스|USDT 도미넌스|암호화폐 전체 시가총액|AHR999 적립식 지수|단기 보유자 수익 비중 (추정)|NUPL (미실현 순손익)|MVRV Z-스코어|푸엘 멀티플|거래소 BTC 보유량|거래소 30일 순유입|활성 주소 30일 변화|메이어 멀티플|스테이블코인 공급 비율 (SSR)",
    "de": "Krypto Fear and Greed Index|ETH / BTC|Funding Rate BTC-Perpetuals (p. a.)|Stablecoin-Angebot|Realisierte 30-Tage-Volatilität BTC|60-Tage-Korrelation BTC und Nasdaq|Altcoin Season Index|USDT-Angebot|Bitcoin-Dominanz|USDT-Dominanz|Krypto-Marktkapitalisierung gesamt|AHR999-Sparplan-Index|Kurzfristige Halter im Gewinn (Schätzung)|NUPL (nicht realisierter Nettogewinn/-verlust)|MVRV Z-Score|Puell Multiple|BTC-Bestand auf Börsen|Netto-Zufluss auf Börsen, 30 Tage|Aktive Adressen, Veränderung in 30 Tagen|Mayer Multiple|Stablecoin Supply Ratio (SSR)",
    "fr": "Indice Fear and Greed crypto|ETH / BTC|Taux de financement des perpétuels BTC (annualisé)|Offre de stablecoins|Volatilité réalisée du BTC sur 30 jours|Corrélation BTC-Nasdaq sur 60 jours|Altcoin Season Index|Offre d'USDT|Dominance du Bitcoin|Dominance de l'USDT|Capitalisation totale des cryptos|Indice AHR999 (achat programmé)|Part des détenteurs court terme en gain (estimation)|NUPL (gains/pertes latents nets)|MVRV Z-score|Multiple de Puell|BTC détenus sur les plateformes|Flux net vers les plateformes, 30 jours|Adresses actives, variation sur 30 jours|Multiple de Mayer|Ratio d'offre de stablecoins (SSR)",
    "nl": "Crypto Fear & Greed Index|ETH / BTC|Funding rate BTC-perpetuals (op jaarbasis)|Aanbod van stablecoins|Gerealiseerde 30-daagse volatiliteit BTC|60-daagse correlatie BTC en Nasdaq|Altcoin Season Index|Aanbod van USDT|Bitcoin-dominantie|USDT-dominantie|Totale marktwaarde crypto|AHR999-index (periodiek kopen)|Kortetermijnhouders op winst (schatting)|NUPL (ongerealiseerde nettowinst/-verlies)|MVRV Z-score|Puell Multiple|BTC-saldo op beurzen|Netto-instroom op beurzen, 30 dagen|Actieve adressen, verandering in 30 dagen|Mayer Multiple|Stablecoin Supply Ratio (SSR)",
    "es": "Índice de miedo y codicia de criptomonedas|ETH / BTC|Tasa de financiación de perpetuos de BTC (anualizada)|Oferta de stablecoins|Volatilidad realizada de BTC a 30 días|Correlación BTC-Nasdaq a 60 días|Altcoin Season Index|Oferta de USDT|Dominancia de Bitcoin|Dominancia de USDT|Capitalización total cripto|Índice AHR999 (compra periódica)|Tenedores a corto plazo en ganancias (estimación)|NUPL (ganancia/pérdida neta no realizada)|MVRV Z-score|Múltiplo de Puell|BTC en exchanges|Flujo neto a exchanges, 30 días|Direcciones activas, variación a 30 días|Múltiplo de Mayer|Ratio de oferta de stablecoins (SSR)"
  };
  Object.keys(MORE).forEach(function (code) {
    var own = names[code] = names[code] || {};
    MORE[code].split("|").forEach(function (name, k) { own[IDS[k]] = name; });
    own.eth = "Ethereum";
  });
})();
