#!/usr/bin/env python3
"""Backfill the full OHLCV history that pxstore deliberately dropped.

Nasdaq's historical endpoint returns date/open/high/low/close/volume, but
pxstore only kept close+volume. ATR, ADX, KDJ, Bollinger bands, gaps and
Supertrend all need high/low, so this script keeps a separate compressed copy
in data/raw/ohlc/. It never writes to site/data/px, so the browser, the
screener build and every existing backtest stay byte-for-byte untouched.

Output: data/raw/ohlc/{T}.json.gz
  {"t", "as_of", "d":[ISO], "o":[], "h":[], "l":[], "c":[], "v":[]}

Usage:
  python3 pipeline/backfill_ohlc.py                  # everything still pending
  python3 pipeline/backfill_ohlc.py --limit 800      # at most 800 pending stocks
  python3 pipeline/backfill_ohlc.py --refresh        # force a full refetch of all
"""
from __future__ import annotations

import datetime
import gzip
import json
import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import RAW, save_json  # noqa: E402
from fetch_etf import fetch_json  # noqa: E402  curl-backed: urllib truncates 400KB responses
from fetch_universe_long import symbols_for, load_tickers  # noqa: E402

OUT = os.path.join(RAW, "ohlc")
FROM = "2016-01-01"
WORKERS = 8


def num(s):
    try:
        return float(str(s).replace("$", "").replace(",", "").strip())
    except (TypeError, ValueError):
        return 0.0


def parse_full(payload):
    rows = ((payload.get("data") or {}).get("tradesTable") or {}).get("rows") or []
    out = []
    for r in rows:
        try:
            d = datetime.datetime.strptime(r["date"], "%m/%d/%Y").strftime("%Y-%m-%d")
            c = num(r.get("close"))
            o, h, l = num(r.get("open")), num(r.get("high")), num(r.get("low"))
            v = int(num(r.get("volume", 0)))
        except (KeyError, ValueError, TypeError):
            continue
        if c <= 0:
            continue
        # occasional gaps in the feed: keep the bar usable rather than dropping it
        if o <= 0:
            o = c
        if h <= 0:
            h = max(c, o)
        if l <= 0:
            l = min(c, o)
        h, l = max(h, c, o), min(l, c, o)
        out.append((d, round(o, 2), round(h, 2), round(l, 2), round(c, 2), v))
    out.sort(key=lambda x: x[0])
    return out


def read_cached(path):
    try:
        with gzip.open(path, "rt", encoding="utf-8") as f:
            return json.load(f)
    except (OSError, json.JSONDecodeError):
        return None


def fetch_rows(sym, frm):
    to = datetime.date.today().isoformat()
    for alt in symbols_for(sym):
        for attempt in range(2):
            try:
                url = (f"https://api.nasdaq.com/api/quote/{alt}/historical"
                       f"?assetclass=stocks&fromdate={frm}&todate={to}&limit=9999")
                rows = parse_full(fetch_json(url, timeout=45))
                if rows:
                    return rows
                break                      # valid but empty response: try next spelling
            except Exception:  # noqa: BLE001
                time.sleep(0.8 * (attempt + 1))
    return []


def write_rows(path, tk, rows):
    obj = {
        "t": tk,
        "as_of": datetime.datetime.now(datetime.timezone.utc).date().isoformat(),
        "d": [r[0] for r in rows],
        "o": [r[1] for r in rows], "h": [r[2] for r in rows],
        "l": [r[3] for r in rows], "c": [r[4] for r in rows],
        "v": [r[5] for r in rows],
    }
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with gzip.open(path, "wt", encoding="utf-8", compresslevel=6) as f:
        json.dump(obj, f, separators=(",", ":"))


def needs_work(tk):
    """Only stocks with no file, or a file that is behind the market, need a fetch."""
    path = os.path.join(OUT, f"{tk}.json.gz")
    if not os.path.exists(path):
        return True
    cached = read_cached(path)
    if not cached or not cached.get("d"):
        return True
    cutoff = (datetime.date.today() - datetime.timedelta(days=5)).isoformat()
    return cached["d"][-1] < cutoff


def one(tk, refresh):
    path = os.path.join(OUT, f"{tk}.json.gz")
    cached = read_cached(path) if os.path.exists(path) else None
    if cached and cached.get("d") and not refresh:
        # incremental: overlap a few sessions to catch re-based prices
        last = cached["d"][-1]
        frm = (datetime.date.fromisoformat(last) - datetime.timedelta(days=6)).isoformat()
        fresh = fetch_rows(tk, frm)
        if not fresh:
            return tk, "empty", 0
        old = list(zip(cached["d"], cached["o"], cached["h"], cached["l"],
                       cached["c"], cached["v"]))
        have = {r[0]: r[4] for r in old}
        for d, o, h, l, c, v in fresh:
            if d in have and abs(c - have[d]) > max(0.01, have[d] * 0.01):
                old = []              # price basis changed -> full refetch
                break
        merged = {r[0]: r for r in old}
        for r in fresh:
            merged[r[0]] = r
        rows = sorted(merged.values(), key=lambda x: x[0])
    else:
        rows = fetch_rows(tk, FROM)
    if len(rows) < 60:
        return tk, "short", len(rows)
    write_rows(path, tk, rows)
    return tk, "ok", len(rows)


def main():
    refresh = "--refresh" in sys.argv
    limit = 0
    if "--limit" in sys.argv:
        limit = int(sys.argv[sys.argv.index("--limit") + 1])
    all_tickers = load_tickers()
    # --limit means "at most N stocks that still need work", not "first N
    # tickers". That lets update.sh fill the backlog a batch per day and then
    # fall through to a handful of incremental updates once everything is filled.
    tickers = all_tickers if refresh else [t for t in all_tickers if needs_work(t)]
    if limit:
        tickers = tickers[:limit]
    os.makedirs(OUT, exist_ok=True)
    print(f"ohlc: {len(tickers)} to do (of {len(all_tickers)}), "
          f"{WORKERS} workers, refresh={refresh}", flush=True)
    t0 = time.time()
    counts = {"ok": 0, "fresh": 0, "short": 0, "empty": 0, "fail": 0}
    done = 0
    lock = __import__("threading").Lock()

    def work(tk):
        try:
            return one(tk, refresh)
        except Exception:  # noqa: BLE001
            return tk, "fail", 0

    with ThreadPoolExecutor(max_workers=WORKERS) as ex:
        for tk, st, n in ex.map(work, tickers):
            with lock:
                done += 1
                counts[st] = counts.get(st, 0) + 1
                if done % 250 == 0:
                    el = time.time() - t0
                    print(f"  {done}/{len(tickers)} ok={counts['ok']} "
                          f"fail={counts['fail']} short={counts['short']} "
                          f"{done / el * 60:.0f}/min", flush=True)
    print(f"ohlc: done in {(time.time() - t0) / 60:.1f} min · {counts}", flush=True)
    save_json(os.path.join(RAW, "ohlc_state.json"), {
        "updated": datetime.datetime.now().isoformat(timespec="seconds"),
        "tickers": len(tickers), "counts": counts,
        "seconds": round(time.time() - t0),
    })


if __name__ == "__main__":
    main()
