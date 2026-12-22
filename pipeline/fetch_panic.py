#!/usr/bin/env python3
"""Daily index history for the drawdown-paths module.

The drawdown chart needs a much longer history than Cboe's SPX file (1975+):
the reference product plots every 10%+ fall since the 1920s. Yahoo's chart API
serves ^GSPC back to 1927-12-30, ^IXIC to 1971-02-05 and ^DJI to 1992-01-02 with
a plain period1/period2 range (range=max is downsampled to ~170 points, so it is
useless here).

Output: data/raw/panic/{spx,ndx,dji}.csv  —  date,close  ascending.

Usage:
  python3 pipeline/fetch_panic.py            # cache-aware
  python3 pipeline/fetch_panic.py --refresh  # force
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
import urllib.parse
from datetime import date, datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common  # noqa: E402
from yahoo import fill_pending_close  # noqa: E402

RAW = os.path.join(common.RAW, "panic")
MARKETS = [("spx", "^GSPC", 1927), ("ndx", "^IXIC", 1971), ("dji", "^DJI", 1992)]
EPOCH = int(datetime(1900, 1, 1, tzinfo=timezone.utc).timestamp())

# Yahoo serves this endpoint to a bare "Mozilla/5.0" but answers the full
# Chrome/124 UA in common.UA with "Too Many Requests" (HTTP 200, 17 bytes).
# Don't "upgrade" this string — it is what keeps the request alive.
UA = "Mozilla/5.0"


def yahoo(sym: str, since_year: int):
    now = int(time.time())
    p1 = int(datetime(since_year - 1, 1, 1, tzinfo=timezone.utc).timestamp())
    # '^' must be percent-encoded or Yahoo answers "Too Many Requests" instead of 404
    q = urllib.parse.quote(sym, safe="")
    url = (f"https://query1.finance.yahoo.com/v8/finance/chart/{q}"
           f"?period1={max(p1, EPOCH)}&period2={now}&interval=1d")
    raw = common.http_get(url, ua=UA, timeout=60)
    if raw.startswith(b"Too Many Requests"):
        raise RuntimeError(f"{sym}: rate limited")
    js = json.loads(raw)
    res = (js.get("chart") or {}).get("result") or []
    if not res:
        raise RuntimeError(f"{sym}: empty response")
    res = fill_pending_close(res[0])
    ts = res.get("timestamp") or []
    q = res["indicators"]["quote"][0]
    closes = q.get("close") or []
    rows = {}
    for t, c in zip(ts, closes):
        if c is None or c <= 0:
            continue
        d = datetime.fromtimestamp(t, timezone.utc).date().isoformat()
        rows[d] = float(c)
    return sorted(rows.items())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--refresh", action="store_true")
    args = ap.parse_args()
    os.makedirs(RAW, exist_ok=True)

    for key, sym, since in MARKETS:
        path = os.path.join(RAW, f"{key}.csv")
        if not args.refresh and common.is_fresh(path):
            pts = common.csv_series(open(path, encoding="utf-8").read())
            note = "cached"
        else:
            try:
                pts = yahoo(sym, since)
            except Exception as e:                          # keep the old file
                if os.path.exists(path):
                    print(f"  {key:4} fetch failed ({e}); reusing cache")
                    continue
                raise
            with open(path, "w", encoding="utf-8") as f:
                f.write("date,close\n")
                for d, v in pts:
                    f.write(f"{d},{v:.4f}\n")
            note = "downloaded"
        gaps = sum(1 for i in range(1, len(pts))
                   if (date.fromisoformat(pts[i][0]) - date.fromisoformat(pts[i - 1][0])).days > 10)
        print(f"  {key:4} {sym:6} {len(pts):6d} bars  {pts[0][0]} → {pts[-1][0]}  "
              f"{note}  gaps>10d={gaps}")


if __name__ == "__main__":
    main()
