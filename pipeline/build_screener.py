"""Build the stock screener dataset from the single-copy price store.

The price files in site/data/px are the only copy of the history (see
pipeline/pxstore.py); this script reads them, computes the metrics used by the
three screens plus each metric's percentile within the stock's own history, and
emits one compact index the browser can sort and filter.

The universe is the union of S&P 500, Nasdaq-100, Russell 1000 and Russell 2000
(see pipeline/build_universe.py); every stock carries its membership so the UI
can filter by index.

Usage: python3 pipeline/build_screener.py
"""
from __future__ import annotations

import json
import math
import os
import statistics
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_universe  # noqa: E402
import web_data  # noqa: E402
import pxstore  # noqa: E402
import signal_log  # noqa: E402
from common import tidy_name  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data", "raw")
SITE_DATA = os.path.join(ROOT, "site", "data")
PX = os.path.join(SITE_DATA, "px")

GROUPS = ["sp500", "ndx", "r1000", "r2000"]
SPARK_POINTS = 28
YOUNG = 260            # sessions; below this the 200-day and 52-week figures are partly missing


def sma(vals, n):
    out, s = [], 0.0
    for i, v in enumerate(vals):
        s += v
        if i >= n:
            s -= vals[i - n]
        out.append(s / n if i >= n - 1 else None)
    return out


def rsi_series(vals, n=14):
    out = [None] * len(vals)
    if len(vals) <= n:
        return out
    gains = losses = 0.0
    for i in range(1, n + 1):
        ch = vals[i] - vals[i - 1]
        gains += max(ch, 0.0)
        losses += max(-ch, 0.0)
    ag, al = gains / n, losses / n
    out[n] = 100.0 if al == 0 else 100 - 100 / (1 + ag / al)
    for i in range(n + 1, len(vals)):
        ch = vals[i] - vals[i - 1]
        ag = (ag * (n - 1) + max(ch, 0.0)) / n
        al = (al * (n - 1) + max(-ch, 0.0)) / n
        out[i] = 100.0 if al == 0 else 100 - 100 / (1 + ag / al)
    return out


def rolling_vol(vals, n=20):
    out = [None] * len(vals)
    rets = [None] + [math.log(vals[i] / vals[i - 1])
                     if vals[i] > 0 and vals[i - 1] > 0 else None
                     for i in range(1, len(vals))]
    for i in range(len(vals)):
        if i < n:
            continue
        w = [r for r in rets[i - n + 1:i + 1] if r is not None]
        if len(w) >= n - 2:
            # same as statistics.pstdev, about 20 times faster
            m = math.fsum(w) / len(w)
            out[i] = math.sqrt(math.fsum((r - m) ** 2 for r in w) / len(w)) * math.sqrt(252) * 100
    return out


def pct_rank(series, idx):
    cur = series[idx]
    if cur is None:
        return None
    vals = [v for v in series[:idx + 1] if v is not None]
    if len(vals) < 30:
        return None
    return round(sum(1 for v in vals if v <= cur) / len(vals) * 100, 1)


def ret(vals, i, n):
    j = i - n
    if j < 0 or vals[j] <= 0 or vals[i] <= 0:
        return None
    return round((vals[i] / vals[j] - 1) * 100, 2)


def spark_values(vals, k=SPARK_POINTS):
    """Last year, downsampled to k closes. Only the shape matters for a sparkline."""
    w = vals[-252:] if len(vals) >= 252 else vals
    if len(w) <= k:
        return [round(v, 2) for v in w]
    step = (len(w) - 1) / (k - 1)
    return [round(w[int(round(i * step))], 2) for i in range(k)]


def main():
    tgt_path = os.path.join(RAW, "universe_target.json")
    if os.path.exists(tgt_path):
        tgt = json.load(open(tgt_path, encoding="utf-8"))
        tickers = tgt["tickers"]
        membership = tgt.get("membership") or {}
        names = tgt.get("names") or {}
        sectors = tgt.get("sectors") or {}
        caps = build_universe.caps_now(tgt)
    else:  # fallback to the old S&P 500 list
        uni = json.load(open(os.path.join(RAW, "universe.json"), encoding="utf-8"))
        tickers = uni.get("tickers") or []
        membership, names, caps = {}, {}, {}
        sectors = json.load(open(os.path.join(RAW, "extra", "sector_map.json"),
                                 encoding="utf-8"))

    # lists cached before 2026-12-25 have none, or only those of stocks added since
    seed = json.load(open(os.path.join(ROOT, "pipeline", "seed", "industries.json"), encoding="utf-8"))
    industries = {t: seed["names"][i] for t, i in seed["of"].items()}
    if os.path.exists(tgt_path):
        industries |= tgt.get("industries") or {}
        not_common = set(tgt.get("not_common") or [])
    else:
        not_common = set()

    bench = pxstore.read(os.path.join(PX, "_BENCH.js"))
    if not bench:
        print("benchmark missing (site/data/px/_BENCH.js)")
        return
    bmap = {r[0]: r[1] for r in bench}
    bdates = [r[0] for r in bench]
    bidx = {d: i for i, d in enumerate(bdates)}

    def bench_ret(n, day):
        i = bidx.get(day)
        if i is None:
            return None
        j = i - n
        if j < 0 or not bmap[bdates[j]]:
            return None
        return (bmap[bdates[i]] / bmap[bdates[j]] - 1) * 100

    stocks = []
    skipped = 0
    for tk in tickers:
        rows = pxstore.read(os.path.join(PX, f"{tk}.js"))
        # a new company is listed from its second session, with the figures its history allows;
        # preferred shares and notes that are just as new are left out
        if len(rows) < 2 or len(rows) < YOUNG and (tk in not_common or "%" in names.get(tk, "")):
            skipped += 1
            continue
        if min(r[1] for r in rows) <= 0:
            skipped += 1
            continue

        dates = [r[0] for r in rows]
        adj = [r[1] for r in rows]
        vol = [r[2] for r in rows]
        i = len(adj) - 1

        ma5, ma20, ma50, ma200 = sma(adj, 5), sma(adj, 20), sma(adj, 50), sma(adj, 200)

        rsi = rsi_series(adj, 14)
        rvol = rolling_vol(adj, 20)
        d20 = [None if not ma20[k] else (adj[k] / ma20[k] - 1) * 100 for k in range(len(adj))]
        d5 = [None if not ma5[k] else (adj[k] / ma5[k] - 1) * 100 for k in range(len(adj))]
        lo20 = min(adj[-20:]) if len(adj) >= 20 else None
        d200 = [None if not ma200[k] else (adj[k] / ma200[k] - 1) * 100 for k in range(len(adj))]

        win = adj[-252:] if len(adj) >= 252 else adj
        hi, lo = max(win), min(win)
        dd52 = (adj[i] / hi - 1) * 100
        pos52 = (adj[i] - lo) / (hi - lo) * 100 if hi > lo else 50.0

        v5 = statistics.mean(vol[-5:]) if len(vol) >= 5 else 0
        v50 = statistics.mean(vol[-50:]) if len(vol) >= 50 else 0      # none for a new company
        vr = round(v5 / v50, 2) if v50 else None

        r3 = ret(adj, i, 63)
        r6 = ret(adj, i, 126)
        b3 = bench_ret(63, dates[i])
        b6 = bench_ret(126, dates[i])
        slope = round((ma200[i] / ma200[i - 20] - 1) * 100, 2) if i >= 20 and ma200[i - 20] else None

        stocks.append({
            "t": tk,
            "n": tidy_name(names.get(tk, tk)),
            "s": sectors.get(tk, ""),
            "ind": industries.get(tk, ""),
            "g": membership.get(tk, []),
            "cap": round(caps.get(tk, 0) / 1e9, 1),
            "px": round(adj[i], 2),
            "chg": round((adj[i] / adj[i - 1] - 1) * 100, 2) if i else None,
            "rsi": round(rsi[i], 1) if rsi[i] is not None else None,
            "rsiP": pct_rank(rsi, i),
            "d20": round(d20[i], 2) if d20[i] is not None else None,
            "d20P": pct_rank(d20, i),
            "d5": round(d5[i], 2) if d5[i] is not None else None,
            "offLow": round((adj[i] / lo20 - 1) * 100, 2) if lo20 else None,
            **signal_log.today(tk, dates, adj),
            "d200": round(d200[i], 2) if d200[i] is not None else None,
            "d200P": pct_rank(d200, i),
            "dd52": round(dd52, 2),
            "pos52": round(pos52, 1),
            "r1m": ret(adj, i, 21),
            "r3m": r3,
            "r6m": r6,
            "r12m": ret(adj, i, 252),
            "rs3m": round(r3 - b3, 2) if r3 is not None and b3 is not None else None,
            "rs6m": round(r6 - b6, 2) if r6 is not None and b6 is not None else None,
            "vol": round(rvol[i], 1) if rvol[i] is not None else None,
            "volP": pct_rank(rvol, i),
            "vr": vr,
            "ma50gt200": None if ma200[i] is None else 1 if ma50[i] > ma200[i] else 0,
            "slope200": slope,
            "hist": len(adj),
            "spark": spark_values(adj),
        })

    as_of = max(bdates) if bdates else None
    counts = {g: sum(1 for s in stocks if g in s["g"]) for g in GROUPS}

    # is the broad market above its own 200-day average on the as-of date?
    market_up = None
    if len(bench) > 200:
        bc = [r[1] for r in bench]
        ma200_b = sum(bc[-200:]) / 200
        market_up = bool(bc[-1] > ma200_b)

    out = {
        "as_of": as_of,
        "benchmark": "S&P 500 (SPY)",
        "market_up": market_up,
        "count": len(stocks),
        "groups": counts,
        "rules": signal_log.changes(),
        "bench": [[d, round(bmap[d], 2)] for d in bdates],
        "stocks": sorted(stocks, key=lambda x: x["t"]),
    }

    os.makedirs(SITE_DATA, exist_ok=True)
    with open(os.path.join(SITE_DATA, "screener.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    web_data.write("screener")

    med = sorted(s["hist"] for s in stocks)[len(stocks) // 2] if stocks else 0
    mb = os.path.getsize(os.path.join(SITE_DATA, "screener.json")) / 1024 / 1024
    print(f"screener: {len(stocks)} stocks (skipped {skipped}), median {med} sessions, "
          f"as_of {as_of}, {mb:.1f} MB")
    print(f"  groups: " + " · ".join(f"{g} {counts[g]}" for g in GROUPS))


if __name__ == "__main__":
    main()
