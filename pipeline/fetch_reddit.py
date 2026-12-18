#!/usr/bin/env python3
"""Daily snapshot: the 100 most-mentioned stocks on Reddit.

ApeWisdom counts ticker mentions across the stock subreddits (r/wallstreetbets,
r/stocks, r/investing, ...) and publishes the rolling 24h leaderboard as JSON.
One page holds exactly 100 rows, so a single request covers the top 100.

We keep one dated snapshot per day (history accumulates) plus a latest.json
for anything that just wants today's list. Failures are deliberately non-fatal:
a third-party site being down must not break the daily update pipeline.

Output:
  data/raw/reddit/daily/YYYY-MM-DD.json
  data/raw/reddit/latest.json

Usage: python3 pipeline/fetch_reddit.py
"""
from __future__ import annotations

import datetime
import html
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import RAW, http_get  # noqa: E402

URL = "https://apewisdom.io/api/v1.0/filter/all-stocks/page/1"
LIMIT = 100
DIR = os.path.join(RAW, "reddit")


def as_int(v):
    try:
        return int(str(v).replace(",", ""))
    except (TypeError, ValueError):
        return None


def main():
    try:
        payload = json.loads(http_get(URL, tries=3, timeout=30).decode("utf-8", "ignore"))
    except Exception as exc:  # noqa: BLE001
        print(f"reddit: fetch failed ({exc}); keeping previous snapshot", flush=True)
        return 0

    rows = payload.get("results") or []
    if len(rows) < 10:
        print("reddit: response too short; keeping previous snapshot", flush=True)
        return 0

    stocks = []
    for r in rows[:LIMIT]:
        tk = (r.get("ticker") or "").strip().upper()
        if not tk:
            continue
        stocks.append({
            "rank": as_int(r.get("rank")),
            "t": tk,
            "n": html.unescape((r.get("name") or "").strip()),
            "mentions": as_int(r.get("mentions")),
            "upvotes": as_int(r.get("upvotes")),
            "rank_24h": as_int(r.get("rank_24h_ago")),
            "mentions_24h": as_int(r.get("mentions_24h_ago")),
        })

    now = datetime.datetime.now(datetime.timezone.utc)
    out = {
        "as_of": now.isoformat(timespec="seconds").replace("+00:00", "Z"),
        "source": "ApeWisdom Reddit all-stocks leaderboard",
        "filter": "all-stocks",
        "window": "rolling 24h mentions",
        "available": as_int(payload.get("count")),
        "count": len(stocks),
        "stocks": stocks,
    }
    text = json.dumps(out, ensure_ascii=False, indent=1)
    day = now.date().isoformat()
    os.makedirs(os.path.join(DIR, "daily"), exist_ok=True)
    with open(os.path.join(DIR, "daily", f"{day}.json"), "w", encoding="utf-8") as f:
        f.write(text)
    with open(os.path.join(DIR, "latest.json"), "w", encoding="utf-8") as f:
        f.write(text)
    print(f"reddit: {len(stocks)} tickers · {day} · "
          f"top {stocks[0]['t']} ({stocks[0]['mentions']} mentions)", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
