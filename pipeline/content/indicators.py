"""What each indicator is called on its own page: the words people search for, not the short names
used inside the workspace. One line each: id | heading and title | the same thing inside a sentence."""

LINES = """
spx | S&P 500 Index | the S&P 500
ndx | Nasdaq 100 Index | the Nasdaq 100
rut | Russell 2000 Index | the Russell 2000
dji | Dow Jones Industrial Average | the Dow Jones Industrial Average
nya | NYSE Composite Index | the NYSE Composite
spx_ma200_dev | S&P 500 vs 200-Day Moving Average | the S&P 500's distance from its 200-day moving average
spx_ma50_200 | S&P 500 Golden Cross and Death Cross | the gap between the S&P 500's 50-day and 200-day averages
spx_mom_12m | S&P 500 12-Month Return | the S&P 500's 12-month return
spx_dd | S&P 500 Drawdown From All-Time High | the S&P 500's drawdown from its all-time high
spx_rsi | S&P 500 RSI | the S&P 500's 14-day RSI
spx_range | S&P 500 52-Week Range | the S&P 500's place in its 52-week range
ndx_spx | Nasdaq 100 vs S&P 500 | the Nasdaq 100 to S&P 500 ratio
rut_spy | Small Caps vs Large Caps | the ratio of small caps to large caps
rv20 | S&P 500 Realized Volatility | the S&P 500's 20-day realized volatility
vix | VIX Index | the VIX
vix_pctl | VIX Percentile Rank | the VIX's five-year percentile rank
vix_term | VIX Term Structure (VIX/VIX3M) | the VIX to VIX3M ratio
vvix | VVIX Index | the VVIX
skew | Cboe SKEW Index | the SKEW index
vix9d | VIX9D: 9-Day VIX | the 9-day VIX
vix1d | VIX1D: 1-Day VIX | the 1-day VIX
vol_premium | Volatility Risk Premium | the volatility risk premium
move | MOVE Index: Bond Market Volatility | the MOVE index
breadth_200 | Stocks Above 200-Day Moving Average | the share of US stocks above their 200-day average
breadth_50 | Stocks Above 50-Day Moving Average | the share of US stocks above their 50-day average
ad_net | Advancing Minus Declining Stocks | the 10-day average of advancing minus declining stocks
nh_nl | 52-Week Highs Minus Lows | the number of new 52-week highs minus new lows
ad_line | Advance-Decline Line | the advance-decline line
rsp_spy | Equal Weight vs Market Cap S&P 500 | the equal-weight to market-cap S&P 500 ratio
cot_es_net | S&P 500 Futures Positioning (COT) | the net speculative position in S&P 500 futures
cot_es_z | S&P 500 Futures Positioning Z-Score | the Z-score of S&P 500 futures positioning
cot_nq_net | Nasdaq 100 Futures Positioning (COT) | the net speculative position in Nasdaq 100 futures
cot_vix_net | VIX Futures Positioning (COT) | the net speculative position in VIX futures
cot_zn_net | 10-Year Treasury Futures Positioning | the net speculative position in 10-year Treasury futures
hyg_tlt | High-Yield Bonds vs Treasuries (HYG/TLT) | the HYG to TLT ratio
xly_xlp | Consumer Discretionary vs Staples (XLY/XLP) | the XLY to XLP ratio
margin_debt | Margin Debt (FINRA) | US margin debt
dgs10 | 10-Year Treasury Yield | the 10-year Treasury yield
dgs2 | 2-Year Treasury Yield | the 2-year Treasury yield
dgs3mo | 3-Month Treasury Bill Rate | the 3-month Treasury bill rate
dgs30 | 30-Year Treasury Yield | the 30-year Treasury yield
t10y2y | 10-Year Minus 2-Year Treasury Spread | the 10-year minus 2-year Treasury spread
t10y3m | 10-Year Minus 3-Month Treasury Spread | the 10-year minus 3-month Treasury spread
real10 | 10-Year Real Yield (TIPS) | the 10-year real yield
be10 | 10-Year Breakeven Inflation Rate | the 10-year breakeven inflation rate
be5 | 5-Year Breakeven Inflation Rate | the 5-year breakeven inflation rate
mortgage30 | 30-Year Mortgage Rate | the average 30-year mortgage rate
fedfunds | Fed Funds Rate | the effective fed funds rate
curve_inv | Yield Curve Inversion Length | the length of the current yield curve inversion
term_premium | 10-Year Treasury Term Premium | the 10-year term premium
sofr | SOFR Rate | SOFR
cpi_yoy | US Inflation Rate (CPI) | the US inflation rate
core_cpi_yoy | Core Inflation Rate (Core CPI) | the core CPI inflation rate
pce_yoy | PCE Inflation Rate | the PCE inflation rate
core_pce_yoy | Core PCE Inflation Rate | the core PCE inflation rate
ppi_yoy | Producer Price Index (PPI) | annual producer price inflation
wage_yoy | US Wage Growth | annual US wage growth
sticky_yoy | Sticky Price CPI | the sticky-price inflation rate
median_cpi_yoy | Median CPI | the median CPI inflation rate
t5yifr | 5-Year, 5-Year Forward Inflation | the 5-year, 5-year forward inflation rate
mich_exp | Consumer Inflation Expectations | the inflation rate consumers expect over the next year
food_cpi_yoy | US Food Inflation Rate | the US food inflation rate
gas_price | US Gas Prices | the average US gas price
nfp_chg | Nonfarm Payrolls: US Jobs Added | the three-month average of US jobs added
unrate | US Unemployment Rate | the US unemployment rate
payems_yoy | US Job Growth | annual US job growth
icsa | Initial Jobless Claims | the four-week average of initial jobless claims
ccsa | Continuing Jobless Claims | the number of continuing jobless claims
jolts | US Job Openings (JOLTS) | the number of US job openings
civpart | Labor Force Participation Rate | the US labor force participation rate
gdp_yoy | US GDP Growth Rate (Year Over Year) | annual US GDP growth
gdp_qoq | US GDP Growth Rate (Quarterly) | the annualized US GDP growth rate
gdpnow | GDPNow: Atlanta Fed GDP Forecast | the GDPNow estimate
u6rate | U-6 Unemployment Rate | the U-6 unemployment rate
savings_rate | US Personal Savings Rate | the US personal savings rate
durable_yoy | Durable Goods Orders | annual growth in durable goods orders
capacity_util | Capacity Utilization Rate | US capacity utilization
empire_mfg | Empire State Manufacturing Index | the Empire State Manufacturing Index
philly_mfg | Philadelphia Fed Manufacturing Index | the Philadelphia Fed Manufacturing Index
building_permits | US Building Permits | the annual rate of US building permits
new_home_sales | US New Home Sales | the annual rate of US new home sales
home_price_yoy | US Home Price Growth (FHFA) | annual US home price growth
corp_profits_yoy | US Corporate Profit Growth | annual growth in US corporate profits
pce_real_yoy | Real Consumer Spending Growth | annual growth in real consumer spending
rsafs_yoy | US Retail Sales Growth | annual growth in US retail sales
indpro_yoy | US Industrial Production Growth | annual growth in US industrial production
capex_orders | Core Capital Goods Orders | annual growth in core capital goods orders
housing_starts | US Housing Starts | the annual rate of US housing starts
cfnai | Chicago Fed National Activity Index | the Chicago Fed National Activity Index
recession_prob | US Recession Probability | the modelled US recession probability
sahm | Sahm Rule Recession Indicator | the Sahm rule indicator
umcsent | Michigan Consumer Sentiment Index | the Michigan consumer sentiment index
walcl | Fed Balance Sheet | the size of the Fed's balance sheet
wresbal | Bank Reserves at the Fed | the amount of bank reserves at the Fed
rrp | Overnight Reverse Repo (ON RRP) | the amount in the Fed's overnight reverse repo facility
tga | Treasury General Account (TGA) | the Treasury General Account balance
netliq | Fed Net Liquidity | Fed net liquidity
netliq_chg | Fed Net Liquidity Change | the 13-week change in Fed net liquidity
m2_yoy | M2 Money Supply Growth | annual M2 money supply growth
nfci | Chicago Fed Financial Conditions Index | the Chicago Fed Financial Conditions Index
stlfsi | St. Louis Fed Financial Stress Index | the St. Louis Fed Financial Stress Index
dxy | US Dollar Index (Broad) | the broad US dollar index
hy_oas | High-Yield Bond Spread | the US high-yield bond spread
ig_oas | Investment-Grade Bond Spread | the US investment-grade bond spread
bbb_oas | BBB Corporate Bond Spread | the BBB corporate bond spread
hy_ig | Junk vs Investment-Grade Spread | the gap between high-yield and investment-grade spreads
cc_delinq | Credit Card Delinquency Rate | the US credit card delinquency rate
lending_standards | Bank Lending Standards (SLOOS) | the net share of US banks tightening loan standards
buffett | Buffett Indicator: Market Cap to GDP | the Buffett indicator
cape | Shiller PE Ratio (CAPE) | the Shiller PE ratio
spx_pe | S&P 500 PE Ratio | the S&P 500's PE ratio
debt_gdp | US Debt to GDP Ratio | the US debt to GDP ratio
oil | WTI Crude Oil Price | the WTI crude oil price
brent | Brent Crude Oil Price | the Brent crude oil price
gold | Gold Price | the gold price
copper_gold | Copper to Gold Ratio | the copper to gold ratio
btc | Bitcoin Price | the price of Bitcoin
eth | Ethereum Price | the price of Ethereum
eth_btc | ETH/BTC Ratio | the ETH/BTC ratio
btc_funding | Bitcoin Funding Rate | the annualized Bitcoin funding rate
stable_supply | Stablecoin Supply | the total stablecoin supply
usdt_supply | Tether (USDT) Supply | the supply of Tether
btc_dominance | Bitcoin Dominance | Bitcoin's share of the crypto market
usdt_dominance | USDT Dominance | Tether's share of the crypto market
crypto_mcap | Total Crypto Market Cap | the total crypto market cap
crypto_fng | Crypto Fear and Greed Index | the Crypto Fear and Greed Index
alt_season | Altcoin Season Index | the Altcoin Season Index
btc_nupl | Bitcoin NUPL | Bitcoin's NUPL
btc_mvrv_z | Bitcoin MVRV Z-Score | Bitcoin's MVRV Z-score
btc_ssr | Stablecoin Supply Ratio (SSR) | the stablecoin supply ratio
btc_puell | Puell Multiple | the Puell Multiple
btc_ex_reserve | Bitcoin Exchange Reserves | the amount of Bitcoin held on exchanges
btc_ex_netflow | Bitcoin Exchange Netflow | the 30-day Bitcoin exchange netflow
btc_adr_act | Bitcoin Active Addresses | the 30-day change in active Bitcoin addresses
btc_mayer | Mayer Multiple | the Mayer Multiple
btc_ahr999 | AHR999 Index | the AHR999 index
btc_sth_profit | Bitcoin Short-Term Holders in Profit | the share of short-term Bitcoin holders in profit
btc_vol | Bitcoin Volatility | Bitcoin's 30-day volatility
btc_ndx_corr | Bitcoin and Nasdaq Correlation | the 60-day correlation between Bitcoin and the Nasdaq 100
"""
NAMES = {i: (h, noun) for i, h, noun in ([x.strip() for x in ln.split(" | ")] for ln in LINES.strip().splitlines())}
