# 量化信号系统设计方案（外部提案）

- **来源**：外部方案（用户提供的长文，2026-11-03）
- **状态**：待评估 / 未实施
- **一句话**：以「趋势跟踪为主、均值回归为辅」，用五层架构（市场环境 → 个股趋势 → 入场时机 → 风险管理 → 回测验证）
  把信号做成可回测的交易系统，而不是指标打分器。
- **本项目的评估结论**：方法论值得借鉴（Quality/Entry 双分、ATR 追踪止损、回测纪律），
  但「入场规则是胜率杠杆」这一核心假设已被本项目实测否定（见文末「与本项目实测的冲突」）。

---

## 原文

### 核心判断

不要试图寻找一个能够准确预测股价涨跌的指标，而应该建立一个能够**识别高概率上涨环境、过滤低质量交易、控制亏损**的交易系统。

- RSI 超卖，并不意味着股票马上反弹。
- MACD 金叉，并不意味着上涨趋势会持续。
- 股价突破 20 日高点，也可能是假突破。
- 一只股票即使有 70% 的交易胜率，也不一定赚钱，因为剩下 30% 的亏损可能非常大。

真正值得追求的是四个指标：胜率、盈亏比、风险调整收益（Sharpe）、最大回撤。
最终比较的是：扣除交易成本后，策略在多个市场周期里的复合收益、最大回撤和风险调整收益，是否优于 SPY。

### 一、策略方向：趋势跟踪为主，均值回归为辅

不建议把 RSI、MACD、KDJ、布林带全部放进一个评分模型投票。很多指标在重复描述同一件事：

- MACD ≈ 均线差异 + 动量
- RSI ≈ 近期涨跌的相对强度
- Stochastic ≈ 收盘价在近期区间中的位置
- CCI ≈ 价格偏离统计均值

同时使用它们，看起来五六个指标确认，实际是同一个现象被算了五六次。

**五层架构**

| 层 | 内容 | 判断对象 |
|---|---|---|
| L1 市场环境 | SPY 趋势、市场广度、波动率 | 是否适合做多 |
| L2 个股趋势 | EMA、SMA、ADX、相对强度、52 周高点 | 趋势与动量质量 |
| L3 入场时机 | RSI、MACD、成交量、突破、回踩 | 何时买 |
| L4 风险管理 | ATR、止损、追踪止盈、仓位 | 亏多少 |
| L5 验证评分 | 历史胜率、盈亏比、Sharpe、Alpha、最大回撤 | 是否可信 |

最重要的顺序：先判断市场环境，再判断股票趋势，最后才决定买入时机。

### 二、指标清单与用途

| 指标 | 参数 | 用途 | 优先级 |
|---|---|---|---|
| EMA | 20 / 50 / 200 | 趋势方向 | 极高 |
| SMA | 50 / 200 | 中长期趋势 | 极高 |
| RSI | 14 | 动量、回调 | 高 |
| ADX | 14 | 趋势强度 | 高 |
| ATR | 14 | 波动率、止损 | 极高 |
| MACD | 12,26,9 | 动量变化 | 中高 |
| Relative Strength | 3 / 6 / 12 个月 | 跑赢市场 | 极高 |
| Volume Ratio | 20 日均量 | 突破确认 | 高 |
| Bollinger Bands | 20,2 | 波动区间 | 中 |
| OBV | 默认 | 成交量累积趋势 | 中 |
| Donchian Channel | 20 / 55 | 突破交易 | 高 |

**EMA/SMA 排列**：强势上涨 `Price > EMA20 > EMA50 > SMA200`；普通上涨 `Price > EMA50 > SMA200`；
下跌趋势 `Price < EMA50 < SMA200`。SMA200 能过滤掉长期下降趋势里的抄底信号。

**相对强度**：`RS_6M = (P_t / P_{t-126}) / (SPY_t / SPY_{t-126}) − 1`。
同时算 1M/3M/6M/12M，并转成股票池内的 **RS Percentile**（排名，不是 RSI）。注意：相对强度是排名指标，
不是未来超额收益的保证。

**ADX**：只判断趋势强度，不判断方向。<15 弱、15–20 形成、20–25 明确、>25 强、>40 很强但不代表适合买入。
配合 +DI / −DI 判断方向。建议把 ADX 当**趋势质量过滤器**，而不是独立买入信号。

**RSI**：不建议直接用「<30 买、>70 卖」。强势股 RSI 可长期停在 60–80。
更适合：大趋势向上 → RSI 从高位回调到 40–50 → RSI 重新上穿 50 → 股价重新站上 EMA20。

**ATR**：初始止损 `Entry − 2×ATR`；追踪止损 `HighestPrice − 3×ATR`。让盈利头寸继续跑，同时限制亏损。

**Volume Ratio + Donchian**：突破 20 日最高价 + 成交量 > 1.5×20 日均量 + `EMA20>EMA50` + `ADX>20` +
`RS Percentile>80`。突破与回调是两套不同逻辑，应分开回测。

### 三、三套独立买入策略

**策略 A：Trend Pullback（优先验证）**

| 条件 | 规则 |
|---|---|
| 长期趋势 | Price > SMA200 |
| 中期趋势 | EMA50 > SMA200 |
| 短期趋势 | EMA20 > EMA50 |
| 相对强度 | RS 6M > 0 |
| 趋势强度 | ADX > 20 |
| 回调 | RSI 进入 40–50 |
| 买入触发 | RSI 重新突破 50，收盘站上 EMA20 |
| 成交量 | 当日成交量不低于异常低水平 |

卖出：收盘跌破 EMA50（趋势破坏预警）、ATR 追踪止损；趋势继续则不因 RSI 超买提前卖出。

**策略 B：Momentum Breakout**

Price > SMA200、EMA20 > EMA50、RS Percentile > 85、收盘突破 20 日最高、Volume Ratio > 1.5、ADX > 20。
卖出：ATR 追踪止损；跌破 EMA20 减仓观察；跌破 EMA50 趋势退出。
特点：可能获得少数超大盈利，但胜率不一定高。

**策略 C：Mean Reversion**

Price > SMA200、RSI < 30、价格低于布林下轨、ATR 未异常飙升；触发：RSI 重回 30 上方、价格回到布林下轨之上。
卖出：RSI 接近 50–60、价格回归 EMA20、达到预设风险收益比。**必须受市场环境过滤**，不适用于强下跌趋势。

三套策略必须分别回测，不能因为组合后曲线更漂亮就认为有互补性。

### 四、市场环境过滤（作者认为这是提高胜率的关键）

| 市场状态 | SPY 条件 | 策略选择 |
|---|---|---|
| Bullish | SPY > SMA200，SMA50 > SMA200 | 趋势回调、突破 |
| Neutral | SPY 在 SMA200 附近震荡 | 减少交易，严格筛选 |
| Bearish | SPY < SMA200，SMA50 < SMA200 | 暂停普通做多信号 |
| High Volatility | VIX 明显升高 | 降低仓位，严格止损 |

可加市场广度：S&P 500 中高于 SMA50 / SMA200 的比例、A/D Line、52 周新高新低数量。
广度与 VIX 是**过滤条件**，不是预测顶底的工具。

### 五、买卖信号评分系统

不建议只显示 Buy/Sell，而是 0–100 评分。权重建议：

| 维度 | 权重 | 组成 |
|---|---|---|
| Trend Strength | 25 | EMA、SMA、ADX |
| Relative Strength | 25 | RS 1M/3M/6M/12M |
| Momentum | 20 | RSI、MACD |
| Volume | 15 | Volume Ratio、OBV |
| Market Regime | 15 | SPY 趋势、市场广度 |

等级：85–100 Strong Buy Setup；70–84 Buy Setup；55–69 Watch；40–54 Weak；0–39 Avoid。

**关键设计**：把评分拆成两个维度——**Quality Score**（股票本身趋势与相对强度质量）与
**Entry Score**（当前价格是否给出合理入场）。两者都达标才生成强买入信号。

| Quality | Entry | 结果 |
|---|---|---|
| 95 | 90 | Strong Buy |
| 95 | 45 | Watch / 等回调 |
| 55 | 90 | 不买，趋势质量不足 |
| 30 | 20 | Avoid |

### 六、如何验证真能跑赢 SPY

**测试股票池**：必须用历史成分股而非当前成分股（幸存者偏差）；覆盖 2015–2019、2020、2021、2022、
2023–2025 等多个市场周期。

**不能只看胜率**：策略 A 胜率 75%、平均盈利 3%、平均亏损 5% → 期望 `0.75×3% − 0.25×5% = 1%`；
策略 B 胜率 48%、平均盈利 12%、平均亏损 4% → 期望 `0.48×12% − 0.52×4% = 3.68%`。
胜率低但期望高，才是好策略。

**必须追踪**：Win Rate、Profit Factor、Expectancy、Average Win/Loss、CAGR、Max Drawdown、Sharpe、
Sortino、Alpha vs SPY、Beta、Exposure、Turnover、Average Holding Period。

尤其注意：只在牛市持仓、熊市空仓的策略，绝对收益可能不错，但不一定有选股 Alpha。
要同时比较策略 CAGR、SPY CAGR、两者回撤、Sharpe，以及控制 Beta 后的 Alpha。

**防过拟合**：In-Sample → Validation → Out-of-Sample → Walk-Forward → Paper Trading。
特别注意：不能用当天收盘数据生成信号又假设当天收盘成交；必须计入手续费、滑点、价差；
必须处理拆股、分红、退市；不能用未来才知道的成分股；不要测几千组参数只挑最好的那组。

### 七、MVP 范围

定位：**AI-free Quantitative Stock Signals**，纯技术分析的美股量化选股与交易信号系统；
第一版只做日线 / Swing（持仓 3–30 个交易日）。

核心模块优先级：Stock Screener(P0)、Buy Signals(P0)、Sell Signals(P0)、Stock Analysis(P0)、
Strategy Backtest(P0)、Market Regime(P0)、Watchlist(P0)、Alerts(P1)、Strategy Comparison(P1)、
Portfolio Simulator(P1)。

个股详情页展示：价格涨跌、Quality Score、Entry Score、交易状态、EMA20/50、SMA200、RSI/MACD/ADX、
相对 SPY 表现、近期买卖信号、观察区间与 ATR 风险位、对应策略的历史回测结果。

**Signal Performance History**（作者认为这是真正的差异化）：
「NVDA 历史上出现过 120 次类似的 Trend Pullback 信号，10/20/30 个交易日后盈利的比例、平均收益、
中位收益、最大不利变动（MAE）、最大有利变动（MFE）」，并展示样本数与置信区间，而不是一个漂亮的胜率。

### 八、技术栈建议

Next.js + Supabase/PostgreSQL + Python + pandas-ta/TA-Lib + vectorbt/Backtrader +
TradingView Lightweight Charts + Cron + Polygon/Tiingo/Alpaca。
注意数据商用与再分发许可。

### 九、推荐优先验证的策略 v1

Trend Following + Relative Strength + Pullback Entry：

| 参数 | 初始设置 |
|---|---|
| 股票池 | S&P 500 + Nasdaq 100 |
| 周期 | Daily |
| 趋势 | EMA20 > EMA50 > SMA200 |
| 相对强度 | RS 6M > SPY |
| 趋势强度 | ADX > 20 |
| 买入时机 | RSI 回调后重新突破 50 |
| 价格确认 | 收盘重新站上 EMA20 |
| 成交量 | 不明显异常萎缩 |
| 初始止损 | 2 × ATR |
| 追踪止损 | 3 × ATR |
| 持仓周期 | 3–30 个交易日，由退出规则决定 |
| 市场过滤 | SPY SMA200 + Market Breadth |

研发目标（不是承诺）：CAGR 高于 SPY、Win Rate 55–65%、Profit Factor > 1.5、Sharpe > 1.2、
最大回撤尽量低于 SPY、样本外多周期正期望。

### 十、作者认为最值得深挖的方向

不是用更多指标，而是建**历史信号统计数据库**：用户打开一只股票，看到的不是
「BUY — RSI 52, MACD Bullish」，而是「相似形态历史上出现 86 次，20 日后 63% 盈利，中位 +3.8%」。
必须用严格样本外验证，并披露样本数、区间、成本。

最后建议：先别写前端、别加指标，先做三件事——① 建三套独立策略；② 用 Python 统一回测并与 SPY 同条件比较；
③ 找出在不同市场环境中仍有效的策略，再决定产品用哪几个信号。

### 参考

- AQR – Time Series Momentum
- Momentum: What Do We Know 30 Years After Jegadeesh and Titman（Springer）
- CFA Institute – Technical Trading Revisited: False Discoveries, Persistence Tests, and Transaction Costs
- Point-in-Time Backtesting of Momentum-Trend Equity Strategies（MDPI）

---

## 与本项目实测的冲突（评估记录）

本项目的实测数据（400 只抽样、2017-08→2026-11、含组合级回测）与该提案的三处关键假设相反：

| 提案假设 | 本项目实测 |
|---|---|
| 入场时机（确认条件）能提高胜率 | 加确认后胜率 52.8%，**未确认的 53.8% 更高**；确认只改变点位，不增加方向信息 |
| 市场环境过滤是提高胜率的关键 | 加「SPY > 200 日线」过滤后 20 日超额从 −0.59% 恶化到 −1.16% |
| 趋势回调策略能到 55–65% 胜率 | 同族策略（站上 200 日线的回调榜）实测约 52%，超额 −0.44% |

仍然成立、值得吸收的部分：Quality/Entry 双分、ATR 追踪止损（把右尾留下：配对规则实测 66.2% 胜率、
单笔中位 +12.0%）、回测纪律（样本外 + 成本 + Profit Factor/Expectancy/MAE/MFE）。

不适用：Next.js/Supabase/付费行情源的技术栈（本项目为纯静态、免费数据）；三策略并行（回测面扩大三倍，
过拟合风险同步扩大）；55–65% 的胜率目标（会逼出过拟合）。
