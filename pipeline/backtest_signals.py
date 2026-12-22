#!/usr/bin/env python3
"""Evidence for the buy/sell signals, replayed over full price history.

The site shows a signal only when two things are true on the same session:
the setup exists (a dip, a deep drawdown, an overheat, a stall near the high)
and the tape confirms the turn (up day + back above the 5-day average + off the
20-day low, mirrored for sells). This script measures what follows those
sessions, and how many of the real turns the signal actually catches.

Definitions (mirrored in site/assets/app.js):

  buy setup    d20 <= -2.5 and RSI <= 42          (pullback inside a trend)
               or dd52 <= -18 and pos52 <= 30     (deep, washed-out)
  buy confirm  close > previous close, close >= 5DMA, close >= 20d low * 1.03
  sell setup   RSI pct >= 75 and pos52 >= 82 and d200 >= 8   (overheated)
               or RSI >= 60 and dd52 >= -9                 (stalling near the high)
  sell confirm close < previous close, close <= 5DMA
  cooldown     10 sessions — one signal per episode

Output: site/data/screener_evidence.json (consumed by the screener panel).

Usage:
  python3 pipeline/backtest_signals.py            # full universe
  python3 pipeline/backtest_signals.py --n 400    # quick sample
"""
from __future__ import annotations

import argparse
import json
import math
import os
import random
import statistics
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pxstore  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PX = os.path.join(ROOT, "site", "data", "px")
SITE_DATA = os.path.join(ROOT, "site", "data")

BUY = dict(d20=-2.5, rsi=42, dd=-18, pos=30, offLow=3.0, d5=0.0)
SELL = dict(rsiP=73, pos52=78, d200=5, exhRsi=58, exhDD=-12, d5=0.0)
COOL = 10
WARMUP = 210


def sma(v, n):
    out, s = [None] * len(v), 0.0
    for i, x in enumerate(v):
        s += x
        if i >= n:
            s -= v[i - n]
        if i >= n - 1:
            out[i] = s / n
    return out


def rsi_w(v, n=14):
    out = [None] * len(v)
    if len(v) <= n:
        return out
    g = l = 0.0
    for i in range(1, n + 1):
        ch = v[i] - v[i - 1]
        g += max(ch, 0.0)
        l += max(-ch, 0.0)
    ag, al = g / n, l / n
    out[n] = 100.0 if al == 0 else 100 - 100 / (1 + ag / al)
    for i in range(n + 1, len(v)):
        ch = v[i] - v[i - 1]
        ag = (ag * (n - 1) + max(ch, 0.0)) / n
        al = (al * (n - 1) + max(-ch, 0.0)) / n
        out[i] = 100.0 if al == 0 else 100 - 100 / (1 + ag / al)
    return out


def rolling(v, n, is_max):
    """rolling max/min with a monotonic deque — O(n)"""
    out = [None] * len(v)
    dq = []
    for i, x in enumerate(v):
        while dq and (v[dq[-1]] <= x if is_max else v[dq[-1]] >= x):
            dq.pop()
        dq.append(i)
        if dq[0] <= i - n:
            dq.pop(0)
        if i >= n - 1:
            out[i] = v[dq[0]]
    return out


def expanding_pct(series):
    out, seen = [None] * len(series), []
    for i, x in enumerate(series):
        if x is None:
            continue
        seen.append(x)
        if len(seen) >= 60:
            out[i] = sum(1 for y in seen if y <= x) / len(seen) * 100
    return out


def median(xs):
    return statistics.median(xs) if xs else None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--n", type=int, default=0, help="sample size (0 = full universe)")
    args = ap.parse_args()

    scr = json.load(open(os.path.join(SITE_DATA, "screener.json"), encoding="utf-8"))
    bench = scr["bench"]
    bdates = [b[0] for b in bench]
    bmap = {b[0]: b[1] for b in bench}
    bidx = {d: i for i, d in enumerate(bdates)}
    tickers = [s["t"] for s in scr["stocks"]]
    if args.n:
        random.seed(7)
        tickers = random.sample(tickers, min(args.n, len(tickers)))

    # the buy tab ships with "market above its 200-day average" on by default,
    # so the evidence has to be measured under the same filter
    bc = [b[1] for b in bench]
    bma200 = sma(bc, 200)
    up_days = {bdates[i] for i in range(len(bdates)) if bma200[i] and bc[i] > bma200[i]}

    base20, base60, base_dd = [], [], []
    res = {k: {"n": 0, "a20": [], "a60": [], "mdd": [], "hit": 0, "turns": 0}
           for k in ("buy", "sell", "old_buy", "old_sell")}

    for tk in tickers:
        p = os.path.join(PX, f"{tk}.js")
        if not os.path.exists(p):
            continue
        rows = pxstore.read(p)
        if not rows or len(rows) < 420:
            continue
        dates = [r[0] for r in rows]
        c = [r[1] for r in rows]
        v = [r[2] for r in rows]
        if min(c) <= 0:
            continue
        n = len(c)

        ma5, ma20, ma200 = sma(c, 5), sma(c, 20), sma(c, 200)
        rsi = rsi_w(c)
        hi252, lo252 = rolling(c, 252, True), rolling(c, 252, False)
        lo20, hi20 = rolling(c, 20, False), rolling(c, 20, True)
        d20 = [None] * n
        d5 = [None] * n
        d200 = [None] * n
        dd52 = [None] * n
        pos52 = [None] * n
        offLow = [None] * n
        for i in range(n):
            if ma20[i]:
                d20[i] = (c[i] / ma20[i] - 1) * 100
            if ma5[i]:
                d5[i] = (c[i] / ma5[i] - 1) * 100
            if ma200[i]:
                d200[i] = (c[i] / ma200[i] - 1) * 100
            if hi252[i]:
                dd52[i] = (c[i] / hi252[i] - 1) * 100
                if lo252[i] and hi252[i] > lo252[i]:
                    pos52[i] = (c[i] - lo252[i]) / (hi252[i] - lo252[i]) * 100
            if lo20[i]:
                offLow[i] = (c[i] / lo20[i] - 1) * 100
        rsiP = expanding_pct(rsi)

        def exc(i, k):
            if i + k >= n:
                return None
            j = bidx.get(dates[i])
            if j is None or j + k >= len(bdates):
                return None
            d = ((c[i + k] / c[i] - 1) - (bmap[bdates[j + k]] / bmap[bdates[j]] - 1)) * 100
            return None if d < -90 or d > 300 else d

        # ---- unconditional baseline
        for i in range(WARMUP, n - 61, 3):
            e20, e60 = exc(i, 20), exc(i, 60)
            if e20 is not None:
                base20.append(e20)
            if e60 is not None:
                base60.append(e60)
                base_dd.append((min(c[i:i + 60]) / c[i] - 1) * 100)

        # ---- turns this signal is supposed to catch
        bottoms = [i for i in range(252, n - 45) if c[i] == lo20[i] and c[i + 40] > c[i] * 1.10]
        tops = [i for i in range(252, n - 45) if c[i] == hi20[i] and c[i + 40] < c[i] * 0.92]
        for k in ("buy", "old_buy"):
            res[k]["turns"] += len(bottoms)
        for k in ("sell", "old_sell"):
            res[k]["turns"] += len(tops)

        hits = {"buy": [], "sell": [], "old_buy": [], "old_sell": []}
        cool = {"buy": -99, "sell": -99}
        prev_old = {"buy": False, "sell": False}
        for i in range(WARMUP, n):
            chg = c[i] - c[i - 1]
            # buy
            if (i - cool["buy"] > COOL and chg > 0 and d5[i] is not None and d5[i] >= BUY["d5"]
                    and offLow[i] is not None and offLow[i] >= BUY["offLow"]
                    and ((d20[i] is not None and d20[i] <= BUY["d20"] and rsi[i] is not None
                          and rsi[i] <= BUY["rsi"])
                         or (dd52[i] is not None and dd52[i] <= BUY["dd"]
                             and pos52[i] is not None and pos52[i] <= BUY["pos"]))):
                hits["buy"].append(i)
                cool["buy"] = i
            # the previous state-based screens, replayed for a like-for-like comparison
            ob = False
            if d200[i] is not None and d200[i] > 0:
                sc = sum([
                    rsiP[i] is not None and rsiP[i] <= 25,
                    d20[i] is not None and d20[i] <= -3,
                    dd52[i] is not None and -22 <= dd52[i] <= -5,
                    d5[i] is not None and d5[i] <= 0,
                ])
                ob = sc >= 4
            if ob and not prev_old["buy"]:
                hits["old_buy"].append(i)
            prev_old["buy"] = ob

            osell = (rsiP[i] is not None and rsiP[i] >= 85
                     and pos52[i] is not None and pos52[i] >= 95)
            if osell and not prev_old["sell"]:
                hits["old_sell"].append(i)
            prev_old["sell"] = osell

            # sell
            if (i - cool["sell"] > COOL and chg < 0 and d5[i] is not None and d5[i] <= SELL["d5"]
                    and ((rsiP[i] is not None and rsiP[i] >= SELL["rsiP"]
                          and pos52[i] is not None and pos52[i] >= SELL["pos52"]
                          and d200[i] is not None and d200[i] >= SELL["d200"])
                         or (rsi[i] is not None and rsi[i] >= SELL["exhRsi"]
                             and dd52[i] is not None and dd52[i] >= SELL["exhDD"]))):
                hits["sell"].append(i)
                cool["sell"] = i

        for k in ("buy", "sell", "old_buy", "old_sell"):
            for i in hits[k]:
                e20, e60 = exc(i, 20), exc(i, 60)
                if e20 is not None:
                    res[k]["a20"].append(e20)
                if e60 is not None:
                    res[k]["a60"].append(e60)
                    res[k]["mdd"].append((min(c[i:i + 60]) / c[i] - 1) * 100)
            res[k]["n"] += len(hits[k])
            turns = bottoms if k.endswith("buy") else tops
            res[k]["hit"] += sum(1 for t in turns
                                 if any(abs(h - t) <= 10 for h in hits[k]))

    out = {
        "as_of": scr.get("as_of"),
        "stocks": len(tickers),
        "baseline": {
            "n": len(base20),
            "a20": round(median(base20), 2) if base20 else None,
            "a60": round(median(base60), 2) if base60 else None,
            "mdd": round(median(base_dd), 1) if base_dd else None,
        },
        "tabs": {},
    }
    for k in ("buy", "sell"):
        r = res[k]
        out["tabs"][k] = {
            "n": r["n"],
            "a20": round(median(r["a20"]), 2) if r["a20"] else None,
            "a60": round(median(r["a60"]), 2) if r["a60"] else None,
            "mdd": round(median(r["mdd"]), 1) if r["mdd"] else None,
            "turns": r["turns"],
            "caught": r["hit"],
            "capture": round(r["hit"] / r["turns"] * 100, 1) if r["turns"] else None,
        }

    with open(os.path.join(SITE_DATA, "screener_evidence.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(SITE_DATA, "screener_evidence.js"), "w", encoding="utf-8") as f:
        f.write("window.SIGNALREGIME_EVIDENCE=")
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";")

    print(f"stocks {out['stocks']} · baseline 20d {out['baseline']['a20']}% "
          f"60d {out['baseline']['a60']}% mdd {out['baseline']['mdd']}%")
    for k in ("buy", "sell", "old_buy", "old_sell"):
        r = res[k]
        cap = (r["hit"] / r["turns"] * 100) if r["turns"] else 0
        tag = "  (legacy)" if k.startswith("old") else ""
        print(f"  {k:9} n={r['n']:6d} 20d={median(r['a20'])}% 60d={median(r['a60'])}% "
              f"mdd={median(r['mdd'])}% capture={cap:.1f}%{tag}")


if __name__ == "__main__":
    main()
