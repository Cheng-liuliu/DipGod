# 自动化：每日数据更新（update.sh）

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
