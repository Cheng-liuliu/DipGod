# Signalyst 项目长期约定

## 文档维护（硬性要求）

每次改动都必须同步更新文档，用户明确要求把这条写进文档：

- 改指标/页面 → 更新 `README.md` 信息架构表、指标覆盖表、总数
- 改数据源/频率/缓存 → 更新 `README.md` 数据来源与「数据更新与缓存」
- 加校验项 → 更新 `README.md` 验证章节的项数
- 功能状态变化 → 更新 `docs/PRD.md` MVP 表
- 结构性决策 → 在 `.workbuddy-ai/memory/YYYY-MM-DD.md` 记一条（原因 + 坑）

提交前自查：`verify.py` 全绿、README 数字与实际一致、临时文件清理。

## 架构要点

- 纯静态站：`site/` 由 `pipeline/` 批处理生成，无后端。`update.sh` 串联 抓取→构建→清理→校验。
- 缓存按新鲜度（`common.is_fresh`）：默认 20h，CFTC 6 天，SEC 7 天；`--refresh` 强制全量。
- 数据源限制：Yahoo 常 429、CoinGecko 部分端点需 Pro、Stooq 有 JS 挑战、SEC 要 UA 带邮箱；
  个股 10 年日线走 Nasdaq `api.nasdaq.com/api/quote/{sym}/historical`（免 key，代码位 `-` 要换 `.`）。
- 广度与筛选统一读 `data/raw/universe_long`（compact d/c/v），`universe_px` 仅作 4 只回退。
- 个股序列按需加载 `site/data/px/{T}.js`（用 script 注入，避开 file:// 的 fetch 限制）。
- 每日 07:00 定时任务跑 `update.sh`。
