/* Deep entries — part 5: crypto. */
window.I18N_DEEP = window.I18N_DEEP || { zh: {}, en: {} };

Object.assign(window.I18N_DEEP.zh, {
  btc: {
    def: "比特幣對美元的日收盤價，2009 年由化名中本聰發布，是第一個去中心化的數字貨幣，也是加密市場的定價基準與「儲備資產」。",
    calc: "取 Binance BTCUSDT 現貨日線收盤價。總量上限 2100 萬枚，約每四年「減半」一次，新增供給的增速隨時間遞減。",
    read: "它是加密市場的「大盤股」：流動性寬鬆時領漲、收緊時領跌。與納指的相關性在危機時會突然升高，因此不能當作分散化工具。",
    caveat: "7×24 交易、無漲跌停、無現金流，估值缺乏傳統錨；交易所儲備與托管風險、監管變化會造成非基本面衝擊。",
  },
  eth: {
    def: "以太坊對美元的日收盤價，市值第二的加密資產，也是智能合約與鏈上應用（DeFi、NFT、穩定幣）的主要結算層。",
    calc: "取 ETH-USD 日收盤價。以太坊採用權益證明（2022 年合併後），發行率大幅下降，並引入 EIP-1559 燃燒機制。",
    read: "它是鏈上活動的代理：DeFi 與 NFT 活躍時 ETH 通常跑贏 BTC。看 ETH/BTC 比值比單看 ETH 更有資訊量。",
    caveat: "Gas 費與 Layer2 分流會影響主鏈價值捕獲；質押與解鎖節奏、監管對證券屬性的認定都是額外風險。",
  },
  eth_btc: {
    def: "以太坊價格除以比特幣價格（×1000 便於閱讀），衡量加密內部的風格輪動：資金在「價值存儲」與「應用平台」之間的偏好。",
    calc: "比值 = ETH ÷ BTC × 1000，日頻。",
    read: "上行 = 資金轉向風險更高的應用層，通常伴隨山寨季；下行 = 避險回流 BTC。可理解為「加密版的納指/標普比值」。",
    caveat: "比值受兩端各自敘事驅動（如 ETH 升級、BTC ETF 資金流），並非純粹的「風險偏好」訊號。",
  },
  btc_funding: {
    def: "BTC 永續合約資金費率，多頭與空頭之間每 8 小時結算一次的支付，是衡量槓桿多空擁擠度最直接的指標。",
    calc: "取 Binance BTCUSDT 永續資金費率，按每日 3 次累加後 × 365 折算為年化百分比。正數表示多頭付費給空頭。",
    read: "年化 >20% 說明多頭擁擠、槓桿過熱，歷史上常對應階段頂部；持續為負說明空頭擁擠，往往是底部特徵。",
    caveat: "資金費率由交易所規則與基差共同決定，極端行情下會被強制調整；它只反映永續合約，不含交割合約與現貨槓桿。",
  },
  stable_supply: {
    def: "全部穩定幣的流通總量，即所有錨定美元的代幣（USDT、USDC、DAI 等）市值之和，相當於加密市場內部的「現金」規模。",
    calc: "來自 DefiLlama，按各穩定幣的流通量折算為美元後加總，日頻。",
    read: "供應擴張 = 新資金入場，是風險偏好的領先指標；持續收縮說明資金在撤離。它是判斷「場外資金是否在進場」最直接的鏈上指標之一。",
    caveat: "穩定幣增發可能是為機構結算或套利準備，未必立即買入風險資產；算法穩定幣的「供應」在脫錨時會失真。",
  },
  usdt_supply: {
    def: "Tether（USDT）的流通總量，是加密市場最大的美元替代品，也是場外資金進入加密的主要通道。",
    calc: "來自 DefiLlama 的 USDT 流通量（按鏈匯總），日頻，單位十億美元。",
    read: "USDT 擴張通常伴隨資金入場；但它在穩定幣中的占比上升，往往意味著資金在「避險」而非買入風險資產，需與總供應一起看。",
    caveat: "Tether 的儲備透明度長期受質疑；增發不等於買入，且跨鏈遷移會造成統計口徑波動。",
  },
  btc_dominance: {
    def: "BTC 市值占比（BTC.D），比特幣市值占全部加密貨幣總市值的比例，衡量資金在「比特幣」與「其他幣」之間的分配。",
    calc: "BTC 市值 ÷ 全市場總市值 × 100%，資料來自 CoinMarketCap 的每日全球指標。",
    read: "占比上升通常意味著資金向 BTC 集中、風險偏好收縮（「比特幣季」）；占比快速下降往往是山寨季啟動的訊號。它是加密內部的「避險/冒險」開關。",
    caveat: "分母包含大量低流動性小幣，其市值虛高會壓低 BTC.D；穩定幣計入分母也會扭曲讀數。",
  },
  usdt_dominance: {
    def: "USDT 市值占比（USDT.D），Tether 流通量占全部加密貨幣總市值的比例，衡量有多少資金「停在穩定幣里」觀望或避險。",
    calc: "USDT 流通量（美元）÷ 全市場總市值 × 100%，日頻。",
    read: "USDT.D 上升 = 資金撤離風險資產、停在穩定幣里，通常對應 BTC 與山寨幣承壓；下降 = 資金重新流入風險資產，是風險偏好回升的訊號。",
    caveat: "USDT.D 與 BTC.D 常被並列使用，但兩者分母相同、分子不同；穩定幣供應變化與價格變化都會影響讀數。",
  },
  crypto_mcap: {
    def: "全部加密貨幣的總市值，是判斷加密週期位置最粗的尺子，也用於計算各種「占比」類指標。",
    calc: "CoinMarketCap 統計的所有加密貨幣市值之和，日頻，單位萬億美元。",
    read: "總市值同時受價格與新增供給（新幣發行）影響，單看增速容易高估牛市強度。它與全球流動性、BTC 減半週期有一定同步性。",
    caveat: "小幣市值虛高、重複計算（包裝資產）與資料源差異會高估總量；它不是可投資的「指數」。",
  },
  crypto_fng: {
    def: "加密恐懼與貪婪指數，由 alternative.me 編製的 0–100 情緒指數，綜合波動率、動量、社交熱度、主導率等 6 個因子。",
    calc: "各因子標準化後加權平均，0 = 極度恐慌，100 = 極度貪婪，日頻。",
    read: "低於 20 為極度恐慌（歷史上常是買點）、高於 80 為極度貪婪（常是賣點）。它是反向指標，不是趨勢指標。",
    caveat: "因子權重不透明、社交資料易被操縱；在單邊行情中會長期鈍化在兩端，不能單獨作為交易依據。",
  },
  alt_season: {
    def: "山寨季指數，衡量過去 90 天里主流山寨幣跑贏比特幣的比例，是判斷資金是否從 BTC 外溢到高風險資產的核心指標。",
    calc: "取 20 個高流動性山寨幣（ETH、SOL、BNB、XRP、DOGE 等），計算各自 90 日收益並與 BTC 比較，統計跑贏比例 × 100。",
    read: "≥75 為「山寨季」：資金外溢、風險偏好高漲；≤25 為「比特幣季」：資金集中在 BTC、山寨幣失血。它是加密風險偏好的溫度計。",
    caveat: "樣本僅 20 個幣，與官方「前 50 幣」口徑不同；小幣流動性差，暴漲暴跌會放大讀數。",
  },
  btc_vol: {
    def: "比特幣 30 日已實現波動率，用過去 30 天日收益率的標準差年化，衡量比特幣實際發生的價格波動。",
    calc: "最近 30 個交易日對數收益率的標準差 × √365（加密 7×24 交易，年化因子為 365 而非 252）。",
    read: "高於 60% 屬於高波動環境。波動率與價格同漲往往意味著投機過熱；波動率驟降後通常會有方向選擇。",
    caveat: "已實現波動率是事後指標，無法預測；極端行情下 30 日窗口會滯後於實際轉折。",
  },
  btc_ndx_corr: {
    def: "比特幣與納斯達克 100 的 60 日滾動相關係數，衡量加密資產與科技股的同向程度，反映它被當作「風險資產」還是「獨立資產」。",
    calc: "對 BTC 與 NDX 的日收益率取 60 個交易日窗口，計算皮爾遜相關係數，範圍 −1 到 1。",
    read: "高於 0.6 說明加密已完全被當作風險資產交易，「分散化」失效；接近 0 或為負時才具備對沖價值。",
    caveat: "相關性不穩定，危機時會突然升高（相關性趨同）；60 日窗口對結構性變化反應較慢。",
  },
});

Object.assign(window.I18N_DEEP.en, {
  btc: {
    def: "Bitcoin's daily close in dollars, launched in 2009 by the pseudonymous Satoshi Nakamoto, is the first decentralised digital currency and the pricing anchor and reserve asset of crypto.",
    calc: "The daily close of Binance BTCUSDT spot. Supply is capped at 21 million coins and halves roughly every four years, so new supply growth decays over time.",
    read: "It is crypto's large cap, leading rallies when liquidity is loose and selling off first when it tightens. Correlation with the Nasdaq spikes in crises, so it is not a diversifier.",
    caveat: "It trades 24/7 with no limits and no cash flows, so traditional valuation anchors are absent, and exchange custody risk and regulation cause non-fundamental shocks.",
  },
  eth: {
    def: "Ether's daily close in dollars is the second-largest crypto asset and the main settlement layer for smart contracts and on-chain apps such as DeFi, NFTs and stablecoins.",
    calc: "The ETH-USD daily close. Ethereum moved to proof of stake in the 2022 Merge, sharply cutting issuance, and EIP-1559 burns part of transaction fees.",
    read: "It is a proxy for on-chain activity: ETH usually outperforms BTC when DeFi and NFT activity is strong. The ETH/BTC ratio is more informative than ETH alone.",
    caveat: "Gas fees and Layer 2 migration affect main-chain value capture, and staking unlock schedules plus securities-law treatment add risk.",
  },
  eth_btc: {
    def: "Ether divided by bitcoin, scaled by 1,000, measures crypto's internal style rotation between store of value and application platform.",
    calc: "Ratio = ETH / BTC x 1,000, daily.",
    read: "Rising means money is rotating into higher-beta applications, usually with altcoin season; falling means a flight back to BTC. Think of it as crypto's Nasdaq-to-S&P ratio.",
    caveat: "Each leg has its own narrative, such as ETH upgrades or BTC ETF flows, so it is not a pure risk-appetite signal.",
  },
  btc_funding: {
    def: "BTC perpetual funding is the payment between longs and shorts settled every eight hours, the most direct measure of leveraged positioning and crowding.",
    calc: "Binance BTCUSDT perpetual funding, summed over three daily settlements and annualised by 365. Positive means longs pay shorts.",
    read: "Above 20% annualised means crowded longs and overheated leverage, historically near local tops; persistently negative means crowded shorts, often a bottom feature.",
    caveat: "Funding is set by exchange rules and basis, can be force-adjusted in extremes, and covers perpetuals only, not dated futures or spot leverage.",
  },
  stable_supply: {
    def: "Total stablecoin supply is the combined market value of all dollar-pegged tokens such as USDT, USDC and DAI, effectively the cash inside crypto.",
    calc: "From DefiLlama, summing each stablecoin's circulating supply in dollars, daily.",
    read: "Expanding supply means new money entering and leads risk appetite; sustained contraction means capital leaving. It is one of the most direct on-chain reads on outside money arriving.",
    caveat: "Issuance may be for institutional settlement or arbitrage rather than buying risk assets, and algorithmic stablecoin supply distorts when depegged.",
  },
  usdt_supply: {
    def: "Tether's circulating supply is crypto's largest dollar substitute and the main on-ramp for outside capital.",
    calc: "USDT circulating supply from DefiLlama, aggregated across chains, daily, in billions of dollars.",
    read: "USDT expansion usually accompanies inflows, but a rising share of stablecoins often means cash is hiding rather than buying risk, so read it alongside total supply.",
    caveat: "Tether's reserve transparency has long been questioned, issuance is not the same as buying, and cross-chain migration causes measurement noise.",
  },
  btc_dominance: {
    def: "BTC dominance is bitcoin's share of total crypto market cap, measuring how capital is split between bitcoin and everything else.",
    calc: "BTC market cap divided by total market cap, times 100, from CoinMarketCap daily global metrics.",
    read: "Rising dominance usually means capital concentrating in BTC and risk appetite contracting, a bitcoin season; a rapid fall often marks the start of altcoin season. It is crypto's risk-on/off switch.",
    caveat: "The denominator includes many illiquid small coins whose inflated caps depress BTC.D, and including stablecoins distorts the reading.",
  },
  usdt_dominance: {
    def: "USDT dominance is Tether's supply as a share of total crypto market cap, measuring how much capital is parked in stablecoins waiting or hiding.",
    calc: "USDT supply in dollars divided by total market cap, times 100, daily.",
    read: "Rising USDT.D means capital leaving risk assets for stablecoins, usually pressuring BTC and alts; falling means capital returning to risk, a sign of improving appetite.",
    caveat: "USDT.D and BTC.D share a denominator but differ in numerator, and both supply and price changes move the reading.",
  },
  crypto_mcap: {
    def: "Total crypto market cap is the crudest ruler for the cycle's position and the base for every share or dominance metric.",
    calc: "CoinMarketCap's sum of all cryptocurrency market caps, daily, in trillions of dollars.",
    read: "Total cap is driven by both price and new supply, so growth alone overstates bull strength. It has some synchrony with global liquidity and the halving cycle.",
    caveat: "Inflated small-cap caps, double counting of wrapped assets and source differences overstate the total, and it is not an investable index.",
  },
  crypto_fng: {
    def: "The Crypto Fear and Greed Index is a 0-100 sentiment gauge from alternative.me combining six factors: volatility, momentum, social activity and dominance among them.",
    calc: "Factors are standardised and weighted into a daily index where 0 is extreme fear and 100 extreme greed.",
    read: "Below 20 is extreme fear, historically a buy zone, and above 80 extreme greed, often a sell zone. It is contrarian, not a trend indicator.",
    caveat: "Factor weights are opaque and social data is gameable, and in one-way markets it pins at the extremes for long stretches.",
  },
  alt_season: {
    def: "The Altcoin Season Index measures the share of major alts that beat bitcoin over the past 90 days, the core gauge of whether capital is spilling out of BTC into higher-risk assets.",
    calc: "Twenty liquid alts such as ETH, SOL, BNB, XRP and DOGE are compared with BTC on 90-day return, and the share outperforming is scaled to 0-100.",
    read: "75 or above is altcoin season, with capital spilling out and appetite high; 25 or below is bitcoin season, with capital concentrated in BTC and alts bleeding. It is crypto's risk thermometer.",
    caveat: "The sample is only 20 coins, not the official top 50, and thin liquidity in small caps amplifies the reading.",
  },
  btc_vol: {
    def: "BTC 30-day realised volatility is the annualised standard deviation of daily returns over the past month, measuring volatility that has already occurred.",
    calc: "Standard deviation of the last 30 daily log returns times the square root of 365, since crypto trades every day rather than 252 days a year.",
    read: "Above 60% is a high-volatility regime. Volatility rising with price suggests speculation, and a collapse in volatility usually precedes a directional move.",
    caveat: "Realised volatility is backward-looking and cannot forecast, and a 30-day window lags actual turns in extreme conditions.",
  },
  btc_ndx_corr: {
    def: "The 60-day rolling correlation between bitcoin and Nasdaq 100 returns measures how closely crypto trades with tech, revealing whether it behaves as a risk asset or an independent one.",
    calc: "Pearson correlation of daily BTC and NDX returns over a 60-trading-day window, ranging from -1 to 1.",
    read: "Above 0.6 means crypto is traded purely as a risk asset and diversification has failed; only near zero or negative does it hedge.",
    caveat: "Correlation is unstable and converges in crises, and a 60-day window reacts slowly to structural shifts.",
  },
});

/* ---------------------------------------------------------------- position indicators */
Object.assign(window.I18N_DEEP.zh, {
  btc_ahr999: {
    def: "Ahr999 是中國社區流傳最廣的比特幣定投擇時指標，由微博用戶 ahr999 於 2019 年提出。它想回答一個很實際的問題：現在這個價格，還值不值得繼續定投？指標名字就是作者 ID，沒有官方機構背書，但因為規則公開、可復現，被廣泛用作長期定投的參考刻度。",
    calc: "ahr999 = (現價 ÷ 200 日定投均價) × (現價 ÷ 指數增長估值)。第一項是價格相對近一年平均成本的便宜程度；第二項的指數增長估值 = 10^(5.84 × lg(D) − 17.01)，D 為比特幣創世區塊（2009-01-03）至今的天數，這是一條作者擬合出的長期價值曲線。兩項相乘，意味著只有「既比近期成本便宜、又比長期增長曲線便宜」時讀數才會很低。本站點用 Binance 的 BTCUSDT 日線計算 200 日均價。",
    read: "<0.45 抄底區（歷史上集中出現在 2015、2018 年末、2020 年 3 月、2022 年底）；0.45–1.2 定投區；1.2–5 觀望區；>5 賣出區。它本質是「雙維度便宜度」：既要低於近期成本，也要低於長期增長曲線。",
    caveat: "第一，它是純價格指標，不含任何鏈上或基本面資訊，所以無法識別「基本面變了」的下跌。第二，指數增長曲線是歷史擬合，隨著時間推移會越來越高於實際價格，意味著同樣的讀數在後期更難達到——也就是說後期抄底區會越來越罕見，這不是失效，而是曲線本身在抬升。第三，我們只有 2017-08 之後的 Binance 資料，更早的極值區間無法復現。第四，它是定投刻度而非交易訊號，用單個讀數做擇時會嚴重過擬合。"
  },
  btc_sth_profit: {
    def: "短期持有者盈利占比衡量的是：最近買入比特幣的那批人（業內通常定義為過去 155 天內換手過的幣），現在有多少比例處於浮盈。它刻畫的是「新錢的盈虧狀態」，與刻畫「全部持幣者」的指標互補——新錢更敏感、更容易在回撤時恐慌拋售，因此這個指標對短期頂部和底部的提示更尖銳。",
    calc: "真實口徑需要 UTXO 年齡帶資料：把每筆未花費輸出按最後一次移動的時間歸入長期/短期持有者，再與其移動時的價格比較。這類資料由 Glassnode、Coin Metrics 付費提供，免費條件下拿不到。本站點用的是近似：取過去 155 個交易日收盤價，統計其中低於當日收盤價的比例，等價於「假設近期換手的幣在時間上均勻分布」下的浮盈比例。",
    read: ">90% 說明短期籌碼幾乎全部浮盈，任何回撤都會觸發獲利了結，是典型的頂部脆弱結構；<10% 說明短期籌碼普遍深套，恐慌盤已經打出，歷史上這類讀數多出現在階段性底部附近。中間區域資訊量很小，不要用它判斷方向。",
    caveat: "這是近似值，不是真實鏈上資料。它忽略了換手量的分布（某天巨量換手與微量換手權重相同）、忽略了鏈下托管與交易所內部劃轉，也無法區分同一枚幣在 155 天內被多次轉手。真實 STH 指標在極端行情中可能與之偏離 10–20 個百分點。此外它對參數 155 天敏感：改成 90 天會更靈敏但噪音更大。"
  },
  btc_nupl: {
    def: "NUPL（Net Unrealized Profit/Loss，未實現淨盈虧）把 MVRV 換算成更直觀的「市場整體浮盈占比」。它回答的是：當前市值里，有多少比例是大家的賬面利潤？這是把握市場情緒週期最經典的鏈上刻度之一，常用來劃分投降、希望、樂觀、信念、狂熱五個階段。",
    calc: "NUPL = (市值 − 實現市值) ÷ 市值 = 1 − 1/MVRV。實現市值（realized cap）的計算方式是：每枚幣按其最後一次在鏈上移動時的價格計價後加總，因此它近似代表「全網持倉成本」。本站點從 CoinMetrics 的 CapMrktCurUSD 與 CapMVRVCur 反推實現市值（實現市值 = 市值 ÷ MVRV），再算 NUPL。",
    read: "<0 全網處於浮虧，是投降區，歷史上多次對應大底；0–25% 希望/恐懼區；25–50% 樂觀區；50–75% 信念區；>75% 狂熱區，2013、2017、2021 的頂部分別出現在此區間。",
    caveat: "實現市值有兩個已知缺陷：一是丟失幣（永久遺失的私鑰）仍按最後移動價計入，會系統性抬高成本基礎；二是交易所內部劃轉、托管方合併地址會造成虛假的「移動」，重定價整批幣。因此 NUPL 的絕對水準會隨時間漂移，跨週期比較更可靠的是 MVRV Z-Score。另外它在減半後往往整體下移，不能機械套用歷史閾值。"
  },
  btc_mvrv_z: {
    def: "MVRV Z-Score 是 MVRV 的標準化版本，由社區在 MVRV 基礎上改造而來，目的是讓不同週期的讀數可比。MVRV 本身隨牛熊週期整體抬升，2013 年的 MVRV 3.5 與 2021 年的 3.5 含義完全不同；Z-Score 通過除以市值自身的波動解決了這個問題。",
    calc: "Z = (市值 − 實現市值) ÷ 市值的 365 日滾動標準差。實現市值同上（按每枚幣最後移動價計價）。本站點用 CoinMetrics 的市值與 MVRV 反推實現市值，再對市值做 365 日滾動標準差。",
    read: ">7 是經典的頂部警戒線，2013 年 12 月、2017 年 12 月、2021 年 11 月前後都觸及或超過；<0 意味著市值已跌破全網成本，是熊市底部的典型特徵，2015 年、2018 年末、2020 年 3 月、2022 年 12 月均在此區間。中間區域（1–4）沒有方向含義。",
    caveat: "第一，它需要 365 日滾動標準差，所以序列開頭有一年空白。第二，標準差用滾動窗口計算，在市值快速膨脹階段分母會同步變大，可能低估極端讀數——這也是為什麼 2021 年頂部並未衝到 2013 年那樣的高度。第三，它標記的是「區域」而非「時點」，歷史上從首次觸及 7 到真正見頂可能相差數週甚至數月，用它做即時交易會被反復打臉。第四，實現市值的地址聚類問題會隨時間累積誤差。"
  },
  btc_puell: {
    def: "Puell Multiple 由 David Puell 提出，從礦工收入的角度衡量週期位置。邏輯是：礦工是比特幣唯一的結構性賣方，他們的收入壓力決定了持續的拋壓大小。當礦工收入遠高於常態，說明幣價高到讓挖礦異常賺錢，會刺激算力擴張與拋售；反之礦工被擠壓到關機價附近時，往往接近底部。",
    calc: "Puell = 當日新發行幣的美元價值 ÷ 其 365 日移動平均。本站點直接用 CoinMetrics 的 IssTotUSD 計算。分子是新幣數量 × 當日價格，所以它同時受價格與區塊補貼兩個因素影響。",
    read: ">4 礦工收入過熱，歷史上常出現在週期頂部附近；<0.5 礦工收入被嚴重壓縮，歷史上多對應底部區域。0.5–2 是常態區間。",
    caveat: "最重要的陷阱是減半：每四年區塊補貼減半，會讓分子台階式砍半，指標整體下移一個台階，如果不結合減半時間看，會誤判為「礦工長期承壓」。第二，它沒考慮電費與算力成本的變化，同樣的收入在不同成本結構下含義不同。第三，礦工還可以通過融資與套保延後拋售，指標的領先性在近幾個週期有所減弱。"
  },
  btc_ex_reserve: {
    def: "交易所餘額是主流交易所地址持有的比特幣總量。它反映的是「隨時可以賣出的幣有多少」——留在交易所的幣通常是為了交易，提到自托管的幣通常是為了長期持有，因此餘額變化被視為籌碼性質的遷移。",
    calc: "由鏈上分析機構對已知交易所地址聚類後加總其 UTXO。本站點使用 CoinMetrics 的 SplyExNtv（交易所持有量，單位為枚）。",
    read: "餘額持續下降 = 幣被提走進入自托管，是囤積訊號，歷史上與中期上漲相關性較好；餘額持續上升 = 籌碼回流交易所，潛在拋壓增大。看趨勢而不是看絕對水準，因為不同交易所的地址識別覆蓋率會變化。",
    caveat: "第一，地址聚類不完整：新交易所、新托管方可能未被識別，會造成餘額「憑空下降」的假象。第二，2020 年後的機構托管（如 ETF 托管方）把幣從交易所轉走，會讓餘額長期下降，這不一定是零售囤積。第三，ETF 興起後大量幣在 TradFi 托管體系內流轉，鏈上「交易所餘額」的語義已經弱化。第四，指標序列會因機構重新標注而出現跳躍式修正。"
  },
  btc_ex_netflow: {
    def: "交易所淨流量衡量一段時間內流入與流出交易所的幣量之差。它是交易所餘額的「變化率版本」，反應更快：把幣轉入交易所通常意味著準備賣出，提走則相反。",
    calc: "本站點用 CoinMetrics 的 FlowInExNtv（流入交易所）與 FlowOutExNtv（流出交易所），按日計算 流出 − 流入，再取 30 日滾動累計。正數 = 淨流出（幣在離場）。",
    read: "30 日淨流出持續擴大，說明籌碼在離開交易場所，偏多；淨流入持續放大，說明準備賣出的幣在堆積，偏空。",
    caveat: "單日資料噪音極大，一家交易所的內部冷熱錢包整理就能造成上萬枚的假訊號，必須看 30 日累計。其次，與餘額指標共享同樣的地址聚類缺陷和 ETF 托管問題。第三，交易所之間的劃轉會被同時計為流出與流入，理論上淨額抵消，但時間差會造成短期失真。第四，穩定幣與衍生品普及後，很多買賣不再需要搬運 BTC，淨流量的資訊含量在下降。"
  },
  btc_adr_act: {
    def: "活躍地址數統計一段時間內有交易發生的唯一地址數量，是鏈上使用度最基礎的口徑。它常被當作「網路採用度」的代理：用的人多，地址就多。",
    calc: "CoinMetrics 的 AdrActCnt 統計當日作為發送方或接收方出現的唯一地址數。本站點計算其相對 30 日前的變化百分比，以消除長期趨勢並突出邊際變化。",
    read: "30 日變化持續為正說明鏈上活動擴張，往往伴隨資金流入與情緒回暖；持續為負說明網路使用萎縮，常見於熊市中段。用百分比變化而非絕對數值，因為地址數本身有長期增長趨勢。",
    caveat: "第一，它統計地址而非人或幣量：一個人可以持有成百上千個地址，交易所的批量分發會瞬間放大活躍地址數。第二，2023 年後的銘文/符文類應用會產生海量小額地址，把「採用度」訊號污染成「鏈上刷寫」訊號，這也是近期讀數波動加劇的原因。第三，閃電網路等二層交易不體現在主網地址上，會低估真實使用度。第四，短期變化對市場事件高度敏感，不宜單獨用於判斷週期位置。"
  },
  btc_mayer: {
    def: "Mayer Multiple 由 Trace Mayer 提出，是最簡潔的比特幣位置指標：當前價格相對 200 日均價有多貴。它把「趨勢」和「估值」壓縮成一個數字，因為規則極簡，常被用作其他複雜指標的基準對照。",
    calc: "Mayer = 現價 ÷ 200 日簡單移動平均線。本站點用 Binance 的 BTCUSDT 日線計算，因此序列從 2017-08 + 200 個交易日起。",
    read: "<0.8 歷史上多為低估區；0.8–2.4 是常態區間（大部分時間落在其中）；>2.4 明顯過熱。最簡單的用法是在 0.8 以下分批買入、2.4 以上分批減倉。",
    caveat: "第一，它完全沒有時間維度：在一個持續數年的牛市里，價格可以長期在 200 日線上方 50%，指標會一直顯示「過熱」而市場繼續上漲——用單閾值交易會過早離場。第二，200 日均線本身滯後，在快速反轉時指標會給出相反方向的讀數。第三，它不含波動率資訊，同樣的 2.0 在低波動期與高波動期含義不同。第四，本站點資料起點為 2017 年，無法復現 2013–2015 的極值。"
  },
  btc_ssr: {
    def: "SSR（Stablecoin Supply Ratio，穩定幣供應比）由 Willy Woo 等提出，衡量的是「場內的美元購買力還夠不夠托住比特幣」。分子是比特幣市值，分母是穩定幣總量——分母代表隨時可以換成 BTC 的現金規模。",
    calc: "SSR = 比特幣總市值 ÷ 全部穩定幣流通量。本站點用 CoinMetrics 的 CapMrktCurUSD 作分子，DefiLlama 的 stablecoincharts/all 作分母。",
    read: "SSR 走低說明穩定幣相對充裕、單位穩定幣對應的 BTC 市值變小，買盤潛力大，歷史上多出現在底部區域（如 2020 年 3 月後）；SSR 走高說明購買力被稀釋，同樣的資金推不動更高的市值，上漲容易乏力。",
    caveat: "第一，穩定幣總量本身在長期擴張，SSR 有緩慢下移的長期趨勢，不能把 2018 年的絕對水準直接套用到今天。第二，穩定幣供應包含大量用於衍生品保證金與跨所搬磚的存量，並不都會流入 BTC。第三，USDT/USDC 的監管變化（如某地區限制）會讓分母跳變，造成指標斷崖。第四，它假設穩定幣是唯一的美元入口，忽略了 ETF、現貨通道等法幣直入路徑，近年這些路徑的重要性明顯上升。"
  }
});

Object.assign(window.I18N_DEEP.en, {
  btc_ahr999: {
    def: "Ahr999 is the most widely circulated bitcoin DCA timing gauge in the Chinese community, published by the Weibo user ahr999 in 2019. It answers a practical question: at this price, is it still worth keeping up a regular buy? It carries no institutional endorsement, but the rule is public and reproducible, which is why it became a common long-horizon reference.",
    calc: "ahr999 = (price / 200-day DCA average) x (price / exponential growth valuation). The first term is cheapness against recent cost; the second uses 10^(5.84 x log10(D) - 17.01), where D is days since the genesis block (2009-01-03) - a long-run value curve fitted by the author. Multiplying the two means the reading is only very low when price is cheap against both recent cost and the long-run curve. This site computes the 200-day average from Binance BTCUSDT dailies.",
    read: "Below 0.45 is the bargain zone (clustered historically in 2015, late 2018, March 2020 and late 2022); 0.45-1.2 accumulation; 1.2-5 wait; above 5 sell. It is a two-dimensional cheapness measure, not a directional signal.",
    caveat: "It is a pure price gauge with no on-chain or fundamental input, so it cannot tell a healthy dip from a broken thesis. The growth curve was fitted on past data and drifts above realised price over time, so bargain readings become rarer later - that is the curve rising, not the indicator failing. Our history starts 2017-08 on Binance, so earlier extremes cannot be reproduced. It is a DCA scale; using single readings to time trades is severe overfitting."
  },
  btc_sth_profit: {
    def: "Short-term holder supply in profit measures what share of the coins that changed hands recently - the industry convention is 155 days - is currently worth more than the owner paid. It describes the P&L state of the newest money, which is more skittish than the holder base as a whole and therefore sharper at marking short-term tops and bottoms.",
    calc: "The true figure needs UTXO age bands: bucket each unspent output by when it last moved, then compare with the price at that moment. That data is sold by Glassnode and Coin Metrics and is not free. This site approximates it by taking the last 155 daily closes and counting the share below the current close - equivalent to assuming recent turnover is evenly spread through time.",
    read: "Above 90% means almost all short-term holders sit on gains and any pullback triggers profit-taking, a fragile top structure. Below 10% means the newest money is deeply underwater and panic has been flushed, historically near bottoms. The middle of the range carries little information and should not be used for direction.",
    caveat: "This is a proxy, not on-chain data. It ignores the distribution of turnover (a day with huge volume counts the same as a quiet one), ignores custodial and internal exchange transfers, and cannot tell whether one coin changed hands several times inside the window. Real STH readings can differ by 10-20 points in extreme moves. It is also sensitive to the 155-day choice: 90 days is more responsive but far noisier."
  },
  btc_nupl: {
    def: "NUPL (net unrealised profit/loss) restates MVRV as the share of market cap that is paper profit. It answers: how much of today's valuation is the market's unrealised gain? It is one of the classic on-chain scales for the sentiment cycle, commonly used to split capitulation, hope, optimism, belief and euphoria.",
    calc: "NUPL = (market cap - realised cap) / market cap = 1 - 1/MVRV. Realised cap prices every coin at the value when it last moved on-chain, approximating the network's aggregate cost basis. This site derives realised cap from CoinMetrics CapMrktCurUSD and CapMVRVCur (realised cap = market cap / MVRV).",
    read: "Below 0 means the network as a whole is underwater and historically marks capitulation and major bottoms; 0-25% hope and fear; 25-50% optimism; 50-75% belief; above 75% euphoria, where the 2013, 2017 and 2021 tops all sat.",
    caveat: "Realised cap has two known flaws: lost coins still count at their last moved price, biasing the cost basis upward, and internal exchange or custodian transfers create phantom 'moves' that reprice whole batches. NUPL's absolute level therefore drifts over time, which is why MVRV Z-Score is more reliable across cycles. It also tends to sit lower after halvings, so historical thresholds should not be applied mechanically."
  },
  btc_mvrv_z: {
    def: "MVRV Z-Score is the standardised form of MVRV, built by the community so readings from different cycles can be compared. Plain MVRV drifts upward with each cycle - a 3.5 in 2013 and a 3.5 in 2021 mean very different things - and dividing by market cap's own volatility removes that drift.",
    calc: "Z = (market cap - realised cap) / 365-day rolling standard deviation of market cap. Realised cap is as above; this site derives it from CoinMetrics market cap and MVRV, then takes a 365-day rolling sigma of market cap.",
    read: "Above 7 is the classic top warning and was reached or exceeded around December 2013, December 2017 and November 2021. Below 0 means cap has fallen beneath the network's aggregate cost, typical of bear bottoms: 2015, late 2018, March 2020 and December 2022 all sat there. The middle range (1-4) says nothing about direction.",
    caveat: "It needs a 365-day sigma, so the first year of the series is blank. The rolling denominator inflates alongside market cap during rapid expansion, which can understate extremes - one reason the 2021 top did not reach 2013's height. It marks zones, not moments: first touching 7 and the actual top have historically been weeks or months apart, so trading it tick-by-tick is punished. Address clustering error in realised cap also accumulates over time."
  },
  btc_puell: {
    def: "The Puell Multiple, from David Puell, reads the cycle through miner revenue. Miners are bitcoin's only structural sellers, so the pressure on them governs persistent sell flow. When mining is unusually profitable, hash rate expands and selling rises; when miners are squeezed toward shutdown prices, bottoms are often near.",
    calc: "Puell = USD value of newly issued coins / its own 365-day moving average. This site uses CoinMetrics IssTotUSD directly. The numerator is new coins times price, so it moves with both price and the block subsidy.",
    read: "Above 4 means miner revenue is overheated and has often appeared near cycle tops; below 0.5 means miners are squeezed and has often appeared near bottoms. 0.5-2 is the normal range.",
    caveat: "The dominant trap is the halving: the block subsidy is cut in half roughly every four years, dropping the numerator by a step and shifting the whole series down. Without anchoring to halving dates you will read a permanent state of miner stress. It also ignores changes in power and hardware cost, so the same revenue means different things under different cost structures. Miners can also defer selling via financing and hedging, which has weakened the indicator's lead time in recent cycles."
  },
  btc_ex_reserve: {
    def: "Exchange balance is the total bitcoin held at known exchange addresses. It proxies how much supply is immediately sellable: coins left on a venue are usually there to trade, coins withdrawn to self-custody are usually there to hold, so the balance tracks the migration of coins between those two states.",
    calc: "On-chain analysts cluster known exchange addresses and sum their UTXOs. This site uses CoinMetrics SplyExNtv, denominated in whole coins.",
    read: "Falling balances mean coins are moving into self-custody, an accumulation signal that has correlated reasonably well with medium-term strength. Rising balances mean supply is returning to venues and potential sell pressure builds. Read the trend rather than the level, because address coverage changes over time.",
    caveat: "Clustering is incomplete: newly identified venues or custodians make balances appear to fall for free. Institutional custody after 2020 - including ETF custodians - moves coins off exchanges permanently, which is not retail accumulation. With ETFs, large volumes now circulate inside traditional custody, so the meaning of on-chain 'exchange balance' has weakened. Series can also jump when providers re-label address clusters."
  },
  btc_ex_netflow: {
    def: "Exchange net flow measures the difference between coins entering and leaving exchanges over a window. It is the rate-of-change version of exchange balance and reacts faster: deposits usually precede selling, withdrawals the opposite.",
    calc: "This site uses CoinMetrics FlowInExNtv and FlowOutExNtv, computing outflow minus inflow per day, then summing over a rolling 30 days. Positive means net outflow, i.e. coins leaving venues.",
    read: "A widening 30-day net outflow means supply is leaving trading venues, which is constructive; a widening net inflow means coins ready to be sold are piling up, which is a warning.",
    caveat: "Daily figures are extremely noisy - a single venue rebalancing hot and cold wallets can fake tens of thousands of coins - so only the 30-day sum is meaningful. It shares the exchange-balance flaws around address clustering and ETF custody. Transfers between exchanges count as both outflow and inflow and net out in theory, but timing differences distort short windows. As stablecoin and derivatives venues grew, much trading no longer requires moving BTC at all, thinning the signal."
  },
  btc_adr_act: {
    def: "Active addresses counts unique addresses that saw activity in a window - the most basic gauge of on-chain usage, commonly used as a proxy for network adoption: more users, more addresses.",
    calc: "CoinMetrics AdrActCnt counts unique addresses appearing as sender or receiver on a given day. This site shows the change versus 30 days earlier, which removes the long-run growth trend and highlights the margin.",
    read: "Sustained positive 30-day change means on-chain activity is expanding, usually alongside inflows and improving sentiment; sustained negative means usage is contracting, typical of mid-bear markets. Percent change is used because the raw count has a strong secular uptrend.",
    caveat: "It counts addresses, not people or value: one user can control hundreds of addresses and exchange batch payouts inflate the count instantly. Inscription-style applications from 2023 onward generate huge numbers of tiny addresses, turning an adoption signal into a chain-spam signal, which is why recent readings are noisier. Layer-2 activity does not appear in mainnet addresses and understates real usage. Short-term moves are highly event-driven and should not be used alone to place the cycle."
  },
  btc_mayer: {
    def: "The Mayer Multiple, from Trace Mayer, is the simplest bitcoin position gauge: how expensive is price against its 200-day average. It compresses trend and valuation into one number, and because the rule is trivial it is often used as the baseline that more elaborate indicators are measured against.",
    calc: "Mayer = price / 200-day simple moving average. This site computes it from Binance BTCUSDT dailies, so the series begins 200 sessions after 2017-08.",
    read: "Below 0.8 has historically been undervalued; 0.8-2.4 is the normal band where most time is spent; above 2.4 is stretched. The plainest use is scaling in below 0.8 and scaling out above 2.4.",
    caveat: "It has no time dimension: in a multi-year bull market price can sit 50% above its 200-day average for long stretches, so the gauge reads 'overheated' while the market keeps rising, and a fixed threshold exits far too early. The 200-day average lags, so the reading points the wrong way right after sharp reversals. It carries no volatility information, so a 2.0 in a quiet tape differs from a 2.0 in a volatile one. Our data starts in 2017, so the 2013-2015 extremes are not reproduced."
  },
  btc_ssr: {
    def: "The Stablecoin Supply Ratio, popularised by Willy Woo and others, asks whether the dollars on the sidelines are still enough to support bitcoin's price. The numerator is bitcoin's market cap, the denominator the total stablecoin float - the cash that can be converted into BTC at any moment.",
    calc: "SSR = bitcoin market cap / total stablecoin supply. This site uses CoinMetrics CapMrktCurUSD over DefiLlama's stablecoincharts/all series.",
    read: "A falling SSR means stablecoins are relatively abundant and each dollar of stablecoin backs less bitcoin value, so buying power is large - historically a bottom-area signature, as after March 2020. A rising SSR means that purchasing power is diluted and the same flow moves price less, so rallies tend to stall.",
    caveat: "Stablecoin float grows secularly, so SSR drifts down over time and 2018's absolute levels cannot be applied today. Much of that float is derivatives margin or cross-exchange working capital, not money destined for BTC. Regulatory action against a specific issuer can make the denominator jump and the ratio cliff. Finally it assumes stablecoins are the only dollar on-ramp, ignoring ETFs and direct fiat channels, whose share has risen materially."
  }
});
