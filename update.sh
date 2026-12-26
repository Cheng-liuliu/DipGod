#!/usr/bin/env bash
# 一键更新：抓取 -> 计算 -> 清理 -> 校验
#
# 每次运行都跑完整个股票池：日线来自 Yahoo（pipeline/yahoo.py，8 线程约 300 只/分钟），
# 增量几分钟，全新环境首次全量约 10 分钟。Nasdaq 不回应云机房，只剩股票清单与 ETF 规模核验
# 两处元数据，连不上时沿用上次结果或 pipeline/seed/ 里的副本。
# 中途中断不丢进度（已落盘的会被跳过），可用 SCREENER_BATCH 临时缩小批次。
set -euo pipefail
cd "$(dirname "$0")"

BATCH="${SCREENER_BATCH:-3200}"

# 改名前（2026-12）缓存下来的数据文件还带旧变量名，先就地改掉；已改过的会跳过
python3 pipeline/pxstore.py --migrate

# 缓存按新鲜度自动刷新（默认 20 小时，可用 DIPGOD_MAX_AGE 改；CFTC 6 天、SEC 7 天），--refresh 强制全量
# 设了 FRED_API_KEY 就优先走 FRED 官方 API，没有则走网站 CSV
python3 pipeline/fetch.py --skip-universe "$@"
python3 pipeline/fetch_extra.py "$@"                    # 也下载 build_universe 要用的维基标普名单
# 个股日线要在 build.py 之前：宽度指标读当天的 px；冷启动时 px 也已就位，fetch_etf 也有股票清单可去重
python3 pipeline/build_universe.py "$@"                 # 成分股并集（标普/纳指/罗素）
python3 pipeline/fetch_universe_long.py --batch "$BATCH"   # 一次抓完全池，断点续传
# 从 Yahoo SPY 缓存重建 _BENCH.js。它不进 git，冷启动（例如全新 CI runner）
# 没有这份基准会让 build_screener / fetch_etf 直接失败，所以每次都确保它在。
python3 pipeline/ensure_benchmark.py
python3 pipeline/build.py
python3 pipeline/build_extra.py

python3 pipeline/fetch_panic.py "$@"                      # ^GSPC/^IXIC/^DJI 长历史（回撤路径）
python3 pipeline/build_panic.py
python3 pipeline/build_history.py                       # 指数逐月 / 逐年收益 + 各类事件之后的走势

python3 pipeline/fetch_reddit.py                        # Reddit 提及榜前 100（每日快照）
python3 pipeline/validate_etf_source.py                 # 核验 ETF 口径 + 按规模筛出主流清单
python3 pipeline/fetch_etf.py                           # 主流 ETF / 热议独有标的日线 + 分组行 + 信号试跑
python3 pipeline/backfill_ohlc.py --limit 800           # OHLC 研究数据，每天补一批直至齐
python3 pipeline/build_screener.py
python3 pipeline/signal_log.py              # 买卖点写进价格文件；规则定稿后同时存档，只增不改
python3 pipeline/recent_signals.py                      # 近一个月出过信号的标的（约 20 秒）
python3 pipeline/build_holdings.py                      # 13F 持仓；要用上面的股票清单，不能提前
# SEC 暂时连不上时沿用缓存，覆盖率由 verify.py 把关
python3 pipeline/fetch_insiders.py || echo "内部人交易：这次没抓到，沿用缓存"      # Form 4，每天约 400 份
python3 pipeline/fetch_financials.py || echo "公司财务：这次没抓到，沿用缓存"    # XBRL，首次约 3 分钟，之后几十秒
python3 pipeline/build_company.py                       # 内部人页 + 每只股票的财务与内部人文件
python3 pipeline/patterns.py                            # 形态选股 + 每种形态的历史结果（约 15 秒）
python3 pipeline/build_watchlist.py                     # 个股 / ETF / Reddit 合并去重
python3 pipeline/backtest_signals.py        # 信号证据（约 4-5 分钟）
python3 pipeline/backtest_trades.py         # 组合回测（400 只抽样，约 40 秒）
python3 pipeline/signal_coverage.py         # 信号覆盖了多少、离高低点多近（约 10 秒）
python3 pipeline/build_site_stats.py        # 落地页头部数字（标的数/观测数等），取代写死的 HTML
python3 pipeline/build_landing.py          # 落地页卡片用的小数据包（约 25 KB）
python3 pipeline/build_pages.py            # 指标页 / 功能页 / 文章 / 工具页 + sitemap.xml + robots.txt（域名用 SITE_URL 指定）
python3 pipeline/prune.py                   # 只保留最近 8 季 13F + 清理冗余缓存
python3 pipeline/verify.py
echo "完成：site/data 已更新，可运行 python3 serve.py 预览"
