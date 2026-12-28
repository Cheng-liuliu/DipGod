#!/usr/bin/env python3
"""How many signals the site has published, where they fell, and how close they came to the turn.

Reads the markers in site/data/px, the ones people see on the charts, for every stock and ETF.

  total    markers since the price history starts, and how many of the tickers have one
  n        ticker -> [buy signals, sell signals]
  months   month -> buy signals that month
  near     group -> [buys, any day, sells, any day]: share in per cent within 10% of the lowest
           (for sells: highest) close of the three months before and after. Signals from
           2023-11 on, which were not used to choose the rules; "any day" is every fifth day of the
           same tickers in the same time.

Output: site/data/signal_coverage.json, read by build_content.py. About ten seconds.
Usage:  python3 pipeline/signal_coverage.py
"""
import collections
import json
import os
import re
import sys
from multiprocessing import Pool

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pxstore  # noqa: E402
import signal_rules as sr  # noqa: E402
from common import SITE_DATA, save_json  # noqa: E402

SINCE, SIDE, CLOSE = "2023-11-01", 63, .10
SKIP = {"GOOG", "BRK-A", "CCZ", "KOF"}      # second share classes, a Comcast note, and a size the source gets wrong
MARKS = re.compile(r'"s":\[\[([\d,]*)\],\[([\d,]*)\]\]')


def load(name):
    with open(os.path.join(SITE_DATA, f"{name}.json"), encoding="utf-8") as f:
        return json.load(f)


def largest(stocks, n=100):
    return sorted((s for s in stocks if s.get("cap") and s["t"] not in SKIP), key=lambda s: -s["cap"])[:n]


def read(t):
    path = os.path.join(SITE_DATA, "px", f"{t}.js")
    if not os.path.exists(path):
        return None
    rows = pxstore.read(path)
    with open(path, encoding="utf-8") as f:
        m = MARKS.search(f.read())
    if not m or not rows:
        return None
    buys, sells = ([int(i) for i in x.split(",") if i] for x in m.groups())
    c, near = [r[1] for r in rows], []
    first = next((i for i, r in enumerate(rows) if r[0] >= SINCE), len(c))
    # the days compared with are those on which a signal was possible
    days = range(max(first, SIDE, sr.WARMUP), len(c) - SIDE)
    for low, idx in ((True, buys), (True, days[::5]), (False, sells), (False, days[::5])):
        idx = [i for i in idx if i in days]
        w = [c[i - SIDE:i + SIDE + 1] for i in idx]
        near.append((sum(c[i] <= min(x) * (1 + CLOSE) if low else c[i] >= max(x) * (1 - CLOSE) for i, x in zip(idx, w)), len(idx)))
    return t, [len(buys), len(sells)], [rows[i][0][:7] for i in buys], near


def main():
    stocks, extra = load("screener")["stocks"], load("extra_rows")["rows"]
    etfs = {r["t"] for r in extra if "etf" in (r.get("g") or [])}
    with Pool(min(4, os.cpu_count() or 1)) as pool:
        rows = [r for r in pool.map(read, sorted({s["t"] for s in stocks} | {r["t"] for r in extra}), chunksize=25) if r]
    groups = {"all": None, "big": {s["t"] for s in largest(stocks)}, "sp500": {s["t"] for s in stocks if "sp500" in s["g"]}, "etf": etfs}

    def share(tickers, k):
        got = [r[3][k] for r in rows if tickers is None or r[0] in tickers]
        return round(sum(a for a, _ in got) / max(1, sum(b for _, b in got)) * 100)
    out = {"total": sum(sum(r[1]) for r in rows), "tickers": len(rows), "n": {r[0]: r[1] for r in rows},
           "months": dict(sorted(collections.Counter(m for r in rows for m in r[2]).items())),
           "near": {g: [share(t, k) for k in range(4)] for g, t in groups.items()}}
    save_json(os.path.join(SITE_DATA, "signal_coverage.json"), out)
    print(f"signal coverage: {out['total']} signals on {out['tickers']} tickers, near the turn {out['near']}")


if __name__ == "__main__":
    main()
