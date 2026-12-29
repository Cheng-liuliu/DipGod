# DipGod 项目长期约定

## 文档维护（硬性要求）

每次改动都必须同步更新文档，用户明确要求把这条写进文档：

- 改指标/页面 → 更新 `README.md` 信息架构表、指标覆盖表、总数
- 改数据源/频率/缓存 → 更新 `README.md` 数据来源与「数据更新与缓存」
- 标的池/指标/观测/机构数由 `build_site_stats.py` → `site/data/site_stats.js` 运行时填入，文案用
  `{n}`/`{etf}`/`{eq}`/`{obs}` 占位，不写死数字；只有分类数/数据源数变化才手改 HTML 与 landing.js
- 加校验项 → 更新 `README.md` 验证章节项数、`docs/PRD.md` 的质量表与架构图
- 功能状态变化 → 更新 `docs/PRD.md` MVP 表
- 结构性决策 → 在 `.workbuddy-ai/memory/YYYY-MM-DD.md` 记一条（原因 + 坑）

提交前自查：`verify.py` 全绿、README 数字与实际一致、临时文件清理。

## 架构要点

- 页面是纯静态站：`site/` 由 `pipeline/` 批处理生成。账号类功能在 `api/`（Cloudflare Worker + D1），挂了不能影响网站。`update.sh` 串联 抓取→构建→清理→校验。
- 缓存按新鲜度（`common.is_fresh`）：默认 20h（`DIPGOD_MAX_AGE`，云端所有运行为 1h），CFTC 6 天，SEC 7 天；`--refresh` 强制全量。
- 数据源限制：Yahoo 常 429、CoinGecko 部分端点需 Pro、Stooq 有 JS 挑战、SEC 要 UA 带邮箱；
  个股 / ETF / OHLC 日线走 Yahoo chart（`pipeline/yahoo.py`，只能用 `Mozilla/5.0` 这个 UA，完整浏览器 UA 会被 429）。
  Nasdaq 不回应云机房（GitHub 运行机），2026-12-18 本机也连不上：只剩股票清单与 ETF 规模核验两处，先 12 秒探测，
  连不上就沿用上次结果或 `pipeline/seed/` 里的副本。
- 名单不能只靠 Nasdaq：`build_universe.refresh()` 每轮用 Wikipedia 核对标普 500 / 纳指 100，用 nasdaqtrader.com 代码目录加入新上市的大公司（≥10 亿美元）。上市不满一年的照常显示，缺的指标留空。
- Yahoo 日线收盘后几小时 `close` 仍为 null：凡是读 Yahoo chart 结果都要先过 `yahoo.fill_pending_close`，否则晚一天。
- 广度与筛选统一读 `data/raw/universe_long`（compact d/c/v），`universe_px` 仅作 4 只回退。
- 个股序列按需加载 `site/data/px/{T}.js`（用 script 注入，避开 file:// 的 fetch 限制）。
- 每日 06:17 和 10:47（北京）由后端 Worker 准点触发（GitHub 自带定时常晚几小时，仅备用）GitHub Actions 跑 `update.sh` 并发布到 GitHub Pages；本机 WorkBuddy 定时任务已停用（2026-11-21 后未再运行）。
- Reddit 每日快照存孤儿分支 `data-history`，不能只放 Actions 缓存（7 天未访问即清除，且无法重抓）。
- 冻结的个股信号参数正本在 `pipeline/seed/signal_params.{json,js}`：`site/data/` 不进 git，`update.sh` 每次复制过去，不要在流水线里重算。
- 下载必须校验内容再写缓存（`common.cached_get(valid=…)`）：FRED 会随机回 403 HTML，曾被当数据缓存。FRED 优先走官方 API（Secret `FRED_API_KEY`，绝不能进日志：用 `http_get(secret=…)`），网站 CSV 只作后备；网站 CSV 用 curl 默认 UA，换成浏览器 UA 会一直挂起。
