#!/usr/bin/env python3
"""Rebuild the S&P 500 benchmark price store from the Yahoo SPY cache.

site/data/px/_BENCH.js is consumed by build_screener.py, fetch_etf.py,
backtest_screener.py and validate_etf_edge.py for "excess vs S&P" figures.
It used to be a hand-made file that lived only on one developer's disk and
was excluded by .gitignore, so a fresh CI checkout had no benchmark and the
whole pipeline fell over. This script makes it reproducible:

  * reads data/raw/yahoo/SPY.json (already fetched by fetch.py every day);
  * keeps the same 10-year window as the individual price files;
  * writes it through pxstore, so it shares one format with every ticker.

It is idempotent and cheap. If the Yahoo cache is missing (e.g. a cold CI
run where fetch.py was throttled) the existing _BENCH.js is left untouched;
only when there is no benchmark at all do we fail loudly, so the pipeline
never silently publishes charts with a broken baseline.

Usage: python3 pipeline/ensure_benchmark.py
"""
from __future__ import annotations

import datetime
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pxstore  # noqa: E402
import yahoo  # noqa: E402
from common import RAW, ROOT  # noqa: E402

PX = os.path.join(ROOT, "site", "data", "px")
BENCH = os.path.join(PX, "_BENCH.js")
YAHOO_SPY = os.path.join(RAW, "yahoo", "SPY.json")
WINDOW_YEARS = 10          # same 10-year window as the Nasdaq ticker histories


def rows_from_yahoo():
    with open(YAHOO_SPY, encoding="utf-8") as f:
        js = json.load(f)
    res = (js.get("chart") or {}).get("result") or []
    if not res:
        return []
    fetched = os.path.getmtime(YAHOO_SPY)
    live = yahoo.unfinished(res[0], fetched)
    q = yahoo.fill_pending_close(res[0], fetched)
    ts = q.get("timestamp") or []
    quote = ((q.get("indicators") or {}).get("quote") or [{}])[0]
    closes = quote.get("close") or []
    vols = quote.get("volume") or []
    # Yahoo returns ~25y; keep only the recent 10y so the benchmark starts at
    # the same place as the individual Nasdaq histories (and so backtest
    # numbers do not shift when this script rebuilds the file).
    last_day = datetime.datetime.fromtimestamp(
        ts[-1], datetime.timezone.utc).date() if ts else None
    cutoff = (last_day - datetime.timedelta(days=int(365.2425 * WINDOW_YEARS))) \
        if last_day else None
    out = []
    for i, t in enumerate(ts):
        if i >= len(closes) or closes[i] is None:
            continue
        day = datetime.datetime.fromtimestamp(
            t, datetime.timezone.utc).strftime("%Y-%m-%d")
        if cutoff and day < cutoff.isoformat():
            continue
        vol = int(vols[i]) if i < len(vols) and vols[i] else 0
        out.append((day, round(float(closes[i]), 2), vol))
    out.sort(key=lambda r: r[0])
    if live and out:
        # Saved while the market was open. The stocks hold finished sessions only, and the
        # benchmark's last day is the day the whole site is dated: take that session once it
        # has closed, leave it out until then.
        day = out.pop()[0]
        out += [r for r in yahoo.closes("SPY", day) if r[0] >= day]
    # one row per day, last one wins
    return list({r[0]: r for r in out}.values())


def main():
    os.makedirs(PX, exist_ok=True)
    if not os.path.exists(YAHOO_SPY):
        if os.path.exists(BENCH):
            print("benchmark: Yahoo SPY cache missing, keeping existing _BENCH.js")
            return
        print("benchmark: FAIL - no Yahoo SPY cache and no _BENCH.js", flush=True)
        raise SystemExit(1)
    rows = rows_from_yahoo()
    if len(rows) < 250:
        if os.path.exists(BENCH):
            print(f"benchmark: Yahoo SPY has only {len(rows)} rows, keeping existing _BENCH.js")
            return
        print("benchmark: FAIL - Yahoo SPY returned too little history", flush=True)
        raise SystemExit(1)
    pxstore.write_js(BENCH, "_BENCH", rows)
    print(f"benchmark: _BENCH.js rebuilt from Yahoo SPY · {len(rows)} sessions "
          f"({rows[0][0]} → {rows[-1][0]})", flush=True)


if __name__ == "__main__":
    main()
