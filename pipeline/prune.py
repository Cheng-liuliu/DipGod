"""Prune caches that would otherwise grow without bound.

1. SEC: keep only the 13F filings of the quarters the holdings page reads.
2. universe_px: the 2-year Yahoo cache is superseded by the single-copy price
   store in site/data/px; keep only tickers the store still lacks.
3. etf/px: an early duplicate of ETF histories. fetch_etf.py now writes ETF
   histories straight into the shared site/data/px store, so this folder is
   redundant (only removed once the matching file exists in the store).

Usage: python3 pipeline/prune.py [--dry-run]
"""
from __future__ import annotations

import glob
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import filers  # noqa: E402

RAW = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "raw")

DRY = "--dry-run" in sys.argv


def mb(n):
    return n / 1024 / 1024


def prune_sec():
    """Filings no quarter on the page needs any more, and the raw files of the old format."""
    d = os.path.join(RAW, "sec")
    subs = glob.glob(os.path.join(d, "sub_*.json"))
    keep, parsed = set(), 0
    for f in subs:
        try:
            with open(f, encoding="utf-8") as h:
                keep |= {filers.cached(a) for _, accs in filers.filings(json.load(h)) for a in accs}
            parsed += 1
        except (OSError, KeyError, json.JSONDecodeError):
            continue
    if not parsed or parsed < len(subs):       # a broken list would delete good files
        print("  sec: 跳过（submissions 不完整）")
        return 0, 0
    removed = freed = 0
    for f in [f for p in ("info_*.xml", "idx_*.html", "13f_*.json") for f in glob.glob(os.path.join(d, p)) if f not in keep]:
        freed += os.path.getsize(f)
        removed += 1
        if not DRY:
            os.remove(f)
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
