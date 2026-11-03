/* Deep entries — part 5: crypto. */
window.I18N_DEEP = window.I18N_DEEP || { zh: {}, en: {} };

Object.assign(window.I18N_DEEP.zh, {
  btc: {
    def: "比特币对美元的日收盘价，2009 年由化名中本聪发布，是第一个去中心化的数字货币，也是加密市场的定价基准与「储备资产」。",
    calc: "取 Binance BTCUSDT 现货日线收盘价。总量上限 2100 万枚，约每四年「减半」一次，新增供给的增速随时间递减。",
    read: "它是加密市场的「大盘股」：流动性宽松时领涨、收紧时领跌。与纳指的相关性在危机时会突然升高，因此不能当作分散化工具。",
    caveat: "7×24 交易、无涨跌停、无现金流，估值缺乏传统锚；交易所储备与托管风险、监管变化会造成非基本面冲击。",
  },
  eth: {
    def: "以太坊对美元的日收盘价，市值第二的加密资产，也是智能合约与链上应用（DeFi、NFT、稳定币）的主要结算层。",
    calc: "取 ETH-USD 日收盘价。以太坊采用权益证明（2022 年合并后），发行率大幅下降，并引入 EIP-1559 燃烧机制。",
    read: "它是链上活动的代理：DeFi 与 NFT 活跃时 ETH 通常跑赢 BTC。看 ETH/BTC 比值比单看 ETH 更有信息量。",
    caveat: "Gas 费与 Layer2 分流会影响主链价值捕获；质押与解锁节奏、监管对证券属性的认定都是额外风险。",
  },
  eth_btc: {
    def: "以太坊价格除以比特币价格（×1000 便于阅读），衡量加密内部的风格轮动：资金在「价值存储」与「应用平台」之间的偏好。",
    calc: "比值 = ETH ÷ BTC × 1000，日频。",
    read: "上行 = 资金转向风险更高的应用层，通常伴随山寨季；下行 = 避险回流 BTC。可理解为「加密版的纳指/标普比值」。",
    caveat: "比值受两端各自叙事驱动（如 ETH 升级、BTC ETF 资金流），并非纯粹的「风险偏好」信号。",
  },
  btc_funding: {
    def: "BTC 永续合约资金费率，多头与空头之间每 8 小时结算一次的支付，是衡量杠杆多空拥挤度最直接的指标。",
    calc: "取 Binance BTCUSDT 永续资金费率，按每日 3 次累加后 × 365 折算为年化百分比。正数表示多头付费给空头。",
    read: "年化 >20% 说明多头拥挤、杠杆过热，历史上常对应阶段顶部；持续为负说明空头拥挤，往往是底部特征。",
    caveat: "资金费率由交易所规则与基差共同决定，极端行情下会被强制调整；它只反映永续合约，不含交割合约与现货杠杆。",
  },
  stable_supply: {
    def: "全部稳定币的流通总量，即所有锚定美元的代币（USDT、USDC、DAI 等）市值之和，相当于加密市场内部的「现金」规模。",
    calc: "来自 DefiLlama，按各稳定币的流通量折算为美元后加总，日频。",
    read: "供应扩张 = 新资金入场，是风险偏好的领先指标；持续收缩说明资金在撤离。它是判断「场外资金是否在进场」最直接的链上指标之一。",
    caveat: "稳定币增发可能是为机构结算或套利准备，未必立即买入风险资产；算法稳定币的「供应」在脱锚时会失真。",
  },
  usdt_supply: {
    def: "Tether（USDT）的流通总量，是加密市场最大的美元替代品，也是场外资金进入加密的主要通道。",
    calc: "来自 DefiLlama 的 USDT 流通量（按链汇总），日频，单位十亿美元。",
    read: "USDT 扩张通常伴随资金入场；但它在稳定币中的占比上升，往往意味着资金在「避险」而非买入风险资产，需与总供应一起看。",
    caveat: "Tether 的储备透明度长期受质疑；增发不等于买入，且跨链迁移会造成统计口径波动。",
  },
  btc_dominance: {
    def: "BTC 市值占比（BTC.D），比特币市值占全部加密货币总市值的比例，衡量资金在「比特币」与「其他币」之间的分配。",
    calc: "BTC 市值 ÷ 全市场总市值 × 100%，数据来自 CoinMarketCap 的每日全球指标。",
    read: "占比上升通常意味着资金向 BTC 集中、风险偏好收缩（「比特币季」）；占比快速下降往往是山寨季启动的信号。它是加密内部的「避险/冒险」开关。",
    caveat: "分母包含大量低流动性小币，其市值虚高会压低 BTC.D；稳定币计入分母也会扭曲读数。",
  },
  usdt_dominance: {
    def: "USDT 市值占比（USDT.D），Tether 流通量占全部加密货币总市值的比例，衡量有多少资金「停在稳定币里」观望或避险。",
    calc: "USDT 流通量（美元）÷ 全市场总市值 × 100%，日频。",
    read: "USDT.D 上升 = 资金撤离风险资产、停在稳定币里，通常对应 BTC 与山寨币承压；下降 = 资金重新流入风险资产，是风险偏好回升的信号。",
    caveat: "USDT.D 与 BTC.D 常被并列使用，但两者分母相同、分子不同；稳定币供应变化与价格变化都会影响读数。",
  },
  crypto_mcap: {
    def: "全部加密货币的总市值，是判断加密周期位置最粗的尺子，也用于计算各种「占比」类指标。",
    calc: "CoinMarketCap 统计的所有加密货币市值之和，日频，单位万亿美元。",
    read: "总市值同时受价格与新增供给（新币发行）影响，单看增速容易高估牛市强度。它与全球流动性、BTC 减半周期有一定同步性。",
    caveat: "小币市值虚高、重复计算（包装资产）与数据源差异会高估总量；它不是可投资的「指数」。",
  },
  crypto_fng: {
    def: "加密恐惧与贪婪指数，由 alternative.me 编制的 0–100 情绪指数，综合波动率、动量、社交热度、主导率等 6 个因子。",
    calc: "各因子标准化后加权平均，0 = 极度恐慌，100 = 极度贪婪，日频。",
    read: "低于 20 为极度恐慌（历史上常是买点）、高于 80 为极度贪婪（常是卖点）。它是反向指标，不是趋势指标。",
    caveat: "因子权重不透明、社交数据易被操纵；在单边行情中会长期钝化在两端，不能单独作为交易依据。",
  },
  alt_season: {
    def: "山寨季指数，衡量过去 90 天里主流山寨币跑赢比特币的比例，是判断资金是否从 BTC 外溢到高风险资产的核心指标。",
    calc: "取 20 个高流动性山寨币（ETH、SOL、BNB、XRP、DOGE 等），计算各自 90 日收益并与 BTC 比较，统计跑赢比例 × 100。",
    read: "≥75 为「山寨季」：资金外溢、风险偏好高涨；≤25 为「比特币季」：资金集中在 BTC、山寨币失血。它是加密风险偏好的温度计。",
    caveat: "样本仅 20 个币，与官方「前 50 币」口径不同；小币流动性差，暴涨暴跌会放大读数。",
  },
  btc_vol: {
    def: "比特币 30 日已实现波动率，用过去 30 天日收益率的标准差年化，衡量比特币实际发生的价格波动。",
    calc: "最近 30 个交易日对数收益率的标准差 × √365（加密 7×24 交易，年化因子为 365 而非 252）。",
    read: "高于 60% 属于高波动环境。波动率与价格同涨往往意味着投机过热；波动率骤降后通常会有方向选择。",
    caveat: "已实现波动率是事后指标，无法预测；极端行情下 30 日窗口会滞后于实际转折。",
  },
  btc_ndx_corr: {
    def: "比特币与纳斯达克 100 的 60 日滚动相关系数，衡量加密资产与科技股的同向程度，反映它被当作「风险资产」还是「独立资产」。",
    calc: "对 BTC 与 NDX 的日收益率取 60 个交易日窗口，计算皮尔逊相关系数，范围 −1 到 1。",
    read: "高于 0.6 说明加密已完全被当作风险资产交易，「分散化」失效；接近 0 或为负时才具备对冲价值。",
    caveat: "相关性不稳定，危机时会突然升高（相关性趋同）；60 日窗口对结构性变化反应较慢。",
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
    def: "Ahr999 是中国社区流传最广的比特币定投择时指标，由微博用户 ahr999 于 2019 年提出。它想回答一个很实际的问题：现在这个价格，还值不值得继续定投？指标名字就是作者 ID，没有官方机构背书，但因为规则公开、可复现，被广泛用作长期定投的参考刻度。",
    calc: "ahr999 = (现价 ÷ 200 日定投均价) × (现价 ÷ 指数增长估值)。第一项是价格相对近一年平均成本的便宜程度；第二项的指数增长估值 = 10^(5.84 × lg(D) − 17.01)，D 为比特币创世区块（2009-01-03）至今的天数，这是一条作者拟合出的长期价值曲线。两项相乘，意味着只有「既比近期成本便宜、又比长期增长曲线便宜」时读数才会很低。本站点用 Binance 的 BTCUSDT 日线计算 200 日均价。",
    read: "<0.45 抄底区（历史上集中出现在 2015、2018 年末、2020 年 3 月、2022 年底）；0.45–1.2 定投区；1.2–5 观望区；>5 卖出区。它本质是「双维度便宜度」：既要低于近期成本，也要低于长期增长曲线。",
    caveat: "第一，它是纯价格指标，不含任何链上或基本面信息，所以无法识别「基本面变了」的下跌。第二，指数增长曲线是历史拟合，随着时间推移会越来越高于实际价格，意味着同样的读数在后期更难达到——也就是说后期抄底区会越来越罕见，这不是失效，而是曲线本身在抬升。第三，我们只有 2017-08 之后的 Binance 数据，更早的极值区间无法复现。第四，它是定投刻度而非交易信号，用单个读数做择时会严重过拟合。"
  },
  btc_sth_profit: {
    def: "短期持有者盈利占比衡量的是：最近买入比特币的那批人（业内通常定义为过去 155 天内换手过的币），现在有多少比例处于浮盈。它刻画的是「新钱的盈亏状态」，与刻画「全部持币者」的指标互补——新钱更敏感、更容易在回撤时恐慌抛售，因此这个指标对短期顶部和底部的提示更尖锐。",
    calc: "真实口径需要 UTXO 年龄带数据：把每笔未花费输出按最后一次移动的时间归入长期/短期持有者，再与其移动时的价格比较。这类数据由 Glassnode、Coin Metrics 付费提供，免费条件下拿不到。本站点用的是近似：取过去 155 个交易日收盘价，统计其中低于当日收盘价的比例，等价于「假设近期换手的币在时间上均匀分布」下的浮盈比例。",
    read: ">90% 说明短期筹码几乎全部浮盈，任何回撤都会触发获利了结，是典型的顶部脆弱结构；<10% 说明短期筹码普遍深套，恐慌盘已经打出，历史上这类读数多出现在阶段性底部附近。中间区域信息量很小，不要用它判断方向。",
    caveat: "这是近似值，不是真实链上数据。它忽略了换手量的分布（某天巨量换手与微量换手权重相同）、忽略了链下托管与交易所内部划转，也无法区分同一枚币在 155 天内被多次转手。真实 STH 指标在极端行情中可能与之偏离 10–20 个百分点。此外它对参数 155 天敏感：改成 90 天会更灵敏但噪音更大。"
  },
  btc_nupl: {
    def: "NUPL（Net Unrealized Profit/Loss，未实现净盈亏）把 MVRV 换算成更直观的「市场整体浮盈占比」。它回答的是：当前市值里，有多少比例是大家的账面利润？这是把握市场情绪周期最经典的链上刻度之一，常用来划分投降、希望、乐观、信念、狂热五个阶段。",
    calc: "NUPL = (市值 − 实现市值) ÷ 市值 = 1 − 1/MVRV。实现市值（realized cap）的计算方式是：每枚币按其最后一次在链上移动时的价格计价后加总，因此它近似代表「全网持仓成本」。本站点从 CoinMetrics 的 CapMrktCurUSD 与 CapMVRVCur 反推实现市值（实现市值 = 市值 ÷ MVRV），再算 NUPL。",
    read: "<0 全网处于浮亏，是投降区，历史上多次对应大底；0–25% 希望/恐惧区；25–50% 乐观区；50–75% 信念区；>75% 狂热区，2013、2017、2021 的顶部分别出现在此区间。",
    caveat: "实现市值有两个已知缺陷：一是丢失币（永久遗失的私钥）仍按最后移动价计入，会系统性抬高成本基础；二是交易所内部划转、托管方合并地址会造成虚假的「移动」，重定价整批币。因此 NUPL 的绝对水平会随时间漂移，跨周期比较更可靠的是 MVRV Z-Score。另外它在减半后往往整体下移，不能机械套用历史阈值。"
  },
  btc_mvrv_z: {
    def: "MVRV Z-Score 是 MVRV 的标准化版本，由社区在 MVRV 基础上改造而来，目的是让不同周期的读数可比。MVRV 本身随牛熊周期整体抬升，2013 年的 MVRV 3.5 与 2021 年的 3.5 含义完全不同；Z-Score 通过除以市值自身的波动解决了这个问题。",
    calc: "Z = (市值 − 实现市值) ÷ 市值的 365 日滚动标准差。实现市值同上（按每枚币最后移动价计价）。本站点用 CoinMetrics 的市值与 MVRV 反推实现市值，再对市值做 365 日滚动标准差。",
    read: ">7 是经典的顶部警戒线，2013 年 12 月、2017 年 12 月、2021 年 11 月前后都触及或超过；<0 意味着市值已跌破全网成本，是熊市底部的典型特征，2015 年、2018 年末、2020 年 3 月、2022 年 12 月均在此区间。中间区域（1–4）没有方向含义。",
    caveat: "第一，它需要 365 日滚动标准差，所以序列开头有一年空白。第二，标准差用滚动窗口计算，在市值快速膨胀阶段分母会同步变大，可能低估极端读数——这也是为什么 2021 年顶部并未冲到 2013 年那样的高度。第三，它标记的是「区域」而非「时点」，历史上从首次触及 7 到真正见顶可能相差数周甚至数月，用它做即时交易会被反复打脸。第四，实现市值的地址聚类问题会随时间累积误差。"
  },
  btc_puell: {
    def: "Puell Multiple 由 David Puell 提出，从矿工收入的角度衡量周期位置。逻辑是：矿工是比特币唯一的结构性卖方，他们的收入压力决定了持续的抛压大小。当矿工收入远高于常态，说明币价高到让挖矿异常赚钱，会刺激算力扩张与抛售；反之矿工被挤压到关机价附近时，往往接近底部。",
    calc: "Puell = 当日新发行币的美元价值 ÷ 其 365 日移动平均。本站点直接用 CoinMetrics 的 IssTotUSD 计算。分子是新币数量 × 当日价格，所以它同时受价格与区块补贴两个因素影响。",
    read: ">4 矿工收入过热，历史上常出现在周期顶部附近；<0.5 矿工收入被严重压缩，历史上多对应底部区域。0.5–2 是常态区间。",
    caveat: "最重要的陷阱是减半：每四年区块补贴减半，会让分子台阶式砍半，指标整体下移一个台阶，如果不结合减半时间看，会误判为「矿工长期承压」。第二，它没考虑电费与算力成本的变化，同样的收入在不同成本结构下含义不同。第三，矿工还可以通过融资与套保延后抛售，指标的领先性在近几个周期有所减弱。"
  },
  btc_ex_reserve: {
    def: "交易所余额是主流交易所地址持有的比特币总量。它反映的是「随时可以卖出的币有多少」——留在交易所的币通常是为了交易，提到自托管的币通常是为了长期持有，因此余额变化被视为筹码性质的迁移。",
    calc: "由链上分析机构对已知交易所地址聚类后加总其 UTXO。本站点使用 CoinMetrics 的 SplyExNtv（交易所持有量，单位为枚）。",
    read: "余额持续下降 = 币被提走进入自托管，是囤积信号，历史上与中期上涨相关性较好；余额持续上升 = 筹码回流交易所，潜在抛压增大。看趋势而不是看绝对水平，因为不同交易所的地址识别覆盖率会变化。",
    caveat: "第一，地址聚类不完整：新交易所、新托管方可能未被识别，会造成余额「凭空下降」的假象。第二，2020 年后的机构托管（如 ETF 托管方）把币从交易所转走，会让余额长期下降，这不一定是零售囤积。第三，ETF 兴起后大量币在 TradFi 托管体系内流转，链上「交易所余额」的语义已经弱化。第四，指标序列会因机构重新标注而出现跳跃式修正。"
  },
  btc_ex_netflow: {
    def: "交易所净流量衡量一段时间内流入与流出交易所的币量之差。它是交易所余额的「变化率版本」，反应更快：把币转入交易所通常意味着准备卖出，提走则相反。",
    calc: "本站点用 CoinMetrics 的 FlowInExNtv（流入交易所）与 FlowOutExNtv（流出交易所），按日计算 流出 − 流入，再取 30 日滚动累计。正数 = 净流出（币在离场）。",
    read: "30 日净流出持续扩大，说明筹码在离开交易场所，偏多；净流入持续放大，说明准备卖出的币在堆积，偏空。",
    caveat: "单日数据噪音极大，一家交易所的内部冷热钱包整理就能造成上万枚的假信号，必须看 30 日累计。其次，与余额指标共享同样的地址聚类缺陷和 ETF 托管问题。第三，交易所之间的划转会被同时计为流出与流入，理论上净额抵消，但时间差会造成短期失真。第四，稳定币与衍生品普及后，很多买卖不再需要搬运 BTC，净流量的信息含量在下降。"
  },
  btc_adr_act: {
    def: "活跃地址数统计一段时间内有交易发生的唯一地址数量，是链上使用度最基础的口径。它常被当作「网络采用度」的代理：用的人多，地址就多。",
    calc: "CoinMetrics 的 AdrActCnt 统计当日作为发送方或接收方出现的唯一地址数。本站点计算其相对 30 日前的变化百分比，以消除长期趋势并突出边际变化。",
    read: "30 日变化持续为正说明链上活动扩张，往往伴随资金流入与情绪回暖；持续为负说明网络使用萎缩，常见于熊市中段。用百分比变化而非绝对数值，因为地址数本身有长期增长趋势。",
    caveat: "第一，它统计地址而非人或币量：一个人可以持有成百上千个地址，交易所的批量分发会瞬间放大活跃地址数。第二，2023 年后的铭文/符文类应用会产生海量小额地址，把「采用度」信号污染成「链上刷写」信号，这也是近期读数波动加剧的原因。第三，闪电网络等二层交易不体现在主网地址上，会低估真实使用度。第四，短期变化对市场事件高度敏感，不宜单独用于判断周期位置。"
  },
  btc_mayer: {
    def: "Mayer Multiple 由 Trace Mayer 提出，是最简洁的比特币位置指标：当前价格相对 200 日均价有多贵。它把「趋势」和「估值」压缩成一个数字，因为规则极简，常被用作其他复杂指标的基准对照。",
    calc: "Mayer = 现价 ÷ 200 日简单移动平均线。本站点用 Binance 的 BTCUSDT 日线计算，因此序列从 2017-08 + 200 个交易日起。",
    read: "<0.8 历史上多为低估区；0.8–2.4 是常态区间（大部分时间落在其中）；>2.4 明显过热。最简单的用法是在 0.8 以下分批买入、2.4 以上分批减仓。",
    caveat: "第一，它完全没有时间维度：在一个持续数年的牛市里，价格可以长期在 200 日线上方 50%，指标会一直显示「过热」而市场继续上涨——用单阈值交易会过早离场。第二，200 日均线本身滞后，在快速反转时指标会给出相反方向的读数。第三，它不含波动率信息，同样的 2.0 在低波动期与高波动期含义不同。第四，本站点数据起点为 2017 年，无法复现 2013–2015 的极值。"
  },
  btc_ssr: {
    def: "SSR（Stablecoin Supply Ratio，稳定币供应比）由 Willy Woo 等提出，衡量的是「场内的美元购买力还够不够托住比特币」。分子是比特币市值，分母是稳定币总量——分母代表随时可以换成 BTC 的现金规模。",
    calc: "SSR = 比特币总市值 ÷ 全部稳定币流通量。本站点用 CoinMetrics 的 CapMrktCurUSD 作分子，DefiLlama 的 stablecoincharts/all 作分母。",
    read: "SSR 走低说明稳定币相对充裕、单位稳定币对应的 BTC 市值变小，买盘潜力大，历史上多出现在底部区域（如 2020 年 3 月后）；SSR 走高说明购买力被稀释，同样的资金推不动更高的市值，上涨容易乏力。",
    caveat: "第一，稳定币总量本身在长期扩张，SSR 有缓慢下移的长期趋势，不能把 2018 年的绝对水平直接套用到今天。第二，稳定币供应包含大量用于衍生品保证金与跨所搬砖的存量，并不都会流入 BTC。第三，USDT/USDC 的监管变化（如某地区限制）会让分母跳变，造成指标断崖。第四，它假设稳定币是唯一的美元入口，忽略了 ETF、现货通道等法币直入路径，近年这些路径的重要性明显上升。"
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
