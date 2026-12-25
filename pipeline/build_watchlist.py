#!/usr/bin/env python3
"""One deduplicated universe across stocks, ETFs and the Reddit leaderboard.

Three separate lists are shown on the screener page. Without a shared key the
same ticker (e.g. SPY appears in both the Reddit top 100 and the ETF list)
looks like two different instruments. This script merges them by ticker:

  src bit 1 = individual stock in screener.json
  src bit 2 = ETF in etf_list.json
  src bit 4 = Reddit top-100 mention

Output (browser copy, lazily injected on the screener page):
  site/data/watchlist.json / .js
  data/raw/watchlist_stats.json

Usage: python3 pipeline/build_watchlist.py
"""
from __future__ import annotations

import datetime
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import RAW, SITE_DATA, save_json, tidy_name  # noqa: E402


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def main():
    scr = load(os.path.join(SITE_DATA, "screener.json"))
    etf = load(os.path.join(SITE_DATA, "etf_list.json"))
    sig = load(os.path.join(SITE_DATA, "etf_signals.json"))
    reddit = load(os.path.join(RAW, "reddit", "latest.json"))

    items = {}

    def add(t, name, bit, **kw):
        t = (t or "").strip().upper()
        if not t:
            return
        e = items.setdefault(t, {"t": t, "n": tidy_name(name or t), "src": 0,
                                 "rank": None, "mentions": None,
                                 "rank24": None, "sig": ""})
        e["src"] |= bit
        if name and (not e["n"] or e["n"] == t):
            e["n"] = name
        for k, v in kw.items():
            if v is not None:
                e[k] = v

    for s in scr["stocks"]:
        add(s["t"], s.get("n"), 1)
    for e in etf["etfs"]:
        add(e[0], e[1], 2)
    for r in reddit["stocks"]:
        add(r["t"], r.get("n"), 4, rank=r.get("rank"),
            mentions=r.get("mentions"), rank24=r.get("rank_24h"))

    buy = set((sig.get("today") or {}).get("buy") or [])
    sell = set((sig.get("today") or {}).get("sell") or [])
    etf_stats = {}
    for e in sig.get("etfs") or []:
        st = (e.get("stats") or {}).get("buy") or {}
        etf_stats[e["t"]] = {
            "trig": (e.get("triggers") or {}).get("buy", 0),
            "win": st.get("win"),
        }
    for t in buy:
        if t in items:
            items[t]["sig"] = "b"
    for t in sell:
        if t in items:
            items[t]["sig"] = "s"

    # signals first, then Reddit rank, then ticker - the browser just slices
    def key(e):
        return (0 if e["sig"] else 1,
                e["rank"] if e["rank"] is not None else 9999, e["t"])

    ordered = sorted(items.values(), key=key)
    compact = [[e["t"], e["n"], e["src"], e["rank"], e["mentions"], e["rank24"], e["sig"]]
               for e in ordered]

    sset = {s["t"] for s in scr["stocks"]}
    eset = {e[0] for e in etf["etfs"]}
    rset = {r["t"] for r in reddit["stocks"]}
    overlap = {
        "sum_before_dedup": len(sset) + len(eset) + len(rset),
        "dedup_total": len(items),
        "removed_duplicates": len(sset) + len(eset) + len(rset) - len(items),
        "reddit_in_stock": len(rset & sset),
        "reddit_in_etf": len(rset & eset),
        "reddit_only": len(rset - sset - eset),
        "stock_and_etf": len(sset & eset),
    }
    out = {
        "generated_at": datetime.datetime.now(datetime.timezone.utc)
                        .isoformat(timespec="seconds").replace("+00:00", "Z"),
        "as_of": reddit.get("as_of"),
        "count": len(compact),
        "sources": {"stock": len(sset), "etf": len(eset), "reddit": len(rset)},
        "overlap": overlap,
        "legend": {"1": "stock", "2": "etf", "4": "reddit"},
        "etf_today": {"buy": sorted(buy), "sell": sorted(sell)},
        "etf_stats": etf_stats,
        "items": compact,
    }
    text = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(SITE_DATA, "watchlist.json"), "w", encoding="utf-8") as f:
        f.write(text)
    with open(os.path.join(SITE_DATA, "watchlist.js"), "w", encoding="utf-8") as f:
        f.write("window.DIPGOD_WATCH=" + text + ";")
    save_json(os.path.join(RAW, "watchlist_stats.json"), {
        "generated_at": out["generated_at"], "as_of": out["as_of"],
        "sources": out["sources"], "overlap": overlap,
    }, indent=1)

    o = overlap
    print(f"watchlist: {o['sum_before_dedup']} -> {o['dedup_total']} after dedup "
          f"(-{o['removed_duplicates']})", flush=True)
    print(f"  reddit ∩ stock {o['reddit_in_stock']} · reddit ∩ etf "
          f"{o['reddit_in_etf']} · reddit only {o['reddit_only']} · "
          f"stock ∩ etf {o['stock_and_etf']}", flush=True)
    print(f"  ETF today buy {len(buy)} / sell {len(sell)}", flush=True)


if __name__ == "__main__":
    main()
