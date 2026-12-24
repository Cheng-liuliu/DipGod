"""13F holdings -> site/data/holdings.* and holders.* (ticker -> who holds it).

Runs after build_screener.py and fetch_etf.py: it needs the day's stock list, which a fresh
machine (the cloud runner) does not have before that.

Usage: python3 pipeline/build_holdings.py
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import filers  # noqa: E402
from common import RAW, SITE_DATA, load_json, save_json  # noqa: E402


def dump(name, obj, key):
    save_json(os.path.join(SITE_DATA, f"{name}.json"), obj)
    with open(os.path.join(SITE_DATA, f"{name}.js"), "w", encoding="utf-8") as f:
        f.write(f"window.{key}=")
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";")


def main():
    site = lambda name: load_json(os.path.join(SITE_DATA, f"{name}.json"), {})  # noqa: E731
    rows = (site("screener").get("stocks") or []) + (site("extra_rows").get("rows") or [])
    if not rows:
        raise SystemExit("holdings: no stock list yet, run build_screener.py first")
    hold, held = filers.build(rows, load_json(os.path.join(RAW, "extra", "sector_map.json"), {}))
    dump("holdings", hold, "DIPGOD_HOLDINGS")
    dump("holders", held, "DIPGOD_HOLDERS")
    print(f"holdings: {len(hold['filers'])} filers, {len(held)} stocks held")


if __name__ == "__main__":
    main()
