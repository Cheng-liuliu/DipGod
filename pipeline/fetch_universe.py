"""Fetch S&P 500 constituent daily history (2y) for breadth calculations.

Yahoo rate-limits aggressively, so requests are paced and resumable:
already-cached, valid files are skipped.
"""
from __future__ import annotations

import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import RAW, http_get  # noqa: E402

UNI = os.path.join(RAW, "universe.json")
OUT = os.path.join(RAW, "universe_px")


def valid(path):
    try:
        with open(path) as f:
            js = json.load(f)
        return bool(js.get("chart", {}).get("result"))
    except Exception:  # noqa: BLE001
        return False


def main():
    os.makedirs(OUT, exist_ok=True)
    tickers = json.load(open(UNI))["tickers"]
    todo = [t for t in tickers if not valid(os.path.join(OUT, t.replace("^", "_") + ".json"))]
    print(f"total {len(tickers)}, to fetch {len(todo)}", flush=True)
    ok = fail = 0
    for i, t in enumerate(todo, 1):
        path = os.path.join(OUT, t.replace("^", "_") + ".json")
        url = (f"https://query1.finance.yahoo.com/v8/finance/chart/{t}"
               f"?range=2y&interval=1d&events=div%2Csplit")
        for attempt in range(3):
            try:
                data = http_get(url, tries=1, timeout=25, ua="Mozilla/5.0")
                if data.startswith(b"Too Many Requests") or not data.startswith(b"{"):
                    raise RuntimeError("throttled")
                with open(path, "wb") as f:
                    f.write(data)
                ok += 1
                break
            except Exception:  # noqa: BLE001
                if attempt == 2:
                    fail += 1
                else:
                    time.sleep(5 * (attempt + 1))
        time.sleep(1.05)
        if i % 25 == 0:
            print(f"  {i}/{len(todo)} ok={ok} fail={fail}", flush=True)
    print(f"done ok={ok} fail={fail}", flush=True)


if __name__ == "__main__":
    main()
