# 数据源清单



------------------------------------------------------------------------

## 1. 数据可获得性总览

  ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------

  类别                     代表数据                                  推荐来源                               获取方式                 免费程度

  ------------------------ ----------------------------------------- -------------------------------------- ------------------------ ----------------------------------------

  美股价格与趋势           S&P 500、Nasdaq 100、Russell              Stooq、Yahoo Finance、FRED             CSV / 非官方库 / API     多数可免费研究使用；授权需核查
                           2000、收益率、均线、回撤                                                                                  

  波动率与期权情绪         VIX、VVIX、VIX9D、Put/Call、期权成交量    Cboe                                   官方历史文件、网页下载   部分免费；详细期权历史数据可能收费

  投资者情绪               AAII Bull/Bear、NAAIM、Investors          AAII、NAAIM 等                         网页、历史文件           当前值部分公开；完整历史可能付费
                           Intelligence                                                                                              

  期货仓位                 COT 多空持仓、净持仓、持仓变化            CFTC                                   官方 API / CSV           免费

  宏观经济                 CPI、失业率、就业、GDP、零售、ISM 等      FRED、BLS、BEA、ISM                    API / CSV                官方数据大多免费

  利率与收益率曲线         2Y、10Y、3M、期限利差、Fed Funds          FRED、U.S. Treasury                    API / CSV                免费

  流动性与央行资产负债表   Fed 总资产、准备金、TGA、RRP、M2          FRED、Federal Reserve、NY Fed          API / CSV                免费

  信用与金融压力           高收益债利差、投资级利差、NFCI、STLFSI    FRED、Chicago Fed、St. Louis Fed       API / CSV                免费

  市场宽度                 A/D Line、上涨下跌家数、52                NYSE、Nasdaq、行情数据商、成分股行情   下载 / 自行计算          部分免费，完整历史常有授权限制
                           周新高新低、站上均线比例                                                                                  

  杠杆与资金流             FINRA Margin Debt、ETF 流入流出           FINRA、ETF 发行商                      月度文件 / 页面          多数可免费查看；历史深度和再分发需核查

##   派生技术指标             RSI、MACD、均线偏离、动量、波动率、回撤   由价格数据自行计算                     Python / SQL             免费计算

------------------------------------------------------------------------

## 2. 美股价格、趋势与市场表现

这是最基础的数据层。原始行情可用于构建趋势、动量、回撤、市场宽度等大量衍生指标。

  --------------------------------------------------------------------------------------------------------------------------------------------

  数据项         可计算/观察的指标                     免费来源             入口/标识                 频率与注意事项

  -------------- ------------------------------------- -------------------- ------------------------- ----------------------------------------

  S&P 500 指数   日/月收益率、均线、动量、回撤         FRED、Stooq、Yahoo   FRED `SP500`；Stooq 指数  FRED `SP500`
                                                       Finance              CSV；Yahoo `^GSPC`        有历史覆盖限制，不应默认拥有完整 1980
                                                                                                      年以来日线

  Nasdaq         科技股风险偏好、相对强弱              Stooq、Yahoo Finance Yahoo `^IXIC`             日频；核查数据许可
  Composite                                                                                           

  Nasdaq 100     大型科技股趋势、相对 S&P 500 强弱     Stooq、Yahoo Finance Yahoo `^NDX`              日频

  Dow Jones      蓝筹股趋势                            Stooq、Yahoo Finance Yahoo `^DJI`              日频
  Industrial  
  Average                                                                                             

  Russell 2000   小盘股风险偏好、市场内部强弱          FRED、Stooq、Yahoo   FRED                      不同数据源的指数口径和覆盖不同
                                                       Finance              可查相关指数序列；Yahoo  
                                                                            `^RUT`                    

  NYSE Composite 交易所整体表现                        Stooq、Yahoo Finance Yahoo `^NYA`              日频

  S&P 500        市场宽度、上涨/下跌家数、均线覆盖率   成分股历史行情源     成分股 ticker 列表 + 行情 需要处理成分股历史变更，避免幸存者偏差
  成分股行情                                                                API                       

##   SPY / QQQ /    价格趋势、成交量、相对强弱            Yahoo Finance、Stooq `SPY`、`QQQ`、`IWM`       ETF 可作为指数代理，但不等同于指数本身
  IWM 等 ETF                                                                                          

### 可由价格数据自行计算的衍生指标

  派生指标                      计算思路                        用途

  ----------------------------- ------------------------------- ---------------

  1M / 3M / 6M / 12M 收益率     `P(t) / P(t-n) - 1`             短中长期动量
  50 日 / 100 日 / 200 日均线   对收盘价滚动求均值              趋势状态
  价格相对 200 日均线偏离       `Close / MA200 - 1`             趋势强弱
  均线排列                      MA50 与 MA200 的相对位置        多空趋势
  RSI(14)                       Wilder RSI                      超买超卖/动量
  MACD                          EMA(12)-EMA(26) 及信号线        趋势动量
  年化历史波动率                日收益率标准差 × √252           已实现风险
  最大回撤                      相对历史滚动峰值的跌幅          下行风险
  52 周收益率                   当前价相对 52 周前价格          中期趋势
  价格新高/新低                 是否突破滚动 252 交易日高低点   趋势扩散

来源： - [FRED](https://fred.stlouisfed.org/) - [FRED API
文档](https://fred.stlouisfed.org/docs/api/fred/) -
[Stooq](https://stooq.com/) - [Yahoo
Finance](https://finance.yahoo.com/)

**授权提醒：** Yahoo Finance 常用的 `yfinance`
是非官方接口/开源工具，不应视为 Yahoo 提供的稳定商业
API。Stooq、指数供应商及交易所数据也需分别核查自动化访问、商业展示和再分发条款。

------------------------------------------------------------------------

## 3. 波动率、期权市场与尾部风险

这一类能反映市场对未来风险的定价。Cboe 是优先考虑的官方来源。

  ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

  数据项          含义/用途                      来源           获取入口                                                                            免费情况

  --------------- ------------------------------ -------------- ----------------------------------------------------------------------------------- --------------------------------------

  VIX             S&P 500 期权隐含的约 30        Cboe           [VIX 历史数据](https://www.cboe.com/tradable-products/vix/vix-historical-data)      日度历史数据可下载
                  天预期波动率                                                                                                                      

  VVIX            VIX 本身的隐含波动率           Cboe           Cboe Volatility Indices                                                             历史数据部分可下载

  VIX9D           短期限隐含波动率               Cboe           Cboe Volatility Indices                                                             部分历史数据可下载

  SKEW            市场对尾部风险的期权定价指标   Cboe           Cboe 指数数据                                                                       可查看/部分下载，核查数据条款

  Put/Call        看跌期权与看涨期权成交量比     Cboe           [Cboe                                                                               可用历史档案有范围限制
  Ratio（总量）                                                 历史市场统计](https://www.cboe.com/us/options/market_statistics/historical_data/)   

  Equity Put/Call 股票期权情绪                   Cboe           同上                                                                                历史档案可用性需核查
  Ratio                                                                                                                                             

  Index Put/Call  指数期权情绪                   Cboe           同上                                                                                历史档案可用性需核查
  Ratio                                                                                                                                             

  期权成交量      市场对冲/投机活跃度            Cboe           Cboe Historical Options Data                                                        汇总数据部分可用；细颗粒数据可能收费

##   VIX Futures     波动率期限结构、风险对冲需求   Cboe           Cboe VIX Futures 历史数据                                                           详细历史数据可能需要付费
  价格/持仓                                                                                                                                         

### 可间接计算的衍生指标

- VIX 变化率：`VIX(t) / VIX(t-1) - 1`
- VIX 分位数：当前 VIX 在过去 1 年、3 年、5 年历史分布中的百分位。
- VIX 期限结构：近月与远月 VIX 期货价格差；需要对应期货合约数据。
- Put/Call 极端程度：滚动 Z-score 或历史分位数。
- 已实现波动率与 VIX 差值：衡量隐含风险定价相对已实现风险的溢价。

官方入口： - [Cboe VIX
历史数据](https://www.cboe.com/tradable-products/vix/vix-historical-data) -
[Cboe Historical Options
Data](https://www.cboe.com/us/options/market_statistics/historical_data/)

------------------------------------------------------------------------

## 4. 投资者情绪与机构风险偏好

  ---------------------------------------------------------------------------------------------------------------------------------------------------------------------

  数据项          含义                            来源           入口                                                 免费情况/限制

  --------------- ------------------------------- -------------- ---------------------------------------------------- -------------------------------------------------

  AAII Bullish %  散户看涨比例                    AAII           [当前调查](https://www.aaii.com/sentimentsurvey)     当前及近期数据公开

  AAII Neutral %  散户中性比例                    AAII           同上                                                 当前及近期数据公开

  AAII Bearish %  散户看跌比例                    AAII           同上                                                 当前及近期数据公开

  AAII Bull-Bear  看涨比例减看跌比例              自行计算       `Bullish % - Bearish %`                              免费计算；完整历史下载需要会员
  Spread                                                                                                              

  NAAIM Exposure  主动投资经理股票敞口            NAAIM          [NAAIM](https://www.naaim.org/)                      公开页面可查近期信息；历史数据与使用条款需核查
  Index                                                                                                               

  Investors       投资通讯作者/顾问看多看空比例   Investors      [Investors                                           通常属于订阅数据，不作为零成本核心依赖
  Intelligence                                    Intelligence   Intelligence](https://investorsintelligence.com/)  
  Sentiment                                                                                                           

  CNN Fear &      多因子市场情绪指数              CNN            [Fear &                                              页面可查看；无稳定官方免费
  Greed Index                                                    Greed](https://www.cnn.com/markets/fear-and-greed)   API，抓取和再分发需核查

  Google Trends   搜索行为变化                    Google Trends  [Google Trends](https://trends.google.com/trends/)   可免费查询；数据为抽样/归一化值，非直接资金情绪
  金融关键词                                                                                                          

##   新闻/社媒情绪   市场新闻与讨论的情绪分布        GDELT 等       [GDELT](https://www.gdeltproject.org/)               可免费研究；需要自行构建分类与情绪模型

### AAII 特别说明

AAII 调查自 1987
年开始，每周发布个人投资者对未来六个月股市方向的看法。网站展示当前及近期数据，完整历史数据下载需要会员资格。

因此： - 低成本
MVP：抓取并保存每周公开发布的新数据，逐步积累自己的历史序列。 -
长历史回测：购买历史数据授权/会员，或使用其他公开情绪代理。 -
不要把近期网页可见数据误认为完整历史数据永久免费开放。

参考： - [AAII Sentiment Survey](https://www.aaii.com/sentimentsurvey) -
[AAII 历史结果](https://www.aaii.com/sentimentsurvey/sent_results)

------------------------------------------------------------------------

## 5. CFTC COT 期货持仓与投机仓位

**推荐优先级很高：官方数据、免费、可通过 API 查询。**

CFTC Commitments of
Traders（COT）报告提供期货市场大型交易者的多空持仓分类。对于股指期货，可重点观察
E-mini S&P 500、Nasdaq 100 等相关合约。

  原始字段/数据                  可构建指标         解释

  ------------------------------ ------------------ ----------------------

  Noncommercial Long             投机者多头         投机资金多头规模
  Noncommercial Short            投机者空头         投机资金空头规模
  Commercial Long / Short        商业机构多空头寸   对冲类参与者仓位
  Asset Manager Long / Short     资产管理机构仓位   机构资金方向
  Leveraged Funds Long / Short   杠杆基金仓位       更偏交易型资金方向
  Open Interest                  未平仓合约         市场总持仓规模
  Spreading                      套利/价差头寸      区分方向性与价差交易

### 推荐自行计算

1. 净持仓：`Net Position = Long - Short`
2. 净持仓占比：`Net Ratio = (Long - Short) / Open Interest`
3. 周变化：`Net Change = Net(t) - Net(t-1)`
4. 52 周净持仓 Z-score：衡量仓位是否处于历史极端。
5. 净持仓历史百分位：观察投机资金拥挤程度。
6. 多头/空头总持仓变化：区分新开仓与平仓趋势（需结合 OI 解释）。

### 官方数据入口

- [CFTC Market Data](https://www.cftc.gov/MarketReports/index.htm)
- [CFTC COT Public Reporting Environment
用户指南](https://publicreporting.cftc.gov/stories/s/COT-Help/p2fg-u73y/)
- [CFTC COT
解释说明](https://www.cftc.gov/MarketReports/CommitmentsofTraders/ExplanatoryNotes/index.htm)

CFTC 的 Public Reporting Environment 支持 API、筛选和
CSV/RDF/RSS/TSV/XML
下载。报告通常在周五发布，反映周二的持仓情况，因此必须保存报告日期和实际发布时间，不能把它当成实时数据。

------------------------------------------------------------------------

## 6. 宏观经济：增长、通胀、就业与商业周期

**首选：FRED API。** FRED API 免费申请
Key，可查询大量美国经济时间序列。部分 FRED
数据来自其他机构，商业再分发许可需逐条检查。

### 6.1 通胀

  指标             FRED Series ID           频率   可衍生指标

  ---------------- ------------------------ ------ ------------------

  CPI 全部项目     `CPIAUCSL`               月     YoY、MoM
  核心 CPI         `CPILFESL`               月     核心通胀 YoY
  PCE 价格指数     `PCEPI`                  月     PCE YoY
  核心 PCE         `PCEPILFE`               月     核心 PCE YoY
  生产者价格指数   `PPIACO` 等系列          月     PPI YoY
  进口价格指数     可在 FRED 搜索相关系列   月     进口成本压力
  通胀预期         `T5YIE`、`T10YIE`        日     市场隐含通胀预期

### 6.2 就业

  指标                 FRED Series ID    频率   用途

  -------------------- ----------------- ------ --------------------

  失业率               `UNRATE`          月     就业周期
  非农就业人数         `PAYEMS`          月     就业增长
  初次申请失业金人数   `ICSA`            周     劳动力市场边际变化
  持续申领失业金人数   `CCSA`            周     失业持续性
  平均时薪             `CES0500000003`   月     工资通胀
  职位空缺             `JTSJOL`          月     劳动力需求
  劳动参与率           `CIVPART`         月     劳动力供给

### 6.3 经济增长与消费

  指标               FRED Series ID           频率   用途

  ------------------ ------------------------ ------ -------------------

  名义 GDP           `GDP`                    季     经济规模
  实际 GDP           `GDPC1`                  季     实际经济增长
  实际个人消费支出   `PCEC96`                 月     消费需求
  零售销售           `RSAFS`                  月     消费景气
  工业生产指数       `INDPRO`                 月     工业周期
  制造业新订单       可在 FRED 搜索相关系列   月     制造业需求
  ISM PMI            ISM 官方发布             月     制造业/服务业景气

ISM PMI 的完整数据不应默认全部由 FRED 免费提供；可使用 ISM
公开发布的当期报告，长期历史数据需核查授权。

### 6.4 经济衰退与领先指标

  ------------------------------------------------------------------------

  指标                    FRED Series ID          用途

  ----------------------- ----------------------- ------------------------

  Sahm Rule Recession     `SAHMREALTIME`          失业率变化的衰退信号
  Indicator                                       

  OECD Composite Leading  OECD 数据平台           领先经济周期
  Indicator                                       

  Conference Board LEI    Conference Board        美国领先经济指标

##   CFNAI                   `CFNAI`                 芝加哥联储全国活动指数

Conference Board LEI
等数据可能有订阅或使用限制；不应将所有经济领先指标都视为免费开放 API。

官方入口： - [FRED](https://fred.stlouisfed.org/) - [FRED API
文档](https://fred.stlouisfed.org/docs/api/fred/) - [BLS
API](https://www.bls.gov/developers/) - [BEA
API](https://apps.bea.gov/api/) - [ISM](https://www.ismworld.org/)

------------------------------------------------------------------------

## 7. 利率、收益率曲线与货币政策

  指标                   FRED Series ID   频率   用途

  ---------------------- ---------------- ------ ------------------------

  联邦基金有效利率       `FEDFUNDS`       月     货币政策
  2 年期国债收益率       `DGS2`           日     短中期利率预期
  5 年期国债收益率       `DGS5`           日     中期利率
  10 年期国债收益率      `DGS10`          日     长期利率
  30 年期国债收益率      `DGS30`          日     长期融资成本
  3 个月国债收益率       `DGS3MO`         日     短端利率
  10Y-2Y 利差            `T10Y2Y`         日     期限曲线倒挂
  10Y-3M 利差            `T10Y3M`         日     衰退预警
  10Y-联邦基金利率利差   `T10YFF`         日     政策利率与长端利率关系
  30 年房贷利率          `MORTGAGE30US`   周     房地产融资条件

### 可衍生计算

- 2Y-10Y 曲线斜率：`DGS10 - DGS2`
- 3M-10Y 曲线斜率：`DGS10 - DGS3MO`
- 利率变化：1M、3M、6M 变化值。
- 利率波动率：滚动标准差。
- 曲线倒挂持续时间：连续低于 0 的天数/月数。
- 实际利率代理：名义国债收益率减市场通胀预期（如 `DFII10` 或 breakeven
系列）。

来源： - [FRED](https://fred.stlouisfed.org/) - [U.S. Treasury Fiscal
Data](https://fiscaldata.treasury.gov/) - [Treasury Yield Curve
Rates](https://home.treasury.gov/resource-center/data-chart-center/interest-rates)

------------------------------------------------------------------------

## 8. 流动性、货币供应与美联储资产负债表

  ----------------------------------------------------------------------------

  数据              FRED Series ID /  频率              说明
                    来源                                

  ----------------- ----------------- ----------------- ----------------------

  Fed 总资产        `WALCL`           周                美联储资产负债表规模

  M2 货币供应       `M2SL`            月                广义货币

  银行准备金余额    `WRESBAL`         周                银行体系准备金

  Treasury General  FRED 可查         周                财政部在 Fed
  Account           `WTREGEN`                           的账户余额
                    等相关序列                          

  ON RRP            FRED 可查         日                隔夜逆回购余额
                    `RRPONTSYD`  
                    等相关序列                          

  贴现窗口借款      FRED 搜索相关系列 周                银行流动性压力

  Fed 证券持有量    FRED / H.4.1      周                QE/QT 相关

##   美元指数代理      `DTWEXBGS`        日                美元广义贸易加权指数

### 可衍生指标

1. Fed 资产负债表 4 周、13 周和 52 周变化率。
2. M2 YoY、3M 年化增长率。
3. 银行准备金变化率。
4. 净流动性代理：`Fed Total Assets - TGA - ON RRP`。
5. 净流动性代理的 4 周/13 周变化。

**重要：** `Fed Assets - TGA - ON RRP`
是市场常用的流动性代理，不是美联储官方定义的单一流动性指标。不同数据系列单位、发布时间和修订情况必须对齐；不能直接将不同频率的最新值相减而不处理日期。

来源： - [FRED](https://fred.stlouisfed.org/) - [Federal Reserve
H.4.1](https://www.federalreserve.gov/releases/h41/) - [New York Fed
Markets Data](https://markets.newyorkfed.org/)

------------------------------------------------------------------------

## 9. 信用利差、金融压力与金融条件

  --------------------------------------------------------------------------------------------------------------

  指标                       FRED Series ID     频率              解释

  -------------------------- ------------------ ----------------- ----------------------------------------------

  美国高收益债期权调整利差   `BAMLH0A0HYM2`     日                高风险企业信用风险溢价

  美国投资级企业债 OAS       `BAMLC0A0CM`       日                投资级信用风险

  BBB 企业债收益率           FRED 可查相关系列  日/月             企业融资成本

  St. Louis Fed Financial    `STLFSI4`          周                金融市场压力
  Stress Index                                                    

  Chicago Fed NFCI           `NFCI`             周                金融条件松紧

  Adjusted NFCI              `ANFCI`            周                调整后的金融条件

  TED Spread                 FRED               日                银行间融资压力代理，部分历史序列可能停止更新
                         可查历史相关系列                     

  --------------------------------------------------------------------------------------------------------------

### 可衍生指标

- 高收益债 OAS 的 1M/3M 变化。
- 信用利差历史百分位和 Z-score。
- 信用利差与 VIX 的联合极端信号。
- NFCI/STLFSI 的滚动变化率。
- 投资级与高收益债利差差值。

来源： - [FRED](https://fred.stlouisfed.org/) - [Chicago Fed
NFCI](https://www.chicagofed.org/research/data/nfci/current-data) -
[St. Louis Fed Financial Stress
Index](https://fred.stlouisfed.org/series/STLFSI4)

------------------------------------------------------------------------

## 10. 市场宽度、内部结构与涨跌扩散

市场宽度不是只看 S&P 500
指数涨跌，而是观察上涨是否由大多数股票参与，还是少数大型权重股推动。

  ---------------------------------------------------------------------------------

  数据项            计算方式             数据源            免费可行性

  ----------------- -------------------- ----------------- ------------------------

  NYSE Advance /    上涨家数 - 下跌家数  NYSE / 行情供应商 历史完整数据可能受限
  Decline                                                  

  Advance-Decline   每日净上涨家数累积   NYSE              有原始数据即可自行计算
  Line                                   上涨/下跌家数     

  Nasdaq Advance /  Nasdaq 上涨家数 -    Nasdaq /          需核查历史下载和授权
  Decline           下跌家数             行情供应商        

  52 周新高数量     当日创新 52          成分股行情        自行计算
                    周高点的股票数                         

  52 周新低数量     当日创新 52          成分股行情        自行计算
                    周低点的股票数                         

  新高减新低        New Highs - New Lows 同上              自行计算

  高于 50           成分股中 Close     成分股行情        自行计算
  日均线比例        MA50 的比例                            

  高于 200          成分股中 Close     成分股行情        自行计算
  日均线比例        MA200 的比例                           

  等权 S&P 500 /    RSP / SPY 相对表现   ETF 行情          可用 ETF 价格代理
  市值加权 S&P 500                                         

  小盘股 /          IWM / SPY            ETF 行情          可自行计算
  大盘股相对强弱                                           

##   周期股 /          XLY/XLP、XLI/XLU 等  ETF 行情          可自行计算
  防御股相对强弱                                           

### 实施注意

市场宽度最好使用当时有效的历史成分股名单。若拿今天的 S&P 500 成分股回算
20 年前的市场宽度，会产生幸存者偏差。

如果拿不到完整 NYSE/Nasdaq 历史涨跌家数，可先用 S&P 500
成分股构建一个覆盖率较窄但可控的代理指标，并在产品中明确标注口径。

------------------------------------------------------------------------

## 11. 杠杆、融资与资金流向

  ---------------------------------------------------------------------------------------------------------------------------------------

  数据项               来源              获取方式                                                                  用途

  -------------------- ----------------- ------------------------------------------------------------------------- ----------------------

  FINRA Margin Debt    FINRA             [Margin                                                                   投资者融资余额
                                         Statistics](https://www.finra.org/investors/insights/margin-statistics)   

  Free Credit Balances FINRA             同上                                                                      客户账户可用现金代理

  Debit Balances in    FINRA             同上                                                                      融资买入规模
  Margin Accounts                                                                                                  

  SPY / QQQ / IWM      ETF               页面/数据下载                                                             股票资产资金流
  资金流               发行商、ETF.com  
                       等                                                                                          

  股票基金周度资金流   ICI               [ICI](https://www.ici.org/research/stats)                                 股票基金资金配置

##   ETF 持仓变化         ETF 发行商        每日持仓文件                                                              资金配置和资产变化

### 可衍生指标

- Margin Debt 月环比、同比。
- Margin Debt / S&P 500 市值（需要市值数据）。
- ETF 净流入 / 资产管理规模。
- 股票 ETF 与债券 ETF 资金流差值。
- 融资余额增长与市场收益率的背离。

注意 ETF 的价格上涨会让 AUM
增长，不代表发生了同等金额的资金净流入。应尽量使用发行商披露的 shares
outstanding / flows，而不是简单用 AUM 变化替代资金流。

------------------------------------------------------------------------

## 12. 其他可选的风险偏好代理

这些数据并非必需，但可以在后续版本扩展：

  ------------------------------------------------------------------------------------------------------

  数据                        来源               可观察内容               备注

  --------------------------- ------------------ ------------------------ ------------------------------

  美元广义指数                FRED `DTWEXBGS`    美元强弱、全球金融条件   免费

  黄金价格                    Stooq / Yahoo /    避险需求                 价格代理
                              FRED 可用系列                               

  美债 ETF（TLT/IEF/SHY）     ETF 行情           久期偏好、利率风险       价格代理

  高收益债 ETF（HYG/JNK）     ETF 行情           信用风险偏好             价格代理，不等于 OAS

  投资级债 ETF（LQD）         ETF 行情           企业债风险偏好           价格代理

  铜/黄金比率                 铜、黄金价格       增长预期代理             自行计算

  周期/防御行业比率           XLY/XLP、XLI/XLU   风险偏好与经济预期       自行计算

  半导体/大盘比率             SOXX/SPY 等        科技周期强弱             自行计算

##   全球金融条件/美元融资代理   FRED、BIS 等       全球风险环境             部分数据频率低、发布时间滞后

------------------------------------------------------------------------

## 13. 建议的数据源优先级

### A 级：先接入，适合零成本 MVP

  -----------------------------------------------------------------------------------------------------

  来源              数据                                     API/下载          备注

  ----------------- ---------------------------------------- ----------------- ------------------------

  FRED              宏观、利率、流动性、信用利差、部分指数   免费 API Key      数据覆盖广，优先级最高

  CFTC              COT 持仓                                 官方 API / CSV    免费、结构化

  Cboe              VIX、部分波动率指数                      官方历史下载      期权细节数据可能收费

  FINRA             Margin Debt                              月度页面/文件     免费查看

  Stooq             指数/ETF 历史行情                        CSV               适合原型，核查商业许可

##   AAII              最新情绪调查                             网页              完整历史数据需会员

### B 级：第二阶段补充

  来源            数据                         原因

  --------------- ---------------------------- ----------------------------------

  BLS             CPI、就业、工资              官方原始宏观数据
  BEA             GDP、PCE、收入               官方国民经济账户
  NYSE / Nasdaq   市场宽度                     数据口径和历史获取需要进一步核查
  ICI             基金资金流                   周度/定期资金配置
  New York Fed    RRP、市场操作数据            补充流动性数据
  U.S. Treasury   国债发行、收益率、现金余额   补充利率与财政流动性

### C 级：可选，注意付费或授权

  来源                         数据                    原因

  ---------------------------- ----------------------- --------------------------

  AAII 历史数据                完整情绪历史            会员限制
  Investors Intelligence       顾问情绪                订阅数据
  NAAIM                        机构股票敞口历史        历史与授权限制
  交易所历史行情               完整涨跌家数/期权逐笔   可能需要许可或付费
  S&P Dow Jones Indices        S&P 500 官方指数数据    商业展示/再分发许可
  Bloomberg / LSEG / FactSet   综合金融数据            成本高，不适合零成本 MVP

------------------------------------------------------------------------

## 14. 自建 Bull & Bear 指标：建议的最小数据集

如果目标是做一个可解释、可回测的独立美国市场牛熊指数，第一版不需要把所有数据接入。建议先使用以下
12--15 个变量：

  维度       指标                                来源         建议频率

  ---------- ----------------------------------- ------------ ----------

  趋势       S&P 500 12M 动量                    行情源       月
  趋势       S&P 500 相对 200 日均线             行情源       月
  趋势       Nasdaq 100 相对 S&P 500             行情源       月
  波动率     VIX 历史百分位                      Cboe         月
  波动率     VIX 3M 变化                         Cboe         月
  情绪       AAII Bull-Bear Spread               AAII         周/月
  仓位       E-mini S&P 500 COT 净持仓 Z-score   CFTC         周/月
  信用       High Yield OAS                      FRED         月
  金融压力   NFCI 或 STLFSI4                     FRED         周/月
  利率       10Y-2Y 利差                         FRED         月
  就业       Sahm Rule / 失业率变化              FRED         月
  流动性     Fed 净流动性代理变化                FRED         月
  杠杆       FINRA Margin Debt 同比              FINRA        月
  市场宽度   S&P 500 成分股高于 200 日均线比例   成分股行情   月
  风险偏好   HYG / TLT 或 RSP / SPY 相对强弱     ETF 行情     月

### 一个可解释的评分结构（仅为自建模型建议，不是 MacroMicro 公式）

  子维度               初始权重

  ------------------ ----------

  市场趋势                  25%
  市场风险/波动率           20%
  投资者情绪与仓位          20%
  宏观经济与信用            20%
  流动性与杠杆              15%

将各变量先转成统一方向的历史百分位或
Z-score，再聚合为子维度分数。必须先统一方向：例如
VIX、信用利差、金融压力上升通常代表风险恶化，不能直接把高数值当成牛市高分。

不建议第一版就用机器学习模型追求"预测准确率"。先用透明规则和滚动样本外回测，检查不同市场周期的稳定性。

------------------------------------------------------------------------

## 15. 数据工程要求：避免回测结果虚高

这类指标最大的技术风险往往不是缺少数据，而是时间戳处理错误。

1. **按真实发布日期对齐。** 例如 COT

   周二持仓通常周五才发布；回测周三时不能提前使用。
2. **保留观察日期与发布日期。** 每条记录至少有

   `observation_date`、`release_date`、`retrieved_at`。
3. **处理历史修订。** GDP、就业、CPI

   等可能修订。若做严格历史回测，应保存 vintage / 实时版本数据。
4. **频率统一。**

   日、周、月数据转换为月度时，明确使用月末值、月均值或当月最后一个已发布值。
5. **不前视。**

   月度指数若在下月第一个周五发布，不能把该数值用于上个月尚未发布的交易决策。
6. **处理缺失值。**

   不要简单用未来值填补过去；对尚未发布的变量应沿用当时可获得的最近值或标记缺失。
7. **避免幸存者偏差。**

   市场宽度回测需使用历史成分股，而不是当前成分股回填历史。
8. **数据许可独立审查。** 免费查看、免费

   API、允许个人研究、允许商业展示和允许再分发是不同权限。

建议统一的数据表字段：

```text
series_id
series_name
source
observation_date
release_date
retrieved_at
frequency
value
unit
is_revised
license_note
```

------------------------------------------------------------------------

## 16. 关键官方来源链接

### 核心数据

- [FRED 数据库](https://fred.stlouisfed.org/)
- [FRED API 文档](https://fred.stlouisfed.org/docs/api/fred/)
- [CFTC COT
报告](https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm)
- [CFTC Public Reporting
Environment](https://publicreporting.cftc.gov/)
- [Cboe VIX
历史数据](https://www.cboe.com/tradable-products/vix/vix-historical-data)
- [Cboe
历史期权市场统计](https://www.cboe.com/us/options/market_statistics/historical_data/)
- [AAII 投资者情绪调查](https://www.aaii.com/sentimentsurvey)
- [AAII
情绪历史数据](https://www.aaii.com/sentimentsurvey/sent_results)
- [FINRA Margin
Statistics](https://www.finra.org/investors/insights/margin-statistics)

### 宏观官方来源

- [BLS API](https://www.bls.gov/developers/)
- [BEA API](https://apps.bea.gov/api/)
- [Federal Reserve
H.4.1](https://www.federalreserve.gov/releases/h41/)
- [New York Fed Markets Data](https://markets.newyorkfed.org/)
- [U.S. Treasury Fiscal Data](https://fiscaldata.treasury.gov/)
- [Chicago Fed
NFCI](https://www.chicagofed.org/research/data/nfci/current-data)
- [ICI Research & Statistics](https://www.ici.org/research/stats)

------------------------------------------------------------------------
