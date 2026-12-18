#!/usr/bin/env bash
# 一键更新：抓取 -> 计算 -> 清理 -> 校验
#
# 每天 07:00 一次跑完整个股票池：Nasdaq 接口没有「一天只能抓一次」或
# 「一次 400 只」的限制，那些是早期自己加的节流。实测 8 线程 24 请求全 200，
# 3001 只约 20 分钟，集中跑完比拖 7-8 天轮一圈更及时、也更好排查。
# 中途中断不丢进度（已落盘的会被跳过），可用 SCREENER_BATCH 临时缩小批次。
set -euo pipefail
cd "$(dirname "$0")"

BATCH="${SCREENER_BATCH:-3200}"

# 缓存按新鲜度自动刷新（默认 20 小时；CFTC 6 天、SEC 7 天），--refresh 强制全量
python3 pipeline/fetch.py --skip-universe "$@"
# 从 Yahoo SPY 缓存重建 _BENCH.js。它不进 git，冷启动（例如全新 CI runner）
# 没有这份基准会让 build_screener / fetch_etf 直接失败，所以每次都确保它在。
python3 pipeline/ensure_benchmark.py
python3 pipeline/build.py

python3 pipeline/fetch_extra.py "$@"
python3 pipeline/build_extra.py

python3 pipeline/fetch_panic.py "$@"                      # ^GSPC/^IXIC/^DJI 长历史（回撤路径）
python3 pipeline/build_panic.py

python3 pipeline/fetch_reddit.py                        # Reddit 提及榜前 100（每日快照）
python3 pipeline/validate_etf_source.py                 # 核验 ETF 口径 + 按规模筛出主流清单
python3 pipeline/fetch_etf.py                           # 主流 ETF / 热议独有标的日线 + 分组行 + 信号试跑
python3 pipeline/backfill_ohlc.py --limit 800           # OHLC 研究数据，每天补一批直至齐
python3 pipeline/build_universe.py "$@"                 # 成分股并集（标普/纳指/罗素）
python3 pipeline/fetch_universe_long.py --batch "$BATCH"   # 一次抓完全池，断点续传
python3 pipeline/build_screener.py
python3 pipeline/build_watchlist.py                     # 个股 / ETF / Reddit 合并去重
python3 pipeline/backtest_signals.py        # 信号证据（约 4-5 分钟）
python3 pipeline/backtest_trades.py         # 组合回测（400 只抽样，约 40 秒）
python3 pipeline/build_site_stats.py        # 落地页头部数字（标的数/观测数等），取代写死的 HTML
python3 pipeline/prune.py                   # 只保留最近 8 季 13F + 清理冗余缓存
python3 pipeline/verify.py
echo "完成：site/data 已更新，可运行 python3 serve.py 预览"
