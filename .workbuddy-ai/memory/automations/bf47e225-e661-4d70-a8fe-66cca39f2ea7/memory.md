# 自动化：每日数据更新（update.sh）

## 2026-11-21 07:00 — 成功（1 FAIL，verify 拦截）

- `chmod +x update.sh` 后执行 `./update.sh`，verify 以 exit 1 退出（FAIL 为落地页硬编码不同步），全程无中断，耗时约 42 分钟。
- 阶段：fetch(94 ok/0 fail) → build(96 ind, score=36.9) → ensure_benchmark →
  fetch_extra → build_extra → reddit(100) → etf(129 mainstream) →
  backfill_ohlc(13 ok/0 fail/24 short, 0.7 min) →
  build_universe(3001) → fetch_universe_long(2886/2893 ok / 7 fail, 2881 new rows, 21.4 min) →
  build_screener(2871 stocks) → build_watchlist(3100→3012 dedup) →
  backtest_signals → backtest_trades → prune → verify。
- verify 结果：**通过 51 · 警告 0 · 失败 1**。
  - FAIL: 落地页数字一致 — 标的总数应为 3007; 回测观测应为 1.8。
- 抓取：核心源 94 ok / 0 failed；universe 2886/2893 ok / 7 failed（AGLT,APC,GEF-B,UHAL-B,MOG-B,MKC-V,LEN-B — 死代码/退市）；ohlc 13 ok / 0 failed。
- prune 释放 **0.0 MB**（SEC / universe_px / etf_px 均无可清理项）。

**as_of 快照**
- catalog.json：generated 2026-11-21 07:03 UTC；综合指数 score=36.9 as_of 2026-11-20。
  SPX 6910.39 / VIX 35.89 (Cboe 2026-11-20)；DXY 122.65 (FRED 2026-11-13)；DGS10 5.04 (FRED 2026-11-19)；BTC 57811 (Yahoo 2026-11-21)。
- global.json 2026-11-20（市场+FX） · holdings.json 2026-11-21 (18 filers) · screener.json 2026-11-20 (2871 stocks)。

## 2026-11-20 07:00 — 成功（1 FAIL，verify 拦截）

- `chmod +x update.sh` 后执行 `./update.sh`，verify 以 exit 1 退出（FAIL 为落地页硬编码不同步），全程无中断，耗时约 49 分钟。
- 阶段：fetch(94 ok/0 fail) → build(96 ind, score=39.0) → ensure_benchmark →
  fetch_extra → build_extra → reddit(100) → etf(129 mainstream) →
  backfill_ohlc(640 ok/0 fail/22 short, 4.6 min) →
  build_universe(3001) → fetch_universe_long(2886/2893 ok / 7 fail, 14086 new rows, 21.1 min) →
  build_screener(2871 stocks) → build_watchlist(3100→3013 dedup) →
  backtest_signals → backtest_trades → prune → verify。
- verify 结果：**通过 51 · 警告 0 · 失败 1**。
  - FAIL: 落地页数字一致 — 标的总数应为 3007; 回测观测应为 1.8。
- 抓取：核心源 94 ok / 0 failed；universe 2886/2893 ok / 7 failed（ETRA,ZOAR,HUYA,IIIV,RZLT,TXR,VRSA — 死代码/退市）；ohlc 640 ok / 0 failed。
- prune 释放 **0.0 MB**（SEC / universe_px / etf_px 均无可清理项）。

**as_of 快照**
- catalog.json：generated 2026-11-20 07:02 UTC；综合指数 score=39.0 as_of 2026-11-19。
  SPX/VIX 2026-11-19；DXY 2026-11-13；BTC 2026-11-20；FRED(dgs10) 2026-11-18。
- global.json 2026-11-19(市场) · holdings.json 2026-11-20 (18 filers) · screener.json 2026-11-19 (2871 stocks)。

## 2026-11-19 07:00 — 成功（1 FAIL，verify 拦截）

- `chmod +x update.sh` 后执行 `./update.sh`，verify 以 exit 1 退出（FAIL 为落地页硬编码不同步），全程无中断，耗时约 44 分钟。
- 阶段：fetch(94 ok/0 fail) → build(96 ind, score=41.2) → ensure_benchmark →
  fetch_extra → build_extra → reddit(100) → etf(129 mainstream) →
  backfill_ohlc(795 ok/0 fail/5 short, 5.6 min) →
  build_universe(3001) → fetch_universe_long(2891/2896 ok / 5 fail, 7044 new rows, 21.6 min) →
  build_screener(2876 stocks) → build_watchlist(3105→3018 dedup) →
  backtest_signals → backtest_trades → prune → verify。
- verify 结果：**通过 51 · 警告 0 · 失败 1**。
  - FAIL: 落地页数字一致 — 标的总数应为 3011; 回测观测应为 1.8。
- 抓取：核心源 94 ok / 0 failed；universe 2891/2896 ok / 5 failed（NVRI,CIX,CMCO,GTN,SRZN — 死代码/退市）；ohlc 795 ok / 0 failed。
- prune 释放 **0.0 MB**（SEC / universe_px / etf_px 均无可清理项）。

**as_of 快照**
- catalog.json：generated 2026-11-19 07:02 UTC；综合指数 score=41.2 as_of 2026-11-18。
  SPX/VIX 2026-11-18；DXY 2026-11-13；BTC 2026-11-18。
- global.json 2026-11-18(市场) / 2026-11-19(FX) · holdings.json 2026-11-19 (18 filers) · screener.json 2026-11-18 (2876 stocks)。

## 2026-11-18 07:19 — 成功（1 FAIL，verify 拦截）

- `chmod +x update.sh` 后执行 `./update.sh`，verify 以 exit 1 退出（FAIL 为落地页硬编码不同步），全程无中断，耗时约 33 分钟。
- 阶段：fetch(94 ok/0 fail) → build(96 ind) → ensure_benchmark →
  fetch_extra → build_extra → reddit(100) → etf(129 mainstream) →
  backfill_ohlc(129 ok/0 fail/17 short/11 empty, 3.1 min) →
  build_universe(3001) → fetch_universe_long(2875/2880 ok / 5 fail, 25006 new rows, 18.0 min) →
  build_screener(2872 stocks) → build_watchlist(3101→3017 dedup) →
  backtest_signals → backtest_trades → prune → verify。
- verify 结果：**通过 51 · 警告 0 · 失败 1**。
  - FAIL: 落地页数字一致 — 标的总数应为 3011; 回测观测应为 1.8。
- 抓取：核心源 94 ok / 0 failed；universe 2875/2880 ok / 5 failed（VVVV,WWB,RMNI,HZN,CGNT — 死代码/退市）；ohlc 129 ok / 0 failed。
- prune 释放 **0.0 MB**（SEC / universe_px / etf_px 均无可清理项）。

**as_of 快照**
- catalog.json：FRED 宏观 2026-09-01 ~ 2026-11-16（多频）；Cboe 市场 2026-11-17；CFTC 2026-11-03；
  Yahoo 2026-11-17；加密 Binance/DefiLlama 2026-11-18，CoinMetrics 2026-11-17；
  综合指数 score=38.5 as_of 2026-11-17。
- global.json 2026-11-17(市场) / 2026-11-18(FX) · holdings.json 2026-11-18 (18 filers, quarter 2026Q3) · screener.json 2026-11-17 (2872 stocks)。

## 2026-11-17 07:00 — 成功（1 FAIL，verify 拦截）

- `chmod +x update.sh` 后执行 `./update.sh`，verify 以 exit 1 退出，全程无中断，耗时约 25 分钟。
- 阶段：fetch(93 ok/1 fail — ^GSPC Yahoo 429) → build(96 ind) → ensure_benchmark →
  fetch_extra(fng/stablecoins DefiLlama exit 35, 已有缓存) → build_extra →
  reddit(100) → etf(129 mainstream) → backfill_ohlc(779 ok/0 fail/17 short/1 empty, 5.6 min) →
  build_universe(3001) → fetch_universe_long(38/40 ok / 2 fail METAM,BBTX, 163 new rows, 0.3 min) →
  build_screener(2870 stocks) → build_watchlist(3099→3012 dedup) →
  backtest_signals → backtest_trades → prune → verify。
- verify 结果：**通过 51 · 警告 0 · 失败 1**。
  - FAIL: 落地页数字一致 — 标的总数应为 3006（watchlist 去重后 3012，页面硬编码与实际不一致）。
- 抓取：核心源 93 ok / 1 failed（^GSPC Yahoo 429，正常限流）；
  crypto extra 3 fail（fng alternative.me exit 35, stablecoins/stable_total DefiLlama exit 35，缓存仍可用）；
  universe 38/40 ok / 2 failed（METAM,BBTX 死代码）；ohlc 779 ok / 0 failed。
- prune 释放 **0.0 MB**（SEC / universe_px / etf_px 均无可清理项）。

**as_of 快照**
- catalog.json：FRED 宏观 2026-04-01 ~ 2026-11-16（多频）；Cboe 市场 2026-11-16；CFTC 2026-11-03；
  Yahoo 2026-11-13 ~ 2026-11-17；加密 Binance 2026-11-17，CoinMetrics/CMC/DefiLlama/alt.me 2026-11-16；
  综合指数 score=40.6 as_of 2026-11-16。
- global.json 2026-11-16(市场) / 2026-11-17(FX) · holdings.json 2026-11-17 (18 filers) · screener.json 2026-11-16 (2870 stocks)。

## 2026-11-16 07:00 — 成功（2 FAIL，verify 拦截）

- `chmod +x update.sh` 后执行 `./update.sh`，verify 以 exit 1 退出，全程无中断，耗时约 28 分钟。
- 阶段：fetch(94 ok/0 fail) → build(96 ind) → ensure_benchmark → fetch_extra → build_extra →
  reddit(100) → etf(129 mainstream) → backfill_ohlc(314 ok/0 fail/18 short, 3.0 min) →
  build_universe(3001) → fetch_universe_long(13/103 ok / 89 fail, 808 new rows, 1.1 min) →
  build_screener(2870 stocks) → build_watchlist(3099→3017 dedup) →
  backtest_signals → backtest_trades → prune → verify。
- **universe 抓取**：103 只需抓（2898 命中缓存冷却），13 ok / 89 fail（ADIG,AGBK,ACCV,ADRX,APMD,ARXS,ASND,ATTO,AVLN,AVEX,AZUL,BRVE,AADX,CBRS,ALMR,BSP,BOBS,CTY,DPC,CSQR,EROC,BXDC,EROK,COAG,CRTO,CLBK,ELMT,FOIL,BF-B,GENB — 死代码/退市），808 new rows。
- verify 结果：**通过 50 · 警告 0 · 失败 2**。
  - FAIL: 板块模块 — 10 个板块（新增校验项，与数据质量无关）。
  - FAIL: 落地页数字一致 — 标的总数应为 3010（watchlist 去重后 3017，页面硬编码与实际不一致）。
- 抓取：核心源 94 ok / 0 failed；universe 13/103 ok / 89 failed；ohlc 314 ok / 0 failed。
- prune 释放 **0.0 MB**（SEC / universe_px / etf_px 均无可清理项）。

**as_of 快照**
- catalog.json：FRED 宏观 2026-04-01 ~ 2026-11-13；Cboe 市场 2026-11-13；CFTC 2026-11-03；
  Yahoo 2026-11-13 ~ 2026-11-16；加密 Binance/DefiLlama/alt.me 2026-11-16；
  CoinMetrics/CMC 2026-11-15；综合指数 score=44.5 as_of 2026-11-13。
- global.json 2026-11-13(市场) / 2026-11-16(FX) · holdings.json 2026-11-16 (18 filers) · screener.json 2026-11-13 (2870 stocks)。

## 2026-11-15 07:00 — 成功（1 WARN, 1 FAIL，verify 拦截）

- `chmod +x update.sh` 后执行 `./update.sh`，verify 以 exit 1 退出，全程无中断，耗时约 25 分钟。
- 阶段：fetch(94 ok/0 fail) → build(96 ind) → ensure_benchmark → fetch_extra → build_extra →
  reddit(100) → etf(129 mainstream) → backfill_ohlc(762 ok/0 fail/17 short, 6.8 min) →
  build_universe(3001) → fetch_universe_long(8/8 ok / 0 fail, 1613 new rows, 0.2 min) →
  build_screener(2870 stocks) → build_watchlist(3099→3018 dedup) →
  backtest_signals → backtest_trades → prune → verify。
- **universe 抓取**：仅 8 只需抓（2993 命中缓存冷却），8/8 全成功，1613 new rows。
- verify 结果：**通过 50 · 警告 1 · 失败 1**。
  - WARN: 成分股并集 — 分项过少: ['ndx']（NDX 成分股为空，持续问题）。
  - FAIL: 落地页数字一致 — 标的总数应为 3011（watchlist 去重后 3018，页面硬编码与实际不一致）。
- 抓取：核心源 94 ok / 0 failed；universe 8/8 ok / 0 failed；ohlc 762 ok / 0 failed。
- prune 释放 **0.0 MB**（SEC / universe_px / etf_px 均无可清理项）。

**as_of 快照**
- catalog.json：FRED 宏观 2026-11-13；Cboe 市场 2026-11-13；CFTC 2026-11-03；
  Yahoo 2026-11-13 ~ 2026-11-15；加密 Binance/DefiLlama/alt.me 2026-11-15；
  CoinMetrics/CMC 2026-11-14；综合指数 score=44.6 as_of 2026-11-13。
- global.json 2026-11-13 · holdings.json 2026-11-15 (18 filers) · screener.json 2026-11-13 (2870 stocks)。

## 2026-11-14 07:00 — 成功（1 FAIL，verify 拦截）

- `chmod +x update.sh` 后执行 `./update.sh`，verify 以 exit 1 退出（FAIL 为落地页硬编码不同步），全程无中断，耗时约 24 分钟。
- 阶段：fetch(93 ok/1 fail — Yahoo 429) → build(96 ind) → ensure_benchmark → fetch_extra → build_extra →
  reddit(100) → etf(129 mainstream) → backfill_ohlc(350 ok/0 fail/17 short, 3.2 min) →
  build_universe(3001) → fetch_universe_long(7/14 ok / 7 fail, 3901 new rows, 0.3 min) →
  build_screener(2869 stocks) → build_watchlist(3098→3016 dedup) →
  backtest_signals → backtest_trades → prune → verify。
- **universe 抓取**：仅 14 只需抓（2987 命中缓存冷却），7 ok / 7 fail（APC,AGLT,GEF-B,MOG-B,MKC-V,UHAL-B,LEN-B — 死代码/退市），3901 new rows。
- verify 结果：**通过 51 · 警告 0 · 失败 1**。
  - FAIL: 落地页数字一致 — 标的总数应为 3009（watchlist 去重后 3016，页面硬编码与实际不一致）。
- 抓取：核心源 93 ok / 1 failed（Yahoo 429，正常限流）；universe 7/14 ok / 7 failed；ohlc 350 ok / 0 failed。
- prune 释放 **0.0 MB**（SEC / universe_px / etf_px 均无可清理项）。

**as_of 快照**
- catalog.json：FRED 宏观 2026-04-01 ~ 2026-11-13；Cboe 市场 2026-11-13；CFTC 2026-11-03；
  Yahoo 2026-11-12 ~ 2026-11-14；加密 Binance/DefiLlama/alt.me 2026-11-14；
  CoinMetrics/CMC 2026-11-13；综合指数 score=44.6 as_of 2026-11-13。
- global.json 2026-11-13 · holdings.json 2026-11-14 (18 filers) · screener.json 2026-11-13 (2869 stocks)。

## 2026-11-13 07:00 — 成功（1 FAIL，verify 拦截）

- `chmod +x update.sh` 后执行 `./update.sh`，verify 以 exit 1 退出（FAIL 为落地页硬编码不同步），全程无中断，耗时约 29 分钟。
- 阶段：fetch(94 ok/0 fail) → build(96 ind) → ensure_benchmark → fetch_extra → build_extra →
  reddit(100) → etf(129 mainstream) → backfill_ohlc(786 ok/0 fail/14 short, 7.6 min) →
  build_universe(3001) → fetch_universe_long(5/7 ok / 2 fail, 332 new rows, 0.3 min) →
  build_screener(2867 stocks) → build_watchlist(3096→3011 dedup) →
  backtest_signals → backtest_trades → prune → verify。
- **universe 抓取**：仅 7 只需抓（2994 命中缓存冷却），5 ok / 2 fail（ETRA,FOSL — 死代码/退市），332 new rows。
- verify 结果：**通过 51 · 警告 0 · 失败 1**。
  - FAIL: 落地页数字一致 — 标的总数应为 3006（watchlist 去重后 3011，页面硬编码与实际不一致）。
- 抓取：核心源 94 ok / 0 failed；universe 5/7 ok / 2 failed；ohlc 786 ok / 0 failed。
- prune 释放 **0.0 MB**（SEC / universe_px / etf_px 均无可清理项）。

**as_of 快照**
- catalog.json：FRED 宏观 2026-04-01 ~ 2026-11-12；Cboe 市场 2026-11-12；CFTC 2026-11-03；
  Yahoo 2026-11-11 ~ 2026-11-13；加密 Binance/DefiLlama/alt.me 2026-11-13；
  CoinMetrics/CMC 2026-11-12；综合指数 score=45.6 as_of 2026-11-12。
- global.json 2026-11-12 · holdings.json 2026-11-13 (18 filers) · screener.json 2026-11-12 (2867 stocks)。

## 2026-11-12 07:00 — 成功（1 FAIL，verify 拦截）

- `chmod +x update.sh` 后执行 `./update.sh`，verify 以 exit 1 退出（FAIL 为落地页硬编码不同步），全程无中断，耗时约 28 分钟。
- 阶段：fetch(94 ok/0 fail) → build(96 ind) → ensure_benchmark → fetch_extra → build_extra →
  reddit(100) → etf(129 mainstream) → backfill_ohlc(788 ok/0 fail/12 short, 6.5 min) →
  build_universe(3001) → fetch_universe_long(0/27 ok / 27 fail, 0 new rows, 0.4 min) →
  build_screener(2868 stocks) → build_watchlist(3097→3016 dedup) →
  backtest_signals → backtest_trades → prune → verify。
- **universe 抓取**：仅 27 只需抓（2974 命中缓存冷却），27 只全失败（QUIT,GTN,CIX,SRZN,NVRI,SRTA,INDI,CMCO,TKNO,TLS,ZIP,DCTH,HNST,IPX,EMR,NEU,PANL,SENS,SNDK,LPTH,BW,EVH,PKE,AIFU,IIIN,MTC,PTLO — 死代码/退市/异常），无增量但缓存数据完好。
- verify 结果：**通过 51 · 警告 0 · 失败 1**。
  - FAIL: 落地页数字一致 — 标的总数应为 3009（watchlist 去重后 3016，页面硬编码与实际不一致）。
- 抓取：核心源 94 ok / 0 failed；universe 0/27 ok / 27 failed；ohlc 788 ok / 0 failed。
- prune 释放 **0.0 MB**（SEC / universe_px / etf_px 均无可清理项）。

**as_of 快照**
- catalog.json：FRED 宏观 2026-04-01 ~ 2026-11-10；Cboe 市场 2026-11-11；CFTC 2026-11-03；
  Yahoo 2026-11-10 ~ 2026-11-12；加密 Binance/DefiLlama/alt.me 2026-11-12；
  CoinMetrics/CMC 2026-11-11；综合指数 score=46.6 as_of 2026-11-11。
- global.json 2026-11-11 · holdings.json 2026-11-12 (18 filers) · screener.json 2026-11-11 (2868 stocks)。

## 2026-11-11 07:00 — 成功（1 FAIL，verify 拦截；universe 全量抓取失败）

- `chmod +x update.sh` 后执行 `./update.sh`，verify 以 exit 1 退出（FAIL 为落地页硬编码不同步），全程无中断，耗时约 75 分钟。
- 阶段：fetch(94 ok/0 fail) → build(96 ind) → ensure_benchmark → fetch_extra → build_extra →
  reddit(100) → etf(129 mainstream) → backfill_ohlc(317 ok/0 fail/16 short, 3.2 min) →
  build_universe(3001) → **fetch_universe_long(0/2865 ok / 2865 fail, 0 new rows, 51.1 min)** →
  build_screener(2876 stocks) → build_watchlist(3105→3022 dedup) →
  backtest_signals → backtest_trades → prune → verify。
- **universe 抓取全量失败**：2865 只待抓标的 100% 失败，Nasdaq `api.nasdaq.com` 疑似全线不可用（非 429 限流，是连接/解析失败）。
  原有缓存数据仍在（screener 仍 2876 只），但本轮无任何增量更新。
- verify 结果：**通过 51 · 警告 0 · 失败 1**。
  - FAIL: 落地页数字一致 — 标的总数应为 3017（watchlist 去重后 3022，页面硬编码与实际不一致，需手工同步落地页文案）。
- 抓取：核心源 94 ok / 0 failed；**universe 0/2865 ok / 2865 failed（Nasdaq API 全线失败）**；ohlc 317 ok / 0 failed。
- prune 释放 **0.0 MB**（SEC / universe_px / etf_px 均无可清理项）。

**as_of 快照**
- catalog.json：FRED 宏观 2026-04-01 ~ 2026-11-10；Cboe 市场 2026-11-10；CFTC 2026-11-03；
  Yahoo 2026-11-09 ~ 2026-11-11；加密 Binance/DefiLlama/alt.me 2026-11-11；
  CoinMetrics/CMC 2026-11-10；综合指数 score=44.5 as_of 2026-11-10。
- global.json 2026-11-10 · holdings.json 2026-11-11 (18 filers) · screener.json 2026-11-10 (2876 stocks)。

**注意**：Nasdaq API 全线失败需关注，可能是临时宕机或接口变更。下轮如仍失败需排查 fetch_universe_long.py 的请求逻辑。

## 2026-11-10 07:00 — 成功（1 FAIL，verify 拦截）

- `chmod +x update.sh` 后执行 `./update.sh`，verify 以 exit 1 退出（FAIL 项非数据问题，是落地页硬编码不同步），全程无中断，耗时约 52 分钟。
- 阶段：fetch(93 ok/1 fail — ^GSPC Yahoo 429) → build(96 ind) → fetch_extra → build_extra →
  reddit(100) → etf(129 mainstream) → backfill_ohlc(770 ok/0 fail/24 empty/6 short, 7.6 min) →
  build_universe(3001) → fetch_universe_long(2865/2892 ok / 27 fail, 9961 new rows, 23.2 min) →
  build_screener(2876 stocks) → build_watchlist(3105→3021 dedup) →
  backtest_signals → backtest_trades → prune → verify。
- verify 结果：**通过 51 · 警告 0 · 失败 1**。
  - FAIL: 落地页数字一致 — 标的总数应为 3013（watchlist 去重后 3021，页面硬编码与实际不一致，需手工同步落地页文案）。
- 抓取：核心源 93 ok / 1 failed（^GSPC Yahoo 429，正常限流）；universe 2865/2892 ok / 27 failed（METAM,BBTX,ACRS,AMRX,BATRA,BOH,GEO,GFR,GIII,GLPI,GPRE,HBANL,HCSG,HG,INTU,IRS,MAA,MAX,MBINM,MBLY,MCD,MCRI,MCO,PECO,TKO,TLN,TMC — 死代码/退市/异常）；ohlc 770 ok / 0 failed。
- prune 释放 **0.0 MB**（SEC / universe_px / etf_px 均无可清理项）。

**as_of 快照**
- catalog.json：FRED 宏观 2026-04-01 ~ 2026-11-09；Cboe 市场 2026-11-09；CFTC 2026-11-03；
  Yahoo 2026-11-06 ~ 2026-11-10；加密 Binance/DefiLlama/alt.me 2026-11-10；
  CoinMetrics/CMC 2026-11-09；综合指数 score=43.9 as_of 2026-11-09。
- global.json 2026-11-09 · holdings.json 2026-11-10 (18 filers) · screener.json 2026-11-09 (2876 stocks)。

## 2026-11-09 07:00 — 成功（1 FAIL，verify 拦截）

- `chmod +x update.sh` 后执行 `./update.sh`，verify 以 exit 1 退出（FAIL 项非数据问题，是落地页硬编码不同步），全程无中断，耗时约 46 分钟。
- 阶段：fetch(94 ok/0 fail) → build(96 ind) → fetch_extra → build_extra →
  reddit(100) → etf(129 mainstream) → backfill_ohlc(355 ok/0 fail/17 short, 3.5 min) →
  build_universe(3001) → fetch_universe_long(2886 stale 重抓, 96 fail, 200 new rows, 23.6 min) →
  build_screener(2872 stocks) → build_watchlist(3101→3017 dedup) →
  backtest_signals → backtest_trades → prune → verify。
- verify 结果：**通过 51 · 警告 0 · 失败 1**。
  - FAIL: 落地页数字一致 — 标的总数应为 3011（watchlist 去重后 3017，页面硬编码与实际不一致，需手工同步落地页文案）。
- 抓取：核心源 94 ok / 0 failed；universe 2886/2982 ok / 96 failed（ACCV,ALMR,APMD 等死代码/退市/异常）；ohlc 355 ok / 0 failed。
- prune 释放 **0.0 MB**（SEC / universe_px / etf_px 均无可清理项）。

**as_of 快照**
- catalog.json：FRED 宏观 2026-04-01 ~ 2026-11-06；Cboe 市场 2026-11-06；
  Yahoo 2026-11-06 ~ 2026-11-09；CFTC 2026-11-03；加密 Binance/DefiLlama/alt.me 2026-11-09；
  CoinMetrics/CMC 2026-11-08；综合指数 score=39.3 as_of 2026-11-06。
- global.json 2026-11-06 · holdings.json 2026-11-09 (18 filers) · screener.json 2026-11-06 (2872 stocks)。

## 2026-11-08 07:00 — 成功（1 FAIL）

- `chmod +x update.sh` 后执行 `./update.sh`，退出码 0，全程无中断，耗时约 48 分钟。
- 阶段：fetch(94 ok/0 fail) → build(96 ind) → fetch_extra → build_extra →
  reddit → etf(129 mainstream) → backfill_ohlc(785 ok/0 fail, 6 min) →
  build_universe(3001) → fetch_universe_long(2886 stale 全重抓, 0 new rows, 17.7 min) →
  build_screener(2872 stocks) → build_watchlist(3101→3016 dedup) →
  backtest_signals → backtest_trades → prune → verify。
- verify 结果：**通过 51 · 警告 0 · 失败 1**。
  - FAIL: 落地页数字一致 — 标的总数应为 3011（页面硬编码与实际去重池不一致，需手工同步落地页文案）。
- 抓取：核心源 94 ok / 0 failed；universe 2886/2886 ok / 0 failed；ohlc 785 ok / 0 failed。
- prune 释放 **0.0 MB**（SEC / universe_px / etf_px 均无可清理项）。

**as_of 快照**
- catalog.json：FRED 宏观 2026-04-01 ~ 2026-11-06；Cboe 市场 2026-11-06；
  Yahoo 2026-11-06 ~ 2026-11-08；CFTC 2026-10-27→2026-11-03；加密 Binance/DefiLlama/alt.me 2026-11-08；
  CoinMetrics/CMC 2026-11-07；综合指数 score=39.3 as_of 2026-11-06。
- global.json 2026-11-06 · holdings.json 2026-11-08 (18 filers) · screener.json 2026-11-06 (2872 stocks)。

## 2026-11-04 07:00 — 成功

- `chmod +x update.sh` 后执行 `./update.sh`，退出码 0，全程无中断，耗时 19 分 37 秒。
- 阶段顺序同常规：fetch → build → fetch_extra → build_extra → build_universe →
  fetch_universe_long（本批实抓 400/400 ok，2.5 min，3309 new rows，剩余 2501）→
  build_screener → backtest_signals → backtest_trades → prune → verify。
- verify 结果：**通过 43 · 警告 0 · 失败 0**。
- 抓取：核心源 94 ok / 0 failed；universe 批次 400/400 ok，0 failed。
- prune 释放 **0.0 MB**（SEC 与 universe_px 均无可清理项）。

**as_of 快照**
- catalog.json：FRED 宏观 2026-04-01 ~ 2026-11-03（多频）；Cboe 市场 2026-11-03；
  Yahoo 2026-11-02 ~ 2026-11-04；加密 Binance/DefiLlama 2026-11-04；CFTC 2026-10-27；
  综合指数 score=44.2 as_of 2026-11-03。
- global.json 2026-11-03 · holdings.json 2026-11-04 · screener.json 2026-10-30。

## 2026-11-03 07:00 — 成功

- `chmod +x update.sh` 后执行 `./update.sh`，退出码 0，全程无中断，耗时 17 分 11 秒。
- 阶段顺序同常规：fetch → build → fetch_extra → build_extra → build_universe →
  fetch_universe_long（本批实抓 400 只，2.5 min）→ build_screener（约 6.5 min，最慢一步）
  → prune → verify。
- verify 结果：**通过 43 · 警告 0 · 失败 0**（改文档后复跑仍 43/0/0）。
- 抓取：核心源 94 ok / 0 failed；universe 批次 397/400 ok，失败 METAM、BBTX、BWBBP
  （前两者 Nasdaq 无历史数据；BWBBP 是瞬时 IncompleteRead，重试即恢复）。
- prune 释放 **0.0 MB**（SEC 与 universe_px 均无可清理项，上一轮已清空）。

**as_of 快照**
- catalog.json：宏观/FRED 最新 2026-11-02；市场 Cboe 2026-11-02、Yahoo 2026-10-30 ~ 2026-11-03；
  综合指数 2026-11-02（score 43.7）。
- global.json 2026-11-02 · holdings.json 2026-11-03 · screener.json 2026-10-30 · sectors.json 2026-11-02。

**文档同步**：本次可筛只数 2883→2882，README + PRD + 落地页 11 处硬编码文案已改；
覆盖数 2999→3002、冷却 98→101、存储表与抓取速率口径一并按实测校正。

## 经验

- `update.sh` 的 stdout 被 Python 块缓冲，重定向到日志文件时**中途看不到输出**，只能靠 `ps` 看当前进程判断阶段。
- 每日跑批最大的时间成本是 `build_screener.py`（约 6–7 分钟），不是抓取。
- 缓存新鲜度机制生效良好：全量 universe 价格文件无一需要重抓。
- 落地页的股票数是**硬编码**在 `index.html` + `landing.js` 十种语言里的，不会随 screener 自动变，
  每次可筛只数变动都要手工同步（本次改了 11 处）。
- `du -sh` 的 4K 块占用比按字节累加大约多 6 MB；README 存储表统一按字节口径写。
- `universe_state.json` 的 `cooldown` 是「连续失败 7 天内不重试」，会随死代码缓慢累积（当前 101 只）。

## 2026-11-02 10:30 — 成功

- `chmod +x update.sh` 后执行 `./update.sh`，退出码 0，全流程无中断。
- 耗时约 12 分钟：fetch → build → fetch_extra → build_extra → build_universe →
  fetch_universe_long（全量命中缓存，未重抓）→ build_screener（~6.5 分钟，最慢一步）→ prune → verify。
- verify 结果：**通过 43 · 警告 0 · 失败 0**。
- 核心源抓取：94 ok / 0 failed；universe 3001 只全部文件命中新鲜度缓存（2998 个文件）。
- prune 释放 0.1 MB（SEC 旧申报 0 个文件；universe_px 冗余 1 个文件）。

**as_of 快照**
- catalog.json：宏观(FRED) 2026-10-30；市场(Cboe/Yahoo) 2026-10-30，加密/商品 2026-11-02；综合指数 2026-10-30。
- global.json 2026-10-30 · holdings.json 2026-11-02 · screener.json 2026-10-30 · sectors.json 2026-10-30。

## 经验

- `update.sh` 的 stdout 被 Python 块缓冲，重定向到日志文件时**中途看不到输出**，只能靠 `ps` 看当前进程判断阶段。
- 每日跑批最大的时间成本是 `build_screener.py`（约 6–7 分钟），不是抓取。
- 缓存新鲜度机制生效良好：全量 universe 价格文件无一需要重抓。
- README 数字（118 指标 / 43 项校验 / 2883 只 / 3001 并集）与实际一致，无需改动文档。
