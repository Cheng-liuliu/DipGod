#!/usr/bin/env bash
# 一键更新：抓取 -> 计算 -> 清理 -> 校验
#
# 抓取是分批的：每次只处理 SCREENER_BATCH 只个股（默认 400），
# 剩下的留在队列里给下一次运行。这样每日任务不会在收盘后集中打爆接口，
# 也不会因为中途中断而丢掉进度（已落盘的会被跳过）。
set -euo pipefail
cd "$(dirname "$0")"

BATCH="${SCREENER_BATCH:-400}"

# 缓存按新鲜度自动刷新（默认 20 小时；CFTC 6 天、SEC 7 天），--refresh 强制全量
python3 pipeline/fetch.py --skip-universe "$@"
python3 pipeline/build.py

python3 pipeline/fetch_extra.py "$@"
python3 pipeline/build_extra.py

python3 pipeline/build_universe.py "$@"                 # 成分股并集（标普/纳指/罗素）
python3 pipeline/fetch_universe_long.py --batch "$BATCH"   # 分批抓价，断点续传
python3 pipeline/build_screener.py
python3 pipeline/backtest_signals.py        # 信号证据（约 4-5 分钟）
python3 pipeline/backtest_trades.py         # 组合回测（400 只抽样，约 40 秒）
python3 pipeline/prune.py                   # 只保留最近 8 季 13F + 清理冗余缓存
python3 pipeline/verify.py
echo "完成：site/data 已更新，可运行 python3 serve.py 预览"
