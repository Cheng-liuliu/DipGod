"""Build the extra modules: sectors, crypto, global markets, research, 13F holdings.

Run after build.py (it appends crypto indicators to catalog.json).

Usage: python3 pipeline/build_extra.py
"""
from __future__ import annotations

import bisect
import html
import math
import json
import os
import re
import statistics
import sys
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from common import (RAW, SITE_DATA, add_days, asof, compact, downsample, save_json,
                    sma, stdev)
from build import stats, tone  # reuse the same stat/tone logic
from yahoo import fill_pending_close

NOW = datetime.now(timezone.utc)
SECTOR_ETFS = ["XLK", "XLE", "XLF", "XLV", "XLI", "XLB", "XLRE", "XLU", "XLP", "XLY", "XLC"]
GICS_TO_ETF = {
    "Information Technology": "XLK", "Energy": "XLE", "Financials": "XLF",
    "Health Care": "XLV", "Industrials": "XLI", "Materials": "XLB",
    "Real Estate": "XLRE", "Utilities": "XLU", "Consumer Staples": "XLP",
    "Consumer Discretionary": "XLY", "Communication Services": "XLC",
}
GLOBAL = [
    ("us", "United States", "S&P 500", "^GSPC"),
    ("jp", "Japan", "Nikkei 225", "^N225"),
    ("de", "Germany", "DAX", "^GDAXI"),
    ("gb", "United Kingdom", "FTSE 100", "^FTSE"),
    ("fr", "France", "CAC 40", "^FCHI"),
    ("cn", "China", "Shanghai Composite", "000001.SS"),
    ("hk", "Hong Kong, China", "Hang Seng", "^HSI"),
    ("kr", "Korea", "KOSPI", "^KS11"),
    ("in", "India", "BSE Sensex", "^BSESN"),
    ("au", "Australia", "ASX 200", "^AXJO"),
    ("br", "Brazil", "Bovespa", "^BVSP"),
    ("ca", "Canada", "TSX Composite", "^GSPTSE"),
]
FX = [("eurusd", "EUR / USD", "EURUSD=X"), ("usdjpy", "USD / JPY", "USDJPY=X"),
      ("usdcny", "USD / CNY", "USDCNY=X")]
FILERS = [
    ("0001067983", "Berkshire Hathaway", "Warren Buffett"),
    ("0001350694", "Bridgewater Associates", "Ray Dalio"),
    ("0001697748", "ARK Investment Management", "Cathie Wood"),
    ("0001649339", "Scion Asset Management", "Michael Burry"),
    ("0001336528", "Pershing Square Capital", "Bill Ackman"),
    ("0001040273", "Third Point", "Dan Loeb"),
    ("0001079114", "Greenlight Capital", "David Einhorn"),
    ("0001656456", "Appaloosa", "David Tepper"),
    ("0001709323", "Himalaya Capital", "Li Lu"),
    ("0001061768", "Baupost Group", "Seth Klarman"),
    ("0001037389", "Renaissance Technologies", "Jim Simons"),
    ("0001423053", "Citadel Advisors", "Ken Griffin"),
    ("0001167483", "Tiger Global", "Chase Coleman"),
    ("0001103804", "Viking Global", "Andreas Halvorsen"),
    ("0001135730", "Coatue Management", "Philippe Laffont"),
    ("0001061165", "Lone Pine Capital", "Stephen Mandel"),
    ("0001536411", "Duquesne Family Office", "Stanley Druckenmiller"),
    ("0001603466", "Point72 Asset Management", "Steve Cohen"),
]


# ------------------------------------------------------------------ helpers
def load_yahoo(sym: str, folder: str = "yahoo_extra"):
    safe = sym.replace("^", "_").replace("=", "_").replace("/", "_")
    p = os.path.join(RAW, folder, f"{safe}.json")
    if not os.path.exists(p):
        return []
    try:
        js = json.load(open(p))
        res = fill_pending_close(js["chart"]["result"][0], os.path.getmtime(p))
        ts, cl = res["timestamp"], res["indicators"]["quote"][0]["close"]
        out = []
        for t, c in zip(ts, cl):
            if c is None:
                continue
            out.append([datetime.fromtimestamp(t, timezone.utc).strftime("%Y-%m-%d"), float(c)])
        out.sort(key=lambda x: x[0])
        return out
    except Exception:  # noqa: BLE001
        return []


def ret(pts, n):
    if len(pts) <= n:
        return None
    a, b = pts[-1 - n][1], pts[-1][1]
    return (b / a - 1) * 100 if a else None


def ytd(pts):
    y = pts[-1][0][:4]
    base = None
    for d, v in pts:
        if d[:4] == y:
            base = v
            break
    return (pts[-1][1] / base - 1) * 100 if base else None


def load_json(name, folder="extra"):
    p = os.path.join(RAW, folder, f"{name}.json")
    return json.load(open(p)) if os.path.exists(p) else None


def load_list(name, folder="crypto"):
    """A cached exchange response that must be a JSON list.

    Geo-blocked or rate-limited endpoints answer with an error object; treat
    that like a missing file so one blocked source drops one indicator
    instead of crashing the whole build."""
    try:
        js = load_json(name, folder)
    except ValueError:
        return []
    return js if isinstance(js, list) else []


def load_series(sid):
    p = os.path.join(SITE_DATA, "series", f"{sid}.json")
    return json.load(open(p))["points"] if os.path.exists(p) else []


# ------------------------------------------------------------------ sectors
def build_sectors():
    spy = load_yahoo("SPY")
    if not spy:
        return None
    sectors, etf_pts = [], {}
    for etf in SECTOR_ETFS:
        pts = load_yahoo(etf)
        if len(pts) < 150:
            continue
        etf_pts[etf] = pts
        r = {"d": ret(pts, 1), "w": ret(pts, 5), "m": ret(pts, 21),
             "m3": ret(pts, 63), "m6": ret(pts, 126)}
        br = {"d": ret(spy, 1), "w": ret(spy, 5), "m": ret(spy, 21),
              "m3": ret(spy, 63), "m6": ret(spy, 126)}
        rel = {k: (r[k] - br[k]) if r.get(k) is not None and br.get(k) is not None else None
               for k in ("m", "m3")}
        # trail: weekly relative (x = 63d rel, y = 21d rel) over the last 8 weeks
        trail = []
        for back in range(8, -1, -1):
            if len(pts) > 130 + back:
                i = len(pts) - 1 - back * 5
                s3 = (pts[i][1] / pts[i - 63][1] - 1) * 100
                s1 = (pts[i][1] / pts[i - 21][1] - 1) * 100
                b3 = (spy[i][1] / spy[i - 63][1] - 1) * 100 if len(spy) > i else 0
                b1 = (spy[i][1] / spy[i - 21][1] - 1) * 100 if len(spy) > i else 0
                trail.append([round(s3 - b3, 2), round(s1 - b1, 2)])
        sectors.append({
            "id": etf.lower(), "etf": etf, "name": next(
                (g for g, e in GICS_TO_ETF.items() if e == etf), etf),
            "ret": r, "rel": rel,
            "rrg": {"x": round(rel["m3"], 2) if rel["m3"] is not None else 0,
                    "y": round(rel["m"], 2) if rel["m"] is not None else 0},
            "trail": trail,
            "px": pts[-1][1],
            "spark": downsample([[d, v] for d, v in pts[-63:]], 40),
        })

    # breadth: share of members above 200DMA, using GICS map + cached member prices
    mapping = load_json("sector_map", "extra") or {}
    import pxstore
    px_dir = os.path.join(SITE_DATA, "px")
    counts = {}
    for sym, sec in mapping.items():
        try:
            rows = pxstore.read(os.path.join(px_dir, f"{sym}.js"))
            cl = [r[1] for r in rows]
        except Exception:  # noqa: BLE001
            cl = None
        if not cl or len(cl) < 210:
            continue
        m = sum(cl[-200:]) / 200
        c = counts.setdefault(sec, [0, 0])
        c[0] += 1 if cl[-1] > m else 0
        c[1] += 1
    for s in sectors:
        c = counts.get(s["name"], [0, 0])
        s["breadth"] = round(c[0] / c[1] * 100, 1) if c[1] else None
        s["members"] = c[1]

    return {"as_of": spy[-1][0], "sectors": sectors}


# ------------------------------------------------------------------ crypto
def build_crypto():
    out = []
    klines = load_list("btc_klines")
    btc = btc_daily()
    eth = load_yahoo("ETH-USD")

    if len(btc) > 60:
        out.append(("btc", "Bitcoin", btc, "美元", 0, "日", "Binance", "BTCUSDT", 1, "pct", 0,
                    "比特币对 USDT 的日收盘价，来自 Binance 现货。",
                    "加密市场的「大盘股」：流动性宽松时领涨、收紧时领跌。它和纳指的相关性在危机时会突然升高，所以别把它当分散化工具。"))
    if len(eth) > 60:
        out.append(("eth", "Ethereum", eth, "美元", 0, "日", "Yahoo Finance", "ETH-USD", 1, "pct", 0,
                    "以太坊对美元的日收盘价。",
                    "市值第二的加密资产，也是链上活动的代理。ETH 相对 BTC 走强，通常意味着风险偏好从「保值」转向「应用」。"))
    if len(eth) > 60 and len(btc) > 60:
        ratio = []
        j = 0
        for d, v in eth:
            while j + 1 < len(btc) and btc[j + 1][0] <= d:
                j += 1
            if btc[j][0] <= d and btc[j][1]:
                ratio.append([d, v / btc[j][1] * 1000])
        out.append(("eth_btc", "ETH / BTC", ratio, "指数", 1, "日", "Yahoo Finance", "ETH-USD/BTCUSDT", 1, "pct", 0,
                    "以太坊价格除以比特币价格，乘以 1000 便于阅读。",
                    "加密内部的风格轮动：上行 = 资金从 BTC 转向风险更高的应用层；下行 = 避险回流 BTC。"))

    fund = []
    for k in range(3):
        fund += load_list(f"funding_{k}")
    # data.binance.vision monthly archive: the fallback when fapi is blocked.
    # Rows are summed per day below, so overlap must not double-count: key
    # each settlement by its hour (archive stamps carry a few ms of jitter),
    # and let live rows win.
    by_hour = {}
    for f in load_list("funding_archive") + fund:
        by_hour[round(int(f["fundingTime"]) / 3_600_000)] = f
    fund = list(by_hour.values())
    if fund:
        daily = {}
        for f in fund:
            d = datetime.fromtimestamp(f["fundingTime"] / 1000, timezone.utc).strftime("%Y-%m-%d")
            daily[d] = daily.get(d, 0) + float(f["fundingRate"])
        pts = [[d, v * 3 * 365 * 100] for d, v in sorted(daily.items())]
        out.append(("btc_funding", "BTC 永续资金费率（年化）", None, "%", 1, "日", "Binance", "BTCUSDT-PERP", -1, "abs", 0,
                    "永续合约每 8 小时结算一次的资金费率，按 3×365 折算为年化。正数表示多头付费给空头。",
                    ">20% 说明多头拥挤、杠杆过热，历史上常对应阶段顶部；持续为负则说明空头拥挤，往往是底部特征。", pts))

    oi = []
    if oi:
        pts = [[datetime.fromtimestamp(o["timestamp"] / 1000, timezone.utc).strftime("%Y-%m-%d"),
                float(o["sumOpenInterestValue"]) / 1e9] for o in oi]
        out.append(("btc_oi", "BTC 未平仓合约", None, "十亿美元", 1, "日", "Binance", "BTCUSDT-PERP", 1, "pct", 0,
                    "BTC 永续合约的未平仓名义价值（十亿美元）。",
                    "OI 上升 + 价格上涨 = 新资金进场；OI 上升 + 价格下跌 = 空头加仓；OI 骤降通常是杠杆被清算。", pts))

    def _stable_pts(rows):
        pts = []
        for row in rows:
            v = (row.get("totalCirculatingUSD") or {}).get("peggedUSD")
            if v:
                pts.append([datetime.fromtimestamp(int(row["date"]), timezone.utc).strftime("%Y-%m-%d"),
                            v / 1e9])
        return pts[-1500:]

    total_pts = _stable_pts(load_json("stable_total") or [])
    usdt_pts = _stable_pts(load_json("stablecoins") or [])

    if total_pts:
        out.append(("stable_supply", "稳定币总供应", None, "十亿美元", 1, "日", "DefiLlama", "All stablecoins", 1, "pct", 0,
                    "全部稳定币的流通总量（十亿美元），是加密市场的「现金」规模。",
                    "供应扩张 = 新资金入场，是风险偏好的领先指标；持续收缩说明资金在撤离。", total_pts))

    if usdt_pts:
        out.append(("usdt_supply", "USDT 流通量", None, "十亿美元", 1, "日", "DefiLlama", "USDT", 1, "pct", 0,
                    "Tether（USDT）的流通总量，是加密市场最大的美元替代品。",
                    "USDT 扩张通常伴随资金入场；但它在稳定币中的占比上升，往往意味着资金在「避险」，而不是买入风险资产。", usdt_pts))

    cmc = load_json("cmc_global") or {}
    cq = (cmc.get("data") or {}).get("quotes") or []
    dom_btc, dom_usdt, mcap = [], [], []
    if cq:
        umap = {d: v * 1e9 for d, v in usdt_pts}   # USDT supply in USD
        for r in cq:
            try:
                d = r["timestamp"][:10]
                mc = float(r["quote"][0]["totalMarketCap"])
                bd = float(r.get("btcDominance") or 0)
            except (KeyError, IndexError, TypeError, ValueError):
                continue
            if mc <= 0:
                continue
            mcap.append([d, mc / 1e12])
            if bd:
                dom_btc.append([d, bd])
            uv = umap.get(d)
            if uv:
                dom_usdt.append([d, uv / mc * 100])

    if dom_btc:
        out.append(("btc_dominance", "BTC 市值占比", None, "%", 1, "日", "CoinMarketCap", "BTC.D", -1, "pct", 0,
                    "比特币市值占全部加密货币总市值的比例（BTC.D）。",
                    "占比上升通常意味着资金向 BTC 集中、风险偏好收缩（「比特币季」）；占比快速下降往往是山寨季启动的信号。", dom_btc))
    if dom_usdt:
        out.append(("usdt_dominance", "USDT 市值占比", None, "%", 1, "日", "CoinMarketCap / DefiLlama", "USDT.D", -1, "pct", 0,
                    "USDT 市值占全部加密货币总市值的比例（USDT.D）：Tether 流通量 ÷ 全市场总市值。",
                    "USDT.D 上升 = 资金停在稳定币里观望或避险，通常对应风险资产承压；下降 = 资金重新流入 BTC 与山寨币。", dom_usdt))
    if mcap:
        out.append(("crypto_mcap", "加密总市值", None, "万亿美元", 2, "日", "CoinMarketCap", "Total", 1, "pct", 0,
                    "全部加密货币的总市值（万亿美元）。",
                    "总市值是判断周期位置最粗的尺子：它同时受价格与新增供给影响，单看增速容易高估牛市强度。", mcap))

    fng = load_json("fng")
    if fng:
        pts = sorted([[datetime.fromtimestamp(int(x["timestamp"]), timezone.utc).strftime("%Y-%m-%d"),
                       float(x["value"])] for x in fng["data"]])
        out.append(("crypto_fng", "加密恐惧贪婪指数", None, "", 0, "日", "alternative.me", "fng", -1, "abs", 0,
                    "由波动率、动量、社交热度、主导率等 6 个因子合成的 0–100 情绪指数。",
                    "<20 极度恐慌（历史上常是买点）、>80 极度贪婪（常是卖点）。它是反向指标，不是趋势指标。", pts))

    alt = build_alt_season(btc)
    if alt:
        out.append(("alt_season", "山寨季指数", None, "指数", 0, "日", "Binance", "20 alts vs BTC", 1, "pct", 0,
                    "过去 90 天里，20 个主流山寨币中跑赢比特币的比例（0–100）。",
                    "≥75 为「山寨季」：资金外溢到高风险资产；≤25 为「比特币季」：资金集中在 BTC。它是风险偏好的温度计。", alt))

    # ------------------------------------------------------- on-chain / position
    def _ma(pairs, n):
        out = []
        s = 0.0
        for i, (d, v) in enumerate(pairs):
            s += v
            if i >= n:
                s -= pairs[i - n][1]
            if i >= n - 1:
                out.append([d, s / n])
        return out

    def _roll_std(pairs, n):
        out = []
        for i in range(n - 1, len(pairs)):
            w = [x[1] for x in pairs[i - n + 1:i + 1]]
            out.append([pairs[i][0], stdev(w)])
        return out

    cm = load_json("coinmetrics") or {}

    def cm_series(metric):
        out = []
        for r in (cm.get("data") or []):
            v = r.get(metric)
            try:
                out.append([str(r["time"])[:10], float(v)])
            except (TypeError, ValueError):
                continue
        return out

    mkt = cm_series("CapMrktCurUSD")
    mvrv_raw = cm_series("CapMVRVCur")
    mvrv_map = {d: v for d, v in mvrv_raw}

    # realised cap = market cap / MVRV; NUPL is the share of cap that is unrealised profit
    if mkt and mvrv_map:
        real = [[d, cap / mvrv_map[d]] for d, cap in mkt
                if mvrv_map.get(d) and mvrv_map[d] > 0]
        rmap = {d: v for d, v in real}
        nupl = [[d, (1 - rmap[d] / cap) * 100] for d, cap in mkt
                if d in rmap and cap > 0]
        if nupl:
            out.append(("btc_nupl", "NUPL 未实现盈亏占比", None, "%", 1, "日",
                        "CoinMetrics", "NUPL", -1, "abs", 0,
                        "未实现净盈亏占市值的比例：(市值 − 实现市值) / 市值。它把 MVRV 换算成「市场整体浮盈占比」。",
                        "<0 全网浮亏（投降区，多为底部）；0–25% 恐惧/希望；25–50% 乐观；50–75% 信念；>75%  euphoria，历史上多次对应顶部。",
                        nupl))

        # MVRV Z-score: distance between market cap and realised cap, in cap volatilities
        z = []
        std_map = {d: v for d, v in _roll_std(mkt, 365)}
        for d, cap in mkt:
            rc = rmap.get(d)
            sd = std_map.get(d)
            if rc and sd and sd > 0:
                z.append([d, (cap - rc) / sd])
        if len(z) > 400:
            out.append(("btc_mvrv_z", "MVRV Z-Score", None, "σ", 2, "日",
                        "CoinMetrics", "MVRV-Z", -1, "abs", 0,
                        "市值相对实现市值的偏离，以市值自身 365 日波动为单位标准化。实现市值按每枚币最后一次移动时的价格计价，近似「全网成本」。",
                        ">7 历史上多次标记周期顶部；<0 意味着市值跌破全网成本，是熊市底部的典型特征。它比 MVRV 本身更能跨周期比较。",
                        z))

        # Stablecoin Supply Ratio: how much stablecoin buying power sits behind BTC
        st_total = _stable_pts(load_json("stable_total") or [])
        if st_total:
            stmap = {d: v * 1e9 for d, v in st_total}
            ssr = [[d, cap / stmap[d]] for d, cap in mkt if stmap.get(d)]
            if len(ssr) > 400:
                out.append(("btc_ssr", "稳定币供应比 SSR", None, "倍", 2, "日",
                            "CoinMetrics / DefiLlama", "MktCap / Stable", -1, "pct", 0,
                            "比特币总市值 ÷ 全部稳定币流通量，衡量「场内还有多少美元购买力托着 BTC」。",
                            "SSR 走低 = 稳定币相对充裕，买盘潜力大（历史上多对应底部区域）；SSR 走高 = 购买力被稀释，上涨乏力。",
                            ssr))

    # Puell Multiple: miner issuance value vs its own yearly average
    iss = cm_series("IssTotUSD")
    if len(iss) > 400:
        iss_ma = {d: v for d, v in _ma(iss, 365)}
        puell = [[d, v / iss_ma[d]] for d, v in iss if iss_ma.get(d)]
        if len(puell) > 300:
            out.append(("btc_puell", "Puell Multiple", None, "倍", 2, "日",
                        "CoinMetrics", "IssTotUSD", -1, "abs", 0,
                        "当日矿工新币的美元价值 ÷ 其 365 日均值，衡量矿工收入相对自身常态的冷热。",
                        ">4 矿工收入过热，历史上常出现在周期顶部附近；<0.5 矿工承压，常出现在底部区域。减半会让该指标整体台阶式上移，需结合减半时间看。",
                        puell))

    # exchange balances and net flow
    reserve = cm_series("SplyExNtv")
    if len(reserve) > 400:
        out.append(("btc_ex_reserve", "交易所 BTC 余额", None, "万枚", 2, "日",
                    "CoinMetrics", "SplyExNtv", -1, "pct", 0,
                    "主流交易所地址持有的比特币总量。",
                    "余额持续下降 = 币被提走进入自托管，通常是囤积信号；余额持续上升 = 筹码回流交易所，潜在抛压增大。",
                    [[d, v / 1e4] for d, v in reserve]))
    fin, fout = cm_series("FlowInExNtv"), cm_series("FlowOutExNtv")
    if fin and fout:
        outmap = {d: v for d, v in fout}
        inmap = {d: v for d, v in fin}
        net = []
        for d in sorted(set(inmap) & set(outmap)):
            net.append([d, outmap[d] - inmap[d]])
        if len(net) > 400:
            roll = []
            for i in range(29, len(net)):
                roll.append([net[i][0], sum(x[1] for x in net[i - 29:i + 1])])
            out.append(("btc_ex_netflow", "交易所 30 日净流量", None, "枚", 0, "日",
                        "CoinMetrics", "FlowOut - FlowIn", 1, "abs", 0,
                        "30 日内流出交易所减去流入交易所的 BTC 差额（正数 = 净流出，即币在离场）。",
                        "净流出（正数）持续扩大 = 币被提走自托管，偏多；净流入（负数）放大 = 准备卖出的币在增加，偏空。单日噪音大，必须看 30 日累计。",
                        roll))

    adr = cm_series("AdrActCnt")
    if len(adr) > 400:
        amap = {d: v for d, v in adr}
        dates = sorted(amap)
        chg = []
        for i in range(30, len(dates)):
            d, d0 = dates[i], dates[i - 30]
            if amap[d0]:
                chg.append([d, (amap[d] / amap[d0] - 1) * 100])
        if len(chg) > 200:
            out.append(("btc_adr_act", "活跃地址 30 日变化", None, "%", 1, "日",
                        "CoinMetrics", "AdrActCnt", 1, "abs", 0,
                        "近 30 日网络活跃地址数相对 30 日前的变动百分比，是链上使用度的粗口径温度计。",
                        "持续走高说明链上活动扩张，往往伴随资金流入；长期走低说明网络使用萎缩。注意它是数量而非价值，容易被交易所批量内部转账干扰。",
                        chg))

    # Ahr999 and Mayer Multiple, both derived from our own BTC price history
    if len(btc) > 250:
        ma200 = {d: v for d, v in _ma(btc, 200)}

        mayer = [[d, p / ma200[d]] for d, p in btc if ma200.get(d)]
        if len(mayer) > 200:
            out.append(("btc_mayer", "Mayer Multiple", None, "倍", 2, "日",
                        "Binance", "BTC / 200DMA", -1, "abs", 0,
                        "比特币价格 ÷ 200 日移动均线，最简明的「当前位置」尺子。",
                        "<0.8 历史上多为低估区；0.8–2.4 常态；>2.4 明显过热。它没有时间维度，单独看容易在长期牛市里一直显示「过热」。",
                        mayer))

        # Ahr999 = (price / 200-day DCA cost) x (price / exponential growth valuation)
        GENESIS = datetime(2009, 1, 3, tzinfo=timezone.utc)

        def _ahr_curve(d):
            days = (datetime.fromisoformat(d).replace(tzinfo=timezone.utc) - GENESIS).days
            return 10 ** (5.84 * math.log10(max(days, 1)) - 17.01)

        ahr = []
        for d, p in btc:
            m = ma200.get(d)
            if not m:
                continue
            gv = _ahr_curve(d)
            ahr.append([d, (p / m) * (p / gv)])
        if len(ahr) > 200:
            out.append(("btc_ahr999", "Ahr999 定投指数", None, "指数", 3, "日",
                        "Binance", "Ahr999", -1, "abs", 0,
                        "Ahr999 =（现价 ÷ 200 日定投均价）×（现价 ÷ 指数增长估值）。指数增长估值 = 10^(5.84×lg(创世至今天数) − 17.01)，是作者给出的长期价值曲线。",
                        "<0.45 抄底区；0.45–1.2 定投区；1.2–5 观望区；>5 卖出区。它同时衡量「相对近期成本的便宜程度」和「相对长期增长曲线的便宜程度」。",
                        ahr))

        # short-term holder profit share, approximated from the last 155 days of closes
        STH_DAYS = 155
        sth = []
        for i in range(STH_DAYS - 1, len(btc)):
            p = btc[i][1]
            w = [x[1] for x in btc[i - STH_DAYS + 1:i + 1]]
            sth.append([btc[i][0], sum(1 for x in w if x < p) / len(w) * 100])
        if len(sth) > 200:
            out.append(("btc_sth_profit", "短期持有者盈利占比（近似）", None, "%", 0, "日",
                        "Binance", "STH proxy (155d)", -1, "abs", 0,
                        "短期持有者（近 155 天内换手的币）中处于浮盈状态的比例。真实口径需要 UTXO 年龄数据（Glassnode 等付费源），这里用「过去 155 个交易日收盘价中低于现价的比例」近似，假设近期换手的币在时间上均匀分布。",
                        ">90% 短期筹码几乎全部浮盈，获利了结压力大；<10% 短期筹码普遍套牢，通常是恐慌底部特征。用途是看极端值，不要用中间区域做判断。",
                        sth))

    if len(btc) > 40:
        rets, vol = [], []
        for i in range(1, len(btc)):
            r = btc[i][1] / btc[i - 1][1] - 1 if btc[i - 1][1] else 0
            rets.append((btc[i][0], r))
            if len(rets) >= 30:
                w = [x[1] for x in rets[-30:]]
                vol.append([btc[i][0], stdev(w) * (365 ** 0.5) * 100])
        out.append(("btc_vol", "BTC 30 日已实现波动率", None, "%", 1, "日", "Binance", "BTCUSDT", -1, "abs", 0,
                    "比特币近 30 个交易日对数收益率标准差，年化。",
                    ">60% 属于高波动环境。它和价格同涨往往意味着投机过热；波动率骤降后常有方向选择。", vol))

    ndx = load_yahoo("^NDX", "yahoo")
    if ndx and len(btc) > 80:
        nidx = {d: v for d, v in ndx}
        common, corr = [], []
        bmap = {d: v for d, v in btc}
        dates = sorted(set(bmap) & set(nidx))
        prev = None
        for d in dates:
            if prev and bmap[prev] and nidx[prev]:
                common.append((d, bmap[d] / bmap[prev] - 1, nidx[d] / nidx[prev] - 1))
            prev = d
        for i in range(60, len(common)):
            w = common[i - 59:i + 1]
            xs = [x[1] for x in w]
            ys = [x[2] for x in w]
            mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
            cov = sum((a - mx) * (b - my) for a, b in zip(xs, ys))
            sx = sum((a - mx) ** 2 for a in xs) ** 0.5
            sy = sum((b - my) ** 2 for b in ys) ** 0.5
            corr.append([common[i][0], cov / (sx * sy) if sx and sy else 0])
        out.append(("btc_ndx_corr", "BTC 与纳指 60 日相关性", None, "", 2, "日", "Binance/Yahoo", "BTC/NDX", -1, "abs", 0,
                    "比特币与纳斯达克100 日收益率的 60 日滚动相关系数。",
                    ">0.6 说明加密已完全被当作风险资产交易，「分散化」失效；接近 0 或为负时才具备对冲价值。", corr))

    return out


def crypto_records(items):
    recs = []
    for item in items:
        sid, name, pts, unit, dec, freq, source, src_id, direction, chg, lag, desc, read = item[:13]
        if len(item) > 13:
            pts = item[13]
        if not pts or len(pts) < 20:
            continue
        st = stats(pts, chg)
        if not st:
            continue
        pct = st.get("pct_5y")
        recs.append({
            "id": sid, "name": name, "cat": "crypto", "unit": unit, "dec": dec, "freq": freq,
            "source": source, "src_id": src_id, "desc": desc, "read": read, "dir": direction,
            "chg": chg, "lag": lag, "url": "https://www.binance.com/",
            "latest": st, "tone": tone({"dir": direction}, st["value"], pct),
            "spark": downsample([p for p in pts if p[0] >= add_days(pts[-1][0], -730)], 70),
            "range": [pts[0][0], pts[-1][0]],
        })
    return recs


# ------------------------------------------------------------------ global
def build_global():
    rows = []
    for code, name, idx_name, sym in GLOBAL:
        pts = load_yahoo(sym)
        if len(pts) < 60:
            continue
        m200 = sum(p[1] for p in pts[-200:]) / min(200, len(pts))
        rows.append({
            "id": code, "name": name, "index": idx_name, "symbol": sym,
            "px": pts[-1][1], "date": pts[-1][0],
            "ret": {"d": ret(pts, 1), "w": ret(pts, 5), "m": ret(pts, 21),
                    "m3": ret(pts, 63), "m6": ret(pts, 126), "ytd": ytd(pts),
                    "y1": ret(pts, 252)},
            "above200": pts[-1][1] > m200,
            "spark": downsample(pts[-252:], 48),
            "series": compact(pts, 5, 900),
        })
    fx = []
    for code, name, sym in FX:
        pts = load_yahoo(sym)
        if len(pts) < 60:
            continue
        fx.append({"id": code, "name": name, "symbol": sym, "px": pts[-1][1],
                   "date": pts[-1][0],
                   "ret": {"d": ret(pts, 1), "w": ret(pts, 5), "m": ret(pts, 21),
                           "m3": ret(pts, 63), "m6": ret(pts, 126), "ytd": ytd(pts),
                           "y1": ret(pts, 252)},
                   "spark": downsample(pts[-252:], 48), "series": compact(pts, 5, 900)})
    return {"as_of": rows[0]["date"] if rows else None, "markets": rows, "fx": fx}



def btc_daily():
    """Full daily BTC close history, merging the paginated Binance klines."""
    klines = load_list("btc_klines")
    for k in range(5):
        klines += load_list(f"btc_klines_p{k}")
    uniq = {}
    for k in klines:
        uniq[k[0]] = k
    out = []
    for k in sorted(uniq.values(), key=lambda x: x[0]):
        out.append([datetime.fromtimestamp(k[0] / 1000, timezone.utc).strftime("%Y-%m-%d"),
                    float(k[4])])
    return out


FNG_BUCKETS = [(0, 24, "extreme_fear"), (25, 44, "fear"), (45, 54, "neutral"),
               (55, 74, "greed"), (75, 100, "extreme_greed")]


def build_fng_panel():
    """Fear & Greed gauge, regime breakdown and a BTC overlay series."""
    raw = load_json("fng", "extra") or {}
    data = raw.get("data") or []
    if not data:
        return None
    uniq = {}
    for d in data:
        try:
            ts, v = int(d["timestamp"]), int(d["value"])
        except (KeyError, TypeError, ValueError):
            continue
        dt = datetime.fromtimestamp(ts, timezone.utc).strftime("%Y-%m-%d")
        uniq[dt] = v
    rows = sorted(uniq.items())
    if not rows:
        return None
    n = len(rows)
    regimes = []
    for lo, hi, key in FNG_BUCKETS:
        cnt = sum(1 for _, v in rows if lo <= v <= hi)
        regimes.append({"key": key, "lo": lo, "hi": hi, "days": cnt,
                        "pct": round(cnt / n * 100, 2)})
    return {
        "latest": {"value": rows[-1][1], "date": rows[-1][0]},
        "total_days": n,
        "regimes": regimes,
        "fng_series": compact([list(r) for r in rows], 50, 1500),
        "btc_series": compact(btc_daily(), 50, 1500),
    }



ALT_SYMBOLS = ["ETHUSDT", "SOLUSDT", "BNBUSDT", "XRPUSDT", "ADAUSDT", "DOGEUSDT",
               "AVAXUSDT", "LINKUSDT", "DOTUSDT", "LTCUSDT", "TRXUSDT", "TONUSDT",
               "SUIUSDT", "APTUSDT", "ARBUSDT", "OPUSDT", "NEARUSDT", "ATOMUSDT",
               "FILUSDT", "INJUSDT"]


def build_alt_season(btc):
    """Share of liquid alts that beat BTC over the trailing 90 days (0-100)."""
    alts = []
    for sym in ALT_SYMBOLS:
        rows = load_list(f"alt_{sym}")
        p = []
        for k in rows:
            p.append([datetime.fromtimestamp(k[0] / 1000, timezone.utc).strftime("%Y-%m-%d"),
                      float(k[4])])
        if len(p) > 120:
            alts.append(p)
    if len(alts) < 5 or len(btc) < 120:
        return None
    bmap = {d: v for d, v in btc}
    bdates = sorted(bmap)
    ad = [[x[0] for x in p] for p in alts]
    av = [[x[1] for x in p] for p in alts]

    def asof(dates, vals, d):
        i = bisect.bisect_right(dates, d) - 1
        return vals[i] if i >= 0 else None

    out = []
    for i in range(90, len(bdates)):
        d, d0 = bdates[i], bdates[i - 90]
        b0 = bmap.get(d0)
        if not b0:
            continue
        bret = bmap[d] / b0 - 1
        beat = tot = 0
        for j in range(len(alts)):
            v, v0 = asof(ad[j], av[j], d), asof(ad[j], av[j], d0)
            if v and v0:
                tot += 1
                if v / v0 - 1 > bret:
                    beat += 1
        if tot >= 5:
            out.append([d, round(beat / tot * 100, 1)])
    return out[-400:] if out else None


# ------------------------------------------------------------------ research
BASE_IDS = ["vix", "spx_ma200_dev", "spx_mom_12m", "spx_rsi", "t10y2y", "real10",
            "term_premium", "nfci", "vix_term"]
HORIZONS = [("1m", 21), ("3m", 63), ("6m", 126), ("12m", 252)]


def raw_fred(sid):
    p = os.path.join(RAW, "fred", f"{sid}.csv")
    if not os.path.exists(p):
        return []
    from common import csv_series
    return csv_series(open(p, encoding="utf-8", errors="ignore").read())


def raw_cboe(name):
    p = os.path.join(RAW, "cboe", f"{name}.csv")
    if not os.path.exists(p):
        return []
    from common import csv_series
    txt = open(p, encoding="utf-8", errors="ignore").read()
    header = txt.split("\n", 1)[0].split(",")
    col = "CLOSE" if "CLOSE" in [h.strip() for h in header] else header[-1].strip()
    return csv_series(txt, value_col=col)


def research_series(sid):
    """Full-history series (not the compacted web version)."""
    from common import pct_change, sma, stdev
    from indicators import rsi
    spx = raw_cboe("SPX")
    if sid == "vix":
        return raw_cboe("VIX")
    if sid == "vix_term":
        a, b = raw_cboe("VIX"), raw_cboe("VIX3M")
        return [[d, v / asof(b, d)[1]] for d, v in a if asof(b, d) and asof(b, d)[1]]
    if sid == "spx_ma200_dev":
        vals = [v for _, v in spx]
        m = sma(vals, 200)
        return [[d, (v / m[i] - 1) * 100] for i, (d, v) in enumerate(spx) if m[i]]
    if sid == "spx_mom_12m":
        return pct_change(spx, 365)
    if sid == "spx_rsi":
        return rsi(spx, 14)
    return raw_fred({"t10y2y": "T10Y2Y", "real10": "DFII10", "term_premium": "THREEFYTP10",
                     "nfci": "NFCI"}.get(sid, sid))


def build_research():
    spx = raw_cboe("SPX")
    if not spx:
        return None
    spx_dates = [d for d, _ in spx]
    spx_vals = [v for _, v in spx]
    idx = {d: i for i, d in enumerate(spx_dates)}

    def spx_at(i):
        return spx_vals[i] if 0 <= i < len(spx_vals) else None

    base = []
    for sid in BASE_IDS:
        pts = research_series(sid)
        if len(pts) < 500:
            continue
        samples = []
        for d, v in pts:
            i = idx.get(d)
            if i is None:
                lo, hi, hit = 0, len(spx_dates) - 1, None
                while lo <= hi:
                    mid = (lo + hi) // 2
                    if spx_dates[mid] >= d:
                        hit = mid
                        hi = mid - 1
                    else:
                        lo = mid + 1
                i = hit
            if i is None or i + 252 >= len(spx_vals):
                continue
            samples.append((v, i))
        if len(samples) < 500:
            continue
        vals = sorted(s[0] for s in samples)
        cuts = [vals[int(len(vals) * k / 10)] for k in range(1, 10)]
        buckets = []
        for b in range(10):
            lo = cuts[b - 1] if b > 0 else -1e18
            hi = cuts[b] if b < 9 else 1e18
            if b == 9:
                sel = [i for v, i in samples if v >= lo]
            else:
                sel = [i for v, i in samples if lo <= v < hi]
            row = {"i": b, "lo": None if b == 0 else round(lo, 2),
                   "hi": None if b == 9 else round(hi, 2), "n": len(sel), "fwd": {}}
            for key, h in HORIZONS:
                rs = []
                for i in sel:
                    a, z = spx_at(i), spx_at(i + h)
                    if a and z:
                        rs.append((z / a - 1) * 100)
                if len(rs) >= 10:
                    rs.sort()
                    row["fwd"][key] = {
                        "med": round(statistics.median(rs), 2),
                        "win": round(sum(1 for r in rs if r > 0) / len(rs) * 100, 0),
                        "n": len(rs),
                    }
            buckets.append(row)
        base.append({"id": sid, "buckets": buckets})

    # drawdowns >= 10%
    dd = []
    i, peak = 0, 0
    n = len(spx_vals)
    while i < n:
        if spx_vals[i] > spx_vals[peak]:
            peak = i
        if spx_vals[i] <= spx_vals[peak] * 0.9:
            j, trough = i, i
            while j < n and spx_vals[j] < spx_vals[peak]:
                if spx_vals[j] < spx_vals[trough]:
                    trough = j
                j += 1
            rec = spx_dates[j] if j < n else None
            dd.append({
                "peak": spx_dates[peak], "peak_px": round(spx_vals[peak], 2),
                "trough": spx_dates[trough], "trough_px": round(spx_vals[trough], 2),
                "depth": round((spx_vals[trough] / spx_vals[peak] - 1) * 100, 1),
                "days": (datetime.fromisoformat(spx_dates[trough])
                         - datetime.fromisoformat(spx_dates[peak])).days,
                "recovered": rec,
                "recover_days": ((datetime.fromisoformat(rec)
                                  - datetime.fromisoformat(spx_dates[peak])).days if rec else None),
            })
            peak = j if j < n else peak
            i = j + 1 if j < n else n
        else:
            i += 1

    # seasonality: month-end to month-end
    month_end = {}
    for d, v in spx:
        month_end[d[:7]] = (d, v)
    keys = sorted(month_end)
    months = [[] for _ in range(12)]
    for a, b in zip(keys, keys[1:]):
        va, vb = month_end[a][1], month_end[b][1]
        if va:
            months[int(b[5:7]) - 1].append(vb / va - 1)
    season = []
    for m in range(12):
        rs = months[m]
        season.append({
            "m": m + 1, "avg": round(sum(rs) / len(rs) * 100, 2) if rs else None,
            "med": round(statistics.median(rs) * 100, 2) if rs else None,
            "win": round(sum(1 for r in rs if r > 0) / len(rs) * 100, 0) if rs else None,
            "n": len(rs),
        })

    return {"base": base, "drawdowns": dd[-12:], "seasonality": season}


# ------------------------------------------------------------------ holdings
def norm_name(s):
    s = s.lower()
    s = re.sub(r"[^a-z0-9 ]", " ", s)
    for w in ("inc", "corp", "corporation", "co", "company", "ltd", "plc", "group",
              "holdings", "holding", "the", "class a", "class b", "com", "sa", "nv", "ag"):
        s = re.sub(rf"\b{w}\b", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def parse_info(path):
    txt = open(path, encoding="utf-8", errors="ignore").read()
    rows = re.findall(r"<(?:\w+:)?infoTable[^>]*>(.*?)</(?:\w+:)?infoTable>", txt, re.S)
    out = []
    for r in rows:
        def g(tag):
            m = re.search(rf"<(?:\w+:)?{tag}[^>]*>(.*?)</(?:\w+:)?{tag}>", r, re.S)
            return html.unescape(m.group(1)).strip() if m else ""   # "S&amp;P" -> "S&P"
        try:
            val = float(g("value"))
            sh = float(g("sshPrnamt"))
        except ValueError:
            continue
        # puts and calls are filed at the notional value of the underlying shares, so
        # they are not holdings: counted in, a put reads as a long position and
        # Citadel looks five times its size. The page says "no options"; keep it true.
        if g("putCall"):
            continue
        out.append({"name": g("nameOfIssuer"), "cusip": g("cusip"), "value": val,
                    "shares": sh})
    return out


def issuer_key(r):
    """First six CUSIP characters. Filers respell names between quarters, and by name
    "Bank America" -> "Bank of Amer" read as one position sold and another opened."""
    return r["cusip"][:6].upper() or norm_name(r["name"])


def traded_value(cur, prev):
    """issuer -> (change in shares, that change in dollars), summed over its securities.

    Priced at the quarter-end price, because the change in value mixes in the price move
    and shows a trimmed winner as a purchase. Worked out per security because convertible
    bonds are filed by face amount, which cannot be added to a share count.
    """
    def by_security(rows):
        out = {}
        for r in rows:
            e = out.setdefault((issuer_key(r), r["cusip"].upper()), [0.0, 0.0])
            e[0] += r["shares"]
            e[1] += r["value"]
        return out

    now, before, out = by_security(cur), by_security(prev), {}
    for key in now.keys() | before.keys():
        sh, val = now.get(key, (0, 0))
        psh, pval = before.get(key, (0, 0))
        if sh and psh and val and pval:
            drop = (pval / psh) / (val / sh)
            if drop >= 1.8 and abs(sh / psh / drop - 1) < 0.35:
                psh *= round(drop)          # a share split, not a purchase
        d = sh - psh
        if not d:
            continue
        px = val / sh if sh else pval / psh
        e = out.setdefault(key[0], [0.0, 0.0])
        e[0] += d
        e[1] += d * px
    return out


def build_holdings():
    mapping = load_json("sector_map", "extra") or {}
    # name -> ticker from the S&P list (best effort)
    name_map = load_json("name_map", "extra") or {}
    filers = []
    for cik, name, person in FILERS:
        sub = os.path.join(RAW, "sec", f"sub_{cik}.json")
        if not os.path.exists(sub):
            continue
        recent = json.load(open(sub))["filings"]["recent"]
        rows = [(recent["accessionNumber"][i], recent["reportDate"][i])
                for i, f in enumerate(recent["form"]) if f == "13F-HR"][:4]
        if not rows:
            continue
        accs = [r[0] for r in rows]

        def qlabel(d):
            return f"{d[:4]}Q{(int(d[5:7]) - 1) // 3 + 1}" if len(d) >= 7 else ""

        quarter = qlabel(rows[0][1])
        def parse_acc(acc):
            nodash = acc.replace("-", "")
            p = os.path.join(RAW, "sec", f"info_{nodash}.xml")
            return parse_info(p) if os.path.exists(p) else []
        def scaled(rows):
            tot = sum(r["value"] for r in rows)
            sh = sum(r["shares"] for r in rows)
            if tot and sh and 0 < tot / sh < 5:
                for r in rows:
                    r["value"] *= 1000
            return rows

        parsed = [scaled(parse_acc(a)) for a in accs]
        cur = parsed[0] if parsed else []
        prev = parsed[1] if len(parsed) > 1 else []
        trend = [{"q": qlabel(r[1]), "v": round(sum(x["value"] for x in parsed[i]) / 1e9, 1)}
                 for i, r in enumerate(rows) if parsed[i]]
        trend.reverse()
        if not cur:
            continue
        agg = {}
        for r in cur:
            k = issuer_key(r)
            a = agg.setdefault(k, {"name": r["name"], "value": 0.0, "shares": 0.0})
            a["value"] += r["value"]
            a["shares"] += r["shares"]
        pagg = {}
        for r in prev:
            k = issuer_key(r)
            a = pagg.setdefault(k, {"name": r["name"], "value": 0.0, "shares": 0.0})
            a["value"] += r["value"]
            a["shares"] += r["shares"]
        total = sum(a["value"] for a in agg.values())
        top = sorted(agg.items(), key=lambda kv: -kv[1]["value"])[:10]
        changes = []
        # without last quarter's filing every position would look newly opened
        traded = traded_value(cur, prev) if pagg else {}
        for k, (dsh, dval) in traded.items():
            a, p = agg.get(k), pagg.get(k)
            action = "new" if not p else "exit" if not a else "add" if dval > 0 else "trim"
            changes.append({"name": (a or p)["name"], "action": action, "dsh": dsh,
                            "dval": dval, "value": a["value"] if a else 0})
        changes.sort(key=lambda x: -abs(x["dval"]))
        sectors = {}
        for a in agg.values():
            sec = mapping.get(name_map.get(norm_name(a["name"]), ""), "Other")
            sectors[sec] = sectors.get(sec, 0) + a["value"]
        filers.append({
            "cik": cik, "name": name, "person": person,
            "quarter": quarter, "value": total, "count": len(agg),
            "top": [{"name": a["name"], "value": a["value"],
                     "weight": round(a["value"] / total * 100, 1),
                     "ticker": name_map.get(norm_name(a["name"]), "")}
                    for _, a in top],
            "changes": [{"name": c["name"], "action": c["action"],
                         "dsh": round(c["dsh"]), "dval": round(c["dval"] / 1e6, 1),
                         "value": round(c["value"] / 1e6, 1),
                         "ticker": name_map.get(norm_name(c["name"]), "")}
                        for c in changes[:8]],
            "sectors": [{"name": k, "pct": round(v / total * 100, 1)}
                        for k, v in sorted(sectors.items(), key=lambda kv: -kv[1])[:6]],
            "trend": trend,
        })
    filers.sort(key=lambda f: -f["value"])
    return {"as_of": NOW.strftime("%Y-%m-%d"), "filers": filers}


# ------------------------------------------------------------------ maps
def build_maps():
    """Parse the cached Wikipedia table: ticker -> GICS sector, and name -> ticker."""
    p = os.path.join(RAW, "wiki_sp500.html")
    if not os.path.exists(p):
        return
    h = open(p, encoding="utf-8", errors="ignore").read()
    i = h.find('id="constituents"')
    seg = h[i:h.find("</table>", i)]
    sector_map, name_map = {}, {}
    for row in seg.split("<tr")[1:]:
        tds = re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)
        if len(tds) < 3:
            continue
        sym = re.sub(r"<[^>]+>", "", tds[0]).strip().replace(".", "-")
        nm = re.sub(r"<[^>]+>", "", tds[1]).strip()
        sec = re.sub(r"<[^>]+>", "", tds[2]).strip()
        if not re.fullmatch(r"[A-Z]{1,5}(-[A-Z])?", sym):
            continue
        sector_map[sym] = sec
        name_map[norm_name(nm)] = sym
    save_json(os.path.join(RAW, "extra", "sector_map.json"), sector_map)
    save_json(os.path.join(RAW, "extra", "name_map.json"), name_map)
    print(f"maps: {len(sector_map)} tickers")


def main():
    build_maps()

    catalog_path = os.path.join(SITE_DATA, "catalog.json")
    cat = json.load(open(catalog_path))
    cat["indicators"] = [i for i in cat["indicators"] if i["cat"] != "crypto"]
    ids = {i["id"] for i in cat["indicators"]}

    items = build_crypto()
    for item in items:
        sid = item[0]
        pts = item[13] if len(item) > 13 else item[2]
        if pts:
            obj = {"id": sid, "unit": item[3], "dec": item[4], "points": compact(pts, 5)}
            save_json(os.path.join(SITE_DATA, "series", f"{sid}.json"), obj)
            with open(os.path.join(SITE_DATA, "series", f"{sid}.js"), "w", encoding="utf-8") as f:
                f.write('window.SIGNALREGIME_SERIES=window.SIGNALREGIME_SERIES||{};'
                        f'window.SIGNALREGIME_SERIES["{sid}"]=')
                json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
                f.write(";")

    added = 0
    for rec in crypto_records(items):
        if rec["id"] in ids:
            continue
        cat["indicators"].append(rec)
        added += 1

    for i in cat["indicators"]:
        if i["id"] == "btc" and i["cat"] != "crypto":
            i["cat"] = "crypto"
    if not any(c["id"] == "crypto" for c in cat["categories"]):
        cat["categories"].append({"id": "crypto", "name": "加密货币", "desc": "价格、杠杆与链上流动性"})
    cat["counts"]["indicators"] = len(cat["indicators"])

    save_json(catalog_path, cat)
    with open(os.path.join(SITE_DATA, "catalog.js"), "w", encoding="utf-8") as f:
        f.write("window.SIGNALREGIME_CATALOG=")
        json.dump(cat, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";")

    def dump(name, obj, key):
        if not obj:
            return
        save_json(os.path.join(SITE_DATA, f"{name}.json"), obj)
        with open(os.path.join(SITE_DATA, f"{name}.js"), "w", encoding="utf-8") as f:
            f.write(f"window.{key}=")
            json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
            f.write(";")

    panel = build_fng_panel()
    dump("crypto", panel, "SIGNALREGIME_CRYPTO")

    sectors = build_sectors()
    dump("sectors", sectors, "SIGNALREGIME_SECTORS")
    glob = build_global()
    dump("global", glob, "SIGNALREGIME_GLOBAL")
    research = build_research()
    dump("research", research, "SIGNALREGIME_RESEARCH")
    hold = build_holdings()
    dump("holdings", hold, "SIGNALREGIME_HOLDINGS")

    print(f"crypto +{added}; sectors={len(sectors['sectors']) if sectors else 0}; "
          f"global={len(glob['markets']) if glob else 0}; "
          f"drawdowns={len(research['drawdowns']) if research else 0}; "
          f"filers={len(hold['filers']) if hold else 0}")


if __name__ == "__main__":
    main()
