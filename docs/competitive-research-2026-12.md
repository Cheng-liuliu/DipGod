# 竞品深度调研：个股信号 + 大盘宏观技术面（2026-12-22，第二版）

> 第一版照 PRD §1.1「不是选股软件」的说法，去对标了行情终端和图表站，方向错了，本版整体替换。
> PRD §1.1 的一句话定位与现在的方向不一致，需要一并更新。

## 结论

1. **最像我们的头部产品是 VectorVest。** 它先判断大盘能不能买，再给个股买、卖、持有评级。这正是「大盘 + 个股信号」，做了 37 年，自称服务过 100 万以上投资者，$49.99–149/月。
2. **最该学的新秀是 Danelfin（个股评分）和 Intellectia（信号 + 标普 500 市场信号）；最该学的获客方式是 StockInvest.us**，每只股票一个可被搜索到的网页。
3. **最大的差距不是功能，是信号本身没有优势，也没有上线后的实盘记录。** 旧买入信号未扣成本就跑输同池等权。（2026-12-23 已换新规则，见 `research/signals/trend-pullback.md`。）
4. **但头部也没有解决这个问题。** Danelfin 公布的上线后数据同样偏弱；多数同行只展示回测或自选战绩。谁先做出可信的公开记录，谁就有差异化。
5. **机会判断：** 做到 StockInvest.us、SwingTradeBot 这一档的产品水平，很有机会；做到 Danelfin 的影响力，要先证明信号有用；做到 VectorVest 的规模，短期不现实。

---

## 1. 竞品

筛选标准：普通投资者可用，并且至少做到「给出个股买卖信号或评分」。同时有大盘判断的排在前面。

### 1.1 头部与老牌

| 产品 | 个股信号 | 大盘判断 | 个人版价格 | 主要壁垒 |
|---|---|---|---|---|
| [VectorVest](https://www.vectorvest.com/) | 价值、安全、时机三项合成买 / 卖 / 持有，覆盖 16,000 只 | **有，核心卖点**：时机信号告诉你该买还是该收紧止损 | $49.99 / 99 / 149 每月 | 37 年品牌、课程、电话客服、Nasdaq 数据合作 |
| MarketSurge / IBD | 1–99 分相对强弱等评级 | **有**：上升、承压、调整三种状态，配五档建议仓位 | $149.95/月 | CAN SLIM 方法论和几十年的读者 |
| [StockInvest.us](https://stockinvest.us/) | 每日买 / 持有 / 卖，纯技术面，自称覆盖 45,000+ 只 | 弱 | $19.90/月 | 海量个股网页带来的搜索流量 |
| Barchart Opinion | 13 个技术指标合成 100% 卖到 100% 买 | 弱 | 部分免费 | 数据商出身，流量大 |
| ChartMill | 技术评分 + 形态评分，0–10 | 有市场宽度 | 约 $30–35/月 | 筛选器成熟 |
| Trade Ideas | Holly 每日给入场和止损 | 弱 | $127 / 254 每月 | 盘中实时，面向日内 |
| [TrendSpider](https://trendspider.com/pricing/) | 自动画线、形态、策略回测 | 弱 | 各来源不一，约 $50 起 | 无代码回测和机器人 |

Zacks（约 $249/年）、Seeking Alpha Quant（约 $299/年）、TipRanks 也给评级，但以基本面和分析师数据为主，与我们的技术面路线重合较少，只作参照。

### 1.2 近年新秀

| 产品 | 信号形式 | 大盘判断 | 价格 | 目前成绩 |
|---|---|---|---|---|
| **Danelfin** | AI 1–10 分，估算 3 个月跑赢市场的概率 | 弱 | 各来源不一，约 $19–59/月起 | 据报 2024-06 融资 $2.15M，累计约 $2.4M |
| **[Intellectia](https://intellectia.ai/pricing)** | 波段、日内、形态信号 | **有「S&P 500 Market Signal」** | $14.95 / 29.95 每月起 | 2026 年加入跟单与券商对接；未查到用户数 |
| **[Prospero.ai](https://www.prospero.ai/)** | 买 / 卖 / 中性等信号，App 免费 | 简报里有板块和宏观 | App 免费，简报付费 | 2025-10 众筹 $534,551，548 人参与 |
| [AltIndex](https://altindex.com/pricing) | 另类数据评分 + 选股 | 无 | $29 / 99 每月 | 自称 5 万+ 投资者 |
| [Deepvue](https://deepvue.com/pricing/) | 强势股筛选，对标 MarketSurge | 有宽度与仓位数据 | $99/月 | 靠知名交易者预设打开市场 |
| Quantral、ProvenAlpha | **给信号来源打分并公开** | 无 | $14.99/月；免费 | 规模未知，但方向值得警惕 |

### 1.3 与我们体量最接近

**[SwingTradeBot](https://swingtradebot.com/)** 是最现实的参照：每晚扫描、个股信号、大盘概览（宽度、趋势、主要指数），有免费版，付费 $14.95/月起。

---

## 2. 他们的信号真的有用吗

| 产品 | 公开的证据 | 问题 |
|---|---|---|
| Danelfin | 自己发布审计 | 据 TruthSayer 对审计的解读：「强力买入」组合回测每年跑赢标普 ETF 6.6 个百分点，统计上不显著；2025-07 上线后每年**跑输 7.1 个百分点**，但只有 3 个独立区间，尚无定论。**「强力卖出」组合每年跑输 36.9 个百分点，统计显著** |
| Prospero | 自报胜率和超额 | 自选战绩，未见独立核验 |
| VectorVest | 官网以用户好评为主 | 评测者未找到经审计的信号业绩 |
| Zen Ratings | A 级股年均 +28.5% | 官网数字，未核验 |
| **DipGod（我们，原 SignalRegime）** | 回测、对照组、成本、失败结论全部公开 | 旧规则跑输等权；新规则样本外胜率约 63%，随机 54% |

我们的回测（400 只抽样，2017-08 至 2026-11）：

| 规则 | 年化 | 夏普 | 最大回撤 |
|---|---|---|---|
| 旧买入信号，持有 20 日（未扣成本） | 13.47% | 0.52 | −49.0% |
| 同池等权，不择股 | **16.04%** | **0.70** | −40.9% |
| 标普 500 | 13.17% | 0.65 | −34.1% |

股票池用的是当前成分股，存在幸存者偏差，真实结果可能更差。综合指数与标普之后 3、6、12 个月涨跌的秩相关也接近零（−0.05、−0.02、−0.08）。

**含义：** 不能靠「我们的信号更准」去竞争，至少现在不能。另一个线索是，Danelfin 最扎实的证据在**卖出侧**：帮人避开差股票，可能比选出好股票更容易做到。

---

## 3. 差距

| 维度 | 我们 | 对手 | 差距 | 怎么补 |
|---|---|---|---|---|
| **信号有效性** | 新规则初步有效，领先不稳固 | 多数未证明，但有卖点 | **极大** | 换信息源，见 §4 |
| **上线后记录** | 无，只有回测 | Danelfin 有，且区分回测与实盘 | **大** | 每天存档信号，不可改写；越早开始越值钱 |
| **大盘与个股的联动** | 两个模块各看各的 | VectorVest、IBD：先看大盘，再决定仓位 | **大** | 每个信号标注触发时的大盘状态，并按状态拆分历史结果 |
| 信号表达 | 买 / 卖两类触发 | 一个 1–10 分，或买 / 持有 / 卖 | 中 | 每只股票给出一个当前状态，而不是只有触发日 |
| 个股网页 | 原来 0，**本次已生成 511 个** | StockInvest.us 数万个 | 中 | 先看收录，再扩到全部 |
| 提醒 | 无 | 几乎全有 | 大 | 邮件提醒，需少量后端 |
| 覆盖 | 约 2,900 只美股 + 129 只 ETF | 9,500–45,000 | 小 | 够用 |
| 更新 | 日频 | 波段类同为日频 | 小 | 不必追实时 |
| 基本面 | 无 | VectorVest、Danelfin 都有 | 中 | 美国证监会财报数据免费 |
| 透明度 | 规则、阈值、失败结果全公开 | 多为黑箱 | **领先** | 做成品牌核心 |
| 宏观深度 | 118 个指标 | 信号类产品普遍很浅 | **领先** | 用来解释信号，不单独堆 |

---

## 4. 机会与打法

**建议定位：** *先看大盘环境，再看个股信号，每个信号都公开战绩。*

VectorVest 有前两段，但贵且不透明；Danelfin 有评分，但大盘环境弱；便宜的技术信号站两头都弱。

1. **现在就开始记实盘。** 每天把当日信号连同大盘状态写入不可改写的存档，20 和 60 个交易日后自动结算。这项最便宜，也最难被后来者补上。
2. **把大盘接到信号上。** 验证「大盘弱时的买入信号」是否更差。如果差异成立，这就是产品核心；如果不成立，也照实公布。
3. **重做信号，而不是继续调参。** 内部审计已说明技术参数的天花板约为每 20 日 0.15 个百分点。下一步测基本面（价值、质量）和内部人买入，周期放到 6–12 个月，并优先测试「回避名单」。
4. **每只股票给一个状态**：强势、转弱、超跌、中性，附历史后果。在信号被证明有效之前，不用「买入 / 卖出」作主标签。
5. **提醒和每周信号战绩邮件**，解决回访。

**定价参照：** 同类入门价集中在 $15–30/月。在有 6 个月以上的实盘记录之前，不建议收费。

**收费前必须解决：** Yahoo 条款禁止未经许可的自动化采集和商业使用，而我们的个股日线来自它。另外，对公众提供买卖信号可能涉及投顾监管，各地规定不同，需咨询律师。

### 是否继续投入信号的判断标准

记录满 6 个月后，如果新信号扣除成本后仍跑不赢同池等权，就把产品定为「状态与环境工具」，不再以信号为卖点。6 个月只够淘汰明显无效的信号，不足以证明有效。

---

## 5. 名称与域名

**已定（2026-12-24）：DipGod，域名 dipgod.com 已由用户注册。** 下面是此前的过程记录。

**2026-12-22 暂定：SignalRegime。** 原名 Signalyst 弃用，因为 signalyst.com 属于音频软件 HQPlayer 的开发商。域名尚未注册，所以图表水印只写名称、不写网址。

以下域名在 2026-12-22 查询注册局时，**.com、.app、.io 均未注册**；普通网页搜索也没有发现同名的股票产品。未做商标检索，注册前需要查。

| 推荐 | 名称 | 域名 | 含义 | 优点 | 缺点 |
|---|---|---|---|---|---|
| **1** | **Barotick** | barotick.com | barometer（气压计）+ tick（报价） | 短、独特、大盘与个股都在里面，便于注册商标 | 需要解释一次 |
| **2** | **Tide & Tape** | tideandtape.com | tide 是大盘，tape 是个股行情 | 最贴合「先看大盘再看个股」，适合做内容 | 稍长 |
| 3 | SignalRegime | signalregime.com | 信号 + 市场状态 | 含义直白，利于搜索 | 偏技术，regime 也有「政权」之意 |
| 4 | StockBackdrop | stockbackdrop.com | 个股背后的大环境 | 一看就懂 | 突出环境，弱化信号 |
| 5 | Breadthline | breadthline.com | 市场宽度线 | 专业感强 | 易误读成 breadline（领救济的队伍） |

备选说明：Barotick 是当时的首选。中文可用「气压计」作比喻：先看气压，再决定出不出门。

---

## 6. 可信度

- **直接读取官网：** VectorVest、Intellectia、AltIndex、Deepvue 的价格；Prospero、Zen Ratings 的自述战绩；SwingTradeBot 的功能。
- **来自第三方：** MarketSurge、ChartMill、Trade Ideas、StockInvest.us、SwingTradeBot、Danelfin 的价格；Danelfin 的融资。
- **没能读到原文：** Danelfin 审计页拦截自动访问，相关数字来自第三方对它的解读，引用前应亲自打开 [audit.danelfin.com](https://audit.danelfin.com/) 核对。
- **没查到：** 多数公司的付费用户数和营收，以及可比的流量数据。Similarweb 只显示 StockInvest.us 在 2026-07 的访问量高于 StockAnalysis。

## 来源

[VectorVest 价格](https://www.vectorvest.com/pricing/) · [VectorVest 评测](https://www.liberatedstocktrader.com/vectorvest-benchmark-lab-test/) · [MarketSurge 与 Deepvue](https://deepvue.com/compare/marketsurge-alternatives/) · [IBD 市场状态](https://inkl.com/news/how-to-handle-changing-stock-market-trends) · [信号服务横评（作者为 Quantral，有利益关系）](https://quantral.com/blog/best-stock-signals-2026) · [StockInvest.us 评测](https://www.thestockdork.com/stockinvest-us-review/) · [StockInvest.us 流量对比](https://www.similarweb.com/website/stockinvest.us/vs/stockanalysis.com/) · [Danelfin 审计解读一](https://www.truthsayer.com/insights/danelfin-review) · [解读二](https://medium.com/coinmonks/i-read-danelfins-audit-and-tickeron-s-small-print-only-one-showed-a-dated-live-record-7d151af46272) · [Intellectia 新闻稿](https://www.prnewswire.com/news-releases/intellectiaai-upgrades-ai-stock-trading-suite-with-real-time-copy-trading-and-brokerage-automation-302872276.html) · [Prospero 众筹](https://republic.com/prospero) · [Barchart 评测](https://investfocusguide.com/en/analysis-tools/barchart) · [ChartMill 评测](https://kagels-trading.com/blog/chartmill-review/) · [Trade Ideas 价格](https://scanz.com/best-stock-screener-for-day-trading/) · [SwingTradeBot 价格](https://sourceforge.net/software/product/SwingTradeBot/) · [WallStreetZen](https://www.wallstreetzen.com/) · [Yahoo 条款](https://legal.yahoo.com/us/en/yahoo/terms/otos/index.html) · 内部：`research/signals/edge-audit.md`、`site/data/signal_portfolio.json`
