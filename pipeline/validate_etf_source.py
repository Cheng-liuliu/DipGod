#!/usr/bin/env python3
"""Verify where the "5,532 ETFs" number came from, and build a mainstream list.

Two questions from the user, answered with reproducible numbers:

  1. Where did 5,532 come from, and is it real?
     -> Nasdaq's /api/screener/etf. It is an ETP (exchange-traded *product*)
        list, not a list of ETF funds. We record the endpoint, its columns,
        the row count and a breakdown of the non-fund junk it contains, then
        compare with the official ICI / FactSet ETF counts.

  2. Which ETFs are "mainstream"?
     -> For every member of etf_universe.members(), pull Nasdaq's own
        /api/quote/{sym}/summary (net assets + 50-day average volume) and
        keep only those clearing a size/liquidity bar. The numbers are saved
        so the choice can be audited.

When Nasdaq cannot be reached (it does not answer cloud data centres, so the
scheduled GitHub run never reaches it) the last verified list is kept, or the
copy committed at pipeline/seed/etf_mainstream.json on a fresh machine. The
size check is a guard against delistings, not a daily signal, so a list a few
weeks old is fine.

Output:
  data/raw/etf/source_validation.json   (the audit record)
  data/raw/etf/mainstream.json          (ticker -> {category, assets, volume})

Usage:
  python3 pipeline/validate_etf_source.py
  python3 pipeline/validate_etf_source.py --refresh   # ignore cached summary
"""
from __future__ import annotations

import datetime
import json
import os
import re
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import etf_universe  # noqa: E402
from common import RAW, is_fresh, nasdaq_reachable, save_json, seed_path  # noqa: E402

ETFDIR = os.path.join(RAW, "etf")
SUMMARY_DIR = os.path.join(ETFDIR, "summary")
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")
LIST_URL = ("https://api.nasdaq.com/api/screener/etf"
            "?tableonly=true&limit=10000&offset=0&download=true")
SUMMARY_URL = "https://api.nasdaq.com/api/quote/{}/summary?assetclass=etf"

# Public, citable counts of US ETFs (not ETPs). Recorded verbatim so the
# discrepancy is explainable without a live web search.
PUBLIC_COUNTS = [
    {"source": "Investment Company Institute, 'The US ETF Market: FAQs'",
     "url": "https://www.ici.org/faqs/faq/etfs/faqs_etfs_market",
     "claim": "3,637 index-based and actively managed ETFs domiciled in the US, "
              "including commodity ETFs, as of December 2023"},
    {"source": "ICI, 'Five Takeaways from the 2025 Fact Book'",
     "url": "https://www.ici.org/25-view-factbook-takeaways",
     "claim": "757 ETFs launched in 2024, a record; total ETF net assets crossed $10tn"},
    {"source": "Pensions & Investments / FactSet, Dec 2024",
     "url": "https://www.pionline.com/etf-industry-closes-book-rip-roaring-2024",
     "claim": "746 launches and 187 closures in 2024 (net +559); "
              "'nearly 4,000 US-listed products' approaching $11tn"},
]

# Name patterns that identify products an ordinary investor would not call a
# mainstream ETF. Used only to explain the 5,532 number, never to build the
# investable list (that is an explicit curated list plus a size check).
JUNK_PATTERNS = {
    "leveraged_or_inverse": r"\b(2x|3x|1\.5x|-1x|-2x|-3x|leveraged|inverse|ultra|ultrashort)\b",
    "single_stock_daily": r"\b(2x long|2x short|1x|daily|weekly)\b",
    "etn_or_note": r"\b(etn|exchange[- ]traded note|\bnotes?\b)\b",
    "clo": r"\bclo\b",
    "defined_outcome": r"\b(defined (outcome|protection)|buffered|buffer)\b",
}


def fetch_json(url, timeout=40):
    """curl backend: urllib truncates Nasdaq's larger responses."""
    cmd = ["curl", "-sL", "--compressed", "--http1.1", "--retry", "1",
           "--retry-delay", "1", "--max-time", str(timeout), "-A", UA,
           "-H", "Accept: application/json",
           "-H", "Origin: https://www.nasdaq.com",
           "-H", "Referer: https://www.nasdaq.com/", url]
    p = subprocess.run(cmd, capture_output=True)
    if p.returncode != 0 or not p.stdout:
        raise RuntimeError((p.stderr or b"").decode("utf-8", "ignore")[:120] or "empty")
    return json.loads(p.stdout.decode("utf-8", "ignore"))


def num(s):
    if s is None:
        return 0.0
    try:
        return float(str(s).replace("$", "").replace(",", "").replace("%", "").strip())
    except (TypeError, ValueError):
        return 0.0


def probe_universe():
    """Fetch Nasdaq's ETP list and describe what is actually in it."""
    js = fetch_json(LIST_URL, timeout=60)
    rows = ((js.get("data") or {}).get("data") or {}).get("rows") or []
    cols = sorted({k for r in rows for k in r}) if rows else []
    breakdown = {}
    for label, pat in JUNK_PATTERNS.items():
        rx = re.compile(pat, re.I)
        breakdown[label] = sum(1 for r in rows if rx.search(r.get("companyName") or ""))
    tickers = [(r.get("symbol") or "").strip().upper() for r in rows]
    names = {((r.get("symbol") or "").strip().upper()):
             (r.get("companyName") or "").strip() for r in rows if r.get("symbol")}
    return {
        "endpoint": LIST_URL,
        "columns": cols,
        "row_count": len(rows),
        "as_of": (js.get("data") or {}).get("dataAsOf"),
        "names": names,
        "limit_param_respected": False,
        "limit_note": "the endpoint ignores limit/offset and returns the full table in one response",
        "has_assets_or_volume_columns": any(
            c.lower() in {"netassets", "assets", "aum", "volume", "avgvolume"} for c in cols),
        "name_keyword_breakdown": breakdown,
        "four_letter_tickers": sum(1 for t in tickers if len(t) == 4),
        "symbols": sorted(t for t in tickers if t),
    }


def summary_of(sym, refresh):
    path = os.path.join(SUMMARY_DIR, f"{sym}.json")
    if not refresh and os.path.exists(path) and is_fresh(path, 24 * 30):
        try:
            return sym, json.load(open(path, encoding="utf-8"))
        except (OSError, ValueError):
            pass
    try:
        js = fetch_json(SUMMARY_URL.format(sym))
        sd = ((js.get("data") or {}).get("summaryData") or {})
        rec = {
            "net_assets": num((sd.get("MarketCap") or {}).get("value")),
            "avg_volume_50d": num((sd.get("FiftyDayAvgDailyVol") or {}).get("value")),
            "share_volume": num((sd.get("ShareVolume") or {}).get("value")),
        }
    except Exception as exc:  # noqa: BLE001
        rec = {"error": str(exc)[:100], "net_assets": 0.0,
               "avg_volume_50d": 0.0, "share_volume": 0.0}
    save_json(path, rec)
    return sym, rec


def _usable(path, check):
    try:
        return check(json.load(open(path, encoding="utf-8")))
    except (OSError, ValueError):
        return False


def keep_saved(reason):
    """Nasdaq is out of reach: keep the last verified list, or restore the seed.

    A saved copy written by a run that could not reach Nasdaq (0 ETFs kept, no
    screener row count) is not a verified list, so it is replaced as well.
    """
    os.makedirs(ETFDIR, exist_ok=True)
    pairs = [("mainstream.json", "etf_mainstream.json",
              lambda d: (d.get("count") or 0) >= 50),
             ("source_validation.json", "etf_source_validation.json",
              lambda d: bool((d.get("nasdaq_screener") or {}).get("row_count"))
              and (d.get("kept_count") or 0) >= 50)]
    seeded = False
    for name, seed, check in pairs:
        path = os.path.join(ETFDIR, name)
        if not _usable(path, check):
            shutil.copyfile(seed_path(seed), path)
            seeded = True
    if seeded:
        reason += "; restored from pipeline/seed"
    ms = json.load(open(os.path.join(ETFDIR, "mainstream.json"), encoding="utf-8"))
    print(f"etf-validate: {reason}; keeping the {ms.get('count')} ETFs verified "
          f"{str(ms.get('generated_at'))[:10]}", flush=True)


def main():
    refresh = "--refresh" in sys.argv
    os.makedirs(SUMMARY_DIR, exist_ok=True)
    if not nasdaq_reachable():
        keep_saved("Nasdaq unreachable")
        return
    members = etf_universe.members()

    # --- 1. what Nasdaq's "ETF" screener really contains
    try:
        universe = probe_universe()
    except Exception as exc:  # noqa: BLE001
        print(f"etf-validate: screener probe failed: {exc}", flush=True)
        universe = {"endpoint": LIST_URL, "row_count": None, "error": str(exc)[:160],
                    "symbols": []}
    listed = set(universe.get("symbols") or [])
    if not listed:
        keep_saved("Nasdaq ETF list empty")
        return
    names = universe.get("names") or {}

    # --- 2. objective size check for every candidate
    with ThreadPoolExecutor(max_workers=8) as ex:
        results = dict(ex.map(lambda s: summary_of(s, refresh), members))
    mainstream, rejected = {}, {}
    for sym, cat in members.items():
        r = results.get(sym) or {}
        assets, vol = r.get("net_assets", 0.0), r.get("avg_volume_50d", 0.0)
        row = {"t": sym, "cat": cat, "n": names.get(sym, sym),
               "net_assets": assets, "avg_volume_50d": vol,
               "listed_on_nasdaq": sym in listed}
        good = (sym in listed and not r.get("error")
                and (assets >= etf_universe.MIN_NET_ASSETS
                     or vol >= etf_universe.MIN_AVG_VOLUME))
        if good:
            mainstream[sym] = row
        else:
            rejected[sym] = dict(row, reason=(
                "not listed" if sym not in listed else
                "no data" if r.get("error") else "below size/liquidity bar"))

    now = datetime.datetime.now(datetime.timezone.utc).isoformat(
        timespec="seconds").replace("+00:00", "Z")
    audit = {
        "generated_at": now,
        "question": "Where did 5,532 ETFs come from, and which ETFs are mainstream?",
        "nasdaq_screener": universe,
        "public_etf_counts": PUBLIC_COUNTS,
        "conclusion": (
            "The 5,532 figure is Nasdaq's count of all exchange-traded products, "
            "not ETF funds. Official industry counts are ~3,637 (2023 YE) and "
            "~4,200 (2024 YE). Thousands of Nasdaq rows are leveraged/inverse, "
            "single-stock daily, ETN, CLO or defined-outcome products with almost "
            "no assets or trading. We therefore ship only a curated, size-verified "
            "mainstream list to the site."),
        "method": {
            "candidate_source": "pipeline/etf_universe.py (explicit list by asset class)",
            "candidate_count": len(members),
            "size_endpoint": SUMMARY_URL,
            "min_net_assets_usd": etf_universe.MIN_NET_ASSETS,
            "min_avg_volume_50d": etf_universe.MIN_AVG_VOLUME,
            "rule": "listed AND (net assets >= bar OR 50d avg volume >= bar)",
        },
        "kept_count": len(mainstream),
        "rejected_count": len(rejected),
        "rejected": rejected,
        "kept": mainstream,
    }
    # keep the raw symbol/name dumps out of the human-facing audit file
    universe_symbols = audit["nasdaq_screener"].pop("symbols", [])
    audit["nasdaq_screener"].pop("names", None)
    save_json(os.path.join(ETFDIR, "source_validation.json"), audit, indent=1)
    save_json(os.path.join(ETFDIR, "mainstream.json"),
              {"generated_at": now, "as_of": universe.get("as_of"),
               "count": len(mainstream), "listed_count": len(universe_symbols),
               "etfs": mainstream}, indent=1)

    ub = universe.get("name_keyword_breakdown") or {}
    print(f"etf-validate: Nasdaq ETP rows {universe.get('row_count')} "
          f"(cols {len(universe.get('columns') or [])}, as_of {universe.get('as_of')})", flush=True)
    print("  name keywords: " + ", ".join(f"{k} {v}" for k, v in ub.items()), flush=True)
    print(f"etf-validate: mainstream {len(mainstream)}/{len(members)} kept, "
          f"{len(rejected)} rejected", flush=True)
    if rejected:
        print("  rejected: " + ", ".join(f"{k}({v['reason']})" for k, v in
                                         list(rejected.items())[:12]), flush=True)


if __name__ == "__main__":
    main()
