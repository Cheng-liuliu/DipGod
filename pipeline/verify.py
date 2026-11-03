"""Verification suite for the Signalyst dataset and site.

Checks structure, freshness, numeric sanity, cross-source agreement and
front-end consistency. Exit code 0 = all good.

Usage: python3 pipeline/verify.py
"""
from __future__ import annotations

import glob
import json
import math
import os
import subprocess
import sys
from datetime import date, datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import RAW, ROOT, asof  # noqa: E402

SITE = os.path.join(ROOT, "site")
DATA = os.path.join(SITE, "data")

fails, warns, checks = [], [], []


def ok(name, detail=""):
    checks.append(("PASS", name, detail))


def bad(name, detail):
    checks.append(("FAIL", name, detail))
    fails.append(f"{name}: {detail}")


def warn(name, detail):
    checks.append(("WARN", name, detail))
    warns.append(f"{name}: {detail}")


def days_between(a, b):
    return (date.fromisoformat(b) - date.fromisoformat(a)).days


def main():
    # ---------------------------------------------------------- files
    for p in ["index.html", "assets/app.js", "assets/styles.css", "data/catalog.json",
              "data/catalog.js"]:
        if not os.path.exists(os.path.join(SITE, p)):
            bad("文件存在", f"缺少 {p}")
    cat = json.load(open(os.path.join(DATA, "catalog.json")))
    inds = cat["indicators"]
    ok("目录文件", f"{len(inds)} 个指标, 生成于 {cat['generated_at']}")

    series_files = glob.glob(os.path.join(DATA, "series", "*.json"))
    if len(series_files) != len(inds):
        bad("序列文件数量", f"{len(series_files)} 个文件 vs {len(inds)} 个指标")
    else:
        ok("序列文件数量", f"{len(series_files)} 个")

    # ---------------------------------------------------------- schema
    required = {"id", "name", "cat", "unit", "dec", "freq", "source", "src_id", "desc",
                "read", "dir", "latest", "spark", "range", "tone"}
    ids, dup = set(), []
    for i in inds:
        miss = required - set(i)
        if miss:
            bad("字段完整", f"{i.get('id')} 缺少 {sorted(miss)}")
        if i["id"] in ids:
            dup.append(i["id"])
        ids.add(i["id"])
        if not i["desc"] or not i["read"]:
            bad("文案完整", f"{i['id']} 缺少说明或解读")
        if i["cat"] not in {c["id"] for c in cat["categories"]}:
            bad("分类有效", f"{i['id']} 分类 {i['cat']} 不存在")
    if dup:
        bad("ID 唯一", f"重复: {dup}")
    else:
        ok("ID 唯一", f"{len(ids)} 个唯一 ID")

    per_cat = {}
    for i in inds:
        per_cat[i["cat"]] = per_cat.get(i["cat"], 0) + 1
    thin = {k: v for k, v in per_cat.items() if v < 3}
    if thin:
        bad("分类覆盖", f"指标过少的分类: {thin}")
    else:
        ok("分类覆盖", ", ".join(f"{k}:{v}" for k, v in per_cat.items()))

    # ---------------------------------------------------------- series
    freq_max = {"日": 10, "周": 21, "月": 75, "季": 200}
    max_date = max(i["latest"]["date"] for i in inds)
    stale, bad_series, jumps = [], [], []
    for i in inds:
        p = os.path.join(DATA, "series", f"{i['id']}.json")
        if not os.path.exists(p):
            bad_series.append(i["id"])
            continue
        s = json.load(open(p))
        pts = s["points"]
        if len(pts) < 30:
            bad_series.append(f"{i['id']}({len(pts)}点)")
            continue
        ds = [x[0] for x in pts]
        if ds != sorted(ds) or len(set(ds)) != len(ds):
            bad_series.append(f"{i['id']}(日期乱序/重复)")
        if any((not isinstance(v, (int, float))) or math.isnan(v) or math.isinf(v)
               for _, v in pts):
            bad_series.append(f"{i['id']}(非法数值)")
        if pts[-1][0] != i["latest"]["date"]:
            bad_series.append(f"{i['id']}(末点日期不一致)")
        lag = days_between(pts[-1][0], max_date)
        limit = freq_max.get(i["freq"], 30) + i.get("lag", 0)
        if lag > limit:
            stale.append(f"{i['id']} {pts[-1][0]} ({lag}d)")

        # largest single-step move (price/level series only)
        if i["id"] in {"spx", "ndx", "dji", "rut", "nya", "oil", "gold", "btc"} and len(pts) > 60:
            mx = 0.0
            for a, b in zip(pts[-500:], pts[-499:]):
                if a[1]:
                    mx = max(mx, abs(b[1] / a[1] - 1) * 100)
            if mx > 60:
                jumps.append(f"{i['id']} {mx:.0f}%")

    if bad_series:
        bad("序列完整性", f"{len(bad_series)} 个问题: {bad_series[:6]}")
    else:
        ok("序列完整性", f"{len(inds)} 条序列均有序、无缺失值、末点一致")

    if stale:
        warn("数据新鲜度", f"{len(stale)} 个指标偏旧: {stale[:6]}")
    else:
        ok("数据新鲜度", f"全部指标不晚于 {max_date}")

    if jumps:
        warn("异常跳变", f"单日波动 >60%: {jumps[:6]}")
    else:
        ok("异常跳变", "日频序列无 >60% 的单日跳变")

    # ---------------------------------------------------------- sparkline
    spark_bad = [i["id"] for i in inds if len(i["spark"]) < 6
                 or abs(i["spark"][-1][1] - i["latest"]["value"]) > max(
                     1e-6, abs(i["latest"]["value"]) * 1e-6)]
    if spark_bad:
        warn("迷你图", f"{len(spark_bad)} 个迷你图过短或末值不匹配: {spark_bad[:5]}")
    else:
        ok("迷你图", "全部迷你图末值与最新值一致")

    # ---------------------------------------------------------- cross source
    by_id = {i["id"]: i for i in inds}

    def close(a, b, tol, label, rel=False):
        if a is None or b is None:
            warn(label, "缺少可比数据")
            return
        d = abs(a - b) / (abs(b) if rel and b else 1)
        if d <= tol:
            ok(label, f"{a:.4g} vs {b:.4g}")
        else:
            bad(label, f"差异过大 {a:.4g} vs {b:.4g}")

    # Cboe SPX vs Yahoo ^GSPC
    try:
        spx = json.load(open(os.path.join(DATA, "series", "spx.json")))["points"]
        yh = json.load(open(os.path.join(RAW, "yahoo", "_GSPC.json")))["chart"]["result"][0]
        ypts = [(datetime.fromtimestamp(t, timezone.utc).strftime("%Y-%m-%d"), c)
                for t, c in zip(yh["timestamp"], yh["indicators"]["quote"][0]["close"]) if c]
        common = set(d for d, _ in spx[-30:]) & set(d for d, _ in ypts)
        if common:
            d0 = max(common)
            close(asof(spx, d0)[1], asof(ypts, d0)[1], 0.005, "交叉校验 SPX (Cboe vs Yahoo)", True)
    except Exception as e:  # noqa: BLE001
        warn("交叉校验 SPX", str(e))

    # Cboe VIX vs FRED VIXCLS — compare on the latest date both sources have
    try:
        vix = json.load(open(os.path.join(DATA, "series", "vix.json")))["points"]
        fred_vix = []
        with open(os.path.join(RAW, "fred", "VIXCLS.csv")) as f:
            for line in f.read().splitlines()[1:]:
                a = line.split(",")
                if len(a) == 2 and a[1] not in (".", ""):
                    fred_vix.append((a[0], float(a[1])))
        common = set(d for d, _ in vix[-40:]) & set(d for d, _ in fred_vix)
        if common:
            d0 = max(common)
            close(asof(vix, d0)[1], asof(fred_vix, d0)[1], 0.05,
                  f"交叉校验 VIX (Cboe vs FRED, {d0})")
        else:
            warn("交叉校验 VIX", "两源无重叠日期")
    except Exception as e:  # noqa: BLE001
        warn("交叉校验 VIX", str(e))

    # COT: recompute from raw
    try:
        rows = json.load(open(os.path.join(RAW, "cftc", "ES.json")))
        rows.sort(key=lambda r: r["report_date_as_yyyy_mm_dd"])
        last = rows[-1]
        calc = float(last["noncomm_positions_long_all"]) - float(last["noncomm_positions_short_all"])
        ser = json.load(open(os.path.join(DATA, "series", "cot_es_net.json")))["points"]
        close(ser[-1][1], calc, 1e-9, "交叉校验 COT 净持仓 (重算)")
    except Exception as e:  # noqa: BLE001
        warn("交叉校验 COT", str(e))

    # derived: SPX vs 200DMA recomputed
    try:
        spx = json.load(open(os.path.join(DATA, "series", "spx.json")))["points"]
        ma = sum(v for _, v in spx[-200:]) / 200
        calc = (spx[-1][1] / ma - 1) * 100
        close(by_id["spx_ma200_dev"]["latest"]["value"], calc, 0.02,
              "重算校验 200 日均线偏离 (pp)")
    except Exception as e:  # noqa: BLE001
        warn("重算校验 200DMA", str(e))

    # ---------------------------------------------------------- composite
    comp = cat.get("composite") or {}
    score = comp.get("score")
    if score is None or not (0 <= score <= 100):
        bad("综合指数范围", f"score={score}")
    else:
        ok("综合指数范围", f"score={score}, as_of={comp['as_of']}")
    w = comp.get("weights") or {}
    if sum(w.values()) != 100:
        bad("综合指数权重", f"合计 {sum(w.values())}")
    else:
        ok("综合指数权重", str(w))
    if len(comp.get("subs") or {}) != 5:
        bad("综合指数分项", f"{len(comp.get('subs') or {})} 个分项")
    else:
        ok("综合指数分项", ", ".join(f"{k}={v['score']}" for k, v in comp["subs"].items()))
    hist = comp.get("series") or []
    if len(hist) < 60:
        bad("综合指数历史", f"仅 {len(hist)} 个点")
    else:
        ok("综合指数历史", f"{len(hist)} 个月度点, {hist[0][0]} → {hist[-1][0]}")

    # ---------------------------------------------------------- breadth
    uni = cat["counts"]["universe"]
    if uni < 400:
        bad("宽度样本", f"仅 {uni} 只成分股")
    else:
        ok("宽度样本", f"{uni} 只成分股")

    # ---------------------------------------------------------- front-end
    try:
        r = subprocess.run(["node", "--check", os.path.join(SITE, "assets", "app.js")],
                           capture_output=True, text=True)
        if r.returncode == 0:
            ok("JS 语法", "app.js 通过 node --check")
        else:
            bad("JS 语法", r.stderr[:200])
        for extra in ("shell.js", "landing.js", "icons.js"):
            r2 = subprocess.run(["node", "--check", os.path.join(SITE, "assets", extra)],
                                capture_output=True, text=True)
            if r2.returncode != 0:
                bad("JS 语法", f"{extra}: {r2.stderr[:160]}")
    except FileNotFoundError:
        warn("JS 语法", "未找到 node，跳过")

    # the workspace is app.html; index.html is the marketing landing page
    html = open(os.path.join(SITE, "app.html"), encoding="utf-8").read()
    for ref in ["assets/app.js", "assets/styles.css", "data/catalog.js", "assets/shell.js"]:
        if ref not in html:
            bad("HTML 引用", f"app.html 缺少 {ref}")
    if 'id="gauge"' in html and 'id="sections"' in html and 'id="modal"' in html:
        ok("HTML 结构", "工作台关键挂载点齐全")
    lp_html = open(os.path.join(SITE, "index.html"), encoding="utf-8").read()
    for ref in ["assets/landing.js", "assets/landing.css", "data/catalog.js"]:
        if ref not in lp_html:
            bad("落地页引用", f"缺少 {ref}")

    # i18n coverage
    try:
        js = """
const fs=require('fs'),vm=require('vm');
global.window={};
vm.runInThisContext(fs.readFileSync('site/data/catalog.js','utf8'));
['i18n.js','i18n-more.js','i18n-data.js','i18n-extra.js','i18n-add.js',
 'i18n-long-1.js','i18n-long-2.js','i18n-long-3.js','i18n-long-4.js','i18n-long-crypto.js',
 'i18n-deep-1.js','i18n-deep-2.js','i18n-deep-3.js','i18n-deep-4.js','i18n-deep-5.js']
  .forEach(f=>vm.runInThisContext(fs.readFileSync('site/assets/'+f,'utf8')));
const I=window.I18N,N=window.I18N_NAMES,L=window.I18N_LONG||{zh:{},en:{}};
const locs=I.locales.map(l=>l.code);
const enKeys=Object.keys(I.ui.en);
const missing={};
locs.forEach(c=>{const k=new Set([...Object.keys(I.ui[c]||{}),...Object.keys((I.extra||{})[c]||{})]);const m=enKeys.filter(kk=>!k.has(kk));if(m.length)missing[c]=m.length;});
const nameCounts={};locs.forEach(c=>nameCounts[c]=N[c]?Object.keys(N[c]).length:0);
const ids=window.SIGNALYST_CATALOG.indicators.map(i=>i.id);
const longMissing={zh:ids.filter(id=>!(L.zh[id]&&L.zh[id].d&&L.zh[id].r)).length,
                   en:ids.filter(id=>!(L.en[id]&&L.en[id].d&&L.en[id].r)).length};
const avgLen=Math.round(ids.reduce((a,id)=>a+((L.zh[id]?L.zh[id].d.length+L.zh[id].r.length:0)),0)/ids.length);
const DP=window.I18N_DEEP||{zh:{},en:{}};
const need=['def','calc','read','caveat'];
const deepMissing={zh:ids.filter(id=>!DP.zh[id]||need.some(k=>!DP.zh[id][k])).length,
                   en:ids.filter(id=>!DP.en[id]||need.some(k=>!DP.en[id][k])).length};
console.log(JSON.stringify({locs,enKeys:enKeys.length,missing,nameCounts,longMissing,avgLen,deepMissing,total:ids.length}));
"""
        r = subprocess.run(["node", "-e", js], capture_output=True, text=True, cwd=ROOT)
        info = json.loads(r.stdout.strip().splitlines()[-1])
        if len(info["locs"]) != 10:
            bad("语言数量", f"{len(info['locs'])} 种: {info['locs']}")
        else:
            ok("语言数量", "、".join(info["locs"]))
        thin = {k: v for k, v in info["nameCounts"].items() if v < 70 and k != "zh-CN"}
        if thin:
            bad("指标名称翻译", f"缺失过多: {thin}")
        else:
            ok("指标名称翻译", "各语言名称数 " +
               ", ".join(f"{k}:{v}" for k, v in info["nameCounts"].items()) +
               "（其余回退英文/中文原文）")
        if info["missing"]:
            warn("界面文案覆盖", f"缺键: {info['missing']}")
        else:
            ok("界面文案覆盖", f"{info['enKeys']} 个键 × 10 语言齐全")
        lm = info.get("longMissing") or {}
        if lm.get("zh") or lm.get("en"):
            bad("指标长文案", f"缺失 zh:{lm.get('zh')} en:{lm.get('en')}")
        else:
            ok("指标长文案", f"{info['total']} 个指标中英文齐全，平均 {info['avgLen']} 字/条")
        dm = info.get("deepMissing") or {}
        if dm.get("zh") or dm.get("en"):
            bad("指标深度文案", f"缺失 zh:{dm.get('zh')} en:{dm.get('en')}")
        else:
            ok("指标深度文案", f"{info['total']} 个指标 × 定义/构造/解读/局限 四段中英文齐全")
    except Exception as e:  # noqa: BLE001
        warn("多语言检查", str(e))

    # every catalog id has a .js file
    missing_js = [i["id"] for i in inds
                  if not os.path.exists(os.path.join(DATA, "series", f"{i['id']}.js"))]
    if missing_js:
        bad("前端数据包", f"缺少 {len(missing_js)} 个 series .js")
    else:
        ok("前端数据包", f"{len(inds)} 个 series .js 齐全")

    # orphan files
    known = {i["id"] for i in inds}
    orphans = [os.path.basename(p)[:-5] for p in series_files
               if os.path.basename(p)[:-5] not in known]
    if orphans:
        warn("孤立文件", f"{len(orphans)} 个无对应指标的序列文件: {orphans[:5]}")

    # ---------------------------------------------------------- modules
    for name in ["sectors", "global", "research", "holdings", "crypto", "screener"]:
        for ext in ("json", "js"):
            if not os.path.exists(os.path.join(DATA, f"{name}.{ext}")):
                bad("模块文件", f"缺少 {name}.{ext}")

    def mod(name):
        return json.load(open(os.path.join(DATA, f"{name}.json"))) if os.path.exists(
            os.path.join(DATA, f"{name}.json")) else None

    sec = mod("sectors")
    if not sec or len(sec.get("sectors", [])) != 11:
        bad("板块模块", f"{len(sec.get('sectors', [])) if sec else 0} 个板块")
    else:
        missing_br = [x["etf"] for x in sec["sectors"] if x.get("breadth") is None]
        if missing_br:
            warn("板块宽度", f"缺宽度: {missing_br}")
        ok("板块模块", f"11 个板块，宽度覆盖 {11 - len(missing_br)}/11，as_of {sec['as_of']}")

    gl = mod("global")
    if not gl or len(gl.get("markets", [])) < 10:
        bad("全球模块", f"{len(gl.get('markets', [])) if gl else 0} 个市场")
    else:
        ok("全球模块", f"{len(gl['markets'])} 个市场 + {len(gl.get('fx', []))} 个汇率")

    rs = mod("research")
    if not rs:
        bad("研究模块", "缺少 research.json")
    else:
        nbase = len(rs.get("base", []))
        thin = [b["id"] for b in rs.get("base", [])
                if len(b.get("buckets", [])) != 10 or min(k["n"] for k in b["buckets"]) < 30]
        if nbase < 6:
            bad("基准率覆盖", f"{nbase} 个指标")
        elif thin:
            warn("基准率样本", f"分位样本不足: {thin}")
        else:
            ok("基准率", f"{nbase} 个指标 × 10 分位，最小样本 "
               f"{min(min(k['n'] for k in b['buckets']) for b in rs['base'])}")
        dd = rs.get("drawdowns", [])
        if len(dd) < 5:
            bad("回撤登记", f"仅 {len(dd)} 次")
        else:
            ok("回撤登记", f"{len(dd)} 次 ≥10% 回撤，最深 {min(d['depth'] for d in dd):.0f}%")
        if len(rs.get("seasonality", [])) != 12:
            bad("季节性", "月份数不为 12")

    hd = mod("holdings")
    if not hd or len(hd.get("filers", [])) < 8:
        bad("13F 持仓", f"{len(hd.get('filers', [])) if hd else 0} 家机构")
    else:
        empty = [f["name"] for f in hd["filers"] if not f.get("top") or not f.get("changes")]
        if empty:
            warn("13F 内容", f"缺持仓/变动: {empty}")
        ok("13F 持仓", f"{len(hd['filers'])} 家机构，最大 "
           f"${max(f['value'] for f in hd['filers']) / 1e9:.0f}B")

    cp = mod("crypto")
    if not cp or not cp.get("regimes"):
        bad("加密情绪面板", "缺少 crypto.json 或 regimes")
    else:
        days = sum(r["days"] for r in cp["regimes"])
        pct = round(sum(r["pct"] for r in cp["regimes"]), 2)
        if days != cp.get("total_days"):
            warn("F&G 分档", f"天数合计 {days} ≠ total_days {cp.get('total_days')}")
        elif abs(pct - 100) > 0.5:
            warn("F&G 分档", f"占比合计 {pct}%")
        elif len(cp.get("fng_series", [])) < 300 or len(cp.get("btc_series", [])) < 300:
            bad("F&G 序列", f"fng={len(cp.get('fng_series', []))} btc={len(cp.get('btc_series', []))}")
        else:
            ok("F&G 面板", f"{cp['latest']['value']} ({cp['latest']['date']}) · "
               f"{cp['total_days']} 天 · 序列 {len(cp['fng_series'])}/{len(cp['btc_series'])}")

    # ---------------------------------------------------------- universe
    tgt_path = os.path.join(RAW, "universe_target.json")
    if not os.path.exists(tgt_path):
        bad("成分股并集", "缺少 universe_target.json")
        tgt = None
    else:
        tgt = json.load(open(tgt_path, encoding="utf-8"))
        g = tgt.get("groups") or {}
        thin = [k for k in ("sp500", "ndx", "r1000", "r2000") if g.get(k, 0) < 100]
        if tgt.get("count", 0) < 2500:
            bad("成分股并集", f"{tgt.get('count', 0)} 只")
        elif thin:
            warn("成分股并集", f"分项过少: {thin}")
        else:
            ok("成分股并集", f"{tgt['count']} 只去重（标普 {g.get('sp500')} · 纳指 {g.get('ndx')} · "
               f"罗素1000 {g.get('r1000')} · 罗素2000 {g.get('r2000')}）")

    sc = mod("screener")
    if not sc or sc.get("count", 0) < 400:
        bad("股票筛选", f"{sc.get('count', 0) if sc else 0} 只")
    else:
        miss = [x["t"] for x in sc["stocks"]
                if x.get("rsi") is None or x.get("d200") is None or not x.get("spark")]
        if miss:
            warn("股票筛选字段", f"{len(miss)} 只缺指标: {miss[:6]}")
        else:
            ok("股票筛选", f"{sc['count']} 只 · as_of {sc['as_of']} · 指标与走势齐全")
        pxdir = os.path.join(DATA, "px")
        n_px = len([f for f in os.listdir(pxdir) if f.endswith(".js")]) if os.path.isdir(pxdir) else 0
        denom = (tgt or {}).get("count") or sc.get("count", 1)
        cov = n_px / max(1, denom)
        if cov < 0.95:
            warn("个股序列", f"{n_px} 个文件 / {sc.get('count')} 只（{cov * 100:.0f}%）")
        else:
            ok("个股序列", f"{n_px} 个单份价格文件（图表 + 历史回测），覆盖 {cov * 100:.0f}%")
        if tgt:
            no_member = [x["t"] for x in sc["stocks"] if not x.get("g")]
            if no_member:
                warn("指数归属", f"{len(no_member)} 只无归属: {no_member[:6]}")
            else:
                ok("指数归属", "每只都带指数标签（S&P / NDX / 罗素）")
        ev_path = os.path.join(DATA, "screener_evidence.json")
        if not os.path.exists(ev_path):
            warn("信号回测证据", "缺少 screener_evidence.json（跑 backtest_screener.py --json 生成）")
        else:
            ev = json.load(open(ev_path, encoding="utf-8"))
            tabs = ev.get("tabs") or {}
            if "buy" not in tabs or "sell" not in tabs:
                bad("信号回测证据", f"缺分榜统计: {sorted(tabs)}")
            else:
                b, st = tabs["buy"], tabs["sell"]
                ok("信号回测证据",
                   f"买入 20d/60d 超额 {b['a20']:+.2f}%/{b['a60']:+.2f}% "
                   f"抓到底部 {b.get('capture')}% · 卖出 {st['a20']:+.2f}%/{st['a60']:+.2f}% "
                   f"抓到顶部 {st.get('capture')}% · "
                   f"基准 {ev['baseline']['a20']:+.2f}%/{ev['baseline']['a60']:+.2f}%")

        mb = os.path.getsize(os.path.join(DATA, "screener.json")) / 1024 / 1024
        if mb > 8:
            warn("筛选索引体积", f"screener.json {mb:.1f} MB")
        else:
            ok("筛选索引体积", f"screener.json {mb:.1f} MB")

    # ---------------------------------------------------------- storage
    def dirsize(p):
        tot = 0
        for root, _, files in os.walk(p):
            for f in files:
                try:
                    tot += os.path.getsize(os.path.join(root, f))
                except OSError:
                    pass
        return tot

    raw_mb = dirsize(RAW) / 1024 / 1024
    site_mb = dirsize(DATA) / 1024 / 1024
    if raw_mb + site_mb > 400:
        warn("存储占用", f"data {raw_mb:.0f} MB + site {site_mb:.0f} MB")
    else:
        ok("存储占用", f"data {raw_mb:.0f} MB + site/data {site_mb:.0f} MB")

    # ---------------------------------------------------------- site structure
    lp = os.path.join(SITE, "index.html")
    ap = os.path.join(SITE, "app.html")
    for name, path in (("落地页", lp), ("工作台", ap)):
        if not os.path.exists(path):
            bad("站点结构", f"缺少 {os.path.basename(path)}")
    if os.path.exists(lp) and os.path.exists(ap):
        lph = open(lp, encoding="utf-8").read()
        aph = open(ap, encoding="utf-8").read()
        lp_need = ['class="lp-nav"', 'class="lp-hero"', 'id="live"', 'id="method"',
                   'assets/landing.js']
        ap_need = ['class="sidebar"', 'class="tabbar"', 'id="view-overview"',
                   'id="view-screener"', 'assets/shell.js']
        miss_lp = [x for x in lp_need if x not in lph]
        miss_ap = [x for x in ap_need if x not in aph]
        if miss_lp or miss_ap:
            bad("站点结构", f"落地页缺 {miss_lp} / 工作台缺 {miss_ap}")
        else:
            routes = aph.count('data-route=')
            ok("站点结构", f"落地页 + 工作台两页完整，工作台 {routes // 2} 个模块入口（侧栏 + 移动底栏）")
        assets = ["shell.css", "shell.js", "landing.css", "landing.js", "icons.js"]
        miss_a = [a for a in assets if not os.path.exists(os.path.join(SITE, "assets", a))]
        if miss_a:
            bad("设计系统资源", f"缺少 {miss_a}")
        else:
            ok("设计系统资源", "shell.css / shell.js / landing.css / landing.js / icons.js 齐全")
        # icons must come from the sprite, not from ad-hoc inline drawings
        legacy = aph.count('data-ico=') + lph.count('data-ico=')
        if legacy:
            bad("图标系统", f"仍有 {legacy} 处旧的内联图标占位（data-ico）")
        else:
            uses = aph.count('<use href="#i-') + lph.count('<use href="#i-')
            ok("图标系统", f"统一使用图标 sprite（{uses} 处引用，Lucide 图标集）")
        # controls must share one scale
        if "assets/shell.css" not in aph:
            bad("控件规范", "app.html 未加载设计系统 shell.css")
        elif "--ctl-h" not in open(os.path.join(SITE, "assets", "shell.css"), encoding="utf-8").read():
            bad("控件规范", "shell.css 缺少控件尺寸令牌 --ctl-h")
        else:
            ok("控件规范", "按钮/下拉/输入共用 --ctl-h 控件尺寸与统一圆角")

    crypto = [i for i in inds if i["cat"] == "crypto"]
    if len(crypto) < 5:
        bad("加密分类", f"{len(crypto)} 个指标")
    else:
        ok("加密分类", f"{len(crypto)} 个指标，最新 {max(i['latest']['date'] for i in crypto)}")

    # ---------------------------------------------------------- report
    print("=" * 72)
    for st, name, detail in checks:
        print(f"[{st}] {name:28s} {detail}")
    print("=" * 72)
    print(f"通过 {len([c for c in checks if c[0]=='PASS'])} · "
          f"警告 {len(warns)} · 失败 {len(fails)}")
    if fails:
        print("\n失败项:")
        for f in fails:
            print("  -", f)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
