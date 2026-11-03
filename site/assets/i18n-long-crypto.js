/* Long-form copy for the crypto indicators. */
window.I18N_LONG = window.I18N_LONG || { zh: {}, en: {} };
Object.assign(window.I18N_LONG.zh, {
  eth: { d: "以太坊对美元的日收盘价，市值第二的加密资产，也是链上活动的主要载体。",
    r: "它是链上活动的代理：DeFi 与 NFT 活跃时 ETH 通常跑赢 BTC。看 ETH/BTC 比值比单看 ETH 更有信息量。" },
  eth_btc: { d: "以太坊价格除以比特币价格，乘以 1000 便于阅读。",
    r: "加密内部的风格轮动：上行 = 资金转向风险更高的应用层，下行 = 避险回流 BTC。可以理解为「加密版的纳指/标普」。" },
  btc_funding: { d: "永续合约每 8 小时结算一次的资金费率，按 3×365 折算为年化。正数表示多头付费给空头。",
    r: ">20% 说明多头拥挤、杠杆过热，历史上常对应阶段顶部；持续为负说明空头拥挤，往往是底部特征。" },
  stable_supply: { d: "全部稳定币的流通总量（十亿美元），相当于加密市场里的「现金」规模。",
    r: "供应扩张 = 新资金入场，是风险偏好的领先指标；持续收缩说明资金在撤离。" },
  crypto_fng: { d: "由波动率、动量、社交热度、主导率等 6 个因子合成的 0–100 情绪指数。",
    r: "<20 极度恐慌（历史上常是买点）、>80 极度贪婪（常是卖点）。它是反向指标，不是趋势指标。" },
  btc_vol: { d: "比特币近 30 个交易日对数收益率的标准差，年化。",
    r: ">60% 属于高波动环境。波动率与价格同涨往往意味着投机过热；波动率骤降后通常会有方向选择。" },
  btc_ndx_corr: { d: "比特币与纳斯达克100 日收益率的 60 日滚动相关系数。",
    r: ">0.6 说明加密已完全被当作风险资产交易，「分散化」失效；接近 0 或为负时才具备对冲价值。" }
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
  usdt_supply: { d: "Tether（USDT）的流通总量，是加密市场最大的美元替代品。",
    r: "USDT 扩张通常伴随资金入场；但它在稳定币中的占比上升，往往意味着资金在「避险」而非买入风险资产。" },
  btc_dominance: { d: "比特币市值占全部加密货币总市值的比例（BTC.D）。",
    r: "占比上升通常意味着资金向 BTC 集中、风险偏好收缩；占比快速下降往往是山寨季启动的信号。" },
  usdt_dominance: { d: "USDT 市值占全部加密货币总市值的比例（USDT.D）：Tether 流通量 ÷ 全市场总市值。",
    r: "USDT.D 上升 = 资金停在稳定币里观望或避险，通常对应风险资产承压；下降 = 资金重新流入 BTC 与山寨币。" },
  crypto_mcap: { d: "全部加密货币的总市值（万亿美元）。",
    r: "总市值同时受价格与新增供给影响，单看增速容易高估牛市强度。" },
  alt_season: { d: "过去 90 天里，20 个主流山寨币中跑赢比特币的比例（0–100）。",
    r: "≥75 为「山寨季」：资金外溢到高风险资产；≤25 为「比特币季」：资金集中在 BTC。" }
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
  btc_ahr999: { d: "Ahr999 =（现价 ÷ 200 日定投均价）×（现价 ÷ 指数增长估值），后者为作者给出的长期价值曲线。",
    r: "<0.45 历史低位区；0.45–1.2 中性偏低；1.2–5 中性偏高；>5 历史高位区。" },
  btc_sth_profit: { d: "近 155 天内换手的币中处于浮盈的比例，用「过去 155 个收盘价低于现价的比例」近似。",
    r: ">90% 短期筹码普遍浮盈，获利了结压力大；<10% 普遍套牢，常是恐慌底部。" },
  btc_nupl: { d: "未实现净盈亏占市值的比例：(市值 − 实现市值) / 市值。",
    r: "<0 全网浮亏（投降区）；0–25% 恐惧/希望；25–50% 乐观；50–75% 信念；>75%  euphoria。" },
  btc_mvrv_z: { d: "市值相对实现市值的偏离，以市值 365 日波动为单位标准化。",
    r: ">7 多次标记顶部；<0 市值跌破全网成本，是熊市底部特征。" },
  btc_puell: { d: "当日矿工新币美元价值 ÷ 其 365 日均值。",
    r: ">4 矿工收入过热，常近顶部；<0.5 矿工承压，常近底部。减半会让它台阶式上移。" },
  btc_ex_reserve: { d: "主流交易所地址持有的比特币总量。",
    r: "余额下降 = 提币自托管，囤积信号；上升 = 筹码回流交易所，潜在抛压增大。" },
  btc_ex_netflow: { d: "30 日内流出交易所减流入交易所的 BTC 差额，正数 = 净流出。",
    r: "净流出扩大 = 筹码离场；净流入扩大 = 可随时卖出的币增加。只描述筹码位置，不判断方向。单日噪音大，只看 30 日累计。" },
  btc_adr_act: { d: "近 30 日活跃地址数相对 30 日前的变动百分比。",
    r: "持续走高说明链上活动扩张；长期走低说明使用萎缩。是数量而非价值口径。" },
  btc_mayer: { d: "比特币价格 ÷ 200 日移动均线。",
    r: "<0.8 多为低估区；0.8–2.4 常态；>2.4 过热。它不含时间维度，长牛中会长期显示过热。" },
  btc_ssr: { d: "比特币总市值 ÷ 全部稳定币流通量，衡量场内剩余美元购买力。",
    r: "SSR 走低 = 稳定币相对充裕，买盘潜力大；走高 = 购买力被稀释，上涨乏力。" }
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
