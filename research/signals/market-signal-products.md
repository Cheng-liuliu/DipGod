# 市面买卖信号产品深度调研：方法、标准、胜率、收益

- **来源**：外部公开资料（官网、监管文件、论文、第三方评测，2026-12-24 查阅）+ 本项目实测（1,861 只美股日线，2017-11 至 2026-10）
- **状态**：已评估
- **一句话结论**：没有找到任何一家同时公开「实盘、扣费、对比基准、全部信号」的胜率。常见价格指标在我们的数据上都没有显著的选股能力；
  证据相对好的是用了非价格数据的评分类产品；「回避弱股」有一些支持，但不一致。
- **与本项目实测的关系**：与 `edge-audit.md`「换个算法再算一遍价格没有用」一致；**待试**的是盈利预期修正和「回避」名单，指标类一律**排除**。

证据等级，下文通用：

| 等级 | 含义 |
|---|---|
| A | 真实资金的结果（基金净值），或学术 / 监管文件 |
| B | 事后可核对的实盘信号记录，但由厂商或评测者自己统计 |
| C | 回测或假设组合 |
| D | 只有营销说法，或查不到出处 |

---

## 一、五个主要发现

1. **胜率可以靠出场规则做出来。** 我们用随机买点测试：止盈 2%、止损 20%，胜率 91.6%，平均每笔亏 0.13%。只报胜率、不报盈亏比和基准的产品，等于没报。
2. **12 种常见指标的买点，没有一种显著跑赢同期股票平均。** 包括 Supertrend、UT Bot、WaveTrend（Market Cipher 的核心）、SMC、九转和 TradingView 官方评级。
3. **回测转实盘普遍缩水。** 最清楚的例子是 IBD 50：同类选股法的假设组合年化 19.2%，真实基金 2017-10 以来年化 −0.79%，同期标普 +13.92%。
4. **平均收益常由极少数大赢家撑起来。** Motley Fool 平均 +743%，中位数只有 +36%，34% 的推荐亏钱。
5. **「避开什么」可能比「买什么」更可靠，但证据不完整。** Danelfin 全市场回测里只有卖出侧显著；Investtech 2021–2023 年买入信号失效、卖出信号仍有效。反面证据：Investtech 2008–2020 年是买入侧更强，Danelfin 只看标普 500 时卖出侧也没有优势。

---

## 二、TradingView 指标卖家

### 2.1 产品

| 产品 | 方法 | 买卖标准 | 公布的胜率 / 收益 | 价格 | 等级 |
|---|---|---|---|---|---|
| [LuxAlgo Signals & Overlays](https://www.luxalgo.com/library/indicator/luxalgo-signals-overlays/) | 自适应趋势跟随，另有逆势模式；可选机器学习给信号打 1–4 分 | 顺势模式：趋势翻转出信号，与大趋势同向的标「+」；逆势模式：极端超买超卖才标「+」。灵敏度默认 12 | 官方不公布；[免责声明](https://www.luxalgo.com/legal/disclaimer/)写明回测是假设性的 | [$24.99–119.99/月](https://www.luxalgo.com/pricing/) | D |
| [Market Cipher](https://quantzee.com/market-cipher-review/)（评测方卖竞品） | WaveTrend 振荡器 + 资金流 + RSI + VWAP + 背离 | 振荡器在极端区交叉时出绿点 / 红点 | 没有公开回测或胜率 | 约 $99/月，终身约 $1,500 | D |
| [ChartPrime](https://lunefi.com/blog/chartprime-review-pros-cons-pricing-tradingview-comparison) | 多指标叠加 | 细节未公开 | 营销里有 70–99% 的说法，无法核实 | — | D |
| [TradingView 官方技术评级](https://www.tradingview.com/support/solutions/43000614331/) | 26 个指标投票：15 个均线类、11 个振荡器 | 两组平均后 >0.5 强买、>0.1 买、<−0.1 卖、<−0.5 强卖 | 不公布，注明仅供参考 | 免费 | D |
| 免费开源脚本（Supertrend、UT Bot、Chandelier、SMC、Lorentzian 等） | 见 [tradingview-signals.md](tradingview-signals.md) | 同左 | 无 | 免费 | 见 2.2 |

TradingView 自己的[卖家规则](https://www.tradingview.com/support/solutions/43000549951/)禁止没有依据的业绩宣传，站外宣传也算。所以高胜率说法多出现在联盟评测和社交媒体上，而不是官方页面。

### 2.2 本项目实测：同一把尺子量 12 种公开公式

口径：信号次日收盘买入，看之后 20 个交易日；「超额」= 减去同日全部股票的等权平均；t 值按月聚类，绝对值大于 2 才算显著。

| 指标 | 买入信号数 | 20 日后上涨 | 跑赢同池平均 | 超额 | t |
|---|---:|---:|---:|---:|---:|
| **任意一天随便买（基准）** | 3,778,873 | **53.5%** | **47.9%** | 0.00 | — |
| WaveTrend ±53 | 36,648 | 57.4% | 49.4% | +0.13% | 1.4 |
| RSI 30/70 | 45,562 | 57.1% | 48.3% | −0.14% | 1.1 |
| 布林带回归 | 105,528 | 56.5% | 48.6% | +0.06% | 1.4 |
| 九转 / TD9 | 44,039 | 55.1% | 49.0% | +0.17% | 1.5 |
| MACD 交叉 | 149,456 | 54.3% | 48.2% | 0.00% | 0.1 |
| UT Bot 1/10 | 248,875 | 54.0% | 47.9% | −0.05% | −0.5 |
| Chandelier 22/3 | 101,535 | 53.9% | 47.6% | −0.19% | −2.1 |
| SMC CHoCH | 46,412 | 53.8% | 47.3% | −0.17% | −2.1 |
| Supertrend 10/3 | 54,924 | 53.7% | 47.6% | −0.17% | −1.6 |
| 50/200 金叉 | 11,898 | 53.1% | 47.9% | −0.11% | −1.3 |
| TradingView 强力买入 | 271,923 | 52.0% | 47.6% | −0.06% | −1.1 |
| Donchian 55/20 | 107,912 | 51.1% | 47.2% | −0.12% | −1.6 |

- 没有一种买点显著为正，仅有的两个显著结果是负的。2023-11 之后单独看，12 种买点全部不显著。
- 卖点同样没用：没有一种卖出信号之后显著跑输；Donchian 卖出后反而显著跑赢（t = −2.7）。

**同一批指标，从买入信号持有到下一个卖出信号（每笔扣 0.30%）：**

| 类型 | 指标 | 胜率 | 平均盈 / 平均亏 | 每笔平均 | 同期同池平均（未扣费） |
|---|---|---:|---:|---:|---:|
| 抄底型 | WaveTrend | **70.1%** | 17.5 / −17.2 | 7.12% | 8.51% |
| 抄底型 | RSI | **67.3%** | 16.1 / −16.6 | 5.41% | 7.32% |
| 抄底型 | 布林带 | **65.9%** | 8.9 / −11.3 | 2.04% | 2.49% |
| 抄底型 | 九转 | **65.1%** | 12.1 / −13.3 | 3.22% | 3.84% |
| 趋势型 | MACD | 40.0% | 7.9 / −4.6 | 0.42% | 0.81% |
| 趋势型 | 金叉 | 39.3% | 41.1 / −14.4 | 7.39% | 6.77% |
| 趋势型 | Supertrend | 39.1% | 14.2 / −7.2 | 1.15% | 1.62% |
| 趋势型 | UT Bot | 38.7% | 6.0 / −3.7 | 0.01% | 0.43% |
| 趋势型 | SMC | 38.1% | 16.3 / −7.9 | 1.34% | 1.86% |
| 趋势型 | Donchian | 37.9% | 16.5 / −8.1 | 1.25% | 1.60% |
| 趋势型 | Chandelier | 35.8% | 10.5 / −5.1 | 0.46% | 0.99% |
| 趋势型 | TradingView 评级 | 28.8% | 26.6 / −6.9 | 2.78% | 2.87% |

胜率从 29% 到 70% 不等，但 12 种里有 11 种扣费后不如同期持有全池。金叉的 +0.6 个百分点没有做显著性检验。

**随机买点也能做出任意胜率：**

| 止盈 / 止损 | 胜率 | 每笔平均 |
|---|---:|---:|
| 2% / 20% | 91.6% | −0.13% |
| 3% / 15% | 84.7% | −0.05% |
| 5% / 10% | 69.2% | +0.08% |
| 10% / 10% | 53.8% | +0.46% |
| 10% / 5% | 35.9% | +0.09% |
| 20% / 5% | 23.2% | +0.44% |

限制：样本只有现存股票，没有退市股，绝对收益偏高；指标按公开公式复现，没有逐条与 TradingView 输出核对；只测了默认参数和日线。
付费产品的闭源算法无法直接测试，这里测的是它们公开的同类公式。

### 2.3 外部独立测试，方向一致

- [Backtrial](https://backtrial.com/most-accurate-trading-indicator)（BTC/ETH，289,744 个信号）：布林带往返胜率 66.4%，随机价格上也有 62.6%；Supertrend 34.9%，随机 36.7%。扣费后 80 个账户只有 5 个赚钱。
- [Supertrend 印度 Nifty 500](https://www.phonepeinvest.com/buzz/insights/i-backtested-200000-trades-using-the-supertrend-indicator-here-is-what-actually-works/)（2012–2025，20 万笔以上）：所有参数胜率都在 40.7–43.2%；默认参数平均盈 25.5%、亏 7.4%。未说明是否扣费。
- [Marshall 等人 2006](https://www.researchgate.net/publication/223853109_Candlestick_technical_trading_strategies_Can_they_create_value_for_investors)：K 线形态在道指成分股 1992–2002 年没有价值。
- [Bajgrowicz & Scaillet 2012](https://www.sciencedirect.com/science/article/abs/pii/S0304405X1200116X)：计入交易成本后，技术规则的历史业绩消失，也无法事先挑出会赢的规则（只读到二手摘要）。

---

## 三、商业评分与评级

| 产品 | 方法 | 买卖标准 | 公布的业绩 | 要打的折扣 | 等级 |
|---|---|---|---|---|---|
| [Zacks Rank](https://www.zacks.com/featured-articles/101/best-stocks-to-buy-now) | 分析师盈利预期的修正 | 1–5 级，1 = 强买 | 1 级自 1988 年起年均约 +23.7% | 假设组合、等权、高换手；是否扣费没有查到；官网抓取为空，数字来自搜索摘要 | C |
| [Seeking Alpha Quant](https://seekingalpha.com/performance/quant) | 价值、成长、盈利、预期修正、动量，与同行业比 | 1–5 分，强买为最高档 | 强买 2022–2025：−1.0 / 21.3 / 36.9 / 28.7%；等权标普：−11.7 / 13.8 / 12.8 / 11.5%。2026 年至今 7.9%，**落后** 13.0% | 官方在[卖出评级页](https://about.seekingalpha.com/quant-sell-ratings)说明是假设组合、每日调仓、不计交易成本 | C |
| [Alpha Picks](https://www.wallstreetsurvivor.com/alpha-picks-review/)（评测方有联盟关系） | 从上面的强买里再筛 | 连续强买 ≥75 天、市值 >5 亿、股价 >$10；转为卖出或持有满 180 天则卖 | 106 只平均 +94%，标普同期 +28%；73% 盈利 | 2022-07 才开始，基本都在牛市；最大一只 +1,571% 拉高平均 | B |
| [Danelfin](https://www.truthsayer.com/insights/danelfin-review)（评测方卖竞品） | 技术、基本面、情绪共约 900 个指标，机器学习 | 1–10 分 = 未来 3 个月跑赢基准的概率 | 回测：强买 +6.6%/年，区间 −2.5~+16.1，**不显著**；强卖 −36.9%/年，显著。只看标普 500：强买 +5.4%、强卖 −2.4% | 2025-07 起的实盘：强买 −7.1%/年，但只有 3 个独立周期 | B / C |
| [TipRanks Smart Score](https://thesischeck.io/tipranks-smart-score-accuracy) | 8 项：分析师、内部人、对冲基金、新闻、技术面等 | 1–10 分，8 以上看多 | 10 分股自 2016 年约 17–18%/年 | 回测、未扣费 | C |
| [VectorVest](https://www.vectorvest.com/blog/stockmarket/vectorvest-buy-and-sell-recommendations/) | 价值 + 安全 + 时机，合成 VST | 买：VST >1、RT >1、价格高于止损位且正在远离；卖：跌破止损位（约 13 周均线） | 只展示挑选过的赢家 | 没有独立审计 | D |
| [Value Line](https://www.cxoadvisory.com/investing-expertise/performance-trend-for-value-lines-timeliness-ranking/) | 盈利动量 + 价格动量 | 1–5 级 | 1965–2008 年长期有效 | 1 级与 5 级差距的趋势从 90 年代初转负；1999–2008 年前后平均为负 | A / C |
| [Investtech](https://www.investtech.com/main/market.php?CountryID=1000&p=staticPage&fn=wpArticle&docId=94282) | 自动识别支撑、阻力和形态 | 突破阻力买，跌破支撑卖 | 北欧 2008–2020：买 +10.1、卖 −7.1 个百分点/年 | 2021–2023：买 **−0.9**，卖 −19.3。自己公布失效，业内少见 | B |
| [Barchart Opinion](https://www.barchart.com/) | 13 个短中长期技术指标投票 | 合成买 / 卖百分比 | 列出每个指标近 5 年的交易笔数和平均盈利，不给胜率 | 纯价格 | C |
| [Chaikin Power Gauge](https://www.thestockdork.com/power-gauge-claims/) | 20 个因子 | 看多 / 中性 / 看空 | 公司自己的回测 | 评测称已平仓交易会从面板消失 | C / D |
| [StockInvest.us](https://stockinvest.us/article/list/faq) | 技术面打分 | 分数过线为买；「金星」是稀有强信号 | 没找到业绩记录 | — | D |
| [Prospero](https://www.prospero.ai/) | 期权和机构数据 + 机器学习 | 多个 0–100 信号 | 约 5,000 次推荐，54% 跑赢标普 | 脚注写明是假设或模拟结果 | C |
| [AltIndex](https://altindex.com/results) | 社交热度、招聘、下载量等另类数据 | AI 分数 | **首页写胜率 61%，结果页是 51%**（140 只，平均 +5.8%） | 首页没给时间段和样本 | B / D |
| [I Know First](https://messages.responder.co.il/9990125) | 机器学习预测 | 信号强度 + 可预测性 | 自称 AI 组合 +36%，标普 +31.8%；命中率 64–90% | 7 天、10 次之类的极小样本，没有独立验证 | D |

没有查到可用业绩数据的：Kavout、Intellectia、TrendSpider AI、ChartMill、SwingTradeBot、AmericanBulls、Market Edge、MarketSurge 产品本身。价格对比见 [竞品调研](../../docs/competitive-research-2026-12.md)。

**关于 Seeking Alpha 的独立证据**：[肯塔基大学研究](https://seekingalpha.com/article/4683185-university-of-kentucky-study-finds-seeking-alpha-quant-ratings-beat-the-market-sa-quant)报告强买组合等权约 1.92%/月、市值加权约 1.48%/月。它是这一组里唯一有大学研究支持的产品，但论文原文没有读到，数字来自 Seeking Alpha 的转述。

---

## 四、真金白银的检验：把方法做成基金之后

这是最硬的证据：扣了费、不能改历史。起点统一为 2017-10-18（AIEQ 上市），到 2026-12-23，含分红，来源 [Total Real Returns](https://totalrealreturns.com/n/SPY,MTUM,FFTY,PDP,AIEQ)：

| 基金 | 代表的方法 | 年化 | $10,000 变成 | 最大回撤 |
|---|---|---:|---:|---:|
| **SPY** | 标普 500，什么都不做 | **13.92%** | $33,071 | −33.7% |
| MTUM | 学术动量因子 | 12.91% | $30,479 | −34.1% |
| PDP | Dorsey Wright 相对强度 | 11.34% | $26,814 | −34.7% |
| AIEQ | AI 选股 | 8.57% | $21,270 | −39.0% |
| FFTY | IBD 50（CAN SLIM 系） | −0.79% | $9,295 | −59.5% |

- 四只都没跑赢标普。换起点会变：近 10 年 MTUM 年化 14.65%，略高于标普的 14.28%。
- [AAII 的 CAN SLIM 筛选](https://www.aaii.com/journal/article/68036-a-tribute-to-william-o-neil-revisiting-the-can-slim-strategy)自 1998 年到 2023-05 假设年化 19.2%，标普 5.7%。它和 IBD 50 规则不同、时段不同，不能直接相减，但足以说明假设组合不能当实盘看。

---

## 五、日内扫描、交易机器人、跟单、期权异动

| 产品 | 方法 | 公布的数字 | 实际情况 | 等级 |
|---|---|---|---|---|
| [Trade Ideas Holly](https://www.trade-ideas.com/features/ai-signals/) | 每晚回测一批策略，只让过关的次日出信号；止损通常约 3% | 官网只展示挑选过的例子并注明；第三方常说约 60% 胜率 | [Kagels](https://kagels-trading.com/blog/trade-ideas-review/) 没找到完整记录。$254/月 | D |
| [Tickeron 机器人](https://www.truthsayer.com/insights/tickeron-review)（评测方卖竞品） | 形态识别 + 机器学习，自动交易 | [宣传年化最高 212%、胜率 85%](https://tickeron.com/trading-investing-101/tickeron-ai-bots-achieve-85-win-rate-in-ai--semiconductor-stocks/) | 235 个机器人中位胜率 60–63%。63 个里有 59 个**上架后日均收益变低**；近期 38 个上架前年化中位 +70.5%，上架后 −1.5%（同期标普大跌，其中 26 个仍好于标普） | B |
| [Autochartist](https://www.autochartist.com/developer-apis/) | 形态识别，多由券商附送 | 公布过去 12 个月「到达目标区」的比例 | 到达目标区不等于盈利：没说先碰止损的情况，也没有盈亏比 | C |
| [eToro 跟单](https://www.sciencedirect.com/science/article/abs/pii/S0148296317305106) | 复制他人交易 | 平台展示历史收益 | 16,964 条观测：扣费后没有策略有正的超额收益 | A |
| [Collective2](https://collective2.com/press/best-trading-strategies/2026-02/) | 策略市场 | 上榜策略盈利交易占比 33–84% | 标注为假设结果；榜单从 609 个里挑 25 个 | B |
| 期权异动类 | 跟踪大额、临近到期的期权单 | 各家说法不一 | [韦恩州立大学研究](https://ilitchbusiness.wayne.edu/news/unusual-options-activity-revealed-as-a-potential-return-signal-in-new-finance-research-67679)：大单总体**没有**预测力，只有特定几类有 | A |

---

## 六、荐股通讯

**Motley Fool Stock Advisor** 是历史最长、披露最多的一家。

- 官网：[平均 +783%，标普 +202%](https://www.fool.com/services/stock-advisor/)（2026-12-23）。
- [TraderHQ 逐笔整理 515 次推荐](https://traderhq.com/motley-fool-stock-advisor-review/)（截至 2026-12-11）：平均 +743%，**中位数 +36.0%**，66% 盈利；34% 亏损，平均亏 45.5%。
- 去掉收益最高的 5%，平均降到 +163.3%，低于标普对应的 195.5%（粗略对比，标普这个数是按全部推荐算的）。
- 它有真实的长期超额，但要拿住几乎所有推荐很多年才拿得到。这不是买卖时机信号。

**行业整体：**

- [Hulbert 跟踪 28 年](https://www.aaii.com/journal/article/long-term-newsletter-performance-it-s-not-easy-to-beat-the-market)：17 份通讯里 4 份风险调整后跑赢市场；计入停刊的只有 21%。约 80% 的择时者没有增加价值。
- [CXO 统计 68 位市场名嘴、6,582 次预测](https://www.cxoadvisory.com/gurus/)：准确率 46.9%。新一轮 1,235 次预测 41%，而「永远看多」是 62%。

---

## 七、中文市场

| 产品 | 方法与标准 | 数字 | 等级 |
|---|---|---|---|
| 神奇九转（同花顺、东方财富等） | 连续 9 天收盘价低于 / 高于 4 天前，第 9 天出买 / 卖信号 | 网上流传个股 68.6%、指数 75.6%，**查不到原始报告**；[数字 1–8 会消失](https://www.gpboke.com/19549.html)，拿来回测会高估 | D |
| [益盟操盘手 BS 点](http://www.emoney.cn/new/ipad_xc/form/question_2.html) | 「操盘线」+ 资金量，满足条件出 B / S 点；盘中出现、盘后确定、之后不改 | 没找到胜率；[2025 年营收约 5.74 亿元](https://stockmc.xueqiu.com/202604/73d919f8afe94402bf326677c807dd62.pdf)（来自搜索摘要） | D |
| 指南针、九方智投等 | 主力资金、筹码、投顾服务 | 没找到可核对的胜率 | D |

九转是「胜率高但亏钱」的好例子。[紫金天风期货对 50 个品种的测试](https://m.sohu.com/a/870579349_122014422)（2010–2024）：持有 3 天平均胜率 55.13%，平均收益 **−14.80%**；持有 5 天胜率 52.59%，平均收益 −22.57%。

监管：在中国向投资者出售能给出选股或买卖时机建议的软件，属于[「荐股软件」，需要证券投资咨询牌照](http://www.csrc.gov.cn/shenzhen/c105615/c7462141/content.shtml)。上海聿莜 2020 年被[罚没 7,240.85 万元](http://m.cnr.cn/finance/20201222/t20201222_525371253.html)；九方智投 2026-02 被[责令改正、暂停新增客户 3 个月](https://www.guancha.cn/GuanJinRong/2026_02_10_806661.shtml)。如果以后面向国内用户收费，这一条要先问律师。

---

## 八、为什么宣传和现实差这么多

| 手法 | 例子 | 怎么识破 |
|---|---|---|
| 只报胜率 | 随机买点 + 宽止损 = 91.6% | 要盈亏比和每笔平均 |
| 不给基准 | 随便哪天买，20 日后上涨的概率就有 53.5% | 和同日全市场平均比 |
| 用平均代替中位数 | Motley Fool 743% 对 36% | 要中位数和亏损比例 |
| 回测当实盘 | Tickeron 上架前 +70.5%，上架后 −1.5% | 只看上线日之后 |
| 不计成本 | Seeking Alpha 每日调仓、零成本 | 看换手率 |
| 偷换「成功」的定义 | Autochartist「到达目标区」 | 问止损先到算什么 |
| 只展示赢家 | VectorVest、Holly 的示例 | 要全部信号清单 |
| 不同页面数字不同 | AltIndex 61% 对 51% | 以完整列表为准 |
| 改历史 | Danelfin 换模型后重算旧分数；九转 1–8 会消失 | 看有没有当日存档 |

学术上的对应证据：

- [Quantopian 888 个策略](https://quantopian-archive.netlify.app/forum/threads/q-paper-all-that-glitters-is-not-gold-comparing-backtest-and-out-of-sample-performance-on-a-large-cohort-of-trading-algorithms)：回测夏普对实盘外表现的解释力 R² 不到 0.025；回测次数越多，落差越大。
- [McLean & Pontiff](https://ivey.uwo.ca/media/3775549/pontiff.pdf)（2013 年工作论文版，82 个因子）：论文发表后，因子收益平均衰减约 35%。
- [巴西日内交易者](https://ideas.repec.org/p/fgv/eesptd/525.html)：坚持 300 天以上的人里 97% 亏钱。

**监管案例：**

- [RagingBull](https://www.ftc.gov/system/files/ftc_gov/pdf/304%20-%20Second%20Amended%20Complaint.pdf)：FTC 起诉书称，公司不统计自己的交易成功率，也不跟踪客户盈亏；两位主讲人自己交易持续亏损，收入主要来自订阅费。2022 年以 [242.5 万美元和解](https://www.nhpr.org/nh-news/2022-03-24/nh-stock-tip-firm-settles-with-ftc-declares-total-vindication)，公司自称清白。
- [WealthPress](https://www.ftc.gov/news-events/news/press-releases/2023/01/ftc-suit-requires-investment-advice-company-wealthpress-pay-17-million-deceiving-consumers)：宣传的收益没有依据，退款 120 多万美元，另罚 50 万。
- [Delphia 和 Global Predictions](https://www.sec.gov/newsroom/press-releases/2024-36)：虚假宣传使用 AI，SEC 合计罚 40 万美元。

---

## 九、对 DipGod 的意义

本文写作时的规则（见 [trend-pullback.md](trend-pullback.md)，同日已换成 [signal-position.md](signal-position.md)）样本外胜率 62.8%，同样卖点的随机买入是 53.5%；每笔领先标普 1.1%，95% 区间 −0.6~+2.9。
**按本文的标准，我们也还没有被证明有效**：区间包含零，没有退市股，实盘记录刚开始。但基准、随机对照和区间都公开，披露水平已经高于上面绝大多数产品。

| 动作 | 依据 | 结论 |
|---|---|---|
| 再加价格类指标（LuxAlgo 类、Market Cipher 类、SMC、九转、多指标投票） | 2.2 的 12 项实测 | **排除** |
| 加入盈利预期修正 / 基本面评分，作为买点的过滤条件 | Zacks、Seeking Alpha 是证据相对好的一组，信息来自价格之外 | **待试**，最优先 |
| 卖点改成「回避名单」：趋势走坏 + 基本面恶化 | Danelfin 全市场强卖、Investtech 2021–2023 卖出信号强于买入（其他时段和大盘股不成立）；我们的过热卖点没有预测力 | **待试** |
| 每天存档信号、永不修改，公开全部结果，同时列盈亏比、中位数和随机对照 | 第八节 | **可用** |

第二项的前提是拿到**当时**的预期数据。用今天的预期去回测过去会重犯 `edge-audit.md` 里的前视错误；拿不到历史存档，就只能从现在开始积累。

---

## 十、没能核实的部分

- **打不开或拒绝自动访问**：Danelfin 官方审计页、Zacks 官网、Liberated Stock Trader、部分论文原文。相关数字是二手的，表中已注明。
- **评测方有利益关系**：TruthSayer（Danelfin、Tickeron 的数据来源）、Quantzee 都卖竞品；Wall Street Survivor 有联盟推广。
- **LuxAlgo 等闭源算法**：无法复现，只能评价它们公开的说明和同类公式。
- **覆盖范围**：信号产品有上千个，这里覆盖主要类别和代表产品，不是全名单。Discord、Telegram 付费群基本没有可核对的数据。
- 实测脚本是一次性的，没有放进仓库。
