# 2026-12-29 每日更新改由后端准点触发

- 起因：GitHub 的 schedule 常晚 3–7 小时才启动；手动 / 接口触发几乎立即启动。
- 做法：Worker 的定时在 22:17 和 02:47 UTC 调 GitHub 的 workflow_dispatch；GitHub 自带的 schedule 留作备用。
- 备用运行先看线上 `generated_at` 是否晚于该轮时间，是就跳过；读不到就照常更新。
- 坑：`build` 依赖的 `gate` 在非定时运行里是 skipped，`deploy` 要写明 `!cancelled() && build 成功`，否则会连带跳过发布。
- 密钥 `GITHUB_DISPATCH_TOKEN` 有有效期，过期会发邮件。
