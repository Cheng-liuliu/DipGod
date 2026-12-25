"""Verification suite for the DipGod dataset and site.

Checks structure, freshness, numeric sanity, cross-source agreement and
front-end consistency. Exit code 0 = all good.

Usage: python3 pipeline/verify.py
"""
from __future__ import annotations

import glob
import gzip
import json
import math
import os
import re
import subprocess
import sys
import datetime as dt
from datetime import date, datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fetch_insiders  # noqa: E402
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
['i18n.js','i18n-more.js','i18n-data.js','i18n-extra.js','i18n-add.js','i18n-ui.js','i18n-pages.js',
 'i18n-long-1.js','i18n-long-2.js','i18n-long-3.js','i18n-long-4.js','i18n-long-crypto.js',
 'i18n-deep-1.js','i18n-deep-2.js','i18n-deep-3.js','i18n-deep-4.js','i18n-deep-5.js']
  .forEach(f=>vm.runInThisContext(fs.readFileSync('site/assets/'+f,'utf8')));
const I=window.I18N,N=window.I18N_NAMES,L=window.I18N_LONG||{zh:{},en:{}};
const locs=I.locales.map(l=>l.code);
const enKeys=Object.keys(I.ui.en);
const missing={};
locs.forEach(c=>{const k=new Set([...Object.keys(I.ui[c]||{}),...Object.keys((I.extra||{})[c]||{})]);const m=enKeys.filter(kk=>!k.has(kk));if(m.length)missing[c]=m.length;});
const nameCounts={};locs.forEach(c=>nameCounts[c]=N[c]?Object.keys(N[c]).length:0);
const ids=window.DIPGOD_CATALOG.indicators.map(i=>i.id);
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
        if len(info["locs"]) != 8 or {"zh-CN", "ar"} & set(info["locs"]):
            bad("语言数量", f"{len(info['locs'])} 种: {info['locs']}")
        else:
            ok("语言数量", "、".join(info["locs"]))
        thin = {k: v for k, v in info["nameCounts"].items() if v < 70}
        if thin:
            bad("指标名称翻译", f"缺失过多: {thin}")
        else:
            ok("指标名称翻译", "各语言名称数 " +
               ", ".join(f"{k}:{v}" for k, v in info["nameCounts"].items()) +
               "（其余回退英文/中文原文）")
        if info["missing"]:
            warn("界面文案覆盖", f"缺键: {info['missing']}")
        else:
            ok("界面文案覆盖", f"{info['enKeys']} 个键 × {len(info['locs'])} 语言齐全")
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
    for name in ["sectors", "global", "research", "holdings", "holders", "insiders", "patterns", "crypto", "screener", "recent", "history"]:
        for ext in ("json", "js"):
            if not os.path.exists(os.path.join(DATA, f"{name}.{ext}")):
                bad("模块文件", f"缺少 {name}.{ext}")

    def mod(name):
        return json.load(open(os.path.join(DATA, f"{name}.json"))) if os.path.exists(
            os.path.join(DATA, f"{name}.json")) else None

    sec = mod("sectors")
    if not sec or len(sec.get("sectors", [])) != 11 or len(sec.get("industries", [])) < 40:
        bad("板块模块", f"{len(sec.get('sectors', [])) if sec else 0} 个板块、{len(sec.get('industries', [])) if sec else 0} 个行业")
    else:
        rows = sec["sectors"] + sec["industries"]
        no_px = [x["etf"] for x in rows + [{"etf": "SPY"}] if not os.path.exists(os.path.join(DATA, "sector_px", f"{x['etf']}.js"))]
        if no_px:
            bad("板块走势", f"缺价格文件: {no_px}")
        ok("板块模块", f"11 个板块 + {len(sec['industries'])} 个行业，as_of {sec['as_of']}")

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

    ins, co = mod("insiders"), {}
    for p in glob.glob(os.path.join(DATA, "co", "*.js")):
        with open(p, encoding="utf-8") as f:
            s = f.read()
        co[os.path.basename(p)[:-3]] = json.loads(s[s.index("]=") + 2:-1])
    if ins:
        year = ins["win"]["y"]
        newest = max((d for r in year.values() for d in r[4:] if d), default="")
        late = (dt.date.fromisoformat(ins["as_of"]) - dt.date.fromisoformat(newest or "2000-01-01")).days
        lost = [t for t in year if t not in co]
        if len(year) < 1500 or len(ins["months"]) < 120 or lost:
            bad("内部人交易", f"近一年 {len(year)} 家、{len(ins['months'])} 个月，缺个股文件 {lost[:5]}")
        elif late > 7:
            bad("内部人交易", f"最新一笔申报是 {newest}")
        else:
            gap = [d for d in fetch_insiders.missing(ins["as_of"]) or [] if d < (dt.date.fromisoformat(ins["as_of"]) - dt.timedelta(days=5)).isoformat()]
            if gap:
                warn("内部人缺日", f"{len(gap)} 个工作日还没读到，最早 {gap[0]}")
            ok("内部人交易", f"近一年 {len(year)} 家，最新申报 {newest}")
        with_a, with_q = [d for d in co.values() if len(d["a"]) > 1], [d for d in co.values() if d["q"]]
        # 单子公开、数量级不会变的几家，防止取错口径
        want = {"AAPL": (3e11, 9e11), "JPM": (1.2e11, 4e11), "WMT": (5e11, 1.2e12), "XOM": (2e11, 7e11)}
        off = [t for t, (lo, hi) in want.items() if not (co.get(t) and co[t]["a"] and lo < (co[t]["a"][-1][1] or 0) < hi)]
        unsorted = [t for t, d in co.items() for k in "aq" if [r[0] for r in d[k]] != sorted({r[0] for r in d[k]})]
        if len(with_a) < 2200 or len(with_q) < 1800 or off or unsorted:
            bad("公司财务", f"年度 {len(with_a)} 家、季度 {len(with_q)} 家，营收不对 {off}，日期乱序 {unsorted[:5]}")
        else:
            ok("公司财务", f"年度 {len(with_a)} 家、季度 {len(with_q)} 家")

    hd = mod("holdings")
    if not hd or len(hd.get("filers", [])) < 60:
        bad("13F 持仓", f"{len(hd.get('filers', [])) if hd else 0} 家机构")
    else:
        empty = [f["name"] for f in hd["filers"] if not f.get("top") or not f.get("changes")]
        if empty:
            warn("13F 内容", f"缺持仓/变动: {empty}")
        ok("13F 持仓", f"{len(hd['filers'])} 家机构，最大 "
           f"${max(f['value'] for f in hd['filers']) / 1e9:.0f}B")

    # the signals list: every row inside the month it covers, on a ticker the site has
    rec = mod("recent") or {"rows": {}, "days": []}
    scr_m = mod("screener") or {"stocks": []}
    if len(rec["days"]) < 15 or len(rec["rows"]) < 100 or rec["as_of"] != scr_m.get("as_of"):
        bad("近期信号", f"{len(rec['rows'])} 只，{len(rec['days'])} 个交易日，截至 {rec.get('as_of')} vs {scr_m.get('as_of')}")
    elif any(r[1] not in ("buy", "sell") or not rec["days"][0] <= r[0] <= rec["as_of"] or not r[3] > 0 for r in rec["rows"].values()):
        bad("近期信号", "有超出一个月、方向不明或没有价格的行")
    elif [r["t"] for r in scr_m["stocks"] if (rec["rows"].get(r["t"]) or [""])[0] == rec["as_of"] and abs(rec["rows"][r["t"]][3] / r["px"] - 1) > 0.005]:
        bad("近期信号", "当天信号的价格与列表现价不一致，两份数据不是同一次生成的")
    elif {r["t"]: r["sig"] for r in scr_m["stocks"] if r.get("sig")} != {r["t"]: rec["rows"][r["t"]][2] for r in scr_m["stocks"] if (rec["rows"].get(r["t"]) or [""])[0] == rec["as_of"]}:
        bad("近期信号", "当天的信号与个股列表（首页和提醒邮件用的那份）不一致")
    else:
        ok("近期信号", f"{len(rec['rows'])} 只，{rec['days'][0]} → {rec['as_of']}")

    # long index history: the monthly closes must rebuild every yearly return
    his = (mod("history") or {}).get("markets") or []
    off = []
    for m in his:
        y0, m0 = int(m["start"][:4]), int(m["start"][5:])
        dec = {y0 + i // 12: v for i, v in enumerate(m["m"], m0 - 1) if i % 12 == 11}
        dec[int(m["as_of"][:4])] = m["m"][-1]
        off += [f"{m['k']} {y}" for y, r, _ in m["years"] if abs((dec[y] / dec[y - 1] - 1) * 100 - r) > 0.05]
        off += [f"{m['k']} {e['k']}" for e in m["events"] if e["n"] < 3]
    if len(his) < 3 or off:
        bad("指数长历史", f"{len(his)} 个指数；对不上: {off[:4]}")
    else:
        ok("指数长历史", " · ".join(f"{m['k']} {len(m['years'])} 年" for m in his))

    pt = mod("patterns")
    if not pt or not pt.get("stats", {}).get("any"):
        bad("形态选股", "缺少 patterns.json 或历史结果")
    elif pt["as_of"] != mod("screener")["as_of"]:
        bad("形态选股", f"日期 {pt['as_of']} 与信号 {mod('screener')['as_of']} 不一致")
    elif len(pt.get("odds", {})) < 8 or any((r["goal"] > r["fail"]) != (r["k"] in ("cup", "ihs", "dbot", "atri", "flag"))
                                            for r in pt["rows"] + pt["done"] if "goal" in r):
        bad("形态选股", "目标位方向与形态不符，或缺少历史比例")
    else:
        ok("形态选股", f"{pt['stocks']} 只股票，当前 {len(pt['rows'])} 个形态")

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
        # ETF / Reddit-only histories live in the same single-copy store
        extra_px = 0
        ex_path = os.path.join(DATA, "extra_rows.json")
        if os.path.exists(ex_path):
            extra_px = len(json.load(open(ex_path, encoding="utf-8")).get("rows") or [])
        cov = (n_px - extra_px) / max(1, denom)
        if cov < 0.95:
            warn("个股序列", f"{n_px - extra_px} 个文件 / {denom} 只（{cov * 100:.0f}%）")
        else:
            ok("个股序列", f"{n_px - extra_px} 只个股 + {extra_px} 只 ETF/热议共用单份价格文件，"
                          f"个股覆盖 {cov * 100:.0f}%")
        if tgt:
            no_member = [x["t"] for x in sc["stocks"] if not x.get("g")]
            if no_member:
                warn("指数归属", f"{len(no_member)} 只无归属: {no_member[:6]}")
            else:
                ok("指数归属", "每只都带指数标签（S&P / NDX / 罗素）")
        ev_path = os.path.join(DATA, "screener_evidence.json")
        if not os.path.exists(ev_path):
            warn("信号回测证据", "缺少 screener_evidence.json（跑 backtest_signals.py 生成）")
        else:
            ev = json.load(open(ev_path, encoding="utf-8"))
            g = ev.get("groups") or {}
            if not all(g.get(k) for k in ("oos", "train", "random")):
                bad("信号回测证据", f"缺分组: {sorted(g)}")
            else:
                o, r = g["oos"], g["random"]
                msg = (f"样本外 {o['n']} 笔：胜率 {o['win']}%（随机买入 {r['win']}%）· 每笔相对标普 "
                       f"{o['exc']:+.2f}%（随机 {r['exc']:+.2f}%）· 持有 {o['days']} 日")
                (ok if o["win"] > r["win"] and o["exc"] > r["exc"] else warn)("信号回测证据", msg)

        mb = os.path.getsize(os.path.join(DATA, "screener.json")) / 1024 / 1024
        if mb > 8:
            warn("筛选索引体积", f"screener.json {mb:.1f} MB")
        else:
            ok("筛选索引体积", f"screener.json {mb:.1f} MB")

    # ---------------------------------------------------------- reddit / etf
    rp = os.path.join(RAW, "reddit", "latest.json")
    if not os.path.exists(rp):
        warn("Reddit 提及榜", "缺少 latest.json（跑 fetch_reddit.py）")
    else:
        rd = json.load(open(rp, encoding="utf-8"))
        ss = rd.get("stocks") or []
        if rd.get("count") != 100 or len(ss) != 100 or not ss[0].get("t"):
            bad("Reddit 提及榜", f"应为 100 只，实际 {len(ss)}")
        else:
            ok("Reddit 提及榜", f"100 只 · as_of {rd.get('as_of')} · 榜首 {ss[0]['t']}")

    # --- ETF source audit: is the 5,532 number explained and the list small?
    vp = os.path.join(RAW, "etf", "source_validation.json")
    mp = os.path.join(RAW, "etf", "mainstream.json")
    if not os.path.exists(vp) or not os.path.exists(mp):
        warn("ETF 来源核验", "缺少 source_validation.json / mainstream.json（跑 validate_etf_source.py）")
    else:
        vd = json.load(open(vp, encoding="utf-8"))
        md = json.load(open(mp, encoding="utf-8"))
        ns = vd.get("nasdaq_screener") or {}
        kept = vd.get("kept") or {}
        too_small = [t for t, r in kept.items()
                     if r.get("net_assets", 0) < 300_000_000
                     and r.get("avg_volume_50d", 0) < 50_000]
        if (not ns.get("row_count") or not vd.get("public_etf_counts")
                or ns.get("has_assets_or_volume_columns")
                or vd.get("kept_count", 0) > 200 or too_small):
            bad("ETF 来源核验", f"口径或规模门槛异常: rows={ns.get('row_count')} "
                              f"kept={vd.get('kept_count')} 不达标={too_small[:5]}")
        else:
            ok("ETF 来源核验",
               f"Nasdaq ETP 全表 {ns['row_count']} 行 / 仅 {len(ns.get('columns') or [])} 列、"
               f"无规模与成交量；对照 ICI 等 {len(vd['public_etf_counts'])} 个公开口径，"
               f"仅保留规模核验过的 {vd['kept_count']} 只主流 ETF")
        if md.get("count") != vd.get("kept_count"):
            bad("主流 ETF 清单", f"mainstream.json {md.get('count')} ≠ 核验 {vd.get('kept_count')}")
        else:
            ok("主流 ETF 清单", f"{md['count']} 只 / 挂牌总数 {md.get('listed_count')} · "
                              "按净资产 ≥$300M 或 50 日均量 ≥5万股 核验")

    ep = os.path.join(DATA, "etf_signals.json")
    if not os.path.exists(ep):
        warn("ETF 信号数据", "缺少 etf_signals.json（跑 fetch_etf.py）")
    else:
        et = json.load(open(ep, encoding="utf-8"))
        summary = et.get("summary") or {}
        elp = os.path.join(DATA, "etf_list.json")
        el = json.load(open(elp, encoding="utf-8")) if os.path.exists(elp) else None
        if (et.get("history_count", 0) < 20 or not et.get("baseline")
                or not summary.get("sell") or not el
                or el.get("count") != et.get("list_count")
                or not os.path.exists(os.path.join(DATA, "etf_list.js"))
                or (el and el["count"] > 200)):
            bad("ETF 信号数据", "字段、样本或浏览器清单缺失（或仍含全量 5,532 只）")
        else:
            b = et["baseline"]
            ok("ETF 信号数据",
               f"{et['history_count']} 只 / 清单 {el['count']} 只（页面可见） · "
               f"买入 {(summary.get('buy') or {}).get('signals', 0)} 次 · 随机日 20d 胜率 {b['win20']}%")

    # --- rows that make ETF / Reddit visible in the main screener table
    xp = os.path.join(DATA, "extra_rows.json")
    if not os.path.exists(xp):
        warn("ETF/热议主表格行", "缺少 extra_rows.json（跑 fetch_etf.py）")
    else:
        xr = json.load(open(xp, encoding="utf-8"))
        rows = xr.get("rows") or []
        scr_t = {s["t"] for s in (mod("screener") or {}).get("stocks", [])}
        dup = sorted(scr_t & {r["t"] for r in rows})
        need = {"t", "n", "s", "g", "px", "chg", "rsi", "rsiP", "d20", "d5",
                "offLow", "d200", "dd52", "pos52", "spark", "hist",
                "sig", "z"}
        thin = [r["t"] for r in rows if need - set(r)] or [
            r["t"] for r in rows if any(r.get(k) is None for k in
                                        ("px", "chg", "rsi", "d20", "d5", "offLow", "d200"))]
        app = open(os.path.join(SITE, "assets", "app.js"), encoding="utf-8").read()
        html = open(os.path.join(SITE, "app.html"), encoding="utf-8").read()
        i18n = open(os.path.join(SITE, "assets", "i18n-extra.js"), encoding="utf-8").read()
        wired = ("SCR_ROWS" in app and '"scr.grp.etf"' in app
                 and "scr.grp.etf" in i18n and "extra_rows.js" in html)
        if dup or thin or not wired or not xr.get("reddit") or not xr.get("evidence"):
            bad("ETF/热议主表格行", f"重复={dup[:5]} 字段缺失={thin[:5]} 前端接线={wired}")
        else:
            ok("ETF/热议主表格行",
               f"{len(rows)} 行（ETF {xr.get('etf_count')} + 热议独有 "
               f"{len(rows) - xr.get('etf_count', 0)}）· Reddit 榜 {len(xr['reddit'])} 只 · "
               "按代码去重、字段与个股同构、分组 chip 与证据条已接线")

    r = subprocess.run([sys.executable, os.path.join(ROOT, "pipeline", "test_signal_log.py")],
                       capture_output=True, text=True)
    if r.returncode:
        bad("买卖点存档测试", r.stderr[-400:])
    else:
        ok("买卖点存档测试", "拆股、旧价更正、改规则都不改动已发布的标记")

    # --- the chart markers, the list and the record must say the same thing
    import pxstore
    import signal_log
    marks, state = signal_log.load()
    rows_all = {r["t"]: r for r in (mod("extra_rows") or {}).get("rows", [])}
    rows_all.update({s["t"]: s for s in (mod("screener") or {}).get("stocks", [])})
    wrong, lost, shown = [], 0, 0
    for tk, row in rows_all.items():
        path = os.path.join(DATA, "px", f"{tk}.js")
        raw = open(path, encoding="utf-8").read()
        m = re.search(r'"s":\[\[([\d,]*)\],\[([\d,]*)\]\]', raw)
        if not m:
            wrong.append(tk)
            continue
        got = {k: [int(x) for x in v.split(",") if x] for k, v in zip(("buy", "sell"), m.groups())}
        shown += len(got["buy"]) + len(got["sell"])
        n = row["hist"] - 1
        side = "low" if n in got["buy"] else "over" if n in got["sell"] else None
        if side != row["sig"]:
            wrong.append(tk)
        elif tk in marks:
            dates = [r[0] for r in pxstore.read(path)]
            here = {(dates[i], k) for k, v in got.items() for i in v}
            wrong += [tk] if here - set(marks[tk]) else []
            lost += len(set(marks[tk]) - here)
    if wrong:
        bad("买卖点一致", f"{len(wrong)} 只的图与列表或存档不符: {wrong[:6]}（跑 signal_log.py）")
    elif lost:
        warn("买卖点一致", f"{lost} 个存档标记在价格文件里找不到日期")
    else:
        ok("买卖点一致", f"{shown} 个标记，图与列表相同" + ("，且都在存档里" if state["through"] else "；规则未定稿，尚未存档"))

    wp = os.path.join(DATA, "watchlist.json")
    if not os.path.exists(wp):
        warn("去重标的池", "缺少 watchlist.json（跑 build_watchlist.py）")
    else:
        wl = json.load(open(wp, encoding="utf-8"))
        ov = wl.get("overlap") or {}
        if (wl.get("count", 0) < 1000 or not ov.get("dedup_total")
                or ov["dedup_total"] != wl["count"]
                or ov.get("sum_before_dedup", 0) - ov.get("removed_duplicates", 0)
                != wl["count"]):
            bad("去重标的池", "条数或去重统计不自洽")
        else:
            ok("去重标的池",
               f"{ov['sum_before_dedup']} → {wl['count']} 只（去重 {ov['removed_duplicates']}）· "
               f"Reddit 重叠 个股 {ov['reddit_in_stock']} + ETF {ov['reddit_in_etf']}")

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
        lp_need = ['class="lp-nav"', 'class="lp-hero"', 'id="signals"', 'id="zones"',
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

        # The landing page hard-codes several headline numbers. They used to
        # drift out of sync with the generated data (2,882 stocks, 96
        # indicators, 11 dimensions...). Check them against the real files.
        landing = open(os.path.join(SITE, "assets", "landing.js"), encoding="utf-8").read()
        n_ind = len(inds)
        n_stocks = (mod("screener") or {}).get("count", 0)
        n_extra = (mod("extra_rows") or {}).get("count", 0)
        n_total = n_stocks + n_extra
        ev = mod("screener_evidence") or {}
        n_obs = (ev.get("baseline") or {}).get("n", 0)
        obs_m = round(n_obs / 1e6, 2)
        # Counts that move with the daily data are filled at runtime from
        # site_stats.js, so check that file and the [data-stat] hooks, not the
        # HTML fallback.
        stale = []
        st_path = os.path.join(DATA, "site_stats.json")
        st = json.load(open(st_path, encoding="utf-8")) if os.path.exists(st_path) else {}
        n_hold = len((mod("holdings") or {}).get("filers") or [])
        live = {"indicators": n_ind, "instruments": n_total, "obs_m": obs_m, "holders": n_hold}
        if not st:
            stale.append("缺少 site_stats.json（build_site_stats.py 未运行）")
        else:
            stale += [f"site_stats.{k}={st.get(k)} 应为 {v}" for k, v in live.items()
                      if st.get(k) != v]
        hooks = set(re.findall(r'data-stat="(\w+)"', lph))
        if not hooks or not hooks <= set(live):
            stale.append(f"落地页 data-stat 钩子异常：{sorted(hooks)}")
        literal = re.findall(r"\d[\d,]{3,} (?:instruments|equities)|\d{4} 只标的", landing + lph)
        if literal:
            stale.append(f"文案里写死了标的数 {literal[:3]}，应改用 {{n}} 占位")
        if "data/site_stats.js" not in lph or "applyStats()" not in landing:
            stale.append("落地页未加载 / 未应用 site_stats.js")
        for old in ("回调、突破、过热三类条件", "96 个指标", "11 个维度",
                    "2,882", "11 dimensions", "96 US indicators", "1.76M",
                    "96 indicators", "3,001 equities"):
            if old in lph or old in landing:
                stale.append(f"残留旧文案 {old}")
        try:
            import build_landing
            with open(os.path.join(SITE, "data", "landing.json"), encoding="utf-8") as f:
                if json.load(f) != json.loads(json.dumps(build_landing.compute(build_landing.today()[0]))):
                    stale.append("landing.json 与当前信号不一致（重跑 build_landing.py）")
        except (OSError, KeyError) as e:
            stale.append(f"landing.json 无法核对：{e!r}")
        # user-facing pages carry no method notes or source lists (2026-12-24)
        notes = [x for x in ("Method and sources", "How it is built", "How to read it", "How reliable the rules are")
                 if any(x in t for t in (lph, landing, aph, app, open(os.path.join(ROOT, "pipeline", "build_pages.py"), encoding="utf-8").read()))]
        if notes:
            stale.append(f"页面又出现说明性文案 {notes}")
        if "assets/zones.js" not in lph or "assets/zones.js" not in aph:
            stale.append("落地页与工作台未共用 zones.js")
        if "data/landing.js" not in lph:
            stale.append("落地页未加载 landing.js")
        if stale:
            bad("落地页数字一致", "; ".join(stale[:6]))
        else:
            ok("落地页数字一致",
               f"{n_ind} 指标 / {n_total} 标的 / {n_hold} 家机构 / "
               f"{obs_m:.2f}M 观测，与实际数据一致")

        # charts must map X from calendar time, not from point index:
        # compact() keeps daily points for recent years but monthly ones for
        # older history, so index spacing would distort decades.
        appjs = open(os.path.join(SITE, "assets", "app.js"), encoding="utf-8").read()
        i0 = appjs.find("function drawChart(")
        i1 = appjs.find("/* ---------------------------------------------------------------- modal */")
        chart = appjs[i0:i1] if i0 >= 0 and i1 > i0 else ""
        want = ["const times = pts.map((p) => T(p[0]));",
                "((times[i] - t0) / tSpan) * pw",
                "nearestIdx(mx)",
                "const Xd = (d)",
                "const timeOK = times.every",   # guarded fallback for bad dates
                "spanYears > 4"]                # even calendar-year ticks
        miss = [w for w in want if w not in chart]
        # index spacing is allowed ONLY inside the timeOK fallback
        legacy = chart.count("(i * pw) / (pts.length - 1)")
        if not chart or miss or legacy > 1:
            bad("图表时间轴", f"drawChart 未使用日历时间映射，缺 {miss} / 旧映射 {legacy} 处")
        else:
            ok("图表时间轴", "X / 刻度 / 悬浮 / 拖选均按真实日期映射，长短跨度等距")

    crypto = [i for i in inds if i["cat"] == "crypto"]
    if len(crypto) < 5:
        bad("加密分类", f"{len(crypto)} 个指标")
    else:
        ok("加密分类", f"{len(crypto)} 个指标，最新 {max(i['latest']['date'] for i in crypto)}")

    # ---------------------------------------------------------- drawdown paths
    pj = os.path.join(DATA, "panic.json")
    pjs = os.path.join(DATA, "panic.js")
    pan = None
    if not os.path.exists(pj) or not os.path.exists(pjs):
        warn("回撤路径文件", "缺少 panic.json / panic.js")
    else:
        pan = json.load(open(pj, encoding="utf-8"))
        if len(pan.get("markets") or []) < 3:
            bad("回撤路径市场", f"{len(pan.get('markets') or [])} 个市场")
        else:
            ok("回撤路径市场", " · ".join(f"{m['k']} {len(m['past'])}" for m in pan["markets"]))

    if pan:
        bad_ep = []
        for m in pan["markets"]:
            for e in m["past"]:
                if e["depth"] > -pan["thr"]:
                    bad_ep.append(f"{m['k']} {e['low']} 跌幅 {e['depth']}")
                # a past fall runs from the peak to its low and stops exactly there
                end = e["path"][-1]
                if end[0] != e["days"] or abs(end[1] - e["depth"]) > 0.11 or min(p[1] for p in e["path"]) < end[1]:
                    bad_ep.append(f"{m['k']} {e['low']} 路径终点 {end} vs 最低点 {e['days']} 日 {e['depth']}%")
                xs = [p[0] for p in e["path"]]
                if xs != sorted(xs) or xs[0] != 0:
                    bad_ep.append(f"{m['k']} {e['low']} 路径 X 非升序或非从 0 开始")
        if bad_ep:
            bad("回撤路径口径", "; ".join(bad_ep[:4]))
        else:
            n = sum(len(m["past"]) for m in pan["markets"])
            ok("回撤路径口径", f"{n} 段落均为 ≥{pan['thr']:.0f}%，路径从第 0 个交易日递增")

        spx = next((m for m in pan["markets"] if m["k"] == "spx"), None)
        if spx and spx.get("current"):
            last = spx["current"]["path"][-1][1]
            if abs(last - spx["current"]["depth"]) > 0.3:
                bad("回撤当前值", f"路径末点 {last}% vs depth {spx['current']['depth']}%")
            else:
                ok("回撤当前值", f"{spx['current']['depth']}% · 第 {spx['current']['days']} 个交易日")
            if spx["stats"]["n"] != len(spx["past"]):
                bad("回撤计数", f"stats.n {spx['stats']['n']} vs {len(spx['past'])} 段")
            else:
                ok("回撤计数", f"{spx['stats']['n']} 段历史 + 1 段进行中")
        # the long-history file must agree with Cboe's SPX on the newest close
        cboe = os.path.join(RAW, "cboe", "SPX.csv")
        if spx and os.path.exists(cboe):
            rows = open(cboe, encoding="utf-8").read().strip().splitlines()
            d_c, v_c = rows[-1].split(",")[0], float(rows[-1].split(",")[1])
            mo, dd, y = d_c.split("/")          # Cboe writes MM/DD/YYYY
            iso = f"{y}-{int(mo):02d}-{int(dd):02d}"
            if iso == pan["as_of"] and abs(v_c - spx["last"]) > 0.5:
                bad("回撤价格交叉校验", f"Yahoo {spx['last']} vs Cboe {v_c} @ {iso}")
            elif iso == pan["as_of"]:
                ok("回撤价格交叉校验", f"Yahoo 与 Cboe 同为 {v_c} @ {iso}")
            else:
                warn("回撤价格交叉校验", f"日期不一致 Yahoo {pan['as_of']} vs Cboe {iso}")

        i18n_panic = os.path.join(SITE, "assets", "i18n-panic.js")
        if not os.path.exists(i18n_panic):
            bad("回撤文案", "缺少 i18n-panic.js")
        else:
            txt = open(i18n_panic, encoding="utf-8").read()
            n_loc = txt.count('"panic.title"')
            if n_loc < 8:
                bad("回撤文案", f"仅 {n_loc}/8 种语言有 panic.title")
            else:
                ok("回撤文案", "8 种语言 × 20 条")
        html = open(os.path.join(SITE, "app.html"), encoding="utf-8").read()
        miss = [s for s in ('id="res-body"', "assets/research.js", "assets/i18n-panic.js") if s not in html]
        if miss:
            bad("回撤挂载点", f"app.html 缺少 {miss}")
        else:
            ok("回撤挂载点", "区块、图表容器、数据与文案均已挂载")

    # ---------------------------------------------------------- weight of the first load
    # 新数据应当随页面或个股再加载；要放进首次加载，先在这里抬高上限并说明理由
    for page, limit in (("app.html", 520), ("index.html", 290)):
        with open(os.path.join(SITE, page), encoding="utf-8") as f:
            files = re.findall(r'(?:src|href)="([^"#?:]+\.(?:js|css))', f.read())
        size = {}
        for name in files:
            with open(os.path.join(SITE, name), "rb") as f:
                size[name] = len(gzip.compress(f.read(), 6)) / 1024
        top = "、".join(f"{n} {size[n]:.0f}" for n in sorted(size, key=size.get, reverse=True)[:3])
        (ok if sum(size.values()) <= limit else bad)(
            "首次加载", f"{page} {sum(size.values()):.0f} KB / 上限 {limit} KB（压缩后），最大：{top}")
    heavy = sum(os.path.getsize(os.path.join(d, n)) for d, _, ns in os.walk(SITE) for n in ns) / 1e6
    (ok if heavy <= 400 else bad)("站点体积", f"{heavy:.0f} MB / 上限 400 MB（GitHub Pages 为 1 GB）")

    # ---------------------------------------------------------- old project name
    old = re.compile("signalyst|signalregime", re.I)
    stale = [os.path.relpath(p, ROOT) for p in glob.glob(os.path.join(SITE, "**", "*"), recursive=True)
             if p.endswith((".html", ".js", ".css", ".json", ".xml", ".txt"))
             and old.search(open(p, encoding="utf-8").read(400_000))]
    if stale:
        bad("旧名称", f"{len(stale)} 个站点文件仍含旧名，例如 {stale[:3]}")
    else:
        ok("旧名称", "站点文件里没有残留的旧名称")

    # ---------------------------------------------------------- static pages + sitemap
    smp = os.path.join(SITE, "sitemap.xml")
    if not os.path.exists(smp):
        bad("站点地图", "缺少 sitemap.xml，先跑 build_pages.py")
    else:
        locs = re.findall(r"<loc>([^<]+)</loc>", open(smp, encoding="utf-8").read())
        root = locs[0].rstrip("/") if locs else ""
        rel = [u[len(root) + 1:] for u in locs]
        lost = [p for p in rel if p and not os.path.exists(os.path.join(SITE, p))]
        on_disk = {os.path.relpath(p, SITE) for d in ("stocks", "indicators")
                   for p in glob.glob(os.path.join(SITE, d, "*.html"))}
        orphan = on_disk - set(rel)
        n_ind = sum(p.startswith("indicators/") for p in rel) - 1
        n_stk = sum(p.startswith("stocks/") for p in rel) - 1
        if lost or orphan or len(set(locs)) != len(locs):
            bad("站点地图", f"缺文件 {lost[:3]}，未收录 {sorted(orphan)[:3]}，重复 {len(locs) - len(set(locs))}")
        elif n_ind != len(inds) or n_stk < 450:
            bad("站点地图", f"{n_ind}/{len(inds)} 个指标页，{n_stk} 个个股页（应 ≥ 450）")
        else:
            ok("站点地图", f"{len(locs)} 个网址 = {n_ind} 个指标 + {n_stk} 只个股 + 4 个入口，与文件一一对应")
        wrong = [p for p in on_disk
                 if f'<link rel="canonical" href="{root}/{p}">' not in open(os.path.join(SITE, p), encoding="utf-8").read()]
        if wrong:
            bad("规范网址", f"{len(wrong)} 页 canonical 与站点地图不一致，例如 {wrong[0]}")
        else:
            ok("规范网址", f"{len(on_disk)} 页 canonical 与站点地图一致")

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
