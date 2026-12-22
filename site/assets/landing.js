/* Landing page: localisation, theme/language menus, live data, motion. */
(function () {
  var CAT = window.SIGNALYST_CATALOG || null;
  var SEC = window.SIGNALYST_SECTORS || null;
  var GLO = window.SIGNALYST_GLOBAL || null;
  var CRY = window.SIGNALYST_CRYPTO || null;

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };
  var pct = function (v, d) {
    if (v == null) return "—";
    return (v > 0 ? "+" : "") + v.toFixed(d == null ? 1 : d) + "%";
  };
  var cls = function (v) { return v == null ? "flat" : v > 0 ? "up" : v < 0 ? "down" : "flat"; };
  var NAMES = window.I18N_NAMES || {};
  /* units ship in Chinese in the catalog; map them for the English surface */
  var UNIT_EN = {
    "点": "pts", "张": "contracts", "十亿美元": "$bn", "美元": "USD", "家": "stocks",
    "人": "people", "千人": "k people", "指数": "index", "倍": "x", "%": "%",
    "千套": "k units", "万亿美元": "$tn", "万枚": "k BTC", "枚": "BTC",
    "天": "days", "σ": "sigma"
  };
  function unitOf(u) {
    if (!u) return "";
    return lang === "en" ? (UNIT_EN[u] || "") : u;
  }
  /* indicator names ship in Chinese in the catalog; the English set lives in i18n-data */
  function indName(i) {
    var pack = NAMES[lang] || {};
    return pack[i.id] || (lang !== "en" ? i.name : null) || i.name;
  }

  /* ------------------------------------------------------------------ copy */
  var L10N = {
    en: {
      "nav.how": "How it works", "nav.modules": "Modules", "nav.data": "Data", "nav.method": "Method",
      "nav.overview": "Overview", "nav.indicators": "Indicators", "nav.screener": "Screens",
      "nav.research": "Research", "nav.sectors": "Sectors", "nav.crypto": "Crypto",
      "nav.global": "Global", "nav.holdings": "Holdings",
      "cta.open": "Open workspace", "cta.method": "See how it works", "cta.browse": "Browse the modules",
      "hero.eyebrow": "Free public data · No account needed",
      "hero.h1a": "Know where the cycle stands.", "hero.h1b": "Then decide.",
      "hero.sub": "Macro conditions, sector rotation, crypto positioning, institutional holdings and {n} instruments (US equities, mainstream ETFs and the Reddit 100) — in one workspace, on free public data, with every method documented.",
      "fact.ind": "Indicators", "fact.stk": "Instruments", "fact.hold": "Institutions tracked",
      "fact.yrs": " yrs", "fact.hist": "Daily history",
      "card.title": "Composite state index",
      "mq.label": "Built on",
      "how.kicker": "How it works",
      "how.h2": "From a vague question to an answer you can audit.",
      "how.lead": "No black-box score. Every reading opens into the inputs, the weights and the history behind it.",
      "how.s1t": "Read the regime",
      "how.s1p": "118 indicators are grouped into 10 categories; 22 of them feed five pillars that compress into one 0–100 reading with a ten-year percentile, so you know whether you are in fear, normal or euphoria before looking at anything else.",
      "how.s2t": "Follow the capital",
      "how.s2p": "Sector heatmaps and relative rotation show where money is moving. Quarterly 13F filings show where the largest managers actually put it.",
      "how.s3t": "Locate the position",
      "how.s3p": "{n} instruments — US equities, {etf} size-verified mainstream ETFs and the Reddit 100 — listed against buy and sell signals (a setup plus a same-day turn confirmation). Each row shows which condition fired and how the same state resolved historically — with sample size and interval, not a recommendation.",
      "mod.kicker": "Modules", "mod.h2": "Eight surfaces, one continuous workflow.",
      "mod.lead": "From the macro regime down to a single ticker, without changing tools.",
      "mod.1t": "Overview", "mod.1p": "The composite gauge, its history, the component breakdown and today's largest moves.",
      "mod.2t": "Indicators", "mod.2p": "118 indicators across 10 categories, each with definition, construction, interpretation and limits.",
      "mod.3t": "Sectors", "mod.3p": "Eleven GICS sectors as a treemap, a heatmap, a rotation quadrant and a breadth gauge.",
      "mod.4t": "Crypto", "mod.4p": "Fear and greed, Ahr999, MVRV Z-score, NUPL, exchange flows and dominance.",
      "mod.5t": "Global markets", "mod.5p": "Twelve indices and three FX pairs across seven horizons, each opening into full history.",
      "mod.6t": "Holdings", "mod.6p": "Eighteen institutions from 13F filings: treemaps, quarterly changes and sector mix.",
      "mod.7t": "Screens", "mod.7p": "{n} instruments with buy/sell signals, filterable by index, ETF and Reddit 100. Historical triggers are marked on the chart with in-sample outcomes alongside.",
      "mod.8t": "Research", "mod.8p": "Conditional base rates, drawdown records and seasonality — what followed this reading before.",
      "mod.9t": "Method", "mod.9p": "How the index is built, where the data comes from, how often it refreshes.",
      "live.kicker": "Current values", "live.h2": "The same numbers the workspace runs on.",
      "live.lead": "Updated with every data refresh — never a static screenshot.",
      "live.p1": "Largest moves", "live.p1s": "1-month change",
      "live.p2": "Sector rotation", "live.p2s": "3-month excess vs S&P 500",
      "live.p3": "Global markets", "live.p3s": "1-month return",
      "live.p4": "Crypto positioning", "live.p4s": "On-chain and valuation",
      "me.kicker": "Method", "me.h2": "A formula you can argue with.",
      "me.lead": "The index is a weighted average of five pillars built from 22 indicators. The weights are in the code, and every page shows the breakdown.",
      "me.1t": "Free public data only.",
      "me.1p": "FRED, Cboe, CFTC, Yahoo, Nasdaq, SEC EDGAR, ApeWisdom, Binance, DefiLlama, CoinMarketCap and more — 12 independent sources. No paid feeds; the only key is FRED's free one.",
      "me.2t": "Four sections per indicator.",
      "me.2p": "Definition, construction, interpretation and limits — the last one explains when the indicator stops working.",
      "me.3t": "Backtested, results published.",
      "me.3p": "{eq} equities over ten years, {obs} million observations. The published conclusion is negative: in-sample, small magnitude, and every interval spans zero. It is shown on the page itself.",
      "me.4t": "Conventions stated up front.",
      "me.4p": "Price indices exclude dividends, values are local currency, 13F data lags 45 days, Russell membership is approximated by market cap.",
      "st.1": "Indicators · 10 categories", "st.2": "Instruments screened",
      "st.3": "Backtest observations", "st.4": "Free data sources",
      "fin.h2": "Start with the regime. End with a screened list.",
      "fin.lead": "Open the workspace — no sign-up, no paywall, nothing to install.",
      "foot.blurb": "Market structure and macro context, assembled into indicators you can compare and revisit.",
      "foot.mod": "Modules", "foot.markets": "Markets",
      "foot.legal": "For research and education. Not investment advice."
    },
    "zh-CN": {
      "nav.how": "使用方式", "nav.modules": "功能模块", "nav.data": "实时数据", "nav.method": "方法说明",
      "nav.overview": "概览", "nav.indicators": "指标", "nav.screener": "筛选",
      "nav.research": "研究", "nav.sectors": "板块", "nav.crypto": "加密",
      "nav.global": "全球", "nav.holdings": "持仓",
      "cta.open": "进入工作台", "cta.method": "看看怎么做的", "cta.browse": "浏览功能模块",
      "hero.eyebrow": "免费公开数据 · 无需注册",
      "hero.h1a": "先看清周期在哪。", "hero.h1b": "再做决定。",
      "hero.sub": "宏观环境、板块轮动、加密仓位、机构持仓与 {n} 只标的（美股、{etf} 只主流 ETF 与 Reddit 热议 100）——同一个工作台，全部基于免费公开数据，每个方法都写在明面上。",
      "fact.ind": "指标", "fact.stk": "只标的", "fact.hold": "家机构持仓",
      "fact.yrs": " 年", "fact.hist": "日线历史",
      "card.title": "综合状态指数",
      "mq.label": "数据来源",
      "how.kicker": "使用方式",
      "how.h2": "从一个模糊的问题，到一个可以自己复核的答案。",
      "how.lead": "没有黑箱评分。每个读数都能展开看到输入、权重和它背后的历史。",
      "how.s1t": "看清所处的环境",
      "how.s1p": "118 个指标按 10 个分类组织，其中 22 个构成指标汇成五个分项，压缩成一个 0–100 的读数并给出十年分位。先知道现在是恐慌、常态还是亢奋，再看别的。",
      "how.s2t": "看清资金往哪走",
      "how.s2p": "板块热力图与相对轮动显示资金流向，季度 13F 文件显示大型机构真正把仓位放在哪里。",
      "how.s3t": "看清这只票所处的位置",
      "how.s3p": "{n} 只标的——美股、{etf} 只按规模核验过的主流 ETF 与 Reddit 热议 100——按买入 / 卖出信号列出（条件成立 + 当日转向确认）。每行说明触发了什么条件，以及历史同类状态的后验表现（含样本量与区间），不是买卖建议。",
      "mod.kicker": "功能模块", "mod.h2": "八个界面，一条连续的研究路径。",
      "mod.lead": "从宏观环境一直到单只股票，不用换工具。",
      "mod.1t": "概览", "mod.1p": "综合指数仪表盘、历史对比、分项拆解与当日异动。",
      "mod.2t": "指标", "mod.2p": "118 个指标、10 个分类，每个都有定义、构造、解读与局限。",
      "mod.3t": "板块", "mod.3p": "11 个 GICS 板块的矩形树图、热力表、相对轮动与宽度。",
      "mod.4t": "加密", "mod.4p": "恐惧贪婪、Ahr999、MVRV Z、NUPL、交易所流量与市值占比。",
      "mod.5t": "全球市场", "mod.5p": "12 个股指与 3 组汇率、7 个周期，点开可看完整历史。",
      "mod.6t": "机构持仓", "mod.6p": "18 家机构的 13F：矩形树图、季度变动与行业分布。",
      "mod.7t": "筛选", "mod.7p": "{n} 只标的的买入 / 卖出信号，可按指数、ETF、Reddit 100 分组；历史触发点标在走势图上，旁边是样本内的后验结果。",
      "mod.8t": "研究", "mod.8p": "条件基准率、回撤登记与季节性——同样的读数，历史上之后发生了什么。",
      "mod.9t": "方法", "mod.9p": "指数怎么算、数据从哪来、多久更新一次。",
      "live.kicker": "实时数据", "live.h2": "和工作台运行的是同一份数字。",
      "live.lead": "随每次数据更新刷新，不是一张静态截图。",
      "live.p1": "指标异动", "live.p1s": "近 1 个月变化",
      "live.p2": "板块轮动", "live.p2s": "近 3 个月相对标普超额",
      "live.p3": "全球市场", "live.p3s": "近 1 个月收益",
      "live.p4": "加密仓位", "live.p4s": "链上与估值",
      "me.kicker": "方法", "me.h2": "一套可以反驳的公式。",
      "me.lead": "综合指数是由 22 个构成指标合成的五个分项加权而成。权重写在代码里，每个页面都能看到分项拆解。",
      "me.1t": "只用免费公开数据。",
      "me.1p": "FRED、Cboe、CFTC、Yahoo、Nasdaq、SEC EDGAR、ApeWisdom、Binance、DefiLlama、CoinMarketCap 等 12 个独立来源。没有付费源，唯一用到的 key 是 FRED 的免费 key。",
      "me.2t": "每个指标四段说明。",
      "me.2p": "定义、构造方式、如何解读、局限与陷阱——最后一段讲的是它什么时候会失效。",
      "me.3t": "经过回测，结果公开。",
      "me.3p": "{eq} 只个股、十年、{obs_wan} 万次观测。公开的结论是负面的：样本内、幅度很小，所有区间都跨 0。结果直接展示在筛选页上。",
      "me.4t": "口径写清楚。",
      "me.4p": "价格指数不含股息，本币计价，13F 滞后 45 天，罗素成分用市值排名近似。",
      "st.1": "指标 · 10 个分类", "st.2": "只标的参与筛选",
      "st.3": "回测观测", "st.4": "个免费数据源",
      "fin.h2": "从环境出发，落到一份条件清单。",
      "fin.lead": "直接进入工作台——不用注册，没有付费墙，无需安装。",
      "foot.blurb": "把市场结构与宏观背景整理成可以对比、可以回看的指标。",
      "foot.mod": "功能模块", "foot.markets": "市场",
      "foot.legal": "仅供研究与学习，不构成投资建议。"
    }
  };

  var LOCALES = [
    { code: "en", label: "English" },
    { code: "ja", label: "日本語" },
    { code: "ko", label: "한국어" },
    { code: "de", label: "Deutsch" },
    { code: "fr", label: "Français" },
    { code: "es", label: "Español" },
    { code: "zh-CN", label: "简体中文" },
    { code: "zh-TW", label: "繁體中文" }
  ];
  var LANG_KEY = "signalyst.lang";
  var THEME_KEY = "signalyst.theme";

  var lang = "en";
  try { lang = localStorage.getItem(LANG_KEY) || "en"; } catch (e) {}
  if (!L10N[lang]) lang = "en";

  /* Copy that quotes a live count uses {n} (instruments), {etf}, {eq}
     (backtested equities) and {obs}/{obs_wan} (observations, M / 万); the
     values come from data/site_stats.js so the prose never drifts from the
     data. Without the stats file the placeholders fall back to plain words. */
  function fillCounts(str) {
    if (str.indexOf("{") < 0) return str;
    var st = window.SIGNALYST_STATS || {};
    var zh = lang.indexOf("zh") === 0;
    var n = st.instruments ? (zh ? String(st.instruments) : st.instruments.toLocaleString("en-US")) : (zh ? "数千" : "thousands of");
    var etf = st.etfs ? String(st.etfs) : (zh ? "上百" : "100+");
    var eq = st.equities ? (zh ? String(st.equities) : st.equities.toLocaleString("en-US")) : (zh ? "数千" : "thousands of");
    var obs = st.obs_m ? st.obs_m.toFixed(2) : "1+";
    var obsWan = st.obs_m ? String(Math.round(st.obs_m * 100)) : "上百";
    return str.replace(/\{n\}/g, n).replace(/\{etf\}/g, etf).replace(/\{eq\}/g, eq)
      .replace(/\{obs\}/g, obs).replace(/\{obs_wan\}/g, obsWan);
  }

  function applyLang(code) {
    lang = L10N[code] ? code : "en";
    var dict = L10N[lang];
    document.querySelectorAll("[data-l]").forEach(function (el) {
      var k = el.getAttribute("data-l");
      if (dict[k] != null) el.textContent = fillCounts(dict[k]);
    });
    document.documentElement.lang = lang;
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    buildLangMenu();
    renderRegimeLabels();
    refreshPanels();
  }

  /* ------------------------------------------------------------------ menus */
  function closeAll() {
    document.querySelectorAll(".pop.open").forEach(function (p) { p.classList.remove("open"); });
    document.querySelectorAll("[aria-expanded='true']").forEach(function (b) {
      b.setAttribute("aria-expanded", "false");
    });
  }

  function wireMenu(btnId, menuId, build) {
    var btn = $(btnId), menu = $(menuId);
    if (!btn || !menu) return;
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = menu.classList.contains("open");
      closeAll();
      if (!open) {
        build();
        menu.classList.add("open");
        btn.setAttribute("aria-expanded", "true");
      }
    });
    menu.addEventListener("click", function (e) { e.stopPropagation(); });
  }

  document.addEventListener("click", closeAll);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeAll(); });

  function tick() { return '<svg class="i i-14 tick"><use href="#i-check"></use></svg>'; }

  function buildLangMenu() {
    var menu = $("lpLangMenu");
    if (!menu) return;
    menu.innerHTML = LOCALES.map(function (l) {
      return '<button class="pop-item" role="menuitemradio" aria-checked="' +
        (l.code === lang) + '" data-code="' + l.code + '">' +
        "<span>" + esc(l.label) + "</span>" + tick() + "</button>";
    }).join("");
    menu.querySelectorAll("[data-code]").forEach(function (b) {
      b.addEventListener("click", function () { applyLang(b.dataset.code); closeAll(); });
    });
  }

  function themePref() {
    try { return localStorage.getItem(THEME_KEY) || "system"; } catch (e) { return "system"; }
  }
  function resolved(pref) {
    if (pref === "light" || pref === "dark") return pref;
    return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function applyTheme(pref) {
    document.documentElement.dataset.theme = resolved(pref);
    try { localStorage.setItem(THEME_KEY, pref); } catch (e) {}
    var btn = $("lpThemeBtn");
    if (btn) {
      var ico = pref === "light" ? "sun" : pref === "dark" ? "moon" : "monitor";
      btn.innerHTML = '<svg class="i"><use href="#i-' + ico + '"></use></svg>';
    }
  }
  function buildThemeMenu() {
    var menu = $("lpThemeMenu");
    if (!menu) return;
    var cur = themePref();
    var opts = [["system", "System", "monitor"], ["light", "Light", "sun"], ["dark", "Dark", "moon"]];
    menu.innerHTML = opts.map(function (o) {
      return '<button class="pop-item" role="menuitemradio" aria-checked="' + (o[0] === cur) +
        '" data-theme-pref="' + o[0] + '"><svg class="i i-14"><use href="#i-' + o[2] +
        '"></use></svg><span>' + o[1] + "</span>" + tick() + "</button>";
    }).join("");
    menu.querySelectorAll("[data-theme-pref]").forEach(function (b) {
      b.addEventListener("click", function () {
        applyTheme(b.dataset.themePref);
        buildThemeMenu();
        closeAll();
      });
    });
  }

  /* ------------------------------------------------------------------ hero */
  function regimeFor(score) {
    if (score == null) return ["—", ""];
    if (lang !== "en") {
      if (score >= 75) return ["风险偏好高涨", "多数指标处于历史偏乐观区间"];
      if (score >= 60) return ["偏乐观", "分项多数支持风险资产，但已出现分化"];
      if (score >= 45) return ["中性", "多空指标大致均衡，方向未定"];
      if (score >= 30) return ["偏谨慎", "多数指标转弱，注意回撤风险"];
      return ["风险规避", "多数指标处于历史悲观区间"];
    }
    if (score >= 75) return ["Risk-on", "Most indicators sit in their optimistic range"];
    if (score >= 60) return ["Constructive", "Broad support for risk, with early divergence"];
    if (score >= 45) return ["Neutral", "Signals are balanced; no clear direction"];
    if (score >= 30) return ["Cautious", "Most indicators have turned defensive"];
    return ["Risk-off", "Most indicators sit in their pessimistic range"];
  }

  var heroScore = null;
  function renderRegimeLabels() {
    if (heroScore == null) return;
    var r = regimeFor(heroScore);
    if ($("heroRegime")) $("heroRegime").textContent = r[0];
    if ($("heroRegimeSub")) $("heroRegimeSub").textContent = r[1];
  }

  function sparkline(series) {
    var svg = $("heroSpark");
    if (!svg || !series || series.length < 4) return;
    var pts = series.slice(-130);
    var vs = pts.map(function (p) { return p[1]; });
    var lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs);
    var W = 320, H = 44, pad = 2;
    var X = function (i) { return (i / (pts.length - 1)) * W; };
    var Y = function (v) { return H - pad - ((v - lo) / (hi - lo || 1)) * (H - pad * 2); };
    var d = pts.map(function (p, i) {
      return (i ? "L" : "M") + X(i).toFixed(1) + "," + Y(p[1]).toFixed(1);
    }).join("");
    svg.innerHTML =
      '<path class="area" d="' + d + "L" + W + "," + H + "L0," + H + 'Z"/>' +
      '<path class="line" d="' + d + '"/>';
    setTimeout(function () {
      var ln = svg.querySelector("path.line");
      if (ln) ln.style.strokeDashoffset = "0";
    }, 2600);
  }

  function hero() {
    if (!CAT) return;
    var inds = CAT.indicators || [];
    var comp = CAT.composite && typeof CAT.composite === "object" ? CAT.composite : null;
    heroScore = comp && typeof comp.score === "number" ? comp.score : null;

    var date = CAT.generated_at ? String(CAT.generated_at).slice(0, 10) : null;
    if (!date) {
      var ds = inds.map(function (i) { return i.latest && i.latest.date; }).filter(Boolean).sort();
      date = ds.length ? ds[ds.length - 1] : null;
    }
    if ($("heroDate")) $("heroDate").textContent = date || "—";

    if (heroScore != null) {
      if ($("heroScore")) $("heroScore").textContent = String(Math.round(heroScore));
      renderRegimeLabels();
    }
    if (comp && comp.series) sparkline(comp.series);

    var up = inds.filter(function (i) { return i.tone > 0; }).length;
    var dn = inds.filter(function (i) { return i.tone < 0; }).length;
    var cats = (CAT.categories || []).length;
    if ($("heroMini")) {
      $("heroMini").innerHTML =
        "<div><em>" + (lang === "en" ? "Rising" : "上行指标") + "</em><b>" + up + "</b></div>" +
        "<div><em>" + (lang === "en" ? "Falling" : "下行指标") + "</em><b>" + dn + "</b></div>" +
        "<div><em>" + (lang === "en" ? "Dimensions" : "维度") + "</em><b>" + (cats || "—") + "</b></div>";
    }

    var rows = inds.filter(function (i) {
      return i.chg === "pct" && i.latest && i.latest.chg_1m != null;
    }).sort(function (a, b) {
      return Math.abs(b.latest.chg_1m) - Math.abs(a.latest.chg_1m);
    }).slice(0, 5);

    if ($("heroList")) {
      $("heroList").innerHTML = rows.map(function (i) {
        return '<div class="lp-prev-row"><span class="lp-nm">' + esc(indName(i)) + "</span>" +
          "<em>" + esc(i.id) + "</em>" +
          '<b class="' + cls(i.latest.chg_1m) + '">' + pct(i.latest.chg_1m, 1) + "</b></div>";
      }).join("");
    }
    if ($("lpMovers")) {
      $("lpMovers").innerHTML = rows.map(function (i, n) {
        return '<div class="lp-row"><em>' + ("0" + (n + 1)).slice(-2) + "</em>" +
          '<span class="lp-nm">' + esc(indName(i)) + "<small>" + esc(i.cat) + "</small></span>" +
          '<b class="pill ' + cls(i.latest.chg_1m) + '">' + pct(i.latest.chg_1m, 1) + "</b></div>";
      }).join("");
    }
  }

  /* ------------------------------------------------------------------ panels */
  var SECTOR_ZH = {
    "Information Technology": "信息技术", "Energy": "能源", "Financials": "金融",
    "Health Care": "医疗保健", "Industrials": "工业", "Materials": "原材料",
    "Real Estate": "房地产", "Utilities": "公用事业", "Consumer Staples": "必需消费",
    "Consumer Discretionary": "可选消费", "Communication Services": "通信服务"
  };

  function sectors() {
    var box = $("lpSectors");
    if (!box || !SEC) return;
    var rows = (SEC.sectors || []).slice().sort(function (a, b) {
      return (b.rel && b.rel.m3 != null ? b.rel.m3 : -99) - (a.rel && a.rel.m3 != null ? a.rel.m3 : -99);
    }).slice(0, 8);
    box.innerHTML = rows.map(function (s) {
      var v = s.rel ? s.rel.m3 : null;
      var a = Math.min(0.52, 0.07 + Math.abs(v || 0) / 12 * 0.38);
      var bg = v >= 0 ? "rgba(15,122,90," + a.toFixed(2) + ")" : "rgba(192,43,33," + a.toFixed(2) + ")";
      var tc = Math.abs(v || 0) > 3.5 ? "#fff" : "var(--ink)";
      var nm = lang === "en" ? s.name : (SECTOR_ZH[s.name] || s.name);
      return '<div class="lp-heat-t" style="background:' + bg + ";color:" + tc + '">' +
        "<b>" + esc(nm) + "</b><em>" + esc(s.etf) + "</em>" +
        "<span>" + pct(v, 1) + "</span></div>";
    }).join("");
  }

  function global() {
    var box = $("lpGlobal");
    if (!box || !GLO) return;
    var rows = (GLO.markets || []).slice().sort(function (a, b) {
      return (b.ret && b.ret.m != null ? b.ret.m : -99) - (a.ret && a.ret.m != null ? a.ret.m : -99);
    }).slice(0, 6);
    box.innerHTML = rows.map(function (m, n) {
      var v = m.ret ? m.ret.m : null;
      return '<div class="lp-row"><em>' + ("0" + (n + 1)).slice(-2) + "</em>" +
        '<span class="lp-nm">' + esc(m.name) + "<small>" + esc(m.index) + "</small></span>" +
        '<b class="pill ' + cls(v) + '">' + pct(v, 1) + "</b></div>";
    }).join("");
  }

  function crypto() {
    var box = $("lpCrypto");
    if (!box) return;
    var items = [];
    if (CRY && CRY.latest) {
      items.push({ n: lang === "en" ? "Fear & Greed" : "恐惧与贪婪", v: CRY.latest.value, u: "", d: 0 });
    }
    if (CAT) {
      ["btc_dominance", "usdt_dominance", "crypto_mcap", "alt_season", "btc_funding"].forEach(function (id) {
        var i = (CAT.indicators || []).filter(function (x) { return x.id === id; })[0];
        if (i && i.latest) items.push({ n: indName(i), v: i.latest.value, u: i.unit, d: i.dec });
      });
    }
    box.innerHTML = items.slice(0, 6).map(function (it, n) {
      return '<div class="lp-row"><em>' + ("0" + (n + 1)).slice(-2) + "</em>" +
        '<span class="lp-nm">' + esc(it.n) + "</span>" +
        "<b>" + Number(it.v).toFixed(it.d == null ? 2 : it.d) +
        (unitOf(it.u) ? "<small> " + esc(unitOf(it.u)) + "</small>" : "") + "</b></div>";
    }).join("");
  }

  function marquee() {
    var track = $("lpTrack");
    if (!track) return;
    var src = ["FRED", "Cboe", "CFTC", "Yahoo Finance", "Nasdaq", "Binance", "CoinMetrics",
      "SEC EDGAR", "DefiLlama", "Wikipedia"];
    var row = src.map(function (s) { return "<span>" + s + "</span>"; }).join("");
    track.innerHTML = row + row;   /* duplicated for a seamless loop */
  }

  function stamp() {
    var el = $("footStamp");
    if (!el || !CAT) return;
    var d = CAT.generated_at ? String(CAT.generated_at).slice(0, 10) : null;
    if (d) el.textContent = (lang === "en" ? "Data as of " : "数据截止 ") + d;
  }

  function refreshPanels() {
    sectors();
    global();
    crypto();
    stamp();
    if ($("heroMini")) {
      var inds = (CAT && CAT.indicators) || [];
      var up = inds.filter(function (i) { return i.tone > 0; }).length;
      var dn = inds.filter(function (i) { return i.tone < 0; }).length;
      var cats = (CAT && CAT.categories ? CAT.categories.length : 0);
      $("heroMini").innerHTML =
        "<div><em>" + (lang === "en" ? "Rising" : "上行指标") + "</em><b>" + up + "</b></div>" +
        "<div><em>" + (lang === "en" ? "Falling" : "下行指标") + "</em><b>" + dn + "</b></div>" +
        "<div><em>" + (lang === "en" ? "Dimensions" : "维度") + "</em><b>" + (cats || "—") + "</b></div>";
    }
  }

  /* ------------------------------------------------------------------ motion */
  /* Reveal on scroll. IntersectionObserver alone is not enough: if it never
     fires (throttled tab, odd engine) the content stays invisible, so the same
     check also runs on scroll/resize and once on load. */
  /* Reveal on scroll. IntersectionObserver alone is not enough: if it never
     fires (throttled tab, odd engine) the content stays invisible, so the same
     check also runs on scroll/resize and once on load. */
  /* Cards animate in via CSS (see .reveal); nothing here can hide content. */

  /* Headline counters come from data/site_stats.js, rebuilt every run by
     pipeline/build_site_stats.py; the numbers in index.html are only a no-JS
     fallback, so daily changes in the universe never leave them stale. */
  function applyStats() {
    var st = window.SIGNALYST_STATS;
    if (!st) return;
    document.querySelectorAll("[data-stat]").forEach(function (el) {
      var v = st[el.getAttribute("data-stat")];
      if (typeof v !== "number" || !isFinite(v)) return;
      var dec = parseInt(el.getAttribute("data-decimals") || "0", 10);
      el.setAttribute("data-count", String(v));
      el.textContent = el.getAttribute("data-suffix")
        ? v.toFixed(dec) + el.getAttribute("data-suffix")
        : (v >= 1000 ? v.toLocaleString("en-US") : String(v));
    });
  }

  function countUp() {
    var nodes = document.querySelectorAll("[data-count]");
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        io.unobserve(el);
        var target = parseFloat(el.getAttribute("data-count"));
        /* data-suffix keeps abbreviated counters (e.g. 1.80M) intact instead
           of letting the animation overwrite them with the raw integer. */
        var suffix = el.getAttribute("data-suffix") || "";
        var dec = parseInt(el.getAttribute("data-decimals") || "0", 10);
        var fmtv = function (v) {
          if (suffix) return Number(v).toFixed(dec) + suffix;
          return v >= 1000 ? v.toLocaleString("en-US") : String(v);
        };
        var done = false;
        function finish() {
          if (done) return;
          done = true;
          el.textContent = fmtv(target);
        }
        var start = performance.now(), dur = 900;
        function step(t) {
          if (done) return;
          var p = Math.min(1, (t - start) / dur);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = fmtv(suffix ? target * eased : Math.round(target * eased));
          if (p < 1) requestAnimationFrame(step);
          else finish();
        }
        requestAnimationFrame(step);
        setTimeout(finish, dur + 260);   /* rAF can be throttled; never leave a wrong number */
      });
    }, { threshold: .6 });
    nodes.forEach(function (n) { io.observe(n); });
  }

  function parallax() {
    var card = $("heroCard");
    if (!card || window.matchMedia("(hover: none)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var hero = document.querySelector(".lp-hero");
    if (!hero) return;
    hero.addEventListener("mousemove", function (e) {
      var r = hero.getBoundingClientRect();
      var dx = (e.clientX - r.left) / r.width - .5;
      var dy = (e.clientY - r.top) / r.height - .5;
      card.style.transform = "perspective(1200px) rotateY(" + (dx * 5).toFixed(2) +
        "deg) rotateX(" + (-dy * 4).toFixed(2) + "deg)";
    });
    hero.addEventListener("mouseleave", function () { card.style.transform = ""; });
  }

  /* ------------------------------------------------------- hero candle tape */
  /* A rising candlestick tape drawn on a canvas, tilted a few degrees in CSS.
     Candles print one after another, then the tape keeps scrolling left. */
  function candleTape() {
    var cv = $("heroCandles");
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext("2d");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var VISIBLE = 64;          /* candles on screen at once */
    var FILL_MS = 85;          /* first pass: one candle every 85 ms */
    var STEP_MS = 300;         /* afterwards: a new candle every 300 ms */
    var W = 0, H = 0, dpr = 1;
    var series = [];
    var revealed = 26;         /* float: how many candles have printed */
    var prev = 0, raf = 0, alive = true;
    var seed = 20261103;

    function rnd() {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    }

    /* steady climb, interrupted by shallow two-or-three candle pullbacks */
    var px = 100, pull = 0;
    function nextCandle() {
      var drift;
      if (pull > 0) {
        drift = -0.0052 - rnd() * 0.0022;
        pull -= 1;
      } else {
        drift = 0.0072 + rnd() * 0.0042;
        if (rnd() < 0.19) pull = 2 + Math.floor(rnd() * 2);
      }
      var o = px;
      var c = o * (1 + drift + (rnd() - 0.5) * 0.0026);
      var h = Math.max(o, c) * (1 + rnd() * 0.0034);
      var l = Math.min(o, c) * (1 - rnd() * 0.0034);
      px = c;
      return { o: o, c: c, h: h, l: l };
    }
    function fill(n) { while (series.length < n) series.push(nextCandle()); }
    fill(VISIBLE * 2);

    function size() {
      /* offsetWidth/Height are layout sizes: getBoundingClientRect would fold in
         the CSS 3D tilt and leave the bitmap at the wrong scale. */
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(320, Math.round(cv.offsetWidth || cv.parentNode.offsetWidth));
      H = Math.max(200, Math.round(cv.offsetHeight || 600));
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw() {
      if (!W) return;
      var dark = document.documentElement.dataset.theme === "dark";
      var up = dark ? "#4bb894" : "#127a5b";
      var down = dark ? "#e2664f" : "#b8301f";
      var grid = dark ? "rgba(255,255,255,.055)" : "rgba(23,50,77,.055)";
      var floor = dark ? "rgba(0,0,0,.22)" : "rgba(23,50,77,.055)";
      ctx.clearRect(0, 0, W, H);

      /* the tape lives in a band across the lower half, so the headline stays clean */
      var padT = H * 0.16, padB = H * 0.06;
      var slot = W / VISIBLE;
      var bw = Math.min(15, Math.max(2.4, slot * 0.54));
      var start = Math.max(0, revealed - VISIBLE);
      var lo = Infinity, hi = -Infinity, k, cd;
      for (k = Math.floor(start); k < Math.min(series.length, start + VISIBLE + 1); k++) {
        cd = series[k];
        if (cd.l < lo) lo = cd.l;
        if (cd.h > hi) hi = cd.h;
      }
      if (!isFinite(lo)) return;
      var span = Math.max(hi - lo, 0.01);
      lo -= span * 0.10; hi += span * 0.10; span = hi - lo;
      var y = function (v) { return padT + (hi - v) / span * (H - padT - padB); };

      /* one vertical gradient per colour for the whole band: lit from above,
         so each body darkens towards its base and the plane reads as tilted */
      var gUp = ctx.createLinearGradient(0, padT, 0, H - padB);
      gUp.addColorStop(0, dark ? "#5ec9a4" : "#1a8f6b");
      gUp.addColorStop(1, dark ? "#2f8a6d" : "#0c5a43");
      var gDn = ctx.createLinearGradient(0, padT, 0, H - padB);
      gDn.addColorStop(0, dark ? "#f08a72" : "#d1503c");
      gDn.addColorStop(1, dark ? "#b8412f" : "#8f2317");

      /* floor plane: a few horizontal rules + a soft gradient at the base */
      var g = ctx.createLinearGradient(0, H * 0.55, 0, H);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, floor);
      ctx.fillStyle = g;
      ctx.fillRect(0, H * 0.55, W, H * 0.45);
      ctx.strokeStyle = grid;
      ctx.lineWidth = 1;
      for (k = 1; k <= 4; k++) {
        var gy = Math.round(padT + (H - padT - padB) * (k / 5)) + 0.5;
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
      }

      for (k = Math.floor(start); k < Math.min(series.length, start + VISIBLE + 1); k++) {
        cd = series[k];
        var age = revealed - k;
        if (age <= 0) continue;
        var a = Math.min(1, age / 0.7);
        var grow = 1 - Math.pow(1 - Math.min(1, age / 1.4), 3);
        var cx = (k - start + 0.5) * slot;
        var col = cd.c >= cd.o ? up : down;
        /* farther candles sit back: slightly narrower and dimmer */
        var depth = 0.55 + 0.45 * Math.min(1, (k - start) / VISIBLE);
        var alpha = a * depth;
        var top = y(Math.max(cd.o, cd.c)), bot = y(Math.min(cd.o, cd.c));
        var mid = y(cd.o);
        var bodyTop = mid - (mid - top) * grow;
        var bodyBot = mid + (bot - mid) * grow;

        ctx.globalAlpha = alpha;
        /* wick */
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(1, bw * 0.14);
        ctx.beginPath();
        ctx.moveTo(cx, y(cd.h) + (1 - grow) * (mid - y(cd.h)));
        ctx.lineTo(cx, y(cd.l) - (1 - grow) * (y(cd.l) - mid));
        ctx.stroke();

        /* body + a darker right face, which reads as depth once the canvas is tilted */
        var bh = Math.max(1.5, bodyBot - bodyTop);
        ctx.fillStyle = cd.c >= cd.o ? gUp : gDn;
        ctx.fillRect(cx - bw / 2, bodyTop, bw, bh);
        /* a 1px lit edge on top: the cheapest 3D tell there is */
        ctx.globalAlpha = alpha * 0.55;
        ctx.fillStyle = dark ? "rgba(255,255,255,.55)" : "rgba(255,255,255,.42)";
        ctx.fillRect(cx - bw / 2, bodyTop, bw, Math.min(1.4, bh * 0.35));
        ctx.globalAlpha = alpha;
        ctx.globalAlpha = alpha * 0.42;
        ctx.fillStyle = dark ? "#000" : "#0b2136";
        ctx.fillRect(cx + bw / 2 - Math.max(1, bw * 0.16), bodyTop, Math.max(1, bw * 0.16), bh);

        /* contact shadow under the newest candles only, to keep it cheap */
        if (age < 3) {
          ctx.globalAlpha = alpha * 0.16;
          ctx.fillStyle = "#0b2136";
          ctx.beginPath();
          ctx.ellipse(cx, bodyBot + 5, bw * 0.85, 2.4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        /* a soft halo on the candle that just printed */
        if (age < 1) {
          ctx.globalAlpha = (1 - age) * 0.5;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(cx, bodyBot, bw * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    function tick(t) {
      if (!alive) return;
      var dt = prev ? Math.min(64, t - prev) : 16;
      if (!(dt > 0)) dt = 16;            /* rAF clocks can be frozen (headless, hidden tab) */
      prev = t;
      var speed = revealed < VISIBLE ? FILL_MS : STEP_MS;
      revealed += dt / speed;
      if (revealed > series.length - 3) {
        fill(series.length + 12);
        if (series.length > 420) {                 /* keep memory flat */
          var cut = series.length - 200;
          series = series.slice(cut);
          revealed -= cut;
        }
      }
      draw();
      raf = requestAnimationFrame(tick);
    }

    function start() {
      if (raf) return;
      alive = true; prev = 0;
      raf = requestAnimationFrame(tick);
    }
    function stop() { alive = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

    size();
    if (reduce) {
      revealed = VISIBLE;                           /* static, fully printed tape */
      draw();
    } else {
      draw();
      start();                                      /* print immediately on load */
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (es) {
          es.forEach(function (e) { if (e.isIntersecting) start(); else stop(); });
        }, { threshold: 0 }).observe(cv);
      }
    }

    var rt = 0;
    window.addEventListener("resize", function () {
      clearTimeout(rt);
      rt = setTimeout(function () { size(); draw(); }, 140);
    });
    new MutationObserver(function () { draw(); }).observe(document.documentElement, {
      attributes: true, attributeFilter: ["data-theme"]
    });

    /* a whisper of parallax: the tape lags the pointer */
    if (!reduce && !window.matchMedia("(hover: none)").matches) {
      var hero = document.querySelector(".lp-hero");
      if (hero) {
        hero.addEventListener("mousemove", function (e) {
          var r = hero.getBoundingClientRect();
          var dx = (e.clientX - r.left) / r.width - .5;
          var dy = (e.clientY - r.top) / r.height - .5;
          cv.style.transform = "perspective(1400px) rotateX(" + (13 - dy * 2).toFixed(2) +
            "deg) rotateY(" + (-7 + dx * 2.4).toFixed(2) + "deg) translate3d(" +
            (dx * -10).toFixed(1) + "px," + (dy * -6).toFixed(1) + "px,0)";
        });
        hero.addEventListener("mouseleave", function () { cv.style.transform = ""; });
      }
    }
  }

  /* ------------------------------------------------------------------ boot */
  wireMenu("lpLangBtn", "lpLangMenu", buildLangMenu);
  wireMenu("lpThemeBtn", "lpThemeMenu", buildThemeMenu);
  buildLangMenu();
  buildThemeMenu();
  applyTheme(themePref());
  if (window.matchMedia) {
    try {
      matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
        if (themePref() === "system") applyTheme("system");
      });
    } catch (e) { /* older engines */ }
  }

  applyLang(lang);
  hero();
  candleTape();
  sectors();
  global();
  crypto();
  marquee();
  stamp();
  applyStats();
  countUp();
  parallax();
})();
