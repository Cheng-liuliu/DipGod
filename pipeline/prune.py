"""Prune caches that would otherwise grow without bound.

1. SEC: keep only the newest N quarters of 13F filings per filer. Each filing's
   infotable XML is ~700 KB, so 18 filers x 4 quarters a year adds ~50 MB/yr.
2. universe_px: the 2-year Yahoo cache is superseded by the single-copy price
   store in site/data/px; keep only tickers the store still lacks.
3. etf/px: an early duplicate of ETF histories. fetch_etf.py now writes ETF
   histories straight into the shared site/data/px store, so this folder is
   redundant (only removed once the matching file exists in the store).

Usage: python3 pipeline/prune.py [--keep-quarters 8] [--dry-run]
"""
from __future__ import annotations

import glob
import json
import os
import sys

RAW = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "raw")

KEEP = 8
if "--keep-quarters" in sys.argv:
    KEEP = int(sys.argv[sys.argv.index("--keep-quarters") + 1])
DRY = "--dry-run" in sys.argv


def mb(n):
    return n / 1024 / 1024


def prune_sec():
    d = os.path.join(RAW, "sec")
    if not os.path.isdir(d):
        return 0, 0

    subs = glob.glob(os.path.join(d, "sub_*.json"))
    allowed = set()
    parsed = 0
    for f in subs:
        try:
            r = json.load(open(f, encoding="utf-8"))["filings"]["recent"]
        except (OSError, KeyError, json.JSONDecodeError):
            continue
        rows = [(r["reportDate"][i], r["accessionNumber"][i])
                for i, form in enumerate(r["form"]) if form.startswith("13F")]
        rows.sort(reverse=True)
        for _, acc in rows[:KEEP]:
            allowed.add(acc.replace("-", ""))
        parsed += 1

    if parsed == 0 or not allowed:
        print("  sec: 跳过（没有可解析的 submissions）")
        return 0, 0

    freed = 0
    removed = 0
    for pattern, prefix, ext in (("info_*.xml", "info_", ".xml"),
                                 ("idx_*.html", "idx_", ".html")):
        for f in glob.glob(os.path.join(d, pattern)):
            key = os.path.basename(f)[len(prefix):-len(ext)]
            if key in allowed:
                continue
            try:
                freed += os.path.getsize(f)
                if not DRY:
                    os.remove(f)
                removed += 1
            except OSError:
                pass
    return removed, freed


def prune_universe_px():
    """Drop the legacy 2-year Yahoo cache for tickers the price store already has."""
    px = os.path.join(RAW, "universe_px")
    store = os.path.join(os.path.dirname(RAW), "..", "site", "data", "px")
    store = os.path.normpath(store)
    if not os.path.isdir(px):
        return 0, 0
    have = {os.path.basename(f)[:-3] for f in glob.glob(os.path.join(store, "*.js"))}
    if len(have) < 100:
        print("  universe_px: 跳过（价格存储覆盖不足）")
        return 0, 0

    freed = removed = 0
    for f in glob.glob(os.path.join(px, "*.json")):
        tk = os.path.basename(f)[:-5]
        if tk not in have:
            continue
        try:
            freed += os.path.getsize(f)
            if not DRY:
                os.remove(f)
            removed += 1
        except OSError:
            pass
    return removed, freed


def prune_etf_px():
    """Drop the legacy ETF history copies now that ETFs share site/data/px."""
    px = os.path.join(RAW, "etf", "px")
    store = os.path.normpath(os.path.join(os.path.dirname(RAW), "..", "site", "data", "px"))
    if not os.path.isdir(px):
        return 0, 0
    freed = removed = 0
    for f in glob.glob(os.path.join(px, "*.js")):
        # never delete a copy unless the shared store really has it
        if not os.path.exists(os.path.join(store, os.path.basename(f))):
            continue
        try:
            freed += os.path.getsize(f)
            if not DRY:
                os.remove(f)
            removed += 1
        except OSError:
            pass
    if not DRY:
        try:
            os.rmdir(px)        # only succeeds once the folder is empty
        except OSError:
            pass
    return removed, freed


def main():
    tag = "（演练）" if DRY else ""
    print(f"清理缓存{tag}")
    n1, b1 = prune_sec()
    print(f"  SEC 旧申报: 删除 {n1} 个文件，释放 {mb(b1):.1f} MB")
    n2, b2 = prune_universe_px()
    print(f"  universe_px 冗余: 删除 {n2} 个文件，释放 {mb(b2):.1f} MB")
    n3, b3 = prune_etf_px()
    print(f"  etf/px 旧副本: 删除 {n3} 个文件，释放 {mb(b3):.1f} MB")
    print(f"合计释放 {mb(b1 + b2 + b3):.1f} MB")


if __name__ == "__main__":
    main()
