/* Long-form copy for the crypto indicators. */
window.I18N_LONG = window.I18N_LONG || { zh: {}, en: {} };
Object.assign(window.I18N_LONG.zh, {
  eth: { d: "以太坊對美元的日收盤價，市值第二的加密資產，也是鏈上活動的主要載體。",
    r: "它是鏈上活動的代理：DeFi 與 NFT 活躍時 ETH 通常跑贏 BTC。看 ETH/BTC 比值比單看 ETH 更有資訊量。" },
  eth_btc: { d: "以太坊價格除以比特幣價格，乘以 1000 便於閱讀。",
    r: "加密內部的風格輪動：上行 = 資金轉向風險更高的應用層，下行 = 避險回流 BTC。可以理解為「加密版的納指/標普」。" },
  btc_funding: { d: "永續合約每 8 小時結算一次的資金費率，按 3×365 折算為年化。正數表示多頭付費給空頭。",
    r: ">20% 說明多頭擁擠、槓桿過熱，歷史上常對應階段頂部；持續為負說明空頭擁擠，往往是底部特徵。" },
  stable_supply: { d: "全部穩定幣的流通總量（十億美元），相當於加密市場里的「現金」規模。",
    r: "供應擴張 = 新資金入場，是風險偏好的領先指標；持續收縮說明資金在撤離。" },
  crypto_fng: { d: "由波動率、動量、社交熱度、主導率等 6 個因子合成的 0–100 情緒指數。",
    r: "<20 極度恐慌（歷史上常是買點）、>80 極度貪婪（常是賣點）。它是反向指標，不是趨勢指標。" },
  btc_vol: { d: "比特幣近 30 個交易日對數收益率的標準差，年化。",
    r: ">60% 屬於高波動環境。波動率與價格同漲往往意味著投機過熱；波動率驟降後通常會有方向選擇。" },
  btc_ndx_corr: { d: "比特幣與納斯達克100 日收益率的 60 日滾動相關係數。",
    r: ">0.6 說明加密已完全被當作風險資產交易，「分散化」失效；接近 0 或為負時才具備對沖價值。" }
});
Object.assign(window.I18N_LONG.en, {
  eth: { d: "Ether priced in dollars — the second-largest crypto asset and the main venue for on-chain activity.",
    r: "A proxy for on-chain activity: ETH usually outperforms BTC when DeFi and NFT activity is strong. The ETH/BTC ratio is more informative than ETH alone." },
  eth_btc: { d: "Ether divided by bitcoin, multiplied by 1,000 for readability.",
    r: "Crypto's internal style rotation: up means money is moving into higher-beta applications, down means a flight back to BTC. Think of it as crypto's Nasdaq/S&P ratio." },
  btc_funding: { d: "Perpetual futures funding rate, settled every eight hours and annualised (3 × 365). Positive means longs pay shorts.",
    r: "Above 20% means crowded longs and overheated leverage, historically near local tops; persistently negative means crowded shorts, often a bottom characteristic." },
  stable_supply: { d: "Total circulating supply of all stablecoins, in billions — the 'cash' of the crypto market.",
    r: "Expanding supply has coincided with new money entering; sustained contraction with capital leaving." },
  crypto_fng: { d: "A 0–100 sentiment index built from six factors: volatility, momentum, social activity, dominance and more.",
    r: "Below 20 is extreme fear and above 80 extreme greed; both bands are rare in the tracked history. It is a contrarian description, not a trend indicator or a forecast." },
  btc_vol: { d: "Annualised standard deviation of bitcoin's last 30 daily log returns.",
    r: "Above 60% is a high-volatility regime. Volatility rising with price suggests speculation; a collapse in volatility usually precedes a directional move." },
  btc_ndx_corr: { d: "60-day rolling correlation between bitcoin and Nasdaq 100 daily returns.",
    r: "Above 0.6 means crypto is being traded purely as a risk asset and diversification has failed; only near zero or negative does it hedge." }
});

/* Short-form copy for the newer crypto indicators (deep entries live in i18n-deep-5.js). */
Object.assign(window.I18N_LONG.zh, {
  usdt_supply: { d: "Tether（USDT）的流通總量，是加密市場最大的美元替代品。",
    r: "USDT 擴張通常伴隨資金入場；但它在穩定幣中的占比上升，往往意味著資金在「避險」而非買入風險資產。" },
  btc_dominance: { d: "比特幣市值占全部加密貨幣總市值的比例（BTC.D）。",
    r: "占比上升通常意味著資金向 BTC 集中、風險偏好收縮；占比快速下降往往是山寨季啟動的訊號。" },
  usdt_dominance: { d: "USDT 市值占全部加密貨幣總市值的比例（USDT.D）：Tether 流通量 ÷ 全市場總市值。",
    r: "USDT.D 上升 = 資金停在穩定幣里觀望或避險，通常對應風險資產承壓；下降 = 資金重新流入 BTC 與山寨幣。" },
  crypto_mcap: { d: "全部加密貨幣的總市值（萬億美元）。",
    r: "總市值同時受價格與新增供給影響，單看增速容易高估牛市強度。" },
  alt_season: { d: "過去 90 天里，20 個主流山寨幣中跑贏比特幣的比例（0–100）。",
    r: "≥75 為「山寨季」：資金外溢到高風險資產；≤25 為「比特幣季」：資金集中在 BTC。" }
});
Object.assign(window.I18N_LONG.en, {
  usdt_supply: { d: "Tether's circulating supply, crypto's largest dollar substitute.",
    r: "Expansion usually accompanies inflows, but a rising stablecoin share often means cash is hiding rather than buying risk." },
  btc_dominance: { d: "Bitcoin's share of total crypto market cap (BTC.D).",
    r: "Rising dominance means capital concentrating in BTC and risk appetite contracting; a rapid fall often starts altcoin season." },
  usdt_dominance: { d: "USDT's share of total crypto market cap (USDT.D): Tether supply divided by total market cap.",
    r: "Rising USDT.D means capital parked in stablecoins, pressuring risk assets; falling means capital returning to BTC and alts." },
  crypto_mcap: { d: "Total market value of all cryptocurrencies, in trillions of dollars.",
    r: "Total cap is driven by both price and new supply, so growth alone overstates bull strength." },
  alt_season: { d: "Share of 20 major alts that beat bitcoin over the past 90 days, scaled to 0-100.",
    r: "75 or above is altcoin season with capital spilling into risk; 25 or below is bitcoin season with capital concentrated in BTC." }
});

Object.assign(window.I18N_LONG.zh, {
  btc_ahr999: { d: "Ahr999 =（現價 ÷ 200 日定投均價）×（現價 ÷ 指數增長估值），後者為作者給出的長期價值曲線。",
    r: "<0.45 歷史低位區；0.45–1.2 中性偏低；1.2–5 中性偏高；>5 歷史高位區。" },
  btc_sth_profit: { d: "近 155 天內換手的幣中處於浮盈的比例，用「過去 155 個收盤價低於現價的比例」近似。",
    r: ">90% 短期籌碼普遍浮盈，獲利了結壓力大；<10% 普遍套牢，常是恐慌底部。" },
  btc_nupl: { d: "未實現淨盈虧占市值的比例：(市值 − 實現市值) / 市值。",
    r: "<0 全網浮虧（投降區）；0–25% 恐懼/希望；25–50% 樂觀；50–75% 信念；>75%  euphoria。" },
  btc_mvrv_z: { d: "市值相對實現市值的偏離，以市值 365 日波動為單位標準化。",
    r: ">7 多次標記頂部；<0 市值跌破全網成本，是熊市底部特徵。" },
  btc_puell: { d: "當日礦工新幣美元價值 ÷ 其 365 日均值。",
    r: ">4 礦工收入過熱，常近頂部；<0.5 礦工承壓，常近底部。減半會讓它台階式上移。" },
  btc_ex_reserve: { d: "主流交易所地址持有的比特幣總量。",
    r: "餘額下降 = 提幣自托管，囤積訊號；上升 = 籌碼回流交易所，潛在拋壓增大。" },
  btc_ex_netflow: { d: "30 日內流出交易所減流入交易所的 BTC 差額，正數 = 淨流出。",
    r: "淨流出擴大 = 籌碼離場；淨流入擴大 = 可隨時賣出的幣增加。只描述籌碼位置，不判斷方向。單日噪音大，只看 30 日累計。" },
  btc_adr_act: { d: "近 30 日活躍地址數相對 30 日前的變動百分比。",
    r: "持續走高說明鏈上活動擴張；長期走低說明使用萎縮。是數量而非價值口徑。" },
  btc_mayer: { d: "比特幣價格 ÷ 200 日移動均線。",
    r: "<0.8 多為低估區；0.8–2.4 常態；>2.4 過熱。它不含時間維度，長牛中會長期顯示過熱。" },
  btc_ssr: { d: "比特幣總市值 ÷ 全部穩定幣流通量，衡量場內剩餘美元購買力。",
    r: "SSR 走低 = 穩定幣相對充裕，買盤潛力大；走高 = 購買力被稀釋，上漲乏力。" }
});

Object.assign(window.I18N_LONG.en, {
  btc_ahr999: { d: "Ahr999 = (price / 200-day DCA cost) x (price / exponential growth valuation).",
    r: "Below 0.45 is the bargain zone; 0.45-1.2 accumulation; 1.2-5 wait; above 5 sell." },
  btc_sth_profit: { d: "Share of coins moved in the last 155 days sitting in profit, approximated by the share of the last 155 closes below spot.",
    r: "Above 90% means short-term holders are almost all in profit and pressure to take gains builds; below 10% usually marks capitulation." },
  btc_nupl: { d: "Net unrealised profit as a share of market cap: (market cap - realised cap) / market cap.",
    r: "Below 0 is capitulation; 0-25% hope and fear; 25-50% optimism; 50-75% belief; above 75% euphoria, which has marked several cycle tops." },
  btc_mvrv_z: { d: "Gap between market cap and realised cap, standardised by the 365-day volatility of market cap.",
    r: "Above 7 has repeatedly tagged cycle tops; below 0 means cap has fallen under the network's aggregate cost basis, typical of bear-market bottoms." },
  btc_puell: { d: "USD value of newly issued coins divided by its own 365-day average.",
    r: "Above 4 means miner revenue is overheated and often sits near tops; below 0.5 means miners are squeezed, often near bottoms. Halvings shift the level, so read it alongside the halving date." },
  btc_ex_reserve: { d: "Total bitcoin held at major exchange addresses.",
    r: "Falling balances mean coins moving into self-custody, a descriptive accumulation reading; rising balances mean supply returning to venues and potential sell pressure." },
  btc_ex_netflow: { d: "30-day exchange outflows minus inflows; positive means net outflow from exchanges.",
    r: "Sustained net outflow is constructive; widening net inflow is a warning. Daily figures are noisy, so only the 30-day sum is meaningful." },
  btc_adr_act: { d: "Active addresses over the last 30 days versus the prior 30 days, in percent.",
    r: "Rising means on-chain activity is expanding, usually alongside inflows; persistent decline means the network is being used less. It counts addresses, not value." },
  btc_mayer: { d: "Bitcoin price divided by its 200-day moving average.",
    r: "Below 0.8 has usually been undervalued; 0.8-2.4 is normal; above 2.4 is stretched. It has no time dimension, so it can read 'hot' for years in a long bull market." },
  btc_ssr: { d: "Bitcoin market cap divided by total stablecoin supply: how much dollar buying power sits behind BTC.",
    r: "A low SSR means stablecoins are relatively abundant and buying power is large; a rising SSR means that power is being diluted and rallies struggle." }
});
