#!/usr/bin/env python3
"""Validate the screener rules against 10 years of daily prices.

The screener scores stocks with transparent rules, but nothing so far proved
those rules actually precede the behaviour they claim to describe. This script
replays the same rules over full price history and measures:

  * forward 20/60-session returns after a trigger, versus an unconditional
    baseline (do dip-buy signals precede bounces? do trim signals precede
    underperformance?);
  * the dose-response across score buckets (is 80 the right cut-off?);
  * near misses: deeply oversold days that did NOT trigger, and which rule
    blocked them (are we throwing away the best setups?);
  * a handful of parameter variants, so changes are chosen on evidence.

Usage:
  python3 pipeline/backtest_screener.py            # sample of 500 stocks
  python3 pipeline/backtest_screener.py --full     # all stocks (slow)
  python3 pipeline/backtest_screener.py --n 200
"""
from __future__ import annotations

import argparse
import bisect
import json
import math
import os
import random
import statistics
import sys
from collections import deque

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import pxstore  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data", "raw")
PX = os.path.join(ROOT, "site", "data", "px")

EVERY = 3          # evaluate every N sessions (a trigger is a state, not a tick)
MIN_HIST = 260     # sessions of history required before we trust the indicators
WARMUP = 200       # first index we can evaluate (needs a 200-day average)


# ------------------------------------------------------------------ helpers
def roll_max(vals, n):
    out = [None] * len(vals)
    dq = deque()
    for i, v in enumerate(vals):
        while dq and vals[dq[-1]] <= v:
            dq.pop()
        dq.append(i)
        if dq[0] <= i - n:
            dq.popleft()
        if i >= n - 1:
            out[i] = vals[dq[0]]
    return out


def roll_min(vals, n):
    out = [None] * len(vals)
    dq = deque()
    for i, v in enumerate(vals):
        while dq and vals[dq[-1]] >= v:
            dq.pop()
        dq.append(i)
        if dq[0] <= i - n:
            dq.popleft()
        if i >= n - 1:
            out[i] = vals[dq[0]]
    return out


def sma(vals, n):
    out = [None] * len(vals)
    s = 0.0
    for i, v in enumerate(vals):
        s += v
        if i >= n:
            s -= vals[i - n]
        if i >= n - 1:
            out[i] = s / n
    return out


def rsi_wilder(vals, n=14):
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


def roll_std(vals, n):
    out = [None] * len(vals)
    for i in range(n - 1, len(vals)):
        w = vals[i - n + 1:i + 1]
        m = sum(w) / n
        out[i] = math.sqrt(sum((x - m) ** 2 for x in w) / n)
    return out


# ------------------------------------------------------------------ per stock
def build_ctx(dates, closes, vols):
    n = len(closes)
    lg = [None] + [math.log(closes[i] / closes[i - 1])
                   if closes[i] > 0 and closes[i - 1] > 0 else 0.0
                   for i in range(1, n)]
    ma20, ma50, ma200 = sma(closes, 20), sma(closes, 50), sma(closes, 200)
    rsi = rsi_wilder(closes, 14)
    sd = roll_std(lg[1:], 20) if n > 1 else []
    vol = [None] + [x * math.sqrt(252) * 100 if x is not None else None for x in sd]
    hi, lo = roll_max(closes, 252), roll_min(closes, 252)
    v5, v50 = sma(vols, 5), sma(vols, 50)

    d20 = [None if not ma20[i] else (closes[i] / ma20[i] - 1) * 100 for i in range(n)]
    d200 = [None if not ma200[i] else (closes[i] / ma200[i] - 1) * 100 for i in range(n)]
    dd52 = [None if not hi[i] else (closes[i] / hi[i] - 1) * 100 for i in range(n)]
    pos52 = [None if not hi[i] or not lo[i] or hi[i] <= lo[i]
             else (closes[i] - lo[i]) / (hi[i] - lo[i]) * 100 for i in range(n)]
    vr = [None if not v50[i] or not v5[i] else v5[i] / v50[i] for i in range(n)]
    slope = [None] * n
    for i in range(20, n):
        if ma200[i] and ma200[i - 20]:
            slope[i] = (ma200[i] / ma200[i - 20] - 1) * 100
    return {
        "dates": dates, "c": closes, "n": n, "rsi": rsi, "vol": vol,
        "d20": d20, "d200": d200, "dd52": dd52, "pos52": pos52,
        "vr": vr, "slope200": slope,
        "ma50gt200": [1 if ma50[i] and ma200[i] and ma50[i] > ma200[i] else 0
                      for i in range(n)],
    }


# ------------------------------------------------------------------ rules
# Mirrors site/assets/app.js: each rule is (weight, config keys, test)
def make_rules(cfg, mode):
    ad = mode == "adaptive"
    c = cfg

    def buy():
        r = [
            (25, lambda s: s["rsi"] is not None and
             (s["rsiP"] <= c["rsiP"] if ad else s["rsi"] <= c["rsiMax"])),
            (20, lambda s: s["d20"] is not None and
             (s["d20P"] <= c["d20P"] if ad else s["d20"] <= c["d20Max"])),
            (15, lambda s: s["dd52"] <= c["ddMax"] and s["dd52"] >= c["ddMin"]),
        ]
        if not c.get("core"):
            r += [
                (15, lambda s: s["rs3m"] is not None and s["rs3m"] >= c["rs3mMin"]),
                (10, lambda s: s["vr"] is not None and s["vr"] <= c["vrMax"]),
                (15, lambda s: s["vol"] is not None and
                 (s["volP"] <= c["volP"] if ad else s["vol"] <= c["volMax"])),
            ]
        return r

    def brk():
        return [
            (30, lambda s: s["dd52"] >= -c["nearHigh"]),
            (20, lambda s: s["rs3m"] is not None and s["rs3m"] >= c["rs3mMin"]),
            (15, lambda s: s["vr"] is not None and s["vr"] >= c["vrMin"]),
            (15, lambda s: s["rsi"] is not None and c["rsiLo"] <= s["rsi"] <= c["rsiHi"]),
            (20, lambda s: s["d200"] is not None and
             (s["d200P"] <= c["d200P"] if ad else s["d200"] <= c["d200Max"])),
        ]

    def stre():
        if c.get("parabolic"):
            # blow-off: extreme deviation, extreme RSI, and a violent recent run
            return [
                (30, lambda s: s["rsi"] is not None and
                 (s["rsiP"] >= c["rsiP"] if ad else s["rsi"] >= c["rsiMin"])),
                (30, lambda s: s["d200"] is not None and
                 (s["d200P"] >= c["d200P"] if ad else s["d200"] >= c["d200Min"])),
                (25, lambda s: s["rs3m"] is not None and s["rs3m"] >= c.get("rs3mMin2", 25)),
                (15, lambda s: s["volP"] is not None and s["volP"] >= c["volP"]),
            ]
        return [
            (25, lambda s: s["rsi"] is not None and
             (s["rsiP"] >= c["rsiP"] if ad else s["rsi"] >= c["rsiMin"])),
            (25, lambda s: s["d200"] is not None and
             (s["d200P"] >= c["d200P"] if ad else s["d200"] >= c["d200Min"])),
            (20, lambda s: s["pos52"] is not None and s["pos52"] >= c["pos52Min"]),
            (15, lambda s: s["rs3m"] is not None and s["rs3m"] <= c["rs3mMax"]),
            (15, lambda s: s["volP"] is not None and s["volP"] >= c["volP"]),
        ]
    return {"buy": buy, "brk": brk, "str": stre}


DEFAULTS = {
    "buy": dict(rsiMax=40, rsiP=25, d20Max=-3, d20P=20, ddMin=-22, ddMax=-5,
                rs3mMin=0, vrMax=1.0, volMax=60, volP=85),
    "brk": dict(nearHigh=3, rs3mMin=0, vrMin=1.2, rsiLo=55, rsiHi=78,
                d200Max=15, d200P=90),
    "str": dict(rsiMin=75, rsiP=85, d200Min=25, d200P=92, pos52Min=95,
                rs3mMax=0, volP=80),
}


def gate_ok(tab, s, gate):
    if tab == "buy" and gate:
        return s["d200"] is not None and s["d200"] > 0 and \
            (s["slope200"] is None or s["slope200"] > 0)
    if tab == "brk" and gate:
        return s["ma50gt200"] == 1
    return True


# ------------------------------------------------------------------ variants
def variants():
    b = dict(DEFAULTS["buy"])
    st = dict(DEFAULTS["str"])
    out = [
        ("buy.current",   "buy", "adaptive", True,  b,  80, None),
        ("buy.regime",    "buy", "adaptive", True,  b,  80, "up"),
        ("buy.notrend",   "buy", "adaptive", False, b,  80, None),
        ("buy.dd45",      "buy", "adaptive", True,  dict(b, ddMin=-45), 80, None),
        ("buy.absolute",  "buy", "absolute", True,  b,  80, None),
        ("buy.core",      "buy", "adaptive", True,  dict(b, rsiP=15, d20P=15, core=1), 80, None),
        ("buy.deep",      "buy", "adaptive", True,  dict(b, rsiP=10, d20P=10, ddMin=-40, core=1), 80, None),
        ("buy.core+reg",  "buy", "adaptive", True,  dict(b, rsiP=15, d20P=15, core=1), 80, "up"),
        ("str.current",   "str", "adaptive", False, st, 80, None),
        ("str.absolute",  "str", "absolute", False, st, 80, None),
        ("str.rsi95",     "str", "adaptive", False, dict(st, rsiP=95, d200P=97), 80, None),
        ("str.parabolic", "str", "adaptive", False,
         dict(st, rsiP=90, d200P=95, rs3mMin2=25, parabolic=1), 80, None),
        ("str.parab.abs", "str", "absolute", False,
         dict(st, rsiMin=80, d200Min=40, rs3mMin2=25, parabolic=1), 80, None),
    ]
    return out


# ------------------------------------------------------------------ main pass
def run(tickers, bdates, bcloses, bench_map, bench_ma200):
    VS = variants()
    acc = {}
    for key, tab, mode, gate, cfg, thr, regime in VS:
        acc[key] = {"label": key, "tab": tab, "mode": mode, "gate": gate,
                    "cfg": cfg, "thr": thr, "regime": regime, "trig": []}

    dose = {}
    near = {"blocked": {}, "fwd": [], "trig_fwd": []}
    base20, base60, base_mdd = [], [], []

    for tk in tickers:
        path = os.path.join(PX, f"{tk}.js")
        if not os.path.exists(path):
            continue
        try:
            rows = pxstore.read(path)
        except Exception:  # noqa: BLE001
            continue
        if len(rows) < MIN_HIST:
            continue
        dates = [r[0] for r in rows]
        closes = [r[1] for r in rows]
        vols = [r[2] for r in rows]
        if min(closes) <= 0:
            continue
        ctx = build_ctx(dates, closes, vols)
        n = ctx["n"]

        hist = {"rsi": [], "d20": [], "d200": [], "vol": []}
        prev_on = {k: False for k in acc}
        idxs = list(range(WARMUP, n - 60, EVERY))
        if not idxs:
            continue
        rules_cache = {}

        for i in idxs:
            snap = {
                "rsi": ctx["rsi"][i], "d20": ctx["d20"][i], "d200": ctx["d200"][i],
                "dd52": ctx["dd52"][i], "pos52": ctx["pos52"][i], "vr": ctx["vr"][i],
                "vol": ctx["vol"][i], "slope200": ctx["slope200"][i],
                "ma50gt200": ctx["ma50gt200"][i],
            }
            if snap["rsi"] is None or snap["d200"] is None or snap["dd52"] is None:
                continue
            for key, series in (("rsi", "rsi"), ("d20", "d20"),
                                ("d200", "d200"), ("vol", "vol")):
                v = snap[series]
                if v is None:
                    snap[key + "P"] = None
                    continue
                h = hist[key]
                bisect.insort(h, v)
                snap[key + "P"] = 0.0 if len(h) < 2 else \
                    round(bisect.bisect_left(h, v) / (len(h) - 1) * 100, 1)

            rs = None
            if i >= 63:
                a = bench_map.get(dates[i])
                bb = bench_map.get(dates[i - 63])
                if a and bb and closes[i - 63] > 0:
                    rs = (closes[i] / closes[i - 63] - 1) * 100 - (a / bb - 1) * 100
            snap["rs3m"] = rs

            run_max = closes[i]
            worst = 0.0
            for k in range(i, min(i + 61, n)):
                if closes[k] > run_max:
                    run_max = closes[k]
                dd = closes[k] / run_max - 1
                if dd < worst:
                    worst = dd
            mdd = worst * 100

            # market-adjusted excess return over the same window
            bi = bisect.bisect_left(bdates, dates[i])
            al20 = al60 = al10 = None
            if bi < len(bdates) and bdates[bi] == dates[i]:
                if bi + 10 < len(bcloses):
                    al10 = (closes[i + 10] / closes[i] - 1) * 100 \
                        - (bcloses[bi + 10] / bcloses[bi] - 1) * 100
                if bi + 20 < len(bcloses):
                    al20 = (closes[i + 20] / closes[i] - 1) * 100 \
                        - (bcloses[bi + 20] / bcloses[bi] - 1) * 100
                if bi + 60 < len(bcloses):
                    al60 = (closes[i + 60] / closes[i] - 1) * 100 \
                        - (bcloses[bi + 60] / bcloses[bi] - 1) * 100
            f20 = (closes[i + 20] / closes[i] - 1) * 100 if i + 20 < n else None
            f60 = (closes[i + 60] / closes[i] - 1) * 100 if i + 60 < n else None
            # unadjusted splits and bad prints create impossible returns; drop them
            if f20 is not None and not -90 < f20 < 300:
                f20 = None
            if f60 is not None and not -95 < f60 < 500:
                f60 = None
            if al20 is not None and -90 < al20 < 300:
                base20.append(al20)
            else:
                al20 = None
            if al60 is not None and -95 < al60 < 500:
                base60.append(al60)
            else:
                al60 = None
            if mdd < -95:
                mdd = -95
            base_mdd.append(mdd)

            mkt_up = bench_ma200.get(dates[i])

            for key, a in acc.items():
                if a["regime"] == "up" and mkt_up is not True:
                    prev_on[key] = False
                    continue
                if a["regime"] == "down" and mkt_up is not False:
                    prev_on[key] = False
                    continue
                tab = a["tab"]
                rk = (tab, a["mode"], id(a["cfg"]))
                if rk not in rules_cache:
                    rules_cache[rk] = make_rules(a["cfg"], a["mode"])[tab]()
                rules = rules_cache[rk]
                if not gate_ok(tab, snap, a["gate"]):
                    prev_on[key] = False
                    continue
                total = sum(w for w, _ in rules)
                got = 0
                failed = []
                for k, (w, fn) in enumerate(rules):
                    try:
                        ok = bool(fn(snap))
                    except Exception:  # noqa: BLE001
                        ok = False
                    if ok:
                        got += w
                    else:
                        failed.append(k)
                score = round(got / total * 100)
                on = score >= a["thr"]
                if on and not prev_on[key] and al20 is not None:
                    a["trig"].append((al20, al60, f20, f60, al10, mdd))
                prev_on[key] = on

                if key in ("buy.current", "str.current") and al20 is not None:
                    dose.setdefault(tab, {}).setdefault(min(10, score // 10), []).append(al20)
                    if tab == "buy" and snap["rsiP"] is not None and snap["rsiP"] <= 10:
                        if on:
                            near["trig_fwd"].append(al20)
                        else:
                            near["fwd"].append(al20)
                            for k in failed:
                                near["blocked"][k] = near["blocked"].get(k, 0) + 1

    return acc, dose, near, base20, base60, base_mdd


def stat(xs):
    xs = [x for x in xs if x is not None]
    if not xs:
        return None
    return {
        "n": len(xs),
        "mean": sum(xs) / len(xs),
        "med": statistics.median(xs),
        "win": sum(1 for x in xs if x > 0) / len(xs) * 100,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--full", action="store_true")
    ap.add_argument("--n", type=int, default=500)
    ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--json", default="")
    args = ap.parse_args()

    tgt = json.load(open(os.path.join(RAW, "universe_target.json"), encoding="utf-8"))
    tickers = tgt["tickers"]
    if not args.full:
        random.Random(args.seed).shuffle(tickers)
        tickers = tickers[:args.n]

    bench = pxstore.read(os.path.join(PX, "_BENCH.js"))
    bdates = [r[0] for r in bench]
    bcloses = [r[1] for r in bench]
    bench_map = {r[0]: r[1] for r in bench}
    bma = sma(bcloses, 200)
    bench_ma200 = {bdates[i]: (bma[i] is not None and bcloses[i] > bma[i])
                   for i in range(len(bdates))}

    print(f"replaying {len(tickers)} stocks ...", flush=True)
    acc, dose, near, base20, base60, base_mdd = run(
        tickers, bdates, bcloses, bench_map, bench_ma200)

    b20, b60 = stat(base20), stat(base60)
    print(f"\nbaseline (all sampled days, excess vs SPY): "
          f"20d {b20['mean']:+.2f}% (win {b20['win']:.0f}%) · "
          f"60d {b60['mean']:+.2f}% (win {b60['win']:.0f}%) · n={b20['n']:,}")
    print(f"baseline 60d max drawdown: {stat(base_mdd)['mean']:.2f}%\n")

    print("=" * 104)
    if args.json:
        ev = {
            "stocks": len(tickers),
            "obs": b20["n"],
            "baseline": {"a20": round(b20["med"], 2), "a60": round(b60["med"], 2),
                         "mdd": round(stat(base_mdd)["mean"], 1)},
            "tabs": {},
        }
        for key, a in acc.items():
            if key not in ("buy.regime", "str.current"):
                continue
            t20 = [x[0] for x in a["trig"]]
            t60 = [x[1] for x in a["trig"]]
            md = [x[5] for x in a["trig"] if x[5] is not None]
            s20, s60, smd = stat(t20), stat(t60), stat(md)
            if not s20:
                continue
            ev["tabs"][a["tab"]] = {
                "n": s20["n"],
                "a20": round(s20["med"], 2), "win20": round(s20["win"]),
                "a60": round(s60["med"], 2), "win60": round(s60["win"]),
                "mdd": round(smd["mean"], 1),
            }
        with open(args.json, "w", encoding="utf-8") as f:
            json.dump(ev, f, ensure_ascii=False, separators=(",", ":"))
        js = args.json[:-5] + ".js" if args.json.endswith(".json") else args.json + ".js"
        with open(js, "w", encoding="utf-8") as f:
            f.write("window.SIGNALREGIME_EVIDENCE=")
            json.dump(ev, f, ensure_ascii=False, separators=(",", ":"))
            f.write(";")
        print(f"evidence -> {args.json}\n")

    bm = stat(base_mdd)
    print("α = excess vs SPY, median; mdd60 = mean worst drawdown in the next 60 sessions")
    print(f"{'variant':<16}{'tab':<5}{'n':>7}{'α10':>8}{'α20':>8}{'win20':>7}"
          f"{'α60':>8}{'mdd60':>8}  vs base20 / vs baseMDD")
    print("-" * 104)
    for key, a in acc.items():
        t20 = [x[0] for x in a["trig"]]
        t60 = [x[1] for x in a["trig"]]
        r20 = [x[2] for x in a["trig"] if x[2] is not None]
        a10 = [x[4] for x in a["trig"] if x[4] is not None]
        s20, s60 = stat(t20), stat(t60)
        if not s20:
            print(f"{key:<16}{a['tab']:<5}{0:>7}{'—':>8}{'—':>8}{'—':>7}{'—':>8}{'—':>7}")
            continue
        d = s20["med"] - b20["med"]
        verdict = ("better" if d > 0.3 else "worse" if d < -0.3 else "flat")
        s10 = stat(a10)
        md = [x[5] for x in a["trig"] if x[5] is not None]
        smd = stat(md)
        dm = (smd["mean"] - bm["mean"]) if smd else 0
        print(f"{key:<16}{a['tab']:<5}{s20['n']:>7}"
              f"{(s10['med'] if s10 else 0):>+8.2f}{s20['med']:>+8.2f}"
              f"{s20['win']:>6.0f}%{s60['med']:>+8.2f}"
              f"{(smd['mean'] if smd else 0):>8.1f}"
              f"  {verdict} ({d:+.2f}) / {dm:+.1f}")
    print("=" * 104)

    for tab, label in (("buy", "dip-buy"), ("str", "trim")):
        buckets = dose.get(tab)
        if not buckets:
            continue
        print(f"\nDose-response ({label}): score bucket -> 20d excess vs SPY")
        print(f"{'bucket':<12}{'n':>8}{'mean':>9}{'median':>9}{'win':>8}")
        for b in sorted(buckets):
            st = stat(buckets[b])
            print(f"{b*10:>3}-{b*10+9:<8}{st['n']:>8}{st['mean']:>+9.2f}"
                  f"{st['med']:>+9.2f}{st['win']:>7.0f}%")

    print("\nNear-miss: days with RSI in the cheapest 10% of that stock's own history")
    ts, ns = stat(near["trig_fwd"]), stat(near["fwd"])
    if ts:
        print(f"  triggered  n={ts['n']:>6}  20d excess {ts['mean']:+.2f}%  win {ts['win']:.0f}%")
    if ns:
        print(f"  not trig   n={ns['n']:>6}  20d excess {ns['mean']:+.2f}%  win {ns['win']:.0f}%")
    print("  blocking rule (dip-buy screen):")
    labels = ["0 RSI percentile", "1 vs 20DMA", "2 drawdown band",
              "3 rel. strength vs SPY", "4 volume ratio", "5 volatility"]
    tot = sum(near["blocked"].values()) or 1
    for k, c in sorted(near["blocked"].items(), key=lambda kv: -kv[1]):
        print(f"    {labels[k]:<26}{c:>7}  {c/tot*100:>5.1f}%")


if __name__ == "__main__":
    main()
