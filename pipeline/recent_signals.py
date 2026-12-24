"""Every ticker's latest buy or sell signal of the past month, for the signals page.

The page lists more than today's signals, and the browser cannot replay 3,000
price files to find them. The markers here are the ones each stock's chart shows.

Output: site/data/recent.{json,js}  {"as_of", "days": [the month's sessions], "rows": {ticker: [date, side, kind, close]}}
Usage:  python3 pipeline/recent_signals.py   (after build_screener, fetch_etf)
"""
from __future__ import annotations

import json
import os
import sys
from multiprocessing import Pool

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pxstore  # noqa: E402
import signal_rules as sr  # noqa: E402
from common import SITE_DATA, save_json  # noqa: E402

SESSIONS = 21
CTX = {}


def load(name):
    with open(os.path.join(SITE_DATA, f"{name}.json"), encoding="utf-8") as f:
        return json.load(f)


def init(bench, params, first, as_of):
    CTX.update(b=bench, p=params, first=first, as_of=as_of)


def latest(t):
    path = os.path.join(SITE_DATA, "px", f"{t}.js")
    rows = [r for r in (pxstore.read(path) if os.path.exists(path) else []) if r[0] <= CTX["as_of"]]
    if len(rows) <= sr.WARMUP:
        return None
    d, c = [r[0] for r in rows], [r[1] for r in rows]
    h = sr.signals(d, c, CTX["b"], *sr.rules_for(CTX["p"], t))
    i, side = max(((h[s][-1], s) for s in ("buy", "sell") if h[s]), default=(None, None))
    return (t, [d[i], side, h["kind"][i], c[i]]) if side and d[i] >= CTX["first"] else None


def main():
    scr, extra = load("screener"), load("extra_rows")
    tickers = sorted({r["t"] for r in scr["stocks"] + extra["rows"]})
    days = [d for d, _ in scr["bench"] if d <= scr["as_of"]][-SESSIONS:]
    with Pool(min(4, os.cpu_count() or 1), init, (dict(scr["bench"]), load("signal_params"), days[0], scr["as_of"])) as pool:
        rows = dict(r for r in pool.map(latest, tickers, chunksize=50) if r)
    out = {"as_of": scr["as_of"], "days": days, "rows": rows}
    save_json(os.path.join(SITE_DATA, "recent.json"), out)
    with open(os.path.join(SITE_DATA, "recent.js"), "w", encoding="utf-8") as f:
        f.write("window.DIPGOD_RECENT=" + json.dumps(out, separators=(",", ":")) + ";")
    n = sum(r[1] == "buy" for r in rows.values())
    print(f"recent signals: {len(rows)} of {len(tickers)} tickers since {days[0]} · {n} buy, {len(rows) - n} sell")


if __name__ == "__main__":
    main()
