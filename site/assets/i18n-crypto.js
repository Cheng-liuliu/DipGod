/* English names for the crypto indicators (Chinese names come from the catalog). */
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
})();
