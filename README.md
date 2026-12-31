# DipGod · 多市场周期仪表盘

用**完全免费的公开数据**复刻 macromicro 式的多市场指标集合：139 个指标、10 个分类、8 个页面模块，外加一个可解释的综合牛熊指数。

覆盖：美国宏观与市场结构、**板块轮动**、**加密货币**、**全球主要市场**、**13F 机构持仓**、**历史基准率**。
所有数值都在本地由原始数据计算，没有付费数据源；唯一用到的 Key 是 FRED 的免费 API Key，不设也能跑。

界面支持 **8 种语言**（英/日/韩/德/法/荷/西/繁中），语言选择保存在 `localStorage`。

打开 `site/index.html` 进入落地页，点「打开工作台」进 `site/app.html`（也支持 `python3 serve.py` 本地服务）。

**文档**：`docs/PRD.md` — 产品需求文档（项目定位、竞品调研、路线图：加密 / 板块 / 全球 / 13F 持仓 / 个股信号）。

---

## 快速开始

```bash
python3 pipeline/fetch.py --skip-universe   # 下载 FRED / Cboe / CFTC / Yahoo 核心数据
python3 pipeline/fetch_universe.py          # 下载标普500成分股（用于市场宽度，可断点续跑）
python3 pipeline/build.py                   # 计算指标 -> site/data/
python3 pipeline/fetch_extra.py             # 板块/加密/全球/13F 数据
python3 pipeline/build_extra.py             # 生成 sectors / global / research
python3 pipeline/verify.py                  # 75 项校验
python3 serve.py 8765                       # http://127.0.0.1:8765/
```

一键更新：`bash update.sh`（`--refresh` 强制重新下载）。

依赖：Python 3.10+ 标准库、`curl`、`node`（仅校验用）。无需 pandas / requests。

---

## 目录结构

```
pipeline/
  common.py          下载（curl 后端）、CSV 解析、时间序列数学、缓存新鲜度
  pxstore.py         单份价格存储：日序号编码，Python 与浏览器共用同一份文件
  fetch.py           FRED / Cboe / Yahoo / CFTC / 维基成分股
  fetch_extra.py     板块 ETF、全球指数、加密、13F、恐惧贪婪
  fetch_universe_long.py  个股日线：每日全量 + 断点续传 + 增量追加
  fetch_reddit.py    Reddit 提及榜前 100，每日一份快照
  etf_universe.py    主流 ETF 候选清单（按资产类别）+ 规模门槛
  validate_etf_source.py 核验 ETF 数量口径、按净资产/成交量筛出主流清单
  fetch_etf.py       主流 ETF / 热议独有标的日线 + 主表格行 + 信号试跑
  backfill_ohlc.py   开/高/低补齐（Yahoo，研究用，分批、不动 px）
  yahoo.py           个股 / ETF / OHLC 日线的共用抓取（Yahoo chart，限流自动退避）
  validate_etf_edge.py  ETF 信号严格复核（聚类 bootstrap / 配对 / 样本外 / 成本）
  build_watchlist.py 个股 / ETF / Reddit 三个来源按代码合并去重
  build_universe.py  成分股并集（标普 500 / 纳指 100 / 罗素 1000 / 罗素 2000），每次运行核对成分并加入新上市公司
  indicators.py      指标定义、计算与综合指数
  signal_coverage.py  信号总数、每月买点数、离高低点的距离，给信号功能页用
  xls.py             读 .xls / .xlsx（席勒 CAPE、FINRA 融资余额），只用标准库
  content/indicators.py  每个指标页的搜索标题和句中叫法；新指标必须在这里加一行
  build.py           生成 catalog.json / catalog.js / series/*.js
  build_extra.py     sectors / global / research / crypto
  fetch_panic.py     三大指数长历史（Yahoo，^GSPC 1927 起 / ^IXIC 1971 / ^DJI 1992）
  build_panic.py     回撤分段与路径 -> data/panic.json
  build_history.py   指数逐月 / 逐年收益、各类事件之后的走势 -> data/history.json
  build_screener.py  筛选索引 screener.json
  backtest_screener.py  旧的因子榜回测（保留作对照）
  signal_rules.py       买卖信号规则，Python 侧唯一一份（前端在 app.js）
  backtest_signals.py   信号回测：买入到卖出的胜率、相对标普、随机买入对照
  backtest_trades.py    组合回测：把信号变成净值曲线，与标普/等权基准对比
  filers.py          13F 机构名单与解析：按 CUSIP 对应代码、识别拆股、合并更换过申报主体的机构
  fetch_insiders.py  高管与董事的公开市场买卖（SEC Form 4）；季度文件 + 之后每天的申报，全新环境用 pipeline/seed/insiders.json.gz 起步
  fetch_financials.py  营收 / 净利 / 经营现金流 / 资本开支（SEC XBRL），境外公司按申报货币逐家读取
  web_data.py        浏览器用的精简副本：screener / extra_rows / sectors / global / catalog 的 .js 只含页面要画的字段；完整数据在同名 .json
  build_company.py   data/insiders.json 与 data/co/{代码}.js，要在 build_screener.py 之后跑
  build_holdings.py  data/holdings.json 与 holders.json，要在 build_screener.py 之后跑
  sector_funds.py    板块与行业 ETF 名单（11 个板块 + 49 个行业 / 主题）
  patterns.py        形态识别（8 种）与历史表现 -> data/patterns.json
  recent_signals.py  每只标的近 21 个交易日内最近一次买卖信号 -> data/recent.json
  fetch_logos.py     下载公司图标与机构头像（手动运行，结果进 git）
  build_landing.py   落地页用的小数据包：历史走势与买卖点、持仓、跌幅（约 20 KB），以及跑马灯的历史信号成绩 wins.js（约 7 KB，每条带一段走势）
  site_shell.py      公开页面共用的页头与页脚、功能清单 FEATURES；直接运行会更新 6 个手写页面
  content/           功能落地页文案 features.py 与文章 learn/*.md
  build_content.py   功能落地页 site/features/ 与文章 site/learn/，由 build_pages.py 调用
  freeze_cases.py    文章里的历史案例（形态、深跌、倒挂、板块年度涨跌）写进 content/cases.json，改了案例清单后手动跑一次
  build_tools.py     免费工具页 site/tools/（超卖股票、标普回撤、牛熊市），由 build_pages.py 调用
  covers.py          按文章开头的 keyword 与 cover 画封面（手动运行，结果进 git）
  build_pages.py     个股 / 指标静态页、sitemap.xml、robots.txt（供搜索引擎收录）
  indexnow.py        发布后把有变化的页面通知 Bing、Yandex 等（IndexNow），由 daily-update.yml 调用
  stamp_assets.py    发布时给脚本和样式的地址加内容版本号（只改 _site），避免新页面用到缓存里的旧脚本
  prune.py           清理过期 13F 与冗余缓存
  verify.py          数据与前端一致性校验
  verify_code.py     只看代码的校验（页面、图表、翻译），几秒跑完；PR 自动检查和 verify.py 共用
site/
  index.html         落地页（信号窗口、市场、指标区间、提醒、6 张模块卡、页脚）
  app.html           工作台（侧栏 + 顶栏 + 10 个模块 + 页脚）
  privacy.html terms.html   隐私政策与服务条款（Google 登录要求提供）
  assets/shell.css   设计令牌、侧栏、顶栏、控件规范、响应式
  assets/shell.js    抽屉、个人中心里的语言和显示模式
  assets/analytics.js  Google Analytics 和 Microsoft Clarity，只在 dipgod.com 上运行；工作台按模块计页面浏览，不加载 Clarity
  assets/site.js     公开页面共用：Features 菜单、语言与主题的应用、回到顶部
  assets/content.css content.js   功能落地页与文章的样式、图表悬停
  assets/landing.css 落地页样式
  assets/modules.js  首页和功能页共用的模块：信号走势图 calls（5 只自动轮播）、战绩网格 wins（带走势小图，轮流刷新）、logo 墙 wall，元素写 data-mod 即可
  assets/landing.js  落地页文案（8 种语言）、图表、各模块预览
  assets/zones.js    指标的过高 / 过低区间：阈值、名称、着色（落地页与工作台共用）
  assets/icons.js    Phosphor 实心图标 sprite（MIT 许可）
  assets/account.js  「我的股票」（自选股、手动持仓、券商持仓）和「个人中心」（登录、邮件提醒、删除账号）；与 api/ 通信
  assets/app.js      工作台逻辑：路由、SVG 图表、弹窗、信号页
  assets/styles.css  组件样式（含暗色覆盖）
  assets/i18n*.js    8 种语言文案（i18n-signals.js 为信号页专用，i18n-account.js 为「我的股票」专用，i18n-panic.js 为回撤路径专用，i18n-pages.js 为板块 / 持仓 / 形态页专用，i18n-research.js 为研究 / 近期信号 / 持仓排序专用，i18n-company.js 为内部人与财务专用，i18n-ui.js 为界面短文案、覆盖前面的同名键）
  assets/company.js     内部人页、个股页的财务与内部人两块、对比工具里的财务表
  assets/pager.js       全站列表共用的分页：cut 取当前页，put / bar 画页码；每页条数存在浏览器里
  assets/share.js       分享窗口：把当前图表画成图片，复制、保存或发到各平台；点「Share」时才加载
  assets/research.js    研究页全部工具（下跌、逐年、持有、事件、指标位置、月份、对比）
  assets/flags/      各市场的国旗（手画 SVG，共约 10 KB；Windows 不显示国旗 emoji，所以用图片）
  assets/coins/      BTC / ETH / USDT 图标
  assets/logos/      公司与 ETF 图标，每张不到 1 KB，按需加载；缺图时显示首字母
  assets/filers/     机构图标与投资人头像，头像出处见 credits.html
  assets/pages.css   静态个股 / 指标页样式
  features/ learn/ tools/ indicators/ sitemap.xml robots.txt   由 build_pages.py 生成，不进 git
  data/sectors.json     11 个板块 + 49 个行业：各周期收益与相对标普；日线在 data/sector_px/
  data/global.json      12 个市场 + 3 个汇率
  data/research.json    条件基准率、回撤登记、季节性
  data/panic.json       回撤路径：26 段标普历史下跌 + 当前一段，按交易日叠加
  data/history.json     三大指数长历史：月末收盘、年度收益与年内最深跌幅、事件统计
  data/insiders.json    内部人买卖：1 周 / 1 月 / 3 月 / 1 年各家人数与金额、本月最大买入、逐月占比
  data/co/{代码}.js     单只股票的年度 / 季度财务与近一年内部人交易，打开个股时才加载
  data/holdings.json    78 家机构与名人的 13F 持仓与季度变动；data/holders.json 按股票反查持有人
  data/patterns.json    当前出现的形态、60 个交易日前的形态与实际后续、每只股票的两个目标位与失效位、各形态先到目标的比例（附随机日对照）
  data/recent.json      信号页列表的唯一数据来源
  data/last_signals.json 每只股票最近一次信号（不限时间）与之后的涨跌，只给 Chrome 插件用
  data/signals_today.json  当天全部买卖信号（按代码），后端发邮件提醒时读取
  data/crypto.json      恐惧 & 贪婪指数：仪表盘、五档分布、BTC 叠加序列
  data/screener.json    约 2,990 只个股的指标（含个股自身历史分位）、指数归属与迷你走势，1.8 MB
  data/screener_evidence.json  信号证据：样本外 / 训练期 / 随机买入三组的胜率与相对标普收益
  data/etf_list.json         129 只主流 ETF 清单，浏览器副本（信号页懒加载）
  data/extra_rows.json       129 只 ETF + 7 只热议独有标的的主表格行（与个股同构）
  data/etf_signals.json      129 只主流 ETF 的试跑信号与随机日基准
  data/watchlist.json        个股 / ETF / Reddit 合并去重后的统一池（信号页懒加载）
  data/px/             个股 + 主流 ETF 日线，**唯一一份**（构建与前端共用，见「价格存储」）
  data/              构建产物（catalog + 序列，JSON 与 JS 双份）
api/                 后端（Cloudflare Worker + D1），见「后端」一节
extension/           Chrome 插件：标出网页里的股票代码，悬停看卡片，点图标打开侧边栏（本页股票、搜索）；只读网站的公开数据，不随网站发布
  detect.js          识别规则（$、交易所、公司名、常见词排除），content.js 标记与悬停卡片，panel.js 侧边栏，welcome.html 安装后打开的使用手册，options.html 设置（所有网站开关），sites.js 点图标才读取的券商与银行
                     上架：pack.sh 生成上传包，store/ 是商店文案、权限说明和截图，background.js 取数据
                     本地试用：chrome://extensions → 开发者模式 → 加载已解压的扩展程序 → 选 extension/；测试：node --test extension/test/*.test.js
research/
  signals/           买卖信号的调研方案与评估（不存放实现代码，见该目录 README）
data/raw/            原始数据缓存（可删除后重下）
```

前端零依赖、零构建。序列以 `<script>` 形式按需加载，因此直接双击 `index.html`（file://）也能正常使用。

---

## 页面结构

站点分成两个页面：

| 页面 | 文件 | 内容 |
|---|---|---|
| **落地页** | `site/index.html` | 导航、标题与入口、信号窗口（买入/卖出列表 + 所选股票一年走势与买卖点 + 6 个市场）、规模数字、综合指数、可切换的指标区间图、自选股与提醒邮件、6 张模块卡、页脚；全部用当天真实数据 |
| **工作台** | `site/app.html` | 左侧栏 10 个模块 + 顶栏（搜索）+ 内容区；移动端改为抽屉式侧栏与底部标签栏 |

设计系统：
- `assets/shell.css` — 令牌（字阶、间距、圆角、控件尺寸 `--ctl-h`）、按钮/下拉/输入、侧栏、顶栏、响应式
- `assets/landing.css` — 落地页布局
- `assets/icons.js` — Phosphor 实心图标 sprite（MIT 许可），用 `<svg class="i"><use href="#i-xxx"/></svg>` 引用
- `assets/shell.js` — 抽屉、个人中心里的语言和显示模式
- `assets/landing.js` — 落地页文案（8 种语言，与工作台共用语言设置）、`previews()` 画各模块预览；信号、持仓、跌幅来自 `data/landing.js`，避免首页加载 2 MB 的信号数据；走势图、成绩网格和 logo 墙在 `assets/modules.js`

**视觉规则**（2026-12-24 起以 Tradytics 的界面为参考，只借鉴布局与交互，不用它的标志、字体和图形）：
- 灰底放导航，白色面板贴满其余区域。区块之间只用一条贯穿到边缘的细线，不给内容套框；数字用细线网格排列（`.cells`）。
- 少用圆角：面板、卡片、窗口、抽屉一律直角，控件和标签 2–3px，只有数据点是圆的。
- 数字优先：每个读数尽量带上走势线、分位条或占比条，让人不点开也能比较。
- 只有能按的东西有描边：按钮、下拉、输入框、互斥切换（`.ranges`、`.seg-tabs`）。落地页的卡片是例外。
- 颜色只表示涨跌、区间或状态，其余一律用墨色；信号用浅底标签（`.sig-tag`）。不用渐变、光晕和装饰图标。
- 页面面向用户：不写方法、定义、备注和数据来源说明（工作台、落地页、静态页都一样）。只保留页脚的「非投资建议」；数据来源与回测局限写在服务条款里。指标静态页的开头留一句定义供搜索引擎收录。
- 每个分类的数量只在悬浮或键盘聚焦时出现。
- 红绿紫各有两档：文字用 `--bull` / `--bear` / `--heat`（对比度 ≥4.5），线条、色块、标记用更亮的 `-fill`，标签底用 `-bg`。红绿只表示涨跌和买卖。指标过高 / 过热用红（`hot`），过低 / 过冷用蓝（`cold`），全站一致。紫色只用于对比的第二条线和占比条。
- 有公认阈值的指标画过高 / 过低区间，进入区间的线段换色加粗，当前状态写成标签；没有公认阈值的按自身历史第 10 / 90 百分位。
- 个股只展示买卖信号，不展示算信号用的均线、RSI 和阈值。各部分相加为 100% 的数据用一个环形图，不拆成多条进度条。
- 对比线用实线；两个都是价格时换算成涨跌幅，共用一条纵轴。
- 图表：纵轴在右，网格为点线，最新值贴在轴上；悬浮时日期和数值分别标在两条轴上。

**控件规范**：高度 32px（`--ctl-h`，小号 30px）、圆角 3px、同一内边距；落地页的大按钮高 48px。
动效只有两档：颜色 .15s，位移 .25s；系统设为减少动态时全部关闭。
**默认语言为英文**（不跟随浏览器），语言菜单里繁体中文排在最后；不提供简体中文和阿拉伯语，之前选过的人会回到英文。主题为纯图标按钮（跟随系统 / 浅色 / 深色）。

**响应式断点**：≥1101px 左侧导航（可折叠为图标栏）+ 面板内滚动（滚动容器是 `.shell-main`，不是 `window`）；≤1100px 侧栏变抽屉、页面整体滚动；
≤1020px 并排的两栏改为上下；≤760px 显示底部标签栏、隐藏次要表格列、数字格每行两个。信号表：≥1700px 显示触发项，≥1900px 再显示行业。

## 后端（api/）

页面仍是静态站。只有需要账号的功能走 `https://api.dipgod.com`（Cloudflare Worker + D1 数据库）：

| 功能 | 做法 |
|---|---|
| 自选股 | 不登录时存在浏览器（`dipgod.watch`）；登录后合并并同步，上限 200 只 |
| Google 登录 | 授权码流程（PKCE + state + nonce），只取账号 ID 和邮箱；会话 30 天，数据库只存 Cookie 的哈希 |
| 手动持仓 | 填代码、数量和平均成本（选填），按最新收盘价算市值和损益；不登录时存在浏览器（`dipgod.hold`），登录后同步，未登录时改过的以本机为准；每只股票一条，上限 200 |
| 邮件提醒 | 每小时检查一次 `signals_today.json`，自选股有新信号才发，每人每个交易日最多一封 |
| 站点监控 | 更新失败、数据过期时给站长发邮件，见下 |
| 券商连接 | 通过 SnapTrade，固定只读；持仓在打开页面时读取，不入库；用户密钥加密保存 |

没有配置密钥的功能不会显示；后端连不上时，网站和本地自选股照常可用。

```bash
cd api && npm install       # wrangler 需要 Node 22.19+，已作为项目依赖装好，不影响系统 Node
npm test                    # 接口与监控测试，不联网
npm run dev                 # http://localhost:8787，配合 python3 serve.py 用 http://localhost:8765 打开
npm run deploy              # 迁移数据库并发布
```

密钥用 `npx wrangler secret put 名称` 设置：`APP_SECRET`（随机长字符串，更换后已连接的券商要重连）、`GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET`、
`RESEND_API_KEY`、`SNAPTRADE_CLIENT_ID`、`SNAPTRADE_CONSUMER_KEY`。本地放 `api/.dev.vars`（不进 git），并把 `SITE_URL`、`API_URL` 设为上面两个 localhost 地址。
Google 的回调地址是 `https://api.dipgod.com/auth/google/callback`。`SNAPTRADE_MAX_USERS` 限制连接人数，免费档为 5。
券商连接入口目前隐藏：`api/wrangler.jsonc` 里的 `BROKER` 改为 `on` 并重新部署后端即可恢复。
产品邮箱 `contact@dipgod.com` 由 Cloudflare Email Routing 转发。

**更新监控**（`api/src/watch.js`）：发到密钥 `ALERT_EMAIL` 里的地址；仓库是公开的，地址不要写进代码。没设时不发。

- **更新失败**：`daily-update.yml` 最后的 `notify` 任务把 main 的结果报给 `POST /ops/update`，失败马上发信，写明步骤和运行记录。身份用 GitHub 签发的短期令牌核对，只认本仓库 main 上的这个 workflow。
- **数据过期**：每小时读一次线上的 `site_stats.json`。一个交易日的数据到次日 04:00 UTC（北京 12:00）还没上线就发信，周末和美股休市日不算；临时休市（如国葬）不在日历里，会误报一次。
  `px_as_of` 是九成股票都已到达的日期，能发现只更新了一部分的情况；FRED 每日指标落后 3 个交易日以上另发一封；网站连续 3 次打不开也会发。
- **没能准点启动**：后端触发更新用密钥 `GITHUB_DISPATCH_TOKEN`（GitHub fine-grained token，只选本仓库，权限只给 Actions 读写）。令牌过期或被拒时发信，更新由 GitHub 自带的定时兜底。没设时只靠备用定时。
- 同一个问题只发一封，恢复后再发一封；没发出去的下个小时重试。

## 静态页与站点地图

工作台用 hash 路由，搜索引擎看不到 `#` 之后的内容。`build_pages.py` 因此为每个指标、每只标普 500 / 纳指 100 成分股
各生成一个英文静态页，加两个目录页，并写出 `sitemap.xml`（约 630 个网址）和 `robots.txt`。信号规则与 `app.js` 相同。

**功能落地页**（`site/features/`）：工作台侧栏的每个模块一页，承担搜索收录，按钮再进工作台。新增模块时：
1. `site_shell.py` 的 `FEATURES` 加一行，`i18n-site.js` 加 `n.*` / `d.*` 两个键（8 种语言）；
2. `content/features.py` 加文案，需要示意图时在 `build_content.py` 的 `BLOCKS` 加一块；
3. 运行 `python3 pipeline/site_shell.py`，菜单、页脚、功能总页和站点地图会一起更新。侧栏有模块而没有落地页时 `verify_code.py` 报错。

**多语言页面**（`site/ja/`、`site/de/` 等 7 种语言，生成物不进 git）：`localize.py` 在构建时把首页、FAQ、关于、功能页和工具页译成独立网址，
带 `hreflang`、canonical 并写入站点地图。译文在 `content/locales/<语言>.json`，键是英文原句，数字和日期写成 `{0}`、`{1}`，链接写成 `<1>…</1>`。
改了英文文案就要同时改 7 个文件：`verify_code.py` 会指出漏译，`build_pages.py` 末尾列出还是英文的句子。
漏译不会中断每日更新，那一句先显示英文。文章、隐私、条款、数据来源和 404 只有英文。

**文章**（`site/learn/`）：`content/learn/*.md`，一篇一个文件，开头写标题、描述、相关功能与文章、参考来源。至少 4 个参考来源、
5 个站内链接，数字尽量用 `{…}` 从当天数据取；写死的结论用 `holds` 声明，数据不再支持时构建会提示。

**文章封面**：开头再写两行，`keyword`（左侧大字，用 ` / ` 换行，最多 3 行）和 `cover`（右侧示意图，用来总结全文），然后运行 `python3 pipeline/covers.py`。
它只重画改过的封面，浅色和深色各一张，存到 `site/assets/covers/` 并进 git；文章页、各处文章卡片和社交分享图会自动用上。
示意图有 8 种：价格线、分区、横条、时间点、对应关系、两条曲线、仪表盘、形态，写法见 `covers.py` 开头。封面上只写不随每日数据变化的内容。
要在装有 Chrome 和 Pillow 的电脑上画；没写封面、关键词太长或改了没重画，`verify_code.py` 都会报错。

**页脚外链徽标**：在 `site_shell.py` 的 `BADGES` 加一行链接，再运行 `python3 pipeline/site_shell.py`。一次显示一个，多于一个时每 5 秒轮播；图片徽标统一显示为灰度。图片从对方网站加载，加新的图片徽标时要同步更新 `privacy.html` 里的名单。

**Pricing** 已在 `site_shell.py` 的 `LINKS` 预留，页面做好后把最后一项改为 `True` 即显示。

- 域名：默认 `https://dipgod.com`。首次绑定要在仓库 Settings → Pages → Custom domain 填 `dipgod.com`，再到域名商处把 DNS 指向 GitHub Pages；
  用 Actions 发布时，仓库里的 `CNAME` 文件不起作用。要换别的地址，在 Settings → Variables 设 `SITE_URL`（本地用环境变量），canonical 与站点地图会一起换。
- 网站图标是 `site/` 根目录的 `favicon.ico`、`favicon.svg`、`favicon-96x96.png`，换 logo 时三个一起换。不要改回写在网页里的 `data:` 图标，Google 搜索结果抓不到。
- `robots.txt` 只在域名根目录有效。`dipgod.com` 绑定生效前（仍用 GitHub Pages 默认地址时）搜索引擎不会读它。
- 暂不为全部约 2,900 只个股生成页面，避免新域名出现大量雷同页面；确认收录后再放宽 `PAGE_GROUPS`。

## 搜索引擎与统计

- **Google Search Console / Bing Webmaster Tools**：用 Cloudflare 里的 DNS 记录验证（`google-site-verification` TXT、指向 `verify.bing.com` 的 CNAME），不要删。站点地图已提交。
- **IndexNow**：密钥是 `site/` 下那个 32 位文件名的 `.txt`，本来就是公开的。每次发布后只提交站点地图里新增或 `lastmod` 有变化的页面。
- **GA4**：媒体资源 DipGod，衡量 ID 在 `assets/analytics.js`。数据流里已关掉「基于浏览记录的页面更改」，因为工作台的切换由脚本自己上报，两边都开会重复计数。转化事件由 `assets/account.js` 上报：`star_add`（加星）、`alert_click`（点 Get alerts）、`signin_prompt`（弹出登录提示）、`signin_click`（点 Google 登录）、`sign_up` / `login`（新用户 / 老用户登录成功），带来源位置，不带股票代码。
- **Microsoft Clarity**：项目 DipGod（`10116c65kgo`），录制公开页面的点击和滚动。工作台不加载：Clarity 只遮文字，股票 logo、链接和收藏按钮仍会暴露自选和持仓，与隐私政策不符。

## 信息架构

左侧导航分三组共 10 个页面，用 hash 路由切换（`#/overview` 等），全部是静态渲染。右上角可切换**浅色 / 深色 / 跟随系统**（默认跟随系统，选择会记住）。

| 页面 | 内容 |
|---|---|
| **概览** `#/overview` | 全页共用 5 等分网格（宽的面板占 2 或 3 格，竖线上下对齐）：综合指数仪表盘 + 历史曲线（1Y 每日 / 5Y 每周 / MAX 每月）+ 历史对比 + 五个分项及其 22 个构成指标（点开看详情）+ 10 个主要市场（含走势线）+ 市场宽度（涨跌家数、站上 200 日线、近 52 周高点、RSI<30，只数个股）+ 买卖信号（各取前 5 个）+ 本月变化最大（每个分类取一个，按变化占自身 5 年区间的比例排）+ 全部个股单日涨跌分布 + 板块与全球热力表 |
| **指标** `#/indicators` | 139 个指标，按 10 个分类分组，可筛选，点开看详情与对比 |
| **板块** `#/sectors` | 所选板块与标普 500 的走势对比（6M–10Y）；11 个 GICS 板块与 49 个行业 / 主题两张表，看 6 个周期的收益与相对标普 |
| **加密** `#/crypto` | 恐惧 & 贪婪仪表盘 + BTC 叠加图（1年/3年/5年/10年/全部）；BTC/ETH、资金费率、稳定币总供应、USDT 供应、**BTC 市值占比、USDT 市值占比、加密总市值、山寨季指数**、与纳指相关性 |
| **全球** `#/global` | 12 个主要股指 + 3 个汇率，带国旗；着色表看最新点位与 7 个周期（1D/1W/1M/3M/6M/YTD/1Y），点表头排序；点开可看 1Y/3Y/5Y/MAX 走势 |
| **内部人** `#/insiders` | 高管与董事在公开市场的买入与卖出，每笔 ≥ 1 万美元；人数按本人去重，成交价偏离当天收盘过多的（外币或本土股申报）不计。可按时间、板块、人数筛选 |
| **持仓** `#/holdings` | 78 家：知名投资人、对冲基金、激进投资人、主权与公共基金、资产管理公司。最多人持有 / 买进 / 卖出，可分类与搜索；`#/holdings?f=norges` 直达某一家。**不计期权**（申报的是名义金额）；变动金额 = 股数变化 × 季末价，不含涨跌，拆股已还原；缺上一季文件时不显示变动。挪威央行每半年申报一次 |
| **形态选股** `#/patterns` | 8 种形态（杯柄、头肩底、双底、上升三角、牛旗、头肩顶、双顶、下降三角），只列近期突破的股票，另一页签是 60 个交易日前的突破与结果。卡片画出该股自己的两个目标位（突破后半个、一个形态高度）和失效位（反向半个高度），附先到目标 1 的历史比例与随机日对照。完整目标比该股 60 日正常波动还远的不列，历史统计用同一条件；默认先显示看涨形态。**没有一种形态稳定胜过随机日（牛旗的优势只在较早的一半历史里），不当作买卖信号** |
| **信号** `#/screener` | 约 3,130 只标的（2,991 只个股 + 129 只主流 ETF + 12 只 Reddit 独有）的**全部 / 买入 / 卖出**三榜；顶部分组 chips：全部 / 标普500 / 纳指100 / 罗素1000 / 罗素2000 / **ETF** / **Reddit 100**，按代码去重后同一标的只占一行；表格列：现价、1D、1M、1Y、52 周位置、走势；顶部一行放信号数与样本外胜率、随机对照；可搜索、点表头排序（第三次点击还原）、点开看走势、买卖点、历次交易与持有机构。**实测无 edge，见「信号：定义与实测」**。各分组的数量在鼠标悬浮（或键盘聚焦）时显示。 |
| **研究** `#/research` | **回撤路径**（把历史每次 10%+ 下跌叠在同一交易日坐标上，含 5 张对照卡；可切标普/纳指/道指，`#/research?m=ndx` 深链）、条件基准率（9 个指标 × 10 分位）、回撤登记（与图表同一套分段）、季节性 |

## 界面功能

- **仪表盘**：5 段圆弧，只给当前区间上色，中间是读数与状态；综合指数与恐惧 & 贪婪共用 `gaugeSVG()`。
- **搜索面板**：`⌘K` / `Ctrl+K` / `/` 或顶栏搜索框打开，一处搜股票、ETF、指标、全球市场和页面；上下键选择，回车打开。没输入时列出页面和主要市场。
- **详情面板**：从右侧滑出，列表留在左边。从列表打开时可用标题栏的上下箭头或 `J` / `K` 逐条翻看，区间保持不变，当前行高亮。
- **侧栏折叠**：选择记在 `dipgod.sidebar`。
- **指标弹窗**：区间切换（1Y/3Y/5Y/10Y/MAX）、**全屏**、**任选指标对比**（共用横坐标、左右双纵轴、悬停同时读数）、图表中央的 `DipGod.com` 水印。
  **横坐标按真实日历时间线性映射，不按数据点编号**：`compact()` 把近 5 年留日频、更早只留月度，
  若按点编号等距会让 30 年和 1 年占同样宽度。刻度取等距整年（长跨度）或等距年月（≤4 年），
  悬浮与拖选都用同一套时间映射反查；日期异常时自动回退索引等距，不会画崩。
- **弹窗地址**：打开弹窗会写进网址（`#/indicators?i=vix`、`#/global?g=jp`、`#/screener?s=NVDA`），可分享、刷新、用浏览器后退关闭；旧格式 `#vix` 仍可用。
- **键盘**：可点的行都能聚焦并用回车打开；弹窗内 Tab 不会跑到背后，关闭后焦点回到原处。
- **综合指数构成**：概览页「综合指数怎么算」展开后列出 22 个构成指标及各自当前分位。
- **配色约定**：全站 **绿涨红跌**，只表示数值方向，不表示利多利空（VIX 上升也是绿色）。
- **个股走势图**：价格线用中性色（浅色主题为黑、深色主题为浅），颜色只留给信号与选区；买入 = 价格下方的绿色正三角（▲），卖出 = 价格上方的红色倒三角（▼）。
  鼠标在图上**拖拽可框选任意区间**，实时显示该区间的涨跌幅、起止日期与两端价格，选区内的线按方向变绿/变红；
  单击清空选区，未框选时保持原来的逐点悬浮读数。触屏保持滚动，不启用框选。
- **多语言**：默认英文，可切 8 种语言（繁体中文排在最后）；选择写入 `localStorage` 并跨会话保留。
- **图上没有信号时**：股价那一行写一句「No signals yet」（从未出现过）或「No signals in this period」（所选时间段内没有），不留空白让人疑惑。
- **图表配色**：所有 SVG 图表的颜色由 `chartInk()` 按当前主题解析，不写死字面色值——浅色主题黑线、深色主题浅线，都配点线网格；坐标轴文字、图例、水印、信号三角描边（用画布底色做描边）同步切换。
  主题切换时若个股弹窗打开，只重绘图表（保留当前页签与区间），不重建整个弹窗。

---

## 信号：定义与实测

2026-12-24 起，买卖点按两件事一起选：标在低点和高点附近，也不漏掉太多明显的。规则只写在 `pipeline/signal_rules.py` 的 `signals()`。用户看到的图、列表、邮件和静态页都经过 `pipeline/signal_log.py`，
它把标记写进价格文件的 `s` 字段，网页只负责画，不再自己算。

| 信号 | 条件（倍数单位是该股票自己的月波动率） | 再次标记 |
|---|---|---|
| 买入·超跌 | 120 日收盘新低 · 比 120 日高点低 ≥ 3 倍（标普没比 120 日高点低 6% 以上时，要 ≥ 4 倍）· 低于 20 日均线 ≥ 0.8 倍 | 隔 60 日，或再低 1.5 倍 |
| 买入·上涨中的股票 | 60 日收盘新低 · 比 120 日高点低 ≥ 4 倍；标普回落 3% 以上时，低 ≥ 3 倍或 ≥ 30% 即可 · 低于 20 日均线 ≥ 0.8 倍 | 隔 60 日，或再低 0.7 倍 |
| 卖出·过热 | 250 日收盘新高 · 比 120 日低点高 ≥ 4 倍 · 高于 20 日均线 ≥ 0.5 倍 | 隔 60 日，或再高 2 倍 |

- 每天的信号由后台写进 `sig` 字段，列表、图和邮件一致；标记只用当天及以前的价格。
- **一天只有一个收盘价**：第一次存下的收盘价以后不改，只有拆股才整只重抓（`pxstore.merge`）。
- **存档（现在关着，规则还在调）**：定稿时把 `signal_log.py` 的 `START` 设成第一个交易日，之后已发布的标记只增不改，
  存在 `data-history` 分支的 `signals/log.csv`。存不进去或旧行被动过，当天就不发布。
- **定稿后改规则**：换 `RULE` 编号，并在 `CHANGES` 写明从哪天起、改了什么（8 种语言，显示在信号页底部）；
  新规则只决定那天以后的信号，漏写会直接报错停下。测试：`python3 pipeline/test_signal_log.py`。
- 上涨中 = 200 日均线高于 60 个交易日前，且近 120 日内创过一年新高。
- 每只股票五年约 7 个标记。2023-11 起抓到 28% 的波段低点、19% 的波段高点；其余会漏。
- **位置准不等于赚得多**：按信号买卖胜率 63.0%，同期随机买入 69.6%，所以网站不展示胜率。没有退市股，结果偏乐观。
- 选型过程、局限与被否决的方案见 [`research/signals/signal-position.md`](research/signals/signal-position.md)。

两条会让后续研究重复犯错的坑，已单独写在 [`research/signals/edge-audit.md`](research/signals/edge-audit.md)：
① 池内没有退市股，所有多头回测只是**上界**；② 财报数据只有日期没有盘前/盘后时间戳，
按「公告日收盘入场」做出的财报后漂移是**前视偏差**（+2.28% → 次日入场 +0.04%）。

外部方案与社区脚本的调研结论放在 [`research/signals/`](research/signals/README.md)：
外部量化提案、TradingView 主流信号族（ATR 止损翻转 / 振荡器交叉 / SMC / KNN 分类）各自的机制与缺陷。

## 回撤路径（研究页）

把历史上每一次 10% 以上的下跌叠在同一个坐标上，横轴是**距高点的交易日数**，纵轴是**距高点的百分比**，
所以「第 33 天」在 1929 年和今天指同一件事。紫线是当前这一段，灰线是历史，圆圈是各自的最低点。

**分段口径**（`build_panic.py`，20 行可复现）：一段下跌从高点算起，跌够 10% 才成立，最低点之后
**直到指数重新站上那个高点才算结束**；今天这段仍进行中，单列。历史路径到各自最低点就结束，
当前这段没有最低点，画到今天。6M / 1Y 只显示在该时长内见底的下跌，MAX 显示全部，纵轴随最深的一段伸缩。

这意味着 **1929–54 年算一段**（指数直到 1954 年才收复 1929 年的高点），1937 与 1946 不单独成段。

同一份指数换口径会得到完全不同的数：反弹 10% 就另起一段 → 103 段、中位 44 日；反弹 15% → 78 段 / 62 日；
反弹 20% → 63 段 / 70 日。参考产品报 **29 段、中位 49 日**，介于两者之间，无法用这三种规则之一复现，
说明它另有拆分条件（或不同的样本起点）。本项目不拆，理由是拆开之后
「有多少段跌到 −20% 以下」会把同一轮熊市重复计数，而这张图要回答的正是「这次会不会更深」。
**数字对不上是口径不同，不是数据不同**——所以每一段都列在下方表格里，可逐条核对。

当前这段的跌幅、天数与历史对比由页面实时给出，不在这里抄写。

数据用 Yahoo 的 ^GSPC（1927 起，24,841 个交易日）、^IXIC（1971）与 ^DJI（1992），比 Cboe 的 SPX 文件（1975 起）长，
最新收盘与 Cboe 交叉校验（`verify.py`）。纳指/道指的分段更短：中位 −16.4%/51 日、−17.6%/56 日——
长期牛市里 10% 回撤更容易在两个月内结束。

## 指标覆盖（139）

| 维度 | 数量 | 代表指标 |
|---|---|---|
| 趋势与动量 | 14 | 标普500、纳指100、罗素2000、距200日均线、12M动量、回撤、RSI、52周区间位置 |
| 波动率与尾部风险 | 9 | VIX、VIX 5年分位、VIX/VIX3M 期限结构、VVIX、SKEW、VIX9D、VIX1D、波动率风险溢价、**MOVE 债券波动率** |
| 市场宽度 | 6 | 高于200/50日均线比例、涨跌家数净差、52周新高−新低、腾落线、等权/市值权 |
| 情绪与仓位 | 8 | CFTC COT（标普/纳指/VIX/10年债净持仓）、净持仓Z-score、HYG/TLT、XLY/XLP、**融资余额** |
| 利率与曲线 | 14 | 2/10/30年、3个月、10Y−2Y、10Y−3M、实际利率、盈亏平衡通胀、房贷利率、倒挂天数、**期限溢价**、**SOFR** |
| 通胀 | 12 | CPI、核心CPI、PCE、核心PCE、PPI、时薪、粘性CPI、中位CPI、5y5y、**密歇根1年预期**、**食品 CPI**、**汽油价格** |
| 就业与增长 | 29 | 失业率、非农、**新增就业3月均值**、初请/续请、职位空缺、GDP、消费、零售、工业产出、**核心资本品订单**、**新屋开工**、CFNAI、Sahm、**衰退概率**、消费者信心、**GDP 环比年化**、**GDPNow**、**U-6**、**储蓄率**、**耐用品订单**、**产能利用率**、**纽约/费城联储制造业**、**营建许可**、**新屋销售**、**房价**、**企业利润** |
| 流动性与金融条件 | 10 | 美联储总资产、准备金、TGA、ON RRP、净流动性、M2、NFCI、STLFSI、美元指数 |
| 信用与风险偏好 | 14 | 高收益OAS、投资级OAS、BBB OAS、HY−IG、**信用卡违约率**、**巴菲特指标**、原油、黄金、铜金比、**银行收紧贷款比例**、**布伦特原油**、**联邦债务/GDP**、**席勒市盈率**、**标普500 市盈率** |
| 加密货币 | 23 | BTC/ETH、ETH/BTC、资金费率、稳定币总量、USDT 供应与占比、BTC 市值占比、总市值、恐惧贪婪、山寨季、30日波动、与纳指相关性 |

**综合牛熊指数**：趋势 25% · 波动率 20% · 情绪仓位 20% · 宏观信用 20% · 流动性 15%。
每个分项先转成过去 10 年历史百分位（按方向翻转），组内等权平均，再按权重合成 0–100。
历史序列为月度，可回看 1975 年以来。

---

## 数据来源

| 来源 | 用途 | 接口 |
|---|---|---|
| Robert Shiller | 席勒市盈率、标普500 市盈率（月） | shillerdata.com 首页上的 ie_data.xls 链接 |
| FINRA | 融资余额（月） | margin-statistics.xlsx |
| FRED（圣路易斯联储） | 宏观、利率、流动性、信用 | 官方 API `api.stlouisfed.org/fred/series/observations`（免费 Key）；没有 Key 或抓不到时用 `fredgraph.csv?id=` |
| Cboe | VIX 系列、SKEW、SPX 收盘 | `cdn.cboe.com/.../XXX_History.csv` |
| CFTC | COT 持仓（ES / NQ / VIX / ZN） | Socrata `publicreporting.cftc.gov` |
| Yahoo Finance | 指数、ETF、商品 | `query1.finance.yahoo.com/v8/finance/chart` |
| Yahoo Finance | **回撤路径长历史**（^GSPC 1927 起 / ^IXIC 1971 / ^DJI 1992，日线） | 同上，用 `period1/period2` 取全历史（`range=max` 只返回约 170 点） |
| Wikipedia | 标普 500 与**纳指 100** 成分股名单（每次运行更新） | 页面表格 |
| Nasdaq Trader | 各交易所上市代码目录，用来发现新上市公司 | `nasdaqtrader.com/dynamic/SymDir/` |
| Yahoo Finance | **个股 / ETF 日线（2016 起，已拆股调整、未做股息调整）与 OHLC** | `query1.finance.yahoo.com/v8/finance/chart/{T}`（`pipeline/yahoo.py`） |
| Nasdaq | **全市场股票清单（名称/市值/行业）**；连不上时沿用上次结果 | `api.nasdaq.com/api/screener/stocks` |
| Nasdaq | 股票清单与市值排名、纳指 100 成分股（只在连得上时） | `api.nasdaq.com/api/quote/list-type/nasdaq100` |
| Nasdaq | **ETP 全表（5532 行，仅作口径核验，不上页面）** | `api.nasdaq.com/api/screener/etf` |
| Nasdaq | **ETF 净资产 / 50 日均量（筛主流用）**；连不上时沿用上次结果 | `api.nasdaq.com/api/quote/{T}/summary?assetclass=etf` |
| ApeWisdom | **Reddit 股票类版块提及榜（滚动 24h）** | `apewisdom.io/api/v1.0/filter/all-stocks/page/1` |
| Binance | 加密现货 / 永续合约 | `api.binance.com`、`data-api.binance.vision`（镜像） |
| DefiLlama | 稳定币总量与 USDT 流通量 | `stablecoins.llama.fi` |
| CoinMarketCap | 加密总市值、BTC 市值占比 | `api.coinmarketcap.com/data-api/v3` |
| alternative.me | 恐惧 & 贪婪指数 | `api.alternative.me/fng` |
| SEC EDGAR | 13F 机构持仓 | `data.sec.gov/submissions` + `Archives/.../infotable` XML |

**为什么日线从 Nasdaq 换到 Yahoo（2026-12-18）**：`api.nasdaq.com` 不回应云机房的请求（GitHub 的运行机
连上后一直挂到超时），云端第一次全量运行因此空跑两小时被强停；当天从本机也连不上。Yahoo 的 chart 接口免 key、
云端可用，收盘价口径与 Nasdaq 相同（拆股调整、不含股息调整）：AAPL / NVDA / BRK-B / KO / SPY / TLT
各约 2,500 个交易日逐日比对，**收盘价 0 处差异、交易日完全一致**；成交量个别日子差几个百分点（汇总口径不同）。
Yahoo 会给完整浏览器 UA 回 429，所以 `yahoo.py` 只用 `Mozilla/5.0`；8 线程约 300 只/分钟未被限流。
若连续 6 只都被限流，本轮剩下的直接跳过、留到下一轮（不进 7 天冷却），不会再耗到超时。
Nasdaq 只剩股票清单与 ETF 规模核验两处元数据：每轮先用 12 秒探测一次，连不上就沿用上次结果，
全新环境则用仓库里的 `pipeline/seed/universe_target.json` 与 `pipeline/seed/etf_mainstream.json`（2026-11-21 版）。
沿用时市值按各股价格涨跌滚动更新，罗素近似分桶只有在连得上 Nasdaq 的那一轮才会重排。
标普 500 / 纳指 100 成分每轮按 Wikipedia 更新；清单日期之后上市、市值 ≥ 10 亿美元的公司，从交易所代码目录里找出来自动加入
（`pipeline/seed/known_symbols.txt` 是清单当天已上市的代码，用来分辨谁是新的；股数、板块、行业来自 Yahoo）。
ADR 的股数与股价口径不同，算不出市值，不自动加入，除非它是上述指数成分。页面异常或来源连不上时保留原名单。
同一天起 `update.sh` 先抓个股日线再跑 `build.py`：市场宽度改读当天的价格（以前读的是前一天的），
全新环境第一次运行也不会因为宽度样本为 0、ETF 与个股重复而校验失败。

**日线字段**：Yahoo 的 chart 接口返回 `date / open / high / low / close / volume`。
给浏览器和筛选器用的 `pxstore.py` 仍只留收盘价与成交量（单份 + 日序号编码，不改）。
研究与回测另有一份 `data/raw/ohlc/{T}.json.gz`（gzip 压缩 OHLCV），由 `backfill_ohlc.py`
分批补齐，`update.sh` 每天最多补 800 只尚未齐的。ATR、ADX、KDJ、布林带、缺口、Supertrend
都基于它；因为它不进浏览器，ATR/ADX 目前**只用在研究脚本里**，
没有并入前台信号，前后端规则因此始终一致。

**指数口径**：标普 500 与纳指 100 用官方成分名单；罗素 1000 / 2000 无法免费获取官方成分
（iShares 的 IWM/IWB 持仓 CSV 已上反爬），改用 Nasdaq 清单的**市值排名近似**——前 1000 名当罗素 1000，
1001–3000 名当罗素 2000。因此罗素的入选会与官方有出入（官方还含盈利与流动性筛选）。
「彭博 500」没有对应的标准指数，按标普 500 处理（已包含）。

许可提醒：这些接口可免费访问，但**免费查看 ≠ 允许商业再分发**。用于商业产品前请分别核查各来源条款
（尤其 Cboe、S&P 指数、Yahoo）。本项目定位为研究与学习。

---

## 数据工程约定

- **发布滞后**：COT 周二持仓、周五发布；CPI/PPI 约滞后 15 天，PCE 约 30 天。指标详情页会标注最新数据日期。
- **频率**：日/周/月/季混合，各自按原始频率计算，不做跨频率硬拼。
- **修订**：FRED 宏观序列存在修订，本项目使用最新版本（非实时 vintage），严格回测需自行处理。
- **宽度口径**：用当前 502 只成分股回算历史，存在幸存者偏差；页面已标注为「成分股广度代理」。
- **净流动性**：`WALCL − TGA − ON RRP` 是市场常用代理，不是官方定义，单位统一为十亿美元后对齐到周度。
- **时间戳**：每条序列保留 `observation_date`；详情页显示样本起点与最新日期。

---

## 数据更新与缓存

`./update.sh` 依次执行：抓取 → 构建 → 清理 → 校验。数据**不是实时**的，是批量快照；页面上的 `as_of` 就是数据截止日。

**缓存按新鲜度刷新**（`pipeline/common.py: is_fresh`）：

| 数据 | 缓存有效期 | 原生更新频率 |
|---|---|---|
| FRED / Cboe / Yahoo / Binance / 加密与情绪 JSON | 20 小时 | 日（部分月/季） |
| CFTC 持仓 | 6 天 | 周 |
| SEC 13F / 成分股名单 | 7 天 | 季 / 不定期 |
| ETF 规模核验（summary） | 30 天 | 不定期 |
| 主流 ETF 日线 | 20 小时 | 日 |
| Reddit 提及榜 | 不缓存，每日一份快照 | 滚动 24h |

- 未过期直接复用缓存，不重复下载；`--refresh` 强制全量重抓，`--max-age N` 临时改 `fetch.py` / `fetch_extra.py` 的有效期，环境变量 `DIPGOD_MAX_AGE` 改全部日更数据的有效期。
- **提供方限流**：Yahoo 对完整浏览器 UA 回 429（只用 `Mozilla/5.0`；限流时全体线程一起退避，连续 6 只被限流就留到下一轮）、Nasdaq 不回应云机房（12 秒探测后沿用上次清单）、CoinGecko 部分端点需 Pro、SEC 要求 UA 带联系邮箱、`api.binance.com` 被墙或对美国 IP 返回 451 时改用 `data-api.binance.vision` 镜像
  （响应不是 JSON 列表一律当失败、不写缓存）；`fapi.binance.com` 拿不到资金费率时改读 `data.binance.vision`
  月度归档，此时 BTC 资金费率只到上个月底（数据新鲜度会告警，不阻断发布）。
- **错误页不当数据**：`http_get` 带 `--fail`，HTTP 4xx/5xx 一律算失败；FRED / Cboe / Yahoo 核心数据写缓存前还要核对内容
  （表头、至少一行、没被截断），缓存里已有的坏文件即使没过期也会重抓。FRED 的 CDN 会随机回 403，
  零星失败隔一会儿再试（最多 3 轮、共 5 分钟）；连续 10 次被拒就停手，多发请求没有用。没抓到的沿用上次的好数据
  （日志里以 `~` 开头），下一次运行从最旧的开始抓，避免总是同一批序列落后。
- **Yahoo 收盘价补全**：美股收盘后几小时内，个股 / ETF 当天日线的 `close` 还是空的。`yahoo.fill_pending_close` 在确认已收盘后，
  改用同一响应里的 `meta.regularMarketPrice`（不含盘后价）；之后每次运行都用 Yahoo 的最新日线覆盖最近 6 天，收盘价和成交量以正式数据为准。
- **FRED 官方 API**：设了环境变量 `FRED_API_KEY`（云端是同名 GitHub Secret）就先走 API，抓不到的再走上面的网站 CSV；
  不设则全走网站 CSV，云端大多会被拒。Key 经 stdin 传给 curl，不进命令行、报错和日志。
  日志汇总分三类：`up to date` / `using an older copy` / `failed`，有沿用旧数据时在 Actions 运行页显示警告。
- **自动更新**：GitHub Actions（`.github/workflows/daily-update.yml`）每天在云端跑两次 `update.sh`：
  22:17 UTC（北京 06:17）收盘后更新行情，02:47 UTC（北京 10:47）补上 Cboe 约 02:10–02:20 UTC 才发布的 VIX / SPX。
  这两个时间由后端准点触发（`api/src/trigger.js`）；GitHub 自带的定时常晚几个小时，只作备用，网站在该时间之后已更新过就跳过；02:47 那轮还要求 Cboe 的 VIX / SPX 已跟上股票日期（`pipeline/backup_needed.py`）。云端每次运行（定时、合并、手动）都只认 1 小时内的缓存（Cboe 只认 10 分钟，因为它的文件在 02:10–02:20 UTC 陆续更新），避免几小时前跑过一次就整轮跳过抓取。
  通过 `verify.py` 后发布到 GitHub Pages；任何一步失败都不发布，并发邮件通知（见「后端」的更新监控）。也可在 Actions 页手动触发（可选强制全量、只构建不发布）。
- **缓存与历史**：`data/raw` 与 `site/data/px` 放在 Actions 缓存里做增量抓取，丢了只是下一次变慢。
  Reddit 每日快照**不能重抓**，所以另存在孤儿分支 `data-history` 的 `reddit/daily/`，每次运行前取回、运行后提交。

### 每日全量抓取（3001 只个股 + 129 只主流 ETF）

日线来自 Yahoo（`pipeline/yahoo.py`，见上文「为什么日线从 Nasdaq 换到 Yahoo」）。8 线程约 300 只/分钟，
没有「一天只能抓一次」之类的限制，所以 **每次运行都跑完整池**：

```bash
python3 pipeline/fetch_universe_long.py              # 默认一批 3200 只
python3 pipeline/fetch_universe_long.py --status      # 只看覆盖率
SCREENER_BATCH=800 ./update.sh                       # 临时缩小批次
```

- **耗时**：增量更新几分钟；全新环境首次全量 3001 只约 10 分钟（8 线程、约 300 只/分钟）。
- **优先级**：先补齐从未抓过的，再按「最后交易日最早」更新已有文件。中途中断不丢进度。
- **增量**：已有文件只请求 `last_date + 1` 之后的几天，响应从 ~400 KB 降到几百字节。回看 5 天重叠区间，若价格对不上（拆股/补发股息），自动改走全量重抓，避免把两套价格基准缝在一起。
- **代码写法**：类别股统一用 `BRK-B` 这种横杠写法，Yahoo 直接认。
- **失败冷却**：连续失败的股票记入 `universe_state.json` 的 `retry_after`，**7 天内不再重试**，否则每批都会浪费额度在这几十个死代码上。成功抓取后自动清除。

**当前覆盖**（2026-12-28）：目标 3009 只，其中 **2991 只进入列表**（约 100 只上市不满一年：照常显示，历史不够的指标留空，信号要满 253 个交易日才会出现）；其余是已退市代码和刚发行的优先股。另有 141 只主流 ETF / 热议标的共用同一目录。

### ETF 数量口径：为什么不是 5532 只

Nasdaq 的 `api/screener/etf` 一次返回 **5532 行**，但它是**交易所交易产品（ETP）全表**，不是 ETF 基金清单：

- 只有 7 列（代码 / 名称 / 价格 / 涨跌），**没有净资产、成交量、类型字段**，`limit` 参数也被忽略，一次吐全表。
- 里面混着 ETN（票据，不是基金）、单股 2X/3X 每日杠杆、反向、CLO 包装、定义收益/缓冲型产品。
  按名称关键词粗分：杠杆或反向 756、单股/每日 599、定义收益 286、ETN 38、CLO 32。
  85% 是 4 字母代码，绝大多数是近几年发行、规模极小的新品。
- 行业官方口径（ICI）：**2023 年底 3637 只**美国 ETF，2024 年新发 757、退市 187（净增约 559），
  年底约 **4200 只**；FactSet / P&I 记 2024 年底「近 4000 只美国上市产品」。
  出处与原文摘录存在 `data/raw/etf/source_validation.json`（由 `validate_etf_source.py` 生成，可复跑）。

所以把 5532 行当"美股 ETF 清单"搬到页面上既不准确又笨重（原清单 487 KB、去重池 8423 行）。
现在的做法是 `etf_universe.py` 按 8 个资产类别列一份候选，再用 Nasdaq 自己的
`/api/quote/{T}/summary` 拿**净资产（MarketCap）和 50 日均量**逐个核验，
保留「挂牌存在 + 净资产 ≥$3 亿 或 50 日均量 ≥5 万股」的 **129 只主流 ETF**
（`data/raw/etf/mainstream.json` 存每只的实际数字，可审计）。清单缩到 10.8 KB，去重池 3021 行。

### Reddit 与 ETF 在主表格里做信号

- `fetch_reddit.py`：ApeWisdom 股票类版块滚动 24h 提及榜前 100，每日一份快照存
  `data/raw/reddit/daily/YYYY-MM-DD.json` 并更新 `latest.json`；抓失败不阻断跑批。
- `fetch_etf.py`：把 129 只主流 ETF 的日线和 Reddit 榜里不在个股池的标的**都写进
  `site/data/px/`（与个股共用单份价格存储，所以 ETF 也能点开看完整走势和回测）**，
  产出与 `screener.json` 完全同构的指标行 `site/data/extra_rows.json`（含 spark、RSI、均线偏离、
  52 周位置等），并用**与个股完全相同的一组阈值**试跑买卖信号输出到 `etf_signals.json`。
  阈值从 `backtest_signals.py` 导入而不是复制，避免两套规则静默漂移。
- 前端把个股行与 extra_rows **按 ticker 合并去重**（3008 行、无重复代码），
  在信号页顶部的指数分组筛选条里加 **ETF** 和 **Reddit 100** 两个分组，信号直接显示在主表格，
  点行可开详情弹窗；表格下方折叠的「回测与数据说明」随分组切换显示对应的回测数字（ETF 用合并口径，不套用个股数字）。
- Reddit 100 里 75 只同时是个股、13 只同时是 ETF、12 只只在榜单出现；
  其中 7 只补到了 ≥260 个交易日的行情，**5 只确无可用历史**（SPCX 上市仅数月、ET/ACA 等接口无数据），
  这 5 只只出现在「清单与信号」弹窗里，不伪造价格进主表格。
- 「查看清单与信号」弹窗保留三视图：**全部（去重）** / **Reddit 100** / **ETF 信号**，可搜索、带来源徽章。
- 外部数据（watchlist 162 KB + ETF 清单 11 KB + 试跑信号 26 KB）**只在进入信号页时懒加载**；
  主表格所需的 80 KB `extra_rows.js` 随页面同步加载。相比旧版（清单 487 KB + 去重池 580 KB）总外部数据从约 1 MB 降到约 280 KB。
- **旧规则的复核结论**（2026-12-23 前的均值回归买点，`validate_etf_edge.py` → `data/raw/etf_edge_validation.json`）：
  最初的「买入 63.3% vs 随机 55.3%」是**每只 ETF 胜率等权平均**放大出来的假象。
  按全部信号合并后买入只有 **48.4%**（比随机日低 6.9pp），按日期聚类 bootstrap 的
  95% CI 为 [43.8, 53.0]；配对同 ETF 同期随机日尚有 +1.26pp 的均值超额，但扣 0.30% 成本后
  中位 −0.92%、样本外胜率 43.6%（中位 −2.49%）。换成 129 只主流 ETF 后合并买入胜率
  **50.6% vs 随机日 56.7%**，结论不变：**ETF 没有可利用的 edge**。新规则没有在 ETF 上单独验证。

### 价格存储（单份 + 日序号）

`site/data/px/{T}.js` 是**唯一一份**日线（个股与主流 ETF 共用此目录），构建脚本和浏览器读同一个文件（`pipeline/pxstore.py`）：

```
window.DIPGOD_PX["AAPL"]={"b":"2016-01-04","d":[0,1,2,4,…],"c":[…],"v":[…]}；
```

- `b` 基准日，`d` 相对基准日的**天数偏移**（整数），`c` 收盘价（2 位小数），`v` 成交量（千股）
- 相比「ISO 日期 + 另存一份给前端」：单只 **72.1 KB → 43.2 KB（−40%）**，且不再有第二份副本
- 3142 个文件实测 **102 MB**（含 136 只主流 ETF / 热议标的；小盘股历史短，均值 30.8 KB/只，低于大盘股的 43 KB）
- `prune.py` 会清掉早期 `data/raw/etf/px/` 里的重复副本（仅当主存储已有同名文件时才删）

### 存储占用

| 目录 | 大小 | 行为 |
|---|---|---|
| `site/data/px` | 102 MB | 唯一副本，3142 个文件（个股 + 主流 ETF）；每只每天 +约 30 字节 |
| `data/raw/sec` | 50 MB | 累积，`prune.py` 只留最近 8 季 |
| `data/raw/etf` | 1.3 MB | 全量 ETP 原始清单 0.8 MB + 核验记录/主流清单/规模缓存 0.5 MB；ETF 日线已并入主 px，不再双份 |
| `data/raw/reddit` | 15 KB/天 | 逐日累积快照，一年约 5 MB |
| `data/raw/ohlc` | 分批累积 | gzip OHLCV（约 28 KB/只），每天最多补 800 只；全池约 80 MB |
| `data/raw` 其余 | 64 MB | 覆盖写，不膨胀 |
| `site/data` 其余 | 14 MB | 每次重建覆盖（含 1.6 MB 筛选索引 + 7.7 MB 序列 + 80 KB 分组行 + 11 KB ETF 清单 + 162 KB 去重池） |

`pipeline/prune.py` 负责清理；`verify.py` 的「存储占用」一项超过 400 MB 会告警。

## 文档维护约定

**每次改动都必须同步更新文档，这是项目的硬性要求**（本条要求本身也写在这里）：

| 改动类型 | 必须更新 |
|---|---|
| 新增/删除指标、模块、页面 | `README.md` 的信息架构表、指标覆盖表、指标总数 |
| 新增/变更数据源、抓取频率、缓存策略 | `README.md` 的数据来源与「数据更新与缓存」 |
| 标的池、指标数、观测数、机构数变化 | 无需手改：`build_site_stats.py` 每次生成 `site/data/site_stats.js`，落地页的 `[data-stat]` 计数和文案里的 `{n}` / `{etf}` / `{eq}` / `{obs}` 占位在加载时填入。文案里不要写死具体数字（`verify.py` 会拦截） |
| 新增校验项 | `README.md` 的验证章节（项数）与 `pipeline/verify.py` |
| 功能状态变化 | `docs/PRD.md` 的 MVP 表与路线图 |
| 任何结构性决策 | `.workbuddy-ai/memory/YYYY-MM-DD.md` 记一条（原因 + 踩过的坑） |

**文档只写结论与口径，不写推导过程**：一个功能一节，实测结论（含"没用"这种结论）直接写，
不堆中间表格；过程与踩坑记进 memory。过时的说法、被否决的设计、无引用的草稿一律删掉，不留"以后可能有用"。

每个 PR 会自动跑 `.github/workflows/check.yml`（`verify_code.py`、Python 语法、已发布信号不变、后端测试），不抓数据；数据校验仍在发布前做。

提交前自查：`verify.py` 全绿、README 里的数字与实际一致、临时文件已清理。

## 验证

`python3 pipeline/verify.py` 覆盖 75 项：文件完整性、字段与 ID 唯一性、序列有序/无 NaN/末点一致、
按频率的新鲜度、价格序列异常跳变、迷你图一致性、**跨源交叉校验**（Cboe SPX vs Yahoo、Cboe VIX vs FRED、
COT 净持仓重算、200 日均线偏离重算）、综合指数权重与范围、宽度样本量、JS 语法与 HTML 挂载点、
**8 种语言、文案键与 139 条指标长文案**、板块/全球/基准率/13F 四个模块的数据完整性、
**Reddit 提及榜 100 条**、**ETF 来源核验 + 主流清单规模门槛**（防止 5532 只全量重新混进站点）、
**ETF 信号数据与随机日基准**、**ETF/热议主表格行**（去重、字段同构、分组 chip 与证据条接线）、
**去重标的池自洽**、
**落地页数字一致性**（`site_stats` 与生成数据核对、`landing.json` 按当前信号重算核对、`[data-stat]` 钩子齐全、文案不写死标的数，并扫描残留旧文案和说明性文案）、
**图表时间轴**（X / 刻度 / 悬浮 / 拖选是否按真实日期映射），
以及**回撤路径**六项：分段阈值、路径 X 升序且自第 0 个交易日起、当前值与路径末点一致、
段落计数与表格同源、当前收盘价与 Cboe SPX 交叉校验、8 种语言文案与挂载点。

**旧名称残留**、**站点地图与规范网址**（每个网址都有对应文件、每页 canonical 一致）。

当前结果：**62 通过 / 1 警告 / 0 失败**（警告：Viking Global 缺一季 13F 文件）。
