# 2026-12-28 更新监控邮件

- 起因：12-19 定时更新失败、12-20 至 12-22 运行显示成功但数据是旧的，都没有主动通知。
- 两条路：`daily-update.yml` 的 `notify` 任务上报失败（马上发信）；Worker 每小时看线上数据日期（GitHub 没启动、或成功但数据旧也能发现）。
- 用 GitHub OIDC 令牌核对身份，不另设共享密钥。收件地址是 Worker 密钥 `ALERT_EMAIL`，不进公开仓库。
- `site_stats.as_of` 取各来源最新日期，只更新一部分股票时看不出来，所以加了 `px_as_of`（九成股票已到达的日期）。
- `notify` 用 `!cancelled()`：人工取消不算失败，任务超时算。
- 坑：后端要先 `npm run deploy`，再合并；否则 `notify` 只会留一条警告。
