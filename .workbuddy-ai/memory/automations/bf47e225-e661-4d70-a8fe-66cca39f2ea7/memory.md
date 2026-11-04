# 自动化：每日数据更新（update.sh）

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
