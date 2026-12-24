#!/usr/bin/env python3
"""What following the site's buy and sell signals would have returned.

Every stock is replayed with the rules in signal_rules.py: buy at the close
after a buy signal, sell at the close after the next sell signal, one position
at a time, 0.30% round-trip cost. Positions still open are valued at the last
close. Three groups are reported:

  train    signals up to 2023-10-31, the period the rules were chosen on
  oos      signals from 2023-11-01 on: never used to choose anything
  random   random entry days in the same oos period, sold by the same rules

Limits: today's index members only, so failed companies are missing and every
group looks better than it would have been, the random one included.

Output: site/data/screener_evidence.{json,js}
Usage:  python3 pipeline/backtest_signals.py [--n 400]
"""
from __future__ import annotations

import argparse
import json
import os
import random
import statistics
import sys
from multiprocessing import Pool

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pxstore  # noqa: E402
import signal_rules as sr  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE_DATA = os.path.join(ROOT, "site", "data")
PX = os.path.join(SITE_DATA, "px")
TRAIN_END, OOS_FROM = "2023-10-31", "2023-11-01"
CTX = {}


def init(bmap, params, as_of):
    CTX.update(bmap=bmap, params=params, as_of=as_of)


def replay(tk):
    rows = [r for r in pxstore.read(os.path.join(PX, f"{tk}.js")) if r[0] <= CTX["as_of"]]
    if len(rows) < 300 or min(r[1] for r in rows) <= 0:
        return None
    dates, c = [r[0] for r in rows], [r[1] for r in rows]
    bmap = CTX["bmap"]
    h = sr.signals(dates, c, bmap, *sr.rules_for(CTX["params"], tk))
    ma200 = sr.sma(c, 200)
    rng = random.Random(tk)          # fixed per ticker, so the figures do not jump between runs
    rand = [i for i in range(sr.WARMUP, len(c)) if c[i] > ma200[i] and rng.random() < 0.02]
    pack = lambda ts: [(dates[b][:7], *x) for b, *x in ts]  # noqa: E731
    return {"train": pack(sr.trades(dates, c, bmap, h["buy"], h["sell"], end=TRAIN_END)),
            "oos": pack(sr.trades(dates, c, bmap, h["buy"], h["sell"], start=OOS_FROM)),
            "random": pack(sr.trades(dates, c, bmap, rand, h["sell"], start=OOS_FROM)),
            "days": len(c) - sr.WARMUP, "buy": len(h["buy"]), "sell": len(h["sell"])}


def summarise(ts):
    if not ts:
        return None
    r, x = [t[1] for t in ts], [t[2] for t in ts]
    # signals in one month share one market, so resample whole months
    months = {}
    for t in ts:
        months.setdefault(t[0], []).append(t[2])
    ms, rng = [(sum(v), len(v)) for v in months.values()], random.Random(1)
    boot = []
    for _ in range(1000):
        pick = rng.choices(ms, k=len(ms))
        boot.append(sum(a for a, _ in pick) / sum(b for _, b in pick))
    boot.sort()
    pc = lambda v: round(sum(1 for y in v if y > 0) / len(v) * 100, 1)  # noqa: E731
    return {"n": len(ts), "win": pc(r), "beat": pc(x),
            "avg": round(statistics.mean(r), 2), "med": round(statistics.median(r), 2),
            "exc": round(statistics.mean(x), 2), "ci": [round(boot[25], 2), round(boot[974], 2)],
            "days": round(statistics.mean(t[3] for t in ts)),
            "open": round(sum(1 for t in ts if t[4]) / len(ts) * 100, 1)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--n", type=int, default=0, help="sample size (0 = full universe)")
    args = ap.parse_args()
    scr = json.load(open(os.path.join(SITE_DATA, "screener.json"), encoding="utf-8"))
    params = json.load(open(os.path.join(SITE_DATA, "signal_params.json"), encoding="utf-8"))
    tickers = [s["t"] for s in scr["stocks"]]
    if args.n:
        tickers = random.Random(7).sample(tickers, min(args.n, len(tickers)))
    with Pool(min(4, os.cpu_count() or 1), init, (dict(scr["bench"]), params, scr["as_of"])) as pool:
        res = [r for r in pool.map(replay, tickers, chunksize=25) if r]
    out = {"as_of": scr["as_of"], "stocks": len(res), "cost": sr.COST,
           "train_end": TRAIN_END, "oos_from": OOS_FROM,
           "baseline": {"n": sum(r["days"] for r in res)},
           "signals": {k: sum(r[k] for r in res) for k in ("buy", "sell")},
           "groups": {g: summarise([t for r in res for t in r[g]]) for g in ("oos", "train", "random")}}
    text = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(SITE_DATA, "screener_evidence.json"), "w", encoding="utf-8") as f:
        f.write(text)
    with open(os.path.join(SITE_DATA, "screener_evidence.js"), "w", encoding="utf-8") as f:
        f.write("window.DIPGOD_EVIDENCE=" + text + ";")
    print(f"signals: {out['stocks']} stocks, {out['signals']['buy']} buys, {out['signals']['sell']} sells")
    for g, s in out["groups"].items():
        print(f"  {g:7} {s}")


if __name__ == "__main__":
    main()
